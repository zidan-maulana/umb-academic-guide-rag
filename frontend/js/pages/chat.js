import { GREETING_REGEX, MAX_QUESTION } from "../config.js";
import { COPY } from "../content/copy.js";
import { SUGGESTIONS } from "../content/suggestions.js";
import { askBackend } from "../services/api.js";
import { addMessage, clearMessages, getState, setState } from "../state/store.js";
import { createBotBubble, createUserBubble } from "../components/bubble.js";
import { createChatHeader } from "../components/chat-header.js";
import { createChip } from "../components/chip.js";
import { createComposer } from "../components/composer.js";
import { createJumpLatest } from "../components/floating.js";
import { createMascot } from "../components/mascot.js";
import { showToast } from "../components/toast.js";
import { createTypingIndicator } from "../components/typing-indicator.js";
import { createWelcome } from "../components/welcome.js";
import { el, on, prefersReducedMotion, qs } from "../utils/dom.js";
import { isNearBottom, scrollToBottom } from "../utils/scroll.js";
import { runTypewriter } from "../utils/typewriter.js";

function buildCleanHistory(rawMessages) {
  const clean = [];
  for (let idx = 0; idx < rawMessages.length; idx += 1) {
    const msg = rawMessages[idx];
    if (msg.role === "user") {
      const nextMsg = rawMessages[idx + 1];
      if (nextMsg && (nextMsg.kind === "fallback" || nextMsg.kind === "error")) {
        idx += 1;
        continue;
      }
      if (typeof msg.text === "string" && msg.text.trim()) {
        clean.push({ role: "user", content: msg.text.trim().slice(0, 1500) });
      }
    } else if (
      msg.role === "bot" &&
      msg.kind === "normal" &&
      !msg.clarification &&
      typeof msg.text === "string" &&
      msg.text.trim()
    ) {
      clean.push({ role: "assistant", content: msg.text.trim().slice(0, 1500) });
    }
  }
  return clean.slice(-6);
}

function flipVertical(element, mutateDom) {
  const before = element.getBoundingClientRect();
  mutateDom();
  if (prefersReducedMotion()) return;
  const after = element.getBoundingClientRect();
  const dy = before.top - after.top;
  if (Math.abs(dy) < 4) return;
  element.animate(
    [{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }],
    { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
  );
}

export function initChat() {
  const root = qs("#chat");
  if (!root) return null;

  const existing = getState().messages;
  const startsWithHistory = existing.length > 0;
  let mascotToken = 0;
  const botViews = [];

  const mascot = createMascot({
    initialState: startsWithHistory ? "hidden" : "idle",
  });
  const mascotSlot = el("div", { className: "hero-mascot-slot", "aria-hidden": "true" }, [
    mascot.element,
  ]);

  const welcome = createWelcome();
  const composer = createComposer({
    onSubmit: (q, filters) => sendQuestion(q, { filters }),
  });

  const chipsWrap = el(
    "div",
    { className: "hero-chips", role: "group", "aria-label": "Contoh pertanyaan" },
    SUGGESTIONS.map((item) =>
      createChip({
        question: item.q,
        label: item.short,
        onSelect: (q) => sendQuestion(q, { filters: composer.getFilters() }),
      })
    )
  );

  const heroNote = el("p", { className: "hero-note", text: COPY.disclaimer });

  const messagesInner = el("div", { className: "chat-container messages__inner" });
  const messagesScroll = el(
    "div",
    {
      className: "messages",
      id: "messages",
      role: "log",
      "aria-live": "polite",
      "aria-relevant": "additions",
    },
    [messagesInner]
  );

  const jumpLatest = createJumpLatest({
    onClick: () => {
      scrollToBottom(messagesScroll, true);
      jumpLatest.setVisible(false);
    },
  });

  const syncScrollBtn = () => {
    jumpLatest.setVisible(!isNearBottom(messagesScroll));
  };
  on(messagesScroll, "scroll", syncScrollBtn);

  const header = createChatHeader({
    onIntro: () => sendQuestion(COPY.introQuestion),
    onNewChat: () => handleNewChat(),
  });

  const stage = el("div", { className: "chat-stage" }, [
    mascotSlot,
    welcome.element,
    chipsWrap,
    heroNote,
    messagesScroll,
    jumpLatest.element,
  ]);

  const mountHeroLayout = () => {
    root.dataset.phase = "hero";
    welcome.show();
    chipsWrap.hidden = false;
    heroNote.hidden = false;
    stage.insertBefore(composer.element, chipsWrap);
  };

  const mountActiveLayout = (phase) => {
    root.dataset.phase = phase;
    welcome.hide();
    chipsWrap.hidden = true;
    heroNote.hidden = true;
    root.appendChild(composer.element);
  };

  const appendRow = (row, forceScroll = true) => {
    messagesInner.appendChild(row);
    const scrolled = scrollToBottom(messagesScroll, forceScroll);
    if (!scrolled) jumpLatest.setVisible(true);
  };

  const renderEntry = (entry, { animateText = false } = {}) => {
    if (entry.role === "user") {
      appendRow(createUserBubble(entry), true);
      return null;
    }

    const view = createBotBubble(entry, {
      animateText,
      onRetry: (q, retryFilters) =>
        sendQuestion(q, { fromRetry: true, filters: retryFilters ?? composer.getFilters() }),
      onClarify: (q, field, value) => sendQuestion(q, { filters: { [field]: value } }),
      onToast: showToast,
    });
    botViews.push(view);
    appendRow(view.element, true);
    return view;
  };

  const unlockChatUi = () => {
    setState({ isLoading: false });
    composer.setLocked(false);
    header.setNewChatEnabled(true);
  };

  const dismissScanningMascot = () => {
    if (root.dataset.phase !== "scanning") return;
    const myToken = mascotToken;
    mascot.setState("found").then(() => {
      if (myToken === mascotToken && root.dataset.phase === "scanning") {
        root.dataset.phase = "chat";
      }
    });
  };

  const finishBotReply = (entry) => {
    dismissScanningMascot();
    addMessage(entry);
    const view = renderEntry(entry, { animateText: true });
    if (!view) {
      unlockChatUi();
      return;
    }

    let cancel = null;
    const skipTypewriter = () => {
      if (cancel) cancel();
    };
    on(view.bubble, "click", skipTypewriter);

    cancel = runTypewriter(view.content, entry.text, {
      onTick: () => scrollToBottom(messagesScroll, false),
      onDone: () => {
        view.bubble.removeEventListener("click", skipTypewriter);
        if (entry.sources && entry.sources.length) {
          view.showBadges(entry.sources);
        }
        unlockChatUi();
        scrollToBottom(messagesScroll, false);
      },
    });
  };

  async function sendQuestion(raw, { fromRetry = false, filters = null } = {}) {
    const question = String(raw || "").trim().slice(0, MAX_QUESTION);
    if (!question || getState().isLoading) return;

    const fromHero = root.dataset.phase === "hero";
    if (fromHero) {
      mascotToken += 1;
      flipVertical(composer.getCardElement(), () => mountActiveLayout("scanning"));
      mascot.setState("scanning");
    }

    header.setNewChatEnabled(false);
    setState({ lastQuestion: question, isLoading: true });

    const recentHistory = buildCleanHistory(getState().messages);

    if (!fromRetry) {
      const userEntry = { role: "user", text: question, ts: Date.now() };
      addMessage(userEntry);
      renderEntry(userEntry);
    }

    composer.clear();
    composer.setLocked(true);

    const typing = createTypingIndicator();
    appendRow(typing.element, true);

    if (GREETING_REGEX.test(question) && !filters) {
      window.setTimeout(() => {
        typing.destroy();
        finishBotReply({
          role: "bot",
          kind: "normal",
          text: COPY.greetingReply,
          ts: Date.now(),
          sources: [],
        });
      }, 380);
      return;
    }

    try {
      const result = await askBackend(question, filters, recentHistory);
      typing.destroy();
      finishBotReply({
        role: "bot",
        kind: result.isFallback ? "fallback" : "normal",
        text: result.answer,
        ts: Date.now(),
        sources: result.sources,
        modeLabel: result.modeLabel,
        clarification: result.clarification,
        originalQuestion: question,
      });
    } catch (err) {
      typing.destroy();
      dismissScanningMascot();
      console.error("[Mibu]", err);
      const errEntry = {
        role: "bot",
        kind: "error",
        text: err && err.isFriendly ? err.message : COPY.errGeneric,
        ts: Date.now(),
        retryQuestion: question,
        retryFilters: filters,
      };
      addMessage(errEntry);
      renderEntry(errEntry, { animateText: false });
      unlockChatUi();
    }
  }

  function handleNewChat() {
    if (getState().isLoading) return;
    const hadHistory = getState().messages.length > 0 || root.dataset.phase !== "hero";
    composer.resetFilters();
    if (!hadHistory) {
      mascot.setState("blink");
      composer.focus();
      return;
    }
    mascotToken += 1;
    clearMessages();
    botViews.splice(0).forEach((view) => view.destroy());
    messagesInner.replaceChildren();
    flipVertical(composer.getCardElement(), () => mountHeroLayout());
    mascot.setState("reset");
    jumpLatest.setVisible(false);
    showToast(COPY.newChatToast);
    composer.focus();
  }

  root.replaceChildren(header.element, stage);
  header.setNewChatEnabled(true);

  if (startsWithHistory) {
    mountActiveLayout("chat");
    existing.forEach((entry) => renderEntry(entry, { animateText: false }));
  } else {
    mountHeroLayout();
    composer.focus();
  }
}
