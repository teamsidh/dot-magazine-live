
export function init(ctx) {
  const { issue, bus } = ctx;
  const host = document.getElementById("issue");
  const doc = document.documentElement;
  let current = { index: -1, pages: [] };
  let openOverlay = null, storyBelow = null;
  let gen = 0;
  let running = null;
  let queued = null;
  let scene = null;
  let suppressClick = false;
  let title = null;
  const views = () => (ctx.isSpread() ? issue.views : issue.pages.map((p) => [p.id]));
  const viewOf = (id) => views().find((v) => v.includes(id));
  const pageEls = () => [...host.querySelectorAll(":scope > .page")];
  const elsOf = (pages) => pages.map((id) => ctx.pageEl(id)).filter(Boolean);
  let hostW = 0;
  const W = () => hostW || (hostW = host.clientWidth || innerWidth);
  new ResizeObserver(() => { hostW = host.clientWidth; }).observe(host);
  const scrolled = new WeakSet();
  host.addEventListener("scroll", (e) => { if (e.target.scrollTop) scrolled.add(e.target); }, { capture: true, passive: true });
  const isBook = () => innerWidth >= 900 && innerWidth > innerHeight;
  const tokenTurn = parseFloat(getComputedStyle(doc).getPropertyValue("--t-turn"));
  const TURN_MS = tokenTurn > 200 ? tokenTurn : 640;
  const HURRY_MS = 160;
  const easeTurn = "cubic-bezier(.6,.05,.35,1)", easeOut = "cubic-bezier(.16,1,.3,1)", easeFollow = "cubic-bezier(.22,.7,.3,1)";
  const INK = "20,19,18";
  const animated = new Set();
  const track = (el) => { if (el.classList?.contains("page")) animated.add(el); return el; };
  function clean(el) {
    if (el.style.cssText) for (const k of ["transform", "transformOrigin", "opacity", "boxShadow", "transition", "clipPath", "zIndex", "willChange"]) el.style[k] = "";
    if (animated.delete(el)) el.getAnimations?.().forEach((a) => a.cancel());
    el.classList.remove("runs-on", "runs-up");
  }
  function dropScene() {
    if (scene) { scene.remove(); scene = null; }
    for (const el of host.querySelectorAll(":scope > .flip")) el.remove();
  }
  function place(pages, leaving = [], meta = {}) {
    dropScene();
    const vs = views(), index = vs.findIndex((v) => v.join() === pages.join());
    const prev = current;
    host.dataset.spread = pages.length > 1 || leaving.length > 1 ? "on" : "off";
    for (const el of pageEls()) {
      clean(el);
      const id = el.dataset.page, i = pages.indexOf(id), j = i < 0 ? leaving.indexOf(id) : -1;
      const set = i >= 0 ? pages : j >= 0 ? leaving : null;
      el.dataset.state = i >= 0 ? "current" : j >= 0 ? "leaving" : "";
      if (set && set.length > 1) el.dataset.side = (i >= 0 ? i : j) === 0 ? "left" : "right"; else delete el.dataset.side;
      el.inert = i < 0;
    }
    if (prev.index !== index || prev.pages.join() !== pages.join()) for (const el of elsOf(pages)) if (scrolled.has(el)) { scrolled.delete(el); el.scrollTop = 0; }
    current = { index, pages };
    if (prev.pages.join() !== pages.join()) { bus.emit("view", { ...current, prev, via: meta.via, cold: !!meta.cold, turn: !!meta.turn }); warmSoon(index); }
  }
  function landed(pages, { via, cold = false } = {}) {
    bus.emit("turned", { index: current.index, pages, via, cold, gen });
  }
  function beneath(pages) {
    ctx.prepare({ page: pages[0] });
    bus.emit("beneath", { pages });
    if (pages.length > 1) host.dataset.spread = "on";
    for (const el of elsOf(pages)) {
      el.dataset.state = "beneath";
      const i = pages.indexOf(el.dataset.page);
      if (pages.length > 1) el.dataset.side = i === 0 ? "left" : "right"; else delete el.dataset.side;
      if (scrolled.has(el)) { scrolled.delete(el); el.scrollTop = 0; }
    }
  }
  let warmT = 0;
  function warmSoon(index) {
    const vs = views();
    for (const v of [vs[index + 1], vs[index - 1]]) if (v) for (const el of elsOf(v)) for (const img of [...el.querySelectorAll('img[loading="lazy"]')].slice(0, 4)) img.loading = "eager";
    clearTimeout(warmT);
    warmT = setTimeout(() => (self.requestIdleCallback || setTimeout)(() => { if (current.index === index) warm(index); }, { timeout: 1500 }), TURN_MS + 80);
  }
  function warm(index) {
    const vs = views();
    for (const v of [vs[index + 1], vs[index - 1]]) {
      if (!v) continue;
      ctx.prepare({ page: v[0] }).catch(() => {});
      for (const el of elsOf(v)) for (const img of [...el.querySelectorAll("img")].slice(0, 4)) {
        if (!img.dataset.warm) { img.dataset.warm = "1"; img.decode?.().catch(() => {}); }
      }
    }
  }
  function settleRunning() { if (running) { const r = running; running = null; r.settle(); } }
  const div = (cls) => { const d = document.createElement("div"); d.className = cls; return d; };
  const deg = (r) => (r * 180) / Math.PI;
  function copy(el) {
    bus.emit("copy", { el });
    const c = el.cloneNode(true);
    c.removeAttribute("id");
    c.dataset.state = "flip";
    c.inert = true;
    for (const k of ["transform", "transformOrigin", "opacity", "clipPath", "zIndex", "willChange"]) c.style[k] = "";
    for (const img of c.querySelectorAll("img")) { img.loading = "eager"; img.decoding = "sync"; img.removeAttribute("data-warm"); }
    for (const r of c.querySelectorAll("input[type=radio]")) r.removeAttribute("name");
    const drawn = el.querySelectorAll("canvas");
    c.querySelectorAll("canvas").forEach((k, i) => { try { if (drawn[i].width && drawn[i].height) k.getContext("2d").drawImage(drawn[i], 0, 0); } catch {} });
    const live = el.querySelectorAll("video");
    c.querySelectorAll("video").forEach((v, i) => {
      const o = live[i];
      if (o && o.readyState >= 2 && o.videoWidth) {
        const still = document.createElement("canvas");
        still.width = o.videoWidth; still.height = o.videoHeight;
        still.className = o.className; still.style.cssText = o.style.cssText;
        try { still.getContext("2d").drawImage(o, 0, 0); v.replaceWith(still); return; } catch {}
      }
      v.removeAttribute("src"); v.removeAttribute("autoplay"); v.preload = "none";
    });
    for (const f of c.querySelectorAll("[data-video]")) f.removeAttribute("data-video");
    return c;
  }
  function keepHalf(el, side) {
    const own = el.dataset.side;
    if (!own) return side === "left" ? "inset(0 50% 0 0)" : "inset(0 0 0 50%)";
    return own === side ? "" : "inset(0 0 0 100%)";
  }
  const reach = (r, a, persp) => (r * Math.cos(a) * persp) / (persp - r * Math.sin(a));
  const dark = (els) => els.some((el) => !el.classList.contains("tone-paper"));
  const bell = (x) => Math.sin(Math.PI * Math.min(1, Math.max(0, x)));
  function band(isDark, width) {
    const b = div("flip__band");
    b.style.width = width + "px";
    b.style.background = `linear-gradient(to right, rgba(255,255,255,0), rgba(255,255,255,${isDark ? 0.12 : 0.28}) 50%, rgba(255,255,255,0))`;
    if (isDark) b.style.mixBlendMode = "screen";
    return b;
  }
  function makeScene(dir, from, to, scrolls = []) {
    dropScene();
    const w = W(), book = isBook(), fwd = dir > 0;
    const fromEls = elsOf(from), toEls = elsOf(to);
    if (from.length > 1 || to.length > 1) host.dataset.spread = "on";
    const lower = div("flip"), upper = div("flip");
    lower.setAttribute("aria-hidden", "true"); upper.setAttribute("aria-hidden", "true");
    const parts = [];
    let progressAt;
    if (book) {
      const persp = Math.min(2200, Math.max(1500, 1.25 * w)), r = w / 2, s = fwd ? -1 : 1, sx = fwd ? 1 : -1;
      const out = fwd ? "right" : "left", back = fwd ? "left" : "right";
      for (const el of toEls) el.style.zIndex = 1;
      for (const el of fromEls) { el.style.zIndex = 2; el.style.clipPath = keepHalf(el, back); }
      lower.style.zIndex = upper.style.zIndex = 3;
      const darkFrom = dark(fromEls), darkTo = dark(toEls);
      const shadeTo = div("flip__shade");
      Object.assign(shadeTo.style, { left: out === "right" ? "50%" : "0", right: "auto", width: "50%" });
      shadeTo.style.background = `linear-gradient(to ${out}, rgba(${INK},.36), rgba(${INK},.12) 22%, rgba(${INK},0) 60%)`;
      const gutter = div("flip__shade");
      gutter.style.background = `linear-gradient(to right, rgba(${INK},0) 46%, rgba(${INK},.16) 49.6%, rgba(${INK},.22) 50%, rgba(${INK},.16) 50.4%, rgba(${INK},0) 54%)`;
      const cw = Math.round(0.18 * r);
      const cast = (side) => {
        const c = div("flip__cast");
        Object.assign(c.style, { left: side === "right" ? "50%" : `calc(50% - ${cw}px)`, right: "auto", width: cw + "px" });
        c.style.background = `linear-gradient(to ${side}, rgba(${INK},.30), rgba(${INK},0))`;
        return c;
      };
      const castOut = cast(out), castBack = cast(back);
      lower.append(shadeTo, gutter, castOut, castBack);
      const bw = Math.round(0.1 * r);
      const face = (els, side, isDark, scrollOf) => {
        const f = div("flip__face");
        f.style.clipPath = side === "right" ? "inset(0 0 0 50%)" : "inset(0 50% 0 0)";
        els.forEach((el, i) => {
          const c = copy(el);
          f.append(c);
          const y = scrollOf(i);
          if (y) c.scrollTop = y;
        });
        const shade = div("flip__shade");
        shade.style.bottom = "0";
        const far = side === "right" ? "left" : "right";
        shade.style.background = `linear-gradient(to ${far}, rgba(255,255,255,${isDark ? 0.25 : 0.55}) 0 1px, rgba(255,255,255,0) 1px), ` +
          `linear-gradient(to ${side}, rgba(${INK},0) 50%, rgba(${INK},.20) 50%, rgba(${INK},0) 53.5%, rgba(${INK},0) 80%, rgba(${INK},${isDark ? 0.3 : 0.22}) 100%)`;
        const b = band(isDark, bw);
        b.style.left = `calc(50% - ${bw / 2}px)`;
        f.append(shade, b);
        upper.append(f);
        return [f, shade, b];
      };
      const [front, frontShade, frontBand] = face(fromEls, out, darkFrom, (i) => scrolls[i] || 0);
      const [rear, rearShade, rearBand] = face(toEls, back, darkTo, () => 0);
      host.append(lower, upper);
      const T = (a) => `perspective(${persp}px) rotateY(${a}deg)`;
      const edgeAt = (p) => reach(r, Math.PI * p, persp);
      parts.push([front, (p) => ({ transform: T(s * 180 * p) })]);
      parts.push([rear, (p) => ({ transform: T(s * 180 * (p - 1)) })]);
      parts.push([frontShade, (p) => ({ opacity: bell(p) })]);
      parts.push([rearShade, (p) => ({ opacity: bell(p) })]);
      parts.push([frontBand, (p) => ({ transform: `translateX(${sx * Math.min(1, p / 0.5) * 0.85 * r}px)`, opacity: bell(p / 0.7) })]);
      parts.push([rearBand, (p) => ({ transform: `translateX(${-sx * Math.min(1, (1 - p) / 0.5) * 0.85 * r}px)`, opacity: bell((1 - p) / 0.7) })]);
      parts.push([shadeTo, (p) => ({ opacity: Math.max(0, 1 - p / 0.85) })]);
      parts.push([gutter, (p) => ({ opacity: Math.min(1, p / 0.04, (1 - p) / 0.12) })]);
      parts.push([castOut, (p) => ({ transform: `translateX(${sx * Math.max(0, edgeAt(p))}px)`, opacity: p < 0.5 ? 0.9 * bell(p) : 0 })]);
      parts.push([castBack, (p) => ({ transform: `translateX(${sx * Math.min(0, edgeAt(p))}px)`, opacity: p > 0.5 ? 0.9 * bell(p) : 0 })]);
      const edge = (p) => sx * edgeAt(p);
      progressAt = (dx) => solve(edge, sx * r + dx);
    } else {
      const persp = Math.max(900, 1.6 * w);
      const turning = fwd ? fromEls : toEls, still = fwd ? toEls : fromEls;
      for (const [el, top, end, all] of [...fromEls, ...toEls].map((el) => [el, el.scrollTop, el.scrollTop + el.clientHeight, el.scrollHeight])) {
        el.style.setProperty("--start", top + "px"); el.style.setProperty("--end", end + "px");
        el.classList.toggle("runs-on", all - end > 12); el.classList.toggle("runs-up", top > 4);
      }
      for (const el of still) el.style.zIndex = 1;
      lower.style.zIndex = 2;
      for (const el of turning) { el.style.zIndex = 3; el.style.transformOrigin = "0 50%"; el.style.willChange = "transform"; }
      upper.style.zIndex = 4;
      const darkTurning = dark(turning), darkStill = dark(still);
      const dim = div("flip__shade"), cast = div("flip__cast"), sheen = div("flip__sheen");
      for (const el of [dim, cast, sheen]) el.style.bottom = "0";
      const cw = Math.round(0.22 * w);
      cast.style.right = "auto"; cast.style.width = cw + "px";
      dim.style.background = darkStill ? "rgb(255,255,255)" : `rgb(${INK})`;
      const dimPeak = darkStill ? 0.06 : 0.28;
      cast.style.background = `linear-gradient(to right, rgba(${INK},.42), rgba(${INK},.14) 35%, rgba(${INK},0))`;
      sheen.style.transformOrigin = "0 50%";
      sheen.style.background = `linear-gradient(to left, rgba(255,255,255,${darkTurning ? 0.25 : 0.55}) 0 1px, rgba(255,255,255,0) 1px), ` +
        `linear-gradient(to right, rgba(${INK},.20), rgba(${INK},0) 7%, rgba(${INK},0) 70%, rgba(${INK},${darkTurning ? 0.3 : 0.22}))`;
      const bw = Math.round(0.16 * w), b = band(darkTurning, bw);
      sheen.append(b);
      lower.append(dim, cast); upper.append(sheen);
      host.append(lower, upper);
      const angle = (p) => (Math.PI / 2) * (fwd ? p : 1 - p);
      const T = (p) => `perspective(${persp}px) rotateY(${-deg(angle(p))}deg)`;
      for (const el of turning) parts.push([el, (p) => ({ transform: T(p) })]);
      parts.push([sheen, (p) => ({ transform: T(p), opacity: Math.min(1, 2.2 * Math.sin(angle(p))) })]);
      parts.push([b, (p) => { const q = angle(p) / (Math.PI / 2); return { transform: `translateX(${q * 0.85 * w}px)`, opacity: bell(q / 0.7) }; }]);
      parts.push([cast, (p) => ({ transform: `translateX(${reach(w, angle(p), persp)}px)`, opacity: Math.sin(2 * angle(p)) })]);
      parts.push([dim, (p) => ({ opacity: dimPeak * (1 - angle(p) / (Math.PI / 2)) })]);
      const edge = (p) => reach(w, angle(p), persp);
      progressAt = (dx) => solve(edge, (fwd ? w : 0) + dx);
    }
    const self = {
      book,
      set(p) { for (const [el, pose] of parts) Object.assign(el.style, pose(p)); },
      animate(p0, p1, timing) {
        const K = 16;
        const anims = parts.map(([el, pose]) => {
          const frames = Array.from({ length: K + 1 }, (_, i) => pose(p0 + ((p1 - p0) * i) / K));
          return track(el).animate(frames, { fill: "forwards", ...timing });
        });
        const t = () => anims[0]?.effect.getComputedTiming() || {};
        return {
          finished: Promise.all(anims.map((a) => a.finished)),
          progress: () => p0 + (p1 - p0) * (t().progress ?? 1),
          left: () => Math.max(0, (t().endTime || 0) - (t().localTime ?? 0)),
          cancel: () => anims.forEach((a) => a.cancel()),
        };
      },
      progressAt,
      remove() {
        for (const [el] of parts) el.getAnimations?.().forEach((a) => a.cancel());
        lower.remove(); upper.remove();
      },
    };
    self.set(0);
    return (scene = self);
  }
  function solve(f, x) {
    let lo = 0, hi = 1;
    const up = f(1) > f(0);
    if (up ? x <= f(0) : x >= f(0)) return 0;
    if (up ? x >= f(1) : x <= f(1)) return 1;
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if ((f(m) < x) === up) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  async function flip(dir, from, to, { p0 = 0, timing = { duration: TURN_MS, easing: easeTurn }, scrolls, via } = {}) {
    const my = ++gen;
    const sc = scene && scene.to === to.join() && scene.from === from.join() ? scene : makeScene(dir, from, to, scrolls);
    sc.to = to.join(); sc.from = from.join();
    sc.set(p0);
    let run = sc.animate(p0, 1, timing), resolve;
    const done = new Promise((r) => (resolve = r));
    const me = running = {
      to: sc.to,
      settle: () => { run.cancel(); place(to); landed(to, { via }); },
      hurry: () => {
        if (!me.hurried) {
          me.hurried = true;
          const p = run.progress(), left = run.left();
          if (left > HURRY_MS) { run.cancel(); run = sc.animate(p, 1, { duration: HURRY_MS, easing: easeOut }); }
        }
        return done;
      },
    };
    try {
      for (;;) {
        const r = run;
        try { await r.finished; if (r === run) break; } catch { if (r === run) return false; }
      }
      if (my !== gen) return false;
      running = null;
      place(to, [], { via, turn: true });
      landed(to, { via });
      return true;
    } finally { if (running === me) running = null; resolve(); }
  }
  async function crossfade(from, to, via) {
    const my = ++gen;
    let resolve;
    const done = new Promise((r) => (resolve = r));
    const anims = elsOf(from).map((el) => track(el).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out", fill: "forwards" }));
    const me = running = { to: to.join(), settle: () => { place(to); landed(to, { via }); }, hurry: () => done };
    try {
      try { await Promise.all(anims.map((a) => a.finished)); } catch { return; }
      if (my !== gen) return;
      running = null; place(to); landed(to, { via });
    } finally { if (running === me) running = null; resolve(); }
  }
  function show(pageId, opts = {}) {
    const { via, instant, cold } = opts;
    const vs = views(), index = vs.findIndex((v) => v.includes(pageId));
    if (index < 0) return;
    const pages = vs[index];
    if (current.index === index && current.pages.join() === pages.join() && !running) { place(pages); return; }
    if (running && running.to === pages.join() && via === "swipe") return;
    if (running) {
      const first = !queued;
      queued = { pageId, opts, focus: queued?.focus };
      if (first) {
        const r = running;
        Promise.resolve(r.hurry ? r.hurry() : settleRunning()).then(() => {
          if (running === r) settleRunning();
          const q = queued; queued = null;
          if (!q) return;
          show(q.pageId, q.opts);
          if (q.focus) focusHeading();
        });
      }
      return;
    }
    if (instant || current.index < 0 || via === "swipe") { gen++; place(pages, [], { via, cold, turn: true }); landed(pages, { via, cold }); return; }
    const from = current.pages, dir = Math.sign(index - current.index) || 1;
    const scrolls = elsOf(from).map((el) => el.scrollTop);
    place(pages, from, { via, turn: true });
    if (ctx.reducedMotion() || via === "swipe-fade") return crossfade(from, pages, via);
    flip(dir, from, pages, { scrolls, via });
  }
  function step(delta, { origin, via = "tap" } = {}) {
    const vs = views(), i = current.index + delta;
    if (i >= vs.length) return ctx.router.go({ kind: "finish", page: "10" }, { origin, via });
    if (i < 0) return;
    ctx.router.turnTo(vs[i][0], { origin, via });
  }
  const blocked = () => openOverlay || ctx.guide?.isOpen || document.querySelector("dialog[open]");
  bus.on("route", ({ route, cause, origin, via, source }) => {
    const leavingBack = route.page === "01" && document.activeElement.matches(".reach__prev");
    const ov = route.kind === "page" ? null : ctx.overlays.get(route.kind);
    if (route.kind === "product" && ctx.turn.current.index >= 0 && document.querySelector(".product-sheet:not([hidden])")) route.context = current.pages[0];
    const page = route.context || route.page;
    if (route.kind === "product" && source?.matches(".tag")) route.context = current.pages[0];
    show(route.context || page, { origin, via, cold: cause === "start", instant: cause !== "go" || route.kind !== "page" || !!source || via === "reader" });
    ctx.store.set("last", route.page);
    if (ctx.loupe?.studying) ctx.loupe.close();
    if (route.overStory) { storyBelow = openOverlay; openOverlay = null; }
    if (openOverlay && openOverlay !== ov) { const o = openOverlay; openOverlay = null; try { o.close?.(); } catch (e) { console.error(e); } }
    if (storyBelow && !route.overStory) {
      if (route.kind === "story") { openOverlay = storyBelow; storyBelow = null; return; }
      storyBelow.close(); storyBelow = null;
    }
    if (ov) { try { ov.open(route, { source, origin }); openOverlay = ov; } catch (e) { console.error(e); } }
    const immersive = doc.classList.contains("is-immersive") && cause === "go";
    if (route.kind === "page" && (via === "key" || source || leavingBack || immersive)) { if (queued) queued.focus = true; else focusHeading(); }
  });
  function focusHeading() {
    const el = ctx.pageEl(current.pages[0]); if (!el) return;
    const h = el.querySelector("h1, h2, .display, .mega");
    const t = h || el;
    if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
    t.focus({ preventScroll: true });
    title = t;
  }
  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || blocked()) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable], [data-keys], dialog, [role=dialog]")) return;
    const nowhere = e.target === document.body || e.target === title;
    const keys = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 };
    if (e.key in keys) { e.preventDefault(); step(keys[e.key], { via: "key" }); }
    else if (e.key === "Home" && nowhere) { e.preventDefault(); ctx.router.turnTo("01", { via: "key" }); }
    else if (e.key === "End" && nowhere) { e.preventDefault(); ctx.router.turnTo(issue.pages.at(-1).id, { via: "key" }); }
  });
  const noDrag = (t) => t.closest?.("input, textarea, select, [contenteditable], [data-keys], [data-no-turn], video");
  const noSwipe = (e) => { if (e.target.closest?.("[data-no-swipe]")) return true; const own = noDrag(e.target); return own && !(e.pointerType === "touch" && own.matches("[data-swipe], [data-swipe] video")); };
  function scrollsX(t, dir) {
    for (let el = t; el && el !== host; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 2) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === "auto" || ox === "scroll") {
          if (dir === 0) return true;
          if (dir > 0 && el.scrollLeft + el.clientWidth < el.scrollWidth - 2) return true;
          if (dir < 0 && el.scrollLeft > 2) return true;
        }
      }
    }
    return false;
  }
  const resist = (els, dx) => { for (const el of els) el.style.transform = dx ? `translateX(${dx}px)` : ""; };
  async function springResist(from, els) {
    const my = ++gen;
    running = { to: current.pages.join(), settle: () => place(current.pages) };
    const a = els.map((el) => track(el).animate([{ transform: `translateX(${from}px)` }, { transform: "translateX(0)" }], { duration: 280, easing: easeOut, fill: "forwards" }));
    try { await Promise.all(a.map((x) => x.finished)); } catch { return; }
    if (my !== gen) return;
    running = null; place(current.pages);
  }
  async function springBack(p) {
    const my = ++gen, sc = scene;
    doc.classList.add("is-turning");
    running = { to: current.pages.join(), settle: () => place(current.pages) };
    try { await sc.animate(p, 0, { duration: Math.max(180, Math.min(320, p * 700)), easing: easeOut }).finished; }
    catch { if (my === gen) doc.classList.remove("is-turning"); return; }
    if (my !== gen) return;
    running = null; place(current.pages); doc.classList.remove("is-turning");
  }
  const ends = (page) => page.scrollTop + page.clientHeight >= page.scrollHeight - 2;
  let pointing = null;
  function point(dir) {
    if (ctx.reducedMotion() || running || pointing?.playState === "running") return;
    pointing = document.querySelector(dir > 0 ? "#reach .full-stop" : "#reach .reach__prev")?.animate(
      [0, 8, 0, 4, 0].map((x) => ({ translate: `${x * dir}px` })), { duration: 620, easing: "ease-in-out" });
  }
  let drag = null, pan = null;
  const press = (e) => {
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0) || blocked() || noSwipe(e)) return;
    if (e.pointerType === "mouse" && scrollsX(e.target, 0)) return;
    if (running) running.hurry ? running.hurry() : settleRunning();
    drag = { id: e.pointerId, type: e.pointerType, x0: e.clientX, y0: e.clientY, dx: 0, p: 0, mode: "pending", samples: [[e.timeStamp, e.clientX]], target: e.target };
  };
  host.addEventListener("pointerdown", press);
  for (const frame of document.querySelectorAll("#bar, #reach")) frame.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && !e.target.closest("a, button")) press(e); });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (drag.mode === "pending") {
      if (Math.hypot(dx, dy) < 8 || running) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2 || scrollsX(drag.target, -Math.sign(dx))) { drag = null; return; }
      drag.mode = "drag"; pan = null;
      try { host.setPointerCapture(e.pointerId); } catch {}
      doc.classList.add("is-dragging");
      drag.cur = elsOf(current.pages);
      drag.x0 = e.clientX;
    }
    if (drag.mode !== "drag") return;
    let d = e.clientX - drag.x0;
    const dir = d < 0 ? 1 : -1, vs = views(), nb = vs[current.index + dir] || null;
    if (drag.dir !== dir) {
      if (drag.dir !== undefined) place(current.pages);
      drag.dir = dir; drag.nb = nb;
      if (nb) { const scrolls = drag.cur.map((el) => el.scrollTop); beneath(nb); if (!ctx.reducedMotion()) makeScene(dir, current.pages, nb, scrolls); }
    }
    drag.samples.push([e.timeStamp, e.clientX]); if (drag.samples.length > 6) drag.samples.shift();
    drag.raw = d;
    if (!nb) { d *= 0.28; drag.dx = d; if (!ctx.reducedMotion()) resist(drag.cur, d); return; }
    drag.dx = d;
    if (scene && !ctx.reducedMotion()) { drag.p = scene.progressAt(d); scene.set(drag.p); }
  });
  async function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    doc.classList.remove("is-dragging");
    if (d.mode !== "drag") return;
    suppressClick = true; setTimeout(() => (suppressClick = false), 0);
    const s = d.samples, [t0, x0] = s[0], [t1, x1] = s[s.length - 1];
    const v = t1 > t0 && e.timeStamp - t1 < 100 ? (x1 - x0) / (t1 - t0) : 0;
    const w = W();
    const travel = d.raw ?? d.dx;
    const commit = e.type !== "pointercancel" && (Math.abs(travel) > w * 0.25 || (Math.abs(v) > 0.4 && Math.sign(v) === Math.sign(travel)));
    if (ctx.reducedMotion()) {
      place(current.pages);
      if (commit) step(d.dir, { via: "swipe-fade" });
      return;
    }
    if (commit && d.nb && scene) {
      doc.classList.add("is-turning");
      const from = current.pages, to = d.nb, sc = scene;
      sc.from = from.join(); sc.to = to.join();
      const left = 1 - d.p, speed = Math.abs(v);
      const duration = Math.max(240, Math.min(480, (left * TURN_MS) / Math.max(1, speed / 0.6)));
      const turn = flip(d.dir, from, to, { p0: d.p, timing: { duration, easing: easeFollow }, via: "swipe" });
      ctx.router.turnTo(to[0], { via: "swipe" });
      await turn;
    } else if (commit && d.dir > 0 && current.index === views().length - 1) {
      await springResist(d.dx, d.cur);
      ctx.router.go({ kind: "finish", page: "10" }, { via: "swipe" });
    } else if (d.nb && scene) springBack(d.p);
    else springResist(d.dx, d.cur);
  }
  addEventListener("pointerup", endDrag);
  addEventListener("pointercancel", endDrag);
  host.addEventListener("dragstart", (e) => e.preventDefault());
  addEventListener("click", (e) => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); suppressClick = false; } }, true);
  const keepsUpDown = "input, textarea, select, [contenteditable], [data-no-turn], .is-tools .studio";
  addEventListener("touchstart", (e) => {
    pan = null;
    const t = e.touches[0], on = e.target;
    if (e.touches.length > 1 || blocked() || (visualViewport?.scale ?? 1) > 1.01) return;
    if (!on.closest?.("#issue, #bar, #reach") || on.closest(keepsUpDown)) return;
    const page = on.closest(".page") || ctx.pageEl(current.pages[0]);
    pan = { page, x: t.clientX, y: t.clientY, top: page.scrollTop, up: ends(page), down: page.scrollTop <= 0, samples: [[e.timeStamp, t.clientY]] };
  }, { passive: true });
  addEventListener("touchmove", (e) => {
    if (e.touches.length > 1) pan = null;
    if (!pan) return;
    pan.samples.push([e.timeStamp, e.touches[0].clientY]); if (pan.samples.length > 6) pan.samples.shift();
  }, { passive: true });
  addEventListener("touchcancel", () => { pan = null; });
  addEventListener("touchend", (e) => {
    const s = pan; pan = null;
    if (!s || e.touches.length || blocked() || !getSelection().isCollapsed) return;
    const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y, far = Math.abs(dy), dir = dy < 0 ? 1 : -1;
    if (far < 24 || far < Math.abs(dx) * 1.5 || !(dir > 0 ? s.up : s.down) || Math.abs(s.page.scrollTop - s.top) > 2) return;
    const [t0, y0] = s.samples[0], [t1, y1] = s.samples.at(-1), v = t1 > t0 && e.timeStamp - t1 < 100 ? (y1 - y0) / (t1 - t0) : 0;
    if (far > innerHeight * .25 || (far > 40 && Math.abs(v) > .4 && Math.sign(v) === Math.sign(dy))) step(dir, { via: "pan" });
    else if (dir > 0) point(1);
  });
  let wheel = { t: -1e4, ax: 0, ay: 0, locked: false, edge: 0 }, notched = -1e4, slid = -1e4, kept = { t: -1e4, y: 0, said: false };
  const NOTCH_REST = 700, SPIN_GAP = 120, SLID_REST = 300;
  const isNotch = (e, dy) => e.deltaMode > 0 || Math.abs(dy) >= 100 || Math.abs(dy) % 4.000244140625 === 0 ||
    (!!e.wheelDeltaY && e.wheelDeltaY % 120 === 0 && e.wheelDeltaY !== -3 * dy);
  addEventListener("wheel", (e) => {
    const frame = e.target.closest?.("#bar, #reach");
    if (blocked() || e.ctrlKey || !(frame || host.contains(e.target))) return;
    const scale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
    const dx = e.deltaX * scale, dy = e.deltaY * scale;
    const now = e.timeStamp;
    if (e.target.closest?.(keepsUpDown)) {
      const page = e.target.closest(".page"), rest = now - kept.t; kept.t = now;
      if (rest > 220) kept.said = false;
      if (rest > 1000 || dy * kept.y < 0) kept.y = 0;
      if (!page || kept.said || Math.abs(dx) >= Math.abs(dy) || !(dy > 0 ? ends(page) : page.scrollTop <= 0)) return;
      kept.y += dy;
      if (isNotch(e, dy) || Math.abs(kept.y) >= 100) { kept.y = 0; kept.said = true; point(Math.sign(dy)); }
      return;
    }
    const gap = now - wheel.t, fresh = gap > 220;
    wheel.t = now;
    if (fresh) { wheel = { t: now, ax: 0, ay: 0, locked: false, edge: 0 }; }
    if (Math.abs(dx) > Math.abs(dy)) {
      if (scrollsX(e.target, Math.sign(dx))) return;
      e.preventDefault();
      if (wheel.locked) return;
      wheel.ax += dx;
      if (Math.abs(wheel.ax) > 60) { wheel.locked = true; step(wheel.ax > 0 ? 1 : -1, { via: "wheel" }); }
      return;
    }
    if (!dy) return;
    const page = e.target.closest?.(".page") || ctx.pageEl(current.pages[0]); if (!page) return;
    const atEnd = ends(page), atTop = page.scrollTop <= 0;
    const edge = dy > 0 && atEnd ? 1 : dy < 0 && atTop ? -1 : 0;
    if (fresh) wheel.edge = edge;
    if (isNotch(e, dy)) {
      const rests = now - notched < NOTCH_REST;
      if ((edge || rests) && e.cancelable) e.preventDefault();
      if (rests) return;
      if (!edge) { slid = now; if (frame) page.scrollBy({ top: dy, behavior: ctx.reducedMotion() ? "instant" : "smooth" }); return; }
      if (gap < SPIN_GAP || now - slid < SLID_REST) return;
      notched = now; wheel.locked = true;
      return step(edge, { via: "wheel" });
    }
    if (frame && !edge) page.scrollBy({ top: dy });
    if (!wheel.edge || wheel.locked || Math.sign(dy) !== wheel.edge) return;
    wheel.ay += dy;
    if (Math.abs(wheel.ay) > 140) { wheel.locked = true; step(wheel.edge, { via: "wheel" }); }
  }, { passive: false });
  matchMedia(issue.spreadQuery).addEventListener("change", () => { settleRunning(); if (current.pages[0]) { gen++; current = { index: -1, pages: current.pages }; place(viewOf(current.pages[0])); } });
  return {
    show, viewOf, views, focusHeading,
    next: (origin) => step(1, { origin, via: "tap" }),
    prev: (origin) => step(-1, { origin, via: "tap" }),
    get current() { return current; },
    get busy() { return !!running; },
  };
}
