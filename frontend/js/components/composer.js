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

function buildFilterDropdown(id, baseLabel, ariaLabel, options, onChange) {
  let value = "";
  let isOpen = false;

  const labelEl = el("span", { className: "filter-pill__label", text: baseLabel });
  const trigger = el(
    "button",
    {
      type: "button",
      id,
      className: "filter-pill",
      "aria-label": ariaLabel,
      "aria-haspopup": "listbox",
      "aria-expanded": "false",
    },
    [labelEl, icon("chevron-down", 14, "filter-pill__chevron")]
  );

  const optionButtons = options.map((opt) => {
    const checkIcon = icon("check", 14, "filter-option__check");
    const optBtn = el(
      "button",
      {
        type: "button",
        className: "filter-option",
        role: "option",
        "aria-selected": String(opt.value === ""),
        dataset: { value: opt.value },
      },
      [el("span", { className: "filter-option__text", text: opt.label }), checkIcon]
    );
    return optBtn;
  });

  const menuInner = el("div", { className: "filter-menu__inner", role: "listbox", "aria-label": ariaLabel }, optionButtons);
  const menu = el("div", { className: "filter-menu", hidden: true }, [menuInner]);
  const wrap = el("div", { className: "filter-dropdown", dataset: { open: "false" } }, [
    trigger,
    menu,
  ]);

  const sync = () => {
    const selected = options.find((opt) => opt.value === value);
    const active = Boolean(value);
    labelEl.textContent = active && selected ? selected.label : baseLabel;
    trigger.classList.toggle("is-active", active);
    optionButtons.forEach((btn) => {
      const isSelected = btn.dataset.value === value;
      btn.classList.toggle("is-selected", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
    });
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    wrap.dataset.open = "false";
    trigger.setAttribute("aria-expanded", "false");
    menu.hidden = true;
  };

  const open = () => {
    if (trigger.disabled) return;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    wrap.dataset.direction = spaceBelow < 240 ? "up" : "down";
    isOpen = true;
    wrap.dataset.open = "true";
    trigger.setAttribute("aria-expanded", "true");
    menu.hidden = false;
  };

  optionButtons.forEach((btn) => {
    on(btn, "click", () => {
      value = btn.dataset.value || "";
      sync();
      close();
      if (onChange) onChange(value);
      trigger.focus();
    });
  });

  sync();

  return {
    element: wrap,
    trigger,
    isOpen: () => isOpen,
    open,
    close,
    getValue: () => value,
    setValue(next) {
      value = next || "";
      sync();
    },
    setDisabled(disabled) {
      if (disabled) close();
      trigger.disabled = disabled;
      trigger.classList.toggle("is-disabled", disabled);
    },
  };
}

export function createComposer({ onSubmit }) {
  let isLocked = false;

  const resetFilterBtn = el("button", {
    type: "button",
    className: "composer-filter-reset",
    text: "Reset",
    hidden: true,
  });

  const handleFilterChange = () => {
    resetFilterBtn.hidden = !(bagian.getValue() || fakultas.getValue());
  };

  const bagian = buildFilterDropdown("filter-bagian", "Bagian", "Filter bagian panduan", BAGIAN_OPTIONS, handleFilterChange);
  const fakultas = buildFilterDropdown("filter-fakultas", "Fakultas", "Filter fakultas", FAKULTAS_OPTIONS, handleFilterChange);
  const dropdowns = [bagian, fakultas];
  const closeDropdowns = (except = null) => {
    dropdowns.forEach((dd) => {
      if (dd !== except && dd.isOpen()) dd.close();
    });
  };

  dropdowns.forEach((dd) => {
    on(dd.trigger, "click", (event) => {
      event.stopPropagation();
      const willOpen = !dd.isOpen();
      closeDropdowns(dd);
      if (willOpen) dd.open();
      else dd.close();
    });
  });

  on(document, "pointerdown", (event) => {
    if (!dropdowns.some((dd) => dd.element.contains(event.target))) {
      closeDropdowns();
    }
  });

  on(document, "keydown", (event) => {
    if (event.key !== "Escape") return;
    const openDropdown = dropdowns.find((dd) => dd.isOpen());
    if (openDropdown) {
      openDropdown.close();
      openDropdown.trigger.focus();
    }
  });

  const filterBar = el(
    "div",
    { className: "composer-filters", role: "group", "aria-label": "Filter pencarian" },
    [bagian.element, fakultas.element, resetFilterBtn]
  );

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
    [icon("arrow-up", 18)]
  );

  const form = el("form", { className: "composer", id: "composer" }, [
    el("label", { className: "sr-only", for: "question-input", text: COPY.composerLabel }),
    el("div", { className: "composer__top" }, [input]),
    el("div", { className: "composer__toolbar" }, [filterBar, sendBtn]),
  ]);

  const frame = el("div", { className: "composer-frame" }, [form]);

  const dock = el("footer", { className: "composer-dock" }, [
    frame,
    el("p", { className: "composer-disclaimer", text: COPY.disclaimer }),
  ]);

  const getFilters = () => {
    const filters = {};
    if (bagian.getValue()) filters.bagian = bagian.getValue();
    if (fakultas.getValue()) filters.fakultas = fakultas.getValue();
    return Object.keys(filters).length > 0 ? filters : null;
  };

  const resetFilters = () => {
    bagian.setValue("");
    fakultas.setValue("");
    handleFilterChange();
  };

  on(resetFilterBtn, "click", resetFilters);

  const resize = () => {
    if (!input.value) {
      input.style.height = "";
      input.style.overflowY = "hidden";
      return;
    }
    input.style.height = "auto";
    const nextHeight = Math.min(Math.max(input.scrollHeight, 24), 136);
    input.style.height = `${nextHeight}px`;
    input.style.overflowY = input.scrollHeight > 136 ? "auto" : "hidden";
  };

  const syncSendState = () => {
    sendBtn.disabled = isLocked || input.value.trim().length === 0;
  };

  const submitCurrent = () => {
    const val = input.value.trim();
    if (!val || isLocked) return;
    dropdowns.forEach((dd) => dd.close());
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

  return {
    element: dock,
    getCardElement: () => frame,
    getFilters,
    resetFilters,
    clear() {
      input.value = "";
      resize();
      syncSendState();
    },
    setLocked(locked) {
      isLocked = locked;
      input.disabled = locked;
      bagian.setDisabled(locked);
      fakultas.setDisabled(locked);
      syncSendState();
      if (!locked) input.focus();
    },
    focus() {
      input.focus();
    },
  };
}
