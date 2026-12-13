import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  limit,
  getDocs,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";
import { dispatchActivityToZalo } from "./zaloNotifyService";

export const ACTIVITY_LOGS_COLLECTION = "activity_logs";

export const ACTION_TYPES = {
  // Authentication
  LOGIN: "USER_LOGIN",
  LOGOUT: "USER_LOGOUT",

  // Student actions
  STUDENT_CREATE: "STUDENT_CREATE",
  STUDENT_UPDATE: "STUDENT_UPDATE",
  STUDENT_DELETE: "STUDENT_DELETE",

  // Class actions
  CLASS_CREATE: "CLASS_CREATE",
  CLASS_UPDATE: "CLASS_UPDATE",

  // Attendance
  ATTENDANCE_SAVE: "ATTENDANCE_SAVE",

  // Scores
  SCORE_SAVE: "SCORE_SAVE",
  SCORE_DELETE: "SCORE_DELETE",

  // Finance
  PAYMENT_RECORD: "PAYMENT_RECORD",
  LEDGER_ADD: "LEDGER_ADD",

  // Learning / Vocab
  VOCAB_PRACTICE: "VOCAB_PRACTICE",

  // Lead & Consultation
  CONSULTATION_CLICK: "CONSULTATION_CLICK",
  CONSULTATION_BOOKING: "CONSULTATION_BOOKING",
  CONTACT_MESSAGE: "CONTACT_MESSAGE",

  // Placement Test
  PLACEMENT_TEST_OPEN: "PLACEMENT_TEST_OPEN",
  PLACEMENT_TEST_START: "PLACEMENT_TEST_START",
  PLACEMENT_TEST_SUBMISSION: "PLACEMENT_TEST_SUBMISSION",

  // Zalo Bot Remote Control Actions
  ZALO_BOT_REMOTE_ACTION: "ZALO_BOT_REMOTE_ACTION",

  // Generic
  GENERIC_ACTION: "GENERIC_ACTION",
};

/**
 * Log a user activity into Firestore
 * Safe and non-blocking: Never throws error to crash caller
 */
export const logActivity = async ({
  action,
  resource = "system",
  targetId = null,
  targetName = "",
  details = "",
  metadata = {},
  actor = null, // Optional override { uid, email, displayName, role }
}) => {
  try {
    const currentUser = auth.currentUser;
    const actorUid = actor?.uid || currentUser?.uid || "system";
    const actorEmail = actor?.email || currentUser?.email || "system@toeicmrnam.vn";
    const actorName =
      actor?.displayName ||
      currentUser?.displayName ||
      actorEmail.split("@")[0] ||
      "Ẩn danh";
    const actorRole = actor?.role || (actorEmail.includes("nam") ? "admin" : "user");

    const payload = {
      action,
      resource,
      targetId: targetId || null,
      targetName: targetName || "",
      details: details || "",
      actor: {
        uid: actorUid,
        email: actorEmail,
        name: actorName,
        role: actorRole,
      },
      metadata: {
        ...metadata,
        userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "server",
        url: typeof window !== "undefined" ? window.location.pathname : "",
      },
      createdAt: serverTimestamp(),
      createdDate: new Date().toISOString().slice(0, 10), // YYYY-MM-DD for fast query
      timestamp: Date.now(),
    };

    // Dispatch directly to Zalo Bot HTTP API 24/7 without requiring external server uptime
    if (!payload.metadata.zaloDispatched && payload.action !== ACTION_TYPES.ZALO_BOT_REMOTE_ACTION) {
      const sentDirect = await dispatchActivityToZalo(payload);
      if (sentDirect) {
        payload.metadata.zaloDispatched = true;
      }
    }

    const docRef = await addDoc(collection(db, ACTIVITY_LOGS_COLLECTION), payload);
    return { success: true, logId: docRef.id };
  } catch (error) {
    // Non-blocking log failure
    console.warn("[AuditLog] Failed to record activity:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Fetch recent activity logs (used by Web UI if needed)
 */
export const getRecentLogs = async (maxCount = 50) => {
  try {
    const q = query(
      collection(db, ACTIVITY_LOGS_COLLECTION),
      orderBy("createdAt", "desc"),
      limit(maxCount)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (err) {
    console.error("[AuditLog] Error fetching logs:", err);
    return [];
  }
};

const recentClientEventMap = new Map();

/**
 * Throttled wrapper for public button clicks (e.g. Consultation CTA / Open Placement Test)
 * Prevents duplicate spam if a visitor double-clicks the same button within ttlMs.
 */
export const logDebouncedPublicEvent = (fingerprint, logPayload, ttlMs = 45000) => {
  const now = Date.now();
  const prev = recentClientEventMap.get(fingerprint);
  if (prev && now - prev < ttlMs) {
    return Promise.resolve({ skipped: true });
  }
  recentClientEventMap.set(fingerprint, now);
  return logActivity(logPayload);
};

export default {
  logActivity,
  logDebouncedPublicEvent,
  getRecentLogs,
  ACTION_TYPES,
  ACTIVITY_LOGS_COLLECTION,
};
