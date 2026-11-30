import { COPY } from "../content/copy.js";
import { el, icon, on } from "../utils/dom.js";

export function createJumpLatest({ onClick }) {
  const btn = el(
    "button",
    {
      type: "button",
      className: "jump-latest",
      id: "jump-latest",
      "aria-label": COPY.jumpLatest,
      title: COPY.jumpLatest,
      "aria-hidden": "true",
      tabIndex: "-1",
    },
    [icon("arrow-down", 17)]
  );

  on(btn, "click", () => {
    if (onClick) onClick();
  });

  return {
    element: btn,
    setVisible(visible) {
      btn.classList.toggle("is-visible", Boolean(visible));
      btn.setAttribute("aria-hidden", String(!visible));
      btn.tabIndex = visible ? 0 : -1;
    },
  };
}
