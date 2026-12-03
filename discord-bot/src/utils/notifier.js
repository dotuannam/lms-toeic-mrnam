import config from "../config/env.js";

/**
 * Dispatch message payload to both the targeted channel AND the Admin's Direct Message (DM).
 * When options.urgent === true, prepends an @mention of the Admin in the channel message
 * so Discord triggers an immediate push notification on mobile & desktop!
 */
export const notifyAdminAndChannel = async (client, channelId, payload, options = {}) => {
  const { urgent = false, pingText = "Có thông báo học viên mới ngay lúc này!" } = options;
  const adminId = config.discord.adminUserId || client.guilds.cache.first()?.ownerId;

  // 1. Send to channel (with @mention when urgent)
  if (channelId) {
    try {
      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (channel && channel.isTextBased()) {
        const channelPayload =
          urgent && adminId && !payload.content
            ? { ...payload, content: `🔔 <@${adminId}> ${pingText}` }
            : payload;
        await channel.send(channelPayload);
      }
    } catch (e) {
      console.warn("[Notifier] Channel send warning:", e.message);
    }
  }

  // 2. Automatically send to Admin's Direct Message (DM)
  if (adminId) {
    try {
      const adminUser = await client.users.fetch(adminId).catch(() => null);
      if (adminUser) {
        const dmPayload =
          urgent && !payload.content
            ? { ...payload, content: `🔔 **THÔNG BÁO TỨC THÌ:** ${pingText}` }
            : payload;
        await adminUser.send(dmPayload);
      }
    } catch (e) {
      // Direct messages might be blocked if user turned off DMs in server settings
      console.warn("[Notifier] Admin DM warning:", e.message);
    }
  }
};

export default {
  notifyAdminAndChannel,
};
