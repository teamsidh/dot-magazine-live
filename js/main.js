// DOT. Magazine · boot, tiers and wiring.
//
// Two tiers. `motion`: the WebGL stage and the scroll story. `static`: the same page as a plain editorial
// document (reduced motion, no WebGL, no GSAP, a failed cover image, or ?static). The static tier is also
// where the page lands if anything in the motion tier breaks, so the reader is never left with a blank screen.
//
// QA hooks: ?static · ?noload · ?at=<stop> · #room-07 and friends · window.DOT
import * as data from "./data.js";

const root = document.documentElement;
const qs = new URLSearchParams(location.search);
const $ = (s) => document.querySelector(s);

function makeBus() {
  const map = new Map();
  return {
    on(type, fn) { if (!map.has(type)) map.set(type, new Set()); map.get(type).add(fn); },
    off(type, fn) { const s = map.get(type); if (s) s.delete(fn); },
    emit(type, detail) { const s = map.get(type); if (s) for (const fn of Array.from(s)) { try { fn(detail || {}); } catch (e) { console.warn("[bus]", type, e); } } },
  };
}
const bus = makeBus();
const DOT = (window.DOT = {
  tier: root.classList.contains("static") ? "static" : "motion", stops: data.STOPS.map((name) => ({ name, y: 0 })), stage: null, nav: null, bus,
  goTo() {}, at: () => null, dot: { sun: () => null }, film: { play() {}, stop() {} }, sound: { on() {}, off() {} },
});

let nav = null, stage = null, ui = null, sound = null, uiMod = null, manifest = null, settled = false;

// while the loader is up nothing under it can take focus
const INERT = ["#bar", "#rail", "#main", ".foot", ".skip"];
const setInert = (on) => INERT.forEach((s) => document.querySelectorAll(s).forEach((el) => { if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert"); }));
// The gesture that hurries the loader away is not a scroll: the page stays put for the first beat of the opening
// (and until that finger is lifted), so the dot opens on the cover and not on a half-scrolled relay.
let fingers = 0, openingDue = false;
const openingOff = () => { openingDue = false; root.classList.remove("is-opening"); };
["touchstart", "touchend", "touchcancel"].forEach((t) => window.addEventListener(t, (e) => { fingers = e.touches ? e.touches.length : 0; if (!fingers && openingDue) openingOff(); }, { passive: true }));
const holdOpening = () => {
  root.classList.add("is-opening");
  setTimeout(() => { if (!fingers) openingOff(); else openingDue = true; }, 900);
  setTimeout(openingOff, 2600);                             // never longer than the opening itself
};
const removeLoader = () => { const l = $("#loader"); if (l) l.remove(); root.classList.remove("is-loading"); setInert(false); };
// the static tier shows the cover picture as an <img>; the motion tier never downloads it
const coverImg = () => { const i = document.querySelector("img.cover-img[data-src]"); if (i) { i.src = i.dataset.src; i.removeAttribute("data-src"); } };
// a phone turned on its side is too short for the story: it reads the plain page; turned back, the story returns
const SHORT = matchMedia("(orientation: landscape) and (max-height: 520px)");
let shortStatic = SHORT.matches && !qs.has("static") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const onShort = () => {
  if (SHORT.matches && settled === "motion") {
    // a reader who is in Take part stays there: the place is kept as a distance from the top of that section
    const j = $("#join"), jt = j ? j.getBoundingClientRect().top : 1;
    shortStatic = true; root.classList.add("short"); toStatic(jt <= window.innerHeight * 0.6 ? null : nav && nav.room);
    if (j && jt <= window.innerHeight * 0.6) { const put = () => window.scrollTo(0, Math.max(0, j.getBoundingClientRect().top + window.scrollY - jt)); put(); requestAnimationFrame(() => requestAnimationFrame(put)); }
  }
  // grown back: the plain page stays as it is until the next load, so nothing typed into its forms is lost
  else if (!SHORT.matches && shortStatic && settled === "static") root.classList.remove("short");
  else if (SHORT.matches && shortStatic && settled === "static") root.classList.add("short");
};
try { SHORT.addEventListener("change", onShort); } catch (e) { /* old Safari: no rotation handling */ }

function startUI(tier) {
  if (ui || !uiMod || typeof uiMod.initUI !== "function") return;
  try { ui = uiMod.initUI({ tier, nav, bus, data, manifest, sound }); } catch (e) { console.warn("[main] ui", e); }
  if (ui && ui.film) DOT.film = { play: () => ui.film.play(), stop: () => ui.film.stop() };
}

/** Switch to the static tier, from any point of the boot or the story. `room` keeps the reader's place. */
function toStatic(room) {
  if (settled === "static") return;
  settled = "static";
  try { if (window.gsap) window.gsap.killTweensOf("*"); } catch (e) { /* fine */ }
  try { if (nav) nav.destroy(); } catch (e) { console.warn("[main] destroy", e); }
  try { if (window.ScrollTrigger) window.ScrollTrigger.getAll().forEach((t) => t.kill()); } catch (e) { /* fine */ }
  try { if (stage) stage.destroy(); } catch (e) { /* fine */ }
  nav = null; stage = null;
  root.classList.remove("motion", "is-loading", "is-opening"); root.classList.add("static");
  removeLoader(); coverImg();
  DOT.tier = "static"; DOT.nav = null; DOT.stage = null; DOT.dot = { sun: () => null };
  DOT.goTo = (name) => { const m = /^r(\d\d)$/.exec(name || ""); const el = m ? $("#room-" + m[1]) : document.getElementById(name); if (el) el.scrollIntoView(); };
  DOT.at = () => null;
  bus.emit("tier", { tier: "static" });
  startUI("static");
  if (room) { const el = $("#room-" + String(room).padStart(2, "0")); if (el) requestAnimationFrame(() => el.scrollIntoView()); }
}

const loadImage = (src) => new Promise((res, rej) => {
  const img = new Image(); img.decoding = "async";
  img.onload = () => { const ok = () => res(img); img.decode ? img.decode().then(ok, ok) : ok(); };
  img.onerror = () => rej(new Error("image " + src));
  img.src = src;
});

// the boot is cut into tasks: the browser may paint and take input between its heavy steps
const breathe = () => new Promise((r) => { if (typeof MessageChannel === "function") { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); } else setTimeout(r, 0); });
const mark = (n) => { try { performance.mark("dot:" + n); } catch (e) { /* fine */ } };
async function boot() {
  const mods = await Promise.all([import("./ui.js").catch(() => null), import("./sound.js").catch(() => null)]);
  uiMod = mods[0];
  try { sound = mods[1] && mods[1].createSound ? mods[1].createSound() : null; } catch (e) { sound = null; }
  if (sound) DOT.sound = { on: () => sound.on && sound.on(), off: () => sound.off && sound.off() };

  const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (root.classList.contains("static") || qs.has("static") || reduced || !gsap || !ScrollTrigger) return toStatic();

  // where does the address ask to start?
  let want = null, wantFocus = false;
  const at = qs.get("at");
  if (at && data.STOPS.includes(at)) want = at;
  else if (uiMod && uiMod.addressAtBoot) { try { const a = uiMod.addressAtBoot(data); if (a && a.stop) { want = a.stop; wantFocus = true; } } catch (e) { /* fine */ } }
  else { const m = /^#room-(\d\d)$/.exec(location.hash); if (m) want = "r" + m[1]; else if (data.STOPS.includes(location.hash.slice(1))) want = location.hash.slice(1); }
  // the loader plays once per session; a later visit opens straight on the dot-to-sun opening
  let seen = false;
  try { seen = sessionStorage.getItem("dot:loaded") === "1"; } catch (e) { /* storage may be blocked */ }
  const noload = !!want || qs.has("noload");
  const quick = !noload && seen;

  try { history.scrollRestoration = "manual"; } catch (e) { /* fine */ }
  gsap.registerPlugin(ScrollTrigger);

  // ── the loader (ported from v3): a counter, a line sketch, then the lift ──
  const ld = { v: 0 }, pct = $("#pct"), strokes = Array.from(document.querySelectorAll("#loader .sketch *"));
  const ldUp = () => {
    if (pct) pct.textContent = Math.round(ld.v);
    strokes.forEach((s, i) => s.style.setProperty("--o", gsap.utils.clamp(0, 1, 1 - ((ld.v / 100) * 1.6 - i * 0.09))));
  };
  let firstLeg = Promise.resolve();
  let hurry = false, legTween = null;
  let legDone = () => {}, goal = 0;
  const reach = (v) => {
    if (noload || quick || v <= goal) return;
    goal = v;
    if (legTween) legTween.kill();
    legTween = gsap.to(ld, { v, duration: hurry ? 0.12 : Math.max(0.3, (v - ld.v) / 50), ease: "power1.out", onUpdate: ldUp, onComplete: () => { if (goal >= 92) legDone(); } });
    if (hurry) legTween.timeScale(4);
  };
  if (noload || quick) removeLoader();
  else {
    root.classList.add("is-loading"); window.scrollTo(0, 0); setInert(true);
    // real progress: each milestone raises the target; the counter eases to it and never runs ahead of the work
    firstLeg = new Promise((r) => { legDone = r; });
    reach(8);                                                   // the page and its scripts are here
    // any key, wheel or touch hurries the loader along
    const skip = () => { hurry = true; if (legTween) legTween.timeScale(4); ["keydown", "wheel", "touchstart", "pointerdown"].forEach((t) => window.removeEventListener(t, skip)); };
    ["keydown", "wheel", "touchstart", "pointerdown"].forEach((t) => window.addEventListener(t, skip, { passive: true }));
  }
  if (quick) { root.classList.add("is-loading"); window.scrollTo(0, 0); }
  // the loader must never trap the page
  const bail = setTimeout(() => { if (!settled) toStatic(); }, 6000);

  try {
    manifest = await fetch("assets/img/manifest.json").then((r) => { if (!r.ok) throw new Error("manifest " + r.status); return r.json(); }); reach(24);
    const { createStage } = await import("./stage.js");
    const { initMotion } = await import("./motion.js");
    if (settled) return;
    const canvas = $("#stage"); mark("mods"); reach(38);
    stage = canvas ? createStage(canvas, { paper: manifest.paper || data.TONES.paper }) : null;
    if (!stage) { clearTimeout(bail); return toStatic(); }
    const tower = manifest.tower, big = window.innerWidth >= 900 || (window.devicePixelRatio || 1) > 2.5;
    mark("stage"); reach(46);
    // the picture is chosen by how many device pixels it has to fill: a 1x laptop does not need the 2400 px file
    const need = Math.max(window.innerWidth / 1.6, window.innerHeight) * (window.devicePixelRatio || 1);
    const img = await loadImage(!big ? tower.src[1400] : need <= 1100 && tower.src[1600] ? tower.src[1600] : tower.src[2400]);
    if (settled) return; mark("img"); reach(78);
    // decoded off the main thread where the browser can (the cover is opaque, so no alpha is at stake)
    let pic = img;
    try { if (window.createImageBitmap) pic = await createImageBitmap(img); } catch (e) { pic = img; }
    if (settled) return;
    await breathe();
    if (stage.setCover(pic, { aspect: tower.aspect, sun: tower.sun, sunR: tower.sunR }) === false) throw new Error("cover texture");
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); reach(92);
    try { if (pic !== img && pic.close) pic.close(); } catch (e) { /* fine */ }
    await breathe();
    if (settled) return;
    mark("cover");
    nav = initMotion({ stage, manifest, data, bus, onFatal: (room) => toStatic(room) }); mark("motion");
    clearTimeout(bail);
    settled = "motion";
    stage.onContextLost(() => toStatic(nav && nav.room));
    DOT.tier = "motion"; DOT.stage = stage; DOT.nav = nav;
    Object.defineProperty(DOT, "stops", { get: () => nav ? nav.stops : [], configurable: true });
    DOT.goTo = (name, instant) => nav && nav.goTo(name, { instant: !!instant });
    DOT.at = () => (nav ? nav.current() : null);
    // the dot at the end of the walk: where the street's sun is, for whoever receives it below (see window event "dot:handoff")
    DOT.dot = { sun: () => (nav && nav.sun ? nav.sun() : null) };
    bus.on("dothandoff", (d) => { try { window.dispatchEvent(new CustomEvent("dot:handoff", { detail: d })); } catch (e) { /* fine */ } });
    await breathe();
    if (settled !== "motion") return;

    // the chrome listens first, so a deep link's first tone, floor and room events reach it
    if (!want) window.scrollTo(0, 0);
    startUI("motion"); mark("ui");
    if (want && nav.current() !== want) nav.goTo(want, { instant: true });

    if (noload) {
      nav.intro(true);
      nav.streamAll();
      if (want && !wantFocus) ScrollTrigger.refresh();
    } else if (quick) {
      root.classList.remove("is-loading"); holdOpening(); nav.intro(false);
      setTimeout(() => nav && nav.streamAll(), 1200);
    } else {
      await firstLeg;
      if (settled !== "motion") return;
      try { sessionStorage.setItem("dot:loaded", "1"); } catch (e) { /* fine */ }
      gsap.to(ld, { v: 100, duration: hurry ? 0.2 : 0.5, ease: "power2.inOut", onUpdate: ldUp, onComplete: () => {
        if (settled !== "motion") return;
        gsap.timeline({ onComplete: removeLoader }).timeScale(hurry ? 1.8 : 1.15)
          .to("#loader .pct, #loader .ld-line, #loader .sketch", { yPercent: -40, opacity: 0, duration: 0.5, stagger: 0.05, ease: "power2.in" })
          .to("#loader", { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "power4.inOut" }, "-=.15")
          .add(() => { root.classList.remove("is-loading"); holdOpening(); nav.intro(false); }, "-=.75");
        setTimeout(() => nav && nav.streamAll(), 1400);
      } });
    }
  } catch (e) {
    console.warn("[main] motion tier unavailable:", e);
    clearTimeout(bail);
    toStatic();
  }
}

boot();
