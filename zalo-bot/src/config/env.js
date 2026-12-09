import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from zalo-bot root
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const config = {
  zalo: {
    token: (process.env.ZALO_BOT_TOKEN || "").trim(),
    apiBaseUrl: (process.env.ZALO_API_BASE_URL || "https://bot-api.zaloplatforms.com").replace(/\/+$/, ""),
    adminChatId: (process.env.ZALO_ADMIN_CHAT_ID || "").trim(),
    webhookUrl: (process.env.ZALO_WEBHOOK_URL || "").trim(),
    webhookSecret: (process.env.ZALO_WEBHOOK_SECRET || "toeic_mrnam_zalo_webhook_2026").trim(),
    groupInviteUrl:
      (process.env.ZALO_GROUP_INVITE_URL || "https://bot.zaloplatforms.com/groups/invite/bot.rCHuRQlR").trim(),
    botCreatorUrl: (process.env.ZALO_BOT_CREATOR_URL || "https://zalo.me/s/botcreator/").trim(),
    channels: {
      auditLog: (process.env.ZALO_CHAT_AUDIT_LOG || "").trim(),
      dailyReports: (process.env.ZALO_CHAT_DAILY_REPORTS || "").trim(),
      alerts: (process.env.ZALO_CHAT_ALERTS || "").trim(),
    },
  },
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || "auto-lms-43b1d",
    serviceAccountPath:
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
      path.resolve(__dirname, "../../serviceAccountKey.json"),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || "",
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
      : "",
  },
  cron: {
    morningBriefing: process.env.CRON_MORNING_BRIEFING || "30 7 * * *",
    eveningBriefing: process.env.CRON_EVENING_BRIEFING || "0 22 * * *",
    alertCheck: process.env.CRON_ALERT_CHECK || "0 */3 * * *",
    timezone: process.env.TIMEZONE || "Asia/Ho_Chi_Minh",
  },
  center: {
    name: "TOEIC MR.NAM",
    adminEmail: "dotuannamwork2809@gmail.com",
    website: "https://auto-lms-43b1d.web.app",
  },
};

/**
 * Validate essential environment variables before starting bot
 */
export const validateEnv = () => {
  const missing = [];

  if (!config.zalo.token) {
    missing.push("ZALO_BOT_TOKEN");
  }

  if (missing.length > 0) {
    throw new Error(
      `❌ Thiếu biến môi trường bắt buộc: ${missing.join(", ")}.\nVui lòng cấu hình trong file zalo-bot/.env.`
    );
  }

  if (
    !config.zalo.adminChatId &&
    !config.zalo.channels.alerts &&
    !config.zalo.channels.dailyReports &&
    !config.zalo.channels.auditLog
  ) {
    console.log(
      "ℹ️ [Config] Chưa thiết lập ZALO_CHAT_* cố định trong .env. Bot sẽ tự động đồng bộ Chat ID từ Admin Dashboard (Firestore) hoặc khi bạn nhắn /id, /bind cho Bot trên Zalo."
    );
  }
};

export default config;
