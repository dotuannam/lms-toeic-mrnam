# Tasks: Monochrome Contrast Theme, Prominent Placement Test CTA, Anonymous Class Feedback & Student Notifications

**Input**: `specs/002-monochrome-feedback-notifications/` (`spec.md`, `plan.md`)
**Status**: Completed

## Phase 1: High-Contrast Black & White Theme & Colored Numbers
- [x] **T001**: Update `tailwind.config.js` and `src/index.css` to enforce high-contrast Black & White monochrome styling across Light and Dark modes while preserving vibrant semantic colors on numeric values.
- [x] **T002**: Update layout and core components (`DesktopTitleBar.jsx`, `AdminLayout.jsx`, `StudentLayout.jsx`, `GlobalAnnouncementBanner.jsx`, `CelebrationBanners.jsx`, `StudentDashboard.jsx`) for crisp Black & White contrast with colored numbers.

## Phase 2: Prominent Placement Test Button
- [x] **T003**: Enhance `LandingPage.jsx` to make the Placement Test ("Kiểm tra đầu vào / Đánh giá năng lực") button stand out in the Navbar, Hero section, and as a floating quick-access CTA button, while applying the Black & White theme with colored numbers.

## Phase 3: Anonymous Class-Only Feedback System
- [x] **T004**: Create `src/services/feedbackService.js` to submit and manage strictly anonymous class feedbacks (`class_feedbacks` collection, storing only class info, rating numbers, category, and message).
- [x] **T005**: Create `src/components/student/StudentFeedbackTab.jsx` and integrate it into `StudentDashboard.jsx`.
- [x] **T006**: Create `src/pages/admin/FeedbackAdminPage.jsx` and integrate it into `AdminLayout.jsx` and `App.jsx`.

## Phase 4: Student Portal Notification Mechanism
- [x] **T007**: Create `src/services/notificationService.js` to aggregate live notifications (newly graded test scores, upcoming holidays & class off-days, tuition debt/installment reminders, homework alerts) and custom Admin broadcasts (`student_notifications`).
- [x] **T008**: Create `src/components/student/StudentNotificationCenter.jsx` (Header Bell dropdown + Dashboard Notification banner/panel) and integrate into `StudentLayout.jsx` and `StudentDashboard.jsx`.
- [x] **T009**: Add automatic notification creation on score grading (`scoreService.js`) and Admin notification broadcaster (Lịch nghỉ học, Nhắc học phí, Điểm số) in `FeedbackAdminPage.jsx` / Admin Portal.

## Phase 5: Security Rules & Build Verification
- [x] **T010**: Delegate `firestore.rules` update to `firestore-rules-author` subagent for `class_feedbacks` and `student_notifications`.
- [x] **T011**: Run `npm run build` to verify zero compile errors and clean bundle output.
