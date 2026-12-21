# Implementation Plan: Post-Countdown 2027 Tuition Table & Live Enrollment Slot Counter (`007-post-countdown-tuition-slots`)

## 1. Settings & Real-Time Slot State (`src/services/settingsService.js`, `src/context/SettingsContext.jsx`)
- Add `system_settings/enrollment_slots` (`DEFAULT_ENROLLMENT_SLOTS_CONFIG`, `getEnrollmentSlotsConfig`, `subscribeEnrollmentSlotsConfig`, `saveEnrollmentSlotsConfig`) with local cache fallback (`lms_enrollment_slots_v1`).
- Implement `deductEnrollmentSlotAutomatically({ triggerType, studentId, studentName, classId, className, classCode, explicitSlotId, amount })` and `revertEnrollmentSlotLog(logId)`:
  - Matches target opening class by `explicitSlotId` → `linkedClassId` → course/name match → default opening class with remaining slots.
  - Enforces student+slot idempotency via `claimedRegistry` so a student added first and later paying deposit/completing tuition only consumes 1 slot.
  - Appends structured audit entries to `recentAutoLogs` for Admin transparency and 1-click undo.
- Expose `enrollmentSlotsConfig` and `updateEnrollmentSlotsConfig` through `SettingsContext`.

## 2. Landing Page Post-Countdown Pricing & Slot Counter (`src/components/landing/TuitionConsultationSection.jsx`, `src/components/landing/LandingPage.jsx`)
- Define both pre-2027 (`baseFeePre2027`) and post-2027 Phương án 1 (`baseFee2027`: `1.440.000`, `1.760.000`, `1.560.000`, `3.200.000`, `3.320.000`, `4.760.000`) in `TUITION_PACKAGES` while keeping all discount rates, caps (`20%` single, `20%` regular combo, `25%` SGU combo), and `500.000đ` IIG cash reward unchanged.
- Automatically activate post-countdown state when `timeLeft.expired` (`Date.now() >= 2027-01-01T00:00:00+07:00`) or `transitionMode === "post_countdown"`.
- Replace the countdown banner in post-countdown state with the high-contrast monochrome + colored-number `"Đếm suất trống của lớp khai giảng tháng 01/2027 (Còn X/10 suất)"` banner displaying Admin-configured classes and live remaining slots.
- Include a dev/Admin-only preview bar on `localhost` (defaulting to Post-Countdown preview on `localhost` so the local sample shows the new 2027 pricing & slot counter immediately, while allowing 1-click comparison with Pre-Countdown mode).

## 3. Admin Slot Manager & Automatic Action Hooks (`src/components/admin/EnrollmentSlotsManager.jsx`, `WebsiteAdminPage.jsx`, `StudentsPage.jsx`, `FinancePage.jsx`, `studentService.js`, `financeService.js`, `pricingReferralWebhookService.js`)
- Create `EnrollmentSlotsManager.jsx` and mount it as a dedicated sub-tab (`🎯 Suất Khai Giảng & Biểu Phí 2027`) in `WebsiteAdminPage.jsx` (plus quick link from `LandingPageCmsManager.jsx`).
- Hook automatic slot deduction into:
  - `studentService.js` (`createStudent`) — triggers on adding a new student (and classifies as `complete_tuition` or `confirm_deposit` when initial payment is recorded).
  - `StudentsPage.jsx` — add `"Đặt cọc giữ suất"` status option & 1-click `"Thu cọc / Hoàn tất HP"` quick payment modal on existing student rows, plus optional target slot selector.
  - `financeService.js` (`recordTuitionPayment`) & `FinancePage.jsx` (`Theo Dõi Học Phí` modal with quick Deposit / Complete 100% presets).
  - `pricingReferralWebhookService.js` (`processPosSale`) & `FinancePage.jsx` (`Thu Ngân POS` with `"Hoàn tất học phí (100%)"` vs `"Xác nhận thu tiền cọc"` mode and automatic new-student creation when `posMode === "new"`).

## 4. Firestore Rules & Local Verification
- Delegate `firestore.rules` update to `firestore-rules-author` so public Landing Page visitors can read `system_settings/enrollment_slots`, `landing_page_content`, `center_config`, and `global_announcement` while restricting writes to Admin/Staff (without deploying to production yet).
- Run `npm run build` to verify zero compile issues and start `npm run dev` locally to test manual & automatic slot updates and all 36 pricing combinations.
