import { EmbedBuilder } from "discord.js";
import { listenCollection } from "../config/firebase.js";
import {
  COLORS,
  buildAuditLogEmbed,
  buildPlacementTestEmbed,
  buildPlacementStartEmbed,
  buildConsultationClickEmbed,
} from "../utils/embedBuilder.js";
import { notifyAdminAndChannel } from "../utils/notifier.js";
import { isDuplicateAlert } from "./leadAndPlacementListener.js";
import { getLiveBotConfig, isEventEnabled } from "../services/botConfigSync.js";
import {
  sendMorningBriefing,
  sendEveningBriefing,
  checkAndAlertAbsentees,
} from "../schedulers/dailyBriefing.js";
import config from "../config/env.js";

const handleRemoteAdminAction = async (client, logData) => {
  const meta = logData.metadata || {};
  const cmd = meta.commandType || "";
  const liveCfg = getLiveBotConfig();
  const alertCh = liveCfg.channels?.alerts || config.discord.channels.alerts;
  const auditCh = liveCfg.channels?.auditLog || config.discord.channels.auditLog;
  const reportCh = liveCfg.channels?.dailyReports || config.discord.channels.dailyReports;

  if (cmd === "TEST_PING") {
    const testEmbed = new EmbedBuilder()
      .setTitle("🔔 KIỂM TRA KẾT NỐI DISCORD BOT THÀNH CÔNG!")
      .setColor(COLORS.SUCCESS)
      .setDescription(
        "Tin nhắn thử nghiệm được kích hoạt trực tiếp từ **Admin Dashboard** của LMS TOEIC MR.NAM.\n" +
        "✅ Hệ thống thông báo tức thì (`@mention` + `Direct Message`) đang hoạt động hoàn hảo!"
      )
      .setTimestamp();

    await notifyAdminAndChannel(
      client,
      alertCh,
      { embeds: [testEmbed] },
      {
        urgent: true,
        pingText: "Kiểm tra chuông thông báo từ Admin Dashboard thành công!",
        bypassMasterSwitch: true,
      }
    );
    return;
  }

  if (cmd === "RUN_MORNING_BRIEFING") {
    await sendMorningBriefing(client, true);
    return;
  }

  if (cmd === "RUN_EVENING_BRIEFING") {
    await sendEveningBriefing(client, true);
    return;
  }

  if (cmd === "RUN_ABSENT_CHECK") {
    await checkAndAlertAbsentees(client, true);
    return;
  }

  if (cmd === "CUSTOM_BROADCAST") {
    const colorVal = COLORS[meta.color] || COLORS.PRIMARY;
    const customEmbed = new EmbedBuilder()
      .setTitle(meta.title || "📢 Thông Báo Điều Hành Từ Admin Dashboard")
      .setColor(colorVal)
      .setDescription(meta.message || "(Không có nội dung)")
      .setTimestamp();

    const targetMap = {
      alerts: alertCh,
      dailyReports: reportCh,
      auditLog: auditCh,
      dm_only: null,
    };

    const targetChannelId = targetMap[meta.target] ?? alertCh;
    await notifyAdminAndChannel(
      client,
      targetChannelId,
      { embeds: [customEmbed] },
      {
        urgent: Boolean(meta.mentionAdmin),
        pingText: meta.title || "Thông báo mới từ Admin Dashboard!",
        bypassMasterSwitch: true,
        dmOnly: meta.target === "dm_only",
      }
    );
  }
};

/**
 * Start listening to activity_logs in real-time
 */
export const startAuditLogListener = (client) => {
  console.log(`🎧 [AuditListener] Watching activity_logs & remote Admin Dashboard commands...`);

  return listenCollection(
    "activity_logs",
    async (logData) => {
      try {
        const action = logData.action || "";
        const meta = logData.metadata || {};
        const liveCfg = getLiveBotConfig();
        const auditChannelId = liveCfg.channels?.auditLog || config.discord.channels.auditLog;
        const alertChannelId =
          liveCfg.channels?.alerts || config.discord.channels.alerts || auditChannelId;

        // 0. Remote Command triggered from Admin Dashboard
        if (action === "DISCORD_BOT_REMOTE_ACTION") {
          await handleRemoteAdminAction(client, logData);
          return;
        }

        // 1. Placement Test Completed
        if (action === "PLACEMENT_TEST_SUBMISSION") {
          if (!isEventEnabled("notifyPlacementSubmit")) return;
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
          const toggleKey =
            action === "PLACEMENT_TEST_START" ? "notifyPlacementStart" : "notifyPlacementOpen";
          if (!isEventEnabled(toggleKey)) return;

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
          if (!isEventEnabled("notifyConsultationClick")) return;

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

        // 4. Skip duplicate booking logs handled by direct collection listener
        if (action === "CONSULTATION_BOOKING") {
          if (!isEventEnabled("notifyConsultationBooking")) return;
          const fp = `booking:${(meta.phone || "").trim()}:${(meta.program || "").trim()}`;
          if (isDuplicateAlert(fp)) return;
        }

        // 5. Standard System Audit Logs
        if (!isEventEnabled("notifySystemAuditLogs")) return;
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
