import dns from "dns";
import http from "http";

// Prefer IPv4 to avoid IPv6 socket hangs to *.googleapis.com / Zalo APIs on ISP networks
dns.setDefaultResultOrder("ipv4first");
import config, { validateEnv } from "./config/env.js";
import { initFirebase } from "./config/firebase.js";
import ZaloBotClient from "./services/zaloClient.js";
import { handleIncomingZaloEvent } from "./commands/index.js";
import { startAuditLogListener } from "./listeners/auditLogListener.js";
import { startPaymentListener } from "./listeners/paymentListener.js";
import { startLeadAndPlacementListener } from "./listeners/leadAndPlacementListener.js";
import { initSchedulers, reloadSchedulers } from "./schedulers/dailyBriefing.js";
import {
  startBotConfigListener,
  getDiscoveredChats,
  getLiveBotConfig,
} from "./services/botConfigSync.js";

console.log("=================================================");
console.log("🚀 KHỞI ĐỘNG LMS ZALO BOT - TOEIC MR.NAM");
console.log("=================================================");

try {
  validateEnv();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

// 1. Initialize Firebase SDK
initFirebase();

// 2. Initialize Official Zalo Bot Client
const zaloClient = new ZaloBotClient({
  token: config.zalo.token,
  apiBaseUrl: config.zalo.apiBaseUrl,
  webhookSecret: config.zalo.webhookSecret,
});

const readJsonBody = (req, maxBytes = 1024 * 1024) =>
  new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      raw += chunk.toString("utf-8");
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });

/**
 * Start Lightweight HTTP server for:
 * - Render Health Check & Admin Dashboard Live Status + Auto-Discovered Chat IDs (GET / or GET /health)
 * - Zalo Bot Platform Production Webhook Receiver (POST /webhooks/zalo)
 */
const startHttpServer = () => {
  const PORT = Number(process.env.PORT) || 10000;

  const server = http.createServer(async (req, res) => {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Bot-Api-Secret-Token",
    };

    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    const urlPath = (req.url || "/").split("?")[0];

    // Webhook endpoint for Zalo Bot Platform
    if (req.method === "POST" && (urlPath === "/webhooks/zalo" || urlPath === "/webhooks")) {
      try {
        const body = await readJsonBody(req);
        const events = zaloClient.verifyWebhookRequest(req.headers, body);
        res.writeHead(200, { ...corsHeaders, "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, message: "Success" }));

        // Process events asynchronously so webhook responds < 100ms
        for (const ev of events) {
          handleIncomingZaloEvent(zaloClient, ev).catch((err) =>
            console.error("[Webhook Handler Error]:", err)
          );
        }
      } catch (err) {
        const status = err.statusCode || 400;
        res.writeHead(status, { ...corsHeaders, "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, message: err.message || "Bad Request" }));
      }
      return;
    }

    // Health Check & Discovered Chats Endpoint (GET / or GET /health)
    const botInfo = zaloClient.botInfo;
    const liveCfg = getLiveBotConfig();
    const botLabel = botInfo
      ? `${botInfo.display_name} (@${botInfo.account_name})`
      : "connecting";

    res.writeHead(200, { ...corsHeaders, "Content-Type": "application/json" });
    res.end(
      JSON.stringify(
        {
          status: botInfo ? "healthy" : "connecting",
          version: "2.0.0-zalo-bot-platform",
          service: "LMS TOEIC MR.NAM Zalo Bot",
          platform: "zalo",
          mode: zaloClient.mode,
          bot: botLabel,
          botInfo: botInfo
            ? {
                id: botInfo.id,
                displayName: botInfo.display_name,
                accountName: botInfo.account_name,
                accountType: botInfo.account_type,
                canJoinGroups: botInfo.can_join_groups,
              }
            : null,
          groupInviteUrl: config.zalo.groupInviteUrl,
          botCreatorUrl: config.zalo.botCreatorUrl,
          configuredRoutes: {
            hasAdminChat: Boolean(liveCfg.adminChatId),
            hasAlertsChat: Boolean(liveCfg.channels?.alerts),
            hasDailyReportsChat: Boolean(liveCfg.channels?.dailyReports),
            hasAuditLogChat: Boolean(liveCfg.channels?.auditLog),
          },
          discoveredChats: getDiscoveredChats(),
          uptimeSeconds: Math.floor(process.uptime()),
          timestamp: new Date().toISOString(),
        },
        null,
        2
      )
    );
  });

  server.listen(PORT, () => {
    console.log(`🌐 [HTTP Server] Health check & Webhook listening on port ${PORT}`);
  });

  // Self Keep-Alive on Render Free tier
  const externalUrl = process.env.RENDER_EXTERNAL_URL;
  if (externalUrl) {
    console.log(`💓 [Keep-Alive] Registered auto-ping to ${externalUrl} every 14 minutes.`);
    setInterval(() => {
      fetch(externalUrl)
        .then(() => console.log(`💓 [Keep-Alive] Pinged ${externalUrl} successfully.`))
        .catch((err) => console.warn(`⚠️ [Keep-Alive] Ping error: ${err.message}`));
    }, 14 * 60 * 1000);
  }

  return server;
};

const bootstrap = async () => {
  startHttpServer();

  try {
    const me = await zaloClient.getMe();
    console.log(`\n🎉 Kết nối Zalo Bot Platform thành công!`);
    console.log(`🤖 Tên hiển thị: ${me.display_name} (@${me.account_name})`);
    console.log(`🆔 Bot ID:       ${me.id} | Loại TK: ${me.account_type} | Nhóm: ${me.can_join_groups ? "Có" : "Không"}`);
    console.log(`🔗 Link mời nhóm: ${config.zalo.groupInviteUrl}`);
  } catch (err) {
    console.error("❌ Không thể xác thực với Zalo Bot API (getMe):", err.message);
    console.error("👉 Vui lòng kiểm tra lại ZALO_BOT_TOKEN trong file zalo-bot/.env");
    process.exit(1);
  }

  // Start Real-time Firestore Config Sync first so live Chat IDs, Token & Schedules are hydrated
  startBotConfigListener((updatedCfg) => reloadSchedulers(zaloClient, updatedCfg), zaloClient);

  // Start Real-time LMS Listeners
  startAuditLogListener(zaloClient);
  startPaymentListener(zaloClient);
  startLeadAndPlacementListener(zaloClient);

  // Start Daily Briefing & Alert Cron Schedulers
  initSchedulers(zaloClient);

  // Start Receiving Incoming Zalo Messages (Webhook in HTTPS Prod if configured, otherwise Long Polling)
  if (config.zalo.webhookUrl) {
    try {
      const whRes = await zaloClient.setWebhook(config.zalo.webhookUrl, config.zalo.webhookSecret);
      console.log(`🪝 [Webhook] Đã đăng ký Webhook với Zalo: ${config.zalo.webhookUrl}`);
      if (whRes?.verification) {
        console.log(
          `   ↳ Kết quả kiểm tra từ Zalo: ${whRes.verification.ok ? "✅ OK" : "⚠️ " + whRes.verification.outcome} (${whRes.verification.hint || ""})`
        );
      }
    } catch (err) {
      console.warn(`⚠️ [Webhook] Không thể đăng ký Webhook (${err.message}). Chuyển sang Long Polling...`);
      await zaloClient.startPolling((ev) => handleIncomingZaloEvent(zaloClient, ev));
    }
  } else {
    await zaloClient.startPolling((ev) => handleIncomingZaloEvent(zaloClient, ev));
  }

  console.log("\n✅ [System] Tất cả các module Zalo Bot, Cron & Firestore Listener đã sẵn sàng hoạt động!\n");
};

process.on("unhandledRejection", (reason) => {
  console.error("⚠️ [Process Unhandled Rejection]:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("❌ [Process Uncaught Exception]:", error);
});

process.on("SIGINT", () => {
  zaloClient.stopPolling();
  process.exit(0);
});

bootstrap();
