
import * as data from "./data.js";
const root = document.documentElement;
root.classList.add("js");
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
let fingers = 0, openingDue = false;
const openingOff = () => { openingDue = false; root.classList.remove("is-opening"); };
["touchstart", "touchend", "touchcancel"].forEach((t) => window.addEventListener(t, (e) => { fingers = e.touches ? e.touches.length : 0; if (!fingers && openingDue) openingOff(); }, { passive: true }));
const holdOpening = () => {
  root.classList.add("is-opening");
  setTimeout(() => { if (!fingers) openingOff(); else openingDue = true; }, 400);
  setTimeout(openingOff, 1200);
};
const coverPic = $("img.cover-img");
const endWait = () => { const l = $("#loader"); if (l) l.remove(); root.classList.remove("is-loading", "is-late", "to-walk", "to-below"); };
const coverImg = () => { if (coverPic && coverPic.dataset.src && !coverPic.src.includes("/tower-")) { coverPic.src = coverPic.dataset.src; coverPic.removeAttribute("data-src"); } };
const sampleEl = $("#sample"), sampleMq = matchMedia(sampleEl && sampleEl.dataset.walk || "not all"), sampleStops = sampleEl ? Array.from(sampleEl.querySelectorAll(".sp-stop")) : [];
let popup = null, popupFile = null, asked = false, lowWindow = !!sampleEl && sampleEl.classList.contains("is-low");
const walking = () => !!sampleEl && sampleEl.classList.contains("is-live") && sampleMq.matches;
const plainSample = () => { if (popup) { popup.destroy(); popup = null; } else if (sampleEl) sampleEl.classList.remove("is-live"); };
const stillSample = (turn) => {
  const s = history.state || {}, q = location.hash === "#sample" && walking() && !s.dotSample ? s.dotStill : null;
  if (walking() || !spot) noteSpot(true);
  lowWindow = !sampleMq.matches; turn(); popup = null; if (settled !== "motion") return;
  if (!Number.isFinite(q)) { holdSpot(); return; }
  spot = null; const go = () => window.scrollTo(0, Math.round(pageTop(sampleEl) + q * (sampleEl.offsetHeight - window.innerHeight))); go(); requestAnimationFrame(go);
};
const roomy = () => {
  const p = document.createElement("div"); p.style.cssText = "position:absolute;visibility:hidden;width:0;height:100svh"; document.body.append(p);
  const h = p.offsetHeight || window.innerHeight; p.remove();
  return matchMedia(sampleEl.dataset.walk.replace(/min-height:\s*(\d+)px/g, (_, n) => (h >= +n ? "min-width:0px" : "max-width:0px"))).matches;
};
const wakeSample = () => {
  if (!sampleMq.matches || settled !== "motion" || popup) return;
  if (!sampleEl.classList.contains("is-live")) {
    const r = sampleEl.getBoundingClientRect(); if (!lowWindow || (r.top < window.innerHeight && r.bottom > 0) || !roomy()) return;
    sampleEl.classList.add("is-live"); holdSpot();
  }
  lowWindow = false;
  if (asked) { popupFile = null; sample.want(); }
};
const idle = (fn, ms) => { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: ms }); else setTimeout(fn, 60); };
const sampleAt = () => {
  const h = window.innerHeight, r = sampleEl.getBoundingClientRect(), st = walking() ? $("#sample .sp-stage").offsetHeight : h;
  return r.top > 8 || r.bottom < h * 0.5 ? null : -r.top / Math.max(1, r.height - st);
};
const sample = {
  want() {
    asked = true;
    if (popupFile || settled === "static" || !walking()) return popupFile;
    if (sampleEl.getBoundingClientRect().bottom < window.innerHeight * 1.5) sampleStops.forEach((e, i) => e.classList.toggle("is-on", i === sampleStops.length - 1));
    const mine = popupFile = import("./sample.js").then((m) => new Promise((r) => idle(r, 400)).then(() => {
      if (settled === "static" || !walking() || popup || mine !== popupFile) return;
      popup = m.init(sampleEl, { quiet: () => !!(ui && ui.quiet), change: stillSample, turned: () => noteSoon() });
      const net = navigator.connection; if (!(net && net.saveData)) popup.warm();
    })).catch((e) => { console.warn("[main] sample", e); if (settled !== "static") stillSample(plainSample); });
    return popupFile;
  },
  ready: (ms) => Promise.race([Promise.resolve(sample.want()).then(() => (popup ? popup.seen(ms) : null)), new Promise((r) => setTimeout(r, ms))]),
  keep(sure) {
    if (popup) { popup.keep(sure); return; }
    if (settled !== "motion" || walking() || !sampleEl) return;
    const q = sampleAt(); if (q === null || (!sure && location.hash !== "#sample")) return;
    try { history.replaceState({ ...history.state, dotStill: +q.toFixed(5), dotSample: null }, "", location.pathname + location.search + "#sample"); } catch (e) {   }
  },
  place() {
    const s = history.state || {}, p = s.dotSample || [s.dotStill];
    return Array.isArray(p) && p.every(Number.isFinite) ? p : null;
  },
  link: () => (popup ? popup.link : null),
};
if (sampleEl) {
  if (location.hash === "#sample" || qs.get("at") === "sample") sample.want();
  bus.on("floor", ({ floor }) => { if (floor === 2 || floor === "roof") sample.want(); });
  bus.on("stop", ({ name }) => { if (/^(poster|street|sample)$/.test(name)) sample.want(); else if (name === "join") setTimeout(() => idle(() => sample.want(), 1500), 1500); });
  sampleEl.addEventListener("click", (e) => { if (e.target.closest("a")) sample.keep(true); }, true);
  window.addEventListener("pagehide", () => sample.keep());
  try { sampleMq.addEventListener("change", () => { if (sampleMq.matches) wakeSample(); else if (settled !== "static" && sampleEl.classList.contains("is-live")) stillSample(plainSample); }); } catch (e) {   }
}
const BELOW = /^#(join|featured|brands|ask)$/;
const under = {
  keep(sure) {
    const s = history.state || {}, put = (o, hash) => { try { history.replaceState({ ...s, ...o }, "", location.pathname + location.search + hash); } catch (e) {   } };
    if (settled === "static") { const y = Math.round(window.scrollY); if (history.scrollRestoration === "manual" && s.dotY !== y) put({ dotY: y }, location.hash); return; }
    const j = $("#join"); if (settled !== "motion" || !j || (!sure && !BELOW.test(location.hash))) return;
    const d = Math.round(-j.getBoundingClientRect().top); if (d < -window.innerHeight * 0.5 || s.dotJoin === d) return;
    put({ dotJoin: d }, BELOW.test(location.hash) ? location.hash : "#join");
  },
  place() {
    const s = history.state || {}, j = $("#join");
    if (settled === "static") return history.scrollRestoration === "manual" && Number.isFinite(s.dotY) ? s.dotY : null;
    return j && BELOW.test(location.hash) && Number.isFinite(s.dotJoin) ? Math.round(j.getBoundingClientRect().top + window.scrollY) + s.dotJoin : null;
  },
};
window.addEventListener("pagehide", () => under.keep());
let spot = null, spotLock = 0, spotT = 0;
const inView = (el, h) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > 8 && r.top < h - 8; };
const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;
function sampleSpot(h) {
  if (!sampleEl) return null;
  const r = sampleEl.getBoundingClientRect(); if (r.top > h * 0.5 || r.bottom < 8) return null;
  if (walking()) { const el = (popup && popup.el) || sampleEl; return { sample: true, el, top: el === sampleEl ? 0 : 72, off: r.bottom, y: pageTop(sampleEl), tall: r.height, q: -r.top / Math.max(1, r.height - $("#sample .sp-stage").offsetHeight) }; }
  for (const el of document.querySelectorAll("#sample .sp-copy,#sample .sp-still")) { const e = el.getBoundingClientRect(); if (e.height > 0 && e.bottom > h * 0.3) return { sample: true, el, top: e.top, off: r.bottom, y: pageTop(el) }; }
  return null;
}
function plainSpot(h) {
  for (const el of document.querySelectorAll("#relay,.room,#street")) { const r = el.getBoundingClientRect(); if (r.height > 0 && r.bottom > h * 0.3) return r.top < h ? { el, top: r.top, off: 0, y: pageTop(el) } : null; }
  return null;
}
function findSpot() {
  const join = $("#join"), h = window.innerHeight; if (!join) return null;
  const jt = join.getBoundingClientRect().top; if (jt > h * 0.6) return sampleSpot(h) || (settled === "static" ? plainSpot(h) : null);
  const a = document.activeElement;
  let el = a && a !== document.body && a.closest && a.closest("#join,.foot") && !a.matches("#join") && inView(a, h) ? a : null;
  if (!el) { let first = null; for (const e of document.querySelectorAll("#join h2,#join h3,#join h4,#join p,#join li,#join .field,#join .check,#join summary,#join .btn,.foot a,.foot p")) { const r = e.getBoundingClientRect(); if (r.height <= 0 || r.top < 40 || r.top > h - 8) continue; first = first || e; if (r.top > h * 0.3) { el = e; break; } } el = el || first; }
  return { el: el || join, top: (el || join).getBoundingClientRect().top, off: jt, used: !!el && el === a, y: pageTop(el || join) };
}
const noteSpot = (now) => { if (now === true || performance.now() >= spotLock) spot = findSpot(); };
const noteSoon = () => { clearTimeout(spotT); spotT = setTimeout(() => { noteSpot(); under.keep(); if (!popup) sample.keep(); }, 140); };
function putSpot(sure) {
  if (!spot) return;
  if (!spot.sample) { if (sure !== true && !spot.held && !spot.used && Math.abs(pageTop(spot.el) - spot.y) < 1) return; spot.held = true; }
  else {
    const walk = walking(), at = pageTop(spot.tall ? sampleEl : spot.el);
    if (sure !== true && !spot.held && walk === !!spot.tall && Math.abs(at - spot.y) < 1 && (!walk || Math.abs(sampleEl.offsetHeight - spot.tall) < 2)) return;
    spot.held = true;
    if (walk) {
      const y = spot.tall ? Math.round(pageTop(sampleEl) + spot.q * (sampleEl.offsetHeight - $("#sample .sp-stage").offsetHeight)) : pageTop(sampleEl);
      if (Math.abs(y - window.scrollY) > 1) window.scrollTo(0, Math.max(0, y)); return;
    }
  }
  const note = $(".short-note"), foot = note && note.getClientRects().length ? note.offsetHeight : 0;
  const shown = spot.el.getClientRects().length > 0, r = (shown ? spot.el : $("#join")).getBoundingClientRect(), h = window.innerHeight - foot;
  let want = shown ? spot.top : spot.off;
  if (shown) want = Math.max(Math.min(want, h - Math.min(r.height, h * 0.5) - 24), Math.min(want, spot.used ? 72 : want));
  if (Math.abs(r.top - want) > 1) window.scrollTo(0, Math.max(0, Math.round(window.scrollY + r.top - want)));
}
const holdSpot = () => { if (!spot) return; spotLock = performance.now() + 900; putSpot(); requestAnimationFrame(() => { putSpot(); requestAnimationFrame(putSpot); }); [180, 420, 800].forEach((t) => setTimeout(() => { if (performance.now() < spotLock) putSpot(); }, t)); setTimeout(() => { if (!(spot && spot.used)) noteSpot(); }, 960); };
window.addEventListener("scroll", noteSoon, { passive: true });
window.addEventListener("focusin", noteSoon);
["wheel", "touchmove"].forEach((t) => window.addEventListener(t, () => { spotLock = 0; }, { passive: true }));
window.addEventListener("resize", holdSpot);
let left = null;
window.addEventListener("pagehide", () => { noteSpot(true); left = { y: window.scrollY, w: window.innerWidth, spot }; });
window.addEventListener("pageshow", (e) => {
  const was = left; left = null; if (!e.persisted || !was || settled !== "motion") return;
  if (was.w !== window.innerWidth && was.spot) { spot = was.spot; spot.held = true; holdSpot(); return; }
  const there = () => { if (Math.abs(window.scrollY - was.y) > 1) window.scrollTo(0, was.y); };
  there(); requestAnimationFrame(there);
});
const SHORT = matchMedia("(orientation: landscape) and (max-height: 520px)");
let shortStatic = SHORT.matches && !qs.has("static") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
const onShort = () => {
  if (SHORT.matches && settled === "motion") {
    shortStatic = true; root.classList.add("short"); toStatic(spot ? null : nav && nav.current());
  }
  else if (!SHORT.matches && shortStatic && settled === "static") root.classList.remove("short");
  else if (SHORT.matches && shortStatic && settled === "static") root.classList.add("short");
};
let shortNote = null;
const noteShort = () => {
  if (!shortStatic || settled !== "static") return;
  if (!shortNote) {
    const main = $("#main"); if (!main) return;
    shortNote = document.createElement("p"); shortNote.className = "short-note"; shortNote.setAttribute("role", "note");
    main.insertBefore(shortNote, main.firstChild);
  }
  const fits = !SHORT.matches, key = fits ? "fits" : "short"; if (shortNote.dataset.k === key) return;
  shortNote.dataset.k = key; shortNote.textContent = "";
  const t = document.createElement("span"), a = document.createElement("a");
  t.textContent = fits ? "This window is tall enough for the building walk now. " : "Plain page: this window is too short for the walk. Turn the phone upright or make it taller, then ";
  a.href = "./"; a.textContent = fits ? "Walk the building" : "walk the building"; a.className = "short-go";
  const x = document.createElement("button"); x.type = "button"; x.className = "short-x"; x.setAttribute("aria-label", "Hide this note"); x.textContent = "\u00d7";
  x.addEventListener("click", () => { if (shortNote) { shortNote.remove(); shortNote = null; shortStatic = false; } });
  t.append(a, "."); shortNote.append(t, x);
};
try { SHORT.addEventListener("change", () => { onShort(); noteShort(); }); } catch (e) {   }
const progEls = Array.from(document.querySelectorAll(".rail-prog, .bar-prog"));
let progQ = false, progWas = "";
const progRun = () => { progQ = false; const v = root.style.getPropertyValue("--prog"); if (v !== progWas) { progWas = v; progEls.forEach((e) => e.style.setProperty("--prog", v)); } };
const progAsk = () => { if (!progQ) { progQ = true; requestAnimationFrame(() => requestAnimationFrame(progRun)); } };
if (progEls.length) { window.addEventListener("scroll", progAsk, { passive: true }); window.addEventListener("resize", progAsk, { passive: true }); }
function startUI(tier, stay = false) {
  if (ui || !uiMod || typeof uiMod.initUI !== "function") return;
  try { ui = uiMod.initUI({ tier, nav, bus, data, manifest, sound, sample, under, stay }); } catch (e) { console.warn("[main] ui", e); }
  if (ui && ui.film) DOT.film = { play: () => ui.film.play(), stop: () => ui.film.stop() };
  progAsk();
}
const plainOf = (stop) => {
  const m = /^r(\d\d)$/.exec(stop || ""), f = /^f([12])$/.exec(stop || "");
  return m || f ? $("#room-" + (m ? m[1] : f[1] === "1" ? "06" : "11")) : stop === "poster" ? $("#room-15") : /^(hand\d|relay-end)$/.test(stop) ? $("#relay") : /^(enter|f0)$/.test(stop) ? $("#building") : stop && stop !== "cover" ? document.getElementById(stop) : null;
};
function toStatic(stop) {
  if (settled === "static") return;
  if (settled !== "motion" || !spot) noteSpot();
  const took = !settled; settled = "static"; plainSample();
  try { if (window.gsap) window.gsap.killTweensOf("*"); } catch (e) {   }
  try { if (nav) nav.destroy(); } catch (e) { console.warn("[main] destroy", e); }
  try { if (window.ScrollTrigger) window.ScrollTrigger.getAll().forEach((t) => t.kill()); } catch (e) {   }
  try { if (stage) stage.destroy(); } catch (e) {   }
  nav = null; stage = null;
  root.classList.remove("motion", "is-opening"); root.classList.add("static");
  endWait(); coverImg();
  DOT.tier = "static"; DOT.nav = null; DOT.stage = null; DOT.dot = { sun: () => null };
  DOT.goTo = (name) => { const m = /^r(\d\d)$/.exec(name || ""); const el = m ? $("#room-" + m[1]) : document.getElementById(name); if (el) el.scrollIntoView(); };
  DOT.at = () => null;
  bus.emit("tier", { tier: "static" });
  startUI("static");
  noteShort();
  const at = took && !window.__dotMoved ? under.place() : null, el = plainOf(stop);
  if (at !== null) { spot = null; const go = () => window.scrollTo(0, at); go(); requestAnimationFrame(go); }
  else if (spot) holdSpot();
  else if (el) requestAnimationFrame(() => { el.scrollIntoView(); });
}
const towerPic = () => new Promise((res, rej) => {
  const i = coverPic; if (!i) { rej(new Error("no cover picture")); return; }
  const ok = () => { const go = () => res(i); i.decode ? i.decode().then(go, go) : go(); };
  if (i.complete && i.naturalWidth > 2) { ok(); return; }
  if (i.dataset.failed) { rej(new Error("cover picture")); return; }
  i.addEventListener("load", ok, { once: true });
  i.addEventListener("error", () => { if (i.dataset.failed) rej(new Error("cover picture")); });
});
const frames = (n) => new Promise((r) => { const f = () => { if (n-- <= 0) r(); else requestAnimationFrame(f); }; f(); });
const breathe = () => new Promise((r) => { if (typeof MessageChannel === "function") { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); } else setTimeout(r, 0); });
const mark = (n) => { try { performance.mark("dot:" + n); } catch (e) {   } };
async function boot() {
  const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const plain = root.classList.contains("static") || qs.has("static") || reduced || !gsap || !ScrollTrigger;
  let bail = 0;
  const wait = (ms) => { bail = setTimeout(() => { if (settled) return; if (document.hidden) document.addEventListener("visibilitychange", () => { if (!settled) wait(6000); }, { once: true }); else toStatic(); }, ms); };
  if (!plain) wait(Math.max(1500, Math.min(6000, 10500 - performance.now())));
  let have = 0; const pct = $("#pct"), strokes = Array.from(document.querySelectorAll("#loader .sketch *"));
  const count = () => {
    have += 1; const v = Math.min(1, have / 6);
    if (pct) pct.textContent = Math.round(v * 100) + "%";
    strokes.forEach((el, i) => el.style.setProperty("--o", Math.min(1, Math.max(0, 1 - (v * 1.6 - i * 0.09))).toFixed(3)));
  };
  const here = (p) => { p.then(count, () => {}); return p; };
  const uiFile = here(import("./ui.js")).catch(() => null), soundFile = here(import("./sound.js")).catch(() => null);
  const story = plain ? null : [
    here(fetch("assets/img/manifest.json").then((r) => { if (!r.ok) throw new Error("manifest " + r.status); return r.json(); })),
    here(import("./stage.js")), here(import("./motion.js")), here(towerPic()),
  ];
  if (story) story.forEach((p) => p.catch(() => {}));
  let pressed = null;
  const early = (e) => { const b = e.target && e.target.closest && e.target.closest(".bar button,.rail button"); if (b) pressed = b; };
  if (!plain) document.addEventListener("click", early, true);
  const replay = () => { document.removeEventListener("click", early, true); if (pressed) pressed.click(); pressed = null; };
  const mods = await Promise.all([uiFile, soundFile]);
  uiMod = mods[0];
  try { sound = mods[1] && mods[1].createSound ? mods[1].createSound() : null; } catch (e) { sound = null; }
  if (sound) DOT.sound = { on: () => sound.on && sound.on(), off: () => sound.off && sound.off() };
  if (settled === "static") { startUI("static"); replay(); return; }
  if (plain) return toStatic();
  gsap.registerPlugin(ScrollTrigger);
  try {
    const [man, stageMod, motionMod] = await Promise.all(story.slice(0, 3));
    if (settled) return;
    manifest = man; mark("mods");
    const canvas = $("#stage");
    stage = canvas ? stageMod.createStage(canvas, { paper: manifest.paper || data.TONES.paper }) : null;
    if (!stage) { clearTimeout(bail); return toStatic(); }
    mark("stage");
    const tower = manifest.tower, img = await story[3];
    if (settled) return; mark("img");
    let pic = img;
    try { if (window.createImageBitmap) pic = await createImageBitmap(img); } catch (e) { pic = img; }
    if (settled) return;
    await breathe();
    if (stage.setCover(pic, { aspect: tower.aspect, sun: tower.sun, sunR: tower.sunR }) === false) throw new Error("cover texture");
    if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]);
    try { if (pic !== img && pic.close) pic.close(); } catch (e) {   }
    await breathe();
    if (settled) return;
    mark("cover");
    let want = null, wantFocus = false;
    const at = qs.get("at");
    if (at && data.STOPS.includes(at)) want = at;
    else if (uiMod && uiMod.addressAtBoot) { try { const a = uiMod.addressAtBoot(data); if (a && a.stop) { want = a.stop; wantFocus = true; } } catch (e) {   } }
    else { const m = /^#room-(\d\d)$/.exec(location.hash); if (m) want = "r" + m[1]; else if (data.STOPS.includes(location.hash.slice(1))) want = location.hash.slice(1); }
    noteSpot(); const stay = !!spot && !!window.__dotMoved;
    root.classList.remove("to-walk");
    nav = motionMod.initMotion({ stage, manifest, data, bus, sample, onFatal: () => toStatic(nav && nav.current()) }); mark("motion");
    clearTimeout(bail);
    settled = "motion";
    stage.onContextLost(() => toStatic(nav && nav.current()));
    ScrollTrigger.addEventListener("refresh", () => { if (performance.now() < spotLock) putSpot(); });
    DOT.tier = "motion"; DOT.stage = stage; DOT.nav = nav;
    Object.defineProperty(DOT, "stops", { get: () => nav ? nav.stops : [], configurable: true });
    DOT.goTo = (name, instant) => nav && nav.goTo(name, { instant: !!instant });
    DOT.at = () => (nav ? nav.current() : null);
    DOT.dot = { sun: () => (nav && nav.sun ? nav.sun() : null) };
    bus.on("dothandoff", (d) => { try { window.dispatchEvent(new CustomEvent("dot:handoff", { detail: d })); } catch (e) {   } });
    if (stay) holdSpot(); else if (!want) window.scrollTo(0, 0);
    const straight = !!want || stay || qs.has("noload");
    if (straight) { nav.intro(true); endWait(); if (spot) { nav.goTo(spot.sample ? "sample" : "join", { instant: true }); putSpot(true); [root, $("#bar")].forEach((e) => { if (e) e.setAttribute("data-act", "below"); }); $("#bar").classList.add("is-solid"); } }
    await breathe();
    if (settled !== "motion") return;
    startUI("motion", stay); mark("ui");
    if (want && !stay && !(wantFocus && ui)) nav.goTo(want, { instant: true });
    if (stay) holdSpot();
    if (straight) {
      if (want && !wantFocus) ScrollTrigger.refresh();
      nav.streamAll();
    } else if (root.classList.contains("is-late") && coverPic.classList.contains("is-in")) {
      nav.intro(true); await frames(3);
      if (settled !== "motion") return;
      coverPic.classList.add("is-out"); endWait(); controlsIn(0);
      setTimeout(() => { coverPic.classList.remove("is-out"); if (nav) nav.streamAll(); }, 700);
    } else {
      nav.prime(); await frames(2);
      if (settled !== "motion") return;
      endWait(); holdOpening(); nav.intro(false); controlsIn(500);
      setTimeout(() => nav && nav.streamAll(), 1200);
    }
    replay();
  } catch (e) {
    console.warn("[main] motion tier unavailable:", e);
    clearTimeout(bail);
    toStatic();
    replay();
  }
}
function controlsIn(delay) {
  document.querySelectorAll("#cover .play, #cover .cue").forEach((el) => { try { el.animate([{ opacity: 0, transform: "translateY(12px)" }, {}], { duration: 600, delay, easing: "ease-out", fill: "backwards" }); } catch (e) {   } });
}
boot();
