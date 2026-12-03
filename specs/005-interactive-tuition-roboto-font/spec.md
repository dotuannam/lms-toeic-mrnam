# Feature Specification: Interactive TOEIC Tuition Widget, Preserved Class Schedule & Unified Roboto Font

**Feature Branch**: `005-interactive-tuition-roboto-font`
**Created**: 2026-12-02
**Status**: Approved

## User Scenarios & Requirements
1. **Preserve Live Countdown Clock (`00:00 01.01.2027`) & Weekly Class Schedule**:
   - Retain the live ticking countdown banner to `00:00:00 — 01/01/2027` (`Ngày`, `Giờ`, `Phút`, `Giây`).
   - Keep the fixed weekly 4-shift class schedule block (`2h/buổi • 2 buổi/tuần`: Weekday `Thứ 3 – Thứ 5: 09h00 – 11h00`, `Thứ 4 – Thứ 6: 09h00 – 11h00`; Weekend `T7 – CN (Sáng): 09h00 – 11h00`, `T7 – CN (Chiều): 15h00 – 17h00`) clearly visible above the pricing widget.
2. **Interactive TOEIC Tuition Presentation (`#toeic-pricing-widget`)**:
   - Replace the previous multi-tier button & 10-column matrix table presentation with the interactive `#toeic-pricing-widget` (`tpw-wrapper`) design:
     - Top header badge (`ƯU ĐÃI KHÓA KHAI TRƯƠNG • SĨ SỐ TỐI ĐA 10 HV/LỚP`), title (`Bảng Học Phí & Lộ Trình Luyện Thi TOEIC`), and subtitle.
     - Interactive controls: SGU Student checkbox (`+10%`, capped at `20%` single / `25%` combo), Group/Referral selector (`Cá nhân (+0%)`, `Nhóm 2 / Mã GT (+5%)`, `Nhóm 3+ người (+10%)`), and Category filter tabs (`Tất cả lộ trình (6)`, `Khóa lẻ từng chặng (3)`, `Combo 2 khóa (2)`, `Combo 3 khóa trọn gói (1)`).
     - Dynamic 6-card grid calculating exact discount percentage, cap warning note when applicable, final tuition, per-session rate, and net cost after the `500.000đ` IIG target cash reward.
     - Clicking `Đăng ký & Test đầu vào miễn phí` pre-fills the selected package and discount summary into the consultation booking form (`#booking`) and scrolls smoothly to it.
     - Bottom policy notes block (`📌 Lưu ý về chính sách ưu đãi & hoàn tiền đạt Target`).
3. **Global Font Migration to Roboto ("Thay đổi toàn bộ font chữ thành Roboto")**:
   - Load Google Fonts `Roboto` (weights 300, 400, 500, 700, 900 + italics, Vietnamese subset) in `index.html`.
   - Map `sans`, `heading`, `serif`, and `mono` in `tailwind.config.js` and base CSS rules in `src/index.css` (plus HTML email/export templates) to `'Roboto', sans-serif`.
4. **Local Verification Before Multi-Platform Deployment**:
   - Run and verify all 3 application views locally (`Landing Page`, `Admin Portal`, `Student Portal`) before building and deploying across all target platforms (GitHub `main`/Vercel, GitHub Pages, Firebase Hosting, and Desktop PC Admin executables).
