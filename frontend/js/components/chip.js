import { el, on } from "../utils/dom.js";

export function createChip({ question, label, onSelect }) {
  const btn = el("button", { type: "button", className: "chip" }, [
    el("span", { className: "chip__label", text: label || question }),
  ]);

  on(btn, "click", (event) => {
    if (onSelect) onSelect(question, event.currentTarget);
  });

  return btn;
}
