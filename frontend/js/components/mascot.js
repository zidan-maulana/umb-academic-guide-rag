let mascotUid = 0;

function buildMascotMarkup(uid, isMini) {
  const viewBox = isMini ? "92 104 296 260" : "0 0 480 480";
  const shadowMarkup = isMini ? "" : `<div class="mascot__shadow" aria-hidden="true"></div>`;
  const blurAttrM = isMini ? "" : ` filter="url(#${uid}-blur-m)"`;
  const blurAttrS = isMini ? "" : ` filter="url(#${uid}-blur-s)"`;
  const blurDefs = isMini
    ? ""
    : `<filter id="${uid}-blur-m" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
       <filter id="${uid}-blur-s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>`;
  const glowStd = isMini ? "2.5" : "6";

  return `
    ${shadowMarkup}
    <div class="mascot__body">
      <svg viewBox="${viewBox}" role="img" aria-label="Maskot Mibu UMB" data-eyes="open" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <path id="${uid}-head-path" d="M240 130C266 130 286 146 290 170C320 166 356 188 356 226C356 250 344 266 334 280C326 292 322 306 308 318C296 330 268 336 240 336C212 336 184 330 172 318C158 306 154 292 146 280C136 266 124 250 124 226C124 188 160 166 190 170C194 146 214 130 240 130Z"/>
          <clipPath id="${uid}-head-clip"><use href="#${uid}-head-path"/></clipPath>

          <linearGradient id="${uid}-fill" x1=".2" y1="0" x2=".7" y2="1">
            <stop offset="0" stop-color="#5CC6FF"/>
            <stop offset=".5" stop-color="#189BFF"/>
            <stop offset="1" stop-color="#007BE5"/>
          </linearGradient>
          <radialGradient id="${uid}-satin" cx=".5" cy=".5" r=".5">
            <stop offset="0" stop-color="#fff" stop-opacity=".45"/>
            <stop offset=".6" stop-color="#D4F1FF" stop-opacity=".15"/>
            <stop offset="1" stop-color="#D4F1FF" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="${uid}-depth" cx=".5" cy=".5" r=".5">
            <stop offset="0" stop-color="#0068D0" stop-opacity=".5"/>
            <stop offset="1" stop-color="#0068D0" stop-opacity="0"/>
          </radialGradient>

          ${blurDefs}
          <filter id="${uid}-eye-glow" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="${glowStd}" result="b"/>
            <feColorMatrix in="b" type="matrix" values="0 0 0 0 .75  0 0 0 0 .93  0 0 0 0 1  0 0 0 .6 0" result="t"/>
            <feMerge><feMergeNode in="t"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        <g class="mascot__head">
          <use href="#${uid}-head-path" fill="url(#${uid}-fill)"/>
          <g clip-path="url(#${uid}-head-clip)">
            <ellipse cx="236" cy="320" rx="130" ry="46" fill="url(#${uid}-depth)"${blurAttrM}/>
            <ellipse cx="226" cy="156" rx="64" ry="26" fill="url(#${uid}-satin)"${blurAttrM}/>
            <use href="#${uid}-head-path" fill="none" stroke="#B5E6FF" stroke-opacity=".4" stroke-width="6"${blurAttrS}/>
          </g>

          <g class="mascot__eyes-look" style="transform:translateX(0px)">
            <g filter="url(#${uid}-eye-glow)" fill="#fff" stroke="#fff">
              <g transform="translate(216 232)">
                <rect class="mascot__eye-open" x="-9" y="-26" width="18" height="52" rx="9" stroke="none"/>
                <path class="mascot__eye-closed" d="M-13 -2Q0 6 13 -2" fill="none" stroke-width="8" stroke-linecap="round"/>
                <path class="mascot__eye-happy" d="M-14 7Q0 -15 14 7" fill="none" stroke-width="8" stroke-linecap="round"/>
              </g>
              <g transform="translate(264 232)">
                <rect class="mascot__eye-open" x="-9" y="-26" width="18" height="52" rx="9" stroke="none"/>
                <path class="mascot__eye-closed" d="M-13 -2Q0 6 13 -2" fill="none" stroke-width="8" stroke-linecap="round"/>
                <path class="mascot__eye-happy" d="M-14 7Q0 -15 14 7" fill="none" stroke-width="8" stroke-linecap="round"/>
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  `;
}

const SCAN_PATH = [-1, 1, 0, 0.8, -0.8, 0];

export function createMascot({ initialState = "idle", variant = "hero" } = {}) {
  const uid = `m${++mascotUid}`;
  const isMini = variant === "mini";

  const root = document.createElement("div");
  root.className = isMini ? "mascot mascot--mini" : "mascot";
  root.dataset.state = initialState;
  root.innerHTML = buildMascotMarkup(uid, isMini);

  const svg = root.querySelector("svg");
  const eyesLook = root.querySelector(".mascot__eyes-look");
  const head = root.querySelector(".mascot__head");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let state = initialState;
  let token = 0;
  let timers = [];
  let currentAnim = null;

  const later = (fn, ms) => {
    const id = window.setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  const clearTimers = () => {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  };

  const rand = (min, max) => min + Math.random() * (max - min);
  const setEyes = (mode) => svg.setAttribute("data-eyes", mode);

  const look = (dir) => {
    eyesLook.style.transform = `translateX(${dir * 18}px)`;
    head.style.transform = `rotate(${dir * 2}deg)`;
  };

  const play = (keyframes, options) => {
    if (currentAnim) currentAnim.cancel();
    const effective = motionQuery.matches ? { ...options, duration: 1 } : options;
    currentAnim = root.animate(keyframes, effective);
    return currentAnim.finished.catch(() => {});
  };

  const blink = (double = false) => {
    if (svg.getAttribute("data-eyes") !== "open") return;
    setEyes("closed");
    later(() => {
      setEyes("open");
      if (double) {
        later(() => {
          setEyes("closed");
          later(() => setEyes("open"), 140);
        }, 150);
      }
    }, 150);
  };

  const scheduleBlink = () => {
    later(() => {
      if (!root.isConnected) {
        clearTimers();
        return;
      }
      if (state === "idle") {
        if (!document.hidden) blink(Math.random() < 0.2);
        scheduleBlink();
      }
    }, rand(3500, 4000));
  };

  const scanStep = (index, myToken) => {
    if (myToken !== token || state !== "scanning") return;
    if (index > 0 && !root.isConnected) {
      clearTimers();
      return;
    }
    look(SCAN_PATH[index % SCAN_PATH.length]);
    later(() => scanStep(index + 1, myToken), rand(1200, 1600));
  };

  const enter = () => {
    root.classList.remove("is-hidden");
    return play(
      [
        { opacity: 0, transform: "translateY(18px) scale(.72)", easing: "cubic-bezier(.22,1,.36,1)" },
        { opacity: 1, transform: "translateY(-4px) scale(1.05)", offset: 0.65, easing: "cubic-bezier(.45,0,.2,1)" },
        { opacity: 1, transform: "translateY(0) scale(1)" },
      ],
      { duration: 560 }
    );
  };

  const bounce = () =>
    play(
      [
        { transform: "translateY(0) scale(1,1)", easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: "translateY(5px) scale(1.08,.92)", offset: 0.16, easing: "cubic-bezier(.2,.8,.3,1)" },
        { transform: "translateY(-24px) scale(.95,1.07)", offset: 0.42, easing: "cubic-bezier(.5,0,.8,.4)" },
        { transform: "translateY(0) scale(1.06,.94)", offset: 0.68, easing: "cubic-bezier(.2,.8,.3,1)" },
        { transform: "translateY(-6px) scale(.985,1.02)", offset: 0.84, easing: "cubic-bezier(.4,0,.6,1)" },
        { transform: "translateY(0) scale(1,1)" },
      ],
      { duration: 520 }
    );

  const fadeAway = () =>
    play(
      [
        { opacity: 1, transform: "translateY(0) scale(1)" },
        { opacity: 0, transform: "translateY(-28px) scale(.85)" },
      ],
      { duration: 450, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" }
    ).then(() => {
      root.classList.add("is-hidden");
      if (currentAnim) {
        currentAnim.cancel();
        currentAnim = null;
      }
    });

  const setMascotState = (next) => {
    if (next === "blink") {
      blink(false);
      return Promise.resolve();
    }
    if (next === "disappear") next = "found";

    token += 1;
    const myToken = token;
    clearTimers();
    state = next;
    root.dataset.state = next;

    if (next === "hidden") {
      if (currentAnim) {
        currentAnim.cancel();
        currentAnim = null;
      }
      root.classList.add("is-hidden");
      setEyes("open");
      look(0);
      return Promise.resolve();
    }

    if (next === "idle") {
      if (currentAnim && !root.classList.contains("is-hidden")) {
        currentAnim.cancel();
        currentAnim = null;
      }
      root.classList.remove("is-hidden");
      setEyes("open");
      look(0);
      scheduleBlink();
      return Promise.resolve();
    }

    if (next === "scanning") {
      root.classList.remove("is-hidden");
      setEyes("open");
      scanStep(0, myToken);
      return Promise.resolve();
    }

    if (next === "found") {
      look(0);
      setEyes("happy");
      return bounce().then(() => {
        if (myToken !== token) return;
        return fadeAway();
      });
    }

    if (next === "reset") {
      setEyes("open");
      look(0);
      return enter().then(() => {
        if (myToken !== token) return;
        state = "idle";
        root.dataset.state = "idle";
        scheduleBlink();
      });
    }

    return Promise.resolve();
  };

  setMascotState(initialState);

  return {
    element: root,
    setState: setMascotState,
    destroy() {
      token += 1;
      clearTimers();
      if (currentAnim) currentAnim.cancel();
    },
  };
}
