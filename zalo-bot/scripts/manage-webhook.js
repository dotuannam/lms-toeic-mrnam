import config from "../src/config/env.js";
import ZaloBotClient from "../src/services/zaloClient.js";

const action = (process.argv[2] || "info").toLowerCase();
const customUrl = process.argv[3] || config.zalo.webhookUrl;

if (!config.zalo.token) {
  console.error("❌ Thiếu ZALO_BOT_TOKEN trong zalo-bot/.env");
  process.exit(1);
}

const client = new ZaloBotClient({
  token: config.zalo.token,
  apiBaseUrl: config.zalo.apiBaseUrl,
  webhookSecret: config.zalo.webhookSecret,
});

const run = async () => {
  if (action === "info") {
    const info = await client.getWebhookInfo();
    console.log("📌 Thông tin Webhook hiện tại:", JSON.stringify(info, null, 2));
    return;
  }

  if (action === "set") {
    if (!customUrl) {
      console.error("❌ Vui lòng truyền URL HTTPS hoặc thiết lập ZALO_WEBHOOK_URL trong .env");
      console.error("Ví dụ: npm run webhook:set -- https://toeic-lms-zalo-bot.onrender.com/webhooks/zalo");
      process.exit(1);
    }
    const res = await client.setWebhook(customUrl, config.zalo.webhookSecret);
    console.log("✅ Đã đăng ký Webhook thành công:", JSON.stringify(res, null, 2));
    return;
  }

  if (action === "delete") {
    const res = await client.deleteWebhook();
    console.log("🗑️ Đã xóa cấu hình Webhook (Bot có thể dùng lại getUpdates):", JSON.stringify(res, null, 2));
    return;
  }

  if (action === "test") {
    const res = await client.testWebhook();
    console.log("🧪 Kết quả testWebhook từ Zalo:", JSON.stringify(res, null, 2));
    return;
  }

  console.error(`❌ Hành động không hợp lệ: ${action}. Hỗ trợ: info | set | delete | test`);
  process.exit(1);
};

run().catch((err) => {
  console.error("❌ Lỗi quản lý Webhook:", err.message);
  process.exit(1);
});
