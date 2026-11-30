import { MAX_QUESTION } from "../config.js";
import { COPY } from "../content/copy.js";
import { el, icon, on } from "../utils/dom.js";

const BAGIAN_OPTIONS = [
  { value: "", label: "Semua Bagian" },
  { value: "Regulasi", label: "Regulasi" },
  { value: "Kurikulum", label: "Kurikulum" },
  { value: "Profil", label: "Profil & Visi Misi" },
  { value: "Akreditasi", label: "Akreditasi" },
];

const FAKULTAS_OPTIONS = [
  { value: "", label: "Semua Fakultas" },
  { value: "Fasilkom", label: "Fasilkom" },
  { value: "FT", label: "Fakultas Teknik (FT)" },
  { value: "FEB", label: "Ekonomi & Bisnis (FEB)" },
  { value: "Fikom", label: "Ilmu Komunikasi (Fikom)" },
  { value: "FPsi", label: "Psikologi (FPsi)" },
  { value: "FDSK", label: "Desain & Seni Kreatif (FDSK)" },
];

function buildSelect(id, labelText, options) {
  const select = el(
    "select",
    { id, className: "composer-filter-select", "aria-label": labelText },
    options.map((opt) => el("option", { value: opt.value, text: opt.label }))
  );
  return select;
}

export function createComposer({ onSubmit }) {
  let isLocked = false;

  const bagianSelect = buildSelect("filter-bagian", "Filter bagian panduan", BAGIAN_OPTIONS);
  const fakultasSelect = buildSelect("filter-fakultas", "Filter fakultas", FAKULTAS_OPTIONS);
  const resetFilterBtn = el("button", {
    type: "button",
    className: "composer-filter-reset",
    text: "Reset filter",
    hidden: true,
  });

  const filterBar = el("div", { className: "composer-filters", role: "group", "aria-label": "Filter pencarian" }, [
    bagianSelect,
    fakultasSelect,
    resetFilterBtn,
  ]);

  const input = el("textarea", {
    id: "question-input",
    name: "question",
    className: "composer__input",
    rows: "1",
    maxlength: String(MAX_QUESTION),
    placeholder: COPY.composerPlaceholder,
    autocomplete: "off",
  });

  const sendBtn = el(
    "button",
    {
      type: "submit",
      className: "composer__send",
      id: "send-btn",
      "aria-label": COPY.sendLabel,
      disabled: true,
    },
    [icon("arrow-right", 18)]
  );

  const form = el("form", { className: "composer", id: "composer" }, [
    el("label", { className: "sr-only", for: "question-input", text: COPY.composerLabel }),
    input,
    sendBtn,
  ]);

  const dock = el("footer", { className: "composer-dock" }, [
    el("div", { className: "chat-container" }, [
      filterBar,
      form,
      el("div", { className: "composer-meta" }, [
        el("p", { className: "composer-hint", text: COPY.composerHint }),
        el("p", { className: "composer-disclaimer", text: COPY.disclaimer }),
      ]),
    ]),
  ]);

  const getFilters = () => {
    const filters = {};
    if (bagianSelect.value) filters.bagian = bagianSelect.value;
    if (fakultasSelect.value) filters.fakultas = fakultasSelect.value;
    return Object.keys(filters).length > 0 ? filters : null;
  };

  const syncFilterState = () => {
    const hasFilter = Boolean(bagianSelect.value || fakultasSelect.value);
    resetFilterBtn.hidden = !hasFilter;
    bagianSelect.classList.toggle("is-active", Boolean(bagianSelect.value));
    fakultasSelect.classList.toggle("is-active", Boolean(fakultasSelect.value));
  };

  on(bagianSelect, "change", syncFilterState);
  on(fakultasSelect, "change", syncFilterState);
  on(resetFilterBtn, "click", () => {
    bagianSelect.value = "";
    fakultasSelect.value = "";
    syncFilterState();
  });

  const resize = () => {
    input.style.height = "auto";
    const nextHeight = Math.min(input.scrollHeight, 132);
    input.style.height = `${nextHeight}px`;
    input.style.overflowY = input.scrollHeight > 132 ? "auto" : "hidden";
  };

  const syncSendState = () => {
    sendBtn.disabled = isLocked || input.value.trim().length === 0;
  };

  const submitCurrent = () => {
    const val = input.value.trim();
    if (!val || isLocked) return;
    if (onSubmit) onSubmit(val, getFilters());
  };

  on(form, "submit", (event) => {
    event.preventDefault();
    submitCurrent();
  });

  on(input, "input", () => {
    resize();
    syncSendState();
  });

  on(input, "keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitCurrent();
    }
  });

  on(input, "focus", () => {
    window.setTimeout(() => {
      input.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 150);
  });

  return {
    element: dock,
    input,
    clear() {
      input.value = "";
      resize();
      syncSendState();
    },
    setLocked(locked) {
      isLocked = locked;
      input.disabled = locked;
      bagianSelect.disabled = locked;
      fakultasSelect.disabled = locked;
      syncSendState();
      if (!locked) input.focus();
    },
    focus() {
      input.focus();
    },
  };
}
