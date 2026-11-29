# Implementation Plan: Monochrome Contrast Theme, Prominent Placement Test CTA, Anonymous Class Feedback & Student Notifications

**Branch**: `002-monochrome-feedback-notifications` | **Date**: 2026-11-29 | **Spec**: [spec.md](file:///C:/Users/Adin/.gemini/antigravity/scratch/lms-web-app/specs/002-monochrome-feedback-notifications/spec.md)

## Summary
1. **High-Contrast Black & White Theme with Colored Numbers**:
   - Update `tailwind.config.js` and `src/index.css` to map legacy earth-tone colors (`#c27803`, `#261e16`, `#1c1610`, `#faf7f2`, `#FAF9F6`) and general UI surfaces to crisp Black & White (`#000000`, `#0a0a0a`, `#171717`, `#ffffff`, `#f5f5f5`, `#e5e5e5`).
   - Keep numeric elements (`.num-color`, scores, percentages, prices, counts, badge counters) in vibrant semantic colors (`emerald`, `amber`, `rose`, `blue`).
2. **Prominent Placement Test CTA**:
   - Upgrade Placement Test CTAs in `LandingPage.jsx` (Navbar high-contrast button with live badge, Hero oversized CTA with ring/pulse and "10 PHÚT • MIỄN PHÍ" tag, plus a floating bottom-left/right quick-access Placement Test pill).
3. **Anonymous Class Feedback System**:
   - `src/services/feedbackService.js`: Firestore CRUD for `class_feedbacks` collection (strictly stripping any personal identifiers, storing only `classId`, `classCode`, `className`, `teacherName`, `rating`, `criteriaRatings`, `category`, `content`, `status`, `createdAt`).
   - `src/components/student/StudentFeedbackTab.jsx`: Student UI for submitting anonymous feedback per class.
   - `src/pages/admin/FeedbackAdminPage.jsx`: Admin dashboard view to inspect anonymous feedbacks by class, view colored numeric rating statistics, and broadcast class notifications.
4. **Student Portal Notification System**:
   - `src/services/notificationService.js`: Combines Firestore `student_notifications` (Admin broadcasts for class holidays/off-days, score releases, tuition reminders) + auto-generated live notifications from `scores`, `tuition`, `holidayUtils`, and `classroomGrades`, with localStorage/Firestore read-state tracking.
   - `src/components/student/StudentNotificationCenter.jsx`: Bell icon with unread colored counter in `StudentLayout.jsx` + dropdown/drawer + notification feed in `StudentDashboard.jsx`.
   - Hook `scoreService.js` to emit a student notification when scores are saved, and allow Admin to send Holiday / Tuition / Schedule notifications from Admin Dashboard.
5. **Firestore Security Rules**:
   - Delegate `firestore.rules` update to `firestore-rules-author` subagent to secure `class_feedbacks` and `student_notifications`.
