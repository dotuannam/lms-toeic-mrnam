import config from "../config/env.js";
import { getLiveBotConfig } from "../services/botConfigSync.js";

/**
 * Dispatch message payload to both the targeted channel AND the Admin's Direct Message (DM).
 * Dynamically respects live Admin Dashboard customizations (enabled, DM toggle, @mention toggle, custom footer & ping text).
 */
export const notifyAdminAndChannel = async (client, channelId, payload, options = {}) => {
  const liveCfg = getLiveBotConfig();
  const {
    urgent = false,
    pingText = "",
    bypassMasterSwitch = false,
    dmOnly = false,
  } = options;

  if (!bypassMasterSwitch && liveCfg.enabled === false) {
    return;
  }

  // Apply custom embed footer if configured in Admin Dashboard
  const customFooter = liveCfg.branding?.footerText?.trim();
  if (customFooter && Array.isArray(payload.embeds)) {
    payload.embeds.forEach((emb) => {
      if (typeof emb.setFooter === "function") {
        emb.setFooter({ text: customFooter });
      }
    });
  }

  const effectivePingText = pingText || liveCfg.customPingPrefix || "Có thông báo mới từ hệ thống LMS!";
  const adminId =
    liveCfg.adminUserId?.trim() ||
    config.discord.adminUserId ||
    client.guilds.cache.first()?.ownerId;

  const shouldMention = urgent && liveCfg.enableUrgentMention !== false;

  // 1. Send to channel (unless dmOnly)
  if (!dmOnly && channelId) {
    try {
      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (channel && channel.isTextBased()) {
        const channelPayload =
          shouldMention && adminId && !payload.content
            ? { ...payload, content: `🔔 <@${adminId}> ${effectivePingText}` }
            : payload;
        await channel.send(channelPayload);
      }
    } catch (e) {
      console.warn("[Notifier] Channel send warning:", e.message);
    }
  }

  // 2. Automatically send to Admin's Direct Message (DM) if enabled (or dmOnly)
  if (adminId && (dmOnly || liveCfg.enableDirectMessage !== false)) {
    try {
      const adminUser = await client.users.fetch(adminId).catch(() => null);
      if (adminUser) {
        const dmPayload =
          urgent && !payload.content
            ? { ...payload, content: `🔔 **THÔNG BÁO TỨC THÌ:** ${effectivePingText}` }
            : payload;
        await adminUser.send(dmPayload);
      }
    } catch (e) {
      console.warn("[Notifier] Admin DM warning:", e.message);
    }
  }
};

export default {
  notifyAdminAndChannel,
};
