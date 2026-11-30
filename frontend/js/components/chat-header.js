import { COPY } from "../content/copy.js";
import { el, icon, on } from "../utils/dom.js";

export function createChatHeader({ onIntro, onNewChat }) {
  const introBtn = el(
    "button",
    {
      type: "button",
      className: "header-brand-pill",
      id: "intro-cta-btn",
    },
    [
      el("span", { className: "header-brand-pill__inner" }, [
        el("span", { className: "header-brand-pill__icon", "aria-hidden": "true" }, [
          icon("mascot-mini", 15),
        ]),
        el("span", { text: COPY.brandPill }),
      ]),
    ]
  );

  on(introBtn, "click", () => {
    if (!introBtn.disabled && onIntro) onIntro();
  });

  const newChatBtn = el(
    "button",
    {
      type: "button",
      className: "header-new-chat",
      id: "new-chat-btn",
    },
    [icon("plus", 15), el("span", { text: COPY.newChatLabel })]
  );

  on(newChatBtn, "click", () => {
    if (!newChatBtn.disabled && onNewChat) onNewChat();
  });

  const header = el("header", { className: "chat-header" }, [introBtn, newChatBtn]);

  return {
    element: header,
    setNewChatEnabled(enabled) {
      newChatBtn.disabled = !enabled;
      introBtn.disabled = !enabled;
    },
  };
}
