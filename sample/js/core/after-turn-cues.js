
export function init(ctx) {
  const { bus } = ctx;
  const doc = document.documentElement;
  const EO = "cubic-bezier(.16,1,.3,1)", IO = "cubic-bezier(.65,0,.35,1)", EI = "cubic-bezier(.7,0,.84,0)";
  const START = 160, START_DEVELOP = 400, STAGGER = 110, DUR = 480, MAX = 3, MAX_DEVELOP = 2;
  const SWEEP_GAP = 70, SWEEP_DUR = 400, CHIP_DUR = 420, NUDGE_DUR = 460;
  const WHEEL_GAP = 220;
  const layer = document.createElement("div");
  layer.className = "cues";
  layer.setAttribute("aria-hidden", "true");
  const pageLayer = document.createElement("div"), chromeLayer = document.createElement("div");
  pageLayer.className = chromeLayer.className = "cues__layer";
  layer.append(pageLayer, chromeLayer);
  document.body.append(layer);
  const more = document.createElement("button");
  more.type = "button"; more.className = "more-below"; more.hidden = true;
  const reachEl = document.getElementById("reach");
  if (reachEl?.parentNode) reachEl.before(more); else document.body.append(more);
  const visited = new Set();
  let run = null, edgeShown = false;
  const rectOf = (el) => el?.getBoundingClientRect();
  const shown = (el) => !!el && !doc.classList.contains("is-immersive") && el.getClientRects().length > 0 &&
    (!el.checkVisibility || el.checkVisibility({ visibilityProperty: true }));
  function area(chrome) {
    if (chrome) return { top: 0, bottom: innerHeight, left: 0, right: innerWidth };
    const bar = document.getElementById("bar"), reach = document.getElementById("reach");
    return {
      top: shown(bar) ? Math.max(0, rectOf(bar).bottom) : 0,
      bottom: shown(reach) ? Math.min(innerHeight, rectOf(reach).top) : innerHeight,
      left: 0, right: innerWidth,
    };
  }
  function onScreen(el, box) {
    if (!el?.isConnected || el.closest("[inert], [hidden]")) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = rectOf(el);
    if (r.width < 4 || r.height < 4) return false;
    const w = Math.min(r.right, box.right) - Math.max(r.left, box.left), h = Math.min(r.bottom, box.bottom) - Math.max(r.top, box.top);
    return w > 0 && h > 0 && (w * h) / (r.width * r.height) >= 0.6;
  }
  function listOf(pageEl, tone) {
    const spec = pageEl.querySelector("[data-cues]")?.dataset.cues || "";
    const out = [];
    for (const part of spec.split(";")) {
      const m = part.trim().match(/^([a-z+]+)\s+(.+)$/); if (!m) continue;
      const global = m[2].startsWith("^"), sel = global ? m[2].slice(1) : m[2];
      let found; try { found = [...(global ? document : pageEl).querySelectorAll(sel)]; } catch { continue; }
      const box = area(global);
      const els = found.filter((el) => onScreen(el, box));
      if (!els.length) continue;
      const kinds = m[1].split("+");
      out.push({ kinds, global, tone, els: kinds.includes("sweep") ? els.slice(0, 4) : els.slice(0, 1) });
    }
    return out;
  }
  const lightOn = (tone) => !/^paper/.test(tone || "paper");
  function mark(cls, r, extra = {}, global = false) {
    const m = document.createElement("span");
    m.className = cls;
    Object.assign(m.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }, extra);
    (global ? chromeLayer : pageLayer).append(m);
    run.marks.push(m);
    return m;
  }
  const play = (el, frames, timing) => { const a = el.animate(frames, { easing: "linear", fill: "backwards", ...timing }); run.anims.push(a); return a; };
  const pulse = (prop, from, peak, at, to = from) => [
    { [prop]: from, easing: EO }, { [prop]: peak, offset: at, easing: IO }, { [prop]: to },
  ];
  function ring(el, delay, cue, { dur = DUR, thin = false, lift = true } = {}) {
    const r = rectOf(el), cs = getComputedStyle(el);
    const radius = parseFloat(cs.borderTopLeftRadius) || 6, pad = thin ? 2 : 3;
    const light = cue.global ? !!el.closest('[data-on="dark"],[data-on="rust"],.tone-ink,.tone-terracotta,.tone-cobalt') : lightOn(cue.tone);
    const cls = "cue-ring" + (thin ? " cue-ring--thin" : "") + (light ? " cue-ring--light" : "");
    const m = mark(cls, { left: r.left - pad, top: r.top - pad, width: r.width + pad * 2, height: r.height + pad * 2 },
      { borderRadius: Math.min(radius + pad, (r.height + pad * 2) / 2) + "px" }, cue.global);
    play(m, [
      { opacity: 0, transform: "scale(.985)", easing: EO },
      { opacity: 1, transform: "scale(1)", offset: 0.4, easing: IO },
      { opacity: 0, transform: "scale(1.03)" },
    ], { delay, duration: dur, fill: "both" });
    if (lift && r.width < 260 && r.height < 120) play(el, pulse("translate", "0 0", "0 -1px", 0.4), { delay, duration: dur, composite: "add" });
  }
  function chip(el, delay, cue) {
    play(el, pulse("scale", "1", "1.04", 0.45), { delay, duration: CHIP_DUR });
    ring(el, delay, cue, { dur: CHIP_DUR, thin: true, lift: false });
  }
  function nudge(el, delay) {
    const arrow = el.querySelector("[data-cue-arrow]") || el;
    const t = (arrow.textContent || "").trim().slice(-1);
    const to = t === "↓" ? "0 3px" : t === "↗" ? "2px -2px" : t === "↑" ? "0 -3px" : "3px 0";
    play(arrow, [
      { translate: "0 0", easing: "cubic-bezier(.33,0,.2,1)" }, { translate: to, offset: 0.45, easing: IO }, { translate: "0 0" },
    ], { delay, duration: NUDGE_DUR, composite: "add" });
  }
  function plus(el, delay) {
    play(el, pulse("scale", "1", "1.1", 0.45), { delay, duration: CHIP_DUR, pseudoElement: "::after" });
  }
  const hasPlus = (fig) => [...fig.querySelectorAll(".pic__open")].some((a) => getComputedStyle(a, "::after").content.includes("+"));
  function zoom(fig, delay, landed) {
    if (hasPlus(fig)) return;
    const frame = fig.querySelector(".pic__frame") || fig, r = rectOf(frame), box = area(false);
    const right = Math.min(r.right, box.right) - 12, top = Math.max(r.top, box.top) + 12;
    const m = mark("cue-zoom", { left: right - 28, top, width: 28, height: 28 });
    m.textContent = "+";
    const duration = Math.max(DUR, 650 - landed - delay);
    const inAt = 220 / duration;
    play(m, [
      { opacity: 0, transform: "scale(.92)", easing: EO }, { opacity: 1, transform: "scale(1)", offset: inAt },
      { opacity: 1, transform: "scale(1)", offset: Math.max(inAt, 1 - 120 / duration), easing: EI }, { opacity: 0, transform: "scale(1)" },
    ], { delay, duration, fill: "both" });
  }
  function edge(delay) {
    const e = document.querySelector(".edge--next:not([hidden])");
    if (!e) return;
    play(e, [{ opacity: 0, easing: EO }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.7, easing: IO }, { opacity: 0 }], { delay, duration: DUR });
  }
  function callout(delay, draw) {
    const el = document.querySelector("#reach .reach__line");
    if (!el?.textContent || !onScreen(el, area(true))) return;
    play(el, [{ scale: ".6", easing: EO }, { scale: "1.25", offset: 0.5, easing: IO }, { scale: "1" }], { delay, duration: 240, pseudoElement: "::before" });
    if (draw) play(el, [{ scale: "0 1", easing: EO }, { scale: "1 1" }], { delay: delay + 60, duration: 260, pseudoElement: "::after" });
  }
  let moreTarget = null, morePage = null, moreTop = 0, moreTimer = 0;
  function hideMore() { clearTimeout(moreTimer); more.hidden = true; more.classList.remove("is-in"); moreTarget = morePage = null; }
  function retireMore() {
    if (more.hidden || more.contains(document.activeElement)) return;
    if (ctx.reducedMotion()) return hideMore();
    more.classList.remove("is-in");
    more.addEventListener("transitionend", () => { if (!more.classList.contains("is-in")) hideMore(); }, { once: true });
    setTimeout(() => { if (!more.classList.contains("is-in")) hideMore(); }, 400);
  }
  function offerMore(pages, animate) {
    hideMore();
    if (busy()) return;
    for (const id of pages) {
      const pageEl = ctx.pageEl(id), spec = pageEl?.querySelector("[data-more-at]");
      if (!spec) continue;
      const target = pageEl.querySelector(spec.dataset.moreAt);
      if (!target || target.closest("[hidden]")) continue;
      const box = area(false), r = rectOf(target);
      if (!r.height || r.top < box.bottom - 24) continue;
      more.innerHTML = `<span>${ctx.markup.esc(spec.dataset.more)}</span><span class="more-below__arrow" aria-hidden="true">↓</span>`;
      more.className = `more-below tone-${ctx.page(id).tone}`;
      more.hidden = false;
      moreTarget = target; morePage = pageEl; moreTop = pageEl.scrollTop;
      if (animate) requestAnimationFrame(() => { if (!more.hidden) more.classList.add("is-in"); }); else more.classList.add("is-in");
      moreTimer = setTimeout(retireMore, 6000);
      return;
    }
  }
  more.addEventListener("click", () => {
    const t = moreTarget; hideMore();
    t?.scrollIntoView({ block: "start", behavior: ctx.reducedMotion() ? "instant" : "smooth" });
    t?.querySelector("a[href], button")?.focus({ preventScroll: true });
  });
  document.addEventListener("scroll", (e) => {
    if (morePage && e.target === morePage && Math.abs(morePage.scrollTop - moreTop) > 24) hideMore();
  }, { capture: true, passive: true });
  function cancel(offer = true) {
    if (!run) return;
    const r = run; run = null;
    r.stop.abort(); clearTimeout(r.timer);
    for (const a of r.anims) a.cancel();
    for (const m of r.marks) m.remove();
    if (offer === true || offer instanceof Event) offerMore(r.pages, true);
  }
  const busy = () => ctx.guide?.isOpen || doc.classList.contains("has-layer") || doc.classList.contains("has-overlay") ||
    document.querySelector("dialog[open]") || ctx.router.current?.kind !== "page";
  const developing = (pages) => pages.some((id) => ctx.pageEl(id)?.querySelector(".pic[data-develop].is-developing:not(.is-developed),.pic.is-lit"));
  let wheelAt = -Infinity;
  addEventListener("wheel", (e) => {
    const fresh = e.timeStamp - wheelAt > WHEEL_GAP;
    wheelAt = e.timeStamp;
    if (run && fresh) cancel();
  }, { capture: true, passive: true });
  function show() {
    const { pages } = ctx.turn.current;
    cancel(false); hideMore();
    if (busy()) return;
    if (!ctx.reducedMotion()) {
      for (const id of pages) visited.delete(id);
      return land({ pages, wait: 0 });
    }
    run = { pages, stop: new AbortController(), anims: [], marks: [], timer: 0 };
    const cues = pages.flatMap((id) => listOf(ctx.pageEl(id), ctx.page(id)?.tone)).slice(0, MAX);
    for (const cue of cues) for (const el of cue.els) ring(el, 0, cue);
    for (const a of run.anims) a.cancel();
    for (const m of run.marks) m.style.opacity = 1;
    run.timer = setTimeout(() => cancel(false), 1600);
  }
  bus.on("view", () => { cancel(false); hideMore(); });
  bus.on("overlay", ({ open }) => { cancel(false); if (open) hideMore(); });
  bus.on("immersive", () => { cancel(false); hideMore(); edgeShown = false; });
  bus.on("turned", ({ pages, cold, gen }) => {
    cancel(false);
    const still = ctx.reducedMotion() || cold;
    if (still || navigator.connection?.saveData || document.hidden) {
      offerMore(pages, !still);
      for (const id of pages) visited.add(id);
      return;
    }
    land({ pages, gen });
  });
  function land({ pages, gen, wait = START }) {
    hideMore();
    const stop = new AbortController();
    run = { gen, pages, stop, anims: [], marks: [], timer: 0 };
    const mine = run;
    const scrollFrom = new Map(pages.map((id) => [ctx.pageEl(id), ctx.pageEl(id)?.scrollTop || 0]));
    const size = [innerWidth, innerHeight];
    for (const t of ["pointerdown", "keydown"]) addEventListener(t, cancel, { capture: true, passive: true, signal: stop.signal });
    addEventListener("resize", () => { if (innerWidth !== size[0] || innerHeight !== size[1]) cancel(); }, { passive: true, signal: stop.signal });
    document.addEventListener("scroll", (e) => {
      if (scrollFrom.has(e.target) && Math.abs(e.target.scrollTop - scrollFrom.get(e.target)) > 4) cancel();
    }, { capture: true, passive: true, signal: stop.signal });
    const go = (landed, develop) => {
      if (run !== mine) return;
      if (busy()) return cancel(false);
      const box = area(false);
      pageLayer.style.clipPath = `inset(${box.top}px 0 ${Math.max(0, innerHeight - box.bottom)}px 0)`;
      const firstVisit = pages.some((id) => !visited.has(id));
      const lists = pages.map((id) => {
        const el = ctx.pageEl(id), tone = ctx.page(id)?.tone;
        let l = el ? listOf(el, tone) : [];
        if (develop) l = l.filter((c) => !c.kinds.includes("zoom") && !c.kinds.includes("plus"));
        return visited.has(id) ? l.slice(0, 1) : l;
      });
      for (const id of pages) visited.add(id);
      const max = develop ? MAX_DEVELOP : MAX, picks = [];
      for (let i = 0; picks.length < max && lists.some((l) => l[i]); i++) for (const l of lists) if (l[i] && picks.length < max) picks.push(l[i]);
      picks.forEach((cue, slot) => {
        const delay = slot * STAGGER, { kinds, els } = cue;
        for (const k of kinds) {
          if (k === "sweep") els.forEach((el, j) => ring(el, delay + j * SWEEP_GAP, cue, { dur: SWEEP_DUR, thin: true }));
          else if (k === "ring") ring(els[0], delay, cue, { lift: !kinds.includes("nudge") || !!els[0].querySelector("[data-cue-arrow]") });
          else if (k === "chip") chip(els[0], delay, cue);
          else if (k === "nudge") nudge(els[0], delay);
          else if (k === "plus") plus(els[0], delay);
          else if (k === "zoom") zoom(els[0], delay, landed);
        }
      });
      callout(0, firstVisit);
      if (doc.classList.contains("is-immersive") && !edgeShown) { edgeShown = true; edge(picks.length * STAGGER); }
      Promise.all(mine.anims.map((a) => a.finished)).then(() => {
        if (run !== mine) return;
        for (const m of mine.marks) m.remove();
        mine.stop.abort(); run = null;
        offerMore(pages, true);
      }, () => {});
    };
    run.timer = setTimeout(() => {
      if (run !== mine) return;
      if (developing(pages)) mine.timer = setTimeout(() => go(START_DEVELOP, true), START_DEVELOP - START);
      else go(START, false);
    }, wait);
  }
  return { cancel: () => cancel(false), show };
}
