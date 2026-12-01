import { PDF_URL } from "../config.js";
import { COPY } from "../content/copy.js";
import { copyText } from "../utils/clipboard.js";
import { el, icon, on } from "../utils/dom.js";

export function createSourceBadges(sources, { onToast } = {}) {
  if (!Array.isArray(sources) || !sources.length) return null;

  let activePage = null;
  const buttons = new Map();
  const quoteBox = el("div", { className: "source-quote", hidden: true });
  const row = el("div", { className: "sources__row" });

  const renderQuote = (src) => {
    const metaParts = [src.bagian, src.programStudi || src.fakultas].filter(Boolean);
    const title = metaParts.length
      ? `Halaman ${src.halaman} (${metaParts.join(" · ")})`
      : `Halaman ${src.halaman}`;

    const closeBtn = el("button", {
      type: "button",
      className: "source-quote__action source-quote__action--blue",
      text: "Tutup",
      "aria-label": "Tutup kutipan sumber",
    });
    on(closeBtn, "click", () => {
      activePage = null;
      quoteBox.hidden = true;
      buttons.forEach((b) => b.setAttribute("aria-expanded", "false"));
    });

    const headChildren = [el("span", { text: title })];
    if (PDF_URL) {
      headChildren.push(
        el("span", { className: "source-quote__dot", "aria-hidden": "true" }),
        el("a", {
          className: "source-quote__link",
          href: `${PDF_URL}#page=${src.halaman}`,
          target: "_blank",
          rel: "noopener noreferrer",
          text: "Lihat Sumber",
          "aria-label": `Lihat sumber halaman ${src.halaman}`,
        })
      );
    }

    quoteBox.replaceChildren(
      el("div", { className: "source-quote__head" }, headChildren),
      el("p", { className: "source-quote__text", text: src.kutipan }),
      el("div", { className: "source-quote__actions" }, [closeBtn])
    );
    quoteBox.hidden = false;
  };

  sources.forEach((src, index) => {
    const badgeChildren = [icon("doc", 14), el("span", { text: `Hal. ${src.halaman}` })];
    if (PDF_URL && !src.kutipan) {
      badgeChildren.push(icon("external", 13, "source-badge__ext"));
    }

    const badge = el(
      "button",
      {
        type: "button",
        className: "source-badge",
        "aria-label": `Sumber halaman ${src.halaman}`,
        "aria-expanded": src.kutipan ? "false" : null,
      },
      badgeChildren
    );
    badge.style.animationDelay = `${index * 60}ms`;
    buttons.set(src.halaman, badge);

    on(badge, "click", async () => {
      if (src.kutipan) {
        if (activePage === src.halaman) {
          activePage = null;
          quoteBox.hidden = true;
          badge.setAttribute("aria-expanded", "false");
          return;
        }
        activePage = src.halaman;
        buttons.forEach((b, p) => b.setAttribute("aria-expanded", String(p === src.halaman)));
        renderQuote(src);
        return;
      }

      if (PDF_URL) {
        window.open(`${PDF_URL}#page=${src.halaman}`, "_blank", "noopener,noreferrer");
        return;
      }

      try {
        await copyText(`Hal. ${src.halaman}`);
        if (onToast) onToast(`Hal. ${src.halaman} disalin`);
      } catch {
        if (onToast) onToast(COPY.copyErrorToast);
      }
    });

    row.appendChild(badge);
  });

  return el("div", { className: "sources" }, [
    el("span", { className: "sources__label", text: COPY.sourcesLabel }),
    row,
    quoteBox,
  ]);
}
