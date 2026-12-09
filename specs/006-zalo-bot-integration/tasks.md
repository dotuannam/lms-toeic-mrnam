# Tasks: Zalo Bot Platform Integration (`006-zalo-bot-integration`)

- [x] **T001**: Scaffold `zalo-bot/` backend (`package.json`, `.gitignore`, `.env.example`, `.env` git-ignored, `README.md`, `src/config/env.js`, `src/config/firebase.js`, and `src/services/zaloClient.js`).
- [x] **T002**: Implement Zalo Markdown message builders (`src/utils/messageBuilder.js`), deduplicated multi-target notifier (`src/utils/notifier.js`), real-time config & chat discovery sync (`src/services/botConfigSync.js`), and LMS query/audit services.
- [x] **T003**: Implement interactive Zalo chat/group commands (`src/commands/index.js`), Firestore real-time listeners (`auditLogListener.js`, `leadAndPlacementListener.js`, `paymentListener.js`), cron schedulers (`dailyBriefing.js`), entry server (`src/index.js`), and verification/webhook scripts (`scripts/test-connection.js`, `scripts/manage-webhook.js`).
- [x] **T004**: Migrate LMS frontend from Discord Bot to Zalo Bot (`settingsService.js`, `SettingsContext.jsx`, `auditLogService.js`, `ZaloBotAdminPage.jsx`, `AdminLayout.jsx`, `WebsiteAdminPage.jsx`, `App.jsx`, `LandingPage.jsx`, `MiniPlacementTest.jsx`).
- [x] **T005**: Remove legacy `discord-bot/` and `DiscordBotAdminPage.jsx`, and update `.gitignore` and `render.yaml` for `zalo-bot`.
- [x] **T006**: Install `zalo-bot` dependencies, verify live Zalo Bot API connection (`npm run test-conn` & live health server), and verify full LMS frontend production build (`npm run build`).
