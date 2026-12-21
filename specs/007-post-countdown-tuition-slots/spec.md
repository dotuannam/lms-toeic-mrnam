# Feature Specification: Post-Countdown 2027 Tuition Table & Live Enrollment Slot Counter

**Feature Branch**: `007-post-countdown-tuition-slots`
**Created**: 2026-12-20
**Status**: Approved

## User Scenarios & Requirements

1. **Automatic Post-Countdown Base Tuition Switch (Phương Án 1 — Từ 00:00 Ngày 01/01/2027)**:
   - When the countdown timer to `00:00:00 — 01/01/2027` (`GMT+7`) expires (or when Admin activates post-countdown mode / local preview), update base course fees (`baseFee`) to **Phương án 1** (+10.000đ/buổi across all courses):
     - `Foundation (Mất gốc → 400+)` (16 buổi): `1.280.000đ` → **`1.440.000đ`** (`90.000đ/buổi`)
     - `Target 550 (400 → 550+)` (16 buổi): `1.600.000đ` → **`1.760.000đ`** (`110.000đ/buổi`)
     - `Target 650+ (550 → 650+)` (12 buổi): `1.440.000đ` → **`1.560.000đ`** (`130.000đ/buổi`)
     - `Combo Nền tảng (Foundation + 550)` (32 buổi): `2.880.000đ` → **`3.200.000đ`**
     - `Combo Bứt phá (Target 550 + 650+)` (28 buổi): `3.040.000đ` → **`3.320.000đ`**
     - `Combo Trọn lộ trình (0 → 650+)` (44 buổi): `4.320.000đ` → **`4.760.000đ`**
   - **Preserve 100% of Discount Percentages & Caps**:
     - Single courses: Individual `0%`, Group 2 / Referral `-5%`, Group 3+ `-10%`, SGU Student `-10%`, stacked cap `20%` (both Regular and SGU).
     - 2-course Combos: Default `-10%`, Regular stacked cap `20%`, SGU default `-20%` and stacked cap `25%`.
     - 3-course Combo: Default `-15%`, Regular stacked cap `20%`, SGU default/stacked cap `25%`.
     - IIG Target Cash Reward: `500.000đ` one-time cash reward on Target 550, Target 650+, and all Combos (`0đ` for Foundation).

2. **Replace Countdown Timer with Live Enrollment Slot Counter (`Đếm suất trống của lớp khai giảng tháng 01/2027 (Còn X/10 suất)`)**:
   - Once post-countdown mode is active, replace the countdown clock banner with the live enrollment slot counter displaying `"Đếm suất trống của lớp khai giảng tháng 01/2027 (Còn X/10 suất)"`.
   - Support 1 or multiple opening classes configured by Admin, showing per-class `Còn X/10 suất` (or `Còn X/{maxSlots} suất`), progress bars, urgency status, and 1-click consultation pre-selection.

3. **Manual Admin Configuration & Automatic Slot Updates**:
   - **Manual Control in Admin Dashboard**: Admin can manually configure the transition mode (`auto` at `00:00 01/01/2027`, force post-countdown, or force pre-countdown), campaign label/month, number of opening classes, class names/schedules, optional LMS `linkedClassId`, max slots per class (default `10`), and remaining slots (`X`), with quick `+1` / `-1` buttons.
   - **Automatic Real-Time Slot Deduction**: Automatically deduct `1` remaining slot (with per-student idempotency so the same student is never deducted twice for the same slot class) when Admin performs any of:
     1. Confirming a deposit payment (`xác nhận thu tiền cọc`),
     2. Completing full tuition payment (`hoàn tất học phí`),
     3. Enrolling/adding a new student (`thêm mới học viên`).

4. **Scheduled Automatic Cutover & Hero Button Cleanup**:
   - Automatically trigger the entire UI & pricing cutover at the exact millisecond the countdown timer reaches `0` (`00:00:00 — 01/01/2027` GMT+7) with `transitionMode: "auto"`.
   - When the new pricing activates (post-countdown), automatically remove `"60K/B"` (`(60k/b)`) from the Hero `BẢNG HỌC PHÍ` button so it renders cleanly as `💰 BẢNG HỌC PHÍ`.
   - Deploy across production platforms (Firestore Rules, Firebase Hosting, GitHub Pages, and GitHub `main` / Vercel).
