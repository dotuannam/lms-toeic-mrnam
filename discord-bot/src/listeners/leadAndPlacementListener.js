import { listenCollection } from "../config/firebase.js";
import {
  buildConsultationBookingEmbed,
  buildContactMessageEmbed,
  buildPlacementTestEmbed,
} from "../utils/embedBuilder.js";
import { notifyAdminAndChannel } from "../utils/notifier.js";
import config from "../config/env.js";

// Shared short-lived deduplication cache (prevents double alerts when both direct collection & activity_logs fire)
const recentDispatchedFingerprints = new Map();

export const isDuplicateAlert = (fingerprint, ttlMs = 45000) => {
  if (!fingerprint) return false;
  const now = Date.now();
  // Cleanup expired entries
  for (const [key, exp] of recentDispatchedFingerprints.entries()) {
    if (exp <= now) recentDispatchedFingerprints.delete(key);
  }
  if (recentDispatchedFingerprints.has(fingerprint)) {
    return true;
  }
  recentDispatchedFingerprints.set(fingerprint, now + ttlMs);
  return false;
};

/**
 * Real-time listeners for:
 *  1. consultation_bookings (Student submits 1-1 Consultation Booking Form)
 *  2. contact_messages (Student submits Contact / Inquiry message)
 *  3. placement_test_submissions (Student completes 17-question Placement Test)
 */
export const startLeadAndPlacementListener = (client) => {
  const alertChannelId = config.discord.channels.alerts || config.discord.channels.auditLog;

  console.log(
    `🎧 [Lead&PlacementListener] Watching consultation_bookings, contact_messages & placement_test_submissions (Channel: ${alertChannelId || "auto"} + Admin DM)...`
  );

  // 1. Consultation Bookings Listener
  const unsubBookings = listenCollection(
    "consultation_bookings",
    async (booking) => {
      try {
        const fp = `booking:${(booking.phone || "").trim()}:${(booking.program || "").trim()}`;
        if (isDuplicateAlert(fp)) return;

        const embed = buildConsultationBookingEmbed(booking);
        await notifyAdminAndChannel(
          client,
          alertChannelId,
          { embeds: [embed] },
          {
            urgent: true,
            pingText: `Học viên **${booking.name || "mới"}** (\`${booking.phone || "N/A"}\`) vừa bấm đăng ký **Cần Tư Vấn Lộ Trình**!`,
          }
        );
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
      try {
        const fp = `contact:${(msg.email || "").trim()}:${(msg.name || "").trim()}`;
        if (isDuplicateAlert(fp)) return;

        const embed = buildContactMessageEmbed(msg);
        await notifyAdminAndChannel(
          client,
          alertChannelId,
          { embeds: [embed] },
          {
            urgent: true,
            pingText: `Học viên **${msg.name || "mới"}** vừa gửi lời nhắn liên hệ / cần tư vấn!`,
          }
        );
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
      try {
        const fp = `placement_submit:${(submission.phone || "").trim()}:${submission.score ?? ""}`;
        if (isDuplicateAlert(fp)) return;

        const embed = buildPlacementTestEmbed(submission);
        await notifyAdminAndChannel(
          client,
          alertChannelId,
          { embeds: [embed] },
          {
            urgent: true,
            pingText: `Thí sinh **${submission.candidateName || "mới"}** (\`${submission.phone || "N/A"}\`) vừa hoàn thành **Bài Kiểm Tra Đầu Vào** (${submission.score ?? 0}/${submission.totalQuestions || 17} câu)!`,
          }
        );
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
