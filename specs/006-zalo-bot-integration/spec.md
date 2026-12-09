# Feature Specification: Zalo Bot Platform Integration (Replacing Discord Bot)

**Feature Branch**: `006-zalo-bot-integration`
**Created**: 2026-12-09
**Status**: Approved

## User Scenarios & Requirements

1. **Full Replacement of Discord Bot with Official Zalo Bot Platform (`bot.zaloplatforms.com`)**:
   - Replace the legacy `discord-bot/` service (`discord.js`) with a dedicated `zalo-bot/` Node.js ES Module service powered by the official Zalo Bot HTTP API (`https://bot-api.zaloplatforms.com`).
   - Authenticate securely via `ZALO_BOT_TOKEN` stored exclusively in git-ignored `zalo-bot/.env` (never exposed in frontend bundles, Firestore documents, or Git-tracked files).
   - Connect to the initialized Zalo Bot: **Bot LMS TOEIC** (`@bot.rCHuRQlR`, Group Invite: `https://bot.zaloplatforms.com/groups/invite/bot.rCHuRQlR`, Bot Creator: `https://zalo.me/s/botcreator/`).

2. **Dual Event Transport (Long Polling + Production Webhook)**:
   - **Development / Zero-Config Mode (`getUpdates`)**: Automatically remove stale webhooks if `ZALO_WEBHOOK_URL` is unset and receive real-time user/group messages via Long Polling (`POST /getUpdates`, gracefully handling HTTP/API code `408` timeout cycles).
   - **Production Webhook Mode (`setWebhook`)**: When `ZALO_WEBHOOK_URL` and `ZALO_WEBHOOK_SECRET` are provided, automatically register the HTTPS webhook and verify `X-Bot-Api-Secret-Token` on `POST /webhooks/zalo`.

3. **Real-Time LMS Operational Alerts, Daily Briefings & Interactive Zalo Commands**:
   - **Real-Time Firestore Listeners**: Dispatch formatted Zalo Markdown messages (auto-chunked to respect Zalo's 2,000-character limit) for Placement Test events (`open`, `start`, `17-question submission`), 1-1 Consultation Bookings, Consultation CTA clicks, Contact Messages, Tuition Income Ledger entries, and System Audit Trail logs.
   - **Scheduled Cron Briefings (`Asia/Ho_Chi_Minh`)**: Morning Class Schedule Briefing (`07:30`), Evening Executive Summary (`22:00`), and Automated Absenteeism Scans (`every N hours`), hot-reloaded in real time from Admin Dashboard settings.
   - **Interactive Zalo Chat & Group Commands**: Support `/start`, `/help`, `/id`, `/bind`, `/status`, `/student`, `/class`, `/attendance`, `/score`, `/finance`, `/check-alerts`, `/logs`, and `/export-logs` (uploading UTF-8 BOM `.csv` directly to Zalo via `multipart/form-data` `sendFile`), working both in 1-1 chats and when `@mentioned` inside Zalo Groups.

4. **Monochrome Roboto Admin Control Center (`ZaloBotAdminPage`)**:
   - Replace `DiscordBotAdminPage` and all Discord references across `AdminLayout`, `WebsiteAdminPage`, `SettingsContext`, `settingsService`, `auditLogService`, `MiniPlacementTest`, `LandingPage`, and `render.yaml`.
   - Adhere strictly to the Project Constitution (high-contrast monochrome `#000000` / `#ffffff` UI, semantic colored numeric indicators, and `Roboto` typography).
   - Provide 1-click assignment of auto-discovered Zalo `chat_id`s (private & group chats that recently messaged the bot), quick links to invite the bot to Zalo Groups or open Zalo Bot Creator, 1-click remote action triggers, granular event toggles, cron schedule pickers, and a custom Zalo broadcast composer.
