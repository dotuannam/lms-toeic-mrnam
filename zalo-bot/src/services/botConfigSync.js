import { listenDoc, saveDocById } from "../config/firebase.js";
import config from "../config/env.js";

const ZALO_CONFIG_DOC_ID = "zalo_bot_config";

let liveBotConfig = {
  enabled: true,
  adminChatId: config.zalo.adminChatId || "7cfec72fd7613e3f6770",
  enableDirectMessage: true,
  enableUrgentHeader: true,
  customPingPrefix: "Có thông báo học viên mới ngay lúc này!",
  botDisplayName: "Bot LMS TOEIC",
  botAccountName: "bot.rCHuRQlR",
  groupInviteUrl: config.zalo.groupInviteUrl,
  botCreatorUrl: config.zalo.botCreatorUrl,
  channels: {
    alerts: config.zalo.channels.alerts || "7cfec72fd7613e3f6770",
    auditLog: config.zalo.channels.auditLog || "7cfec72fd7613e3f6770",
    dailyReports: config.zalo.channels.dailyReports || "7cfec72fd7613e3f6770",
  },
  branding: {
    footerText: "TOEIC MR.NAM LMS • Quản Trị Thời Gian Thực Qua Zalo",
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
  discoveredChats: [],
};

// In-memory map of recent Zalo chats that interacted with the bot
const discoveredChatsMap = new Map();

export const getLiveBotConfig = () => liveBotConfig;

export const getDiscoveredChats = () => {
  const fromMemory = Array.from(discoveredChatsMap.values());
  const fromConfig = Array.isArray(liveBotConfig.discoveredChats)
    ? liveBotConfig.discoveredChats
    : [];

  const merged = new Map();
  for (const item of [...fromConfig, ...fromMemory]) {
    if (item?.chatId) {
      merged.set(String(item.chatId), item);
    }
  }
  return Array.from(merged.values())
    .sort((a, b) => (b.lastSeenTimestamp || 0) - (a.lastSeenTimestamp || 0))
    .slice(0, 12);
};

/**
 * Record an incoming Zalo conversation so Admin can bind its chat_id in 1 click on Admin Dashboard
 */
export const recordDiscoveredChat = async (messageObj) => {
  if (!messageObj?.chat?.id) return null;
  const chatId = String(messageObj.chat.id).trim();
  const chatType = messageObj.chat.chat_type || "PRIVATE";
  const senderName = messageObj.from?.display_name || "Người dùng Zalo";
  const senderId = String(messageObj.from?.id || "");

  const entry = {
    chatId,
    chatType,
    label:
      chatType === "GROUP"
        ? `Nhóm Zalo (tương tác bởi ${senderName})`
        : `${senderName} (Chat riêng 1-1)`,
    senderName,
    senderId,
    lastSeenAt: new Date().toISOString(),
    lastSeenTimestamp: Date.now(),
  };

  discoveredChatsMap.set(chatId, entry);
  const nextList = getDiscoveredChats();
  liveBotConfig.discoveredChats = nextList;

  // Non-blocking attempt to sync discoveredChats to Firestore
  try {
    await saveDocById("system_settings", ZALO_CONFIG_DOC_ID, {
      discoveredChats: nextList,
    });
  } catch {
    // Ignore if running under unauthenticated Client SDK; Health endpoint still exposes getDiscoveredChats()
  }

  return entry;
};

/**
 * Bind a chat_id to a specific notification route ("all" | "admin" | "alerts" | "reports" | "audit")
 */
export const bindChatToRoute = async (route, chatId) => {
  const cleanId = String(chatId || "").trim();
  if (!cleanId) return null;

  const updatedChannels = { ...liveBotConfig.channels };
  let updatedAdminChatId = liveBotConfig.adminChatId;

  if (route === "all") {
    updatedAdminChatId = cleanId;
    updatedChannels.alerts = cleanId;
    updatedChannels.dailyReports = cleanId;
    updatedChannels.auditLog = cleanId;
  } else if (route === "admin") {
    updatedAdminChatId = cleanId;
  } else if (route === "alerts") {
    updatedChannels.alerts = cleanId;
  } else if (route === "reports" || route === "dailyReports") {
    updatedChannels.dailyReports = cleanId;
  } else if (route === "audit" || route === "auditLog") {
    updatedChannels.auditLog = cleanId;
  } else {
    return null;
  }

  liveBotConfig = {
    ...liveBotConfig,
    adminChatId: updatedAdminChatId,
    channels: updatedChannels,
  };

  config.zalo.adminChatId = updatedAdminChatId;
  config.zalo.channels = { ...updatedChannels };

  try {
    await saveDocById("system_settings", ZALO_CONFIG_DOC_ID, {
      adminChatId: updatedAdminChatId,
      channels: updatedChannels,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Kept in runtime memory even if Firestore client lacks write auth
  }

  return liveBotConfig;
};

export const isEventEnabled = (toggleKey) => {
  if (liveBotConfig.enabled === false) return false;
  if (!toggleKey) return true;
  return liveBotConfig.toggles?.[toggleKey] !== false;
};

export const startBotConfigListener = (onScheduleChange, zaloClient = null) => {
  console.log(`⚙️ [BotConfigSync] Listening to Firestore system_settings/${ZALO_CONFIG_DOC_ID} in real time...`);

  return listenDoc("system_settings", ZALO_CONFIG_DOC_ID, (docData) => {
    const prevScheduleKey = JSON.stringify(liveBotConfig.schedules);

    liveBotConfig = {
      ...liveBotConfig,
      ...docData,
      channels: {
        ...liveBotConfig.channels,
        ...(docData.channels || {}),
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
      discoveredChats: Array.isArray(docData.discoveredChats)
        ? docData.discoveredChats
        : liveBotConfig.discoveredChats,
    };

    const incomingToken = typeof docData.botToken === "string" ? docData.botToken.trim() : "";
    if (/^\d{8,}:[A-Za-z0-9_-]{20,}$/.test(incomingToken)) {
      config.zalo.token = incomingToken;
      if (zaloClient) {
        zaloClient.token = incomingToken;
      }
    }
    if (typeof liveBotConfig.adminChatId === "string" && liveBotConfig.adminChatId.trim()) {
      config.zalo.adminChatId = liveBotConfig.adminChatId.trim();
    }
    if (liveBotConfig.channels.alerts?.trim()) {
      config.zalo.channels.alerts = liveBotConfig.channels.alerts.trim();
    }
    if (liveBotConfig.channels.auditLog?.trim()) {
      config.zalo.channels.auditLog = liveBotConfig.channels.auditLog.trim();
    }
    if (liveBotConfig.channels.dailyReports?.trim()) {
      config.zalo.channels.dailyReports = liveBotConfig.channels.dailyReports.trim();
    }

    const nextScheduleKey = JSON.stringify(liveBotConfig.schedules);
    if (prevScheduleKey !== nextScheduleKey && typeof onScheduleChange === "function") {
      onScheduleChange(liveBotConfig);
    }

    console.log("🔄 [BotConfigSync] Applied live Zalo Bot customization from Admin Dashboard!");
  });
};

export default {
  getLiveBotConfig,
  getDiscoveredChats,
  recordDiscoveredChat,
  bindChatToRoute,
  isEventEnabled,
  startBotConfigListener,
};
