# Feature Specification: LMS TOEIC MR NAM - Admin Desktop PC Application

**Feature Branch**: `001-admin-pc-app`
**Created**: 2026-11-06
**Status**: Approved
**Input**: Tạo thêm một ứng dụng PC cho giao diện của admin (Create an additional PC application for the admin interface)

## User Scenarios & Testing

### User Story 1 - Dedicated Admin Desktop App Launch & Window Controls (Priority: P1)
As a School Administrator or Staff member, I want to launch a standalone PC desktop application on Windows so that I have a fast, dedicated workspace for managing students, courses, attendance, and finances without relying on a regular web browser tab.

**Why this priority**: Core value of having a desktop application. Admin needs a distraction-free, professional environment.

**Independent Test**:
- Launch application via `npm run electron:dev` (or the packaged `.exe`).
- A dedicated Windows desktop window opens with custom styled titlebar controls (Minimize, Maximize/Restore, Close, and Center Branding).
- Window state and position can be saved or adjusted.

**Acceptance Scenarios**:
1. **Given** the app is started in desktop mode, **When** it opens, **Then** it renders a custom sleek dark/gold title bar matching the LMS brand with working Minimize, Maximize, and Close buttons.
2. **Given** the app is running, **When** an admin logs in, **Then** it immediately displays the full Admin Management Portal.

---

### User Story 2 - Full LMS Administrative Suite on Desktop (Priority: P1)
As an Admin or Instructor, I want to access all administrative features (Students, Classes, Attendance, Scores, Finance, Staff, Reports, Vocabulary Games, Website Admin) seamlessly within the PC application with real-time Firebase synchronization.

**Why this priority**: The PC application must support the complete admin operational workflow.

**Independent Test**:
- Navigate through all admin tabs (Students, Classes, Attendance, Scores, Finance, Reports, Staff, Website Admin).
- Perform data operations (search students, mark attendance, enter test scores, view financial stats). All changes reflect immediately in Firebase.

**Acceptance Scenarios**:
1. **Given** an admin is in the Classes or Attendance tab, **When** they update student status or mark attendance, **Then** data is persisted directly to Firestore.
2. **Given** an instructor logs in on the PC app, **When** navigating, **Then** access control respects their role.

---

### User Story 3 - Native Desktop Features & Shortcuts (Priority: P2)
As an Admin, I want desktop-native shortcuts and features such as printing reports/invoices directly to local printers, reload hotkeys, and quick system notifications.

**Why this priority**: Differentiates a true PC application from a mere website wrapper.

**Independent Test**:
- Press `Ctrl+P` or click "Print" in Finance/Scores to trigger native print/PDF export dialog.
- Press `F5` / `Ctrl+R` to refresh data cleanly.
- Background tray or minimize options.

**Acceptance Scenarios**:
1. **Given** any admin page or invoice modal, **When** printing is triggered, **Then** the Electron IPC triggers native print preview / PDF export.
2. **Given** the app is open, **When** keyboard shortcuts are pressed, **Then** window reacts according to desktop conventions.

---

### User Story 4 - Production Build & Packaging for Windows (Priority: P3)
As a Systems Administrator, I want to build a packaged Windows executable (.exe / portable) so that center staff can install or run the LMS Admin application on any Windows PC.

**Why this priority**: Required for distribution to school staff computers.

**Independent Test**:
- Run `npm run electron:build` to produce standalone Windows binaries in `dist-electron/` or `release/`.

**Acceptance Scenarios**:
1. **Given** the build command is executed, **When** packaging completes, **Then** a Windows executable is generated and ready to run.

---

## Edge Cases
- **No Internet Connection**: System detects network disconnection and displays a native alert/banner indicating offline status.
- **Window Resize / Multi-monitor**: Window remembers size, supports maximizing across displays without breaking layout.
- **Security / Sandbox**: Electron uses `contextIsolation: true`, `nodeIntegration: false`, and a secure `preload.js` exposing only necessary APIs on `window.electronAPI`.

## Requirements

### Functional Requirements
- **FR-001**: System MUST provide an Electron main process (`electron/main.cjs` or `electron/main.js`) configured for Windows.
- **FR-002**: System MUST provide a secure preload bridge (`electron/preload.cjs`) exposing window control actions (minimize, maximize, close, isMaximized), print triggers, and platform detection.
- **FR-003**: System MUST provide a custom PC Desktop Titlebar component (`src/components/layout/DesktopTitleBar.jsx`) active only when running inside Electron.
- **FR-004**: System MUST allow launching Vite in dev mode and automatically loading it in Electron with livereload (`npm run electron:dev`).
- **FR-005**: System MUST configure `electron-builder` to package the Windows desktop app into `.exe` (`npm run electron:build`).
- **FR-006**: System MUST ensure full compatibility with existing Firebase auth and Firestore queries without breakage.
