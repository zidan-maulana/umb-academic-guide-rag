import { HISTORY_KEY } from "../config.js";

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && item.kind !== "error")
      : [];
  } catch {
    return [];
  }
}

export function saveHistory(messages) {
  try {
    const persistable = Array.isArray(messages)
      ? messages.filter((item) => item && item.kind !== "error")
      : [];
    localStorage.setItem(HISTORY_KEY, JSON.stringify(persistable));
  } catch {
    /* abaikan kegagalan penyimpanan */
  }
}
