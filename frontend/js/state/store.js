import { loadHistory, saveHistory } from "./storage.js";

const state = {
  messages: loadHistory(),
  isLoading: false,
  lastQuestion: "",
  toast: null,
};

export function getState() {
  return state;
}

export function setState(patch) {
  Object.assign(state, patch);
}

export function addMessage(entry) {
  const next = [...state.messages, entry];
  saveHistory(next);
  setState({ messages: next });
  return entry;
}

export function clearMessages() {
  saveHistory([]);
  setState({ messages: [], lastQuestion: "" });
}
