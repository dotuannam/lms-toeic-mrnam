# Feature Specification: Monochrome Contrast Theme, Prominent Placement Test CTA, Anonymous Class Feedback & Student Notifications

**Feature Branch**: `002-monochrome-feedback-notifications`
**Created**: 2026-11-29
**Status**: Approved
**Input**:
- Thay đổi theme color thành trắng đen cơ bản nhằm tăng tương phản, chỉ giữ màu sắc ở các con số
- Làm nổi bật nút kiểm tra đầu vào
- Tích hợp tính năng đánh giá, đóng góp ý kiến - ẩn danh, chỉ biết lớp, gửi về admin dashboard
- Cơ chế thông báo bên student portal về điểm số được chấm, lịch nghỉ học, nhắc học phí,...

## User Scenarios & Testing

### User Story 1 - High-Contrast Black & White Theme with Colored Numbers (Priority: P1)
As a user (Visitor, Student, or Admin), I want a clean, high-contrast Black & White interface where colors are reserved exclusively for numbers and metrics so that text and structure are ultra-legible while key figures (scores, tuition amounts, percentages, counts) stand out immediately.

**Acceptance Scenarios**:
1. **Given** any page in the LMS (Landing Page, Login, Student Portal, Admin Dashboard), **When** rendered in Light or Dark mode, **Then** backgrounds, borders, typography, and buttons use a crisp monochrome Black & White palette (`#000000` / `#ffffff` / neutral grays), while numeric indicators (scores, percentages, currency, counts, ratings) display in vibrant semantic colors (emerald, amber, rose, blue).

---

### User Story 2 - Prominent Placement Test CTA Button (Priority: P1)
As a prospective student visiting the Landing Page, I want the Placement Test ("Kiểm tra đầu vào / Đánh giá năng lực") button to be immediately noticeable so I can take the 10-minute test without searching.

**Acceptance Scenarios**:
1. **Given** the Landing Page, **When** viewing the navbar, hero section, or scrolling down the page, **Then** the Placement Test button stands out with high-contrast framing, animated badge/pulse indicator, and a floating quick-launch CTA pill.

---

### User Story 3 - Anonymous Class-Only Feedback System (Priority: P1)
As a Student, I want to submit ratings and constructive feedback to the center anonymously—where only my class is identified—so I can share honest opinions safely. As an Admin, I want to view, filter, and manage these class feedbacks on the Admin Dashboard.

**Acceptance Scenarios**:
1. **Given** an authenticated student in the Student Portal, **When** they submit feedback in the "Góp Ý Ẩn Danh" tab, **Then** the document saved to Firestore (`class_feedbacks`) contains `classId`, `classCode`, `className`, `rating`, `category`, and `message`, and explicitly omits `studentId`, `studentName`, `email`, and `uid`.
2. **Given** an Admin in the Admin Dashboard, **When** they open the "Góp Ý Ẩn Danh" tab, **Then** they can see overall rating metrics (with colored numbers), filter feedbacks by class or status, and mark items as read/resolved.

---

### User Story 4 - Student Portal Notification Center (Priority: P1)
As a Student, I want a notification mechanism on the Student Portal that alerts me about newly graded scores, class holiday/off-schedule announcements, and tuition reminders.

**Acceptance Scenarios**:
1. **Given** a student logs into the Student Portal, **When** they have graded test/classroom scores, upcoming public/class holidays, or outstanding tuition/installment reminders, **Then** the Notification Bell in the header shows an unread count badge (colored number) and the Notification Center lists categorized alerts with quick actions.
2. **Given** an Admin, **When** they broadcast a class notification (e.g. Lịch nghỉ học / Học bù, Nhắc học phí, Điểm số mới) or record new test scores, **Then** students in that class immediately see the notification in their Student Portal.

## Requirements

### Functional Requirements
- **FR-001**: Overhaul `tailwind.config.js`, `src/index.css`, and core layout/page components to Black & White high-contrast monochrome, preserving semantic colors on numbers/metrics.
- **FR-002**: Enhance the Placement Test buttons in `LandingPage.jsx` (Navbar, Hero CTA, and Floating Quick CTA).
- **FR-003**: Create `src/services/feedbackService.js`, `src/components/student/StudentFeedbackTab.jsx`, and `src/pages/admin/FeedbackAdminPage.jsx` for anonymous class-only feedback.
- **FR-004**: Create `src/services/notificationService.js`, `src/components/student/StudentNotificationCenter.jsx`, and Admin notification broadcasting for scores, holidays/off-days, and tuition reminders.
- **FR-005**: Update `firestore.rules` via `firestore-rules-author` subagent to allow authenticated students to create `class_feedbacks` and read `student_notifications`, and allow admins full management access.
