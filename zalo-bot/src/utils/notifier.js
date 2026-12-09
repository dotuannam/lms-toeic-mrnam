import config from "../config/env.js";
import { getLiveBotConfig, getDiscoveredChats } from "../services/botConfigSync.js";
import { appendFooter } from "./messageBuilder.js";

/**
 * Dispatch formatted Zalo notification to targeted Group/Chat ID AND Admin's Direct Message Chat ID.
 * Deduplicates identical chat_ids automatically so a recipient never receives the same alert twice.
 */
export const notifyAdminAndChannel = async (
  zaloClient,
  channelChatId,
  messagePayload,
  options = {}
) => {
  const liveCfg = getLiveBotConfig();
  const {
    urgent = false,
    pingText = "",
    bypassMasterSwitch = false,
    dmOnly = false,
  } = options;

  if (!bypassMasterSwitch && liveCfg.enabled === false) {
    return { sentCount: 0, skipped: true };
  }

  const rawBody =
    typeof messagePayload === "string"
      ? messagePayload
      : messagePayload?.body || "";
  if (!rawBody) return { sentCount: 0 };

  const ts = messagePayload?.timestamp || new Date();
  const footerText =
    liveCfg.branding?.footerText?.trim() ||
    "TOEIC MR.NAM LMS • Quản Trị Thời Gian Thực Qua Zalo";

  const shouldAddUrgentHeader = urgent && liveCfg.enableUrgentHeader !== false;
  const effectivePingText =
    pingText || liveCfg.customPingPrefix || "Có thông báo mới từ hệ thống LMS!";

  const headerBlock = shouldAddUrgentHeader
    ? `🔔 **[THÔNG BÁO KHẨN]** ${effectivePingText}\n\n`
    : "";

  const finalText = appendFooter(`${headerBlock}${rawBody}`, footerText, ts);

  const adminChatId = (liveCfg.adminChatId || config.zalo.adminChatId || "").trim();
  const targetChannelId = (channelChatId || "").trim();

  // Build deduplicated target chat_id set
  const targetChatIds = new Set();

  if (!dmOnly && targetChannelId) {
    targetChatIds.add(targetChannelId);
  }

  if (adminChatId && (dmOnly || liveCfg.enableDirectMessage !== false)) {
    targetChatIds.add(adminChatId);
  }

  // Helpful fallback: if Admin hasn't pasted a chat_id yet in Dashboard,
  // check if there is exactly 1 discovered chat in this session and manual test ping was triggered
  if (targetChatIds.size === 0 && bypassMasterSwitch) {
    const discovered = getDiscoveredChats();
    if (discovered.length > 0) {
      targetChatIds.add(discovered[0].chatId);
    }
  }

  if (targetChatIds.size === 0) {
    console.warn(
      "⚠️ [ZaloNotifier] Chưa có Zalo Chat ID đích (Hãy nhắn /id hoặc /bind all cho Bot trên Zalo, hoặc chọn Chat ID trong Admin Dashboard)."
    );
    return { sentCount: 0 };
  }

  let sentCount = 0;
  for (const chatId of targetChatIds) {
    try {
      await zaloClient.sendMessage(chatId, finalText);
      sentCount += 1;
    } catch (err) {
      console.warn(`⚠️ [ZaloNotifier] Không thể gửi tin tới chat_id=${chatId}: ${err.message}`);
    }
  }

  return { sentCount };
};

export default {
  notifyAdminAndChannel,
};
