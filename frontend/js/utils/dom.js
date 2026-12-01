const SVG_NS = "http://www.w3.org/2000/svg";

const ICONS = {
  "mascot-mini":
    '<path d="M12 3.2c2.2 0 3.9 1.4 4.3 3.4 2.5-.3 5.5 1.5 5.5 4.7 0 2-1 3.4-1.8 4.6-.7 1-1 2.2-2.2 3.2-1 1-3.4 1.6-5.8 1.6s-4.8-.6-5.8-1.6c-1.2-1-1.5-2.2-2.2-3.2-.8-1.2-1.8-2.6-1.8-4.6 0-3.2 3-5 5.5-4.7C8.1 4.6 9.8 3.2 12 3.2Z" fill="currentColor"/><rect x="9.1" y="9.4" width="2" height="4.8" rx="1" fill="#FFFFFF"/><rect x="12.9" y="9.4" width="2" height="4.8" rx="1" fill="#FFFFFF"/>',
  sparkle:
    '<path d="M12 2.5 14.3 9.7 21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3L12 2.5Z" fill="currentColor"/>',
  plus:
    '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  "chevron-down":
    '<path d="m6.5 9 5.5 6 5.5-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  "arrow-up":
    '<path d="M12 19V6M6.5 11.5 12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  "arrow-down":
    '<path d="M12 5v13M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  book:
    '<path d="M4.5 5.5C4.5 4.95 4.95 4.5 5.5 4.5H12v14.5H5.5a1 1 0 0 1-1-1V5.5Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M12 4.5h6.5c.55 0 1 .45 1 1V18a1 1 0 0 1-1 1H12V4.5Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>',
  external:
    '<path d="M14 5h5v5M10 14 19 5M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>',
  copy:
    '<rect x="8.5" y="8.5" width="10.5" height="10.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M5.5 15.5V6.5a1.5 1.5 0 0 1 1.5-1.5h9" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  check:
    '<path d="M5.5 12.5 10 17l8.5-9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  doc:
    '<path d="M6.5 4.5h7.5L18.5 9v10.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M14 4.5V9h4.5M9 13h6M9 16.5h4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  info:
    '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M12 11v5.5M12 8h.01" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  warn:
    '<path d="M12 4.5 20.5 19H3.5L12 4.5Z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M12 10v4.5M12 17h.01" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
};

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (val === undefined || val === null || val === false) continue;
    if (key === "className") {
      node.className = val;
    } else if (key === "text") {
      node.textContent = val;
    } else if (key === "dataset") {
      Object.assign(node.dataset, val);
    } else if (key === "hidden") {
      node.hidden = Boolean(val);
    } else if (key === "disabled") {
      node.disabled = Boolean(val);
    } else {
      node.setAttribute(key, String(val));
    }
  }
  for (const child of children) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

export function on(target, eventName, handler, options) {
  target.addEventListener(eventName, handler, options);
  return () => target.removeEventListener(eventName, handler, options);
}

export function icon(name, size = 18, className = "") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);

  const markup = ICONS[name];
  if (markup) {
    svg.innerHTML = markup;
  }
  return svg;
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
