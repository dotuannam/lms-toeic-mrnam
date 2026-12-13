import { listenCollection } from "../config/firebase.js";
import { buildAlertMessage } from "../utils/messageBuilder.js";
import { formatVND, formatDateTimeVN } from "../utils/formatters.js";
import { notifyAdminAndChannel } from "../utils/notifier.js";
import { getLiveBotConfig, isEventEnabled } from "../services/botConfigSync.js";
import config from "../config/env.js";

/**
 * Start listening to new financial payments in real-time
 */
export const startPaymentListener = (zaloClient) => {
  console.log("🎧 [PaymentListener] Watching ledger transactions (Broadcasting to Zalo group & Admin DM)...");

  return listenCollection(
    "ledger",
    async (txData) => {
      if (txData.zaloDispatched === true) return;
      if (txData.type !== "income") return;
      if (!isEventEnabled("notifyPaymentIncome")) return;
      const chatId = getLiveBotConfig().channels?.alerts || config.zalo.channels.alerts;

      try {
        const msgPayload = buildAlertMessage(
          "success",
          "GIAO DỊCH THU HỌC PHÍ MỚI THÀNH CÔNG",
          "Hệ thống vừa ghi nhận một khoản thu mới vào sổ quỹ trung tâm:",
          [
            {
              name: "💵 Số tiền",
              value: `**${formatVND(txData.amount)}**`,
            },
            {
              name: "💳 Phương thức",
              value: `${txData.paymentMethod || "Chuyển khoản"}`,
            },
            {
              name: "📝 Nội dung",
              value: txData.description || txData.category || "Thu học phí",
            },
            {
              name: "👤 Người phụ trách",
              value: txData.createdBy || "Admin",
            },
            {
              name: "⏰ Thời gian",
              value: formatDateTimeVN(txData.createdAt || Date.now()),
            },
          ]
        );

        await notifyAdminAndChannel(zaloClient, chatId, msgPayload);
      } catch (err) {
        console.error("[PaymentListener] Error dispatching payment alert:", err);
      }
    },
    { orderByField: "createdAt", limitCount: 5 }
  );
};

export default {
  startPaymentListener,
};
