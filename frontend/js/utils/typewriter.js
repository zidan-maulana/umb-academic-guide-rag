import { TYPEWRITER_CHAR_MS, TYPEWRITER_MAX_MS } from "../config.js";
import { prefersReducedMotion } from "./dom.js";
import { renderFormatted } from "./format.js";

export function runTypewriter(contentEl, fullText, { onTick, onDone } = {}) {
  if (prefersReducedMotion()) {
    renderFormatted(contentEl, fullText);
    if (onDone) onDone();
    return () => {};
  }

  let done = false;
  let rafId = 0;
  const total = fullText.length;
  const duration = Math.min(TYPEWRITER_MAX_MS, Math.max(total * TYPEWRITER_CHAR_MS * 0.5, 16));
  const start = performance.now();

  const finish = () => {
    if (done) return;
    done = true;
    window.cancelAnimationFrame(rafId);
    renderFormatted(contentEl, fullText);
    if (onDone) onDone();
  };

  const step = (now) => {
    if (done) return;
    const progress = Math.min(1, (now - start) / duration);
    const index = Math.max(1, Math.floor(progress * total));
    if (index >= total) {
      finish();
      return;
    }
    renderFormatted(contentEl, fullText.slice(0, index));
    if (onTick) onTick();
    rafId = window.requestAnimationFrame(step);
  };

  rafId = window.requestAnimationFrame(step);
  return finish;
}
