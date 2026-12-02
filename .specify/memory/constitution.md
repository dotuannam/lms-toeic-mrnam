# LMS TOEIC MR NAM - Project Constitution

## Core Principles

### I. High-Contrast Monochrome UI with Semantic Colored Numbers & Unified Roboto Typography
The visual identity of the LMS (Landing Page, Student Portal, Admin Dashboard, and Desktop PC App) uses **Roboto** globally across all headings, body copy, badges, and numeric tables, paired with a high-contrast Black & White monochrome palette (`#000000`, `#0a0a0a`, `#171717`, `#ffffff`, `#f5f5f5`, `#e5e5e5`) for maximum readability. Color accents are reserved for numeric values, the Placement Test CTA, and the dedicated interactive `#toeic-pricing-widget` section.

### II. Shared Core Architecture & Code Reuse
The PC Desktop Application for Admin and the LMS Web Application share the core business logic, Firebase backend services, React state management, and UI component design system.

### III. Privacy-First Anonymous Feedback
Student feedback and reviews (`class_feedbacks`) must be strictly anonymous at the data layer: never store student ID, email, or name—only record class identity (`classId`, `classCode`, `className`) alongside ratings and feedback text.

### IV. Proactive Student Notification Ecosystem
Students receive structured notifications in the Student Portal regarding newly graded scores, class holiday/off-schedule announcements, and tuition reminders, combining automated data-driven alerts with Admin-broadcasted class notifications.

### V. Cloud Firestore & Multi-Role Security
- Strict role verification (`admin`, `superadmin`, `instructor`, `consultant`).
- Safe Firestore rules for `class_feedbacks` and `student_notifications`.

## Governance
- All changes must adhere to this constitution.
- Version: 1.1.0 | Ratified: 2026-11-06 | Last Amended: 2026-11-29
