/**
 * Official Zalo Bot Platform HTTP API Client
 * Endpoint Spec: https://bot.zaloplatforms.com/docs/
 */

export class ZaloApiError extends Error {
  constructor(message, errorCode = 0, method = "", raw = null) {
    super(message);
    this.name = "ZaloApiError";
    this.errorCode = Number(errorCode) || 0;
    this.method = method;
    this.raw = raw;
  }
}

/**
 * Split long message text cleanly into <= maxLen chunks on newline boundaries
 * (Zalo sendMessage limits text to 1..2000 characters per call)
 */
export const splitMessageForZalo = (rawText, maxLen = 1900) => {
  const text = String(rawText || "").trim();
  if (!text) return [];
  if (text.length <= maxLen) return [text];

  const chunks = [];
  const lines = text.split("\n");
  let current = "";

  for (const line of lines) {
    if (line.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      for (let i = 0; i < line.length; i += maxLen) {
        chunks.push(line.slice(i, i + maxLen));
      }
      continue;
    }

    const candidate = current ? `${current}\n${line}` : line;
    if (candidate.length > maxLen) {
      chunks.push(current);
      current = line;
    } else {
      current = candidate;
    }
  }

  if (current) {
    chunks.push(current);
  }
  return chunks.filter(Boolean);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class ZaloBotClient {
  constructor({ token, apiBaseUrl = "https://bot-api.zaloplatforms.com", webhookSecret = "" }) {
    if (!token) {
      throw new Error("ZaloBotClient requires a valid ZALO_BOT_TOKEN.");
    }
    this.token = token.trim();
    this.apiBaseUrl = apiBaseUrl.replace(/\/+$/, "");
    this.webhookSecret = webhookSecret;
    this.botInfo = null;
    this.polling = false;
    this.mode = "idle"; // "idle" | "polling" | "webhook"
    this._pollAbortController = null;
  }

  getEndpointUrl(method) {
    return `${this.apiBaseUrl}/bot${this.token}/${method}`;
  }

  async callApi(method, payload = null, { timeoutMs = 35000, isFormData = false, signal = null } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const onExternalAbort = () => controller.abort();
    if (signal) {
      if (signal.aborted) controller.abort();
      else signal.addEventListener("abort", onExternalAbort, { once: true });
    }

    try {
      const headers = {};
      let body = undefined;

      if (isFormData) {
        body = payload;
      } else if (payload !== null && payload !== undefined) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(payload);
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify({});
      }

      const res = await fetch(this.getEndpointUrl(method), {
        method: "POST",
        headers,
        body,
        signal: controller.signal,
      });

      const rawText = await res.text();
      let data = null;
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new ZaloApiError(
          `Zalo API returned non-JSON response (HTTP ${res.status})`,
          res.status,
          method,
          rawText
        );
      }

      if (!data.ok) {
        throw new ZaloApiError(
          data.description || `Zalo API error on ${method} (code ${data.error_code || res.status})`,
          data.error_code || res.status,
          method,
          data
        );
      }

      return data.result ?? data;
    } finally {
      clearTimeout(timer);
      if (signal) {
        signal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  /**
   * Verify bot token and cache bot profile ({ id, account_name, account_type, can_join_groups, display_name })
   */
  async getMe() {
    const info = await this.callApi("getMe");
    this.botInfo = info;
    return info;
  }

  /**
   * Send transient chat action ("typing")
   */
  async sendChatAction(chatId, action = "typing") {
    if (!chatId) return null;
    try {
      return await this.callApi("sendChatAction", {
        chat_id: String(chatId),
        action,
      });
    } catch {
      return null;
    }
  }

  /**
   * Send formatted text message(s) to a user or group chat.
   * Automatically chunks messages > 1900 chars and falls back to plain text if Markdown syntax fails.
   */
  async sendMessage(chatId, text, options = {}) {
    if (!chatId) return [];
    const chunks = splitMessageForZalo(text, 1900);
    if (chunks.length === 0) return [];

    const parseMode =
      options.plainText === true
        ? null
        : options.parseMode !== undefined
        ? options.parseMode
        : "markdown";

    const results = [];
    for (const chunk of chunks) {
      const payload = {
        chat_id: String(chatId),
        text: chunk,
      };
      if (parseMode) {
        payload.parse_mode = parseMode;
      }

      try {
        const res = await this.callApi("sendMessage", payload);
        results.push(res);
      } catch (err) {
        // Fallback to plain text if Markdown parse failed with 400
        if (parseMode && err instanceof ZaloApiError && err.errorCode === 400) {
          const fallbackRes = await this.callApi("sendMessage", {
            chat_id: String(chatId),
            text: chunk,
          });
          results.push(fallbackRes);
        } else {
          throw err;
        }
      }
    }
    return results;
  }

  /**
   * Send a document/file (Buffer upload via multipart/form-data or HTTPS file_url)
   */
  async sendFile(
    chatId,
    fileBufferOrUrl,
    { fileName = "report.csv", mimeType = "text/csv; charset=utf-8", caption = "" } = {}
  ) {
    if (!chatId || !fileBufferOrUrl) return null;

    if (typeof fileBufferOrUrl === "string" && /^https:\/\//i.test(fileBufferOrUrl)) {
      const payload = {
        chat_id: String(chatId),
        file_url: fileBufferOrUrl,
      };
      if (fileName) payload.file_name = fileName.slice(0, 250);
      if (caption) payload.caption = caption.slice(0, 1950);
      return await this.callApi("sendFile", payload, { timeoutMs: 60000 });
    }

    const buffer = Buffer.isBuffer(fileBufferOrUrl)
      ? fileBufferOrUrl
      : Buffer.from(fileBufferOrUrl);

    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("file", new Blob([buffer], { type: mimeType }), fileName);
    if (fileName) {
      form.append("file_name", fileName.slice(0, 250));
    }
    if (caption) {
      form.append("caption", caption.slice(0, 1950));
    }

    return await this.callApi("sendFile", form, {
      isFormData: true,
      timeoutMs: 60000,
    });
  }

  /**
   * Send a photo by HTTPS URL
   */
  async sendPhoto(chatId, photoUrl, { caption = "" } = {}) {
    if (!chatId || !photoUrl) return null;
    const payload = {
      chat_id: String(chatId),
      photo: photoUrl,
    };
    if (caption) payload.caption = caption.slice(0, 1950);
    return await this.callApi("sendPhoto", payload);
  }

  /**
   * Webhook management APIs
   */
  async getWebhookInfo() {
    try {
      return await this.callApi("getWebhookInfo");
    } catch (err) {
      if (err instanceof ZaloApiError && err.errorCode === 404) {
        return { url: "" };
      }
      throw err;
    }
  }

  async setWebhook(url, secretToken = this.webhookSecret) {
    if (!url) throw new Error("Webhook URL is required.");
    if (!secretToken || secretToken.length < 8) {
      throw new Error("Zalo Webhook secret_token must be at least 8 characters.");
    }
    this.webhookSecret = secretToken;
    const res = await this.callApi("setWebhook", {
      url,
      secret_token: secretToken,
    });
    this.mode = "webhook";
    return res;
  }

  async deleteWebhook() {
    return await this.callApi("deleteWebhook");
  }

  async testWebhook() {
    return await this.callApi("testWebhook");
  }

  /**
   * Normalize event object across both getUpdates and Webhook POST payloads
   */
  normalizeUpdateEvents(rawPayload) {
    if (!rawPayload) return [];
    const unwrapped =
      rawPayload.result && typeof rawPayload.result === "object"
        ? rawPayload.result
        : rawPayload;

    if (Array.isArray(unwrapped)) {
      return unwrapped.filter((item) => item && (item.event_name || item.message));
    }
    if (unwrapped.event_name || unwrapped.message) {
      return [unwrapped];
    }
    return [];
  }

  /**
   * Verify and parse an incoming Webhook HTTP POST request
   */
  verifyWebhookRequest(headers, parsedBody) {
    if (this.webhookSecret) {
      const headerToken =
        headers["x-bot-api-secret-token"] || headers["X-Bot-Api-Secret-Token"] || "";
      if (headerToken !== this.webhookSecret) {
        const err = new Error("Unauthorized X-Bot-Api-Secret-Token");
        err.statusCode = 403;
        throw err;
      }
    }
    return this.normalizeUpdateEvents(parsedBody);
  }

  /**
   * Start Long Polling loop (getUpdates).
   * Automatically clears any active webhook so getUpdates is permitted by Zalo Platform.
   */
  async startPolling(onEventCallback, { timeoutSec = 25 } = {}) {
    if (this.polling) return;

    try {
      const whInfo = await this.getWebhookInfo();
      if (whInfo?.url) {
        console.log(`🔄 [ZaloBot] Phát hiện Webhook cũ (${whInfo.url}) -> Đang gỡ để bật Long Polling...`);
        await this.deleteWebhook();
      }
    } catch (err) {
      console.warn("⚠️ [ZaloBot] Không thể kiểm tra trạng thái Webhook trước khi Polling:", err.message);
    }

    this.polling = true;
    this.mode = "polling";
    console.log(`📡 [ZaloBot] Đã bật chế độ Long Polling (getUpdates, timeout=${timeoutSec}s)...`);

    const runLoop = async () => {
      while (this.polling) {
        this._pollAbortController = new AbortController();
        try {
          const result = await this.callApi(
            "getUpdates",
            { timeout: String(timeoutSec) },
            {
              timeoutMs: (timeoutSec + 12) * 1000,
              signal: this._pollAbortController.signal,
            }
          );

          const events = this.normalizeUpdateEvents(result);
          for (const ev of events) {
            try {
              await onEventCallback(ev);
            } catch (handlerErr) {
              console.error("❌ [ZaloBot] Lỗi xử lý tin nhắn đến:", handlerErr);
            }
          }
        } catch (err) {
          if (!this.polling) break;

          // Error 408 = normal long-polling timeout (no new event within wait window)
          if (err instanceof ZaloApiError && err.errorCode === 408) {
            continue;
          }

          if (err.name === "AbortError") {
            continue;
          }

          if (err instanceof ZaloApiError && err.errorCode === 401) {
            console.error("❌ [ZaloBot] ZALO_BOT_TOKEN không hợp lệ hoặc đã hết hạn (401)! Dừng Polling.");
            this.polling = false;
            this.mode = "error";
            break;
          }

          console.warn(`⚠️ [ZaloBot] Lỗi kết nối getUpdates (${err.errorCode || "network"}): ${err.message}. Thử lại sau 3s...`);
          await sleep(3000);
        }
      }
    };

    runLoop();
  }

  stopPolling() {
    this.polling = false;
    if (this._pollAbortController) {
      this._pollAbortController.abort();
      this._pollAbortController = null;
    }
  }
}

export default ZaloBotClient;
