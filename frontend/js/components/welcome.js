import { COPY } from "../content/copy.js";
import { el } from "../utils/dom.js";

export function createWelcome() {
  const section = el("section", { className: "welcome", id: "chat-welcome" }, [
    el("h1", { className: "welcome__title" }, [
      el("span", { className: "welcome__line1", text: COPY.welcomeLine1 }),
      el("span", { className: "welcome__line2" }, [
        COPY.welcomeLine2Prefix,
        el("span", { className: "welcome__accent", text: COPY.welcomeLine2Accent }),
      ]),
    ]),
  ]);

  return {
    element: section,
    show() {
      section.hidden = false;
    },
    hide() {
      section.hidden = true;
    },
  };
}
