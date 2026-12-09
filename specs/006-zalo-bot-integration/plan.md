# Implementation Plan: Zalo Bot Platform Integration (`006-zalo-bot-integration`)

## 1. Backend Architecture (`zalo-bot/`)
- **`zalo-bot/src/services/zaloClient.js`**:
  - Native Node 20 ES Module HTTP client targeting `https://bot-api.zaloplatforms.com/bot${ZALO_BOT_TOKEN}/${method}`.
  - Methods: `getMe`, `getUpdates`, `setWebhook`, `deleteWebhook`, `getWebhookInfo`, `testWebhook`, `sendMessage` (with automatic 1,900-char line-aware chunking + plain-text fallback if Markdown parsing fails), `sendFile` (`FormData` + `Blob` multipart upload for `.csv` exports), `sendPhoto`, `sendChatAction`.
  - Built-in Polling loop (`startPolling` / `stopPolling`) handling `error_code === 408` empty poll timeouts and transient backoff, plus `handleWebhookRequest` verifying `X-Bot-Api-Secret-Token`.
- **`zalo-bot/src/config/env.js` & `firebase.js`**:
  - Load `ZALO_BOT_TOKEN`, `ZALO_ADMIN_CHAT_ID`, `ZALO_CHAT_ALERTS`, `ZALO_CHAT_DAILY_REPORTS`, `ZALO_CHAT_AUDIT_LOG`, `ZALO_WEBHOOK_URL`, `ZALO_WEBHOOK_SECRET`, and Firebase Admin / Client SDK fallback.
  - Add `saveDoc` helper to `firebase.js` for non-blocking persistence of `/bind` and `discoveredChats` into `system_settings/zalo_bot_config`.
- **`zalo-bot/src/utils/messageBuilder.js` & `notifier.js`**:
  - Rich Zalo Markdown templates for all LMS alerts, briefings, and command responses with direct `https://zalo.me/<phone>` links.
  - Multi-target dispatch (`notifyAdminAndChannel`) with automatic `chat_id` deduplication so Admin never receives duplicate messages when group/channel and DM share the same `chat_id`.
- **`zalo-bot/src/commands/index.js`**:
  - Strip `@Bot LMS TOEIC` / `@bot.rCHuRQlR` group mentions and route `/help`, `/start`, `/id`, `/bind`, `/status`, `/student`, `/class`, `/attendance`, `/score`, `/finance`, `/check-alerts`, `/logs`, and `/export-logs`.
- **`zalo-bot/src/listeners/*` & `schedulers/dailyBriefing.js`**:
  - Real-time Firestore listeners on `activity_logs` (handling `ZALO_BOT_REMOTE_ACTION`), `consultation_bookings`, `contact_messages`, `placement_test_submissions`, `ledger`, and `system_settings/zalo_bot_config`.
- **`zalo-bot/src/index.js`**:
  - HTTP server exposing `GET /` (CORS-enabled JSON health check + bot profile + non-sensitive `discoveredChats` list for 1-click Admin Dashboard binding) and `POST /webhooks/zalo`.

## 2. Frontend & Configuration Migration (`src/`, `render.yaml`, `.gitignore`)
- **`src/services/settingsService.js` & `src/context/SettingsContext.jsx`**:
  - Replace Discord Bot config (`discord_bot_config`) with Zalo Bot config (`zalo_bot_config`, `DEFAULT_ZALO_BOT_CONFIG`, `subscribeZaloBotConfig`, `saveZaloBotConfig`).
- **`src/services/auditLogService.js`**:
  - Replace `DISCORD_BOT_REMOTE_ACTION` with `ZALO_BOT_REMOTE_ACTION`.
- **`src/pages/admin/ZaloBotAdminPage.jsx`**:
  - High-contrast monochrome + Roboto control center replacing `DiscordBotAdminPage.jsx`, featuring live health check (auto-checking configured URL and `http://localhost:10000` fallback), 1-click Zalo Group Invite (`https://bot.zaloplatforms.com/groups/invite/bot.rCHuRQlR`), auto-discovered Zalo Chat ID picker, 1-click remote triggers, schedule pickers, 8 event toggles, and custom Zalo broadcast composer.
- **Navigation, Copy & Deployment**:
  - Update `src/App.jsx`, `src/components/layout/AdminLayout.jsx`, `src/pages/admin/WebsiteAdminPage.jsx`, `src/components/landing/LandingPage.jsx`, `src/components/landing/MiniPlacementTest.jsx`, `.gitignore`, and `render.yaml`.
  - Remove legacy `discord-bot/` directory and `src/pages/admin/DiscordBotAdminPage.jsx`.
