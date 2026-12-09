# 🤖 LMS Zalo Bot — TOEIC MR.NAM (`Bot LMS TOEIC`)

Hệ thống **Zalo Bot quản trị điều hành, cảnh báo học viên thời gian thực và giám sát lịch sử hoạt động (Audit Trail)** tích hợp chính thức với [Zalo Bot Platform (`bot.zaloplatforms.com`)](https://bot.zaloplatforms.com/docs/build-your-bot/) và cơ sở dữ liệu **Firebase Firestore** của **LMS TOEIC MR.NAM** (thay thế hoàn toàn Discord Bot cũ).

---

## 🌟 Thông Tin Bot & Liên Kết Nhanh

- **Tên hiển thị:** `Bot LMS TOEIC` (`@bot.rCHuRQlR`)
- **Quản lý Bot trên Zalo:** https://zalo.me/s/botcreator/
- **Link mời Bot vào Nhóm Zalo điều hành:** https://bot.zaloplatforms.com/groups/invite/bot.rCHuRQlR
- **Tài liệu Zalo Bot API:** https://bot.zaloplatforms.com/docs/build-your-bot/

---

## ⚡ Tính Năng Cốt Lõi

1. **Cảnh báo Tư vấn & Kiểm tra đầu vào tức thì (< 1 giây):**
   - Báo ngay về Zalo cá nhân của Admin & Nhóm Zalo điều hành khi học viên bấm **Cần Tư Vấn**, gửi **Form Hẹn Lịch 1-1**, gửi **Tin nhắn Liên hệ**, mở hoặc bắt đầu làm **Bài Test Xếp Lớp 10 Phút**, và gửi bảng điểm chi tiết 17 câu Nghe/Đọc ngay khi nộp bài (kèm link `https://zalo.me/<SĐT>` để nhắn Zalo chỉ với 1 chạm).
2. **Báo cáo tự động theo lịch (Cron GMT+7) & Cảnh báo Thu học phí:**
   - `07:30` sáng: Báo cáo lịch các lớp học diễn ra trong ngày.
   - `22:00` tối: Báo cáo tổng kết doanh thu học phí, sĩ số chuyên cần và vận hành cuối ngày.
   - Định kỳ mỗi 3 giờ: Quét tự động học viên vắng không phép liên tiếp.
3. **Hệ thống 12 Lệnh Chat trực tiếp trên Zalo (1-1 & Nhóm `@Bot LMS TOEIC`):**
   - `/help`, `/id`, `/bind <all|admin|alerts|reports|audit>`, `/status`
   - `/student <mã HV | SĐT | tên>` — Hồ sơ học viên, lớp học, công nợ, điểm gần nhất
   - `/class <mã lớp | tên>` — Thông tin lớp học, giảng viên, lịch học
   - `/attendance [mã lớp]` — Điểm danh & danh sách học viên vắng hôm nay
   - `/score <mã HV | SĐT | tên>` — Lịch sử bảng điểm chi tiết
   - `/finance [today|week|month]` — Báo cáo thu/chi, lợi nhuận ròng & công nợ
   - `/check-alerts` — Quét nóng học viên vắng học & nợ học phí
   - `/logs [today | user <từ khóa>]` — Nhật ký hoạt động hệ thống
   - `/export-logs [days]` — Xuất file Excel/CSV (chuẩn UTF-8 BOM hiển thị tiếng Việt) từ 1–90 ngày và gửi trực tiếp qua Zalo (`sendFile`)!
4. **Hỗ trợ song song Long Polling (`getUpdates`) & Production Webhook (`X-Bot-Api-Secret-Token`)**:
   - Chạy ngay ở máy local không cần mở port / ngrok nhờ `getUpdates`.
   - Khi triển khai lên máy chủ HTTPS (Render), chỉ cần điền `ZALO_WEBHOOK_URL` để tự động kích hoạt Webhook thời gian thực.

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy

### 1. Cài đặt thư viện
```bash
cd zalo-bot
npm install
```

### 2. Cấu hình biến môi trường (`zalo-bot/.env`)
Sao chép `.env.example` thành `.env` và điền `ZALO_BOT_TOKEN` (tuyệt đối không đẩy `.env` lên Git). Đặt `serviceAccountKey.json` của Firebase vào `zalo-bot/serviceAccountKey.json` (hoặc khai báo `FIREBASE_CLIENT_EMAIL` & `FIREBASE_PRIVATE_KEY`).

### 3. Kiểm tra kết nối & Chạy Bot
```bash
npm run test-conn
npm start
```

### 4. Gắn Kênh Nhận Thông Báo Trên Zalo (Chỉ mất 10 giây)
1. Mở ứng dụng Zalo, tìm `Bot LMS TOEIC` (hoặc bấm link mời nhóm https://bot.zaloplatforms.com/groups/invite/bot.rCHuRQlR để thêm Bot vào Nhóm điều hành).
2. Nhắn `/bind all` (hoặc trong nhóm gõ `@Bot LMS TOEIC /bind all`), **HOẶC** mở **LMS Admin Dashboard → Tùy Biến Zalo Bot** và bấm **1-click Chọn Chat ID** từ danh sách cuộc trò chuyện Zalo vừa tương tác!
