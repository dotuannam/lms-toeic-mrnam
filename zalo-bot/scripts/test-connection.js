import dns from "dns";
import config from "../src/config/env.js";

dns.setDefaultResultOrder("ipv4first");
import { initFirebase, fetchCollectionDocs } from "../src/config/firebase.js";
import ZaloBotClient from "../src/services/zaloClient.js";

console.log("=================================================");
console.log("🔍 KIỂM TRA KẾT NỐI HỆ THỐNG LMS & ZALO BOT API");
console.log("=================================================");

const runDiagnostics = async () => {
  // 1. Check Zalo Bot Token via getMe
  console.log("\n1️⃣ Kiểm tra Token Zalo Bot (getMe)...");
  if (!config.zalo.token) {
    console.error("❌ ZALO_BOT_TOKEN chưa được thiết lập trong zalo-bot/.env!");
    process.exit(1);
  }

  const zaloClient = new ZaloBotClient({
    token: config.zalo.token,
    apiBaseUrl: config.zalo.apiBaseUrl,
    webhookSecret: config.zalo.webhookSecret,
  });

  try {
    const me = await zaloClient.getMe();
    console.log(`✅ Kết nối Zalo Bot thành công!`);
    console.log(`   • Tên Bot:       ${me.display_name}`);
    console.log(`   • Account Name:  @${me.account_name}`);
    console.log(`   • Bot ID:        ${me.id}`);
    console.log(`   • Gói tài khoản: ${me.account_type}`);
    console.log(`   • Vào nhóm Zalo: ${me.can_join_groups ? "Được phép" : "Không"}`);
    console.log(`   • Link mời nhóm: ${config.zalo.groupInviteUrl}`);

    const wh = await zaloClient.getWebhookInfo();
    console.log(`   • Webhook hiện tại: ${wh?.url ? wh.url : "Chưa bật (Sẵn sàng dùng Long Polling getUpdates)"}`);
  } catch (err) {
    console.error("❌ Token Zalo Bot không hợp lệ hoặc kết nối thất bại:", err.message);
    process.exit(1);
  }

  // 2. Check Firebase Firestore Connection
  console.log("\n2️⃣ Kiểm tra kết nối Cơ sở dữ liệu Firebase Firestore...");
  try {
    const { isUsingAdmin } = initFirebase();
    console.log(
      `   • Chế độ SDK: ${
        isUsingAdmin
          ? "Firebase Admin SDK (Service Account - Toàn quyền)"
          : "Firebase Client SDK (Chế độ dự phòng)"
      }`
    );
    try {
      const classes = await fetchCollectionDocs("classes", { limitCount: 3 });
      console.log(`   • Truy vấn thử collection 'classes': Thành công (${classes.length} bản ghi mẫu).`);
    } catch (readErr) {
      console.log(
        `   • Lưu ý quyền đọc Firestore: ${readErr.message} (Hãy thêm serviceAccountKey.json để đọc toàn bộ collection nội bộ).`
      );
    }
  } catch (err) {
    console.error("❌ Không thể khởi tạo Firebase:", err.message);
  }

  // 3. Check Configured Chat IDs
  console.log("\n3️⃣ Kiểm tra Zalo Chat IDs trong .env (có thể gán động trên Admin Dashboard):");
  console.log(`   • Admin DM Chat ID:   ${config.zalo.adminChatId || "ℹ️ Sẽ đồng bộ từ Admin Dashboard / lệnh /bind"}`);
  console.log(`   • Kênh Alerts:        ${config.zalo.channels.alerts || "ℹ️ Sẽ đồng bộ từ Admin Dashboard / lệnh /bind"}`);
  console.log(`   • Kênh Daily Reports: ${config.zalo.channels.dailyReports || "ℹ️ Sẽ đồng bộ từ Admin Dashboard / lệnh /bind"}`);
  console.log(`   • Kênh Audit Log:     ${config.zalo.channels.auditLog || "ℹ️ Sẽ đồng bộ từ Admin Dashboard / lệnh /bind"}`);

  console.log("\n🎉 Hoàn tất kiểm tra kết nối Zalo Bot!");
  process.exit(0);
};

runDiagnostics();
