import { listenCollection } from "../config/firebase.js";
import {
  buildConsultationBookingMessage,
  buildContactMessage,
  buildPlacementTestMessage,
} from "../utils/messageBuilder.js";
import { notifyAdminAndChannel } from "../utils/notifier.js";
import { getLiveBotConfig, isEventEnabled } from "../services/botConfigSync.js";
import config from "../config/env.js";

const recentDispatchedFingerprints = new Map();

export const isDuplicateAlert = (fingerprint, ttlMs = 45000) => {
  if (!fingerprint) return false;
  const now = Date.now();
  for (const [key, exp] of recentDispatchedFingerprints.entries()) {
    if (exp <= now) recentDispatchedFingerprints.delete(key);
  }
  if (recentDispatchedFingerprints.has(fingerprint)) {
    return true;
  }
  recentDispatchedFingerprints.set(fingerprint, now + ttlMs);
  return false;
};

const getAlertChatId = () => {
  const liveCfg = getLiveBotConfig();
  return (
    liveCfg.channels?.alerts ||
    config.zalo.channels.alerts ||
    liveCfg.channels?.auditLog ||
    config.zalo.channels.auditLog
  );
};

export const startLeadAndPlacementListener = (zaloClient) => {
  console.log(
    "🎧 [Lead&PlacementListener] Watching consultation_bookings, contact_messages & placement_test_submissions..."
  );

  // 1. Consultation Bookings Listener
  const unsubBookings = listenCollection(
    "consultation_bookings",
    async (booking) => {
      if (booking.zaloDispatched === true) return;
      if (!isEventEnabled("notifyConsultationBooking")) return;
      try {
        const fp = `booking:${(booking.phone || "").trim()}:${(booking.program || "").trim()}`;
        if (isDuplicateAlert(fp)) return;

        const msgPayload = buildConsultationBookingMessage(booking);
        await notifyAdminAndChannel(zaloClient, getAlertChatId(), msgPayload, {
          urgent: true,
          pingText: `Học viên **${booking.name || "mới"}** (${booking.phone || "N/A"}) vừa đăng ký **Cần Tư Vấn Lộ Trình 1-1**!`,
        });
      } catch (err) {
        console.error("[LeadListener] Failed to dispatch consultation booking alert:", err);
      }
    },
    { orderByField: "createdAt", limitCount: 5 }
  );

  // 2. Direct Contact Messages Listener
  const unsubContacts = listenCollection(
    "contact_messages",
    async (msg) => {
      if (msg.zaloDispatched === true) return;
      if (!isEventEnabled("notifyContactMessage")) return;
      try {
        const fp = `contact:${(msg.email || "").trim()}:${(msg.name || "").trim()}`;
        if (isDuplicateAlert(fp)) return;

        const msgPayload = buildContactMessage(msg);
        await notifyAdminAndChannel(zaloClient, getAlertChatId(), msgPayload, {
          urgent: true,
          pingText: `Học viên **${msg.name || "mới"}** vừa gửi lời nhắn liên hệ trực tiếp trên website!`,
        });
      } catch (err) {
        console.error("[LeadListener] Failed to dispatch contact message alert:", err);
      }
    },
    { orderByField: "createdAt", limitCount: 5 }
  );

  // 3. Direct Placement Test Submissions Listener
  const unsubPlacement = listenCollection(
    "placement_test_submissions",
    async (submission) => {
      if (submission.zaloDispatched === true) return;
      if (!isEventEnabled("notifyPlacementSubmit")) return;
      try {
        const fp = `placement_submit:${(submission.phone || "").trim()}:${submission.score ?? ""}`;
        if (isDuplicateAlert(fp)) return;

        const msgPayload = buildPlacementTestMessage(submission);
        await notifyAdminAndChannel(zaloClient, getAlertChatId(), msgPayload, {
          urgent: true,
          pingText: `Thí sinh **${submission.candidateName || "mới"}** (${submission.phone || "N/A"}) vừa nộp bài **Kiểm Tra Đầu Vào** (${submission.score ?? 0}/${submission.totalQuestions || 17} câu)!`,
        });
      } catch (err) {
        console.error("[PlacementListener] Failed to dispatch placement submission alert:", err);
      }
    },
    { orderByField: "submittedAt", limitCount: 5 }
  );

  return () => {
    unsubBookings?.();
    unsubContacts?.();
    unsubPlacement?.();
  };
};

export default {
  startLeadAndPlacementListener,
  isDuplicateAlert,
};
