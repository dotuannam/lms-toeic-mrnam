import { listenCollection } from "../config/firebase.js";
import {
  buildAuditLogEmbed,
  buildPlacementTestEmbed,
  buildPlacementStartEmbed,
  buildConsultationClickEmbed,
} from "../utils/embedBuilder.js";
import { notifyAdminAndChannel } from "../utils/notifier.js";
import { isDuplicateAlert } from "./leadAndPlacementListener.js";
import config from "../config/env.js";

/**
 * Start listening to activity_logs in real-time
 */
export const startAuditLogListener = (client) => {
  const auditChannelId = config.discord.channels.auditLog;
  const alertChannelId = config.discord.channels.alerts || auditChannelId;

  console.log(
    `🎧 [AuditListener] Watching activity_logs (Broadcasting to channel ${auditChannelId || "auto"} & Admin DM)...`
  );

  return listenCollection(
    "activity_logs",
    async (logData) => {
      try {
        const action = logData.action || "";
        const meta = logData.metadata || {};

        // 1. Placement Test Completed
        if (action === "PLACEMENT_TEST_SUBMISSION") {
          const fp = `placement_submit:${(meta.phone || "").trim()}:${meta.score ?? ""}`;
          if (isDuplicateAlert(fp)) return;

          const embed = buildPlacementTestEmbed(logData);
          await notifyAdminAndChannel(
            client,
            alertChannelId,
            { embeds: [embed] },
            {
              urgent: true,
              pingText: `Thí sinh **${meta.candidateName || logData.targetName || "mới"}** (\`${meta.phone || "N/A"}\`) vừa hoàn thành **Bài Kiểm Tra Đầu Vào** (${meta.score ?? 0}/${meta.totalQuestions || 17} câu)!`,
            }
          );
          return;
        }

        // 2. Placement Test Started or Opened
        if (action === "PLACEMENT_TEST_START" || action === "PLACEMENT_TEST_OPEN") {
          const embed = buildPlacementStartEmbed(logData);
          const pingMsg =
            action === "PLACEMENT_TEST_START"
              ? `Thí sinh **${meta.candidateName || "mới"}** (\`${meta.phone || "N/A"}\`) vừa **Bắt Đầu Làm Bài Kiểm Tra Đầu Vào**!`
              : `Có học viên vừa bấm mở trang **Kiểm Tra Đầu Vào** trên website!`;
          await notifyAdminAndChannel(
            client,
            alertChannelId,
            { embeds: [embed] },
            { urgent: true, pingText: pingMsg }
          );
          return;
        }

        // 3. Student Clicked "Need Consultation" / Package CTA Button
        if (action === "CONSULTATION_CLICK") {
          const embed = buildConsultationClickEmbed(logData);
          const who = meta.studentName || "Một học viên";
          await notifyAdminAndChannel(
            client,
            alertChannelId,
            { embeds: [embed] },
            {
              urgent: true,
              pingText: `**${who}** vừa bấm nút **Cần Tư Vấn** (${meta.program || "Lộ trình TOEIC"}) trên website!`,
            }
          );
          return;
        }

        // 4. Skip duplicate booking/contact logs if handled by direct collection listeners
        if (action === "CONSULTATION_BOOKING") {
          const fp = `booking:${(meta.phone || "").trim()}:${(meta.program || "").trim()}`;
          if (isDuplicateAlert(fp)) return;
        }

        // 5. Standard System Audit Logs
        const embed = buildAuditLogEmbed(logData);
        await notifyAdminAndChannel(client, auditChannelId, { embeds: [embed] });
      } catch (err) {
        console.error("[AuditListener] Failed to dispatch log embed:", err);
      }
    },
    { orderByField: "createdAt", limitCount: 5 }
  );
};

export default {
  startAuditLogListener,
};
