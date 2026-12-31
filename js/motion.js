
import * as W from "./world.js";
import { makeScenes, sceneTimes } from "./scenes.js";
const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
const INK = { paper: "#F6F1E7", ink: "#141312", orange: "#E8490F", indigo: "#1D2F55", terra: "#8F3418", cobalt: "#1F48B8" };
const SF = 0.2;
const SVH_PER_UNIT = 56;
const PACE = {
  wide: { hands: 0.77, back: 0.7, end: 0.42, flood: 0.5, enter: 0.6, place: 1.25, door: 0.55, first: 0.47, go: 0.48, land: 0.1, rest: 0.75, near: 0.48, open: 0.68, photo: 1.05, climb: 0.45, card: 1.15, roof: 0.54, sheet: 0.58, street: 0.58, last: 0.62 },
  phone: { hands: 1.2, back: 1, end: 0.8, flood: 0.6, enter: 0.8, place: 0.85, door: 0.5, first: 0.4, go: 0.38, land: 0.1, rest: 0.64, near: 0.38, open: 0.45, photo: 1.1, climb: 0.38, card: 0.95, roof: 0.4, sheet: 0.66, street: 0.55, last: 0.9 },
};
const ACT1_SVH = 340;
const FEATURE = [1, 8, 13, 15];
const CLIMB = { d: 1.02, roll: 0.04, hop: 0.12, turn: 0.27, top: 0.42, full: 0.54, stop: 0.74, shrink: 0.86, small: 1.0 };
const PRIME = 0.024;
const NS = "http://www.w3.org/2000/svg";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t, a, b) => { const k = prog(t, a, b); return k * k * (3 - 2 * k); };
const io2 = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
const io2s = (k) => lerp(k, io2(k), 0.55);
const io3 = (k) => (k < 0.5 ? 4 * k * k * k : 1 - 4 * (1 - k) * (1 - k) * (1 - k));
const in2 = (k) => k * k;
const out3 = (k) => 1 - (1 - k) * (1 - k) * (1 - k);
const geo = (a, b, k) => a * Math.pow(b / a, k);
const hex = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const RGB = Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, hex(v)]));
const mix3 = (a, b, k, out) => { out[0] = lerp(a[0], b[0], k); out[1] = lerp(a[1], b[1], k); out[2] = lerp(a[2], b[2], k); return out; };
const pad = (n) => String(n).padStart(2, "0");
export function initMotion({ stage, manifest, data, bus, sample = null, onFatal }) {
  const root = document.documentElement;
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
  const { ROOMS, FLOORS, STOPS, MASTHEAD, HANDS } = data;
  const el = {
    cover: $("#cover"), stage1: $("#cover .act-stage"), building: $("#building"), stage2: $("#building .act-stage"),
    under: $("#under"), over: $("#over"), lines: $("#lines"), dot: $("#dot"), canvas: $("#stage"), hud: $("#hud"),
    hudLevel: $("#hud .hud-level"), lift: $("#lift"), poster: $("#poster"), street: $("#street"), streetImg: $("#street .street-img"),
    join: $("#join"), relay: $("#relay"), sample: $("#sample"),
  };
  for (const k of ["cover", "stage1", "building", "stage2", "under", "over", "dot", "canvas"]) if (!el[k]) throw new Error("motion: missing #" + k);
  const rooms = ROOMS.map((r) => $("#room-" + pad(r.n)));
  if (rooms.some((r) => !r)) throw new Error("motion: missing room articles");
  const STAIR_CAP = [1, 2].map((f) => ["Up to the " + FLOORS[f].label.toLowerCase(), FLOORS[f].title + "."]).concat([["Up to the roof", "Contents."]]);
  const stairCap = document.createElement("p"); stairCap.className = "stair-cap"; stairCap.setAttribute("aria-hidden", "true");
  stairCap.append(document.createElement("span"), document.createElement("em")); document.body.append(stairCap);
  const emit = (type, detail) => { try { bus && bus.emit(type, detail || {}); } catch (e) {   } };
  const touch = matchMedia("(hover: none), (pointer: coarse)").matches;
  const S = (() => {
    let t = 1.3;
    const r = [], stairs = [];
    for (let n = 1; n <= 15; n++) {
      const feature = FEATURE.includes(n), first = n % 5 === 1, open = !!sceneTimes(n, 0), tv = n === 1 ? 0.76 : first ? 0.42 : feature ? 0.39 : open ? 0.33 : 0.35, d = (feature ? 0.46 : 0.4) + tv, a = t + tv;
      const o = sceneTimes(n, a);
      if (o) r.push({ n, s: t, d: o.e - t, tv, a, e: o.e, bEnd: a + 0.12, stop: o.stop, floor: ROOMS[n - 1].floor, o });
      else r.push({ n, s: t, d, tv, a, e: t + d, bEnd: a + 0.1, stop: a + (d - tv) * 0.5, floor: ROOMS[n - 1].floor });
      t += r[n - 1].d;
      if (n === 5 || n === 10) { stairs.push({ f: n / 5 - 1, s: t, d: CLIMB.d }); t += CLIMB.d; }
    }
    const roof = { s: t, d: 1.85 }; t += 1.85;
    const street = { s: t, d: 1.5 }; t += 1.5;
    return { enter: { s: 0, d: 1.3 }, rooms: r, stairs, roof, street, T: t };
  })();
  const comes = (r) => r.a - (r.n % 5 === 1 ? 0.12 : 0.43 * r.tv), goes = (r) => r.s + 0.4 * r.tv;
  const A = (() => {
    const s0 = 1.05, step = 1.4, e = s0 + 5 * step - 0.2, flood = e + 1.75, T = flood + 1.2;
    return { s0, step, e, flood, T, hand: (i) => s0 + i * step };
  })();
  root.classList.add("world-on");
  const wayOf = (parts) => {
    const K = [[0, 0]]; for (const [t, f] of parts) { const a = K[K.length - 1]; if (t > a[0]) K.push([t, a[1] + (t - a[0]) * f]); }
    const read = (v, a, b) => { let i = 1; while (i < K.length - 1 && v > K[i][a]) i++; const p = K[i - 1], q = K[i]; return p[b] + ((v - p[a]) / (q[a] - p[a])) * (q[b] - p[b]); };
    return { Q: K[K.length - 1][1], to: (t) => read(t, 0, 1), at: (q) => read(q, 1, 0) };
  };
  const ways = (w) => {
    const P = [[0.5, w.enter], [1, w.place], [S.enter.d, w.door]];
    for (const r of S.rooms) {
      if (r.o) P.push([r.o.o0, w.near], [r.o.o1, w.open], [r.o.c0, w.photo], [r.e, 1]);
      else P.push([r.a, r.n % 5 === 1 ? w.first : w.go], [r.a + w.land, w.go], [r.e, w.rest / (r.e - r.a - w.land)]);
      if (r.n === 5 || r.n === 10) { const c = S.stairs[r.n / 5 - 1]; P.push([c.s + CLIMB.full, w.climb], [c.s + CLIMB.shrink, w.card], [c.s + c.d, w.climb]); }
    }
    return { one: wayOf([[A.s0, 1], [A.e, w.hands], [A.e + 0.9, w.back], [A.flood, w.end], [A.T, w.flood]]), two: wayOf(P.concat([[S.roof.s + 1, w.roof], [S.street.s, w.sheet], [S.street.s + 0.9, w.street], [S.T, w.last]])) };
  };
  const WAYS = { wide: ways(PACE.wide), phone: ways(PACE.phone) };
  let way = WAYS.wide;
  const setWay = (phone) => {
    way = phone ? WAYS.phone : WAYS.wide;
    [[el.cover, (way.one.Q / A.T) * ACT1_SVH], [el.building, way.two.Q * SVH_PER_UNIT]].forEach(([e, h]) => { h = Math.round(h) + 100 + "svh"; if (e.style.height !== h) e.style.height = h; });
  };
  setWay(window.innerWidth < 900);
  const y1At = (t) => top1 + (way.one.to(t) / way.one.Q) * len1, t1At = (y) => way.one.at(clamp((y - top1) / len1) * way.one.Q);
  const y2At = (t) => top2 + (way.two.to(t) / way.two.Q) * len2, t2At = (y) => way.two.at(clamp((y - top2) / len2) * way.two.Q);
  const toneOf = (f) => INK[FLOORS[f].tone] || INK.ink;
  el.under.textContent = "";
  const underWorld = document.createElement("div"); underWorld.className = "under-world";
  const sunEl = document.createElement("div"); sunEl.className = "sun";
  const posterWord = document.createElement("p"); posterWord.className = "under-poster";
  const ph = $(".poster-h", el.poster || document);
  posterWord.textContent = ph ? ph.textContent.trim() : "";
  el.under.append(sunEl, posterWord, underWorld);
  const inkOver = document.createElement("div"), inkIn = document.createElement("div");
  inkOver.className = "ink-over"; inkOver.setAttribute("aria-hidden", "true"); inkOver.append(inkIn); el.canvas.after(inkOver);
  const masts = ROOMS.map((r) => {
    const m = document.createElement("div");
    m.className = "mast"; m.dataset.n = r.n; m.dataset.floor = r.floor; m.style.color = toneOf(r.floor);
    underWorld.append(m);
    return m;
  });
  function setMastLines(m, r) {
    const linesOf = MASTHEAD[r.id] ? MASTHEAD[r.id] : [r.name], key = linesOf.join("|");
    if (m.dataset.lines === key) return;
    m.dataset.lines = key; m.textContent = "";
    m.classList.toggle("mast-2", linesOf.length > 1);
    linesOf.forEach((txt, i) => {
      const l = document.createElement("span"); l.className = "mast-l";
      const s = document.createElement("span"); s.style.setProperty("--d", i * 0.09 + "s");
      if (r.id === "tectonics") Array.from(txt).forEach((ch, j) => { const b = document.createElement("b"); b.textContent = ch; b.style.setProperty("--i", j); s.append(b); });
      else s.textContent = txt;
      l.append(s); m.append(l);
      if (r.id === "terrain") [1, 2].forEach((k) => { const e = document.createElement("em"); e.className = "strata strata-" + k; e.textContent = txt; l.append(e); });
      if (i === linesOf.length - 1) { const b = document.createElement("i"); b.className = "mast-b"; s.append(b); }
    });
  }
  const figs = rooms.map((r) => $(".room-fig", r));
  const pinBoxes = rooms.map((r) => $(".pins", r));
  const scenes = makeScenes({ plan: S.rooms, stage2: el.stage2, root });
  const roomLinks = rooms.flatMap((r) => $$("a[href],button", r));
  let goHover = 0, goFocus = false, posterLive = false, posterAt = null; const goInk = new Array(15).fill(0);
  const goNav = document.createElement("nav"); goNav.className = "poster-rooms"; goNav.setAttribute("aria-label", "Contents: fifteen sections on three floors");
  el.over.append(goNav);
  goNav.addEventListener("focusin", () => { goFocus = true; }); goNav.addEventListener("focusout", (e) => { if (!goNav.contains(e.relatedTarget)) goFocus = false; });
  const gos = rooms.map((r, i) => {
    const a = document.createElement("a");
    a.className = "room-go"; a.href = "#room-" + pad(i + 1);
    const name = $(".room-name", r);
    const label = name ? name.textContent.trim() : ROOMS[i].name;
    a.setAttribute("aria-label", pad(i + 1) + " " + label);
    const lab = document.createElement("span"); lab.className = "go-label"; lab.setAttribute("aria-hidden", "true"); lab.style.color = toneOf(ROOMS[i].floor);
    const num = document.createElement("b"); num.textContent = pad(i + 1) + " ";
    const nm = document.createElement("i"); nm.textContent = label;
    lab.append(num, nm); a.append(lab);
    goNav.append(a);
    if (!touch) { a.addEventListener("pointerenter", () => { goHover = i + 1; }); a.addEventListener("pointerleave", () => { if (goHover === i + 1) goHover = 0; }); }
    return a;
  });
  const floorEls = [0, 5, 10].map((i) => rooms[i].closest(".floor") || rooms[i].parentNode);
  const datums = [0, 1, 2, 3, 0, 1, 2, 3].map((i, j) => {
    const d = document.createElement("span"); d.className = "datum"; d.setAttribute("aria-hidden", "true");
    d.dataset.side = j < 4 ? "left" : "right"; d.dataset.level = i;
    const v = document.createElement("i"); v.textContent = "▽ "; d.append(v, i < 3 ? FLOORS[i].datum : data.ROOF.datum);
    el.over.append(d); return d;
  });
  const cardRows = [0, 1, 2].map((f) => {
    const c = $(`#dot .card[data-card="f${f}"]`); if (!c) return null;
    const row = document.createElement("div"); row.className = "card-rooms"; row.setAttribute("aria-hidden", "true");
    ROOMS.filter((r) => r.floor === f).sort((a, b) => a.col - b.col).forEach((r) => { const i = document.createElement("i"); const mr = manifest.rooms[r.n - 1]; i.dataset.src = (mr.sil && mr.sil[160]) || mr.src[320]; row.append(i); });
    const d = document.createElement("span"); d.textContent = "▽ " + FLOORS[f].datum; row.append(d);
    c.append(row); return row;
  });
  const cards = $$("#dot .card"), cardF0 = $('#dot .card[data-card="f0"]');
  let cardsInked = false;
  const inkCards = () => { if (cardsInked) return; cardsInked = true; cardRows.forEach((row) => row && $$("i", row).forEach((i) => { try { i.style.setProperty("--m", `url("${new URL(i.dataset.src, document.baseURI).href}")`); } catch (e) {   } })); };
  function makeBirds(parent, cls, flock) {
    if (!parent) return null;
    const box = document.createElement("div"); box.className = "birds " + cls; box.setAttribute("aria-hidden", "true");
    flock.forEach((b) => {
      const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "bird"); svg.setAttribute("viewBox", "0 0 24 12");
      const g = document.createElementNS(NS, "g"), pa = document.createElementNS(NS, "path");
      pa.setAttribute("d", "M0 2C4.2 .8 8.6 2.6 12 7C15.4 2.6 19.8 .8 24 2C20.4 3.4 16.6 6 13.8 9.2L12 12L10.2 9.2C7.4 6 3.6 3.4 0 2Z"); g.append(pa); svg.append(g);
      svg.style.cssText = `--y:${b[0]}%;--z:${b[1]};--t:${b[2]}s;--dl:${b[3]}s;--f:${b[4]}s`;
      box.append(svg);
    });
    parent.append(box); return box;
  }
  const FLOCK = [[17, 1, 36, -4, 0.46], [20, 0.86, 36, -2.6, 0.4], [15, 0.78, 36, -1.5, 0.43], [23.5, 0.92, 47, -27, 0.5], [21.5, 0.8, 47, -25.6, 0.41]];
  const birdBoxes = [null, makeBirds(el.stage2, "birds-roof", FLOCK), makeBirds(el.street, "birds-street", FLOCK)];
  const trail = [0, 1, 2].map(() => { const t = document.createElement("i"); t.className = "dot-trail"; t.setAttribute("aria-hidden", "true"); el.stage2.append(t); return { el: t, key: "", on: false }; });
  const evBoxes = rooms.map((r, i) => {
    const id = ROOMS[i].id, m = manifest.rooms[i], bb = m.bbox || [0.1, 0.14, 0.9, 0.88];
    if (!["portrait", "keystone", "almanac", "horizon"].includes(id)) return null;
    const b = document.createElement("div"); b.className = "ev ev-" + id; b.setAttribute("aria-hidden", "true");
    const pc = (v) => (v * 100).toFixed(2) + "%";
    b.style.setProperty("--x0", pc(bb[0])); b.style.setProperty("--y0", pc(bb[1])); b.style.setProperty("--x1", pc(1 - bb[2])); b.style.setProperty("--y1", pc(1 - bb[3]));
    b.style.setProperty("--ox", pc(m.origin[0])); b.style.setProperty("--oy", pc(m.origin[1])); b.style.setProperty("--or", pc(m.sunR));
    if (id === "portrait") { const fr = document.createElement("b"); for (let k = 0; k < 4; k++) fr.append(document.createElement("i")); b.append(fr); }
    if (id === "keystone") {
      for (let k = 0; k < 3; k++) { const ring = document.createElement("i"); ring.style.setProperty("--i", k); b.append(ring); }
      const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "threads"); svg.setAttribute("viewBox", "0 0 400 300"); svg.setAttribute("preserveAspectRatio", "none");
      for (let k = 0; k < 7; k++) { const ln = document.createElementNS(NS, "path"); ln.setAttribute("pathLength", "1"); if (!k) ln.setAttribute("class", "live"); svg.append(ln); }
      b.append(svg);
    }
    if (id === "horizon") { b.append(document.createElement("i"), document.createElement("i")); b.style.setProperty("--or-w", pc(m.sunR * 0.75)); }
    if (id === "almanac") {
      const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "-100 -100 200 200");
      const arc = document.createElementNS(NS, "path"); arc.setAttribute("class", "dial"); arc.setAttribute("d", "M-93.97 -34.2A100 100 0 0 1 93.97 -34.2"); arc.setAttribute("pathLength", "100");
      const hand = document.createElementNS(NS, "g"); hand.setAttribute("class", "dial-hand");
      const mk = document.createElementNS(NS, "circle"); mk.setAttribute("cx", "0"); mk.setAttribute("cy", "-100"); mk.setAttribute("r", "5.5"); hand.append(mk);
      svg.append(arc, hand); b.append(svg);
    }
    r.append(b); return b;
  });
  const grab = document.createElement("button"); grab.type = "button"; grab.className = "sun-grab"; grab.tabIndex = -1; grab.setAttribute("aria-hidden", "true");
  const heldDot = document.createElement("i"); heldDot.className = "dot-held"; heldDot.setAttribute("aria-hidden", "true");
  el.stage2.append(heldDot, grab);
  const picked = { sun: false, keystone: false };
  const hold = { on: false, n: 0, x: 0, y: 0, tx: 0, ty: 0, hx: 0, hy: 0, r: 0, k: 0, x0: 0, rest: null, back: false, key: "", gkey: "" };
  const actPad = document.createElement("div"); actPad.className = "act-pad"; actPad.setAttribute("aria-hidden", "true");
  const cue = document.createElement("span"); cue.className = "act-cue"; cue.setAttribute("aria-hidden", "true");
  cue.append(document.createElement("i"), document.createElement("b"));
  el.stage2.append(actPad, cue);
  const ASP = W.CW / W.CH;
  const ACT = ROOMS.map(() => ({ in: false, down: false, k: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, at: -9, used: false, v: 0, w: 0, lx: 0, ly: 0, lvx: 0, lvy: 0, px: 0, pv: 0, sx: 0, set: false, far: 0, key: "", n0: 0 }));
  const CUE = {
    portrait: ["Frame the studio", "Drag to frame the studio"], atmosphere: ["Move the daylight", "Drag the daylight"],
    terrain: ["Raise the contours", "Tap to raise the contours"], "common-ground": ["Lead the umbrella", "Drag the umbrella"],
    patina: ["Compare old and restored", "Drag to compare old and restored"], atelier: ["Paint the blue", "Drag to paint the blue"],
    matter: ["Cut a section", "Drag to cut a section"], verdant: ["Move the leaves", "Brush the leaves aside"], palette: ["", ""],
    interface: ["See as the machine sees", "Drag to see as the machine sees"], school: ["Draw with chalk", "Draw with chalk"],
    almanac: ["Turn the day", "Drag to turn the day"],
  };
  const CUE_SUN = ["Pick up the sun", "Pick up the sun"], CUE_KEY = ["Pick up the keystone", "Pick up the keystone"], CUE_HINT = "Rooms answer your hand";
  const ACT_OFF = { tectonics: 1, keystone: 1, horizon: 1 };
  Object.keys(ACT_OFF).forEach((k) => { CUE[k] = k === "keystone" ? CUE_KEY : CUE_SUN; });
  const ghost = document.createElement("i"); ghost.className = "act-ghost"; ghost.setAttribute("aria-hidden", "true"); el.stage2.append(ghost);
  const HINT_KEY = "dot-hand", HINT = 3.4, hint = { t: -1, seen: false, on: false };
  try { hint.seen = !!sessionStorage.getItem(HINT_KEY); } catch (e) {   }
  const hintDone = () => { if (hint.t < 0 && hint.seen) return; hint.t = -1; hint.seen = true; try { sessionStorage.setItem(HINT_KEY, "1"); } catch (e) {   } };
  const PRESS = { atelier: 1, school: 1 };
  const actP = { n: 0, key: "", cue: "", cueOn: false, own: false, rest: false, id: -1, x0: 0, y0: 0, t0: 0, timer: 0, moved: false, mx: -1, my: -1, cueAt: 0, cueW: 0 };
  const STAND = 2, LEAVE = 0.75, beside = { met: {}, n: 0, t: -1, away: [], go: -1 };
  function byMouse(w) {
    const h = 34, r = clamp(vw * 0.05, 20, 84); let x = ptr.x + 15, y = ptr.y + 18;
    const fit = () => { x = clamp(x, L.rail + 16, vw - r - w); y = clamp(y, L.bar + 14, vh - 104 - h); };
    fit();
    for (let i = 0; i < 2; i++) beside.away.forEach((b, j) => {
      if (x > b.right + 10 || x + w < b.left - 10 || y > b.bottom + 8 || y + h < b.top - 8) return;
      if (j) y = (b.top + b.bottom) / 2 < vh / 2 ? b.bottom + 12 : b.top - h - 12; else x = b.right + 16;
      fit();
    });
    return Math.round(x) + "|" + Math.round(y) + "|";
  }
  const rcT = { x: 0, y: 0, w: 1, h: 1 };
  const pinEls = $$("#room-08 .pin"); let pinHot = -1;
  let inkC = null, inkX = null, inkBox = null, inkLast = null, inkAny = false, inkGone = 0;
  const streetLight = document.createElement("div"); streetLight.className = "street-light"; streetLight.setAttribute("aria-hidden", "true");
  if (el.street) { const copy = $(".street-copy", el.street); el.street.insertBefore(streetLight, copy || null); }
  const sprites = ROOMS.map((r) => {
    const m = manifest.rooms[r.n - 1];
    const s = stage.addSprite({ id: r.id, x: 0, y: 0, w: W.CW, h: W.CH, tone: toneOf(r.floor), origin: m.origin, sunR: m.sunR, alpha: m.alpha !== false, built: 0, ink: 0, fade: 1 });
    s.lit = 0; s.away = 1;
    if (m.bbox) { s.foot[0] = (m.bbox[0] + m.bbox[2]) / 2; s.foot[1] = m.bbox[3]; }
    s.fx.kind = { terrain: 1, palette: 2, tectonics: 3, interface: 4 }[r.id] || 0; s.fx.k = 1;
    return s;
  });
  const tex = ROOMS.map(() => ({ lo: 0, hi: 0, fails: 0, wait: {} }));
  let failedRooms = 0, dead = false, wantNow = 0;
  const loadImg = (src) => new Promise((res) => { const img = new Image(); img.decoding = "async"; img.onload = () => { const go = () => res(img); img.decode ? img.decode().then(go, go) : go(); }; img.onerror = () => res(null); img.src = src; });
  const canBitmap = typeof window.createImageBitmap === "function" && typeof window.fetch === "function";
  const loadPic = (src) => (canBitmap
    ? fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error("picture " + r.status)))).then((b) => createImageBitmap(b, { premultiplyAlpha: "premultiply" })).catch(() => loadImg(src))
    : loadImg(src));
  const done = (pic) => { try { if (pic && pic.close) pic.close(); } catch (e) {   } };
  const upQ = []; let upBusy = false;
  const upNext = () => {
    const job = upQ.shift(); if (!job) { upBusy = false; return; }
    let r = false; try { r = job.fn(); } catch (e) { r = false; }
    job.res(r);
    if (upQ.length) (window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 500 }) : (f) => setTimeout(f, 90))(upNext); else upBusy = false;
  };
  const putSoon = (fn, urgent) => new Promise((res) => {
    if (urgent) { let r = false; try { r = fn(); } catch (e) { r = false; } res(r); return; }
    upQ.push({ fn, res });
    if (!upBusy) { upBusy = true; (window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 500 }) : (f) => setTimeout(f, 90))(upNext); }
  });
  const srcOf = (n, level) => { const src = manifest.rooms[n - 1].src, phone = L.phone; return level === "lo" ? (phone ? src[320] : src[800]) : (phone ? src[800] : src[1600]); };
  function loadTex(n, level) {
    const tx = tex[n - 1];
    if (tx[level] === 2) return Promise.resolve(true);
    if (tx[level] === -1) return Promise.resolve(false);
    if (tx.wait[level]) return tx.wait[level];
    tx[level] = 1;
    const attempt = () => loadPic(srcOf(n, level));
    tx.wait[level] = attempt().then((img) => img || attempt()).then((img) => {
      if (dead) { tx.wait[level] = null; return false; }
      if (!img) {
        tx.wait[level] = null; tx[level] = -1;
        if (level === "lo" && ++failedRooms >= 3 && onFatal) onFatal(current2Room());
        return false;
      }
      const need = level === "lo" && ((n === 15 && p2 * S.T > S.roof.s && p2 * S.T < S.roof.s + 0.8) || n === last.here || n === wantNow || Math.abs(p2 * S.T - S.rooms[n - 1].a) < 0.3);
      return putSoon(() => { tx.wait[level] = null; if (dead) return false; stage.setTexture(ROOMS[n - 1].id, img, level); tx[level] = 2; done(img); return true; }, need);
    });
    return tx.wait[level];
  }
  const depthList = manifest.depth && Array.isArray(manifest.depth.rooms) && typeof stage.setDepth === "function" ? manifest.depth.rooms : null;
  const depthSt = ROOMS.map(() => 0);
  const whenIdle = (fn) => { putSoon(() => { fn(); return true; }, false); };
  function loadDepth(n) {
    const d = depthList && depthList[n - 1];
    if (!d || !d.src || depthSt[n - 1] !== 0 || dead) return;
    depthSt[n - 1] = 1;
    loadPic(d.src).then((img) => { if (dead) return; if (!img) { depthSt[n - 1] = -1; return; } whenIdle(() => { if (!dead) depthSt[n - 1] = stage.setDepth(ROOMS[n - 1].id, img) ? 2 : -1; done(img); }); });
  }
  let towerDepth = 0;
  function loadTowerDepth() {
    const d = manifest.depth && manifest.depth.tower;
    if (!d || !d.src || towerDepth || dead || typeof stage.setCoverDepth !== "function") return;
    towerDepth = 1;
    loadPic(d.src).then((img) => { if (img && !dead) whenIdle(() => { if (!dead) stage.setCoverDepth(img); done(img); }); });
  }
  const figList = manifest.figures && Array.isArray(manifest.figures.list) && typeof stage.setFigure === "function" ? manifest.figures.list : null;
  let figsAsked = false;
  function loadFigures() {
    if (!figList || figsAsked || dead) return;
    figsAsked = true;
    figList.slice(0, 5).forEach((f, i) => { if (f && f.src && f.box && f.part && f.part.pivot) loadPic(f.src).then((img) => { if (img && !dead) whenIdle(() => { if (!dead) stage.setFigure(i, img, { box: f.box, pivot: f.part.pivot }); done(img); }); }); });
  }
  const wave = (x) => Math.sin(x * 6.2832);
  const FIG_ACT = [
    (s) => wave(s * 1.7) * 0.55 * (0.45 + 0.55 * Math.max(0, wave(s * 0.31))) + 0.3 * wave(s * 0.155),
    (s) => { const k = (s * 0.42) % 1; return (k < 0.62 ? io2(k / 0.62) : 1 - io2((k - 0.62) / 0.38)) * 1.7 - 0.85; },
    (s) => { const k = (s * 0.3) % 1; return k < 0.5 ? -io2(k / 0.5) : k < 0.66 ? -1 + out3((k - 0.5) / 0.16) : 0; },
    (s) => { const k = (s * 0.36) % 1; return (k < 0.55 ? io2(k / 0.55) : 1 - io2((k - 0.55) / 0.45)) * 1.8 - 0.9; },
    (s) => { const k = (s * 0.26) % 1; return k < 0.6 ? Math.sin(Math.PI * io2(k / 0.6)) * (0.8 + 0.2 * wave(k * 5)) : 0; },
  ];
  let figAt = -1, figT0 = 0;
  let streamI = 0, streamEnd = 0, pumps = 0;
  function streamTo(last) {
    if (dead) return;
    streamEnd = Math.max(streamEnd, Math.min(15, last));
    const next = () => { if (dead || streamI >= streamEnd) { pumps--; return; } const n = ++streamI; loadTex(n, "lo").then(next); };
    while (pumps < 2 && streamI < streamEnd) { pumps++; next(); }
  }
  const streamAll = () => {
    if (window.scrollY > 4) return streamTo(5);
    const go = () => { window.removeEventListener("scroll", go); streamTo(5); };
    window.addEventListener("scroll", go, { passive: true });
  };
  const streamFor = (n) => streamTo((ROOMS[n - 1].floor + 2) * 5);
  const needHi = () => U * Math.min(3, window.devicePixelRatio || 1) > (L.phone ? 320 : 800) * 1.12;
  function streamHi(n, all) {
    streamFor(n);
    const hi = needHi();
    for (let k = 1; k <= 15; k++) {
      const d = Math.abs(k - n);
      if (d <= 1) loadTex(k, "lo").then((ok) => { if (ok && !dead) { loadDepth(k); if (hi) loadTex(k, "hi"); } });
      else if (d > 2 && !all && tex[k - 1].hi === 2) { stage.dropTexture(ROOMS[k - 1].id, "hi"); tex[k - 1].hi = 0; }
    }
  }
  const handList = manifest.hands && Array.isArray(manifest.hands.list) && typeof stage.setDetail === "function" ? manifest.hands.list : null;
  const handSt = [0, 0, 0, 0, 0].map(() => ({ s: 0, img: null }));
  const slotHas = [-1, -1];
  let handBusy = false;
  function handFile(i) {
    try {
      const wide = vw >= 900, hl = handList[i], h = hl && (wide ? hl.wide : (vw <= 0.6 * vh && hl.phone) || hl.tall); if (!h || !h.rect || !h.src) return null;
      const need = ((wide ? 2.25 : 1.9) * vh * stage.dpr) / ((manifest.hands.masterPx && manifest.hands.masterPx[1]) || 3600);
      const keys = Object.keys(h.src).map(Number).sort((a, b) => a - b); if (!keys.length) return null;
      const key = need > (wide ? 0.6 : 0.75) ? keys[keys.length - 1] : keys[0];
      return { src: h.src[key], rect: h.rect };
    } catch (e) { return null; }
  }
  function wantHands(i) {
    if (!handList || dead || handBusy) return;
    for (const k of [i, i + 1]) {
      if (k < 0 || k > 4 || slotHas[k % 2] === k) continue;
      const st = handSt[k], f = handFile(k); if (!f || st.s === -1) continue;
      if (st.s === 0) {
        st.s = 1; const img = new Image(); img.decoding = "async";
        img.onload = () => { const ok = () => { st.s = 2; st.img = img; }; img.decode ? img.decode().then(ok, ok) : ok(); };
        img.onerror = () => { st.s = -1; };
        img.src = f.src;
      } else if (st.s === 2) {
        handBusy = true;
        const put = () => { handBusy = false; if (dead) return; if (stage.setDetail(k % 2, st.img, f.rect)) { slotHas[k % 2] = k; if (L && L.phone) { st.img = null; st.s = 0; } } else st.s = -1; };
        if (window.requestIdleCallback) requestIdleCallback(put, { timeout: 300 }); else setTimeout(put, 60);
      }
      return;
    }
  }
  const STILL_AT = [[0, 0.68, 0.4099, 1], [0, 0.37, 0.3852, 0.74], [0.1799, 0.27, 0.6201, 0.64], [0, 0.485, 0.4401, 0.855], [0.15, 0.045, 0.5902, 0.415]];
  const crisp = { on: false, off: (navigator.deviceMemory || 8) < 3, since: 0, x: 0, y: 0, z: 0, sy: -1, k: -1, has: -1, n: 0, sum: 0, t: 0 };
  function crispOff() {
    crisp.k = -1; if (crisp.has >= 0) { crisp.has = -1; stage.setStill(null); }
    stage.still.mix = 0; if (crisp.on) { crisp.on = false; stage.setDprCap(0); }
  }
  function crispDraw(time, on, k) {
    if (crisp.off) return;
    const c = stage.cover, moved = c.cx !== crisp.x || c.cy !== crisp.y || c.zoom !== crisp.z, real = time - crisp.t; crisp.t = time;
    if (!on || moved) { crisp.x = c.cx; crisp.y = c.cy; crisp.z = c.zoom; crisp.since = time; if (crisp.on || crisp.has >= 0) crispOff(); return; }
    if (scrollY !== crisp.sy) { crisp.sy = scrollY; if (!crisp.on) crisp.since = time; }
    if (!crisp.on) { if (time - crisp.since > 0.3) { crisp.on = true; crisp.n = crisp.sum = 0; stage.setDprCap(2); } return; }
    if (++crisp.n > 6 && real < 1) { crisp.sum += real; if (crisp.n === 36 && crisp.sum / 30 > 0.05) { crisp.off = true; crispOff(); return; } }
    if (k >= 0 && crisp.k !== k) {
      crisp.k = k; const img = new Image(); img.decoding = "async";
      const put = () => { if (dead || crisp.k !== k || !crisp.on) return; if (stage.setStill(img, STILL_AT[k])) { crisp.has = k; stage.still.mix = 0; } };
      img.onload = () => { (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => { if (window.requestIdleCallback) requestIdleCallback(put, { timeout: 300 }); else setTimeout(put, 60); }); };
      img.src = `assets/img/hands/hand-${k + 1}-still.webp`;
    }
    if (crisp.has >= 0 && stage.still.mix < 1) stage.still.mix = Math.min(1, stage.still.mix + clamp(real, 0, 0.05) * 5);
  }
  const awaitLo = (n, ms = 1200) => { wantNow = n; return Promise.race([loadTex(n, "lo"), new Promise((r) => setTimeout(r, ms))]); };
  let vw = 0, vh = 0, L = null, U = 1, R0 = 5.5, capR = 0.7, cardPad = 36;
  let cam2 = [], cam1 = [], pieces = [], streetCircle = { x: 0, y: 0, r: 100 }, posterView = null;
  let top1 = 0, len1 = 1, top2 = 0, len2 = 1, sampleY = 0, sampleLen = 1, joinY = 0, stops = [], pendingY = -1, heldY = -1;
  const view = stage.view;
  const mk = (wx, wy, sx, sy, unit) => ({ x: wx - (sx - vw / 2) / unit, y: wy + (vh / 2 - sy) / unit, unit });
  const sunW = (n) => { const c = L.cells[n - 1], m = manifest.rooms[n - 1]; return [c.x + m.origin[0] * c.w, c.y + m.origin[1] * c.h, m.sunR * c.h]; };
  const mastBase = new Array(15).fill(-0.6);
  const above = new Array(15).fill(0.62), capPx = new Array(15).fill(170), floorSy = [0, 0, 0], roomSy = new Array(15).fill(0);
  const floorDx = (f) => (L.phone ? 0 : f === 1 ? -0.07 : f === 2 ? 0.07 : 0);
  const restDx = (f, n) => floorDx(f) + (n ? L.variantDx(n) : 0);
  function restN(n) {
    const c = L.cells[n - 1], f = c.floor;
    return mk(c.cx + restDx(f, n), L.floorY(f), L.screenCx, roomSy[n - 1] || floorSy[f] || vh * 0.62, U);
  }
  const shiftX = (v, dx) => ({ x: v.x + dx, y: v.y, unit: v.unit });
  function stairView(i, high) {
    const st = L.stairs[i], right = st.side === "right", n = i * 5 + 5;
    if (L.phone) {
      const z = (vw - 28) / (1.8 * U), unit = U * z, fl = high && i < 2 ? i + 1 : i;
      const sy = Math.round(vh * (high ? 0.5 : 0.66));
      return right ? mk(W.XR + W.SW, L.floorY(fl), vw - 14, sy, unit) : mk(-W.SW, L.floorY(fl), 14, sy, unit);
    }
    const edge = L.phone ? 12 : 40, tc = right ? W.XR + W.SW / 2 : -W.SW / 2;
    const half = (L.phone ? W.SW / 2 - 0.1 : W.SW / 2) * U;
    const tsx = right ? vw - edge - half : L.rail + edge + half;
    const base = restN(high ? n + 1 : n);
    const sx = (tc - base.x) * U + vw / 2;
    const dx = right ? Math.max(0, sx - tsx) : Math.min(0, sx - tsx);
    const v = shiftX(base, dx / U);
    const turnSy = (st.turn[1] - v.y) * U + vh / 2;
    if (!high) { const need = L.bar + 34 - turnSy; if (need > 0) v.y -= need / U; }
    else v.y += (turnSy - vh * 0.93) / U;
    return v;
  }
  function climbView(i, high) {
    if (L.phone && i >= 0) return stairView(i, high);
    const right = i === 0 || i === 2, fl = i < 0 ? 0 : high ? i + 1 : i;
    if (L.phone) { const unit = (vw - 24) / 1.52; return mk(0.16 - W.SW, L.floorY(0), 12, Math.round(vh * 0.61), unit); }
    const z = clamp((vh - L.bar - L.foot) / (1.62 * L.FP * U), 0.5, 0.78), unit = U * z;
    const sy = Math.round(vh * (i < 0 ? 0.74 : high ? 0.66 : 0.72)), edge = Math.max(72, 0.06 * vw);
    return right ? mk(W.XR + W.SW, L.floorY(fl), vw - edge, sy, unit) : mk(-W.SW, L.floorY(fl), L.rail + edge, sy, unit);
  }
  function floorView(f) {
    const x0 = L.rail + cardPad, x1 = vw - cardPad, full = (x1 - x0) / W.XR, unit = !L.phone && vh < 700 ? Math.min(full, 0.25 * vh) : full, sy = vh - (L.phone ? 62 : 66);
    return f === 1 ? mk(W.XR, L.floorY(f), x1, sy, unit) : mk(0, L.floorY(f), x0, sy, unit);
  }
  function landView(f) {
    const unit = 0.74 * U, sy = Math.round(vh * 0.585);
    return f === 1 ? mk(W.XR, L.floorY(f), vw - 26, sy, unit) : mk(0, L.floorY(f), 26, sy, unit);
  }
  function layoutCards() {
    cardRows.forEach((row, f) => {
      if (!row || !f) return;
      const v = floorView(f), line = (L.floorY(f) - v.y) * v.unit + vh / 2, x0 = vw / 2 - v.x * v.unit;
      row.style.left = x0.toFixed(1) + "px"; row.style.right = "auto"; row.style.width = (W.XR * v.unit).toFixed(1) + "px"; row.style.bottom = (vh - line - 3).toFixed(1) + "px";
      const own = ROOMS.filter((r) => r.floor === f).sort((a, b) => a.col - b.col);
      $$("i", row).forEach((e, j) => {
        const c = L.cells[own[j].n - 1], z = (1 - 0.055) * v.unit, bb3 = (manifest.rooms[own[j].n - 1].bbox || [0, 0, 1, 0.88])[3];
        e.style.width = (c.w * z).toFixed(1) + "px"; e.style.height = (c.h * z).toFixed(1) + "px"; e.style.left = (c.cx * v.unit - (c.w * z) / 2).toFixed(1) + "px"; e.style.bottom = (-(1 - bb3) * c.h * z).toFixed(1) + "px";
      });
    });
  }
  function roofView() {
    const v = stairView(2, false);
    if (L.phone) return v;
    const roofSy = (L.roofY - v.y) * U + vh / 2, need = L.bar + 46 - roofSy;
    if (need > 0) v.y -= need / U;
    return v;
  }
  function buildCameras() {
    const K = [];
    const key = (t, v, e, at) => K.push({ t, v, e: e || null, at: at || null });
    const enterView = climbView(-1, false);
    key(0, enterView);
    key(S.rooms[0].s - 0.22, enterView);
    for (const r of S.rooms) {
      const v = restN(r.n), dir = r.floor === 1 ? -1 : 1;
      if (r.o) {
        const c = L.cells[r.n - 1], p = scenes.mouth(r.n), fx = c.x + p[0] * c.w, fy = c.y + p[1] * c.h, sx = (fx - v.x) * U + vw / 2, sy = (fy - v.y) * U + vh / 2;
        key(r.a, v, io2);
        key(r.o.o1, mk(fx, fy, lerp(sx, vw / 2, 0.6), lerp(sy, vh / 2, 0.6), U * 1.9), in2, [fx, fy]);
        key(r.o.o1 + 0.01, v, "cut");
        key(r.o.c0 + 0.02, v);
        if (r.o.c0 + 0.02 < r.e) key(r.e, v);
        continue;
      }
      key(r.a, shiftX(v, -L.track * dir), io2, r.n === 6 || r.n === 11 ? [L.cells[r.n - 1].cx, L.floorY(r.floor)] : null);
      key(r.e, shiftX(v, L.track * dir));
      if (r.n === 5 || r.n === 10) {
        const st = S.stairs[r.n / 5 - 1];
        key(st.s + CLIMB.hop, climbView(st.f, false), io2);
        key(st.s + CLIMB.top, climbView(st.f, true), io2s);
        const land = L.phone ? landView(st.f + 1) : floorView(st.f + 1);
        key(st.s + CLIMB.full + 0.02, land, "cut");
        key(st.s + CLIMB.shrink + 0.05, land);
      }
    }
    const rf = S.roof;
    posterView = L.poster();
    key(rf.s + 0.36, roofView(), io2);
    key(rf.s + 0.46, roofView());
    key(rf.s + (L.grid ? 0.78 : 1.0), posterView, io2);
    key(S.T, posterView);
    cam2 = K;
    const coverShot = (P) => { const o = window.__dotCover(vw, vh); return P(0.35, 0.5, o.x / vw - 0.5, o.y / vh - 0.5, o.z); };
    const wide = vw >= 900, P = (u, v, sx, sy, z) => stage.place(u, v, sx, sy, z);
    const shot = {
      cover: coverShot(P),
      hand: (u, v) => (wide ? P(u, v, -0.21, 0.02, 2.25) : P(u, v, 0, -0.17, 1.9)),
      end: wide ? P(0.35, 0.5, -0.2, 0, 0.96) : P(0.35, 0.5, 0, -0.14, 0.6),
    };
    const face = (v) => {
      const px = v.zoom * stage.coverAspect * vh, hand = 0.29 * vw, over = hand + (0.592 - HANDS[4].at[0]) * px - (vw - Math.min(0.4 * vw, 520) - clamp(0.05 * vw, 20, 84) - 92);
      return over > 0 ? P(HANDS[4].at[0], HANDS[4].at[1], Math.max(hand - over, Math.min(hand, 172)) / vw - 0.5, 0.02, 2.25) : v;
    };
    const C = [{ t: 0, v: shot.cover }, { t: 0.15, v: shot.cover }];
    HANDS.forEach((h, i) => {
      let v = shot.hand(h.at[0], h.at[1]);
      if (wide && i === 4) v = face(v);
      C.push({ t: i === 0 ? 1.15 : A.hand(i) + 0.2, v, e: io2 });
      C.push({ t: i < 4 ? A.hand(i) + 0.8 : A.e, v });
    });
    C.push({ t: A.e + 1.2, v: shot.end, e: io2 }, { t: A.T, v: shot.end });
    cam1 = C;
  }
  let ci2 = 0, ci1 = 0;
  function camAt(K, t, idx, out, coverCam) {
    let i = clamp(idx, 0, K.length - 2);
    while (i > 0 && t < K[i].t) i--;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = K[i], b = K[i + 1];
    let k = prog(t, a.t, b.t);
    if (b.e === "cut") k = k < 1 ? 0 : 1; else if (b.e) k = b.e(k);
    if (coverCam) { out.cx = lerp(a.v.cx, b.v.cx, k); out.cy = lerp(a.v.cy, b.v.cy, k); out.zoom = lerp(a.v.zoom, b.v.zoom, k); }
    else if (b.at) {
      const u = geo(a.v.unit, b.v.unit, k), q = b.at, on = (v, j, c) => (q[j] - c) * v.unit;
      out.unit = u; out.x = q[0] - lerp(on(a.v, 0, a.v.x), on(b.v, 0, b.v.x), k) / u; out.y = q[1] - lerp(on(a.v, 1, a.v.y), on(b.v, 1, b.v.y), k) / u;
    }
    else { out.x = lerp(a.v.x, b.v.x, k); out.y = lerp(a.v.y, b.v.y, k); out.unit = lerp(a.v.unit, b.v.unit, k); }
    return i;
  }
  const D = { on: false, wx: 0, wy: 0, sx: 0, sy: 0, r: 0, a: 1, flood: -1, screen: false, c: [232, 73, 15], rTo: 0, w: 0, c2: null, core: 0, wipe: 0 };
  function buildPieces() {
    const P = [], B = L.bubbles.map((b) => [b.x, b.y]);
    const add = (t0, t1, f) => P.push({ t0, t1, f });
    const at = (p, r = R0, a = 1, sit = 1) => { D.wx = p[0]; D.wy = p[1]; D.r = r; D.a = a; D.sit = sit; };
    const roll = (pts) => (k) => { at(W.along(pts, io2(k))); D.sq = -0.16 * Math.sin(Math.PI * k); D.walk = true; };
    const hops = (from, treads, lift) => (k) => {
      at(W.hop(from, treads, k, lift));
      const f = clamp(k) * treads.length, kk = f - Math.floor(f);
      D.sq = 0.3 * Math.sin(Math.PI * kk) - 0.34 * Math.exp(-kk * 7) - 0.34 * Math.exp(-(1 - kk) * 7); D.walk = k <= 0 || k >= 1;
    };
    const arc = (a, b, lift, s0, s1, g0 = 1, g1 = 1) => (k) => { const e = io2(k); at([lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(Math.PI * e) * lift], R0 * lerp(g0, g1, e), 1, lerp(s0, s1, e)); D.sq = 0.26 * Math.sin(Math.PI * k) - 0.3 * Math.exp(-k * 9) * s0 - 0.3 * Math.exp(-(1 - k) * 9) * s1; };
    const drop = (n) => { const s = sunW(n), b = B[n - 1]; return (k) => { arc(s, b, 0.05, 0, 1)(k); D.a = prog(k, 0, 0.3); }; };
    const land = (n) => { const s = sunW(n); return (k) => { at(s, R0 * lerp(1.5, 2.4, out3(k)), 1 - prog(k, 0.35, 0.95), 0); }; };
    const hide = () => { D.a = 0; };
    const ink = (c) => { D.c[0] = c[0]; D.c[1] = c[1]; D.c[2] = c[2]; };
    const grow = (p, tone) => (k) => { at(p); D.flood = in2(k); ink(tone); D.core = 1 - smooth(k, 0.5, 0.95); D.grow = true; };
    const shrink = (p, tone) => (k) => { at(p); D.flood = 1 - io2(k); ink(tone); D.core = smooth(k, 0.26, 0.55); };
    const door = L.route.door[1];
    add(0, 1.0, (k) => { at(door); D.flood = 1; const w = prog(k, 0.46, 0.58); if (w >= 1) ink(RGB.indigo); else if (w > 0) D.wipe = io2(w); });
    add(1.0, 1.3, shrink(door, RGB.indigo));
    for (const r of S.rooms) {
      const n = r.n, sun = sunW(n), first = n === 1 || n === 6 || n === 11;
      const t = r.s;
      if (n === 1) add(t, r.a - 0.25, roll([door, B[0]]));
      else if (first) add(t, r.a - 0.25, roll(L.route.climb(r.floor - 1).post));
      else { add(t - 0.1, t - 0.03, drop(n - 1)); add(t - 0.03, r.a - 0.25, roll(L.route.walk(n))); }
      add(r.a - 0.25, r.a - 0.15, arc(B[n - 1], sun, 0.1, 1, 0, 1, 1.5));
      add(r.a - 0.15, r.a - 0.09, land(n));
      add(r.a - 0.09, n % 5 === 0 ? r.e : r.e - 0.1, hide);
      if (n === 5 || n === 10) {
        const st = S.stairs[n / 5 - 1], c = L.route.climb(st.f), s = st.s, tone = RGB[FLOORS[st.f + 1].tone];
        const mid = c.treads[W.STEPS - 1], flight1 = c.treads.slice(0, W.STEPS), flight2 = c.treads.slice(W.STEPS).concat([c.post[0]]);
        const topP = c.post[0];
        add(s, s + CLIMB.roll, drop(n));
        add(s + CLIMB.roll, s + CLIMB.hop, roll(c.pre));
        add(s + CLIMB.hop, s + CLIMB.turn, hops(c.pre[1], flight1, 0.045));
        add(s + CLIMB.turn, s + CLIMB.top, hops(mid, flight2, 0.045));
        add(s + CLIMB.top, s + CLIMB.full, grow(topP, tone));
        add(s + CLIMB.full, s + CLIMB.shrink, () => { at(topP); D.flood = 1; ink(tone); });
        add(s + CLIMB.shrink, s + CLIMB.small, shrink(topP, tone));
        add(s + CLIMB.small, s + st.d, (k) => { at(topP); D.walk = true; });
      }
    }
    const rf = S.roof.s, rr = L.route.roof, up = rr.treads.concat([rr.post[0]]);
    add(rf, rf + 0.05, drop(15));
    add(rf + 0.05, rf + 0.12, roll(rr.pre));
    add(rf + 0.12, rf + 0.42, hops(rr.pre[1], up, 0.045));
    add(rf + 0.42, rf + 0.7, roll(rr.post));
    add(rf + 0.7, rf + 0.76, (k) => at([L.sun.x, L.roofY - 0.1 * io2(k)], lerp(R0, R0 * 1.6, k)));
    add(rf + 0.76, S.street.s + 0.02, hide);
    const ss = S.street.s;
    const sunS = () => { D.screen = true; D.sx = (L.sun.x - view.x) * view.unit + vw / 2; D.sy = (L.sun.y - view.y) * view.unit + vh / 2; };
    add(ss + 0.02, ss + SF, (k) => { sunS(); D.flood = in2(k); D.rTo = 3; D.a = 1; });
    add(ss + SF, ss + SF + 0.04, () => { D.screen = true; D.sx = streetCircle.x; D.sy = streetCircle.y; D.flood = 1; D.a = 1; D.rTo = streetCircle.r; D.blend = true; });
    add(ss + SF + 0.04, ss + 0.8, (k) => { D.screen = true; D.sx = streetCircle.x; D.sy = streetCircle.y; D.flood = 1 - io2(prog(k, 0, 0.72)); D.a = 1 - smooth(k, 0.7, 1); D.rTo = streetCircle.r; D.blend = true; });
    add(ss + 0.8, S.T + 1, hide);
    pieces = P;
  }
  const ORANGE = [232, 73, 15];
  let pi = 0, quiet = false, idle = 0, lifeT = 0;
  function dotWas(t, out) {
    const keep = pi; quiet = true; dotAt(t); quiet = false; pi = keep;
    out.on = D.on && D.flood < 0 && !D.screen && D.a > 0.6; out.x = D.sx; out.y = D.sy + (D.sit ? Math.min(D.r, R0 * 2) * D.sit : 0);
    return out;
  }
  const coverR = (x, y) => Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + 2;
  function dotAt(t) {
    let i = clamp(pi, 0, pieces.length - 1);
    while (i > 0 && t < pieces[i].t0) i--;
    while (i < pieces.length - 1 && t >= pieces[i].t1) i++;
    pi = i;
    const p = pieces[i];
    D.blend = false; D.flood = -1; D.screen = false; D.a = 1; D.rTo = R0; D.sit = 0; D.w = 0; D.c2 = null; D.core = 0; D.wipe = 0; D.grow = false; D.c[0] = 232; D.c[1] = 73; D.c[2] = 15;
    D.sq = 0; D.walk = false; D.rx = 0; D.ry = 0; D.lift = 0;
    p.f(prog(t, p.t0, p.t1));
    if (D.flood < 0 && !D.screen && !quiet) {
      let sq = D.sq;
      if (D.walk && idle > 0.4) { const ph = (lifeT % 2.3) / 0.46; if (ph < 1) { D.lift = Math.sin(Math.PI * ph) * R0 * 0.85 * D.sit; sq = 0.24 * Math.sin(Math.PI * ph) - 0.3 * Math.exp(-ph * 8) - 0.3 * Math.exp(-(1 - ph) * 8); } }
      D.rx = D.r * (1 - 0.62 * sq); D.ry = D.r * (1 + sq);
    }
    if (!D.screen) { D.sx = (D.wx - view.x) * view.unit + vw / 2; D.sy = (D.wy - view.y) * view.unit + vh / 2 - D.sit * Math.min(D.ry || D.r, R0 * 2) - D.lift; }
    if (!D.screen && D.flood < 0) for (const b of L.bubbles) {
      const rr = Math.max(b.r * view.unit, 0.36 * L.bubblePx) + (D.ry || D.r) + 1, bx = D.sx - ((b.x - view.x) * view.unit + vw / 2); if (Math.abs(bx) >= rr) continue;
      const by = (b.y - view.y) * view.unit + vh / 2 + 3, top = by - Math.sqrt(rr * rr - bx * bx); if (D.sy > top && D.sy < by) D.sy = top;
    }
    if (D.flood >= 0) D.r = D.flood >= 1 ? 1e5 : geo(D.rTo, coverR(D.sx, D.sy), D.flood);
    if (D.core > 0) {
      const big = Math.min(D.r, coverR(D.sx, D.sy));
      D.w = D.core * Math.max(R0 * 1.9, big * (D.grow ? 0.34 : 0.3)); D.wx2 = D.sx; D.wy2 = D.sy; D.c2 = ORANGE;
    }
    D.on = D.a > 0.002;
  }
  const SUN = { on: false, x: 0, y: 0, r: 0 };
  function sunAt(t) {
    const tr = t - S.roof.s, ts = t - S.street.s;
    SUN.on = tr >= 0.76 && ts < SF;
    if (!SUN.on) return;
    const k = io2(prog(tr, 0.76, 1.12));
    const wy = lerp(L.roofY - 0.1, L.sun.y, k);
    SUN.x = (L.sun.x - view.x) * view.unit + vw / 2; SUN.y = (wy - view.y) * view.unit + vh / 2;
    SUN.r = lerp(R0 * 1.6, L.sun.r * view.unit, k);
    const fy = ((L.grid ? L.sun.y : L.floorY(2)) - view.y) * view.unit + vh / 2;
    SUN.cut = clamp((SUN.y + SUN.r - fy) / (2 * SUN.r), 0, 0.6);
  }
  let lineEls = null;
  const mastShort = new Array(15).fill(0);
  const HIDE = 0.24;
  const HIDE_OF = { school: 0.06, keystone: 0.1, terrain: 0.04, palette: -0.05, "common-ground": 0.0 };
  const hideOf = (i) => { const h = HIDE_OF[ROOMS[i].id] !== undefined ? HIDE_OF[ROOMS[i].id] : HIDE; return L && L.phone && vw < 600 ? Math.min(h, 0.07) : h; };
  const mastM = { fa: 0.95, fd: 0.3 };
  const fontM = { asc: 0.72, fa: 0.95, fd: 0.3, left: 0 };
  function measureCap() {
    try {
      const c = document.createElement("canvas").getContext("2d");
      c.font = '400 200px "Bodoni Moda", Didot, Georgia, serif';
      const m = c.measureText("H");
      if (m.actualBoundingBoxAscent > 40) capR = m.actualBoundingBoxAscent / 200;
      if (m.fontBoundingBoxAscent) { mastM.fa = m.fontBoundingBoxAscent / 200; mastM.fd = m.fontBoundingBoxDescent / 200; }
      c.font = 'italic 400 200px "Bodoni Moda", Didot, Georgia, serif';
      const w = c.measureText(posterWord.textContent || "Contents");
      if (w.actualBoundingBoxAscent > 40) {
        fontM.asc = w.actualBoundingBoxAscent / 200; fontM.left = (w.actualBoundingBoxLeft || 0) / 200;
        if (w.fontBoundingBoxAscent) { fontM.fa = w.fontBoundingBoxAscent / 200; fontM.fd = w.fontBoundingBoxDescent / 200; }
      }
    } catch (e) {   }
  }
  function layoutDOM() {
    const px = (v) => Math.round(v * U * 100) / 100 + "px";
    el.over.style.setProperty("--u", U + "px"); el.under.style.setProperty("--u", U + "px");
    root.style.setProperty("--bubble", L.bubblePx + "px");
    root.style.setProperty("--k", L.k.toFixed(3));
    if (el.relay) {
      el.relay.style.removeProperty("--relay-h");
      if (vw < 900) el.relay.style.setProperty("--relay-h", Math.max(...$$(".relay-title, .hands li, .relay-end", el.relay).map((e) => e.offsetHeight)) + "px");
    }
    ROOMS.forEach((r, i) => {
      const c = L.cells[i], k = L.caps[i], a = rooms[i], fy = L.floorY(c.floor);
      a.style.left = px(k.x); a.style.top = px(fy); a.style.width = px(k.w); a.style.height = px(k.h);
      const box = (e) => { if (!e) return; e.style.left = px(c.x - k.x); e.style.top = px(c.y - fy); e.style.width = px(c.w); e.style.height = px(c.h); };
      box(figs[i]); box(pinBoxes[i]); box(evBoxes[i]);
      const g = L.grid ? L.grid[i] : null, gx = g ? g.x + 0.06 : c.x, gy = g ? g.y : c.y, gw = g ? g.w - 0.12 : c.w, gh = g ? g.h : c.h;
      gos[i].style.left = px(gx); gos[i].style.top = px(gy); gos[i].style.width = px(gw); gos[i].style.height = px(gh);
      gos[i].style.setProperty("--ly", px((g ? g.base : fy) - gy));
    });
    if (!L.phone) L.caps.forEach((k, i) => {
      const f = L.cells[i].floor, on = Math.min(...L.caps.filter((q, j) => L.cells[j].floor === f && q.x > k.x + 0.01).map((q) => q.x));
      rooms[i].style.setProperty("--cap-w", on < 1e6 ? Math.round((on - k.x) * U - L.bubblePx - 18 - 12) + "px" : "60em");
    });
    scenes.layout(vw, vh, (n) => { const k = L.caps[n - 1]; return [Math.round(k.x * U * 100) / 100, Math.round(L.floorY(L.cells[n - 1].floor) * U * 100) / 100]; });
    rooms.forEach((a, i) => {
      let h = 0;
      for (const ch of a.children) if (ch.matches(".room-name,.room-line,.room-tag,.room-extra,.room-meta")) h = Math.max(h, ch.offsetTop + ch.offsetHeight);
      capPx[i] = h > 40 && !S.rooms[i].o ? h : (L.phone ? 190 : 172) * L.k;
    });
    const pinList = manifest.pins && manifest.pins.palette;
    if (pinList && pinBoxes[7]) $$(".pin", pinBoxes[7]).forEach((p, i) => { if (pinList[i]) { p.style.left = (pinList[i].x * 100).toFixed(2) + "%"; p.style.top = (pinList[i].y * 100).toFixed(2) + "%"; } });
    {
      const c = L.cells[5], x0 = c.x - 0.34, y0 = c.y - 0.16, w = c.w + 0.68, h = L.floorY(c.floor) - y0 - 0.012;
      if (!inkC) { inkC = document.createElement("canvas"); inkC.className = "atelier-ink"; inkC.setAttribute("aria-hidden", "true"); inkIn.append(inkC); inkX = inkC.getContext("2d"); }
      inkBox = { x: x0 * U, y: y0 * U, w: w * U, h: h * U, d: Math.min(1.5, window.devicePixelRatio || 1) };
      inkC.style.left = px(x0); inkC.style.top = px(y0); inkC.style.width = px(w); inkC.style.height = px(h);
      inkC.width = inkC.height = 1; inkAny = false; inkLast = null; inkOver.classList.remove("on");
    }
    ACT.forEach((a) => { a.key = ""; });
    ACTS[0](ACT[0], sprites[0], 0, 0, 0, false, 0);
    measureCap();
    const framePad = (() => { const d = document.createElement("i"); d.style.cssText = "position:absolute;visibility:hidden;width:var(--pad);height:0"; el.under.append(d); const v = d.offsetWidth; d.remove(); return v || 36; })();
    cardPad = framePad;
    const LH = 0.86;
    const T = L.bar + 10, Bt = vh - L.foot - 6;
    let barL = L.rail + 220, barR = vw - 240;
    try {
      const lg = $("#bar .bar-logo"), nv = $("#bar .bar-nav");
      if (lg) { const r = lg.getBoundingClientRect(); if (r.width) barL = r.right; }
      if (nv) { const r = nv.getBoundingClientRect(); if (r.width) barR = Math.min(barR, r.left); }
    } catch (e) {   }
    const M = masts.map((m, i) => {
      setMastLines(m, ROOMS[i]);
      const c = L.cells[i], bb = manifest.rooms[i].bbox || [0.1, 0.14, 0.9, 0.88], two = m.classList.contains("mast-2");
      m.style.fontSize = "100px"; m.style.left = "0px"; m.style.top = "0px"; m.style.width = "";
      const spans = $$(".mast-l > span", m), lines = $$(".mast-l", m);
      lines.forEach((l) => { l.style.fontSize = ""; });
      const ws = spans.map((sp) => Math.max(1, sp.offsetWidth)), w100 = Math.max(1, ...ws);
      const ratio = ws.map((w) => (two ? Math.min(1.5, w100 / w) : 1));
      if (two) lines.forEach((l, j) => { l.style.fontSize = ratio[j].toFixed(4) + "em"; });
      const rl = ratio[ratio.length - 1], prev = ratio.slice(0, -1).reduce((a, v) => a + v, 0);
      const maxW = Math.min((two ? 1.08 : 1.26) * U, vw - L.rail - (L.phone ? 2 * L.edge : Math.max(76, 2 * framePad + 8)));
      let F = (100 * maxW) / w100;
      F = two ? Math.min(F, (0.52 * W.CH * U) / (LH * prev + capR * rl)) : Math.min(F, (0.3 * W.CH * U) / capR);
      const csx = L.screenCx - restDx(c.floor, c.n) * U;
      const model = (L.floorY(c.floor) - (c.y + bb[1] * c.h)) * U;
      const rise = (f) => (1 - hideOf(i)) * capR * f * rl + LH * f * prev;
      return { m, i, c, bb, two, spans, w100, F, csx, model, rise, rl, prev, floor: c.floor };
    });
    const need = (o) => o.model + o.rise(o.F);
    const spare = Math.min(...M.map((o) => Bt - T - need(o) - capPx[o.i]));
    const lead = clamp(spare * 0.42, 2, 40);
    for (let f = 0; f < 3; f++) {
      const R = M.filter((o) => o.floor === f), one = R.filter((o) => !o.two);
      const ideal = (o) => T + (Bt - T - need(o) - capPx[o.i]) * 0.6 + need(o);
      const base = (one.length ? one : R).reduce((a, o) => a + ideal(o), 0) / (one.length || R.length);
      const lo = Math.max(...(one.length ? one : R).map((o) => T + need(o))), hi = Math.min(...R.map((o) => Bt - capPx[o.i]));
      let y = base + (one.length < R.length ? 0.012 * vh : 0);
      y = hi >= lo ? clamp(y, lo, hi) : Math.max(hi, T + Math.min(...R.map(need)));
      floorSy[f] = Math.round(y);
      let kf = 1;
      for (const o of R) {
        const w = (o.w100 * o.F) / 100, vr0 = L.variant(o.c.n), lo0 = L.rail + framePad, hi0 = vw - framePad - 4;
        const x0 = clamp(o.csx - w / 2 + (vr0 === "B" ? -1 : vr0 === "C" ? 1 : 0) * 0.3 * U, lo0, Math.max(lo0, hi0 - w));
        const clear = x0 > barL + 28 && x0 + w < barR - 28;
        o.top = L.phone ? T : clear && !o.two ? 58 : T + 4;
        if (L.phone) { const sp = Bt - T - need(o) - capPx[o.i]; roomSy[o.i] = Math.round(Math.min(T + Math.max(lead, clamp(sp * 0.44, 2, 84)) + need(o), Bt - capPx[o.i] + (vh >= 700 ? 0 : vw < 360 ? 4 : 18))); }
        else roomSy[o.i] = o.two ? Math.round(clamp(o.top + need(o), floorSy[f], Math.max(floorSy[f], Bt - capPx[o.i] - 10))) : floorSy[f];
        o.fit = Math.min(1, (roomSy[o.i] - o.top - o.model) / o.rise(o.F));
        mastShort[o.i] = L.phone ? Math.max(0, o.rise(o.F) * (1 - o.fit)) / Math.max(1, o.model) : 0;
        if (!o.two && !L.phone) kf = Math.min(kf, o.fit);
      }
      for (const o of R) {
        o.F = Math.max(22, o.F * (o.two || L.phone ? o.fit : kf));
        if (!L.phone && o.top !== 58) o.F *= Math.min(1, (roomSy[o.i] - T - 0.018 * vh - o.model) / o.rise(o.F));
      }
    }
    M.forEach((o) => {
      const { m, c, bb, two, F } = o, cap = capR * F * o.rl, w = (o.w100 * F) / 100;
      m.style.fontSize = F.toFixed(2) + "px";
      const lh = two ? LH : 1, base = o.prev * lh * F + ((lh - mastM.fa - mastM.fd) * F * o.rl) / 2 + mastM.fa * F * o.rl;
      const yb = (c.y + bb[1] * c.h) * U + hideOf(o.i) * cap;
      const vr = L.variant(c.n), off = vr === "B" ? -1 : vr === "C" ? 1 : 0;
      let left = c.cx * U - w / 2 + off * 0.3 * U;
      const sx0 = o.csx - w / 2 + off * 0.3 * U, lo = L.phone ? L.edge + (vw < 600 ? 3 : 0) : L.rail + framePad, hi = vw - (L.phone ? L.edge : framePad + 4);
      if (sx0 < lo) left += lo - sx0; else if (sx0 + w > hi) left += hi - (sx0 + w);
      m.style.left = left.toFixed(2) + "px"; m.style.top = (yb - base).toFixed(2) + "px"; m.style.width = Math.ceil(w + 2) + "px";
      above[o.i] = (o.model + o.rise(F)) / U; mastBase[o.i] = yb / U;
    });
    datums.forEach((d) => {
      const i = +d.dataset.level, right = d.dataset.side === "right";
      d.style.left = px(right ? W.XR + 0.03 : -0.03); d.style.top = px(i < 3 ? L.floorY(i) : L.roofY);
    });
    drawLines();
  }
  function layoutPoster() {
    if (!posterView || !posterView.box) return;
    const b = posterView.box;
    root.classList.toggle("poster-narrow", !L.phone && b.left - L.rail < 76);
    root.style.setProperty("--poster-l", b.left.toFixed(1) + "px"); root.style.setProperty("--poster-r", (vw - b.right).toFixed(1) + "px");
    root.style.setProperty("--poster-top", b.top.toFixed(1) + "px"); root.style.setProperty("--poster-bottom", (vh - b.bottom).toFixed(1) + "px");
    root.style.setProperty("--lab", clamp(posterView.unit * 0.1, 12, 18).toFixed(1) + "px");
    if (b.word) root.style.setProperty("--poster-word", b.word.toFixed(1) + "px"); else root.style.removeProperty("--poster-word");
    root.classList.toggle("poster-tight", !!b.tight);
    if (L.phone) { posterWord.style.fontSize = ""; return; }
    posterWord.style.fontSize = "100px";
    const w100 = Math.max(1, posterWord.offsetWidth), margin = Math.max(30, 0.036 * vh);
    const room = vh - margin - (b.bottom + 0.012 * vh);
    const sub = el.poster && el.poster.querySelector(".poster-sub"), subW = sub ? sub.offsetWidth : 320;
    const wide = Math.min((b.right - b.left) * 0.6, b.right - b.left - subW - 40);
    const F = Math.max(48, Math.min(room / fontM.asc, (100 * wide) / w100));
    const baseY = (0.8 * F - (fontM.fa + fontM.fd) * F) / 2 + fontM.fa * F;
    posterWord.style.fontSize = F.toFixed(1) + "px";
    posterWord.style.left = (b.left + fontM.left * F - 0.012 * F).toFixed(1) + "px";
    posterWord.style.top = (vh - margin - baseY).toFixed(1) + "px";
    root.style.setProperty("--poster-base", margin.toFixed(1) + "px");
  }
  function drawLines() {
    if (!el.lines) return;
    const svg = el.lines; svg.textContent = "";
    const u = (v) => (v * U).toFixed(2);
    const defs = document.createElementNS(NS, "defs"), cp = document.createElementNS(NS, "clipPath"), cr = document.createElementNS(NS, "rect");
    cp.setAttribute("id", "ln-clip"); cp.setAttribute("clipPathUnits", "userSpaceOnUse");
    cr.setAttribute("x", "-200000"); cr.setAttribute("width", "400000"); cr.setAttribute("y", "-200000"); cr.setAttribute("height", "400000");
    cp.append(cr); defs.append(cp); svg.append(defs);
    const g = document.createElementNS(NS, "g"); g.setAttribute("clip-path", "url(#ln-clip)"); svg.append(g);
    const mkEl = (tag, cls, attrs) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); for (const k in attrs) e.setAttribute(k, attrs[k]); g.append(e); return e; };
    const path = (cls, d, extra) => mkEl("path", cls, Object.assign({ d, pathLength: 1 }, extra || {}));
    const SWd = W.SW, XR = W.XR, x0 = -SWd, x1 = XR + SWd, roofY = L.roofY, slab = 6;
    const o = { floors: [], walls: [], stairs: [], on: [], clip: cr };
    let gf = "", gt = "";
    for (let f = 0; f < 3; f++) gf += `M${u(0)} ${u(L.floorY(f))}H${u(XR)}`;
    gt += `M${u(x0)} ${u(0)}V${u(roofY)}M${u(0)} ${u(0)}V${u(roofY)}M${u(XR)} ${u(0)}V${u(roofY)}M${u(x1)} ${u(0)}V${u(roofY)}`;
    L.stairs.forEach((s) => { gt += "M" + s.line.map((p) => u(p[0]) + " " + u(p[1])).join("L"); });
    mkEl("path", "ln ln-ghost", { d: gf }); mkEl("path", "ln ln-ghost ln-tower", { d: gt });
    const gx0 = x0 - 1.4, gx1 = x1 + 1.4, bx0 = L.phone ? -0.08 : x0 - 0.12, bx1 = L.phone ? XR + 0.08 : x1 + 0.12;
    o.ground = mkEl("rect", "ln-slab ln-ground", { x: u(bx0), y: u(0), width: u(bx1 - bx0), height: slab });
    o.groundL = mkEl("rect", "ln-slab ln-ground ln-ext", { x: u(gx0), y: u(0), width: u(bx0 - gx0), height: slab });
    o.groundR = mkEl("rect", "ln-slab ln-ground ln-ext", { x: u(bx1), y: u(0), width: u(gx1 - bx1), height: slab });
    let h = "";
    for (let x = gx0; x < gx1; x += 0.09) h += `M${u(x)} ${slab + 3}l${-(0.018 * U).toFixed(1)} ${(0.018 * U).toFixed(1)}`;
    o.hatch = mkEl("path", "ln ln-hatch", { d: h });
    for (let f = 1; f < 3; f++) {
      const r = mkEl("rect", "ln-slab", { x: u(0), y: u(L.floorY(f)), width: u(XR), height: slab });
      r.style.transformOrigin = (f === 1 ? u(XR) : u(0)) + "px 0px";
      o.floors[f] = r;
    }
    for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) {
      const x = c * W.BP + W.CW + (W.BP - W.CW) / 2, y = L.floorY(f);
      let topY = y - W.CH - 0.05;
      L.cells.forEach((cell, i) => { if (cell.floor === f && (cell.col === c || cell.col === c + 1)) topY = Math.max(topY, mastBase[i] + 0.02); });
      o.walls.push({ f, c, el: path("ln ln-wall", `M${u(x)} ${u(y)}V${u(Math.min(y - 0.12, topY))}`) });
    }
    o.towerL = path("ln ln-draw ln-tower", `M${u(x0)} ${u(0)}V${u(roofY)}H${u(0)}V${u(0)}`);
    o.towerR = path("ln ln-draw ln-tower", `M${u(XR)} ${u(0)}V${u(roofY)}H${u(x1)}V${u(0)}`);
    const pp = (0.045 * U).toFixed(1);
    o.roof = path("ln ln-draw ln-roof", `M${u(XR)} ${u(roofY)}H${u(0)}M${u(XR)} ${u(roofY)}v${-pp}H${u(0)}v${pp}`);
    o.roofT = path("ln ln-draw ln-tower", `M${u(x1)} ${u(roofY)}v${-pp}H${u(XR)}M${u(0)} ${u(roofY)}m0 ${-pp}H${u(x0)}v${pp}`);
    const dx = -SWd / 2 - 0.06, dw = 0.085, dh = 0.24;
    o.door = path("ln ln-draw ln-tower", `M${u(dx - dw)} ${u(0)}V${u(-dh)}A${u(dw)} ${u(dw)} 0 0 1 ${u(dx + dw)} ${u(-dh)}V${u(0)}`);
    L.stairs.forEach((s, i) => { o.stairs[i] = mkEl("polyline", "ln ln-stair ln-tower", { points: s.line.map((p) => u(p[0]) + "," + u(p[1])).join(" "), pathLength: 1 }); });
    lineEls = o;
    lineState = {}; last.clipLn = "";
  }
  function measureBelow() {
    const y = window.scrollY;
    joinY = el.join ? el.join.getBoundingClientRect().top + y : top2 + len2 + vh;
    sampleY = el.sample ? el.sample.getBoundingClientRect().top + y : joinY;
    const st = el.sample && el.sample.classList.contains("is-live") && $(".sp-stage", el.sample);
    sampleLen = Math.max(1, joinY - sampleY - (st && st.offsetHeight || vh));
  }
  const belowY = (name) => Math.round(name === "sample" ? sampleY : joinY);
  function measure() {
    const b = el.stage2;
    const w = b.clientWidth || window.innerWidth, h = b.clientHeight || window.innerHeight;
    const first = !L, sized = first || w !== vw || Math.abs(h - vh) > 2;
    let keep = null;
    if (!first && (sized || heldY >= 0)) {
      const y = heldY >= 0 ? heldY : window.scrollY; heldY = -1;
      keep = y >= joinY - 2 ? { z: 0, v: y - joinY } : y >= sampleY - 2 ? { z: 3, v: (y - sampleY) / sampleLen } : y > top2 + len2 ? { z: 4, v: (y - sampleY) / vh } : y >= top2 ? { z: 2, v: t2At(y) } : { z: 1, v: t1At(y) };
    }
    if (sized) {
      vw = w; vh = h; lead = null;
      setWay(vw < 900);
      stage.resize(vw, vh);
      L = W.layout(vw, vh, manifest); U = L.U; R0 = L.phone ? 10 : clamp(13 * L.k, 13, 16);
      stage.halftone.cells = L.halftoneCells;
      sprites.forEach((s, i) => { const c = L.cells[i]; s.x = c.x; s.y = c.y; s.w = c.w; s.h = c.h; }); last.pk = -1; zoomS.fill(-1);
      layoutDOM();
      if (L.phone && mastShort.some((v) => v > 0.03)) {
        L = W.layout(vw, vh, manifest, mastShort.map((v) => (v > 0.03 ? clamp(1 - v, 0.8, 1) : 1))); U = L.U;
        sprites.forEach((s, i) => { const c = L.cells[i]; s.x = c.x; s.y = c.y; s.w = c.w; s.h = c.h; }); zoomS.fill(-1);
        layoutDOM();
      }
      buildCameras(); buildPieces(); layoutCards(); layoutPoster(); bat.home = null;
    }
    if (el.streetImg && el.street) {
      const sr = el.stage2.getBoundingClientRect(), ir = el.streetImg.getBoundingClientRect(), cs = getComputedStyle(el.streetImg);
      if (ir.width > 2 && ir.height > 2) {
        const fit = cs.objectFit === "cover" ? "cover" : cs.objectFit === "contain" ? "contain" : "fill";
        const pos = (cs.objectPosition || "50% 50%").split(" ").map((p) => (parseFloat(p) || 0) / 100);
        const box = { left: ir.left - sr.left, top: ir.top - sr.top, width: ir.width, height: ir.height };
        const rect = fit === "fill" ? { x: box.left, y: box.top, width: box.width, height: box.height } : W.fitRect(box, manifest.street.aspect, fit, [pos[0], pos.length > 1 ? pos[1] : 0.5]);
        streetCircle = W.circleIn(rect, manifest.street.sun, manifest.street.sunR);
      }
    }
    const y0 = window.scrollY;
    top1 = el.cover.getBoundingClientRect().top + y0; len1 = Math.max(1, el.cover.offsetHeight - vh);
    top2 = el.building.getBoundingClientRect().top + y0; len2 = Math.max(1, el.building.offsetHeight - vh);
    measureBelow();
    const s1 = (t) => Math.round(y1At(t)), s2 = (t) => Math.round(y2At(t));
    stops = STOPS.map((name) => {
      let y = 0, m;
      if (name === "cover") y = top1;
      else if ((m = /^hand(\d)$/.exec(name))) y = s1(A.hand(+m[1] - 1) + 0.6);
      else if (name === "relay-end") y = s1(A.e + 1.3);
      else if (name === "enter") y = s2(0.24);
      else if (name === "f0") y = s2(0.8);
      else if ((m = /^f(\d)$/.exec(name))) y = s2(S.stairs[+m[1] - 1].s + CLIMB.stop);
      else if ((m = /^r(\d\d)$/.exec(name))) y = s2(S.rooms[+m[1] - 1].stop);
      else if (name === "poster") y = s2(S.roof.s + 1.45);
      else if (name === "street") y = s2(S.street.s + 1.0);
      else if (name === "sample" || name === "join") y = belowY(name);
      return { name, y };
    });
    nav.stops = stops;
    scrollY = y0; dirty = true;
    if (keep) {
      pendingY = Math.round(keep.z === 0 ? joinY + keep.v : keep.z === 3 ? sampleY + keep.v * sampleLen : keep.z === 4 ? sampleY + keep.v * vh : keep.z === 2 ? y2At(keep.v) : y1At(keep.v));
      window.scrollTo(0, pendingY); scrollY = pendingY; direct = 2;
    }
  }
  const tl1 = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
  const tl2 = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
  (function act1() {
    const coverKids = $$("#cover .cover > *"), title = $$("#relay .relay-title, #relay .ticks");
    const hands = $$("#relay .hands li"), ticks = $$("#relay .ticks > *"), end = $("#relay .relay-end");
    gsap.set(title, { autoAlpha: 0 }); gsap.set(hands, { autoAlpha: 0 }); if (end) gsap.set(end, { autoAlpha: 0 });
    const narrow = vwNow() < 900, h1 = $("#cover h1");
    tl1.to(coverKids.filter((k) => k !== h1), { autoAlpha: 0, y: -30, duration: narrow ? 0.34 : 0.24, stagger: narrow ? 0.015 : 0.01 }, 0)
      .to(h1 || {}, { opacity: 0, y: -30, duration: narrow ? 0.34 : 0.12 }, narrow ? 0.04 : 0.49)
      .to(title, { autoAlpha: 1, duration: narrow ? 0.02 : 0.12 }, narrow ? 0.06 : 0.7);
    const rt = $("#relay .relay-title");
    if (narrow && rt) tl1.to(rt, { opacity: 0, duration: 0.09 }, A.s0 - 0.08);
    if (el.relay) {
      if (narrow) tl1.fromTo(el.relay, { "--panel": 0 }, { "--panel": 1, duration: 0.34, ease: "power2.out" }, 0.06).set(el.relay, { "--panel": 0 }, A.T - 0.02);
      else tl1.fromTo(el.relay, { "--panel": 0 }, { "--panel": 1, duration: 0.1 }, 0.7).to(el.relay, { "--panel": 0, duration: 0.4 }, A.e + 0.5);
    }
    hands.forEach((li, i) => {
      const s0 = A.hand(i), s = s0 - (i || narrow ? 0 : 0.14), h = li.querySelector("h3, h2"), p = li.querySelector("p");
      tl1.fromTo(li, { autoAlpha: 0 }, { autoAlpha: 1, duration: narrow ? 0.16 : 0.06, immediateRender: false }, s - (narrow ? 0.03 : 0.15));
      if (h) tl1.from(h, { yPercent: narrow ? 35 : 20, duration: narrow ? 0.5 : 0.2, ease: "power3.out" }, narrow ? s : s - 0.15);
      if (p) tl1.from(p, { y: 24, duration: narrow ? 0.45 : 0.18, ease: "power3.out" }, narrow ? s + 0.04 : s - 0.13);
      if (ticks[i]) tl1.fromTo(ticks[i], { "--f": 0 }, { "--f": 1, duration: 1.3, ease: "none" }, s0);
      tl1.to(li, { autoAlpha: 0, y: narrow ? 0 : -30, duration: narrow ? 0.12 : 0.05 }, s0 + (narrow ? 1.26 : i === 4 ? 1.32 : 1.21));
    });
    if (narrow && rt) tl1.set(rt, { visibility: "hidden" }, A.e + 0.4);
    tl1.to(title.filter((k) => !narrow || k !== rt), { autoAlpha: 0, duration: narrow ? 0.4 : 0.16 }, A.e + (narrow ? 0 : 0.1));
    if (end) {
      const lines = $$("span", end).filter((sp) => sp.parentNode === end);
      const e1 = A.e + (narrow ? 0.2 : 0.16);
      tl1.set(end, { autoAlpha: 1 }, e1)
        .from(lines, { yPercent: 50, duration: 0.4, stagger: 0.16, ease: "power3.out" }, e1)
        .from(lines, { opacity: 0, duration: narrow ? 0.14 : 0.05, stagger: 0.16, ease: "none" }, e1)
        .set(end, { autoAlpha: 0 }, A.T - 0.02);
    }
    tl1.to({}, { duration: 0.001 }, A.T - 0.001);
  })();
  function vwNow() { return window.innerWidth; }
  (function act2() {
    const card = (key, tin, tout) => {
      const c = $(`#dot .card[data-card="${key}"]`); if (!c) return;
      const kids = Array.from(c.children).filter((k) => !k.classList.contains("card-tower") && !k.classList.contains("card-rooms"));
      tl2.fromTo(kids, { y: 34 }, { y: 0, duration: tout - tin > 0.3 ? 0.16 : 0.1, stagger: 0.02 }, tin)
        .to(kids, { y: -20, duration: 0.14, stagger: 0.01, ease: "power1.in" }, tout);
    };
    card("enter", 0, 0.46);
    card("f0", 0.46, 1.0);
    const plate = (f) => {
      const c = $(`#dot .card[data-card="f${f}"]`), row = cardRows[f]; if (!c || !row) return;
      const s = S.stairs[f - 1].s, side = f === 1 ? 1 : -1, vwp = (v) => () => (v * window.innerWidth) / 100, q = $(".card-q", c), tt = $(".card-title", c);
      const small = [$(".card-eyebrow", c), $(".card-sub", c)].filter(Boolean), build = $$("i", row); if (f === 1) build.reverse();
      tl2.fromTo(tt, { x: vwp(9 * side) }, { x: 0, duration: 0.26, ease: "power2.out" }, s + CLIMB.top)
        .fromTo(small, { x: vwp(4 * side) }, { x: 0, duration: 0.3, stagger: 0.02, ease: "power2.out" }, s + CLIMB.top);
      if (q) tl2.fromTo(q, { y: 56, clipPath: "inset(0% 0% 100% 0%)" }, { y: 0, clipPath: "inset(0% 0% -10% 0%)", duration: 0.12, ease: "power2.out" }, s + CLIMB.full - 0.03);
      build.forEach((b, j) => tl2.fromTo(b, { yPercent: 88, clipPath: "inset(0% 0% 99.5% 0%)" }, { yPercent: 0, clipPath: "inset(0% 0% 11.5% 0%)", duration: 0.12, ease: "power2.out" }, s + CLIMB.top + 0.03 + j * 0.05));
      tl2.to(tt, { x: vwp(-7 * side), duration: 0.16, ease: "power1.in" }, s + CLIMB.shrink - 0.03).to(small, { x: vwp(-3 * side), duration: 0.16, ease: "power1.in" }, s + CLIMB.shrink - 0.03);
    };
    plate(1); plate(2);
    const rf = S.roof.s, ss = S.street.s;
    if (el.poster) {
      const kids = Array.from(el.poster.children).filter((k) => vwNow() < 900 || !k.classList.contains("poster-open"));
      gsap.set(el.poster, { autoAlpha: 0 });
      tl2.set(el.poster, { autoAlpha: 1 }, rf + 0.98)
        .set(kids, { y: 40, autoAlpha: 0 }, rf + 0.98)
        .fromTo(kids, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.16, stagger: 0.04, immediateRender: false }, rf + 0.98)
        .set(el.poster, { autoAlpha: 0 }, ss + SF);
    }
    gsap.set(posterWord, { autoAlpha: 0, yPercent: 30 });
    tl2.to(posterWord, { autoAlpha: 1, duration: 0.05 }, rf + (window.innerWidth < 600 ? 0.84 : 0.95)).to(posterWord, { yPercent: 0, duration: 0.2 }, rf + (window.innerWidth < 600 ? 0.84 : 0.95))
      .set(posterWord, { autoAlpha: 0 }, ss + SF);
    if (el.street) {
      const copy = $(".street-copy", el.street), bits = copy ? [$("h2", copy), ...$$(".street-cta > *", copy)].filter(Boolean) : [];
      gsap.set(el.street, { autoAlpha: 0 });
      tl2.set(el.street, { autoAlpha: 1 }, ss + SF);
      if (el.streetImg) { gsap.set(el.streetImg, { opacity: 0 }); tl2.fromTo(el.streetImg, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: "none", immediateRender: false }, ss + SF + 0.01); }
      if (bits.length) tl2.fromTo(bits, { y: 28 }, { y: 0, duration: 0.2, stagger: 0.03 }, ss + SF);
    }
    tl2.to({}, { duration: 0.001 }, S.T - 0.001);
  })();
  let scrollY = window.scrollY, dirty = true, p1 = 0, p2 = 0, direct = 0, lastTime = 0, running = true;
  let lead = null;
  function leadNow() {
    if (lead && (glide || override || jumping || filmOn || direct > 0 || (lead.d > 0 ? scrollY >= lead.y : scrollY <= lead.y) || (scrollY - lead.from) * lead.d < -12)) { lead = null; dirty = true; }
    return lead;
  }
  const par = { x: 0, y: 0 }, railEl = $("#rail"), camV = { x: 0, y: 0 };
  const barEls = $$("#bar .bar-logo,#bar .bar-nav>a,#bar .bar-nav>button,#rail>:not(.rail-prog)"); let barAt = null;
  let lastTx = null, lastTy = 0, tilt = false;
  stage.life.amount = 1;
  const FLOOR_LOOK = [
    { noise: 0.045, jitter: 0.24, band: 0.17, swell: 0.42 },
    { noise: 0.12, jitter: 0.12, band: 0.2, swell: 0.6 },
    { noise: 0.02, jitter: 1.15, band: 0.3, swell: 0.5 },
  ];
  let override = null;
  let lastT2 = 0, speed = 0, trailOn = 0, tourT = 0, primeStreet = () => {};
  const TR = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }];
  const awayS = new Array(15).fill(1), zoomS = new Array(15).fill(-1);
  const shown = new Array(15).fill(0), evK = new Array(15).fill(0), evJ = new Array(15).fill(0), evJ0 = new Array(15).fill(0), EV_SEC = [1.4, 3.2, 2.2, 1.7, 1.9];
  const last = { clip: "", color: "", dotOn: null, over: "", under: "", sun: "", sunOn: null, here: -1, floor: null, chapter: null, tone: null, stop: -1, hand: -2, relayEnd: false, poster: false, street: false, left: null, mode: null, hudY: -1, poste: null, roofC: null, worldA: -1, zone: -1, hi: -1, s: -1 };
  let lineState = {};
  const roomState = new Array(15).fill("");
  const mastState = new Array(15).fill(false), nextState = new Array(15).fill(false), soonState = new Array(15).fill(false);
  const vel = [0, 0];
  function chase(i, p, to, T, v, dt, cap = 0) {
    const gap = (to - p) * T, ag = Math.abs(gap);
    if (ag < 1e-4) { vel[i] = 0; return to; }
    if (ag > 3.5) { vel[i] = 0; return to; }
    let want = Math.min(v + Math.max(0, ag - 0.5) * 3.4, ag * 5 + 0.1);
    if (cap > 0) want = Math.min(want, cap);
    vel[i] += (want - vel[i]) * Math.min(1, dt * 7);
    const step = Math.min(ag, vel[i] * dt);
    return p + (Math.sign(gap) * step) / T;
  }
  const LAG = 1.0;
  const READ2 = [[0.1, 0.38, 0.8], [0.62, 0.92, 0.8]]
    .concat(S.stairs.map((st) => [st.s + CLIMB.full + 0.04, st.s + CLIMB.shrink - 0.06, 1.1]), [[S.roof.s + 1.12, S.street.s + 0.02, 1.2]]);
  const READ1 = [0, 1, 2, 3, 4].map((i) => [A.hand(i) + 0.3, A.hand(i) + 1.1, 0.8]).concat([[A.e + 0.9, A.flood + 0.25, 0.8]]);
  function follow(p, tp, T, zones, k, dt) {
    const gap = (tp - p) * T, ag = Math.abs(gap);
    if (Math.abs(tp - p) < 2e-5) return tp;
    let step = ag * k;
    if (ag < 3.5) { const t = p * T; for (const z of zones) if (t >= z[0] && t <= z[1]) { step = Math.min(step, ((z[1] - z[0]) / z[2] + Math.max(0, ag - LAG) * 10) * dt); break; } }
    return p + (Math.sign(gap) * step) / T;
  }
  const ink1 = document.createElement("i"); ink1.className = "dotlayer dot-ink"; ink1.setAttribute("aria-hidden", "true"); el.dot.after(ink1);
  const PASS = [[0.1776, 0.8605], [0.149, 0.534], [0.41, 0.415], [0.247, 0.6315], [0.393, 0.23]], SUN_IN = [0.335, 0.115];
  const bat = { x: 0, y: 0, r: 0, home: null, at: -1, t0: -9 }, batA = { x: 0, y: 0 }, batB = { x: 0, y: 0 };
  function batHome() {
    const s = $("#cover h1 .stop"), f = parseFloat(getComputedStyle(s).fontSize); let x = 0, y = s.offsetHeight / 2;
    for (let e = s; e && !e.classList.contains("act-stage"); e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return { x: x + f * 0.108, y: y + f * 0.303, r: f * 0.066 };
  }
  function passDot(t, time) {
    const h = bat.home || (bat.home = batHome()), small = L.phone ? clamp(0.0101 * vh, 7.5, 11) : clamp(0.0122 * vh, 9, 14);
    const put = (i, o) => { if (i < 0) { o.x = h.x; o.y = h.y; } else { const q = i > 4 ? SUN_IN : PASS[i]; stage.coverToScreen(q[0], q[1], o); } return o; };
    let i, k;
    if (t < A.hand(0)) { i = -1; k = prog(t, 0.12, A.hand(0) - 0.02); }
    else if (t >= A.hand(4)) { i = 4; k = L.phone ? prog(t, A.e + 0.95, A.e + 1.28) : prog(t, A.e + 0.55, A.e + 1.25); }
    else { i = clamp(Math.floor((t - A.s0) / A.step), 0, 3); k = prog(t, A.hand(i) + 0.8, A.hand(i + 1) + 0.02); }
    put(i, batA); put(i + 1, batB);
    const e = io2(k), up = Math.sin(Math.PI * e), far = Math.hypot(batB.x - batA.x, batB.y - batA.y);
    bat.x = lerp(batA.x, batB.x, e);
    bat.y = i < 0 ? lerp(h.y, batB.y, e * e) : lerp(batA.y, batB.y, e) - (i < 4 ? Math.min(L.phone ? 60 : 130, far * 0.3) * up : 0);
    bat.y = Math.max(bat.y, L.bar + 24);
    if (i < 0 && L.phone && el.relay) bat.y = Math.min(bat.y, vh - (parseFloat(el.relay.style.getPropertyValue("--relay-h")) || 0) - 20);
    bat.r = (i < 0 ? lerp(h.r, small, e) : small) * (1 + 0.35 * up);
    if (i === 4 && k > 0.8) bat.r *= 1 - smooth(k, 0.8, 1);
    const held = k >= 1 ? i + 1 : k <= 0 ? i : -1;
    if (held !== bat.at) { if (held >= 0 && held < 5 && bat.at === -1) bat.t0 = time; bat.at = held; }
    const b = (time - bat.t0) / 0.5; if (held >= 0 && b < 1) bat.r *= 1 + 0.55 * Math.sin(Math.PI * b) * (1 - b);
  }
  function drawDot(on, x, y, r, c, a, w, c2, wx, wy, rx, ry) {
    if (!on) { if (last.dotOn !== false) { el.dot.style.visibility = "hidden"; last.dotOn = false; } return; }
    if (last.dotOn !== true) { el.dot.style.visibility = "visible"; last.dotOn = true; }
    const clip = r > 9e4 ? "none" : rx > 0 && Math.abs(rx - ry) > 0.05 ? `ellipse(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)` : `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`;
    if (clip !== last.clip) { el.dot.style.clipPath = clip; el.dot.style.webkitClipPath = clip; last.clip = clip; }
    const col = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
    if (col !== last.color) { el.dot.style.backgroundColor = col; last.color = col; }
    const op = a >= 0.995 ? "" : a.toFixed(3);
    if (op !== last.dotA) { el.dot.style.opacity = op; last.dotA = op; }
    const wr = w > 0 && c2 ? w.toFixed(1) : "";
    const wipe = wr ? `radial-gradient(circle at ${wx.toFixed(1)}px ${wy.toFixed(1)}px, rgb(${c2[0]},${c2[1]},${c2[2]}) ${wr}px, rgba(${c2[0]},${c2[1]},${c2[2]},0) ${(+wr + 1).toFixed(1)}px)` : "";
    if (wipe !== last.wipe) { el.dot.style.backgroundImage = wipe; last.wipe = wipe; }
  }
  function setLine(key, node, on) { if (node && lineState[key] !== on) { lineState[key] = on; node.classList.toggle("on", on); } }
  function setDash(key, node, k) { const v = (1 - k).toFixed(3); if (node && lineState[key] !== v) { lineState[key] = v; node.style.strokeDashoffset = v; } }
  function setScale(key, node, k) { const v = k.toFixed(3); if (node && lineState[key] !== v) { lineState[key] = v; node.style.transform = `scaleX(${v})`; } }
  const sunPt = { x: 0, y: 0, r: 0 }, ptr = { x: 0, y: 0, on: false }; let bulgeAt = -1;
  const onStairHere = (n, t) => (n === 5 || n === 10) && t > S.stairs[n / 5 - 1].s + 0.02;
  const climbing = (t) => { for (let i = 0; i < 2; i++) { const s = t - S.stairs[i].s; if ((s > 0 && s < CLIMB.top) || (s > CLIMB.shrink - 0.02 && s < CLIMB.small + 0.06)) return true; } return t > 0.98 && t < S.rooms[0].s + 0.1; };
  const setClass = (name, on) => { if (last["c_" + name] !== on) { last["c_" + name] = on; root.classList.toggle(name, on); } };
  const current2Room = () => (last.here > 0 ? last.here : 1);
  const bbOf = (i) => manifest.rooms[i].bbox || [0.1, 0.14, 0.9, 0.88];
  const setAct = (s, kind, k, a = 0, b = 0, c = 0, d = 0) => { const o = s.act; o.kind = kind; o.k = k; o.a = a; o.b = b; o.c = c; o.d = d; };
  const dialHand = evBoxes[13] ? $(".dial-hand", evBoxes[13]) : null;
  const threads = evBoxes[12] ? $(".threads", evBoxes[12]) : null; let threadI = 0;
  const ACTS = [
    (A, s, k, dt, time, live, i) => {
      const bb = bbOf(i), ph = L.phone, r0 = ph ? bb[0] + 0.035 : bb[0] - 0.022, r1 = ph ? bb[2] - 0.035 : bb[2] + 0.022, t0 = bb[1] + 0.01, t1 = bb[3] - 0.034;
      const hw = lerp((r1 - r0) / 2, ph ? 0.2 : 0.165, k), hh = lerp((t1 - t0) / 2, ph ? 0.2 : 0.195, k);
      const cx = lerp((r0 + r1) / 2, clamp(A.x, bb[0] + 0.1, bb[2] - 0.1), k), cy = lerp((t0 + t1) / 2, clamp(A.y, bb[1] + 0.13, bb[3] - 0.15), k);
      setAct(s, 1, k, cx, cy, hw, hh);
      const key = ((cx - hw) * 100).toFixed(2) + "|" + ((cy - hh) * 100).toFixed(2) + "|" + (hw * 200).toFixed(2) + "|" + (hh * 200).toFixed(2);
      const fr = evBoxes[i] && evBoxes[i].firstChild;
      if (fr && key !== A.key) { A.key = key; const q = key.split("|"); fr.style.left = q[0] + "%"; fr.style.top = q[1] + "%"; fr.style.width = q[2] + "%"; fr.style.height = q[3] + "%"; }
      if (fr && A.set !== k > 0) { A.set = k > 0; evBoxes[i].classList.toggle("is-led", A.set); }
    },
    (A, s, k) => setAct(s, 2, k, clamp((A.x - 0.5) * 2.6, -1, 1)),
    (A, s, k) => { const lvl = lerp(0.02, clamp(1 - A.y, 0.16, 0.9), k), on = Math.min(1, k * 3); setAct(s, 3, on, lvl); if (on > 0) s.fx.k = lerp(s.fx.k, (lvl + 0.3) / 1.6, on); },
    (A, s) => setAct(s, 4, 0),
    (A, s, k) => setAct(s, 5, Math.min(1, k * 4), lerp(-0.1, A.x, k)),
    (A, s, k, dt, time, live) => {
      if (!inkAny) { A.far = 0; return; }
      A.far = 1;
      if (live || roomState[5] === "is-here") { inkGone = 0; return; }
      inkGone += dt;
      if (inkC && inkGone > 0.1) inkOver.classList.remove("on");
      if (inkGone > 0.6) { if (inkC) inkC.width = inkC.height = 1; inkAny = false; inkLast = null; A.far = 0; }
    },
    (A, s, k) => setAct(s, 7, k, A.x * ASP, A.y, 0.06 + 0.12 * k),
    (A, s, k, dt, time, live) => {
      if (live) {
        let hot = pinHot; for (let j = 0; j < pinEls.length; j++) if (pinEls[j].classList.contains("is-open")) hot = j;
        const pl = manifest.pins && manifest.pins.palette;
        if (hot >= 0 && pl && pl[hot]) { A.tx = pl[hot].x; A.ty = pl[hot].y; if (A.k <= 0) { A.x = A.tx; A.y = A.ty; } A.in = true; A.at = time; } else A.in = false;
      }
      setAct(s, 8, k, A.x * ASP, A.y, 0.19);
    },
    (A, s, k, dt) => {
      const n = dt > 0.02 ? 2 : 1, h = dt / n;
      for (let j = 0; j < n; j++) { A.lvx += (-A.lx * 120 - A.lvx * 6.5) * h; A.lvy += (-A.ly * 120 - A.lvy * 6.5) * h; A.lx += A.lvx * h; A.ly += A.lvy * h; }
      const to = A.down ? clamp((A.tx - A.sx) * 3, -1, 1) : 0, om = A.down ? 15 : 2; for (let j = 0; j < n; j++) { A.pv += (om * om * (to - A.px) - 2 * om * A.pv) * h; A.px += A.pv * h; }
      A.v = Math.max(0, A.v - dt * (A.in ? 0.04 : 0.16));
      const mv = Math.abs(A.lx) + Math.abs(A.ly) + Math.abs(A.lvx) * 0.05 + Math.abs(A.px) + Math.abs(A.pv) * 0.2 > 0.0006;
      if (!mv) { A.lx = A.ly = A.lvx = A.lvy = A.px = A.pv = 0; }
      A.far = mv ? 1 : 0;
      setAct(s, 9, Math.max(A.v, mv ? 0.02 : 0), A.x * ASP, A.y, clamp(A.lx, -0.024, 0.024), clamp(A.ly, -0.016, 0.016));
    },
    (A, s, k) => { if (!A.in) A.set = false; const loose = A.set ? 0 : 0.46 * k; if (loose > 0) s.fx.k = Math.min(s.fx.k, 1 - loose); },
    (A, s, k) => setAct(s, 11, k, A.x * ASP, A.y, 0.17),
    (A, s) => setAct(s, 12, 0),
    (A, s, k, dt) => { if (A.v > 0) { A.v += dt * 1.05; if (A.v > 1.6) A.v = 0; } A.far = A.v; setAct(s, 13, A.v > 0.3 ? 1 - smooth(A.v, 0.8, 1.6) : 0, s.origin[0] * ASP, s.origin[1], Math.max(0, A.v - 0.3) * 0.9); },
    (A, s, k, dt, time, live, i) => {
      const on = roomState[i] === "is-here" ? Math.min(1, evK[i] * 2.2) : 0;
      const a = lerp(Math.sin(time * 0.21) * 0.86, clamp((A.x - s.origin[0]) / 0.3, -1, 1), k);
      setAct(s, 14, on, a); A.far = on;
      s.lampOff[0] = Math.sin(a * 1.22) * 0.3 * on; s.lampOff[1] = (1 - Math.cos(a * 1.22)) * 0.12 * on;
      const key = (a * 70).toFixed(1); if (dialHand && key !== A.key) { A.key = key; dialHand.style.transform = "rotate(" + key + "deg)"; }
    },
    (A, s, k, dt, time, live, i) => {
      const key = lerp(1, clamp((Math.abs(A.x - s.origin[0]) / 0.46) * 1.2, 0.34, 1.75), k).toFixed(3);
      if (evBoxes[i] && key !== A.key) { A.key = key; evBoxes[i].style.setProperty("--pull", key); }
    },
  ];
  function actFrame(dt, time, n) {
    const id0 = n ? ROOMS[n - 1].id : "";
    let pk = "";
    const sc = n ? scenes.now : null, host = sc ? scenes.box(n) : el.stage2;
    if (sc) pk = L.rail + "|" + L.bar + "|" + vw + "|" + (vh - (L.phone ? 50 : 0)) + "|" + id0;
    else if (n && id0 !== "palette" && !ACT_OFF[id0]) {
      const c = L.cells[n - 1], bb = bbOf(n - 1);
      const x0 = (c.x + bb[0] * c.w - view.x) * view.unit + vw / 2, x1 = (c.x + bb[2] * c.w - view.x) * view.unit + vw / 2;
      const y0 = (c.y + (bb[1] - 0.03) * c.h - view.y) * view.unit + vh / 2, y1 = (c.y + bb[3] * c.h - view.y) * view.unit + vh / 2 - 5;
      pk = Math.round(Math.max(L.rail, x0)) + "|" + Math.round(Math.max(L.bar, y0)) + "|" + Math.round(Math.min(vw, x1)) + "|" + Math.round(y1) + "|" + id0;
    }
    if (pk !== actP.key) {
      actP.key = pk;
      if (pk && actPad.parentNode !== host) host.insertBefore(actPad, sc ? host.querySelector(".scene-say") : cue);
      if (!pk) actPad.style.display = "none";
      else { const q = pk.split("|"); actPad.style.display = "block"; actPad.style.transform = `translate3d(${q[0]}px,${q[1]}px,0)`; actPad.style.width = q[2] - q[0] + "px"; actPad.style.height = q[3] - q[1] + "px"; actPad.dataset.act = id0; }
    }
    if (n !== actP.n) {
      if (actP.n) { const A = ACT[actP.n - 1]; A.in = false; A.down = false; }
      clearTimeout(actP.timer); actP.own = false; actP.id = -1; inkLast = null;
      actP.n = n; actP.cueAt = time; actP.armN = -1;
    }
    const A0 = n ? ACT[n - 1] : null;
    if (hint.t < 0 && !hint.seen && n === 1 && !A0.used && !A0.in && time - actP.cueAt > 0.5) { hint.t = time; A0.x = A0.tx = 0.3; A0.y = A0.ty = 0.62; }
    if (hint.t >= 0) {
      const k = (time - hint.t) / HINT;
      if (n !== 1 || A0.down || actP.id >= 0 || (!touch && actP.armN === n && actP.awake) || k >= 1) { hintDone(); if (A0 && !A0.down && actP.id < 0) A0.in = false; }
      else {
        const e = 0.5 - 0.5 * Math.cos(Math.PI * clamp(k * 1.5));
        A0.tx = lerp(0.3, 0.7, e) - 0.16 * smooth(k, 0.7, 0.95); A0.ty = 0.62 - 0.16 * Math.sin(Math.PI * clamp(k * 1.2)); A0.in = k < 0.9; A0.at = time;
      }
    }
    const gOn = hint.t >= 0;
    if (gOn) { const c = L.cells[0]; ghost.style.transform = `translate3d(${((c.x + A0.x * c.w - view.x) * view.unit + vw / 2).toFixed(1)}px,${((c.y + A0.y * c.h - view.y) * view.unit + vh / 2).toFixed(1)}px,0)`; }
    if (gOn !== hint.on) { hint.on = gOn; ghost.classList.toggle("on", gOn); }
    const off = n && ACT_OFF[id0], done = !A0 || A0.used || (off && picked[id0 === "keystone" ? "keystone" : "sun"]), word = done ? "" : gOn ? CUE_HINT : CUE[id0][touch && vw >= (id0 === "patina" ? 375 : 360) && !(sc && n === 14) ? 1 : 0];
    let ck = "";
    if (word && time - actP.cueAt > (n === 1 && !hint.seen && !A0.in ? 0.55 : 0.35)) {
      if (!touch && !beside.met[n] && ptr.on) {
        beside.met[n] = true; beside.n = n; beside.t = time; beside.go = -1; cue.classList.remove("is-going");
        if (cue.lastChild.textContent !== word) { cue.lastChild.textContent = word; } actP.cueW = cue.offsetWidth;
        const room = $("#room-" + String(n).padStart(2, "0")); beside.away = (sc ? [".scene-say", ".scene-name"] : [".room-line"]).map((q) => $(q, room)).filter(Boolean).map((e) => e.getBoundingClientRect());
      }
      if (beside.t >= 0 && time - beside.t < STAND) { if (!A0.down) ck = word + "|" + byMouse(actP.cueW || cue.offsetWidth); }
      else if (!touch && !gOn && PRESS[id0] && A0.in && actP.mx >= 0) { if (!A0.down) ck = word + "|" + (actP.mx + 15) + "|" + (actP.my + 18) + "|"; }
      else {
        const c = L.cells[n - 1], x1 = (c.x + bbOf(n - 1)[2] * c.w - view.x) * view.unit + vw / 2;
        if (sc) ck = word + "|" + Math.round(vw - (L.phone ? 12 : clamp(vw * 0.05, 20, 84))) + "|" + (sc.cueY || vh - (L.phone ? 82 : 86)) + "|line";
        else ck = word + "|" + Math.round(L.phone && vw < 600 ? vw - 12 : Math.min(vw - 22, x1 - 4)) + "|" + Math.round((L.floorY(ROOMS[n - 1].floor) - view.y) * view.unit + vh / 2 + 1) + "|line";
      }
    }
    if (ck && D.on && !D.screen && D.flood < 0) {
      const q = ck.split("|"), w = actP.cueW || cue.offsetWidth, x1 = +q[1], y1 = +q[2], line = !!q[3], g = D.r + 24;
      if (D.sx > (line ? x1 - w : x1) - g && D.sx < (line ? x1 : x1 + w) + g && Math.abs(D.sy - (line ? y1 : y1 + 16)) < 16 + g) ck = "";
    }
    if (beside.t >= 0 && (!ck || time - beside.t >= STAND)) { if (time - beside.t < 0.8) beside.met[beside.n] = false; beside.t = -1; beside.go = ck ? time : -1; cue.classList.toggle("is-going", !!ck); }
    if (beside.go >= 0 && (!ck || time - beside.go > LEAVE)) { beside.go = -1; cue.classList.remove("is-going"); }
    if (ck !== actP.cue) {
      actP.cue = ck;
      if (!ck) cue.classList.remove("on");
      else {
        const q = ck.split("|"); if (cue.lastChild.textContent !== q[0]) { cue.lastChild.textContent = q[0]; actP.cueW = 0; }
        if (q[3] && !sc && !(L.phone && vw < 600)) { const bb = L.bubbles[n - 1]; if (!actP.cueW) actP.cueW = cue.offsetWidth; q[1] = Math.round(Math.max(+q[1], Math.min(vw - 22, (bb.x + bb.r - view.x) * view.unit + vw / 2 + 12 + actP.cueW))); }
        cue.style.transform = `translate3d(${q[1]}px,${q[2]}px,0)`; cue.classList.toggle("at-line", !!q[3]); cue.classList.add("on");
      }
    }
    for (let i = 0; i < 15; i++) {
      const A = ACT[i], live = n === i + 1;
      if (!live) { if (A.k <= 0 && !A.v && !A.far && roomState[i] !== "is-here") continue; A.in = false; A.down = false; }
      if (touch && A.in && !A.down && i !== 7 && time - A.at > 2.6) A.in = false;
      A.k = A.in ? Math.min(1, A.k + dt / 0.24) : Math.max(0, A.k - dt / 0.5);
      const e = 1 - Math.pow(0.8, dt * 60); A.x += (A.tx - A.x) * e; A.y += (A.ty - A.y) * e;
      ACTS[i](A, sprites[i], io2(A.k), dt, time, live, i);
    }
  }
  function inkTo(sx, sy, start) {
    if (!inkBox || !inkX) return;
    if (inkC.width < 4) { inkC.width = Math.round(inkBox.w * inkBox.d); inkC.height = Math.round(inkBox.h * inkBox.d); }
    const sc = view.unit / U, ux = vw / 2 - view.x * view.unit, uy = vh / 2 - view.y * view.unit, d = inkBox.d;
    const x = ((sx - ux) / sc - inkBox.x) * d, y = ((sy - uy) / sc - inkBox.y) * d, now = performance.now();
    if (start || !inkLast) { inkLast = { x, y, mx: x, my: y, t: now, w: 0.018 * U * d }; return; }
    const dist = Math.hypot(x - inkLast.x, y - inkLast.y); if (dist < 2) return;
    const sp = dist / d / Math.max(4, now - inkLast.t), wT = clamp(0.064 - sp * 0.026, 0.014, 0.064) * U * d;
    const w = inkLast.w + (wT - inkLast.w) * 0.22, mx = (x + inkLast.x) / 2, my = (y + inkLast.y) / 2;
    const nx = -(y - inkLast.y) / dist, ny = (x - inkLast.x) / dist, n0 = inkLast.n || [nx, ny], len = (inkLast.len || 0) + dist / (U * d);
    inkX.lineCap = "round"; inkX.strokeStyle = INK.cobalt;
    for (let j = 0; j < 17; j++) {
      const o = (j / 16 - 0.5) * w, e = Math.abs(j / 8 - 1), o0 = o * (inkLast.w / w);
      if (Math.sin(len * (9 + (j * 5) % 7) + j * 2.4) > 1.75 - e * 1.35 || len < 0.09 * ((j * 7) % 5) * 0.2) continue;
      inkX.lineWidth = w / 16 * (1.7 - e * 0.7); inkX.beginPath(); inkX.moveTo(inkLast.mx + n0[0] * o0, inkLast.my + n0[1] * o0);
      inkX.quadraticCurveTo(inkLast.x + n0[0] * o0, inkLast.y + n0[1] * o0, mx + nx * o, my + ny * o); inkX.stroke();
    }
    inkLast = { x, y, mx, my, t: now, w, n: [nx, ny], len };
    if (!inkAny) { inkAny = true; inkGone = 0; inkOver.classList.add("on"); ACT[5].far = 1; }
  }
  function frame(time) {
    if (!running) return;
    const dt = clamp(time - lastTime, 0.001, 0.1); lastTime = time; lifeT = time;
    let skipped = false;
    const jumped0 = direct > 0 || !!override;
    const ld = leadNow(), tp1 = ld ? ld.p1 : t1At(scrollY) / A.T, tp2 = ld ? ld.p2 : t2At(scrollY) / S.T;
    if (direct > 0 || override) { p1 = tp1; p2 = tp2; if (direct === 2) direct = 0; }
    else if (touch && !filmOn) {
      const a1 = p2 > 0 && tp1 < 1 ? p1 : chase(0, p1, tp1, A.T, 1.25, dt), a2 = p1 < 0.999 && p2 === 0 ? 0 : chase(1, p2, tp2, S.T, 0.9, dt, climbing(p2 * S.T) ? 1.6 : 0);
      if (a1 === tp1 && a2 === tp2 && (Math.abs(tp1 - p1) * A.T > 3.5 || Math.abs(tp2 - p2) * S.T > 3.5)) skipped = true;
      p1 = a1; p2 = a2;
    } else {
      const k = 1 - Math.exp(-dt * (touch ? 9 : 10));
      p1 = follow(p1, tp1, A.T, READ1, k, dt);
      p2 = follow(p2, tp2, S.T, READ2, k, dt);
    }
    const jumped = jumped0 || skipped;
    if (tp2 === 0 && p2 < 0.012) p2 = 0;
    const t1 = p1 * A.T, t2 = p2 * S.T;
    const inTwo = (scrollY >= top2 - 1 && (!touch || p1 >= 0.999 || jumped)) || p2 > 0;
    const below = scrollY >= top2 + len2 + vh - 1;
    const zone = below ? 0 : inTwo ? 2 : 1;
    if (tl1.time() !== t1) tl1.time(t1);
    if (tl2.time() !== t2) tl2.time(t2);
    let dOn = false, dx = 0, dy = 0, dr = 0, dc = ORANGE, da = 1, tone = "paper", worldA = 0;
    if (zone === 1) {
      ci1 = camAt(cam1, t1, ci1, stage.cover, true);
      if (t1 >= A.flood) {
        const c = stage.coverSunCircle(), k = prog(t1, A.flood, A.T), o = stage.coverToScreen(SUN_IN[0], SUN_IN[1], batA), m = smooth(k, 0.3, 0.8);
        dOn = true; dx = lerp(o.x, c.x, m); dy = lerp(o.y, c.y, m);
        dr = k >= 1 ? 1e5 : geo(R0 * 0.5, coverR(c.x, c.y), k);
        tone = "orange";
      } else if (t1 > 0.02 && !override) {
        passDot(t1, time);
        dOn = bat.r > 0.3; dx = bat.x; dy = bat.y; dr = bat.r;
      } else bat.home = null;
      setClass("is-passing", t1 > 0.02);
      setClass("is-rising", t1 > 0.02 && t1 < A.s0 - 0.03);
      const hi = t1 < A.s0 ? -1 : t1 >= A.e + 0.55 ? 5 : Math.min(4, Math.floor((t1 - A.s0) / A.step));
      const onHand = hi >= 0 && hi < 5 && t1 < A.hand(hi) + 1.06 ? hi : -1;
      if (onHand !== last.hand) { last.hand = onHand; if (onHand >= 0) emit("hand", { i: onHand }); }
      setClass("is-relay", t1 >= (L && L.phone ? 0.1 : 0.42));
      if (handList && t1 > 0.04) {
        wantHands(clamp(hi, 0, 4) - (hi >= 1 && t1 < A.hand(clamp(hi, 0, 4)) + 0.2 ? 1 : 0));
        const z0 = cam1[0].v.zoom, z1 = cam1[2].v.zoom;
        stage.detail.mix = smooth((stage.cover.zoom - z0) / (z1 - z0), 0.25, 0.7);
      }
      if (figList) {
        let fi = -1, on = 0, sec = 0;
        if (hi >= 0 && hi < 5) { const h0 = A.hand(hi); fi = hi; on = smooth(t1, h0 + 0.1, h0 + 0.38) * (1 - smooth(t1, hi < 4 ? h0 + 0.98 : A.e - 0.12, hi < 4 ? h0 + 1.12 : A.e)); }
        else if (stage.cover.reveal >= 1.59) { const ph = time / 2.8; fi = Math.floor(ph) % 5; on = Math.pow(Math.sin(Math.PI * (ph % 1)), 2); }
        if (fi !== figAt) { figAt = fi; figT0 = time; }
        sec = time - figT0;
        const f = fi >= 0 ? figList[fi] : null, ok = f && on > 0.002 && stage.hasFigure(fi);
        stage.figure.i = ok ? fi : -1;
        stage.figure.angle = ok ? on * (f.part.maxAngle || 0.04) * clamp(FIG_ACT[fi](sec), -1, 1) : 0;
        if (t1 > 0.04) loadFigures();
      }
      const re = hi === 5;
      if (re !== last.relayEnd) { last.relayEnd = re; if (re) emit("relayEnd", {}); }
    } else if (zone === 2) {
      ci2 = camAt(cam2, t2, ci2, view, false);
      const vt = direct > 0 || override ? 0 : (t2 - lastT2) / dt; lastT2 = t2;
      speed += (vt - speed) * Math.min(1, dt * 12);
      idle = Math.abs(speed) < 0.004 ? idle + dt : 0;
      trailOn = clamp((Math.abs(speed) - 0.03) * 4);
      if (trailOn > 0.02) for (let i = 0; i < 3; i++) dotWas(t2 - speed * 0.04 * (i + 1), TR[i]);
      dotAt(t2); sunAt(t2);
      if (trailOn > 0.02 && !(D.on && D.flood < 0 && !D.screen)) trailOn = 0;
      dOn = D.on; dx = D.sx; dy = D.sy; dr = D.r; dc = D.c; da = D.a;
      const ss = t2 - S.street.s, rf = t2 - S.roof.s;
      if (dOn && !L.phone && rf > 0.4 && rf < 0.8) da *= smooth(dx, L.rail - 6, L.rail + 26);
      worldA = ss < SF ? 1 : 0;
      const posterOn = rf >= 0.8 && ss < SF, roofOn = rf >= 0.36;
      const cellsNow = clamp((W.CH * view.unit) / (L.phone ? 6.5 : 7.5), 10, 84);
      if (Math.abs(cellsNow - stage.halftone.cells) > 0.01) stage.halftone.cells = cellsNow;
      let here = 0;
      const FLIP = CLIMB.full + 0.04;
      const camFloor = t2 >= S.stairs[1].s + FLIP ? 2 : t2 >= S.stairs[0].s + FLIP ? 1 : 0;
      const cs = camFloor < 2 ? t2 - S.stairs[camFloor].s : -1, climbK = cs > 0 ? smooth(cs, 0.03, 0.2) : 0;
      const sinkY = cs > 0 ? (L.floorY(camFloor) - view.y) * view.unit + vh / 2 : 0;
      const footY = vh - (L.phone ? 128 : L.foot);
      const sinkK = cs > 0 ? Math.min(1 - smooth(cs, CLIMB.turn + 0.04, CLIMB.top - 0.06), 1 - smooth(sinkY, footY - (L.phone ? 56 : 110), footY + 6)) : 1;
      const proof = rf > 0 ? smooth(rf, 0.45, 0.75) : 0;
      if (camFloor !== last.lookF) { last.lookF = camFloor; Object.assign(stage.look, FLOOR_LOOK[camFloor]); }
      const pk = rf > 0 ? io2(L.grid ? prog(rf, 0.46, 0.8) : prog(rf, 0.62, 1.02)) : 0;
      if (pk !== last.pk) {
        last.pk = pk;
        for (let i = 0; i < 15; i++) {
          const s = sprites[i], c = L.cells[i], g = L.grid && L.grid[i], bb3 = (manifest.rooms[i].bbox || [0, 0, 1, 0.88])[3];
          if (g) { const q = i === 14 ? pk : 1; s.w = lerp(c.w, g.w, q); s.h = lerp(c.h, g.h, q); s.x = lerp(c.x, g.x, q); s.y = lerp(c.y, g.y, q); }
          else { const z = 1 + (L.phone ? 0 : 0.24) * pk; s.w = c.w * z; s.h = c.h * z; s.x = c.cx - s.w / 2; s.y = c.y + bb3 * c.h - bb3 * s.h; }
        }
      }
      setClass("is-sheet", !!L.grid && rf >= 0.48 && ss < SF);
      let tour = -1;
      if (posterOn && rf >= 1.12 && !goHover && !goFocus && Math.abs(speed) < 0.02) { tourT += dt; tour = Math.floor(tourT / 1.3) % 15; } else tourT = 0;
      if (tour !== last.tour) { if (last.tour >= 0) { gos[last.tour].classList.remove("is-tour"); sprites[last.tour].fx.light = 0; } last.tour = tour; if (tour >= 0) gos[tour].classList.add("is-tour"); }
      if (tour >= 0) { sprites[tour].fx.light = 0.55; sprites[tour].fx.sweep = ((tourT / 1.3) % 1) * 2.4 - 0.5; }
      for (let i = 0; i < 15; i++) {
        const r = S.rooms[i], s = sprites[i], c = L.cells[i];
        r.id = ROOMS[i].id;
        const onStair = r.n === 5 || r.n === 10;
        const leave = onStair ? S.stairs[r.n / 5 - 1].s + CLIMB.full : i < 14 ? goes(S.rooms[i + 1]) : S.roof.s + 0.05;
        const come = comes(r);
        const st = t2 < come ? "is-ahead" : t2 < leave ? "is-here" : "is-past";
        if (st === "is-here") here = r.n;
        const nx = st === "is-ahead" && (r.n === 1 ? t2 >= 1.0 : r.n === 6 || r.n === 11 ? t2 >= r.s + (L.phone ? -0.1 : 0.16) : t2 >= r.s + 0.04);
        if (nx !== nextState[i]) { nextState[i] = nx; rooms[i].classList.toggle("is-next", nx); }
        const soon = st === "is-ahead" && !nx && i > 0 && r.floor === S.rooms[i - 1].floor && t2 >= S.rooms[i - 1].a + 0.1;
        if (soon !== soonState[i]) { soonState[i] = soon; rooms[i].classList.toggle("is-soon", soon); }
        if (st !== roomState[i]) { if (roomState[i]) rooms[i].classList.remove(roomState[i]); rooms[i].classList.add(st); roomState[i] = st; }
        const mOn = !r.o && st === "is-here" && t2 >= r.a + (touch ? 0.06 : -0.1) && !(onStair && t2 > S.stairs[r.n / 5 - 1].s + 0.1);
        if (mOn !== mastState[i]) { mastState[i] = mOn; masts[i].classList.toggle("is-here", mOn); }
        let b = smooth(t2, r.a - 0.11, r.bEnd + 0.04), lit = smooth(t2, r.a - 0.15, r.a - 0.09);
        if (r.floor === 1) { const pre = 0.5 * smooth(t2, r.a - 0.11, r.a - 0.02); b = pre + (1 - pre) * b; }
        if (r.n < 15) b *= onStair ? 1 - smooth(t2, leave + 0.02, leave + 0.1) : 1 - smooth(t2, r.e + 0.12, r.e + 0.3);
        if (proof > 0) { const f = r.floor, rw = Math.floor(i / 3) * 0.04, back = L.grid ? (i === 14 ? 1 : smooth(rf, 0.9 + rw, 1.04 + rw)) : smooth(rf, 0.86 + (2 - f) * 0.11, 1.04 + (2 - f) * 0.11); b = L.grid && i === 14 ? 1 : b * (1 - proof) + back; lit = 1;
          const tg = posterOn && posterLive && goHover && goHover !== r.n ? 1 : 0;
          if (goInk[i] !== tg) { goInk[i] += (tg - goInk[i]) * 0.14; if (Math.abs(tg - goInk[i]) < 0.004) goInk[i] = tg; }
        }
        b = clamp(b);
        if (jumped || proof > 0 || b <= shown[i]) shown[i] = b; else shown[i] = Math.min(b, shown[i] + dt / (touch ? 0.7 : 0.32));
        s.built = shown[i]; s.lit = lit; s.fade = proof > 0 ? worldA * (1 - 0.28 * goInk[i]) : r.floor === camFloor ? worldA * sinkK : worldA;
        const awayT = proof > 0 ? 0 : st === "is-here" ? 1 - smooth(t2, r.a - 0.2, r.bEnd + 0.06) : st === "is-past" ? smooth(t2, leave - 0.04, leave + 0.26) : 1;
        if (jumped || proof > 0) awayS[i] = awayT; else awayS[i] += clamp(awayT - awayS[i], -dt / 0.5, dt / 0.6);
        s.away = awayS[i];
        if (pk === 0) {
          const z = 1 - 0.055 * io2(awayS[i]);
          if (z !== zoomS[i]) { zoomS[i] = z; const bb3 = (manifest.rooms[i].bbox || [0, 0, 1, 0.88])[3]; s.w = c.w * z; s.h = c.h * z; s.x = c.cx - s.w / 2; s.y = c.y + bb3 * c.h - bb3 * s.h; }
        } else zoomS[i] = -1;
        const evOn = proof > 0 || (st === "is-here" && shown[i] > 0.7);
        const going = proof <= 0 && st === "is-past" && shown[i] > 0.01;
        evK[i] = evOn ? (jumped && proof > 0 ? 1 : Math.min(1, evK[i] + dt / 2.8)) : going ? evK[i] : 0;
        const ev2On = proof <= 0 && st === "is-here" && shown[i] > 0.1;
        evJ[i] = proof > 0 ? 1 : ev2On ? Math.min(1, evJ[i] + dt / EV_SEC[s.fx.kind]) : going ? Math.max(evJ[i], 0.999) : 0;
        if (s.fx.kind) s.fx.k = s.fx.kind === 1 ? evJ[i] : io2(evJ[i]);
        const lt = st === "is-here" ? shown[i] : 0;
        s.light = proof > 0 ? 0.5 : lt * (0.62 + 0.9 * Math.max(0, 1 - evJ0[i] * 1.6) + 0.1 * Math.sin(time * 0.9 + i));
        evJ0[i] = ev2On ? Math.min(1, evJ0[i] + dt / 1.4) : 0;
        if (r.id === "patina") s.fx.aged = proof > 0 ? 0 : 1 - io2(Math.min(1, evK[i] * 1.8));
        else if (r.id === "verdant") s.fx.raw = proof > 0 ? 0 : 1 - io2(Math.min(1, evK[i] * 2.6));
        else if (r.id === "atmosphere" && proof <= 0) { const ak = io2(ACT[i].k); s.fx.light = 0.8 * Math.min(1, evK[i] * 2.5) + 0.35 * ak; s.fx.sweep = lerp(((time * 0.17) % 1) * 2.9 - 0.6, ACT[i].x * ASP * 0.82 + ACT[i].y * 0.57, ak); }
        const left = (c.x - view.x) * view.unit + vw / 2, right = left + c.w * view.unit, topY = (c.y - view.y) * view.unit + vh / 2, bot = topY + c.h * view.unit;
        const gap = Math.max(0, left - vw, -right, topY - vh, -bot) / view.unit;
        const up = smooth(rf, 0.28, 0.5);
        s.ink = up >= 1 ? 1 : Math.max(r.floor === camFloor ? 1 - smooth(gap, 0.55, 1.2) : r.floor === camFloor + 1 ? climbK * (1 - smooth(gap, 0.1, 0.5)) : 0, up);
        if (r.floor === camFloor) s.ink *= sinkK;
        else if (climbK > 0 && !L.phone && r.floor === camFloor + 1) {
          const bb = manifest.rooms[i].bbox || [0, 0, 1, 0.88], rh = (bb[3] - bb[1]) * c.h * view.unit; s.ink *= smooth(topY + bb[1] * c.h * view.unit, L.bar - 0.22 * rh, L.bar + 0.04 * rh);
        }
        if (rf > 0 && i < 14) {
          if (L.grid) { const rw = Math.floor(i / 3) * 0.035; s.ink = Math.max(rf < 0.46 ? s.ink * (1 - smooth(rf, 0.1, 0.3)) : 0, smooth(rf, 0.47 + rw, 0.6 + rw)); }
          else if (r.floor < 2) s.ink *= 1 - smooth((L.floorY(r.floor) - view.y) * view.unit + vh / 2, vh - 84, vh - 16);
        }
        if (proof <= 0 && up < 1) { const mine = st === "is-ahead" ? smooth(t2, r.s + 0.04, r.a - 0.02) : st === "is-past" ? 1 - smooth(t2, r.e, r.e + 0.3) : 1; s.ink *= lerp(lerp(0.82, 1, mine), 1, up); }
        if (st !== "is-here" && proof <= 0 && up <= 0) s.lit *= smooth(clamp((Math.min(right, vw) - Math.max(left, L.rail)) / (c.w * view.unit)), 0.5, 0.85);
      }
      const sc = scenes.frame(t2, { x: +(vw / 2 - view.x * view.unit).toFixed(2), y: +(vh / 2 - view.y * view.unit).toFixed(2), s: +(view.unit / U).toFixed(5) }, (n) => stage.spriteRect(ROOMS[n - 1].id, rcT), (n) => ACT[n - 1], time);
      if (sc && sc.umb && sc.umb.k > 0 && D.flood < 0) { const k = io2(sc.umb.k), u = sc.umb; dx = lerp(u.x, dx, k); dy = lerp(u.y, dy, k) - 0.1 * vh * Math.sin(Math.PI * k); dr = lerp(u.r, dr, k); D.rx = D.ry = 0; da = 1; dOn = true; trailOn = 0; }
      else if (sc && dOn && D.flood < 0 && sc.inside(dx, dy)) { dOn = false; trailOn = 0; }
      if (upQ.length && ((here > 0 && tex[here - 1].lo === 1) || posterOn)) upNext();
      {
        const can = here > 0 && !posterOn && !roofOn && !onStairHere(here, t2) && shown[here - 1] > 0.97 && Math.abs(speed) < 0.05 && !override;
        if (hold.on && (!can || hold.n !== here) && !hold.back && !hold.fly) { hold.on = false; hold.k = 0; }
        const c = here ? stage.spriteSun(ROOMS[here - 1].id, sunPt) : null;
        const hx0 = hold.x, hy0 = hold.y;
        if (hold.fly) {
          const f = hold.fly, fl = (L.floorY(ROOMS[hold.n - 1].floor) - view.y) * view.unit + vh / 2 - hold.r;
          f.t += dt; f.vy += 3400 * dt; hold.x += f.vx * dt; hold.y += f.vy * dt; f.sq = Math.max(0, f.sq - dt * 7);
          if (hold.y > fl && f.vy > 0) { hold.y = fl; if (f.b++ < 1 && f.vy > 420) { f.vy *= -0.36; f.vx *= 0.7; f.sq = 1; } else f.end = true; }
          hold.r += (R0 * 1.2 - hold.r) * Math.min(1, dt * 10);
          stage.lamp.hold = Math.round(Math.max(0, 1 - f.t / 0.3) * 100) / 100;
          if (f.end || f.t > 1.2 || hold.x < -80 || hold.x > vw + 80) { hold.fly = null; hold.on = false; hold.k = 0; stage.lamp.hold = 0; }
        } else if (c && (hold.on || hold.k > 0)) {
          hold.hx = c.x; hold.hy = c.y;
          if (hold.back) { hold.tx = c.x; hold.ty = c.y; }
          const e = 1 - Math.pow(hold.back ? 0.82 : 0.6, dt * 60);
          hold.x += (hold.tx - hold.x) * e; hold.y += (hold.ty - hold.y) * e;
          hold.k = hold.back ? Math.max(0, hold.k - dt / 0.32) : Math.min(1, hold.k + dt / 0.18);
          if (hold.back && hold.k <= 0) { hold.on = false; hold.back = false; }
          hold.r = lerp(c.r, Math.max(R0 * 1.5, c.r * 0.62), io2(hold.k)) * (hold.back ? 1 : 1 + 0.16 * Math.sin(Math.PI * hold.k));
          stage.lamp.id = ROOMS[here - 1].id; stage.lamp.x = hold.x; stage.lamp.y = hold.y; stage.lamp.hold = Math.round(hold.k * 100) / 100;
        } else if (stage.lamp.hold) stage.lamp.hold = 0;
        let hk = "";
        if (hold.fly || (hold.k > 0 && c)) {
          const sv = Math.hypot(hold.x - hx0, hold.y - hy0) / dt, st = hold.fly && hold.fly.sq > 0 ? 0 : clamp((sv - 240) / 3600, 0, 0.3), sq = hold.fly ? hold.fly.sq * 0.32 : 0;
          const ang = st > 0.01 ? Math.atan2(hold.y - hy0, hold.x - hx0) : 0, k0 = hold.r / 50;
          hk = `translate3d(${(hold.x - 50).toFixed(1)}px,${(hold.y - 50 + sq * hold.r).toFixed(1)}px,0) rotate(${ang.toFixed(3)}rad) scale(${(k0 * (1 + st + sq)).toFixed(4)},${(k0 * (1 - 0.55 * st - sq)).toFixed(4)})`;
        }
        if (hk !== hold.key) { hold.key = hk; heldDot.style.transform = hk; heldDot.style.opacity = hk ? "1" : "0"; }
        const gk = can && c && !S.rooms[here - 1].o && !(touch && /^Drag/.test(CUE[ROOMS[here - 1].id][1])) ? `${Math.round(c.x)}|${Math.round(c.y)}|${Math.round(Math.max(22, c.r + 6))}` : "";
        if (gk !== hold.gkey) { hold.gkey = gk; if (!gk) grab.style.display = "none"; else { const q = gk.split("|"); grab.style.display = "block"; grab.style.width = grab.style.height = 2 * q[2] + "px"; grab.style.transform = `translate3d(${q[0] - q[2]}px,${q[1] - q[2]}px,0)`; } }
        setClass("is-holding", hold.on && !hold.back && !hold.fly);
        {
          const s = here ? sprites[here - 1] : null; let bx = 0, by = 0;
          if (s && c && can && !hold.on && !touch && ptr.on) {
            const ddx = ptr.x - c.x, ddy = ptr.y - c.y, dd = Math.hypot(ddx, ddy), reach = c.r * 2.6 + 34;
            if (dd < reach && dd > 1) { const m = Math.pow(1 - dd / reach, 1.4) * Math.min(1, dd / (c.r * 0.7)) * 0.5 * s.sunR * (1 + 0.12 * Math.sin(time * 5.2)); bx = (ddx / dd) * m; by = (ddy / dd) * m; }
          }
          if (bulgeAt >= 0 && bulgeAt !== here - 1) { sprites[bulgeAt].bulge[0] = sprites[bulgeAt].bulge[1] = 0; bulgeAt = -1; }
          if (s) {
            const e = 1 - Math.pow(0.84, dt * 60); s.bulge[0] += (bx - s.bulge[0]) * e; s.bulge[1] += (by - s.bulge[1]) * e;
            if (Math.abs(s.bulge[0]) + Math.abs(s.bulge[1]) < 1e-4) s.bulge[0] = s.bulge[1] = 0; else bulgeAt = here - 1;
          }
        }
        actFrame(dt, time, can && !hold.on && !filmOn && (!S.rooms[here - 1].o || (sc && sc.live)) ? here : 0);
      }
      if (here !== last.here) { last.here = here; if (here) streamHi(here, false); if (here >= 12) primeStreet(); }
      if (here && here !== last.said && tp2 * S.T >= S.rooms[0].s + 0.1) { last.said = here; emit("room", { n: here, id: ROOMS[here - 1].id, floor: ROOMS[here - 1].floor }); }
      else if (!here) last.said = 0;
      let floor = 0, chapter = null;
      if (t2 >= S.roof.s + 0.42) floor = "roof"; else floor = t2 >= S.stairs[1].s + CLIMB.turn ? 2 : t2 >= S.stairs[0].s + CLIMB.turn ? 1 : 0;
      if (t2 < 0.5) chapter = "enter"; else if (t2 < 1.0) chapter = "f0";
      if (t2 < 1.3) tone = t2 < 0.46 || (D.wipe > 0 && D.wipe < 0.9) ? "orange" : "indigo";
      for (let i = 0; i < 2; i++) { const s = t2 - S.stairs[i].s; if (s >= CLIMB.top && s < CLIMB.small) tone = i ? "cobalt" : "terra"; if (s >= CLIMB.full - 0.02 && s < CLIMB.shrink + 0.04) chapter = i ? "f2" : "f1"; }
      if (ss >= 0.08 && ss < 0.5) tone = "orange";
      if (floor !== last.floor) { last.floor = floor; emit("floor", { floor }); }
      if (chapter !== last.chapter) { last.chapter = chapter; if (chapter) emit("chapter", { key: chapter }); }
      if (!posterOn || rf < 1.08) { if (posterLive) { posterLive = false; setClass("poster-live", false); } posterAt = null; }
      if (posterOn !== last.poster) { last.poster = posterOn; roomLinks.forEach((a) => { if (posterOn) a.setAttribute("tabindex", "-1"); else a.removeAttribute("tabindex"); }); if (posterOn) { emit("poster", {}); streamTo(15); streamHi(15, true); for (let k = 1; k <= 15; k++) loadTex(k, "lo").then((ok) => ok && loadDepth(k)); primeStreet(); if (el.streetImg && el.streetImg.decode) el.streetImg.decode().catch(() => {}); } }
      const streetOn = ss >= 0.4;
      setClass("street-live", ss >= 0.86);
      stage.life.gain = clamp(U / view.unit, 1, 3.2);
      if (streetOn !== last.street) { last.street = streetOn; if (streetOn) emit("street", {}); }
      setClass("is-poster", posterOn); setClass("is-set", posterOn && rf >= 1.0); setClass("is-roof", roofOn && !posterOn); setClass("is-street", ss >= SF);
      setClass("is-rooms", t2 >= 1.0 && !roofOn); setClass("here-15", here === 15 && !roofOn);
      setClass("is-wiping", D.on && D.flood >= 0); setClass("is-flooded", D.on && D.flood >= 0.999);
      let onStairNow = t2 >= 1.0 && t2 < S.rooms[0].s + 0.3;
      for (let i = 0; i < 2; i++) { const s = t2 - S.stairs[i].s; if (s >= 0.08 && s < CLIMB.d + 0.16) onStairNow = true; }
      if (L.phone && rf >= 0.08) onStairNow = true;
      setClass("is-stair", onStairNow);
      let capI = -1;
      for (let i = 0; i < 2; i++) { const s = t2 - S.stairs[i].s; if (s >= 0.1 && s < CLIMB.full - 0.03) capI = i; }
      if (rf >= 0.08 && rf < (L.grid ? 0.52 : 0.84)) capI = 2;
      if (capI !== last.stairCap) { last.stairCap = capI; if (capI >= 0) { stairCap.firstChild.textContent = STAIR_CAP[capI][0]; stairCap.lastChild.textContent = STAIR_CAP[capI][1]; } stairCap.classList.toggle("on", capI >= 0); setClass("cap-stair", capI >= 0); }
      let liftOn = capI === 0 || capI === 1;
      for (let i = 0; i < 2 && !liftOn; i++) { const s = t2 - S.stairs[i].s; liftOn = s >= CLIMB.small && s < CLIMB.d + 0.2; }
      setClass("lift-on", liftOn);
      const onSection = t2 >= 1.0 && rf < 1.0;
      if (onSection || last.lowAny) {
        last.lowAny = false;
        floorEls.forEach((fe, f) => {
          const sy = (L.floorY(f) - view.y) * view.unit + vh / 2, off = onSection && (sy < L.bar + 16 || sy > vh - (capI >= 0 ? (L.phone ? 214 : 164) : L.phone ? 172 : 84));
          if (off) last.lowAny = true;
          if (fe._off !== off) { fe._off = off; fe.classList.toggle("is-off", off); }
        });
      }
      if (onSection || last.datumHid) {
        let any = false;
        datums.forEach((d) => {
          const i = +d.dataset.level, sy = ((i < 3 ? L.floorY(i) : L.roofY) - view.y) * view.unit + vh / 2;
          const wx = d.dataset.side === "right" ? W.XR + 0.03 : -0.03, sx = (wx - view.x) * view.unit + vw / 2, wd = d._w || (d._w = d.offsetWidth), x0 = d.dataset.side === "right" ? sx : sx - wd;
          const hide = onSection && (sy < L.bar + 40 || sy > vh - L.foot - 8 || x0 < L.rail + 6 || x0 + wd > vw - 6);
          if (hide) any = true;
          if (d._hid !== hide) { d._hid = hide; d.style.visibility = hide ? "hidden" : ""; }
        });
        last.datumHid = any;
      }
      if (lineEls) {
        const o = lineEls;
        setLine("gr", o.ground, t2 >= 0.98); setLine("grl", o.groundL, t2 >= 0.98); setLine("grr", o.groundR, t2 >= 0.98); setLine("ha", o.hatch, t2 >= 0.98);
        setLine("tl", o.towerL, t2 >= 1.02); setLine("dr", o.door, t2 >= 1.02);
        setLine("tr", o.towerR, t2 >= S.rooms[3].a); setLine("rf", o.roof, t2 >= S.roof.s + 0.2); setLine("rft", o.roofT, t2 >= S.roof.s + 0.2);
        for (let f = 1; f < 3; f++) { const a = S.stairs[f - 1].s; setScale("fl" + f, o.floors[f], t2 >= a + CLIMB.full ? 1 : 0.3 * smooth(t2, a + CLIMB.turn - 0.06, a + CLIMB.top - 0.04)); }
        for (const w of o.walls) { const n = w.f === 1 ? 9 - w.c : w.f * 5 + w.c + 2; setLine("w" + w.f + w.c, w.el, t2 >= S.rooms[n - 1].s + 0.12 && (w.f === camFloor || rf >= 0.3)); }
        for (let i = 0; i < 3; i++) { const s = i < 2 ? S.stairs[i].s : S.roof.s; setDash("st" + i, o.stairs[i], i < 2 ? 0.5 * prog(t2, s + 0.02, s + CLIMB.hop + 0.12) + 0.5 * prog(t2, s + CLIMB.turn - 0.14, s + CLIMB.turn + 0.14) : prog(t2, s + 0.04, s + 0.4)); }
        if (o.clip) {
          const open = smooth(rf, 0.3, 0.6), sc = view.unit / U, ty0 = vh / 2 - view.y * view.unit;
          let capK = 0;
          if (L.phone) { for (let i = 0; i < 2; i++) { const s = t2 - S.stairs[i].s; if (s > 0.04 && s < CLIMB.full) capK = smooth(s, 0.04, 0.12); } if (rf > 0.04 && rf < 0.9) capK = smooth(rf, 0.04, 0.12); }
          const cTop = lerp(L.bar + 4, -40, smooth(rf, 0.92, 1.0)), cBot = lerp(lerp(vh - (L.phone ? 46 : 50), vh + 40, L.phone ? 0 : open), vh - 124, capK);
          const key = ((cTop - ty0) / sc).toFixed(1) + "|" + ((cBot - cTop) / sc).toFixed(1);
          if (key !== last.clipLn) { last.clipLn = key; const p = key.split("|"); o.clip.setAttribute("y", p[0]); o.clip.setAttribute("height", p[1]); }
        }
      }
    } else {
      tone = "paper";
    }
    if (zone !== 1 && last.zone === 1) { setClass("is-relay", false); setClass("is-passing", false); setClass("is-rising", false); }
    if (zone !== 2 && last.zone === 2) { last.said = 0; actFrame(dt, time, 0); hold.fly = null; hold.on = false; hold.k = 0; hold.back = false; stage.lamp.hold = 0; heldDot.style.opacity = "0"; hold.key = ""; grab.style.display = "none"; hold.gkey = ""; setClass("is-holding", false); setClass("is-sheet", false); setClass("street-live", false); stage.life.gain = 1; setClass("here-15", false); setClass("is-rooms", false); setClass("is-stair", false); setClass("is-roof", false); setClass("is-poster", false); setClass("is-street", false); setClass("is-wiping", false); setClass("is-flooded", false); last.stairCap = -1; stairCap.classList.remove("on"); setClass("cap-stair", false); }
    if (override) { dOn = true; dx = override.x; dy = override.y; dr = override.r; dc = override.c; da = 1; tone = override.tone || "orange"; }
    let railTone = tone;
    if (tone !== "paper" && L && L.rail) {
      const rc = (x, y, r) => Math.max(Math.hypot(x, y), Math.hypot(L.rail - x, y), Math.hypot(x, vh - y), Math.hypot(L.rail - x, vh - y)) <= r;
      if (!((dOn && da >= 0.99 && rc(dx, dy, dr)) || (zone === 2 && !override && SUN.on && rc(SUN.x, SUN.y, SUN.r)))) railTone = "paper";
    }
    const under = tone;
    if (tone !== "paper") {
      const bx = L ? L.rail + 18 : 18, covers = (x, y, r) => Math.max(Math.hypot(x - bx, y - 10), Math.hypot(vw - 18 - x, y - 10)) <= r;
      if (!((dOn && da >= 0.99 && covers(dx, dy, dr)) || (zone === 2 && !override && SUN.on && covers(SUN.x, SUN.y, SUN.r)))) tone = "paper";
    }
    const pic = zone === 2 && !override ? scenes.now : null, dark = pic && pic.tone !== "paper";
    if (dark && pic.full) tone = railTone = pic.tone;
    if (!probing) {
      const two = zone === 2 && !override && D.wipe > 0 && D.wipe < 0.9;
      if (two || (dark && !pic.full) || (tone === "paper" && under !== "paper" && under !== "orange" && dOn && da >= 0.99)) {
        if (!barAt) barAt = (dark && el.hudLevel ? barEls.concat(el.hudLevel) : barEls).map((e) => { const b = e.getBoundingClientRect(); const f = e.matches(".bar-cta,.bar-take") ? 0.5 : 0; return { e, x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width * f, h: b.height * f, on: false }; });
        const x = two ? vw / 2 : dx, y = two ? vh / 2 : dy, r = two ? D.wipe * (Math.hypot(vw, vh) / 2 + 2) : dr;
        const at = dark ? pic.inside : (px, py) => Math.hypot(px - x, py - y) <= r;
        for (const p of barAt) { const on = p.w ? at(p.x - p.w, p.y) && at(p.x + p.w, p.y) && at(p.x, p.y - p.h) && at(p.x, p.y + p.h) : at(p.x, p.y); if (on !== p.on) { p.on = on; if (on) p.e.setAttribute("data-tone", dark ? pic.tone : two ? "indigo" : under); else p.e.removeAttribute("data-tone"); } }
      } else if (barAt) { barAt.forEach((p) => p.e.removeAttribute("data-tone")); barAt = null; }
      setClass("scene-foot", !!pic);
    }
    if (zone !== 2 || override) trailOn = 0;
    const blend = zone === 2 && !override && D.blend ? "darken" : "";
    if (blend !== last.blend) { last.blend = blend; el.dot.style.mixBlendMode = blend; ink1.style.visibility = blend && "visible"; }
    drawDot(dOn && zone !== 0 || !!override, dx, dy, dr, dc, da, zone === 2 && !override ? D.w : 0, D.c2, D.wx2 || 0, D.wy2 || 0, zone === 2 && !override ? D.rx : 0, D.ry);
    if (blend) { const k = last.clip + last.dotA; if (k !== last.ink1) { last.ink1 = k; ink1.style.clipPath = last.clip; ink1.style.webkitClipPath = last.clip; ink1.style.opacity = last.dotA; } }
    {
      let on = "";
      if (!override || override.land) {
        if (zone === 1) on = t1 >= A.flood ? "enter" : "";
        else if (zone === 2) {
          on = t2 < 0.46 ? "enter" : t2 < 0.58 ? "enter f0" : t2 < 1.3 ? "f0" : "";
          for (let i = 0; i < 2; i++) { const s = t2 - S.stairs[i].s; if (s >= CLIMB.top && s < CLIMB.small) on = "f" + (i + 1); }
        }
      }
      if (on !== last.cards) { last.cards = on; cards.forEach((c) => c.classList.toggle("on", on.split(" ").includes(c.dataset.card))); }
      const wr = on === "enter f0" ? D.wipe * (Math.hypot(vw, vh) / 2 + 2) : 0, cw = wr ? `circle(${wr.toFixed(1)}px at 50% 50%)` : "";
      const mute = on && (wr || dr) < 0.3 * Math.hypot(vw, vh) ? on.split(" ").pop() : "";
      if (mute !== last.cardM) { last.cardM = mute; cards.forEach((c) => c.classList.toggle("is-mute", c.dataset.card === mute)); }
      if (cw !== last.cardW && cardF0) { last.cardW = cw; cardF0.style.clipPath = cw; cardF0.style.webkitClipPath = cw; cardF0.style.backgroundColor = cw ? INK.indigo : ""; }
    }
    for (let i = 0; i < 3; i++) {
      const tr = trail[i]; let key = "";
      if (trailOn > 0.02 && TR[i].on) { const r = R0 * (0.62 - i * 0.15); key = `translate3d(${(TR[i].x - r).toFixed(1)}px,${(TR[i].y - 2 * r).toFixed(1)}px,0) scale(${(r / 10).toFixed(3)})|${(trailOn * (0.5 - i * 0.13)).toFixed(2)}`; }
      if (key !== tr.key) { tr.key = key; if (!key) tr.el.style.opacity = "0"; else { const p = key.split("|"); tr.el.style.transform = p[0]; tr.el.style.opacity = p[1]; } }
    }
    const mode = zone === 1 ? "cover" : zone === 2 && worldA > 0 ? "world" : "off";
    if (mode !== last.mode) {
      last.mode = mode; stage.mode = mode;
      el.canvas.style.visibility = mode === "off" ? "hidden" : "visible";
      el.over.style.pointerEvents = mode === "world" ? "" : "none";
    }
    if (zone === 2 && !cardsInked) inkCards();
    if (zone !== last.zone) { last.zone = zone; el.under.style.visibility = zone === 2 ? "visible" : "hidden"; setClass("in-building", zone === 2); setClass("in-cover", zone === 1); if (zone === 0) emit("leave", {}); }
    if (zone === 2) {
      const s = view.unit / U, tx = vw / 2 - view.x * view.unit, ty = vh / 2 - view.y * view.unit;
      const tf = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${s.toFixed(5)})`;
      const cvx = jumped || lastTx === null ? 0 : (lastTx - tx) / dt / 2600, cvy = jumped || lastTx === null ? 0 : (lastTy - ty) / dt / 2600;
      lastTx = tx; lastTy = ty;
      camV.x += (clamp(cvx, -1, 1) - camV.x) * Math.min(1, dt * 10); camV.y += (clamp(cvy, -1, 1) - camV.y) * Math.min(1, dt * 10);
      stage.life.vx = Math.abs(camV.x) < 0.004 ? 0 : camV.x; stage.life.vy = Math.abs(camV.y) < 0.004 ? 0 : camV.y;
      const k8 = 1 - Math.pow(0.92, dt * 60);
      par.x += (stage.mouse.x + stage.drift.x - par.x) * k8; par.y += (stage.mouse.y + stage.drift.y - par.y) * k8;
      const tfu = `translate3d(${(tx - par.x * 26).toFixed(1)}px,${(ty - par.y * 12).toFixed(1)}px,0) scale(${s.toFixed(5)})`;
      if (tf !== last.over) { last.over = tf; el.over.style.transform = tf; inkIn.style.transform = tf; }
      if (tfu !== last.underT) { last.underT = tfu; underWorld.style.transform = tfu; }
      const sr = s.toFixed(3);
      if (sr !== last.s) { last.s = sr; el.over.style.setProperty("--s", sr); }
      if (worldA !== last.worldA) { last.worldA = worldA; const o = worldA >= 1 ? "" : worldA.toFixed(3); el.over.style.opacity = o; underWorld.style.opacity = o; }
      if (SUN.on !== last.sunOn) { last.sunOn = SUN.on; sunEl.style.visibility = SUN.on ? "visible" : "hidden"; }
      if (SUN.on) {
        const st = `translate3d(${(SUN.x - 500).toFixed(1)}px,${(SUN.y - 500).toFixed(1)}px,0) scale(${(SUN.r / 500).toFixed(5)})`;
        if (st !== last.sun) { last.sun = st; sunEl.style.transform = st; }
        const cut = SUN.cut > 0.0005 ? `inset(-4% -4% ${(SUN.cut * 100).toFixed(2)}% -4%)` : "";
        if (cut !== last.sunCut) { last.sunCut = cut; sunEl.style.clipPath = cut; sunEl.style.webkitClipPath = cut; }
      }
    } else if (last.sunOn) { last.sunOn = false; sunEl.style.visibility = "hidden"; }
    if (tone !== last.tone && !probing) { last.tone = tone; root.style.backgroundColor = tone === "paper" ? "" : INK[tone]; emit("tone", { tone }); last.railTone = null; }
    if (tone !== "paper") railTone = tone;
    if (railTone !== last.railTone && !probing && railEl) { last.railTone = railTone; railEl.setAttribute("data-tone", railTone); }
    if (dirty) {
      dirty = false;
      const best = nearest(ld ? ld.y : scrollY);
      if (best !== last.stop) { last.stop = best; emit("stop", { name: stops[best].name, index: best }); }
    }
    if (!tilt) { const amp = touch ? 0.2 : 0.05; stage.drift.x = Math.sin(time * 0.23) * amp; stage.drift.y = Math.cos(time * 0.17) * amp * 0.7; }
    if (zone !== 2) { stage.life.vx = stage.life.vy = 0; lastTx = null; }
    if (vw < 600 && (window.devicePixelRatio || 1) > 1.5) crispDraw(time, zone === 1 && !override && !jumping && !filmOn && stage.cover.reveal >= 1.59, last.hand == null ? -1 : last.hand);
    stage.render(time);
  }
  let sureT = 0;
  let glide = null, glideTo = -1, jumping = null, jumpTo = -1, jumpWait = null, probing = false;
  let snapping = false, armIdle = null;
  const snapOff = () => {};
  const killGlide = () => { if (glide) { glide.kill(); glide = null; snapOff(false); } glideTo = -1; settling = false; if (direct === 1) direct = 0; };
  function scrollToY(y, seconds = 0.9, ease = "power3.inOut", walk = false) {
    killGlide();
    if (!(seconds > 0)) { window.scrollTo(0, y); scrollY = y; dirty = true; return null; }
    const o = { y: window.scrollY };
    const even = ease === "none" && y <= top2 + len2 && o.y <= top2 + len2, tOf = (v) => (v < top2 ? t1At(v) : A.T + t2At(v)), t0 = even ? tOf(o.y) : 0, t1 = even ? tOf(y) : 0, w = { k: 0 };
    const yOf = (t) => (t < A.T ? y1At(t) : y2At(t - A.T));
    direct = ease === "none" || walk ? 0 : 1;
    snapOff(true);
    let putY = window.scrollY;
    const put = () => {
      const sure = performance.now() < sureT;
      if (!touch && !sure && Math.abs(window.scrollY - putY) > 3) { const yy = window.scrollY; killGlide(); scrollY = yy; dirty = true; if (armIdle) armIdle(); return; }
      window.scrollTo(0, even ? yOf(lerp(t0, t1, w.k)) : o.y); putY = window.scrollY; if (sure) scrollY = putY;
    };
    glide = gsap.to(even ? w : o, { ...(even ? { k: 1 } : { y }), duration: seconds, ease, onUpdate: put, onComplete: () => { glide = null; glideTo = -1; snapOff(false); if (direct === 1) direct = 0; } });
    return glide;
  }
  const indexOf = (name) => stops.findIndex((s) => s.name === name);
  const current = () => (last.stop >= 0 && stops[last.stop] ? stops[last.stop].name : stops.length ? stops[0].name : "cover");
  function nearest(y = window.scrollY) {
    let best = 0, bd = Infinity; for (let i = 0; i < stops.length; i++) { const d = Math.abs(stops[i].y - y); if (d < bd) { bd = d; best = i; } }
    return stops[best].name === "join" && y < joinY - vh * 0.5 && y > sampleY ? best - 1 : best;
  }
  function far(y) { const a = Math.min(y, window.scrollY), b = Math.max(y, window.scrollY); return !!el.sample && b - a > vh * 1.3 && b > sampleY + vh * 0.3 && a < joinY - vh * 1.2; }
  function fullStop(node) {
    try {
      const r = node.getBoundingClientRect(), cs = getComputedStyle(node), c = document.createElement("canvas").getContext("2d"); c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = c.measureText("."), rr = (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2, x = r.left - m.actualBoundingBoxLeft + rr, y = r.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent + rr;
      return rr > 1 && x > 0 && x < vw && y > 0 && y < vh ? { x, y, r: rr } : null;
    } catch (e) { return null; }
  }
  function jumpNow(y) { killGlide(); window.scrollTo(0, y); scrollY = y; dirty = true; direct = 2; frame(lastTime + 0.016); if (ScrollTrigger) ScrollTrigger.update(); }
  function goTo(name, opts = {}) {
    const i = indexOf(name); if (i < 0) return Promise.resolve(false);
    sureT = opts.sure ? performance.now() + 250 : 0;
    if (name === "sample" && sample) sample.want();
    const at = name === "sample" && opts.at > 0 ? opts.at : 0, y = stops[i].y + Math.round(at * sampleLen) + (name === "join" && opts.down || 0), m = /^r(\d\d)$/.exec(name), n = m ? +m[1] : name === "f0" || name === "enter" ? 1 : name === "f1" ? 6 : name === "f2" ? 11 : 0;
    if (opts.instant) {
      if (jumping) { jumping.kill(); jumping = null; override = null; }
      jumpTo = -1; jumpWait = null;
      jumpNow(y);
      if (n) { wantNow = n; loadTex(n, "lo"); streamHi(n, false); } else if (i >= indexOf("poster")) streamTo(15);
      return Promise.resolve(true);
    }
    const from = glideTo >= 0 ? glideTo : nearest();
    if (opts.step || (Math.abs(i - from) <= 1 && !far(y))) {
      return new Promise((res) => { const tw = scrollToY(y, 0.6, "power3.inOut"); glideTo = i; if (tw) tw.eventCallback("onComplete", () => { glide = null; glideTo = -1; snapOff(false); direct = 0; res(true); }); else res(true); });
    }
    if (jumpTo === i && jumpWait) return jumpWait;
    jumpTo = i;
    jumpWait = longJump(i, n, opts.from, y).then((r) => { if (jumpTo === i) { jumpTo = -1; jumpWait = null; } return r; });
    return jumpWait;
  }
  function longJump(i, n, fromEl, y) {
    killGlide();
    if (jumping) jumping.kill();
    let ox = vw / 2, oy = vh / 2;
    if (fromEl && typeof fromEl.x === "number" && typeof fromEl.y === "number" && !fromEl.getBoundingClientRect) { ox = fromEl.x; oy = fromEl.y; }
    else if (fromEl && fromEl.getBoundingClientRect) { const r = fromEl.getBoundingClientRect(); if (r.width || r.height) { ox = r.left + r.width / 2; oy = r.top + r.height / 2; } }
    override = { x: ox, y: oy, r: 1, c: ORANGE.slice(), tone: "orange" };
    emit("jump", { on: true, to: stops[i].name });
    return new Promise((res) => {
      const done = () => { override = null; jumping = null; emit("jump", { on: false, to: stops[i].name }); res(true); };
      jumping = gsap.timeline({ onInterrupt: () => { override = null; emit("jump", { on: false, to: stops[i].name }); } });
      jumping.to(override, { r: coverR(ox, oy), duration: 0.35, ease: "power2.in" });
      jumping.add(() => {
        jumping.pause();
        override.r = 1e5;
        jumpNow(y);
        (n ? awaitLo(n) : stops[i].name === "sample" && sample ? sample.ready(1000) : Promise.resolve()).then(() => {
          if (!override) return;
          if (n) streamHi(n, false);
          const keep = override; keep.land = true; override = null; direct = 2; probing = true; frame(lastTime + 0.016); probing = false; override = keep;
          const name = stops[i].name, tg = { x: ox, y: oy, r: 0 };
          let floodTo = null;
          if (last.zone === 2 && D.on && D.flood >= 0.999) floodTo = D.c.slice();
          else if (last.zone === 2 && D.on) { tg.x = D.sx; tg.y = D.sy; tg.r = D.r; }
          else if (last.zone === 2 && SUN.on) { tg.x = SUN.x; tg.y = SUN.y; tg.r = SUN.r; }
          else if (last.zone === 2 && scenes.now) { const c = scenes.now.sun; if (c) { tg.x = c.x; tg.y = c.y; tg.r = c.r; } else { tg.x = vw / 2; tg.y = vh / 2; } }
          else if (last.zone === 2 && n && !last.street) { const c = stage.spriteSun(ROOMS[n - 1].id); if (c) { tg.x = c.x; tg.y = c.y; tg.r = c.r; } }
          else if (last.zone === 0 && (name === "join" || name === "sample") && y === stops[i].y) { const s = name === "join" ? $("#tpTabs [aria-selected=true] .stop") : $("h2 .stop", el.sample), c = s && fullStop(s); if (c) { tg.x = c.x; tg.y = c.y; tg.r = c.r; } }
          else if (name === "street") { tg.x = streetCircle.x; tg.y = streetCircle.y; tg.r = streetCircle.r; }
          else if (last.zone === 1) { const c = stage.coverSunCircle(); if (c.x > -c.r && c.x < vw + c.r && c.y > -c.r && c.y < vh + c.r) { tg.x = c.x; tg.y = c.y; tg.r = c.r; } }
          if (floodTo) gsap.to(override.c, { 0: floodTo[0], 1: floodTo[1], 2: floodTo[2], duration: 0.3, ease: "power1.inOut", onComplete: done });
          else {
            override.r = coverR(tg.x, tg.y); override.x = tg.x; override.y = tg.y; override.tone = null;
            const o = override, r0 = o.r, r1 = Math.max(0.5, tg.r), k = { v: 0 };
            jumping = gsap.to(k, { v: 1, duration: 0.45, ease: "power2.inOut", onUpdate: () => { o.r = geo(r0, r1, k.v); }, onComplete: done });
          }
          dirty = true; frame(lastTime + 0.001);
        });
      });
    });
  }
  const offs = [];
  const listen = (target, type, fn, o) => { target.addEventListener(type, fn, o); offs.push(() => target.removeEventListener(type, fn, o)); };
  let userDir = 0, handY = -1;
  listen(window, "scroll", () => {
    const y = window.scrollY;
    if (glide || override || snapping) handY = -1;
    else if (Math.abs(y - scrollY) > 0.5) { userDir = y > scrollY ? 1 : -1; if (handY < 0) handY = scrollY; }
    scrollY = y; dirty = true;
  }, { passive: true });
  let wheelAt = -1e9, settling = false;
  listen(window, "wheel", (e) => { if (e.deltaY) { userDir = e.deltaY > 0 ? 1 : -1; wheelAt = performance.now(); } }, { passive: true });
  ["wheel", "touchstart"].forEach((t) => listen(window, t, (e) => { if (glide && (direct === 1 || settling) && !(e.type === "wheel" && (e.ctrlKey || !e.deltaY))) killGlide(); }, { passive: true }));
  listen(window, "pointermove", (e) => {
    if (e.pointerType !== "mouse" || !vw) return;
    stage.mouse.x = e.clientX / vw - 0.5; stage.mouse.y = e.clientY / vh - 0.5; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true;
    if (last.street && el.street) { const k = Math.round(stage.mouse.x * 120) + "|" + Math.round(stage.mouse.y * 120); if (k !== last.streetP) { last.streetP = k; el.street.style.setProperty("--px", stage.mouse.x.toFixed(3)); el.street.style.setProperty("--py", stage.mouse.y.toFixed(3)); } }
    if (last.poster && !posterLive && p2 * S.T >= S.roof.s + 1.08) {
      if (!posterAt) posterAt = [e.clientX, e.clientY];
      else if (Math.hypot(e.clientX - posterAt[0], e.clientY - posterAt[1]) > 6) { posterLive = true; setClass("poster-live", true); }
    }
    if (last.zone === 2 && !last.poster) { stage.lens.x = e.clientX; stage.lens.y = e.clientY; stage.lens.r = Math.min(120, U * 0.16); } else stage.lens.r = 0;
  }, { passive: true });
  listen(document.documentElement, "pointerleave", () => { stage.lens.r = 0; setNear(0); ptr.on = false; });
  function roomUnder(x, y) {
    if (last.zone !== 2 || last.poster || last.street || !last.here || override || filmOn || scenes.now || x <= L.rail || y <= L.bar) return 0;
    const f = ROOMS[last.here - 1].floor;
    for (let i = 0; i < 15; i++) {
      if (i + 1 === last.here || ROOMS[i].floor !== f || Math.abs(i + 1 - last.here) > 1) continue;
      const c = L.cells[i], bb = manifest.rooms[i].bbox || [0.1, 0.14, 0.9, 0.88];
      const x0 = (c.x + bb[0] * c.w - view.x) * view.unit + vw / 2, x1 = (c.x + bb[2] * c.w - view.x) * view.unit + vw / 2;
      const y0 = (c.y + bb[1] * c.h - view.y) * view.unit + vh / 2, y1 = (c.y + bb[3] * c.h - view.y) * view.unit + vh / 2;
      if (x >= x0 && x <= x1 && y >= y0 && y <= y1) return i + 1;
    }
    return 0;
  }
  let near = 0;
  const setNear = (n) => { if (n !== near) { near = n; setClass("near-room", !!n); } };
  const plain = (t) => !(t && t.closest && t.closest("a, button, input, select, textarea, label, summary, dialog, .pins, #bar, #rail, #hud"));
  if (!touch) {
    listen(window, "pointermove", (e) => { setNear(e.pointerType === "mouse" && plain(e.target) && !hold.on ? roomUnder(e.clientX, e.clientY) : 0); }, { passive: true });
    listen(window, "click", (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || !plain(e.target) || glide || jumping) return;
      const n = roomUnder(e.clientX, e.clientY); if (!n) return;
      userDir = n > last.here ? 1 : -1; setNear(0);
      goTo("r" + pad(n), { step: true });
    });
  }
  if (touch) listen(window, "deviceorientation", (e) => {
    if (e.gamma == null || e.beta == null) return;
    tilt = true; stage.drift.x = clamp(e.gamma / 50, -0.4, 0.4); stage.drift.y = clamp((e.beta - 45) / 60, -0.4, 0.4);
  }, { passive: true });
  let pend = null;
  const lift = (e, sx) => {
    const b = el.stage2.getBoundingClientRect();
    hold.on = true; hold.back = false; hold.rest = null; hold.n = last.here; picked[ROOMS[hold.n - 1].id === "keystone" ? "keystone" : "sun"] = true; hold.x = hold.hx || e.clientX - b.left; hold.y = hold.hy || e.clientY - b.top;
    hold.tx = e.clientX - b.left; hold.ty = e.clientY - b.top; hold.x0 = hold.tx; hold.ox = b.left; hold.oy = b.top;
    if (!hold.hx) { const c = stage.spriteSun(ROOMS[hold.n - 1].id, sunPt); if (c) { hold.x = c.x; hold.y = c.y; } }
    if (sx != null) hold.x0 = sx - b.left;
    try { grab.setPointerCapture(e.pointerId); } catch (err) {   }
  };
  listen(grab, "pointerdown", (e) => {
    if (hold.on || !last.here) return;
    hold.pvx = hold.pvy = 0; hold.px = e.clientX; hold.py = e.clientY; hold.pt = performance.now();
    if (e.pointerType === "touch") {
      const p = (pend = { id: e.pointerId, x: e.clientX, y: e.clientY });
      setTimeout(() => { if (pend === p && !hold.on && last.here) { pend = null; lift({ clientX: p.x, clientY: p.y, pointerId: p.id }); hold.rest = p; } }, 170);
      return;
    }
    lift(e); e.preventDefault();
  });
  const sunSays = (x, y) => { const up = hold.on && hold.rest ? upOrDown(hold.rest, x, y) : null; if (up == null) return; hold.rest = null; if (up) hold.back = true; };
  listen(grab, "touchmove", (e) => { const t = e.touches[0]; if (t) sunSays(t.clientX, t.clientY); if (hold.on && !hold.rest && !hold.back && !hold.fly && e.cancelable) e.preventDefault(); }, { passive: false });
  listen(grab, "pointermove", (e) => {
    if (pend && e.pointerId === pend.id && !hold.on) {
      const dx = e.clientX - pend.x, dy = e.clientY - pend.y;
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) pend = null;
      else if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2 && last.here) { const p = pend; pend = null; lift(e, p.x); }
    }
    sunSays(e.clientX, e.clientY);
    if (hold.on && !hold.back && !hold.fly) {
      hold.tx = clamp(e.clientX - hold.ox, 8, vw - 8); hold.ty = clamp(e.clientY - hold.oy, L.bar + 8, vh - 8);
      const now = performance.now(), ms = Math.max(4, now - hold.pt);
      hold.pvx = lerp(hold.pvx, ((e.clientX - hold.px) / ms) * 1000, 0.5); hold.pvy = lerp(hold.pvy, ((e.clientY - hold.py) / ms) * 1000, 0.5); hold.px = e.clientX; hold.py = e.clientY; hold.pt = now;
    }
  });
  const drop = (e) => {
    pend = null;
    if (!hold.on || hold.back || hold.fly) return;
    const fresh = performance.now() - hold.pt < 110, vx = fresh ? hold.pvx : 0, vy = fresh ? hold.pvy : 0;
    const dx0 = hold.tx - hold.x0, flick = e.type === "pointerup" && Math.abs(vx) > 850 && Math.abs(vx) > Math.abs(vy) && Math.abs(dx0) > 20 && vx * dx0 > 0;
    const dx = flick ? vx : dx0, far = flick || e.type === "pointerup" && (Math.abs(dx) > Math.min(220, vw * 0.3) || (Math.abs(dx) > 60 && (hold.tx <= 9 || hold.tx >= vw - 9)));
    try { grab.releasePointerCapture(e.pointerId); } catch (err) {   }
    const f = ROOMS[hold.n - 1].floor, fwd = (dx > 0) === (f !== 1), room = hold.n + (fwd ? 1 : -1), same = room >= 1 && room <= 15 && ROOMS[room - 1].floor === f;
    if (far && !glide && !override) {
      userDir = fwd ? 1 : -1;
      if (same) hold.fly = { vx: clamp(Math.abs(vx) > 300 ? vx * 0.5 : Math.sign(dx) * 620, -1500, 1500), vy: clamp(vy * 0.4, -700, 300) - 240, t: 0, b: 0, sq: 0, end: false }; else hold.back = true;
      if (fwd) nav.next(); else nav.prev();
    } else hold.back = true;
  };
  listen(grab, "pointerup", drop); listen(grab, "pointercancel", drop);
  const uvT = [0, 0];
  const padUV = (e) => {
    const b = el.stage2.getBoundingClientRect(), rc = stage.spriteRect(ROOMS[actP.n - 1].id, rcT);
    actP.mx = Math.round(e.clientX - b.left); actP.my = Math.round(e.clientY - b.top);
    if (scenes.now) { rc.x = rc.y = 0; rc.w = vw; rc.h = vh; }
    uvT[0] = (actP.mx - rc.x) / rc.w; uvT[1] = (actP.my - rc.y) / rc.h; return uvT;
  };
  const padMove = (e, first) => {
    if (!actP.n) return;
    const A = ACT[actP.n - 1], id = ROOMS[actP.n - 1].id, uv = padUV(e), du = uv[0] - A.tx, dv = uv[1] - A.ty;
    A.tx = uv[0]; A.ty = uv[1]; A.at = lifeT;
    const cur = id === "school" && scenes.now && scenes.chalk.at(actP.mx, actP.my) >= 0 ? "pointer" : ""; if (actPad.style.cursor !== cur) actPad.style.cursor = cur;
    if (!A.in) { A.in = true; if (A.k <= 0) { A.x = A.tx; A.y = A.ty; } }
    else if (!first) {
      if (id === "verdant") { A.lvx += clamp(du, -0.08, 0.08) * 16; A.lvy += clamp(dv, -0.08, 0.08) * 11; A.v = Math.min(1, A.v + (Math.abs(du) + Math.abs(dv)) * 0.8); }
      A.acc = (A.acc || 0) + Math.abs(du) + Math.abs(dv);
      if (A.acc > 0.15 && !PRESS[id] && id !== "tectonics" && id !== "keystone") A.used = true;
    }
    if (A.down) {
      if (id === "atelier") { inkTo(actP.mx, actP.my, false); A.used = true; }
      else if (id === "school" && !actP.rest && scenes.chalk.to(actP.mx, actP.my, false) > 24) A.used = true;
    }
    if (id === "keystone" && threads && e.pointerType === "mouse") {
      const o = manifest.rooms[12].origin;
      threads.firstChild.setAttribute("d", `M${(uv[0] * 400).toFixed(1)} ${(uv[1] * 300).toFixed(1)}L${(o[0] * 400).toFixed(1)} ${(o[1] * 300).toFixed(1)}`); threads.classList.add("aim");
    }
  };
  const padPress = (e) => {
    const A = ACT[actP.n - 1], id = ROOMS[actP.n - 1].id;
    A.down = true;
    if (id === "atelier") inkTo(actP.mx, actP.my, true);
    else if (id === "verdant") A.sx = A.tx - A.px / 3;
    else if (id === "school" && e.pointerType === "mouse") { if (!scenes.chalk.pick(actP.mx, actP.my)) scenes.chalk.to(actP.mx, actP.my, true); }
  };
  const padOwn = (e) => { actP.own = true; padMove(e, true); padPress(e); };
  const upOrDown = (p, x, y) => { const dx = Math.abs(x - p.x), dy = Math.abs(y - p.y); return Math.max(dx, dy) < 8 ? null : dy >= dx; };
  const padSays = (x, y) => {
    const up = actP.rest ? upOrDown({ x: actP.x0, y: actP.y0 }, x, y) : null; if (up == null) return;
    actP.rest = false; if (up) { actP.own = false; if (actP.n) ACT[actP.n - 1].down = false; }
  };
  const padWake = (e) => {
    if (actP.n !== actP.armN) { actP.armN = actP.n; actP.armX = e.clientX; actP.armY = e.clientY; actP.awake = false; }
    if (!actP.awake && Math.hypot(e.clientX - actP.armX, e.clientY - actP.armY) > 14) actP.awake = true;
    return actP.awake;
  };
  listen(actPad, "pointerenter", (e) => { if (e.pointerType === "mouse" && padWake(e)) padMove(e, true); });
  listen(actPad, "pointermove", (e) => {
    if (e.pointerType === "mouse") { if (padWake(e)) padMove(e, false); return; }
    if (e.pointerId !== actP.id || !actP.n) return;
    padSays(e.clientX, e.clientY);
    if (!actP.own) { const dx = e.clientX - actP.x0, dy = e.clientY - actP.y0; if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) padOwn(e); else return; }
    padMove(e, false);
  });
  listen(actPad, "pointerleave", (e) => { if (e.pointerType !== "mouse") return; actP.mx = -1; if (threads) threads.classList.remove("aim"); if (actP.n && !ACT[actP.n - 1].down) ACT[actP.n - 1].in = false; });
  listen(actPad, "pointerdown", (e) => {
    if (!actP.n || e.button) return;
    const id = ROOMS[actP.n - 1].id;
    actP.id = e.pointerId; actP.x0 = e.clientX; actP.y0 = e.clientY; actP.t0 = performance.now(); actP.own = actP.rest = false;
    if (e.pointerType === "mouse") {
      actP.armN = actP.n; actP.awake = true;
      padMove(e, true); padPress(e);
      if (PRESS[id]) { e.preventDefault(); try { actPad.setPointerCapture(e.pointerId); } catch (err) {   } }
    } else {
      const ev = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, pointerType: e.pointerType };
      clearTimeout(actP.timer); actP.timer = setTimeout(() => { if (actP.id === ev.pointerId && !actP.own && actP.n) { padOwn(ev); actP.rest = id !== "atelier"; } }, 160);
    }
  });
  const padTap = (e) => {
    const i = actP.n - 1, A = ACT[i], id = ROOMS[i].id;
    if (id === "school") { if (e.pointerType !== "mouse") scenes.chalk.pick(actP.mx, actP.my); }
    else if (id === "tectonics") { evJ[i] = Math.min(evJ[i], touch ? 0.42 : 0.5); A.set = true; A.used = true; }
    else if (id === "keystone" && threads) {
      const o = manifest.rooms[i].origin, ln = threads.children[1 + (threadI++ % 6)], uv = padUV(e);
      ln.setAttribute("d", `M${(uv[0] * 400).toFixed(1)} ${(uv[1] * 300).toFixed(1)}L${(o[0] * 400).toFixed(1)} ${(o[1] * 300).toFixed(1)}`);
      const go = ln.getAttribute("class") === "go" ? "go2" : "go"; ln.setAttribute("class", go);
      A.v = 0.001; A.used = true;
    } else if (e.pointerType !== "mouse" && !PRESS[id]) A.used = true;
  };
  const padUp = (e) => {
    clearTimeout(actP.timer);
    if (!actP.n || (e.pointerType !== "mouse" && e.pointerId !== actP.id)) return;
    const A = ACT[actP.n - 1];
    const tap = e.type === "pointerup" && performance.now() - actP.t0 < 450 && Math.hypot(e.clientX - actP.x0, e.clientY - actP.y0) < 9;
    if (tap && e.pointerType !== "mouse" && !actP.own) padMove(e, true);
    if (tap) padTap(e);
    if (e.pointerType !== "mouse" && A.k > 0.6 && !PRESS[ROOMS[actP.n - 1].id]) A.used = true;
    A.down = false; A.at = lifeT; actP.own = false; actP.id = -1; inkLast = null; scenes.chalk.end();
    if (e.pointerType === "mouse") { try { actPad.releasePointerCapture(e.pointerId); } catch (err) {   } }
  };
  listen(actPad, "pointerup", padUp); listen(actPad, "pointercancel", padUp);
  listen(actPad, "touchmove", (e) => { const t = e.touches[0]; if (t) padSays(t.clientX, t.clientY); if (actP.own && !actP.rest && e.cancelable) e.preventDefault(); }, { passive: false });
  pinEls.forEach((pin, j) => {
    listen(pin, "pointerenter", (e) => { if (e.pointerType === "mouse") pinHot = j; }); listen(pin, "pointerleave", () => { if (pinHot === j) pinHot = -1; });
    listen(pin, "focus", () => { try { if (pin.matches(":focus-visible")) pinHot = j; } catch (err) {   } }); listen(pin, "blur", () => { if (pinHot === j) pinHot = -1; });
  });
  listen(el.stage2, "scroll", () => { if (el.stage2.scrollLeft) el.stage2.scrollLeft = 0; if (el.stage2.scrollTop) el.stage2.scrollTop = 0; });
  const EDGE = 0.005;
  const REST = (() => {
    const R = [[0.24, 0.08, 0.42], [0.8, 0.62, 0.96]];
    for (const r of S.rooms) {
      R.push(r.o ? [r.stop, r.o.o1 + EDGE, r.o.c0 - EDGE] : [r.stop, r.bEnd, r.n % 5 === 0 ? r.e + 0.01 : r.e + 0.035]);
      if (r.n === 5 || r.n === 10) { const s = S.stairs[r.n / 5 - 1].s; R.push([s + CLIMB.turn, s + CLIMB.turn - 0.1, s + CLIMB.turn + 0.1, 1], [s + CLIMB.stop, s + CLIMB.full + 0.06, s + CLIMB.shrink - 0.04]); }
    }
    const rf = S.roof.s, ss = S.street.s;
    R.push([rf + 0.36, rf + 0.26, rf + 0.46, 1], [rf + 1.45, rf + 1.27, ss + 0.01], [ss + 1.0, ss + 0.84, S.T + 1]);
    return R;
  })();
  const REST1 = [0, 1, 2, 3, 4].map((i) => [A.hand(i) + 0.6, A.hand(i) + 0.3, A.hand(i) + 0.96]).concat([[A.e + 1.3, A.e + 0.8, A.flood - 0.02]]);
  const y1Of = (t) => Math.round(y1At(t)), y2Of = (t) => Math.round(y2At(t));
  const restList = (turns) => REST1.map((r) => ({ y: y1Of(r[0]), a: y1Of(r[1]), b: y1Of(r[2]) })).concat(REST.filter((r) => turns || !r[3]).map((r) => ({ y: y2Of(r[0]), a: y2Of(r[1]), b: y2Of(r[2]) })));
  const NEAR = 0.25, REACH = 150;
  const holdOn = (r) => touch ? 0.04 : clamp(t2At(y2At(S.rooms[r.n - 2].stop) + 100) - r.s + 0.005, 0.055, 0.12);
  const wipes = () => {
    const ss = S.street.s, R = [[y1Of(A.flood - 0.02), y2Of(0.08)], [y2Of(0.42), y2Of(0.62)], [y2Of(0.96), y2Of(1.32)], [y2Of(1.52), y2Of(S.rooms[0].a - 0.08)],
      [y2Of(ss + 0.06), y2Of(ss + 0.24)], [y2Of(ss + 0.245), y2Of(ss + 0.84)]];
    if (!L.phone) R.push([y1Of(0.49), y1Of(1.03)]);
    for (const st of S.stairs) R.push([y2Of(st.s + CLIMB.top - 0.02), y2Of(st.s + CLIMB.full + 0.06)], [y2Of(st.s + CLIMB.shrink - 0.04), y2Of(S.rooms[5 * (st.f + 1)].a - 0.08)]);
    for (const r of S.rooms) if (r.o) R.push([y2Of(r.s + holdOn(r)), y2Of(r.o.o1 + EDGE), false, y2Of(r.s - 0.01)], [y2Of(r.o.c0 - EDGE), y2Of(S.rooms[r.n].a - 0.08)]);
    const rests = restList(true).map((r) => r.y);
    return R.map(([a, b, , up]) => ({ a, b, up, back: rests.filter((y) => y < a).pop(), on: rests.find((y) => y > b) }));
  };
  function wipeEnd(y, dir) {
    const w = wipes().find((q) => y > q.a && y < q.b); if (!w) return null;
    return (dir ? dir > 0 : w.b - y < y - w.a) ? w.b + 1 : w.up || w.a - 1;
  }
  function nearRest(y) {
    if (y <= top1 + 2 || y >= top2 + len2) return null;
    const R = restList(true); let best = -1, bd = Infinity;
    for (let i = 0; i < R.length; i++) { if (y >= R[i].a && y <= R[i].b) return null; const d = Math.abs(R[i].y - y); if (d < bd) { bd = d; best = i; } }
    if (best < 0) return null;
    const r = R[best], side = y < r.y ? (best ? r.y - R[best - 1].y : r.y - top1) : best < R.length - 1 ? R[best + 1].y - r.y : REACH * 4;
    return bd <= Math.min(REACH, Math.max(NEAR * side, 40)) ? r.y : null;
  }
  let qaFree = false;
  let touching = false, idleT = 0, barHeld = false;
  let y0 = 0, capY = null, capDir = 0, capT = 0, swiped = false;
  const wholes = () => {
    const nar = vw < 900, rf = S.roof.s, ss = S.street.s;
    const one = (nar ? [[0, 0.03], [0.36, 0.94]] : [[0, 0.45]]).concat([0, 1, 2, 3, 4].map((i) => [A.hand(i) + (nar ? 0.13 : i ? -0.07 : -0.21), A.hand(i) + 1.05]), [[A.e + (nar ? 0.64 : 0.56), A.flood]]);
    const two = [[0, 0.42], [0.6, 0.96]];
    for (const r of S.rooms) {
      two.push(r.o ? [r.o.o1 + EDGE, r.o.c0 - EDGE] : [r.bEnd + (nar || r.n % 5 !== 1 ? 0 : 0.1), r.e + (nar ? 0.005 : r.n % 5 ? 0.02 : 0.01)]);
      if (r.n === 5 || r.n === 10) { const s = S.stairs[r.n / 5 - 1].s; two.push([s + CLIMB.full + 0.09, s + CLIMB.shrink - 0.02]); }
    }
    two.push([rf + 1.2, ss + 0.03], [ss + 0.84, S.T]);
    return one.map((z) => [y1At(z[0]), y1At(z[1])]).concat(two.map((z) => [y2At(z[0]), y2At(z[1])]));
  };
  const SHORT = 80;
  function touchSettle(y, d) {
    const Z = wholes(), at = d > 0 ? Z.find((z) => y <= z[1]) : Z.slice().reverse().find((z) => y >= z[0]); if (!at || !d) return;
    const miss = d > 0 ? at[0] - y : y - at[1]; if (miss <= 0) return;
    const inset = Math.min(14, (at[1] - at[0]) / 4), to = Math.round(d > 0 ? at[0] + inset : at[1] - inset);
    if (miss < SHORT) {
      const tw = scrollToY(to, clamp(0.3 + Math.abs(to - y) / 400, 0.35, 0.5), "power2.out", true);
      if (tw) { settling = true; tw.eventCallback("onComplete", () => { glide = null; glideTo = -1; settling = false; }); }
      return;
    }
    const one = y < top2; lead = { d, from: y, y: one ? Math.min(to, top2) : to, p1: one ? t1At(to) / A.T : 1, p2: one ? 0 : t2At(to) / S.T }; dirty = true;
  }
  const settle = () => {
    if (touching || glide || override || jumping || filmOn || dead || qaFree) return;
    if (barHeld) { if (armIdle) armIdle(); return; }
    const y = window.scrollY; if (y <= top1 + 2 || y >= top2 + len2) { handY = -1; return; }
    if (touch && performance.now() - wheelAt > 1500) { const d = swiped ? capDir : userDir; swiped = false; handY = -1; if (!lead) touchSettle(y, d); return; }
    const from = handY, end = wipeEnd(y, userDir), to = end != null ? end : nearRest(y); handY = -1;
    if (to == null || Math.abs(to - y) < 2) return;
    if (end == null && from >= 0 && (to - y) * userDir < 0) return;
    const tw = scrollToY(to, clamp(0.3 + Math.abs(to - y) / 500, 0.35, end != null ? 0.95 : 0.6), "power2.inOut", true);
    if (tw) { settling = true; tw.eventCallback("onComplete", () => { glide = null; glideTo = -1; settling = false; }); }
  };
  let holdY = -1, holdN = 0, guardY = -1, guardT = 0;
  const stopFling = (y, frames) => {
    holdY = y; holdN = frames || 10; guardY = y; guardT = performance.now() + 650; root.style.overflow = "hidden"; let runs = 2;
    const hold = () => {
      if (holdY < 0) return;
      if (runs-- > 0 && (window.scrollY - holdY) * capDir > 0) holdY = guardY = window.scrollY;
      if (Math.abs(window.scrollY - holdY) > 1) window.scrollTo(0, holdY);
      if (--holdN > 0 && !touching) requestAnimationFrame(hold); else { root.style.overflow = ""; holdY = -1; }
    };
    requestAnimationFrame(hold);
  };
  if (touch) {
    const FAST = 1.5, VERY = 3.0;
    const tv = [];
    listen(window, "touchstart", (e) => { touching = true; guardY = -1; clearTimeout(idleT); y0 = window.scrollY; capY = null; tv.length = 0; if (e.touches && e.touches[0]) tv.push([performance.now(), e.touches[0].clientY]); }, { passive: true });
    listen(window, "touchmove", (e) => { if (e.touches && e.touches[0]) { tv.push([performance.now(), e.touches[0].clientY]); if (tv.length > 8) tv.shift(); } }, { passive: true });
    ["touchend", "touchcancel"].forEach((t) => listen(window, t, () => {
      touching = false; clearTimeout(idleT); idleT = setTimeout(settle, 150);
      const y1 = window.scrollY, d = y1 - y0; capY = null;
      if (Math.abs(d) < 8 || glide || override || filmOn || dead) return;
      if (y1 >= top2 + len2 && y0 >= top2 + len2) { capDir = -1; swiped = d < 0; return; }
      capDir = d > 0 ? 1 : -1; swiped = true;
      let v = 0; const now = performance.now(), from = tv.find((s) => now - s[0] < 90);
      if (from && tv.length > 1) { const lastS = tv[tv.length - 1]; if (lastS[0] - from[0] > 8) v = Math.abs(lastS[1] - from[1]) / (lastS[0] - from[0]); }
      const ys = restList(false).map((r) => r.y), past = ys.filter((y) => (capDir > 0 ? y > y0 + 14 && y <= y1 : y < y0 - 14 && y >= y1)).length, ahead = capDir > 0 ? ys.filter((y) => y > y1) : ys.filter((y) => y < y1).reverse();
      if (!ahead.length) return;
      const more = capDir > 0 && y1 < y1Of(A.e + 1.3) ? 0 : v > VERY ? 2 : v > FAST ? 1 : 0;
      const whole = wholes().find((z) => y1 >= z[0] && y1 <= z[1]);
      if (whole && !(y0 >= whole[0] - 2 && y0 <= whole[1] + 2) && more <= past) { stopFling(y1, 12); return; }
      capY = ahead[Math.min(ahead.length - 1, Math.max(0, more - past))]; capT = performance.now();
    }, { passive: true }));
    listen(window, "scroll", () => {
      if (glide) return;
      if (guardY >= 0 && holdY < 0 && !touching) {
        if (performance.now() > guardT) guardY = -1;
        else if (Math.abs(window.scrollY - guardY) > 2) { stopFling(guardY, 6); return; }
      }
      clearTimeout(idleT); idleT = setTimeout(settle, 180);
      if (capY != null && !touching) {
        if (performance.now() - capT > 3000) { capY = null; return; }
        const y = window.scrollY;
        if (capDir > 0 ? y >= capY - 1 : y <= capY + 1) { capY = null; stopFling(y); }
      }
    }, { passive: true });
  } else {
    const WHEEL_REST = 720, OTHER_REST = 420;
    const idle = () => { clearTimeout(idleT); const since = performance.now() - wheelAt; idleT = setTimeout(settle, since < WHEEL_REST ? Math.max(180, WHEEL_REST - since) : OTHER_REST); };
    armIdle = idle;
    listen(window, "scroll", () => { if (glide || override) return; idle(); }, { passive: true });
    listen(window, "wheel", (e) => { if (!e.deltaY || e.ctrlKey) return; if (!override) idle(); }, { passive: true });
    listen(window, "pointerdown", (e) => { if (e.pointerType === "mouse" && e.clientX >= Math.min(root.clientWidth, window.innerWidth - 17)) { barHeld = true; wheelAt = -1e9; } }, { passive: true, capture: true });
    const barUp = (e) => { if (barHeld && !(e.buttons & 1)) { barHeld = false; idle(); } };
    listen(window, "pointerup", barUp, { passive: true, capture: true }); listen(window, "pointermove", barUp, { passive: true, capture: true });
  }
  let filmOn = false;
  if (bus) bus.on("film", (d) => { filmOn = !!(d && d.on); if (!filmOn) { clearTimeout(idleT); idleT = setTimeout(settle, 700); } });
  ScrollTrigger.config({ ignoreMobileResize: true });
  listen(window, "resize", () => { if (!dead && heldY < 0 && (el.stage2.clientWidth !== vw || Math.abs(el.stage2.clientHeight - vh) > 2)) heldY = scrollY; });
  if (touch) { let bh = el.building.offsetHeight; listen(window, "resize", () => { const h = el.building.offsetHeight; if (dead || h === bh) return; bh = h; ScrollTrigger.refresh(); }); }
  if (el.sample && typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => {
      if (dead || el.stage2.clientWidth !== vw || Math.abs(el.stage2.clientHeight - vh) > 2) return;
      const was = joinY; measureBelow(); if (Math.abs(joinY - was) < 1) return; stops.forEach((s) => { if (s.name === "sample" || s.name === "join") s.y = belowY(s.name); }); dirty = true;
    });
    ro.observe(el.sample); offs.push(() => ro.disconnect());
  }
  ScrollTrigger.addEventListener("refreshInit", measure);
  const afterRefresh = () => { if (pendingY >= 0) { const y = pendingY; pendingY = -1; window.scrollTo(0, y); scrollY = y; dirty = true; direct = 2; } };
  ScrollTrigger.addEventListener("refresh", afterRefresh);
  offs.push(() => { ScrollTrigger.removeEventListener("refreshInit", measure); ScrollTrigger.removeEventListener("refresh", afterRefresh); });
  const st1 = ScrollTrigger.create({ trigger: el.cover, start: "top top", end: "bottom bottom" });
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const st2 = ScrollTrigger.create({ trigger: el.building, start: "top top", end: "bottom bottom" });
  const nav = {
    stops, goTo, scrollToY, current, far,
    get wipes() { return wipes(); },
    get rests() { return REST1.map((r) => [y1Of(r[0]), y1Of(r[1]), y1Of(r[2])]).concat(REST.map((r) => [y2Of(r[0]), y2Of(r[1]), y2Of(r[2])])); },
    next: () => { let i = glideTo >= 0 ? glideTo + 1 : stops.findIndex((s) => s.y > window.scrollY + 12); if (i < 0 || i >= stops.length) i = stops.length - 1; return goTo(stops[i].name, { step: true }); },
    prev: () => { let i = glideTo - 1; if (glideTo < 0) { i = -1; for (let k = 0; k < stops.length; k++) if (stops[k].y < window.scrollY - 12) i = k; } return goTo(stops[Math.max(0, i)].name, { step: true }); },
    refresh: () => ScrollTrigger.refresh(),
    prime() { stage.cover.reveal = PRIME; },
    intro(instant) {
      if (instant) { stage.cover.reveal = 1.6; return; }
      gsap.killTweensOf(stage.cover, "reveal");
      stage.cover.reveal = PRIME;
      const open = gsap.to(stage.cover, { reveal: 1.6, duration: 2.4, ease: "power3.inOut", onUpdate: () => { if (scrollY > vh * 0.08 && open.timeScale() < 2) open.timeScale(3); } });
    },
    streamAll: () => { streamAll(); setTimeout(() => { loadTowerDepth(); loadFigures(); }, 2600); },
    destroy() {
      dead = true; running = false;
      gsap.ticker.remove(frame);
      killGlide(); if (jumping) jumping.kill(); override = null;
      tl1.kill(); tl2.kill(); st1.kill(); st2.kill();
      offs.forEach((f) => f());
      gsap.set($$("#cover *, #dot, #dot *, #poster, #poster *, #street, #street *, #over, #hud *").filter((e) => e._gsap || e.style.length), { clearProps: "all" });
      [el.cover, el.building].forEach((s) => { s.style.height = ""; });
      rooms.forEach((r) => { r.classList.remove("is-ahead", "is-here", "is-past", "is-next", "is-soon"); r.style.removeProperty("--cap-w"); });
      cardRows.forEach((row) => { if (row && row.parentNode) row.parentNode.removeChild(row); });
      $$(".pin", el.over).forEach((p) => { p.style.left = ""; p.style.top = ""; });
      rooms.concat(figs, pinBoxes).forEach((e) => { if (e) { ["left", "top", "width", "height"].forEach((p) => { e.style[p] = ""; }); } });
      if (barAt) barAt.forEach((p) => p.e.removeAttribute("data-tone"));
      scenes.destroy();
      stairCap.remove(); actPad.remove(); cue.remove(); ghost.remove(); grab.remove(); heldDot.remove(); ink1.remove(); inkOver.remove(); clearTimeout(actP.timer); evBoxes.forEach((b) => b && b.remove());
      cards.forEach((c) => c.classList.remove("on", "is-mute"));
      goNav.remove(); roomLinks.forEach((a) => a.removeAttribute("tabindex")); datums.forEach((d) => d.remove());
      el.under.textContent = ""; if (el.lines) el.lines.textContent = "";
      el.dot.removeAttribute("style"); el.canvas.style.visibility = "hidden"; el.under.removeAttribute("style"); el.over.removeAttribute("style");
      if (el.hudLevel) el.hudLevel.removeAttribute("style");
      ["--poster-word", "--bubble", "--k", "--poster-l", "--poster-r", "--poster-top", "--poster-bottom", "--poster-base", "--lab"].forEach((v) => root.style.removeProperty(v));
      root.style.backgroundColor = ""; root.style.overflow = ""; holdY = -1;
      ["is-wiping", "is-flooded", "is-sheet", "is-set", "poster-narrow", "near-room", "poster-tight", "is-holding", "here-15", "street-live", "poster-live", "world-on", "is-poster", "is-roof", "is-street", "is-rooms", "is-stair", "cap-stair", "lift-on", "is-relay", "is-passing", "is-rising", "in-building", "in-cover"].forEach((c) => root.classList.remove(c));
      stage.mode = "off";
    },
    get room() { return last.here; },
    act: (n) => ACT[n - 1],
    get free() { return qaFree; }, set free(v) { qaFree = !!v; },
  };
  function relayout() { layoutDOM(); buildCameras(); buildPieces(); layoutCards(); layoutPoster(); dirty = true; }
  measure();
  nav.stops = stops;
  gsap.ticker.add(frame);
  const fontsIn = !document.fonts || document.fonts.status === "loaded";
  if (!fontsIn && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) { relayout(); ScrollTrigger.refresh(); } });
  let streetReady = false;
  primeStreet = () => { if (streetReady || !el.streetImg) return; streetReady = true; try { el.streetImg.loading = "eager"; if (el.streetImg.decode) el.streetImg.decode().catch(() => {}); } catch (e) {   }
    ink1.style.cssText = "visibility:visible;opacity:.01;clip-path:circle(1px at 100% 100%)"; setTimeout(() => { if (!last.blend) ink1.style.cssText = ""; last.ink1 = null; }, 200); };
  return nav;
}
