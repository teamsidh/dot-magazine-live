
export function init(ctx) {
  const { bus, issue } = ctx;
  const doc = document.documentElement;
  const host = document.getElementById("issue");
  const buttons = [...document.querySelectorAll(".bar__full, .reach__full")];
  const total = String(issue.pages.length).padStart(2, "0");
  const request = doc.requestFullscreen || doc.webkitRequestFullscreen;
  const leave = document.exitFullscreen || document.webkitExitFullscreen;
  const fullElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const ICON = {
    enter: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    exit: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 3v4.5H3M17 7.5h-4.5V3M12.5 17v-4.5H17M3 12.5h4.5V17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    arrow: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  };
  let active = false, hideT = 0, returnFocus = null, moved = false, keyShown = false;
  const layers = new Set();
  const hud = document.createElement("div");
  hud.className = "hud tone-ink";
  hud.hidden = true;
  hud.innerHTML = `<span class="hud__folio label"></span><button class="hud__exit" type="button">${ICON.exit}<span>Exit full screen</span><span class="hud__key" aria-hidden="true">· Esc</span></button>`;
  document.body.append(hud);
  const folio = hud.querySelector(".hud__folio");
  hud.querySelector(".hud__exit").addEventListener("click", () => exit());
  const edges = ["prev", "next"].map((side) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = `edge edge--${side}`; b.tabIndex = -1; b.hidden = true;
    b.setAttribute("aria-label", side === "next" ? "Next page" : "Back");
    b.innerHTML = `<span class="edge__mark" aria-hidden="true">${ICON.arrow}</span>`;
    b.addEventListener("click", (e) => { e.preventDefault(); ctx.turn[side](); reveal(); });
    host.append(b);
    return b;
  });
  function label() {
    for (const b of buttons) {
      b.setAttribute("aria-label", active ? "Exit full screen" : "Full screen");
      b.title = active ? "Exit full screen" : "Full screen";
      b.innerHTML = active ? ICON.exit : ICON.enter;
    }
  }
  function updateFolio() {
    const pages = ctx.turn.current.pages;
    if (!pages.length) return;
    folio.textContent = `${pages.join("–")} / ${total}`;
    const first = ctx.turn.current.index === 0, last = ctx.turn.current.index === ctx.turn.views().length - 1;
    edges[0].hidden = !active || first;
    edges[1].hidden = !active;
    edges[1].setAttribute("aria-label", last ? "Finish · What Issue 01 will have" : "Next page");
  }
  const quiet = () => !active || layers.size || ctx.guide?.isOpen || document.querySelector("dialog[open]") || ctx.router.current?.kind !== "page";
  const shown = () => hud.classList.contains("is-on");
  function reveal() {
    doc.classList.remove("is-idle");
    if (quiet()) return;
    hud.classList.add("is-on");
    clearTimeout(hideT);
    hideT = setTimeout(fade, 2500);
  }
  function fade() {
    if ((moved && hud.matches(":hover")) || hud.contains(document.activeElement)) { hideT = setTimeout(fade, 2500); return; }
    hud.classList.remove("is-on", "has-key");
    if (active) doc.classList.add("is-idle");
  }
  let lastMove = 0, lastXY = "";
  addEventListener("pointermove", (e) => {
    if (!active || e.pointerType !== "mouse") return;
    const xy = e.clientX + "," + e.clientY;
    if (xy === lastXY) return;
    lastXY = xy; moved = true;
    doc.classList.remove("is-idle");
    if (e.timeStamp - lastMove > 120) { lastMove = e.timeStamp; reveal(); }
  }, { passive: true });
  let wake = false;
  addEventListener("pointerdown", (e) => {
    if (!active) return;
    wake = false;
    if (!shown() && !quiet() && !hud.contains(e.target) && !e.target.closest?.(".edge")) {
      if (e.pointerType !== "mouse") wake = !(doc.dataset.brands === "on" && e.target.closest?.(".pic--tagged, .tag"));
      else { const r = hud.getBoundingClientRect(); wake = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }
    }
    reveal();
  }, { capture: true, passive: true });
  addEventListener("keydown", () => { wake = false; }, true);
  addEventListener("click", (e) => {
    if (!wake) return;
    wake = false;
    e.preventDefault(); e.stopPropagation();
  }, true);
  hud.addEventListener("focusin", reveal);
  let dipT = 0, dipping = null;
  function dip(waitForResize) {
    const still = ctx.reducedMotion();
    clearTimeout(dipT); dipping?.cancel();
    host.style.opacity = "0";
    let done = false;
    const show = () => {
      if (done) return; done = true;
      clearTimeout(dipT);
      document.removeEventListener("fullscreenchange", show); document.removeEventListener("webkitfullscreenchange", show);
      if (still) return requestAnimationFrame(() => requestAnimationFrame(() => { host.style.opacity = ""; }));
      requestAnimationFrame(() => {
        host.style.opacity = "";
        dipping = host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "cubic-bezier(.16,1,.3,1)" });
        dipping.finished.then(() => (dipping = null), () => {});
      });
    };
    if (waitForResize) {
      document.addEventListener("fullscreenchange", show); document.addEventListener("webkitfullscreenchange", show);
      dipT = setTimeout(show, 450);
    } else show();
  }
  function enter() {
    if (active) return;
    returnFocus = buttons.find((b) => b.offsetParent) || buttons[0];
    let asked = false;
    if (request && !fullElement()) {
      try { Promise.resolve(request.call(doc, { navigationUI: "hide" })).catch(() => {}); asked = true; } catch {}
    }
    active = true; moved = false;
    dip(asked);
    doc.classList.add("is-immersive");
    hud.hidden = false;
    if (!keyShown && ctx.canHover?.()) { keyShown = true; hud.classList.add("has-key"); }
    label(); updateFolio();
    ctx.turn.focusHeading();
    reveal();
    bus.emit("immersive", { on: true });
  }
  function exit() {
    if (!active) return;
    active = false;
    const f = document.activeElement, lost = hud.contains(f) || edges.includes(f) || f === document.body;
    const inFull = !!(fullElement() && leave);
    dip(inFull);
    doc.classList.remove("is-immersive", "is-idle");
    clearTimeout(hideT);
    hud.classList.remove("is-on", "has-key"); hud.hidden = true;
    if (inFull) { try { Promise.resolve(leave.call(document)).catch(() => {}); } catch {} }
    label(); updateFolio();
    if (lost && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    ctx.chrome?.wake?.();
    bus.emit("immersive", { on: false });
  }
  const toggle = () => (active ? exit() : enter());
  for (const b of buttons) b.addEventListener("click", toggle);
  for (const type of ["fullscreenchange", "webkitfullscreenchange"]) document.addEventListener(type, () => { if (!fullElement() && active) exit(); });
  addEventListener("keydown", (e) => {
    if (!active || e.key !== "Escape" || e.defaultPrevented || quiet()) return;
    e.preventDefault(); exit();
  });
  bus.on("turned", updateFolio);
  bus.on("overlay", ({ kind, open }) => { if (open) { layers.add(kind); hud.classList.remove("is-on"); } else layers.delete(kind); });
  bus.on("route", ({ route }) => { if (route.kind !== "page") hud.classList.remove("is-on"); });
  label();
  return { enter, exit, toggle, get active() { return active; } };
}
