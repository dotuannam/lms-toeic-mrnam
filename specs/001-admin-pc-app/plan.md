# Implementation Plan: LMS TOEIC MR NAM - Admin Desktop PC Application

**Branch**: `001-admin-pc-app` | **Date**: 2026-11-06 | **Spec**: [specs/001-admin-pc-app/spec.md](file:///C:/Users/Adin/.gemini/antigravity/scratch/lms-web-app/specs/001-admin-pc-app/spec.md)

**Input**: Tạo thêm một ứng dụng PC cho giao diện của admin (Create an additional PC application for the admin interface)

## Summary
Transform the LMS administrative experience into a high-performance native Windows PC application using Electron + Vite + React. The desktop app directly reuses the existing responsive React admin components, Firebase Auth, Firestore real-time queries, and reports, while providing a native frameless window with a custom-branded dark/gold titlebar, window controls, native printing capabilities, system tray integration, and one-click executable packaging.

## Technical Context
- **Target Platform**: Windows 10/11 64-bit (PC Desktop)
- **Frontend Framework**: React 18, Vite 5, Tailwind CSS
- **Desktop Container**: Electron 31+
- **Packaging Engine**: electron-builder
- **IPC Architecture**: Secure Context Isolation with `contextBridge` in `electron/preload.cjs`
- **Backend / Database**: Cloud Firestore, Firebase Auth, Google Apps Script

## Constitution Check
- **Code Reuse**: Reuses all existing admin pages (`StudentsPage`, `ClassesPage`, `AttendancePage`, `ScoresPage`, `FinancePage`, `ReportsPage`, `StaffManagementPage`, `WebsiteAdminPage`, `VocabGamesAdminPage`).
- **Security**: Context isolation enabled, nodeIntegration disabled, safe IPC methods.
- **Role Scoping**: Admin PC app defaults to administrative workflow.

## Project Structure

```text
lms-web-app/
├── electron/
│   ├── main.cjs               # Electron main process (lifecycle, window creation, IPC handlers, tray)
│   ├── preload.cjs            # Secure contextBridge preload script (window controls, platform checks, print)
│   └── assets/                # App icons for Windows tray and executable
├── src/
│   ├── components/
│   │   └── layout/
│   │       ├── DesktopTitleBar.jsx   # Custom PC window titlebar with drag region & minimize/maximize/close
│   │       └── AdminLayout.jsx       # Existing admin layout (integrated with desktop titlebar spacing)
│   ├── App.jsx                       # Entrypoint adapted for desktop detection and admin auto-routing
├── specs/
│   └── 001-admin-pc-app/
│       ├── spec.md
│       ├── plan.md
│       └── tasks.md
└── package.json                      # Added electron, electron-builder, concurrently, cross-env scripts
```

## Implementation Phases
1. **Phase 1: Dependencies & Script Configuration**
   - Install `electron`, `electron-builder`, `concurrently`, `cross-env`, `wait-on`.
   - Update `package.json` scripts (`electron:dev`, `electron:build`) and electron-builder metadata.
2. **Phase 2: Electron Core Processes & IPC**
   - Implement `electron/main.cjs` with frameless window, custom menu, tray, and IPC handlers (`minimize`, `maximize`, `close`, `print`).
   - Implement `electron/preload.cjs` with safe `window.electronAPI` exposure.
3. **Phase 3: Frontend Integration & Custom Title Bar**
   - Create `src/components/layout/DesktopTitleBar.jsx` with dark luxury theme, live window state synchronization, and title branding.
   - Update `src/App.jsx` to render `DesktopTitleBar` and prioritize the Admin view in desktop mode.
4. **Phase 4: Testing & Verification**
   - Verify dev mode execution (`npm run electron:dev`).
   - Verify window controls, print integration, and full admin tab navigation.
   - Verify packaging with `electron-builder`.
