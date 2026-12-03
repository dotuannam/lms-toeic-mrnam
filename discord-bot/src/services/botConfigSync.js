import { ActivityType } from "discord.js";
import { listenDoc } from "../config/firebase.js";
import config from "../config/env.js";

const ACTIVITY_TYPE_MAP = {
  Watching: ActivityType.Watching,
  Playing: ActivityType.Playing,
  Listening: ActivityType.Listening,
  Competing: ActivityType.Competing,
};

let liveBotConfig = {
  enabled: true,
  adminUserId: config.discord.adminUserId || "446252613160271882",
  enableDirectMessage: true,
  enableUrgentMention: true,
  customPingPrefix: "Có thông báo học viên mới ngay lúc này!",
  channels: {
    alerts: config.discord.channels.alerts || "",
    auditLog: config.discord.channels.auditLog || "",
    dailyReports: config.discord.channels.dailyReports || "",
  },
  presence: {
    status: "online",
    activityType: "Watching",
    activityText: "LMS TOEIC MR.NAM • /logs, /student",
  },
  branding: {
    footerText: "",
  },
  toggles: {
    notifyConsultationClick: true,
    notifyConsultationBooking: true,
    notifyContactMessage: true,
    notifyPlacementOpen: true,
    notifyPlacementStart: true,
    notifyPlacementSubmit: true,
    notifyPaymentIncome: true,
    notifySystemAuditLogs: true,
  },
  schedules: {
    enableMorningBriefing: true,
    morningTime: "07:30",
    enableEveningBriefing: true,
    eveningTime: "22:00",
    enableAbsentAlertCheck: true,
    absentCheckIntervalHours: 3,
    absentThreshold: 2,
  },
};

export const getLiveBotConfig = () => liveBotConfig;

export const isEventEnabled = (toggleKey) => {
  if (liveBotConfig.enabled === false) return false;
  if (!toggleKey) return true;
  return liveBotConfig.toggles?.[toggleKey] !== false;
};

export const applyLivePresence = (client) => {
  if (!client?.user) return;
  try {
    const p = liveBotConfig.presence || {};
    const actType = ACTIVITY_TYPE_MAP[p.activityType] ?? ActivityType.Watching;
    const actText = (p.activityText || "LMS TOEIC MR.NAM").trim();
    const status = ["online", "idle", "dnd"].includes(p.status) ? p.status : "online";

    client.user.setPresence({
      activities: [{ name: actText, type: actType }],
      status,
    });
  } catch (err) {
    console.warn("[BotConfigSync] Presence update warning:", err.message);
  }
};

export const startBotConfigListener = (client, onScheduleChange) => {
  console.log("⚙️ [BotConfigSync] Listening to Firestore system_settings/discord_bot_config in real time...");

  return listenDoc("system_settings", "discord_bot_config", (docData) => {
    const prevScheduleKey = JSON.stringify(liveBotConfig.schedules);

    liveBotConfig = {
      ...liveBotConfig,
      ...docData,
      channels: {
        ...liveBotConfig.channels,
        ...(docData.channels || {}),
      },
      presence: {
        ...liveBotConfig.presence,
        ...(docData.presence || {}),
      },
      branding: {
        ...liveBotConfig.branding,
        ...(docData.branding || {}),
      },
      toggles: {
        ...liveBotConfig.toggles,
        ...(docData.toggles || {}),
      },
      schedules: {
        ...liveBotConfig.schedules,
        ...(docData.schedules || {}),
      },
    };

    // Synchronize runtime channel IDs & admin ID into shared config object
    if (liveBotConfig.adminUserId?.trim()) {
      config.discord.adminUserId = liveBotConfig.adminUserId.trim();
    }
    if (liveBotConfig.channels.alerts?.trim()) {
      config.discord.channels.alerts = liveBotConfig.channels.alerts.trim();
    }
    if (liveBotConfig.channels.auditLog?.trim()) {
      config.discord.channels.auditLog = liveBotConfig.channels.auditLog.trim();
    }
    if (liveBotConfig.channels.dailyReports?.trim()) {
      config.discord.channels.dailyReports = liveBotConfig.channels.dailyReports.trim();
    }

    // Apply live presence immediately on Discord
    applyLivePresence(client);

    // Hot-reload cron schedules if changed
    const nextScheduleKey = JSON.stringify(liveBotConfig.schedules);
    if (prevScheduleKey !== nextScheduleKey && typeof onScheduleChange === "function") {
      onScheduleChange(liveBotConfig);
    }

    console.log("🔄 [BotConfigSync] Applied live customization from Admin Dashboard!");
  });
};

export default {
  getLiveBotConfig,
  isEventEnabled,
  applyLivePresence,
  startBotConfigListener,
};
