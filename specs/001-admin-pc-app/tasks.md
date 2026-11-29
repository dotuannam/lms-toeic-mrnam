# Tasks: LMS TOEIC MR NAM - Admin Desktop PC Application

**Input**: Design documents from `specs/001-admin-pc-app/` (`spec.md`, `plan.md`)
**Branch**: `001-admin-pc-app`
**Status**: Completed

## Phase 1: Setup & Dependencies
- [x] **T001**: Install Electron, electron-builder, concurrently, cross-env, and wait-on as devDependencies.
- [x] **T002**: Update `package.json` with desktop entry point (`"main": "electron/main.cjs"`), scripts (`electron:dev`, `electron:build`, `electron:pack`), and `electron-builder` configuration for Windows.

## Phase 2: Foundational Desktop Layer (IPC & Lifecycle)
- [x] **T003**: Implement `electron/main.cjs` to handle Electron application lifecycle, custom frameless window creation, tray icon, keyboard shortcuts (F5, F11, Ctrl+P), and IPC handlers for window management and printing.
- [x] **T004**: Implement `electron/preload.cjs` with secure `contextBridge` to expose `window.electronAPI` to the renderer.
- [x] **T005**: Provide desktop application icon assets for Windows packaging (`icon.png`, `icon.ico`).

## Phase 3: User Story 1 - Desktop Window UI & Titlebar (Priority: P1)
- [x] **T006**: Create `src/components/layout/DesktopTitleBar.jsx` featuring dark/gold branding, draggable title area, window state detection, and minimize/maximize/close actions.
- [x] **T007**: Integrate `DesktopTitleBar` into `src/App.jsx` and adjust window layout so it seamlessly floats at the top when running inside Electron.

## Phase 4: User Story 2 & 3 - Dedicated Admin Workflow & Native Features (Priority: P1 & P2)
- [x] **T008**: Update `src/App.jsx`, `LandingPage.jsx`, and `Login.jsx` to default directly to Admin Mode / Admin Portal when executed in Electron desktop environment.
- [x] **T009**: Connect native printing / export capabilities in admin report and receipt views through `window.electronAPI.print()`.

## Phase 5: User Story 4 - Packaging & Validation (Priority: P3)
- [x] **T010**: Verify development execution setup with `npm run electron:dev`.
- [x] **T011**: Test and verify the production build configuration (`npm run electron:build`), creating `release/LMS Admin TOEIC Mr Nam Setup 1.0.0.exe` and `release/LMS Admin TOEIC Mr Nam 1.0.0.exe`.
