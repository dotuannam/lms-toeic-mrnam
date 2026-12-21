# Tasks: Post-Countdown 2027 Tuition Table & Live Enrollment Slot Counter (`007-post-countdown-tuition-slots`)

- [x] **T001**: Implement `enrollment_slots` settings state, real-time Firestore subscription, idempotent `deductEnrollmentSlotAutomatically`, and `revertEnrollmentSlotLog` in `src/services/settingsService.js` & `src/context/SettingsContext.jsx`.
- [x] **T002**: Update `src/components/landing/TuitionConsultationSection.jsx` and `src/components/landing/LandingPage.jsx` with Phương án 1 (`01/01/2027`) base fees, preserved discount formulas, `"Đếm suất trống của lớp khai giảng tháng 01/2027 (Còn X/10 suất)"` banner, and localhost preview switcher.
- [x] **T003**: Build `src/components/admin/EnrollmentSlotsManager.jsx` and integrate into `src/pages/admin/WebsiteAdminPage.jsx` & `src/components/admin/LandingPageCmsManager.jsx` for manual class count, slot count, mode switching, LMS class linking, and auto-deduct audit log management.
- [x] **T004**: Connect automatic slot deduction to new student creation (`studentService.js`, `StudentsPage.jsx`), deposit confirmation & tuition completion (`financeService.js`, `pricingReferralWebhookService.js`, `FinancePage.jsx`, and quick actions in `StudentsPage.jsx`).
- [x] **T005**: Update `firestore.rules` via `firestore-rules-author` for public read / staff-only write on public `system_settings` documents (staged locally, not deployed yet).
- [x] **T006**: Verify production build (`npm run build`), launch local dev server (`npm run dev`), and verify post-countdown pricing math & live slot counter updates.
