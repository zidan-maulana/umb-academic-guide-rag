import { CHAT_ENDPOINT, HEALTH_ENDPOINT, REQUEST_TIMEOUT_MS } from "../config.js";
import { COPY } from "../content/copy.js";
import { parseChatResponse } from "../utils/format.js";

export async function wakeHealth() {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  try {
    await fetch(HEALTH_ENDPOINT, { method: "GET", signal: controller.signal });
  } catch {
    // Ignore cold-start/offline failures; chat requests report errors explicitly.
  } finally {
    window.clearTimeout(timer);
  }
}

export class FriendlyError extends Error {
  constructor(message) {
    super(message);
    this.name = "FriendlyError";
    this.isFriendly = true;
  }
}

function mapHttpError(status, body) {
  const code = body && body.error && body.error.code ? String(body.error.code) : "";
  if (status === 422 || code === "validation_error") return COPY.errValidation;
  if (status === 429 || code === "rate_limit") return COPY.errRateLimit;
  if (status === 504 || code === "timeout") return COPY.errTimeout;
  if (status === 502 || code === "llm_error") return COPY.errBusy;
  if (status >= 500 || code === "internal_error") return COPY.errServer;
  return COPY.errBusy;
}

export async function askBackend(question, filters = null, history = null) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const payload = { question };
  if (filters && Object.values(filters).some(Boolean)) {
    payload.filters = filters;
  }
  if (Array.isArray(history) && history.length > 0) {
    payload.history = history;
  }

  try {
    const res = await fetch(CHAT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!res.ok) {
      let body = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      throw new FriendlyError(mapHttpError(res.status, body));
    }

    const data = await res.json();
    return parseChatResponse(data);
  } catch (err) {
    if (err instanceof FriendlyError) {
      throw err;
    }
    if (err && err.name === "AbortError") {
      throw new FriendlyError(COPY.errTimeout);
    }
    if (err instanceof TypeError) {
      throw new FriendlyError(COPY.errNetwork);
    }
    throw new FriendlyError(COPY.errServer);
  } finally {
    window.clearTimeout(timer);
  }
}
