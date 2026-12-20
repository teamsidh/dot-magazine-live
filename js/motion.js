// DOT. Magazine · choreography (motion tier only).
//
// Two acts, each a tall section with a sticky 100svh stage. Nothing is pinned by script and scrolling stays native.
// Scroll gives each act a progress (0…1). A gsap.ticker callback eases toward it and then derives EVERYTHING from
// the act's time: the camera, the dot, each room's ink, the classes. Because every frame is a pure function of
// time, both scroll directions, jumps and resizes are correct by construction.
//
// One camera (`view`) drives three layers in the same tick: #under (mastheads, the roof sun), the WebGL stage
// (pictures) and #over (line-work, captions). The ticker reads no layout; it writes transforms, one clip-path
// and a few class names.
import * as W from "./world.js";

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;

const INK = { paper: "#F6F1E7", ink: "#141312", orange: "#E8490F", indigo: "#1D2F55", terra: "#8F3418", cobalt: "#1F48B8" };
const SF = 0.2;                          // the street: the flood out of the roof sun is whole this long after it starts (it is brief, and the street's words come through it)
const SVH_PER_UNIT = 56;                 // act 2: one unit of time is this much scroll
const ACT1_SVH = 270;                    // act 1: scroll length (the section is this + 100svh)
const FEATURE = [1, 8, 13, 15];          // rooms that get a long dwell
// A stair climb, in units after the stair's start. The camera stands back and rises with the dot through the section
// drawing; the next floor's colour floods out of the dot as it lands on that floor, and the chapter card rides the flood.
const CLIMB = { d: 1.5, roll: 0.05, hop: 0.16, turn: 0.5, top: 0.84, full: 0.97, stop: 1.13, shrink: 1.3, small: 1.44 };
const NS = "http://www.w3.org/2000/svg";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t, a, b) => { const k = prog(t, a, b); return k * k * (3 - 2 * k); };
const io2 = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
const io2s = (k) => lerp(k, io2(k), 0.55);                  // a camera that follows something moving evenly: a soft start and stop only
const io3 = (k) => (k < 0.5 ? 4 * k * k * k : 1 - 4 * (1 - k) * (1 - k) * (1 - k));
const in2 = (k) => k * k;
const out3 = (k) => 1 - (1 - k) * (1 - k) * (1 - k);
const geo = (a, b, k) => a * Math.pow(b / a, k);          // radius that grows evenly to the eye
const hex = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const RGB = Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, hex(v)]));
const mix3 = (a, b, k, out) => { out[0] = lerp(a[0], b[0], k); out[1] = lerp(a[1], b[1], k); out[2] = lerp(a[2], b[2], k); return out; };
const pad = (n) => String(n).padStart(2, "0");

export function initMotion({ stage, manifest, data, bus, onFatal }) {
  const root = document.documentElement;
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));
  const { ROOMS, FLOORS, STOPS, MASTHEAD, HANDS } = data;

  const el = {
    cover: $("#cover"), stage1: $("#cover .act-stage"), building: $("#building"), stage2: $("#building .act-stage"),
    under: $("#under"), over: $("#over"), lines: $("#lines"), dot: $("#dot"), canvas: $("#stage"), hud: $("#hud"),
    hudLevel: $("#hud .hud-level"), lift: $("#lift"), poster: $("#poster"), street: $("#street"), streetImg: $("#street .street-img"),
    join: $("#join"), relay: $("#relay"), callout: $("#relay .callout"),
  };
  for (const k of ["cover", "stage1", "building", "stage2", "under", "over", "dot", "canvas"]) if (!el[k]) throw new Error("motion: missing #" + k);
  const rooms = ROOMS.map((r) => $("#room-" + pad(r.n)));
  if (rooms.some((r) => !r)) throw new Error("motion: missing room articles");

  const emit = (type, detail) => { try { bus && bus.emit(type, detail || {}); } catch (e) { /* a listener failed; the story goes on */ } };
  const touch = matchMedia("(hover: none), (pointer: coarse)").matches;

  // ─────────────────────────────────────────── schedule (act 2, in units) ───────────────────────────────────────────
  const S = (() => {
    let t = 1.3;
    const r = [], stairs = [];
    for (let n = 1; n <= 15; n++) {
      // (the first room of a floor is walked into from further off: the camera pushes in from the stair, or from the street)
      const feature = FEATURE.includes(n), first = n % 5 === 1, tv = n === 1 ? 0.8 : first ? 0.5 : feature ? 0.45 : 0.35, d = (feature ? 0.75 : 0.4) + tv, a = t + tv;
      r.push({ n, s: t, d, tv, a, e: t + d, bEnd: a + Math.min(0.3, (d - tv) * 0.45), stop: a + (d - tv) * 0.5, floor: ROOMS[n - 1].floor });
      t += d;
      if (n === 5 || n === 10) { stairs.push({ f: n / 5 - 1, s: t, d: CLIMB.d }); t += CLIMB.d; }
    }
    const roof = { s: t, d: 1.8 }; t += 1.8;
    const street = { s: t, d: 1.2 }; t += 1.2;
    return { enter: { s: 0, d: 1.3 }, rooms: r, stairs, roof, street, T: t };
  })();
  // act 1, in its own time (v3 timings, hands a little closer together)
  const A = (() => {
    const s0 = 1.05, step = 1.4, e = s0 + 5 * step - 0.2, flood = e + 1.75, T = flood + 1.2;
    return { s0, step, e, flood, T, hand: (i) => s0 + i * step };
  })();

  // ─────────────────────────────────────────── build the world DOM ───────────────────────────────────────────
  root.classList.add("world-on");
  el.cover.style.height = ACT1_SVH + 100 + "svh";
  el.building.style.height = Math.round(S.T * SVH_PER_UNIT) + 100 + "svh";

  const toneOf = (f) => INK[FLOORS[f].tone] || INK.ink;
  el.under.textContent = "";
  const underWorld = document.createElement("div"); underWorld.className = "under-world";
  const sunEl = document.createElement("div"); sunEl.className = "sun";
  const posterWord = document.createElement("p"); posterWord.className = "under-poster";
  const ph = $(".poster-h", el.poster || document);
  posterWord.textContent = ph ? ph.textContent.trim() : "";
  el.under.append(sunEl, posterWord, underWorld);

  const masts = ROOMS.map((r) => {
    const m = document.createElement("div");
    m.className = "mast"; m.dataset.n = r.n; m.dataset.floor = r.floor; m.style.color = toneOf(r.floor);
    underWorld.append(m);
    return m;
  });
  // A long name is set on two lines at every size (COMMON / GROUND, SCHOOL OF / THOUGHT).
  function setMastLines(m, r) {
    const linesOf = MASTHEAD[r.id] ? MASTHEAD[r.id] : [r.name], key = linesOf.join("|");
    if (m.dataset.lines === key) return;
    m.dataset.lines = key; m.textContent = "";
    m.classList.toggle("mast-2", linesOf.length > 1);
    linesOf.forEach((txt, i) => {
      const l = document.createElement("span"); l.className = "mast-l";
      const s = document.createElement("span"); s.style.setProperty("--d", i * 0.09 + "s");
      if (r.id === "tectonics") Array.from(txt).forEach((ch, j) => { const b = document.createElement("b"); b.textContent = ch; b.style.setProperty("--i", j); s.append(b); });   // assembled letter by letter
      else s.textContent = txt;
      l.append(s); m.append(l);
      if (r.id === "terrain") [1, 2].forEach((k) => { const e = document.createElement("em"); e.className = "strata strata-" + k; e.textContent = txt; l.append(e); });          // three strata that slide together
      if (i === linesOf.length - 1) { const b = document.createElement("i"); b.className = "mast-b"; s.append(b); }
    });
  }

  // per-room additions: the poster link over the picture
  const figs = rooms.map((r) => $(".room-fig", r));
  const pinBoxes = rooms.map((r) => $(".pins", r));
  const roomLinks = rooms.flatMap((r) => $$("a[href],button", r));    // out of the tab order while the poster is on
  // (the fifteen links live in one nav at the end of the world layer: after room 15 in the tab order, and always
  //  focusable, so the keyboard can reach the poster; focus on one of them brings the camera to the poster)
  let goHover = 0, posterLive = false, posterAt = null; const goInk = new Array(15).fill(0);
  const goNav = document.createElement("nav"); goNav.className = "poster-rooms"; goNav.setAttribute("aria-label", "Contents: fifteen rooms on three floors");
  el.over.append(goNav);
  const gos = rooms.map((r, i) => {
    const a = document.createElement("a");
    a.className = "room-go"; a.href = "#room-" + pad(i + 1);
    const name = $(".room-name", r);
    const label = name ? name.textContent.trim() : ROOMS[i].name;
    a.setAttribute("aria-label", pad(i + 1) + " " + label);
    // the poster's own caption: number and name on a paper label under the model, in the floor's ink
    const lab = document.createElement("span"); lab.className = "go-label"; lab.setAttribute("aria-hidden", "true"); lab.style.color = toneOf(ROOMS[i].floor);
    const num = document.createElement("b"); num.textContent = pad(i + 1);
    const nm = document.createElement("i"); nm.textContent = label;
    lab.append(num, nm); a.append(lab);
    goNav.append(a);
    // on the poster, pointing at a room sends the other fourteen back to print
    if (!touch) { a.addEventListener("pointerenter", () => { goHover = i + 1; }); a.addEventListener("pointerleave", () => { if (goHover === i + 1) goHover = 0; }); }
    return a;
  });
  // level datum marks at both ends of every floor line and of the roof (they travel with the world)
  const datums = [0, 1, 2, 3, 0, 1, 2, 3].map((i, j) => {
    const d = document.createElement("span"); d.className = "datum"; d.setAttribute("aria-hidden", "true");
    d.dataset.side = j < 4 ? "left" : "right"; d.dataset.level = i;
    d.textContent = "▽ " + (i < 3 ? FLOORS[i].datum : data.ROOF.datum);
    el.over.append(d); return d;
  });

  // chapter cards: the floor's five rooms printed in the flood as a halftone elevation on its floor line
  const cardRows = [0, 1, 2].map((f) => {
    const c = $(`#dot .card[data-card="f${f}"]`); if (!c) return null;
    const row = document.createElement("div"); row.className = "card-rooms"; row.setAttribute("aria-hidden", "true");
    ROOMS.filter((r) => r.floor === f).sort((a, b) => a.col - b.col).forEach((r) => { const i = document.createElement("i"); const mr = manifest.rooms[r.n - 1]; i.dataset.src = (mr.sil && mr.sil[160]) || mr.src[320]; row.append(i); });
    const d = document.createElement("span"); d.textContent = "▽ " + FLOORS[f].datum; row.append(d);
    c.append(row); return row;
  });
  let cardsInked = false;
  const inkCards = () => { if (cardsInked) return; cardsInked = true; cardRows.forEach((row) => row && $$("i", row).forEach((i) => { try { i.style.setProperty("--m", `url("${new URL(i.dataset.src, document.baseURI).href}")`); } catch (e) { /* no row picture */ } })); };

  // ── life: small vector birds cross the cover, the roof of the building and the street (CSS moves them; no script per frame) ──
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
  // [top %, size, seconds to cross, delay s, wing beat s]: two loose groups, so the sky is seldom empty
  const FLOCK = [[17, 1, 36, -4, 0.46], [20, 0.86, 36, -2.6, 0.4], [15, 0.78, 36, -1.5, 0.43], [23.5, 0.92, 47, -27, 0.5], [21.5, 0.8, 47, -25.6, 0.41]];
  // the cover keeps its approved look: its only birds are the ones painted beside the sun
  const birdBoxes = [null, makeBirds(el.stage2, "birds-roof", FLOCK), makeBirds(el.street, "birds-street", FLOCK)];
  // the dot's trail: three smaller dots where it was a moment ago (they show only while it moves)
  const trail = [0, 1, 2].map(() => { const t = document.createElement("i"); t.className = "dot-trail"; t.setAttribute("aria-hidden", "true"); el.stage2.append(t); return { el: t, key: "", on: false }; });
  // per-room events drawn over the picture: each box is laid over its room's picture; world.css plays them when the room is here
  const evBoxes = rooms.map((r, i) => {
    const id = ROOMS[i].id, m = manifest.rooms[i], bb = m.bbox || [0.1, 0.14, 0.9, 0.88];
    if (!["portrait", "keystone", "almanac", "horizon"].includes(id)) return null;
    const b = document.createElement("div"); b.className = "ev ev-" + id; b.setAttribute("aria-hidden", "true");
    const pc = (v) => (v * 100).toFixed(2) + "%";
    b.style.setProperty("--x0", pc(bb[0])); b.style.setProperty("--y0", pc(bb[1])); b.style.setProperty("--x1", pc(1 - bb[2])); b.style.setProperty("--y1", pc(1 - bb[3]));
    b.style.setProperty("--ox", pc(m.origin[0])); b.style.setProperty("--oy", pc(m.origin[1])); b.style.setProperty("--or", pc(m.sunR));   // --or: of the picture HEIGHT
    if (id === "portrait") { const fr = document.createElement("b"); for (let k = 0; k < 4; k++) fr.append(document.createElement("i")); b.append(fr); }   // four crop marks frame the sitter (the reader moves the frame)
    if (id === "keystone") {                                                                                   // the network spreads from the keystone; what the reader sends runs to it
      for (let k = 0; k < 3; k++) { const ring = document.createElement("i"); ring.style.setProperty("--i", k); b.append(ring); }
      const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "threads"); svg.setAttribute("viewBox", "0 0 400 300"); svg.setAttribute("preserveAspectRatio", "none");
      for (let k = 0; k < 7; k++) { const ln = document.createElementNS(NS, "path"); ln.setAttribute("pathLength", "1"); if (!k) ln.setAttribute("class", "live"); svg.append(ln); }
      b.append(svg);
    }
    if (id === "horizon") { b.append(document.createElement("i"), document.createElement("i")); b.style.setProperty("--or-w", pc(m.sunR * 0.75)); }   // the horizon is drawn out from the sun, both ways
    if (id === "almanac") {                                                                                    // a dial over the sun: the quarter passes
      const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "-100 -100 200 200");
      const arc = document.createElementNS(NS, "path"); arc.setAttribute("class", "dial"); arc.setAttribute("d", "M-93.97 -34.2A100 100 0 0 1 93.97 -34.2"); arc.setAttribute("pathLength", "100");
      const hand = document.createElementNS(NS, "g"); hand.setAttribute("class", "dial-hand");
      const mk = document.createElementNS(NS, "circle"); mk.setAttribute("cx", "0"); mk.setAttribute("cy", "-100"); mk.setAttribute("r", "5.5"); hand.append(mk);
      svg.append(arc, hand); b.append(svg);
    }
    r.append(b); return b;
  });

  // ── the reader's hand ──
  // The sun of the room in the frame IS the dot, and it can be picked up: press it and it comes out of the picture
  // (a pale ghost stays), follows the pointer or the finger, and lights the model from wherever it is held. Let go and
  // it flies home; let go well to one side and it rolls on to the next room that way.
  const grab = document.createElement("button"); grab.type = "button"; grab.className = "sun-grab"; grab.tabIndex = -1; grab.setAttribute("aria-hidden", "true");
  const heldDot = document.createElement("i"); heldDot.className = "dot-held"; heldDot.setAttribute("aria-hidden", "true");
  el.stage2.append(heldDot, grab);
  const hold = { on: false, n: 0, x: 0, y: 0, tx: 0, ty: 0, hx: 0, hy: 0, r: 0, k: 0, x0: 0, back: false, key: "", gkey: "" };
  // ── one action in every room ──
  // The model of the room in the frame answers the reader's hand, each in the way of its subject (see `actFrame`).
  // `pad` lies over the model and takes the pointer; a vertical swipe that starts on it is still the page's own.
  const actPad = document.createElement("div"); actPad.className = "act-pad"; actPad.setAttribute("aria-hidden", "true");
  const cue = document.createElement("span"); cue.className = "act-cue"; cue.setAttribute("aria-hidden", "true");
  cue.append(document.createElement("i"), document.createElement("b"));
  el.stage2.append(actPad, cue);
  const ASP = W.CW / W.CH;
  const ACT = ROOMS.map(() => ({ in: false, down: false, k: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, at: -9, used: false, v: 0, w: 0, lx: 0, ly: 0, lvx: 0, lvy: 0, set: false, far: 0, key: "", n0: 0 }));
  // the one word that says what the hand may do: [beside a mouse pointer (only where a press is needed), on a touch screen]
  const CUE = { portrait: ["", "Drag"], atmosphere: ["", "Drag"], terrain: ["", "Tap"], "common-ground": ["Pull", "Pull"], patina: ["", "Drag"], atelier: ["Draw", "Draw"], matter: ["", "Drag"], palette: ["", ""], verdant: ["", "Drag"], tectonics: ["Click", "Tap"], interface: ["", "Drag"], school: ["Hold", "Hold"], keystone: ["Click", "Tap"], almanac: ["", "Drag"], horizon: ["", "Drag"] };
  // Rooms whose model does not take the hand. Their actions were built (see ACTS) and cut at integration: too slight to read.
  // These rooms keep their own event, the sun that can be picked up and thrown, and the depth under the pointer.
  const ACT_OFF = { verdant: 1, tectonics: 1, keystone: 1, horizon: 1 };
  Object.keys(ACT_OFF).forEach((k) => { CUE[k] = ["", ""]; });
  CUE.almanac = ["", ""];                                              // the day turns under the hand, quietly: no word for it
  const PRESS = { "common-ground": 1, atelier: 1, school: 1 };       // rooms where the mouse button is held
  const actP = { n: 0, key: "", cue: "", cueOn: false, own: false, id: -1, x0: 0, y0: 0, t0: 0, timer: 0, moved: false, mx: -1, my: -1, cueAt: 0 };
  const rcT = { x: 0, y: 0, w: 1, h: 1 };
  const pinEls = $$("#room-08 .pin"); let pinHot = -1;
  // Atelier: the reader paints the blue stroke. It is laid on the masthead's plane, behind the sculpture.
  let inkC = null, inkX = null, inkBox = null, inkLast = null, inkAny = false, inkGone = 0;
  // the street: a light that follows the pointer across the facades (and drifts by itself on touch)
  const streetLight = document.createElement("div"); streetLight.className = "street-light"; streetLight.setAttribute("aria-hidden", "true");
  if (el.street) { const copy = $(".street-copy", el.street); el.street.insertBefore(streetLight, copy || null); }

  // sprites
  const sprites = ROOMS.map((r) => {
    const m = manifest.rooms[r.n - 1];
    const s = stage.addSprite({ id: r.id, x: 0, y: 0, w: W.CW, h: W.CH, tone: toneOf(r.floor), origin: m.origin, sunR: m.sunR, alpha: m.alpha !== false, built: 0, ink: 0, fade: 1 });
    s.lit = 0; s.away = 1;
    if (m.bbox) { s.foot[0] = (m.bbox[0] + m.bbox[2]) / 2; s.foot[1] = m.bbox[3]; }
    s.fx.kind = { terrain: 1, palette: 2, tectonics: 3, interface: 4 }[r.id] || 0; s.fx.k = 1;
    return s;
  });

  // ─────────────────────────────────────────── textures ───────────────────────────────────────────
  const tex = ROOMS.map(() => ({ lo: 0, hi: 0, fails: 0, wait: {} }));      // 0 none · 1 loading · 2 ready · −1 failed
  let failedRooms = 0, dead = false;
  const srcOf = (n, level) => { const src = manifest.rooms[n - 1].src, phone = L.phone; return level === "lo" ? (phone ? src[320] : src[800]) : (phone ? src[800] : src[1600]); };
  function loadTex(n, level) {
    const tx = tex[n - 1];
    if (tx[level] === 2) return Promise.resolve(true);
    if (tx[level] === -1) return Promise.resolve(false);
    if (tx.wait[level]) return tx.wait[level];
    tx[level] = 1;
    const attempt = () => new Promise((res) => {
      const img = new Image(); img.decoding = "async";
      img.onload = () => { const go = () => res(img); img.decode ? img.decode().then(go, go) : go(); };
      img.onerror = () => res(null);
      img.src = srcOf(n, level);
    });
    tx.wait[level] = attempt().then((img) => img || attempt()).then((img) => {
      tx.wait[level] = null;
      if (dead) return false;
      if (!img) {
        tx[level] = -1;
        if (level === "lo" && ++failedRooms >= 3 && onFatal) onFatal(current2Room());
        return false;
      }
      stage.setTexture(ROOMS[n - 1].id, img, level); tx[level] = 2;
      return true;
    });
    return tx.wait[level];
  }
  // ── depth maps (manifest.depth; without it, or if one fails, that picture simply stays flat) ──
  // A room's map is fetched once its colour picture is on the stage and the room is the one in the frame or beside it.
  const depthList = manifest.depth && Array.isArray(manifest.depth.rooms) && typeof stage.setDepth === "function" ? manifest.depth.rooms : null;
  const depthSt = ROOMS.map(() => 0);                                   // 0 none · 1 loading · 2 ready · −1 failed
  const loadPic = (src) => new Promise((res) => { const img = new Image(); img.decoding = "async"; img.onload = () => { const go = () => res(img); img.decode ? img.decode().then(go, go) : go(); }; img.onerror = () => res(null); img.src = src; });
  const whenIdle = (fn) => { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 400 }); else setTimeout(fn, 80); };
  function loadDepth(n) {
    const d = depthList && depthList[n - 1];
    if (!d || !d.src || depthSt[n - 1] !== 0 || dead) return;
    depthSt[n - 1] = 1;
    // (the upload waits for a quiet moment: it must not cost the walk a frame)
    loadPic(d.src).then((img) => { if (dead) return; if (!img) { depthSt[n - 1] = -1; return; } whenIdle(() => { if (!dead) depthSt[n - 1] = stage.setDepth(ROOMS[n - 1].id, img) ? 2 : -1; }); });
  }
  let towerDepth = 0;
  function loadTowerDepth() {
    const d = manifest.depth && manifest.depth.tower;
    if (!d || !d.src || towerDepth || dead || typeof stage.setCoverDepth !== "function") return;
    towerDepth = 1;
    loadPic(d.src).then((img) => { if (img && !dead) whenIdle(() => { if (!dead) stage.setCoverDepth(img); }); });
  }
  // ── the relay's figures (manifest.figures; without it the cover picture stays as painted) ──
  const figList = manifest.figures && Array.isArray(manifest.figures.list) && typeof stage.setFigure === "function" ? manifest.figures.list : null;
  let figsAsked = false;
  function loadFigures() {
    if (!figList || figsAsked || dead) return;
    figsAsked = true;
    figList.slice(0, 5).forEach((f, i) => { if (f && f.src && f.box && f.part && f.part.pivot) loadPic(f.src).then((img) => { if (img && !dead) whenIdle(() => { if (!dead) stage.setFigure(i, img, { box: f.box, pivot: f.part.pivot }); }); }); });
  }
  // Each figure does its one small thing, in a loop: s = seconds into the loop → −1…1 of the angle its part may turn.
  const wave = (x) => Math.sin(x * 6.2832);
  const FIG_ACT = [
    (s) => wave(s * 1.7) * 0.55 * (0.45 + 0.55 * Math.max(0, wave(s * 0.31))) + 0.3 * wave(s * 0.155),      // Learn: the pen writes a few words, stops to think, writes on
    (s) => { const k = (s * 0.42) % 1; return (k < 0.62 ? io2(k / 0.62) : 1 - io2((k - 0.62) / 0.38)) * 1.7 - 0.85; },   // Draw: a long line ruled across the board, and back for the next
    (s) => { const k = (s * 0.3) % 1; return k < 0.5 ? -io2(k / 0.5) : k < 0.66 ? -1 + out3((k - 0.5) / 0.16) : 0; },  // Make: the block is lifted, and set
    (s) => { const k = (s * 0.36) % 1; return (k < 0.55 ? io2(k / 0.55) : 1 - io2((k - 0.55) / 0.45)) * 1.8 - 0.9; },   // Finish: the brush sweeps its arc of blue
    (s) => { const k = (s * 0.26) % 1; return k < 0.6 ? Math.sin(Math.PI * io2(k / 0.6)) * (0.8 + 0.2 * wave(k * 5)) : 0; },   // Live: the roll of drawings is raised in greeting
  ];
  let figAt = -1, figT0 = 0;
  // `lo` pictures stream by floor, in route order, two at a time: the floor the reader is on and the one above it
  let streamI = 0, streamEnd = 0, pumps = 0;
  function streamTo(last) {
    streamEnd = Math.max(streamEnd, Math.min(15, last));
    const next = () => { if (dead || streamI >= streamEnd) { pumps--; return; } const n = ++streamI; loadTex(n, "lo").then(next); };
    while (pumps < 2 && streamI < streamEnd) { pumps++; next(); }
  }
  // the first floor's pictures are fetched when the reader first moves (the cover and the relay come long before them)
  const streamAll = () => {
    if (window.scrollY > 4) return streamTo(5);
    const go = () => { window.removeEventListener("scroll", go); streamTo(5); };
    window.addEventListener("scroll", go, { passive: true });
  };
  const streamFor = (n) => streamTo((ROOMS[n - 1].floor + 2) * 5);
  // the larger picture is only fetched where the smaller one would be stretched on this screen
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
  // ── the relay close-ups: sharper cuts of the cover picture, one per hand (manifest.hands; without it nothing changes) ──
  const handList = manifest.hands && Array.isArray(manifest.hands.list) && typeof stage.setDetail === "function" ? manifest.hands.list : null;
  const handSt = [0, 0, 0, 0, 0].map(() => ({ s: 0, img: null }));     // 0 none · 1 loading · 2 ready · −1 failed
  const slotHas = [-1, -1];
  let handBusy = false;
  function handFile(i) {
    try {
      const wide = vw >= 900, hl = handList[i], h = hl && (wide ? hl.wide : (vw <= 0.6 * vh && hl.phone) || hl.tall); if (!h || !h.rect || !h.src) return null;
      // how much of the master's resolution this screen can show at the close-up's zoom
      const need = ((wide ? 2.25 : 1.9) * vh * stage.dpr) / ((manifest.hands.masterPx && manifest.hands.masterPx[1]) || 3600);
      const keys = Object.keys(h.src).map(Number).sort((a, b) => a - b); if (!keys.length) return null;
      const key = need > (wide ? 0.6 : 0.75) ? keys[keys.length - 1] : keys[0];
      return { src: h.src[key], rect: h.rect };
    } catch (e) { return null; }
  }
  /** Keep the close-ups of hands i and i+1 on the stage (slot = index % 2, so neighbours never share one). */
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
        // the upload waits for a quiet moment: it must not cost the walk a frame
        handBusy = true;
        const put = () => { handBusy = false; if (dead) return; if (stage.setDetail(k % 2, st.img, f.rect)) slotHas[k % 2] = k; else st.s = -1; };
        if (window.requestIdleCallback) requestIdleCallback(put, { timeout: 300 }); else setTimeout(put, 60);
      }
      return;                                               // one thing at a time
    }
  }

  const awaitLo = (n, ms = 1200) => Promise.race([loadTex(n, "lo"), new Promise((r) => setTimeout(r, ms))]);

  // ─────────────────────────────────────────── layout ───────────────────────────────────────────
  let vw = 0, vh = 0, L = null, U = 1, R0 = 5.5, capR = 0.7;
  let cam2 = [], cam1 = [], pieces = [], streetCircle = { x: 0, y: 0, r: 100 }, posterView = null;
  let top1 = 0, len1 = 1, top2 = 0, len2 = 1, joinY = 0, stops = [], pendingY = -1;
  const view = stage.view;
  const mk = (wx, wy, sx, sy, unit) => ({ x: wx - (sx - vw / 2) / unit, y: wy + (vh / 2 - sy) / unit, unit });
  const sunW = (n) => { const c = L.cells[n - 1], m = manifest.rooms[n - 1]; return [c.x + m.origin[0] * c.w, c.y + m.origin[1] * c.h, m.sunR * c.h]; };
  // per-room measurements made by layoutDOM: how far the masthead rises above the floor line (world units),
  // the height of the caption (px), and per floor the screen y of the floor line at rest
  const mastBase = new Array(15).fill(-0.6);                 // world y of each masthead's baseline (party walls stop under it)
  const above = new Array(15).fill(0.62), capPx = new Array(15).fill(170), floorSy = [0, 0, 0], roomSy = new Array(15).fill(0);
  const floorDx = (f) => (L.phone ? 0 : f === 1 ? -0.07 : f === 2 ? 0.07 : 0);      // each floor has its own axis
  const restDx = (f, n) => floorDx(f) + (n ? L.variantDx(n) : 0);                     // and each room one of three layouts
  /** The rest framing of room n: ONE room, centred on its floor's axis, the floor line at that floor's rest height. */
  function restN(n) {
    const c = L.cells[n - 1], f = c.floor;
    return mk(c.cx + restDx(f, n), L.floorY(f), L.screenCx, roomSy[n - 1] || floorSy[f] || vh * 0.62, U);
  }
  const shiftX = (v, dx) => ({ x: v.x + dx, y: v.y, unit: v.unit });
  /**
   * The stair beside room n (05, 10 or 15), composed: the room stays in the frame, the stair tower stands whole
   * at the edge of the screen. `high` is the view after the chapter flood: the turn of the stair low in the frame,
   * the next floor coming down into view.
   */
  function stairView(i, high) {
    const st = L.stairs[i], right = st.side === "right", n = i * 5 + 5;
    if (L.phone) {
      // the camera pulls back: the room whole, the whole stair beside it, both floors' lines in the frame
      const z = (vw - 28) / (1.8 * U), unit = U * z, fl = high && i < 2 ? i + 1 : i;
      const sy = Math.round(vh * (high ? 0.5 : 0.66));
      return right ? mk(W.XR + W.SW, L.floorY(fl), vw - 14, sy, unit) : mk(-W.SW, L.floorY(fl), 14, sy, unit);
    }
    const edge = L.phone ? 12 : 40, tc = right ? W.XR + W.SW / 2 : -W.SW / 2;
    const half = (L.phone ? W.SW / 2 - 0.1 : W.SW / 2) * U;                             // phones: the outer wall may leave the frame, the flights may not
    const tsx = right ? vw - edge - half : L.rail + edge + half;                         // where the tower's centre goes
    const base = restN(high ? n + 1 : n);
    const sx = (tc - base.x) * U + vw / 2;                                               // where it is at rest
    const dx = right ? Math.max(0, sx - tsx) : Math.min(0, sx - tsx);
    const v = shiftX(base, dx / U);
    // the turn of the stair must be in the frame
    const turnSy = (st.turn[1] - v.y) * U + vh / 2;
    if (!high) { const need = L.bar + 34 - turnSy; if (need > 0) v.y -= need / U; }
    else v.y += (turnSy - vh * 0.93) / U;
    return v;
  }
  /**
   * The section view of a climb: the camera stands back until a storey and a half fits the frame, the stair tower
   * whole at the edge of the screen. `high` is the same view one storey up. i = −1 is the entry: the door tower.
   */
  function climbView(i, high) {
    if (L.phone && i >= 0) return stairView(i, high);
    const right = i === 0 || i === 2, fl = i < 0 ? 0 : high ? i + 1 : i;
    if (L.phone) { const unit = (vw - 28) / 1.8; return mk(-W.SW, L.floorY(0), 14, Math.round(vh * 0.62), unit); }
    const z = clamp((vh - L.bar - L.foot) / (1.62 * L.FP * U), 0.5, 0.78), unit = U * z;
    const sy = Math.round(vh * (i < 0 ? 0.74 : high ? 0.66 : 0.72)), edge = Math.max(72, 0.06 * vw);
    return right ? mk(W.XR + W.SW, L.floorY(fl), vw - edge, sy, unit) : mk(-W.SW, L.floorY(fl), L.rail + edge, sy, unit);
  }
  /** Climbing to the roof: room 15 and the last stair, with the roof line near the top of the frame. */
  function roofView() {
    const v = stairView(2, false);
    if (L.phone) return v;
    const roofSy = (L.roofY - v.y) * U + vh / 2, need = L.bar + 46 - roofSy;
    if (need > 0) v.y -= need / U;
    return v;
  }

  function buildCameras() {
    // act 2
    const K = [];
    const key = (t, v, e) => K.push({ t, v, e: e || null });
    // the entry: the reader stands in the street, the door tower and the first rooms in the frame as a section
    // drawing, and walks in with the dot (the camera pushes in to room 01 as the dot rolls to it)
    const enterView = climbView(-1, false);
    key(0, enterView);
    key(S.rooms[0].s - 0.22, enterView);
    for (const r of S.rooms) {
      const v = restN(r.n), dir = r.floor === 1 ? -1 : 1;
      key(r.a, shiftX(v, -0.01 * dir), io2);            // a slow track through the dwell, centred where the walk rests
      key(r.e, shiftX(v, 0.01 * dir));
      if (r.n === 5 || r.n === 10) {
        // the climb: the camera stands back from the room, then rises a whole storey with the dot (no cut: the next
        // floor comes down into the frame); after the chapter flood it pushes in to the first room of that floor
        const st = S.stairs[r.n / 5 - 1];
        key(st.s + CLIMB.hop, climbView(st.f, false), io2);
        key(st.s + CLIMB.top, climbView(st.f, true), io2s);
        key(st.s + CLIMB.shrink + 0.04, climbView(st.f, true));
      }
    }
    const rf = S.roof;
    posterView = L.poster();
    key(rf.s + 0.36, roofView(), io2);
    key(rf.s + 0.46, roofView());
    key(rf.s + 1.0, posterView, io2);
    key(S.T, posterView);
    cam2 = K;

    // act 1: the cover camera (v3 shots)
    const wide = vw >= 900, P = (u, v, sx, sy, z) => stage.place(u, v, sx, sy, z);
    const shot = {
      cover: wide ? P(0.35, 0.5, 0.24, 0, 0.98) : vh < 700 ? P(0.35, 0.5, 0.04, 0.185, 0.53) : P(0.35, 0.5, 0.04, 0.21, 0.56),
      hand: (u, v) => (wide ? P(u, v, -0.21, 0.02, 2.25) : P(u, v, 0, -0.17, 1.9)),
      end: wide ? P(0.35, 0.5, -0.2, 0, 0.96) : P(0.35, 0.5, 0, -0.14, 0.6),
    };
    // phones: the picture stands in the clear band between the last line of the copy and the film button, with air on
    // both sides of it (nothing of the tower, its sun or its birds under the words, the button clear of its base)
    if (vw < 600) {
      const stageEl = el.cover.querySelector(".act-stage"), lede = el.cover.querySelector(".cover-lede"), play = el.cover.querySelector(".play");
      const topIn = (n) => { let y = 0; while (n && n !== stageEl) { y += n.offsetTop; n = n.offsetParent; } return y; };
      if (stageEl && lede && play && play.offsetHeight) {
        const a = topIn(lede) + lede.offsetHeight + 22, b = topIn(play) - 12, V0 = 0.085, V1 = 0.925;      // the drawn tower, top of the birds to the foot of the steps
        if (b - a > 120) {
          const z = Math.min(shot.cover.zoom, (b - a) / ((V1 - V0) * vh)), c = P(0.35, 0.5, 0.04, 0, z);
          c.cy = V0 - (a / vh - 0.5) / z; shot.cover = c;
        }
      }
    }
    const C = [{ t: 0, v: shot.cover }, { t: 0.15, v: shot.cover }];
    HANDS.forEach((h, i) => {
      const v = shot.hand(h.at[0], h.at[1]);
      C.push({ t: i === 0 ? 1.15 : A.hand(i) + 0.2, v, e: io2 });
      C.push({ t: i < 4 ? A.hand(i) + 0.8 : A.e, v });
    });
    C.push({ t: A.e + 1.2, v: shot.end, e: io2 }, { t: A.T, v: shot.end });
    cam1 = C;
    // the grid bubble sits on the figure; its leader runs to the caption column (no gradient panel hides the picture now)
    if (el.callout) {
      const cx = (wide ? 0.29 : 0.5) * vw, padPx = clamp(0.05 * vw, 20, 84), line = el.callout.querySelector(".line");
      el.callout.style.left = cx + "px"; el.callout.style.top = (wide ? 0.52 : 0.33) * vh + "px";
      if (line) line.style.width = wide ? Math.max(0, vw - padPx - Math.min(0.4 * vw, 520) - cx - 54) + "px" : "";
    }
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
    else { out.x = lerp(a.v.x, b.v.x, k); out.y = lerp(a.v.y, b.v.y, k); out.unit = lerp(a.v.unit, b.v.unit, k); }
    return i;
  }

  // The dot in act 2: a list of pieces, each [t0, t1) with a function of k (0…1) that fills `D`.
  //   world pieces set D.wx, D.wy (world), D.r (px), D.a; flood pieces also set D.flood (0 = dot size … 1 = covers the stage).
  const D = { on: false, wx: 0, wy: 0, sx: 0, sy: 0, r: 0, a: 1, flood: -1, screen: false, c: [232, 73, 15], rTo: 0, w: 0, c2: null, core: 0, wipe: 0 };
  function buildPieces() {
    const P = [], B = L.bubbles.map((b) => [b.x, b.y]);
    const add = (t0, t1, f) => P.push({ t0, t1, f });
    // `sit` = 1: the dot stands ON the line (its bottom touches it); 0: it is centred on the point (a sun)
    const at = (p, r = R0, a = 1, sit = 1) => { D.wx = p[0]; D.wy = p[1]; D.r = r; D.a = a; D.sit = sit; };
    // rolling: it leans into its travel (a little wider than tall while it is fast), and it is on the line (`walk`: it may idle there)
    const roll = (pts) => (k) => { at(W.along(pts, io2(k))); D.sq = -0.16 * Math.sin(Math.PI * k); D.walk = true; };
    // a hop up the treads: tall in the air, flat as it lands on each tread
    const hops = (from, treads, lift) => (k) => {
      at(W.hop(from, treads, k, lift));
      const f = clamp(k) * treads.length, kk = f - Math.floor(f);
      D.sq = 0.3 * Math.sin(Math.PI * kk) - 0.34 * Math.exp(-kk * 7) - 0.34 * Math.exp(-(1 - kk) * 7); D.walk = k <= 0 || k >= 1;
    };
    const arc = (a, b, lift, s0, s1, g0 = 1, g1 = 1) => (k) => { const e = io2(k); at([lerp(a[0], b[0], e), lerp(a[1], b[1], e) - Math.sin(Math.PI * e) * lift], R0 * lerp(g0, g1, e), 1, lerp(s0, s1, e)); D.sq = 0.26 * Math.sin(Math.PI * k) - 0.3 * Math.exp(-k * 9) * s0 - 0.3 * Math.exp(-(1 - k) * 9) * s1; };
    const drop = (n) => { const s = sunW(n), b = B[n - 1]; return (k) => { arc(s, b, 0.05, 0, 1)(k); D.a = prog(k, 0, 0.3); }; };
    // landing: the dot reaches the sun, swells, and is gone as the picture's own sun opens from that very point
    const land = (n) => { const s = sunW(n); return (k) => { at(s, R0 * lerp(1.5, 2.4, out3(k)), 1 - prog(k, 0.35, 0.95), 0); }; };
    const hide = () => { D.a = 0; };
    const ink = (c) => { D.c[0] = c[0]; D.c[1] = c[1]; D.c[2] = c[2]; };
    // A flood in a floor's ink always keeps the orange dot at its heart: `core` is how far that dot has opened (0…1).
    const grow = (p, tone) => (k) => { at(p); D.flood = in2(k); ink(tone); D.core = 1 - smooth(k, 0.5, 0.95); D.grow = true; };
    const shrink = (p, tone) => (k) => { at(p); D.flood = 1 - io2(k); ink(tone); D.core = smooth(k, 0, 0.35); };

    // enter: full flood, then it shrinks into the dot at the street door
    const door = L.route.door[1];
    // orange gives way to indigo as a second disc opening inside the flood (never a blend of the two inks)
    add(0, 1.0, (k) => { at(door); D.flood = 1; const w = prog(k, 0.46, 0.58); if (w >= 1) ink(RGB.indigo); else if (w > 0) { D.wipe = io2(w); D.c2 = RGB.indigo; } });
    add(1.0, 1.3, shrink(door, RGB.indigo));

    for (const r of S.rooms) {
      const n = r.n, sun = sunW(n), first = n === 1 || n === 6 || n === 11;
      const t = r.s;
      // the dot leaves a room's sun while that room is still in the frame, rolls to the next, rises and BECOMES its sun:
      // it lands just before the sun lights (frame() lights it from LIT0 on) and the room develops from there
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
        add(s + CLIMB.top, s + CLIMB.full, grow(topP, tone));           // it lands on the next floor and that floor's colour floods out of it
        add(s + CLIMB.full, s + CLIMB.shrink, () => { at(topP); D.flood = 1; ink(tone); });
        add(s + CLIMB.shrink, s + CLIMB.small, shrink(topP, tone));
        add(s + CLIMB.small, s + st.d, (k) => { at(topP); D.walk = true; });
      }
    }
    // the roof: up the last stair, along the roof line to where the sun rises
    const rf = S.roof.s, rr = L.route.roof, up = rr.treads.concat([rr.post[0]]);
    add(rf, rf + 0.05, drop(15));
    add(rf + 0.05, rf + 0.12, roll(rr.pre));
    add(rf + 0.12, rf + 0.42, hops(rr.pre[1], up, 0.045));
    add(rf + 0.42, rf + 0.7, roll(rr.post));
    add(rf + 0.7, rf + 0.76, (k) => at([L.sun.x, L.roofY - 0.1 * io2(k)], lerp(R0, R0 * 1.6, k)));
    add(rf + 0.76, S.street.s + 0.02, hide);
    // the street. The dot comes forward out of the roof sun and floods the stage (nothing shows through it);
    // the flood then shrinks onto the exact circle of the street picture's sun and thins away, so the tower that
    // stands in front of that sun develops through it instead of popping in.
    const ss = S.street.s;
    const sunS = () => { D.screen = true; D.sx = (L.sun.x - view.x) * view.unit + vw / 2; D.sy = (L.sun.y - view.y) * view.unit + vh / 2; };
    add(ss + 0.02, ss + SF, (k) => { sunS(); D.flood = in2(k); D.rTo = 3; D.a = 1; });
    add(ss + SF, ss + SF + 0.04, () => { D.screen = true; D.sx = streetCircle.x; D.sy = streetCircle.y; D.flood = 1; D.a = 1; D.rTo = streetCircle.r; });
    // While it shrinks the flood prints like an ink over the street picture (`darken`): on paper and on the picture's
    // own sun it is the same flat orange, but the tower's darker tones show through it, so the tower is never hidden
    // behind a flat disc. The picture itself comes up under the flood (tl2), so nothing pops.
    add(ss + SF + 0.04, ss + 0.8, (k) => { D.screen = true; D.sx = streetCircle.x; D.sy = streetCircle.y; D.flood = 1 - io2(prog(k, 0, 0.72)); D.a = 1 - smooth(k, 0.5, 1); D.rTo = streetCircle.r; D.blend = true; });
    add(ss + 0.8, S.T + 1, hide);
    pieces = P;
  }
  const ORANGE = [232, 73, 15];
  let pi = 0, quiet = false, idle = 0, lifeT = 0;
  /** Where the dot was at story time t (for its trail): fills `out` {on, x, y} without disturbing the dot itself. */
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
      // at rest on a line it does not stand still: every couple of seconds a small hop on the spot
      let sq = D.sq;
      if (D.walk && idle > 0.4) { const ph = (lifeT % 2.3) / 0.46; if (ph < 1) { D.lift = Math.sin(Math.PI * ph) * R0 * 0.85 * D.sit; sq = 0.24 * Math.sin(Math.PI * ph) - 0.3 * Math.exp(-ph * 8) - 0.3 * Math.exp(-(1 - ph) * 8); } }
      // squash and stretch: sq > 0 is tall, sq < 0 is flat; its foot stays on the line
      D.rx = D.r * (1 - 0.62 * sq); D.ry = D.r * (1 + sq);
    }
    if (!D.screen) { D.sx = (D.wx - view.x) * view.unit + vw / 2; D.sy = (D.wy - view.y) * view.unit + vh / 2 - D.sit * Math.min(D.ry || D.r, R0 * 2) - D.lift; }
    if (D.flood >= 0) D.r = D.flood >= 1 ? 1e5 : geo(D.rTo, coverR(D.sx, D.sy), D.flood);
    // the second ink inside the flood: a wipe from the middle of the stage, or the orange dot at the flood's own centre
    if (D.wipe > 0 && D.c2) { D.w = D.wipe * (Math.hypot(vw, vh) / 2 + 2); D.wx2 = vw / 2; D.wy2 = vh / 2; }
    else if (D.core > 0) {
      const big = Math.min(D.r, coverR(D.sx, D.sy));
      D.w = D.core * Math.max(R0 * 1.9, big * (D.grow ? 0.34 : 0.3)); D.wx2 = D.sx; D.wy2 = D.sy; D.c2 = ORANGE;
    }
    D.on = D.a > 0.002;
  }

  // The roof sun (an element under the canvas).
  const SUN = { on: false, x: 0, y: 0, r: 0 };
  function sunAt(t) {
    const tr = t - S.roof.s, ts = t - S.street.s;
    SUN.on = tr >= 0.76 && ts < SF;                      // from the street flood on, #dot is the dot again
    if (!SUN.on) return;
    const k = io2(prog(tr, 0.76, 1.12));
    const wy = lerp(L.roofY - 0.1, L.sun.y, k);
    SUN.x = (L.sun.x - view.x) * view.unit + vw / 2; SUN.y = (wy - view.y) * view.unit + vh / 2;
    SUN.r = lerp(R0 * 1.6, L.sun.r * view.unit, k);
    // The sun stands ON the second-floor line, like a sun on the horizon: nothing of it shows below that line, so
    // every room label of the poster is on clear paper. (The dot that floods the stage comes forward from its centre.)
    const fy = ((L.grid ? L.sun.y : L.floorY(2)) - view.y) * view.unit + vh / 2;
    SUN.cut = clamp((SUN.y + SUN.r - fy) / (2 * SUN.r), 0, 0.6);
  }

  // ─── mastheads, captions, line-work: laid out at rest scale (1 world unit = U px) ───
  let lineEls = null;
  const mastShort = new Array(15).fill(0);
  const HIDE = 0.24;                                     // how much of the cap height the model may hide (three quarters of every letter always clear it)
  // a model with a tall, narrow top (the tree of room 12) would blot out whole letters: its name stands higher
  const HIDE_OF = { school: 0.06, keystone: 0.1, terrain: 0.04, palette: -0.05, "common-ground": 0.0 };     // Terrain and Palette: a hidden foot turns the E into an F
  const hideOf = (i) => (HIDE_OF[ROOMS[i].id] !== undefined ? HIDE_OF[ROOMS[i].id] : HIDE);
  const mastM = { fa: 0.95, fd: 0.3 };                      // the masthead face: ascent and descent per px of font size
  const fontM = { asc: 0.72, fa: 0.95, fd: 0.3, left: 0 };   // the poster word's metrics per px of font size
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
    } catch (e) { /* keep the defaults */ }
  }
  function layoutDOM() {
    const px = (v) => Math.round(v * U * 100) / 100 + "px";
    el.over.style.setProperty("--u", U + "px"); el.under.style.setProperty("--u", U + "px");
    root.style.setProperty("--bubble", L.bubblePx + "px");
    root.style.setProperty("--k", L.k.toFixed(3));        // caption type scales with the viewport
    ROOMS.forEach((r, i) => {
      const c = L.cells[i], k = L.caps[i], a = rooms[i], fy = L.floorY(c.floor);
      a.style.left = px(k.x); a.style.top = px(fy); a.style.width = px(k.w); a.style.height = px(k.h);
      const box = (e) => { if (!e) return; e.style.left = px(c.x - k.x); e.style.top = px(c.y - fy); e.style.width = px(c.w); e.style.height = px(c.h); };
      box(figs[i]); box(pinBoxes[i]); box(evBoxes[i]);
      // (phones: the poster is a sheet of three rooms to a row; each link stands where its room will be on that sheet)
      const g = L.grid ? L.grid[i] : null, gx = g ? g.x + 0.06 : c.x, gy = g ? g.y : c.y, gw = g ? g.w - 0.12 : c.w, gh = g ? g.h : c.h;
      gos[i].style.left = px(gx); gos[i].style.top = px(gy); gos[i].style.width = px(gw); gos[i].style.height = px(gh);
      gos[i].style.setProperty("--ly", px((g ? g.base : fy) - gy));     // the line the room stands on, measured from the top of the picture
    });
    // how tall is each caption really? (the frame is composed around it)
    rooms.forEach((a, i) => {
      let h = 0;
      for (const ch of a.children) if (ch.matches(".room-name,.room-line,.room-tag,.room-extra,.room-meta")) h = Math.max(h, ch.offsetTop + ch.offsetHeight);
      capPx[i] = h > 40 ? h : (L.phone ? 190 : 172) * L.k;
    });

    // Palette pins: over the picture, from the manifest (inline, so it holds whatever unit --x / --y carry)
    const pinList = manifest.pins && manifest.pins.palette;
    if (pinList && pinBoxes[7]) $$(".pin", pinBoxes[7]).forEach((p, i) => { if (pinList[i]) { p.style.left = (pinList[i].x * 100).toFixed(2) + "%"; p.style.top = (pinList[i].y * 100).toFixed(2) + "%"; } });

    // Atelier's canvas: around the model, down to its floor line (its pixels are only made when the reader first paints)
    {
      const c = L.cells[5], x0 = c.x - 0.34, y0 = c.y - 0.16, w = c.w + 0.68, h = L.floorY(c.floor) - y0 - 0.012;
      if (!inkC) { inkC = document.createElement("canvas"); inkC.className = "atelier-ink"; inkC.setAttribute("aria-hidden", "true"); underWorld.append(inkC); inkX = inkC.getContext("2d"); }
      inkBox = { x: x0 * U, y: y0 * U, w: w * U, h: h * U, d: Math.min(1.5, window.devicePixelRatio || 1) };
      inkC.style.left = px(x0); inkC.style.top = px(y0); inkC.style.width = px(w); inkC.style.height = px(h);
      inkC.width = inkC.height = 1; inkAny = false; inkLast = null; inkC.classList.remove("on");
    }
    ACT.forEach((a) => { a.key = ""; });
    ACTS[0](ACT[0], sprites[0], 0, 0, 0, false, 0);          // the crop marks stand around the sitter

    // ── mastheads: anchored to the model. The baseline sits HIDE cap heights below the very top of the model,
    //    so the top 60% of every letter clears it and the name reads as a word. ──
    measureCap();
    const framePad = (() => { const d = document.createElement("i"); d.style.cssText = "position:absolute;visibility:hidden;width:var(--pad);height:0"; el.under.append(d); const v = d.offsetWidth; d.remove(); return v || 36; })();       // the page margin (the bar's own)
    const LH = 0.86;
    const T = L.bar + 10, Bt = vh - L.foot - 6;
    // the bar is transparent: a masthead may rise into its band where it stays clear of the bar's own items
    let barL = L.rail + 220, barR = vw - 240;
    try {
      const lg = $("#bar .bar-logo"), nv = $("#bar .bar-nav");      // inside the building the desktop bar keeps only its pill
      if (lg) { const r = lg.getBoundingClientRect(); if (r.width) barL = r.right; }
      if (nv) { const r = nv.getBoundingClientRect(); if (r.width) barR = Math.min(barR, r.left); }
    } catch (e) { /* keep the guesses */ }
    // THE RULE. Every name is set to one measure. A one-line name is as tall as the measure and the cap limit allow.
    // A long name is a lockup of two lines, each set to the full measure (so the shorter word is the larger), and its
    // model stands one size smaller to give it room. Names of one floor that cannot all be full size step down together.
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
      const maxW = Math.min((two ? 1.08 : 1.26) * U, vw - L.rail - (L.phone ? Math.max(44, 0.115 * vw) : Math.max(76, 2 * framePad + 8)));      // phones: a clear margin on both sides
      let F = (100 * maxW) / w100;
      F = two ? Math.min(F, (0.52 * W.CH * U) / (LH * prev + capR * rl)) : Math.min(F, (0.3 * W.CH * U) / capR);
      const csx = L.screenCx - restDx(c.floor, c.n) * U;                                // the cell's centre on screen at rest
      const model = (L.floorY(c.floor) - (c.y + bb[1] * c.h)) * U;                 // px from the floor line up to the top of the model
      const rise = (f) => (1 - hideOf(i)) * capR * f * rl + LH * f * prev;              // px the letters stand above the model
      return { m, i, c, bb, two, spans, w100, F, csx, model, rise, rl, prev, floor: c.floor };
    });
    const need = (o) => o.model + o.rise(o.F);
    // phones: every name starts at the same distance under the bar; the caption hangs under the model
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
        // (where the name really stands at rest: ranged left or right, and kept inside the page frame)
        const x0 = clamp(o.csx - w / 2 + (vr0 === "B" ? -1 : vr0 === "C" ? 1 : 0) * 0.3 * U, lo0, Math.max(lo0, hi0 - w));
        const clear = x0 > barL + 28 && x0 + w < barR - 28;
        o.top = L.phone ? T : clear && !o.two ? 58 : T + 4;      // a two-line name never rises into the bar's band
        // (phones: what paper is left over is shared, a little more of it above the name than under the caption)
        if (L.phone) { const sp = Bt - T - need(o) - capPx[o.i]; roomSy[o.i] = Math.round(Math.min(T + Math.max(lead, clamp(sp * 0.56, 2, 120)) + need(o), Bt - capPx[o.i] + (vh < 700 ? 18 : 0))); }
        // desktop: a two-line name takes the height it needs: its floor line may sit lower than its neighbours' (the camera dips once on that floor)
        else roomSy[o.i] = o.two ? Math.round(clamp(o.top + need(o), floorSy[f], Math.max(floorSy[f], Bt - capPx[o.i] - 10))) : floorSy[f];
        o.fit = Math.min(1, (roomSy[o.i] - o.top - o.model) / o.rise(o.F));
        mastShort[o.i] = L.phone ? Math.max(0, o.rise(o.F) * (1 - o.fit)) / Math.max(1, o.model) : 0;      // what the name lacks, as a share of its model
        if (!o.two && !L.phone) kf = Math.min(kf, o.fit);
      }
      // a name that would not fit above its model is set smaller; on a desktop floor the one-line names step down together
      for (const o of R) o.F = Math.max(22, o.F * (o.two || L.phone ? o.fit : kf));
    }
    M.forEach((o) => {
      const { m, c, bb, two, F } = o, cap = capR * F * o.rl, w = (o.w100 * F) / 100;
      m.style.fontSize = F.toFixed(2) + "px";
      // the baseline of the last line, from the top of the block (line boxes are LH or 1 font sizes tall)
      const lh = two ? LH : 1, base = o.prev * lh * F + ((lh - mastM.fa - mastM.fd) * F * o.rl) / 2 + mastM.fa * F * o.rl;
      const yb = (c.y + bb[1] * c.h) * U + hideOf(o.i) * cap;
      // layout B ranges the name from the left margin of the page, C from the right; A centres it on the model
      const vr = L.variant(c.n), off = vr === "B" ? -1 : vr === "C" ? 1 : 0;
      let left = c.cx * U - w / 2 + off * 0.3 * U;
      // keep it on screen at this room's rest framing
      // (desktop: inside the page frame the bar uses, the same margin on both sides; the drift of the two planes stays inside it too)
      const sx0 = o.csx - w / 2 + off * 0.3 * U, lo = L.rail + (L.phone ? Math.max(20, 0.055 * vw) : framePad), hi = vw - (L.phone ? Math.max(20, 0.055 * vw) : framePad + 4);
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
  /** The poster's word and its line of small type, set against the building like the foot of a printed poster. */
  function layoutPoster() {
    if (!posterView || !posterView.box) return;
    const b = posterView.box;
    root.style.setProperty("--poster-l", b.left.toFixed(1) + "px"); root.style.setProperty("--poster-r", (vw - b.right).toFixed(1) + "px");
    root.style.setProperty("--poster-top", b.top.toFixed(1) + "px"); root.style.setProperty("--poster-bottom", (vh - b.bottom).toFixed(1) + "px");
    root.style.setProperty("--lab", clamp(posterView.unit * 0.1, 12, 18).toFixed(1) + "px");      // the room labels scale with the sheet
    if (b.word) root.style.setProperty("--poster-word", b.word.toFixed(1) + "px"); else root.style.removeProperty("--poster-word");
    root.classList.toggle("poster-tight", !!b.tight);
    if (L.phone) { posterWord.style.fontSize = ""; return; }
    posterWord.style.fontSize = "100px";
    const w100 = Math.max(1, posterWord.offsetWidth), margin = Math.max(30, 0.036 * vh);
    const room = vh - margin - (b.bottom + 0.012 * vh);                       // between the room labels and the bottom margin
    // the line of small type stands to the right of the word on its baseline: the word leaves it room and a clear gap
    const sub = el.poster && el.poster.querySelector(".poster-sub"), subW = sub ? sub.offsetWidth : 320;
    const wide = Math.min((b.right - b.left) * 0.6, b.right - b.left - subW - 40);
    const F = Math.max(48, Math.min(room / fontM.asc, (100 * wide) / w100));
    const baseY = (0.8 * F - (fontM.fa + fontM.fd) * F) / 2 + fontM.fa * F;   // where the baseline is inside the line box
    posterWord.style.fontSize = F.toFixed(1) + "px";
    posterWord.style.left = (b.left + fontM.left * F - 0.012 * F).toFixed(1) + "px";
    posterWord.style.top = (vh - margin - baseY).toFixed(1) + "px";
    root.style.setProperty("--poster-base", margin.toFixed(1) + "px");
  }

  function drawLines() {
    if (!el.lines) return;
    const svg = el.lines; svg.textContent = "";
    const u = (v) => (v * U).toFixed(2);
    // everything is drawn inside one group, clipped (in world px) to the band between the bar and the foot
    const defs = document.createElementNS(NS, "defs"), cp = document.createElementNS(NS, "clipPath"), cr = document.createElementNS(NS, "rect");
    cp.setAttribute("id", "ln-clip"); cp.setAttribute("clipPathUnits", "userSpaceOnUse");
    cr.setAttribute("x", "-200000"); cr.setAttribute("width", "400000"); cr.setAttribute("y", "-200000"); cr.setAttribute("height", "400000");
    cp.append(cr); defs.append(cp); svg.append(defs);
    const g = document.createElementNS(NS, "g"); g.setAttribute("clip-path", "url(#ln-clip)"); svg.append(g);
    const mkEl = (tag, cls, attrs) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); for (const k in attrs) e.setAttribute(k, attrs[k]); g.append(e); return e; };
    const path = (cls, d, extra) => mkEl("path", cls, Object.assign({ d, pathLength: 1 }, extra || {}));
    const SWd = W.SW, XR = W.XR, x0 = -SWd, x1 = XR + SWd, roofY = L.roofY, slab = 6;
    const o = { floors: [], walls: [], stairs: [], on: [], clip: cr };
    // ghost: everything, faint, from the first frame (the towers and stairs apart, so phones can set them aside in the poster)
    let gf = "", gt = "";
    for (let f = 0; f < 3; f++) gf += `M${u(0)} ${u(L.floorY(f))}H${u(XR)}`;
    gt += `M${u(x0)} ${u(0)}V${u(roofY)}M${u(0)} ${u(0)}V${u(roofY)}M${u(XR)} ${u(0)}V${u(roofY)}M${u(x1)} ${u(0)}V${u(roofY)}`;
    L.stairs.forEach((s) => { gt += "M" + s.line.map((p) => u(p[0]) + " " + u(p[1])).join("L"); });
    mkEl("path", "ln ln-ghost", { d: gf }); mkEl("path", "ln ln-ghost ln-tower", { d: gt });
    // ground: a slab under the building, running on as the street, with an earth hatch under it
    const gx0 = x0 - 1.4, gx1 = x1 + 1.4, bx0 = L.phone ? -0.08 : x0 - 0.12, bx1 = L.phone ? XR + 0.08 : x1 + 0.12;
    o.ground = mkEl("rect", "ln-slab ln-ground", { x: u(bx0), y: u(0), width: u(bx1 - bx0), height: slab });
    o.groundL = mkEl("rect", "ln-slab ln-ground ln-ext", { x: u(gx0), y: u(0), width: u(bx0 - gx0), height: slab });
    o.groundR = mkEl("rect", "ln-slab ln-ground ln-ext", { x: u(bx1), y: u(0), width: u(gx1 - bx1), height: slab });
    let h = "";
    for (let x = gx0; x < gx1; x += 0.09) h += `M${u(x)} ${slab + 3}l${-(0.035 * U).toFixed(1)} ${(0.035 * U).toFixed(1)}`;
    o.hatch = mkEl("path", "ln ln-hatch", { d: h });
    // upper floor slabs
    for (let f = 1; f < 3; f++) {
      const r = mkEl("rect", "ln-slab", { x: u(0), y: u(L.floorY(f)), width: u(XR), height: slab });
      r.style.transformOrigin = (f === 1 ? u(XR) : u(0)) + "px 0px";
      o.floors[f] = r;
    }
    // party walls between bays, one set per floor
    for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) {
      const x = c * W.BP + W.CW + (W.BP - W.CW) / 2, y = L.floorY(f);
      // a party wall never runs through a masthead: it stops under the baseline of the names on either side of it
      let topY = y - W.CH - 0.05;
      L.cells.forEach((cell, i) => { if (cell.floor === f && (cell.col === c || cell.col === c + 1)) topY = Math.max(topY, mastBase[i] + 0.02); });
      o.walls.push({ f, c, el: path("ln ln-wall", `M${u(x)} ${u(y)}V${u(Math.min(y - 0.12, topY))}`) });
    }
    // towers, roof with a low parapet, the street door
    o.towerL = path("ln ln-draw ln-tower", `M${u(x0)} ${u(0)}V${u(roofY)}H${u(0)}V${u(0)}`);
    o.towerR = path("ln ln-draw ln-tower", `M${u(XR)} ${u(0)}V${u(roofY)}H${u(x1)}V${u(0)}`);
    const pp = (0.045 * U).toFixed(1);
    o.roof = path("ln ln-draw", `M${u(XR)} ${u(roofY)}H${u(0)}M${u(XR)} ${u(roofY)}v${-pp}H${u(0)}v${pp}`);
    o.roofT = path("ln ln-draw ln-tower", `M${u(x1)} ${u(roofY)}v${-pp}H${u(XR)}M${u(0)} ${u(roofY)}m0 ${-pp}H${u(x0)}v${pp}`);
    const dx = -SWd / 2 - 0.06, dw = 0.085, dh = 0.24;
    o.door = path("ln ln-draw ln-tower", `M${u(dx - dw)} ${u(0)}V${u(-dh)}A${u(dw)} ${u(dw)} 0 0 1 ${u(dx + dw)} ${u(-dh)}V${u(0)}`);
    // the three dog-leg stairs
    L.stairs.forEach((s, i) => { o.stairs[i] = mkEl("polyline", "ln ln-stair ln-tower", { points: s.line.map((p) => u(p[0]) + "," + u(p[1])).join(" "), pathLength: 1 }); });
    lineEls = o;
    lineState = {}; last.clipLn = "";
  }

  function measure() {
    const b = el.stage2;
    const w = b.clientWidth || window.innerWidth, h = b.clientHeight || window.innerHeight;
    const first = !L;
    let keep = null;
    if (first || w !== vw || Math.abs(h - vh) > 120) {
      // a new layout moves every stop: remember where the reader is, as a fraction of the act
      if (!first) { const y = window.scrollY; keep = y >= joinY - 2 ? { z: 0, v: y - joinY } : y >= top2 ? { z: 2, v: (y - top2) / len2 } : { z: 1, v: (y - top1) / len1 }; }
      vw = w; vh = h;
      stage.resize(vw, vh);
      L = W.layout(vw, vh, manifest); U = L.U; R0 = L.phone ? 10 : clamp(13 * L.k, 13, 16);     // the dot is the hero: 20 px on a phone, 26 to 32 px on a desktop
      stage.halftone.cells = L.halftoneCells;
      sprites.forEach((s, i) => { const c = L.cells[i]; s.x = c.x; s.y = c.y; s.w = c.w; s.h = c.h; }); last.pk = -1; zoomS.fill(-1);
      layoutDOM();
      // a phone whose caption leaves the name too little room: that room's model steps down (at most a fifth) and the frame is composed again
      if (L.phone && mastShort.some((v) => v > 0.03)) {
        L = W.layout(vw, vh, manifest, mastShort.map((v) => (v > 0.03 ? clamp(1 - v, 0.8, 1) : 1))); U = L.U;
        sprites.forEach((s, i) => { const c = L.cells[i]; s.x = c.x; s.y = c.y; s.w = c.w; s.h = c.h; }); zoomS.fill(-1);
        layoutDOM();
      }
      buildCameras(); buildPieces(); layoutPoster();
      last.num = -1;
    }
    // the sun of the street picture, from the <img> box, its aspect and its object-fit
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
    // scroll geometry
    const y0 = window.scrollY;
    top1 = el.cover.getBoundingClientRect().top + y0; len1 = Math.max(1, el.cover.offsetHeight - vh);
    top2 = el.building.getBoundingClientRect().top + y0; len2 = Math.max(1, el.building.offsetHeight - vh);
    joinY = el.join ? el.join.getBoundingClientRect().top + y0 : top2 + len2 + vh;
    const s1 = (t) => Math.round(top1 + (t / A.T) * len1), s2 = (t) => Math.round(top2 + (t / S.T) * len2);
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
      else if (name === "join") y = Math.round(joinY);
      return { name, y };
    });
    nav.stops = stops;
    scrollY = y0; dirty = true;
    if (keep) {
      pendingY = Math.round(keep.z === 0 ? joinY + keep.v : keep.z === 2 ? top2 + clamp(keep.v) * len2 : top1 + clamp(keep.v) * len1);
      window.scrollTo(0, pendingY); scrollY = pendingY; direct = 2;
    }
  }

  // ─────────────────────────────────────────── DOM timelines (paused; the ticker sets their time) ───────────────────────────────────────────
  const tl1 = gsap.timeline({ paused: true, defaults: { ease: "power2.inOut" } });
  const tl2 = gsap.timeline({ paused: true, defaults: { ease: "power3.out" } });
  (function act1() {
    const coverKids = $$("#cover .cover > *"), title = $$("#relay .relay-title, #relay .ticks");
    const hands = $$("#relay .hands li"), ticks = $$("#relay .ticks > *"), end = $("#relay .relay-end");
    const ring = el.callout && el.callout.firstElementChild, line = el.callout && (el.callout.querySelector(".line") || el.callout.children[1]);
    gsap.set(title, { autoAlpha: 0 }); gsap.set(hands, { autoAlpha: 0 }); if (end) gsap.set(end, { autoAlpha: 0 });
    if (ring) gsap.set(ring, { scale: 0, opacity: 0 }); if (line) gsap.set(line, { scaleX: 0 });
    const h1 = $("#cover h1");                             // the page's h1 fades but is never hidden from assistive technology
    tl1.to(coverKids.filter((k) => k !== h1), { autoAlpha: 0, y: -36, duration: 0.5, stagger: 0.03 }, 0)
      .to(h1 || {}, { opacity: 0, y: -36, duration: 0.5 }, 0.06)
      .to(title, { autoAlpha: 1, duration: vwNow() < 900 ? 0.3 : 0.45 }, vwNow() < 900 ? 0.1 : 0.3);      // phones: no frame without words
    // phones: the relay's title holds the caption panel until the first hand takes it over
    if (vwNow() < 900) { const rt = $("#relay .relay-title"); if (rt) tl1.to(rt, { autoAlpha: 0, duration: 0.2 }, A.s0 - 0.1); }
    // v3's paper panel behind the captions (a CSS variable on #relay; world.css draws it)
    if (el.relay) tl1.fromTo(el.relay, { "--panel": 0 }, { "--panel": 1, duration: 0.45 }, 0.3).to(el.relay, { "--panel": 0, duration: 0.4 }, A.e);
    hands.forEach((li, i) => {
      const s = A.hand(i), h = li.querySelector("h3, h2"), p = li.querySelector("p");
      if (ring) tl1.fromTo(ring, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(2)", immediateRender: false }, s)
        .to(ring, { scale: 1.6, opacity: 0, duration: 0.3 }, s + 1.04);
      if (line) tl1.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: "power2.out", immediateRender: false }, s + 0.12)
        .to(line, { scaleX: 0, duration: 0.25 }, s + 1.0);
      tl1.fromTo(li, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, immediateRender: false }, s);
      if (h) tl1.from(h, { yPercent: 35, duration: 0.5, ease: "power3.out" }, s);
      if (p) tl1.from(p, { y: 24, opacity: 0, duration: 0.45, ease: "power3.out" }, s + 0.12);
      if (ticks[i]) tl1.fromTo(ticks[i], { "--f": 0 }, { "--f": 1, duration: 1.3, ease: "none" }, s);
      tl1.to(li, { autoAlpha: 0, y: vwNow() >= 900 ? -30 : 0, duration: 0.3 }, s + 1.06);
    });
    tl1.to(title, { autoAlpha: 0, duration: 0.4 }, A.e);
    if (end) {
      tl1.set(end, { autoAlpha: 1 }, A.e + 0.55)
        .from($$("span", end).filter((sp) => sp.parentNode === end), { yPercent: 50, opacity: 0, duration: 0.5, stagger: 0.22, ease: "power3.out" }, A.e + 0.55)
        .to(end, { autoAlpha: 0, duration: 0.4, ease: "power1.in" }, A.flood + 0.3);
    }
    tl1.to({}, { duration: 0.001 }, A.T - 0.001);
  })();
  function vwNow() { return window.innerWidth; }
  (function act2() {
    const card = (key, tin, tout) => {
      const c = $(`#dot .card[data-card="${key}"]`); if (!c) return;
      const kids = Array.from(c.children);
      gsap.set(c, { autoAlpha: 0 });
      tl2.set(c, { autoAlpha: 1 }, tin)
        .set(kids, { y: 46, autoAlpha: 0 }, tin)            // every line starts hidden, not only the first of the stagger
        .fromTo(kids, { y: 46, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.1, stagger: 0.022, immediateRender: false }, tin)
        .to(kids, { y: -34, autoAlpha: 0, duration: 0.07, stagger: 0.012, ease: "power2.in" }, tout - 0.09)
        .set(c, { autoAlpha: 0 }, tout);
    };
    card("enter", 0.04, 0.46);
    card("f0", 0.56, 1.0);
    card("f1", S.stairs[0].s + CLIMB.full - 0.01, S.stairs[0].s + CLIMB.shrink + 0.01);
    card("f2", S.stairs[1].s + CLIMB.full - 0.01, S.stairs[1].s + CLIMB.shrink + 0.01);
    const rf = S.roof.s, ss = S.street.s;
    if (el.poster) {
      // (wide screens: the contents button is for the keyboard only, and shows itself on focus)
      const kids = Array.from(el.poster.children).filter((k) => vwNow() < 900 || !k.classList.contains("poster-open"));
      gsap.set(el.poster, { autoAlpha: 0 });
      tl2.set(el.poster, { autoAlpha: 1 }, rf + 0.98)
        .set(kids, { y: 40, autoAlpha: 0 }, rf + 0.98)
        .fromTo(kids, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.16, stagger: 0.04, immediateRender: false }, rf + 0.98)
        .to(el.poster, { autoAlpha: 0, duration: 0.08, ease: "power1.in" }, ss + 0.1);
    }
    gsap.set(posterWord, { autoAlpha: 0, yPercent: 30 });
    tl2.to(posterWord, { autoAlpha: 1, yPercent: 0, duration: 0.2 }, rf + 0.95)
      .to(posterWord, { autoAlpha: 0, duration: 0.08, ease: "power1.in" }, ss + 0.1);
    if (el.street) {
      const copy = $(".street-copy", el.street), bits = copy ? [$("h2", copy), ...$$(".street-cta > *", copy)].filter(Boolean) : [];
      gsap.set(el.street, { autoAlpha: 0 });
      tl2.set(el.street, { autoAlpha: 1 }, ss + SF);
      if (el.streetImg) { gsap.set(el.streetImg, { opacity: 0 }); tl2.fromTo(el.streetImg, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: "none", immediateRender: false }, ss + SF + 0.04); }
      gsap.set(bits, { autoAlpha: 0, y: 36 });
      // the words come up THROUGH the flood (it prints over them like an ink): no frame of the hand-over is a blank orange page
      if (bits.length) tl2.fromTo(bits, { y: 36, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.16, stagger: 0.04, immediateRender: false }, ss + SF + 0.05);
    }
    tl2.to({}, { duration: 0.001 }, S.T - 0.001);
  })();

  // ─────────────────────────────────────────── state written by the ticker ───────────────────────────────────────────
  let scrollY = window.scrollY, dirty = true, p1 = 0, p2 = 0, direct = 0, lastTime = 0, running = true;
  const par = { x: 0, y: 0 }, railEl = $("#rail"), camV = { x: 0, y: 0 };
  let lastTx = null, lastTy = 0, tilt = false;
  stage.life.amount = 1;                                 // the motion tier is alive at rest (reduced motion never gets here)
  const FLOOR_LOOK = [
    { noise: 0.045, jitter: 0.24, band: 0.17, swell: 0.42 },
    { noise: 0.12, jitter: 0.12, band: 0.2, swell: 0.6 },
    { noise: 0.02, jitter: 1.15, band: 0.3, swell: 0.5 },
  ];
  let override = null;                                   // the dot during a long jump: { x, y, r, c:[r,g,b] }
  let lastT2 = 0, speed = 0, trailOn = 0, tourT = 0, primeStreet = () => {};
  const TR = [{ on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }, { on: false, x: 0, y: 0 }];
  const awayS = new Array(15).fill(1), zoomS = new Array(15).fill(-1);      // stepping in: how far away each room still is (1…0), and the size it is drawn at
  const shown = new Array(15).fill(0), evK = new Array(15).fill(0), evJ = new Array(15).fill(0), evJ0 = new Array(15).fill(0), EV_SEC = [1.4, 3.2, 2.2, 1.7, 1.9];     // what is drawn: the develop and each room's own event take their time
  const last = { clip: "", color: "", dotOn: null, over: "", under: "", sun: "", sunOn: null, here: -1, floor: null, chapter: null, tone: null, stop: -1, hand: -2, relayEnd: false, poster: false, street: false, left: null, mode: null, hudY: -1, poste: null, roofC: null, worldA: -1, zone: -1, hi: -1, s: -1, num: -1 };
  let lineState = {};
  const roomState = new Array(15).fill("");
  const mastState = new Array(15).fill(false), nextState = new Array(15).fill(false), soonState = new Array(15).fill(false);

  /** One step of the timed walk: from p toward `to` (both 0…1 of an act T units long) at about v units a second. */
  const vel = [0, 0];
  function chase(i, p, to, T, v, dt, cap = 0) {
    const gap = (to - p) * T, ag = Math.abs(gap);
    if (ag < 1e-4) { vel[i] = 0; return to; }
    if (ag > 3.5) { vel[i] = 0; return to; }                 // far away (a link, the keyboard): no walk, the page is simply there
    let want = Math.min(v + Math.max(0, ag - 0.5) * 3.4, ag * 5 + 0.1);       // further behind, faster; the last steps ease in
    if (cap > 0) want = Math.min(want, cap);                                    // a climb is seen whole: it plays inside the swipe, never skipped through
    vel[i] += (want - vel[i]) * Math.min(1, dt * 7);
    const step = Math.min(ag, vel[i] * dt);
    return p + (Math.sign(gap) * step) / T;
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
    // a second ink opening inside the flood, as a hard-edged disc from the middle of the stage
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


  // ─────────────────────────────────────────── one action in every room ───────────────────────────────────────────
  // Each room answers the reader's hand in the way of its subject. `A` is that room's state: the hand's place over the
  // picture (x, y in 0…1, eased toward tx, ty), `k` how far the hand is in (0…1, eased), and whatever else it needs.
  // With no hand, every room still plays its own event once as it develops (see the rooms loop in `frame`).
  const bbOf = (i) => manifest.rooms[i].bbox || [0.1, 0.14, 0.9, 0.88];
  const setAct = (s, kind, k, a = 0, b = 0, c = 0, d = 0) => { const o = s.act; o.kind = kind; o.k = k; o.a = a; o.b = b; o.c = c; o.d = d; };
  const dialHand = evBoxes[13] ? $(".dial-hand", evBoxes[13]) : null;
  const threads = evBoxes[12] ? $(".threads", evBoxes[12]) : null; let threadI = 0;
  const ACTS = [
    // 01 Portrait: the crop marks are a viewfinder. The reader frames the studio; what is left out is not exposed.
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
    // 02 Atmosphere: the reader carries the light across the room, and the hour with it (the shaft itself is in the rooms loop)
    (A, s, k) => setAct(s, 2, k, clamp((A.x - 0.5) * 2.6, -1, 1)),
    // 03 Terrain: the reader sets the level. Under it the model is ground, drawn as the map of itself.
    (A, s, k) => { const lvl = lerp(0.02, clamp(1 - A.y, 0.16, 0.9), k), on = Math.min(1, k * 3); setAct(s, 3, on, lvl); if (on > 0) s.fx.k = lerp(s.fx.k, (lvl + 0.3) / 1.6, on); },
    // 04 Common Ground: the reader pulls the two halves apart; let go and they run together, meet and settle
    (A, s, k, dt, time, live, i) => {
      const tg = A.down ? A.far : 0, n = dt > 0.02 ? 3 : 1, h = dt / n;
      for (let j = 0; j < n; j++) { A.w += ((tg - A.v) * 300 - A.w * (A.down ? 30 : 12)) * h; A.v += A.w * h; if (A.v < 0) { A.v = 0; A.w = -A.w * 0.42; } }
      if (!A.down && A.v < 0.0004 && Math.abs(A.w) < 0.006) { A.v = 0; A.w = 0; }
      setAct(s, 4, A.v > 0 ? 1 : 0, A.v, 0);
      const g = (A.v * L.cells[i].w * U * 0.9).toFixed(1); if (g !== A.key) { A.key = g; masts[i].style.setProperty("--gap", g + "px"); }
    },
    // 05 Patina: a hand drawn across the building. Age on one side of it, the restored stone on the other.
    (A, s, k) => setAct(s, 5, Math.min(1, k * 4), lerp(-0.1, A.x, k)),
    // 06 Atelier: the reader paints the blue stroke (see `inkTo`); it is washed off when the room is left
    (A, s, k, dt, time, live) => {
      if (!inkAny) { A.far = 0; return; }
      A.far = 1;
      if (live || roomState[5] === "is-here") { inkGone = 0; return; }
      inkGone += dt;
      if (inkC && inkGone > 0.1) inkC.classList.remove("on");
      if (inkGone > 0.6) { if (inkC) inkC.width = inkC.height = 1; inkAny = false; inkLast = null; A.far = 0; }
    },
    // 07 Matter: under the hand the model is cut, and the material shows in section, hatched as it is drawn
    (A, s, k) => setAct(s, 7, k, A.x * ASP, A.y, 0.06 + 0.12 * k),
    // 08 Palette: the sample whose pin is pointed at or open stays in colour; the rest of the board steps back to a grey proof
    (A, s, k, dt, time, live) => {
      if (live) {
        let hot = pinHot; for (let j = 0; j < pinEls.length; j++) if (pinEls[j].classList.contains("is-open")) hot = j;
        const pl = manifest.pins && manifest.pins.palette;
        if (hot >= 0 && pl && pl[hot]) { A.tx = pl[hot].x; A.ty = pl[hot].y; if (A.k <= 0) { A.x = A.tx; A.y = A.ty; } A.in = true; A.at = time; } else A.in = false;
      }
      setAct(s, 8, k, A.x * ASP, A.y, 0.19);
    },
    // 09 Verdant: the leaves are sprung. They lean after the hand and swing back, and where it has passed the green is lush.
    (A, s, k, dt) => {
      const n = dt > 0.02 ? 2 : 1, h = dt / n;
      for (let j = 0; j < n; j++) { A.lvx += (-A.lx * 120 - A.lvx * 6.5) * h; A.lvy += (-A.ly * 120 - A.lvy * 6.5) * h; A.lx += A.lvx * h; A.ly += A.lvy * h; }
      A.v = Math.max(0, A.v - dt * (A.in ? 0.04 : 0.16));
      const mv = Math.abs(A.lx) + Math.abs(A.ly) + Math.abs(A.lvx) * 0.05 > 0.0003;
      if (!mv) { A.lx = A.ly = A.lvx = A.lvy = 0; }
      A.far = mv ? 1 : 0;
      setAct(s, 9, Math.max(A.v, mv ? 0.02 : 0), A.x * ASP, A.y, clamp(A.lx, -0.024, 0.024), clamp(A.ly, -0.016, 0.016));
    },
    // 10 Tectonics: pointed at, the blocks come loose; a click (a tap) sets them, one after another (see `padTap`)
    (A, s, k) => { if (!A.in) A.set = false; const loose = A.set ? 0 : 0.46 * k; if (loose > 0) s.fx.k = Math.min(s.fx.k, 1 - loose); },
    // 11 Interface: where the reader looks, the picture is what the machine sees: a grid of samples
    (A, s, k) => setAct(s, 11, k, A.x * ASP, A.y, 0.17),
    // 12 School of Thought: while the reader holds, the building goes back to the pencil study it began as
    (A, s, k, dt) => {
      A.v = A.down ? Math.min(1.7, A.v + dt * (0.4 + A.v * 1.1)) : Math.max(0, A.v - dt * 2.6); A.far = A.v;
      if (A.v > 0.35) A.used = true;
      setAct(s, 12, Math.min(1, A.v * 12), A.x * ASP, A.y, A.v);
    },
    // 13 Keystone: what the reader sends runs to the keystone, and from there on through the stone
    (A, s, k, dt) => { if (A.v > 0) { A.v += dt * 1.05; if (A.v > 1.6) A.v = 0; } A.far = A.v; setAct(s, 13, A.v > 0.3 ? 1 - smooth(A.v, 0.8, 1.6) : 0, s.origin[0] * ASP, s.origin[1], Math.max(0, A.v - 0.3) * 0.9); },
    // 14 Almanac: the reader turns the day. The marker travels the dial, the light comes from where it stands, the gnomon's shadow swings.
    (A, s, k, dt, time, live, i) => {
      const on = roomState[i] === "is-here" ? Math.min(1, evK[i] * 2.2) : 0;
      const a = lerp(Math.sin(time * 0.21) * 0.86, clamp((A.x - s.origin[0]) / 0.3, -1, 1), k);
      setAct(s, 14, on, a); A.far = on;
      s.lampOff[0] = Math.sin(a * 1.22) * 0.3 * on; s.lampOff[1] = (1 - Math.cos(a * 1.22)) * 0.12 * on;
      const key = (a * 70).toFixed(1); if (dialHand && key !== A.key) { A.key = key; dialHand.style.transform = "rotate(" + key + "deg)"; }
    },
    // 15 Horizon: the reader pulls the horizon line out from the sun, as far as the hand goes
    (A, s, k, dt, time, live, i) => {
      const key = lerp(1, clamp((Math.abs(A.x - s.origin[0]) / 0.46) * 1.2, 0.34, 1.75), k).toFixed(3);
      if (evBoxes[i] && key !== A.key) { A.key = key; evBoxes[i].style.setProperty("--pull", key); }
    },
  ];
  /** One frame of the reader's hand. `n` is the room that may be touched now (developed, the walk at rest), or 0. */
  function actFrame(dt, time, n) {
    const id0 = n ? ROOMS[n - 1].id : "";
    // the pad lies over the model
    let pk = "";
    if (n && id0 !== "palette" && !ACT_OFF[id0]) {
      const c = L.cells[n - 1], bb = bbOf(n - 1);
      const x0 = (c.x + bb[0] * c.w - view.x) * view.unit + vw / 2, x1 = (c.x + bb[2] * c.w - view.x) * view.unit + vw / 2;
      const y0 = (c.y + (bb[1] - 0.03) * c.h - view.y) * view.unit + vh / 2, y1 = (c.y + bb[3] * c.h - view.y) * view.unit + vh / 2 - 5;
      pk = Math.round(Math.max(L.rail, x0)) + "|" + Math.round(Math.max(L.bar, y0)) + "|" + Math.round(Math.min(vw, x1)) + "|" + Math.round(y1) + "|" + id0;
    }
    if (pk !== actP.key) {
      actP.key = pk;
      if (!pk) actPad.style.display = "none";
      else { const q = pk.split("|"); actPad.style.display = "block"; actPad.style.transform = `translate3d(${q[0]}px,${q[1]}px,0)`; actPad.style.width = q[2] - q[0] + "px"; actPad.style.height = q[3] - q[1] + "px"; actPad.dataset.act = id0; }
    }
    if (n !== actP.n) {
      if (actP.n) { const A = ACT[actP.n - 1]; A.in = false; A.down = false; }
      clearTimeout(actP.timer); actP.own = false; actP.id = -1; inkLast = null;
      actP.n = n; actP.cueAt = time; actP.armN = -1;
    }
    // the cue: one word, until the reader has done it once
    const A0 = n ? ACT[n - 1] : null, word = A0 && !A0.used ? CUE[id0][touch ? 1 : 0] : "";
    let ck = "";
    if (word && (touch ? time - actP.cueAt > 0.35 : A0.in && !A0.down && actP.mx >= 0)) ck = word + "|" + (touch ? vw - 14 + "|" + Math.round((L.floorY(ROOMS[n - 1].floor) - view.y) * view.unit + vh / 2 + 3) : actP.mx + 15 + "|" + (actP.my + 18));
    if (ck !== actP.cue) {
      actP.cue = ck;
      if (!ck) cue.classList.remove("on");
      else { const q = ck.split("|"); if (cue.lastChild.textContent !== q[0]) cue.lastChild.textContent = q[0]; cue.style.transform = `translate3d(${q[1]}px,${q[2]}px,0)`; cue.classList.add("on"); }
    }
    for (let i = 0; i < 15; i++) {
      const A = ACT[i], live = n === i + 1;
      if (!live) { if (A.k <= 0 && !A.v && !A.far && roomState[i] !== "is-here") continue; A.in = false; A.down = false; }
      if (touch && A.in && !A.down && i !== 7 && time - A.at > 2.6) A.in = false;      // a finger leaves no pointer behind: what it set lingers, then goes home
      A.k = A.in ? Math.min(1, A.k + dt / 0.24) : Math.max(0, A.k - dt / 0.5);
      const e = 1 - Math.pow(0.8, dt * 60); A.x += (A.tx - A.x) * e; A.y += (A.ty - A.y) * e;
      ACTS[i](A, sprites[i], io2(A.k), dt, time, live, i);
    }
  }
  /** Atelier: one more piece of the stroke, to stage point sx, sy. */
  function inkTo(sx, sy, start) {
    if (!inkBox || !inkX) return;
    if (inkC.width < 4) { inkC.width = Math.round(inkBox.w * inkBox.d); inkC.height = Math.round(inkBox.h * inkBox.d); }
    const sc = view.unit / U, ux = vw / 2 - view.x * view.unit - par.x * 26, uy = vh / 2 - view.y * view.unit - par.y * 12, d = inkBox.d;
    const x = ((sx - ux) / sc - inkBox.x) * d, y = ((sy - uy) / sc - inkBox.y) * d, now = performance.now();
    if (start || !inkLast) { inkLast = { x, y, mx: x, my: y, t: now, w: 0.018 * U * d }; return; }
    const dist = Math.hypot(x - inkLast.x, y - inkLast.y); if (dist < 2) return;
    // a loaded brush: broad when it moves slowly, drawn out thin when it is quick
    const sp = dist / d / Math.max(4, now - inkLast.t), wT = clamp(0.064 - sp * 0.026, 0.014, 0.064) * U * d;
    const w = inkLast.w + (wT - inkLast.w) * 0.22, mx = (x + inkLast.x) / 2, my = (y + inkLast.y) / 2;
    inkX.lineCap = "round"; inkX.lineJoin = "round"; inkX.strokeStyle = INK.cobalt; inkX.lineWidth = w;
    inkX.beginPath(); inkX.moveTo(inkLast.mx, inkLast.my); inkX.quadraticCurveTo(inkLast.x, inkLast.y, mx, my); inkX.stroke();
    inkLast = { x, y, mx, my, t: now, w };
    if (!inkAny) { inkAny = true; inkGone = 0; inkC.classList.add("on"); ACT[5].far = 1; }
  }

  function frame(time) {
    if (!running) return;
    const dt = clamp(time - lastTime, 0.001, 0.1); lastTime = time; lifeT = time;
    let skipped = false;
    const jumped0 = direct > 0 || !!override;            // a jump shows its target at once; nothing takes its time
    const tp1 = clamp((scrollY - top1) / len1), tp2 = clamp((scrollY - top2) / len2);
    if (direct > 0 || override) { p1 = tp1; p2 = tp2; if (direct === 2) direct = 0; }
    else if (touch && !filmOn) {
      // touch: the story walks to where the swipe has put the page, at its own pace. However fast the flick, the dot is
      // seen to leave its sun, roll along the line and light the next one, and the room develops as it lands.
      // (the two acts never walk at once: the flood that joins them is seen whole, in either direction)
      const a1 = p2 > 0 && tp1 < 1 ? p1 : chase(0, p1, tp1, A.T, 1.25, dt), a2 = p1 < 0.999 && p2 === 0 ? 0 : chase(1, p2, tp2, S.T, 0.9, dt, climbing(p2 * S.T) ? 1.6 : 0);
      if (a1 === tp1 && a2 === tp2 && (Math.abs(tp1 - p1) * A.T > 3.5 || Math.abs(tp2 - p2) * S.T > 3.5)) skipped = true;
      p1 = a1; p2 = a2;
    } else {
      const k = 1 - Math.exp(-dt * (touch ? 9 : 10));
      p1 = Math.abs(tp1 - p1) < 2e-5 ? tp1 : p1 + (tp1 - p1) * k;
      p2 = Math.abs(tp2 - p2) < 2e-5 ? tp2 : p2 + (tp2 - p2) * k;
    }
    const jumped = jumped0 || skipped;
    if (tp2 === 0 && p2 < 0.012) p2 = 0;                  // back above the building: do not linger in its opening flood
    const t1 = p1 * A.T, t2 = p2 * S.T;
    const inTwo = (scrollY >= top2 - 1 && (!touch || p1 >= 0.999 || jumped)) || p2 > 0;
    const below = scrollY > top2 + len2 + vh * 1.02;
    const zone = below ? 0 : inTwo ? 2 : 1;
    if (tl1.time() !== t1) tl1.time(t1);
    if (tl2.time() !== t2) tl2.time(t2);

    let dOn = false, dx = 0, dy = 0, dr = 0, dc = ORANGE, da = 1, tone = "paper", worldA = 0;

    if (zone === 1) {
      // ── act 1: the cover camera, then the sun floods the screen ──
      ci1 = camAt(cam1, t1, ci1, stage.cover, true);
      if (t1 >= A.flood) {
        const c = stage.coverSunCircle(), k = prog(t1, A.flood, A.T);
        dOn = true; dx = c.x; dy = c.y; da = prog(k, 0, 0.12);
        dr = k >= 1 ? 1e5 : geo(c.r, coverR(c.x, c.y), in2(prog(k, 0.1, 1)));
        tone = "orange";
      }
      const hi = t1 < A.s0 ? -1 : t1 >= A.e + 0.55 ? 5 : Math.min(4, Math.floor((t1 - A.s0) / A.step));
      const onHand = hi >= 0 && hi < 5 && t1 < A.hand(hi) + 1.06 ? hi : -1;
      if (onHand !== last.hand) { last.hand = onHand; if (onHand >= 0) emit("hand", { i: onHand }); }
      const num = clamp(hi, 0, 4);
      // phones: the ring on the figure is only a mark (the caption beside it already carries the number)
      if (num !== last.num && el.callout) { last.num = num; const b = el.callout.firstElementChild; if (b) b.setAttribute("data-n", vw < 900 ? "" : pad(num + 1)); }
      setClass("is-relay", t1 >= 0.42 && t1 < A.flood + 0.1);
      // the sharper close-ups fade in as the camera closes on a hand, and out again as it pulls back
      if (handList && t1 > 0.04) {
        wantHands(clamp(hi, 0, 4) - (hi >= 1 && t1 < A.hand(clamp(hi, 0, 4)) + 0.2 ? 1 : 0));
        const z0 = cam1[0].v.zoom, z1 = cam1[2].v.zoom;
        stage.detail.mix = smooth((stage.cover.zoom - z0) / (z1 - z0), 0.25, 0.7);
      }
      // the relay's figures live: at a hand, that figure does its one small thing in a loop; on the cover and at the
      // relay's end the five take turns, passing it up the building (there it is a whisper: about a pixel)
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
      // ── act 2: the building ──
      ci2 = camAt(cam2, t2, ci2, view, false);
      // story speed (units per second), eased: the trail and the halftone both read it
      const vt = direct > 0 || override ? 0 : (t2 - lastT2) / dt; lastT2 = t2;
      speed += (vt - speed) * Math.min(1, dt * 12);
      idle = Math.abs(speed) < 0.004 ? idle + dt : 0;
      trailOn = clamp((Math.abs(speed) - 0.03) * 4);
      if (trailOn > 0.02) for (let i = 0; i < 3; i++) dotWas(t2 - speed * 0.04 * (i + 1), TR[i]);
      dotAt(t2); sunAt(t2);
      if (trailOn > 0.02 && !(D.on && D.flood < 0 && !D.screen)) trailOn = 0;
      dOn = D.on; dx = D.sx; dy = D.sy; dr = D.r; dc = D.c; da = D.a;
      const ss = t2 - S.street.s, rf = t2 - S.roof.s;
      worldA = ss < SF ? 1 : 0;                        // the world goes only once the flood is opaque over it
      const posterOn = rf >= 0.8 && ss < SF, roofOn = rf >= 0.36;
      // the halftone screen keeps a constant pitch on the stage: fewer, larger dots as the camera pulls back
      const cellsNow = clamp((W.CH * view.unit) / (L.phone ? 6.5 : 7.5), 10, 84);
      if (Math.abs(cellsNow - stage.halftone.cells) > 0.01) stage.halftone.cells = cellsNow;

      // rooms: classes and ink
      let here = 0;
      const FLIP = CLIMB.full + 0.04;                    // the floor changes hands behind the flood
      const camFloor = t2 >= S.stairs[1].s + FLIP ? 2 : t2 >= S.stairs[0].s + FLIP ? 1 : 0;
      // a climb in view (0…1): the floor above is printed too, in its own ink, and comes down into the frame
      const cs = camFloor < 2 ? t2 - S.stairs[camFloor].s : -1, climbK = cs > 0 ? smooth(cs, 0.03, 0.2) : 0;
      const sinkK = cs > 0 ? 1 - smooth(cs, CLIMB.turn + 0.04, CLIMB.top - 0.06) : 1;      // … and the floor being left thins out of print before it meets the foot of the frame
      const proof = rf > 0 ? smooth(rf, 0.45, 0.75) : 0;
      // each floor develops in its own hand: a clean lens on the ground floor, a ragged brushed edge on the first, a rain of dots on the second
      if (camFloor !== last.lookF) { last.lookF = camFloor; Object.assign(stage.look, FLOOR_LOOK[camFloor]); }
      // the poster: on a phone the building is taken apart into a sheet of three rooms to a row; on a desktop every
      // model grows a size on its own floor line, so the sheet is pictures first and paper second
      const pk = rf > 0 ? io2(prog(rf, 0.62, 1.02)) : 0;
      if (pk !== last.pk) {
        last.pk = pk;
        for (let i = 0; i < 15; i++) {
          const s = sprites[i], c = L.cells[i], g = L.grid && L.grid[i], bb3 = (manifest.rooms[i].bbox || [0, 0, 1, 0.88])[3];
          if (g) { s.w = lerp(c.w, g.w, pk); s.h = lerp(c.h, g.h, pk); s.x = lerp(c.x, g.x, pk); s.y = lerp(c.y, g.y, pk); }
          else { const z = 1 + (L.phone ? 0 : 0.24) * pk; s.w = c.w * z; s.h = c.h * z; s.x = c.cx - s.w / 2; s.y = c.y + bb3 * c.h - bb3 * s.h; }
        }
      }
      setClass("is-sheet", !!L.grid && rf >= 0.66 && ss < SF);
      // at rest the poster is read aloud by the dot: it visits the rooms in walking order, a light crosses each as it is named
      let tour = -1;
      if (posterOn && rf >= 1.12 && !goHover && Math.abs(speed) < 0.02) { tourT += dt; tour = Math.floor(tourT / 1.3) % 15; } else tourT = 0;
      if (tour !== last.tour) { if (last.tour >= 0) { gos[last.tour].classList.remove("is-tour"); sprites[last.tour].fx.light = 0; } last.tour = tour; if (tour >= 0) gos[tour].classList.add("is-tour"); }
      if (tour >= 0) { sprites[tour].fx.light = 0.55; sprites[tour].fx.sweep = ((tourT / 1.3) % 1) * 2.4 - 0.5; }
      for (let i = 0; i < 15; i++) {
        const r = S.rooms[i], s = sprites[i], c = L.cells[i];
        r.id = ROOMS[i].id;
        const nextStart = i < 14 ? S.rooms[i + 1].s : S.roof.s;
        const onStair = r.n === 5 || r.n === 10;
        const leave = onStair ? S.stairs[r.n / 5 - 1].s + CLIMB.full : nextStart + 0.05;     // beside a stair the room stays the subject until the flood
        const st = t2 < r.a - 0.02 ? "is-ahead" : t2 < leave ? "is-here" : "is-past";
        if (st === "is-here") here = r.n;
        const nx = st === "is-ahead" && (r.n === 1 ? t2 >= 1.0 : r.n === 6 || r.n === 11 ? t2 >= S.stairs[r.floor - 1].s + FLIP : t2 >= r.s + 0.04);
        if (nx !== nextState[i]) { nextState[i] = nx; rooms[i].classList.toggle("is-next", nx); }
        // the room after the one in the frame: its name waits in grey at the edge of the band
        const soon = st === "is-ahead" && !nx && i > 0 && r.floor === S.rooms[i - 1].floor && t2 >= S.rooms[i - 1].a + 0.1;
        if (soon !== soonState[i]) { soonState[i] = soon; rooms[i].classList.toggle("is-soon", soon); }
        if (st !== roomState[i]) { if (roomState[i]) rooms[i].classList.remove(roomState[i]); rooms[i].classList.add(st); roomState[i] = st; }
        // (beside a stair the camera turns to the stair: the name steps back, the model, the stair and the dot are the frame)
        const mOn = st === "is-here" && t2 >= r.a + (touch ? 0.06 : 0) && !(onStair && t2 > S.stairs[r.n / 5 - 1].s + 0.1);
        if (mOn !== mastState[i]) { mastState[i] = mOn; masts[i].classList.toggle("is-here", mOn); }
        // development
        // the develop is tied to the scroll over a long stretch (it starts as the camera glides in), so it can be scrubbed
        // the dot lands on the sun at a − 0.15 and the sun lights as it swells: the dot has become the sun
        let b = smooth(t2, r.a - 0.11, r.bEnd + 0.04), lit = smooth(t2, r.a - 0.15, r.a - 0.09);
        // first floor: the dot is gaining speed, the room is half developed by the time the camera arrives
        if (r.floor === 1) { const pre = 0.5 * smooth(t2, r.a - 0.11, r.a - 0.02); b = pre + (1 - pre) * b; }
        // one subject at a time: a room goes back to print as the camera leaves it (its sun stays lit).
        // Beside a stair it stays in colour until the chapter flood hides it.
        if (r.n < 15) b *= onStair ? 1 - smooth(t2, leave + 0.02, leave + 0.1) : 1 - smooth(t2, r.e + 0.02, r.e + 0.3);
        if (proof > 0) { const f = r.floor, back = smooth(rf, 0.86 + (2 - f) * 0.11, 1.04 + (2 - f) * 0.11); b = b * (1 - proof) + back; lit = 1;
          const tg = posterOn && posterLive && goHover && goHover !== r.n ? 1 : 0;
          if (goInk[i] !== tg) { goInk[i] += (tg - goInk[i]) * 0.14; if (Math.abs(tg - goInk[i]) < 0.004) goInk[i] = tg; }
          b *= 1 - 0.94 * goInk[i]; }
        // the develop takes its time: however fast the scroll (a flick on a phone, a snap), it is seen to happen
        b = clamp(b);
        if (jumped || proof > 0 || b <= shown[i]) shown[i] = b; else shown[i] = Math.min(b, shown[i] + dt / (touch ? 0.7 : 0.32));
        s.built = shown[i]; s.lit = lit; s.fade = worldA;
        // stepping in: the room ahead stands a little further off (a size smaller, pressed flat); as the dot lights it the
        // camera pushes in and its near things grow toward the reader. Leaving, it falls away again. It takes its own time.
        const awayT = proof > 0 ? 0 : st === "is-here" ? 1 - smooth(t2, r.a - 0.2, r.bEnd + 0.06) : st === "is-past" ? smooth(t2, leave - 0.04, leave + 0.26) : 1;
        if (jumped || proof > 0) awayS[i] = awayT; else awayS[i] += clamp(awayT - awayS[i], -dt / 0.5, dt / 0.6);
        s.away = awayS[i];
        if (pk === 0) {
          const z = 1 - 0.055 * io2(awayS[i]);
          if (z !== zoomS[i]) { zoomS[i] = z; const bb3 = (manifest.rooms[i].bbox || [0, 0, 1, 0.88])[3]; s.w = c.w * z; s.h = c.h * z; s.x = c.cx - s.w / 2; s.y = c.y + bb3 * c.h - bb3 * s.h; }
        } else zoomS[i] = -1;
        // the room's own event starts once its picture is nearly developed, and plays in its own time
        const evOn = proof > 0 || (st === "is-here" && shown[i] > 0.7);
        evK[i] = evOn ? (jumped && proof > 0 ? 1 : Math.min(1, evK[i] + dt / 2.8)) : 0;
        // a second clock for the events that are part of the develop itself (they start with the picture, not after it)
        const ev2On = proof <= 0 && st === "is-here" && shown[i] > 0.1;
        evJ[i] = proof > 0 ? 1 : ev2On ? Math.min(1, evJ[i] + dt / EV_SEC[s.fx.kind]) : 0;
        if (s.fx.kind) s.fx.k = s.fx.kind === 1 ? evJ[i] : io2(evJ[i]);
        // the sun lights the model: a flash as the dot lands, then a steady light that breathes a little
        const lt = st === "is-here" ? shown[i] : 0;
        s.light = proof > 0 ? 0.5 : lt * (0.62 + 0.9 * Math.max(0, 1 - evJ0[i] * 1.6) + 0.1 * Math.sin(time * 0.9 + i));
        evJ0[i] = ev2On ? Math.min(1, evJ0[i] + dt / 1.4) : 0;
        if (r.id === "patina") s.fx.aged = proof > 0 ? 0 : 1 - io2(evK[i]);
        else if (r.id === "verdant") s.fx.raw = proof > 0 ? 0 : 1 - io2(evK[i]);
        else if (r.id === "atmosphere" && proof <= 0) { const ak = io2(ACT[i].k); s.fx.light = 0.8 * Math.min(1, evK[i] * 2.5) + 0.35 * ak; s.fx.sweep = lerp(((time * 0.17) % 1) * 2.9 - 0.6, ACT[i].x * ASP * 0.82 + ACT[i].y * 0.57, ak); }      // a shaft of daylight crosses the room, again and again (or where the reader puts it)
        else if (r.id === "common-ground") { if (!jumped && proof <= 0 && st === "is-here" && shown[i] >= 0.6 && ACT[i].n0 < 0.6) { ACT[i].v = 0.04; ACT[i].w = 0; } ACT[i].n0 = shown[i]; }      // the two halves arrive a hand apart, and meet
        // ink: nothing is printed until the room is near the frame
        const left = (c.x - view.x) * view.unit + vw / 2, right = left + c.w * view.unit, topY = (c.y - view.y) * view.unit + vh / 2, bot = topY + c.h * view.unit;
        const gap = Math.max(0, left - vw, -right, topY - vh, -bot) / view.unit;
        const up = smooth(rf, 0.28, 0.5);                 // climbing to the roof: the floors below come back
        s.ink = up >= 1 ? 1 : Math.max(r.floor === camFloor ? 1 - smooth(gap, 0.55, 1.2) : r.floor === camFloor + 1 ? climbK * (1 - smooth(gap, 0.1, 0.5)) : 0, up);
        if (r.floor === camFloor) s.ink *= sinkK;
        // rooms still "in print" beside the subject are printed lighter: they wait, they do not compete
        if (proof <= 0 && up < 1) { const mine = st === "is-ahead" ? smooth(t2, r.s + 0.04, r.a - 0.02) : st === "is-past" ? 1 - smooth(t2, r.e, r.e + 0.3) : 1; s.ink *= lerp(lerp(0.82, 1, mine), 1, up); }
        // a neighbour that is mostly out of the frame goes back to print altogether, sun included: one sun per frame
        if (st !== "is-here" && proof <= 0 && up <= 0) s.lit *= smooth(clamp((Math.min(right, vw) - Math.max(left, L.rail)) / (c.w * view.unit)), 0.5, 0.85);
      }
      // the sun of the room in the frame can be picked up once the room has developed and the walk is at rest
      {
        const can = here > 0 && !posterOn && !roofOn && !onStairHere(here, t2) && shown[here - 1] > 0.97 && Math.abs(speed) < 0.05 && !override;
        if (hold.on && (!can || hold.n !== here) && !hold.back && !hold.fly) { hold.on = false; hold.k = 0; }
        const c = here ? stage.spriteSun(ROOMS[here - 1].id, sunPt) : null;
        const hx0 = hold.x, hy0 = hold.y;
        if (hold.fly) {
          // thrown: it has weight. It falls to the floor line, lands flat, and the walk takes it on from there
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
          hold.r = lerp(c.r, Math.max(R0 * 1.5, c.r * 0.62), io2(hold.k)) * (hold.back ? 1 : 1 + 0.16 * Math.sin(Math.PI * hold.k));      // (it pops as it comes out of the picture)
          stage.lamp.id = ROOMS[here - 1].id; stage.lamp.x = hold.x; stage.lamp.y = hold.y; stage.lamp.hold = Math.round(hold.k * 100) / 100;
        } else if (stage.lamp.hold) stage.lamp.hold = 0;
        // squash and stretch: long along its travel, flat as it lands
        let hk = "";
        if (hold.fly || (hold.k > 0 && c)) {
          const sv = Math.hypot(hold.x - hx0, hold.y - hy0) / dt, st = hold.fly && hold.fly.sq > 0 ? 0 : clamp((sv - 240) / 3600, 0, 0.3), sq = hold.fly ? hold.fly.sq * 0.32 : 0;
          const ang = st > 0.01 ? Math.atan2(hold.y - hy0, hold.x - hx0) : 0, k0 = hold.r / 50;
          hk = `translate3d(${(hold.x - 50).toFixed(1)}px,${(hold.y - 50 + sq * hold.r).toFixed(1)}px,0) rotate(${ang.toFixed(3)}rad) scale(${(k0 * (1 + st + sq)).toFixed(4)},${(k0 * (1 - 0.55 * st - sq)).toFixed(4)})`;
        }
        if (hk !== hold.key) { hold.key = hk; heldDot.style.transform = hk; heldDot.style.opacity = hk ? "1" : "0"; }
        const gk = can && c ? `${Math.round(c.x)}|${Math.round(c.y)}|${Math.round(Math.max(22, c.r + 6))}` : "";
        if (gk !== hold.gkey) { hold.gkey = gk; if (!gk) grab.style.display = "none"; else { const q = gk.split("|"); grab.style.display = "block"; grab.style.width = grab.style.height = 2 * q[2] + "px"; grab.style.transform = `translate3d(${q[0] - q[2]}px,${q[1] - q[2]}px,0)`; } }
        setClass("is-holding", hold.on && !hold.back && !hold.fly);
        // the dot notices a pointer that comes near: the rim of the sun swells toward it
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
        actFrame(dt, time, can && !hold.on && !filmOn ? here : 0);
      }
      if (here !== last.here) { last.here = here; if (here) streamHi(here, false); if (here >= 12) primeStreet(); }
      // announce a room only while the reader is really among the rooms (the eased story can still be passing
      // room 01 after a jump has already landed on the cover: the folio must not go back to 01)
      if (here && here !== last.said && tp2 * S.T >= S.rooms[0].s + 0.1) { last.said = here; emit("room", { n: here, id: ROOMS[here - 1].id, floor: ROOMS[here - 1].floor }); }
      else if (!here) last.said = 0;
      // floor, chapter, tone
      let floor = 0, chapter = null;
      if (t2 >= S.roof.s + 0.42) floor = "roof"; else floor = camFloor;
      if (t2 < 0.5) { chapter = "enter"; tone = "orange"; } else if (t2 < 1.14) { tone = "indigo"; if (t2 < 1.0) chapter = "f0"; }
      else if (t2 < 1.3) tone = "indigo";
      for (let i = 0; i < 2; i++) { const s = t2 - S.stairs[i].s; if (s >= CLIMB.top && s < CLIMB.small) tone = i ? "cobalt" : "terra"; if (s >= CLIMB.full - 0.02 && s < CLIMB.shrink + 0.04) chapter = i ? "f2" : "f1"; }
      if (ss >= 0.08 && ss < 0.5) tone = "orange";
      if (floor !== last.floor) { last.floor = floor; emit("floor", { floor }); }
      if (chapter !== last.chapter) { last.chapter = chapter; if (chapter) emit("chapter", { key: chapter }); }
      if (!posterOn || rf < 1.08) { if (posterLive) { posterLive = false; setClass("poster-live", false); } posterAt = null; }
      if (posterOn !== last.poster) { last.poster = posterOn; roomLinks.forEach((a) => { if (posterOn) a.setAttribute("tabindex", "-1"); else a.removeAttribute("tabindex"); }); if (posterOn) { emit("poster", {}); streamTo(15); streamHi(15, true); for (let k = 1; k <= 15; k++) loadTex(k, "lo").then((ok) => ok && loadDepth(k)); primeStreet(); if (el.streetImg && el.streetImg.decode) el.streetImg.decode().catch(() => {}); } }
      const streetOn = ss >= 0.4;
      setClass("street-live", ss >= 0.86);              // the flood has gone: the street may breathe and follow the pointer
      // pulled back, the pictures are small: their leaves lean further (in their own measure), so the poster is alive too
      stage.life.gain = clamp(U / view.unit, 1, 3.2);
      if (streetOn !== last.street) { last.street = streetOn; if (streetOn) emit("street", {}); }
      setClass("is-poster", posterOn); setClass("is-roof", roofOn && !posterOn); setClass("is-street", ss >= SF);
      setClass("is-rooms", t2 >= 1.0 && !roofOn); setClass("here-15", here === 15 && !roofOn);
      // phones and tablets: while the camera stands back at a stair, the leaving room keeps its name only
      // (and wherever the camera stands back to the section view: the entry and both climbs, on every screen)
      let onStairNow = t2 >= 1.0 && t2 < S.rooms[0].s + 0.3;
      for (let i = 0; i < 2; i++) { const s = t2 - S.stairs[i].s; if (s >= 0.08 && s < CLIMB.d + 0.16) onStairNow = true; }
      if (L.phone && rf >= 0.08) onStairNow = true;
      setClass("is-stair", onStairNow);
      // a level mark that the section view carries up behind the bar's links is not drawn there
      if (!L.phone && (onStairNow || last.datumHid)) {
        let any = false;
        datums.forEach((d) => {
          const i = +d.dataset.level, sy = ((i < 3 ? L.floorY(i) : L.roofY) - view.y) * view.unit + vh / 2, hide = onStairNow && sy < L.bar + 40;
          if (hide) any = true;
          if (d._hid !== hide) { d._hid = hide; d.style.visibility = hide ? "hidden" : ""; }
        });
        last.datumHid = any;
      }

      // line-work
      if (lineEls) {
        const o = lineEls;
        setLine("gr", o.ground, t2 >= 0.98); setLine("grl", o.groundL, t2 >= 0.98); setLine("grr", o.groundR, t2 >= 0.98); setLine("ha", o.hatch, t2 >= 0.98);
        setLine("tl", o.towerL, t2 >= 1.02); setLine("dr", o.door, t2 >= 1.02);
        setLine("tr", o.towerR, t2 >= S.rooms[3].a); setLine("rf", o.roof, t2 >= S.roof.s + 0.2); setLine("rft", o.roofT, t2 >= S.roof.s + 0.2);
        // the slab of the next floor is drawn out from the stair as the dot climbs the second flight, then runs on ahead of the walk
        for (let f = 1; f < 3; f++) { const a = S.stairs[f - 1].s, b = S.rooms[f * 5 + 4].a; setScale("fl" + f, o.floors[f], clamp(0.3 * smooth(t2, a + CLIMB.turn - 0.06, a + CLIMB.top - 0.04) + prog(t2, a + CLIMB.d, b))); }
        for (const w of o.walls) { const n = w.f === 1 ? 9 - w.c : w.f * 5 + w.c + 2; setLine("w" + w.f + w.c, w.el, t2 >= S.rooms[n - 1].s + 0.12 && (w.f === camFloor || rf >= 0.3)); }
        for (let i = 0; i < 3; i++) { const s = i < 2 ? S.stairs[i].s : S.roof.s; setDash("st" + i, o.stairs[i], i < 2 ? 0.5 * prog(t2, s + 0.02, s + CLIMB.hop + 0.12) + 0.5 * prog(t2, s + CLIMB.turn - 0.14, s + CLIMB.turn + 0.14) : prog(t2, s + 0.04, s + 0.4)); }
        // the drawing never runs through the chrome: it is clipped to the band between the bar and the foot
        if (o.clip) {
          const open = smooth(rf, 0.3, 0.6), sc = view.unit / U, ty0 = vh / 2 - view.y * view.unit;
          const cTop = lerp(L.bar + 4, -40, open), cBot = lerp(vh - (L.phone ? 46 : 50), vh + 40, open);
          const key = ((cTop - ty0) / sc).toFixed(1) + "|" + ((cBot - cTop) / sc).toFixed(1);
          if (key !== last.clipLn) { last.clipLn = key; const p = key.split("|"); o.clip.setAttribute("y", p[0]); o.clip.setAttribute("height", p[1]); }
        }
      }
    } else {
      tone = "paper";
    }
    if (zone !== 1 && last.zone === 1) setClass("is-relay", false);
    if (zone !== 2 && last.zone === 2) { actFrame(dt, time, 0); hold.fly = null; hold.on = false; hold.k = 0; hold.back = false; stage.lamp.hold = 0; heldDot.style.opacity = "0"; hold.key = ""; grab.style.display = "none"; hold.gkey = ""; setClass("is-holding", false); setClass("is-sheet", false); setClass("street-live", false); stage.life.gain = 1; setClass("here-15", false); setClass("is-rooms", false); setClass("is-stair", false); setClass("is-roof", false); setClass("is-poster", false); setClass("is-street", false); }

    // ── a long jump owns the dot while it runs ──
    if (override) { dOn = true; dx = override.x; dy = override.y; dr = override.r; dc = override.c; da = 1; tone = override.tone || "orange"; }
    // the bar turns to the flood's tone only while the flood really covers it, edge to edge
    // the rail's marks turn with the flood as soon as it covers the rail itself (it does so before it covers the bar)
    let railTone = tone;
    if (tone !== "paper" && L && L.rail) {
      const rc = (x, y, r) => Math.max(Math.hypot(x, y), Math.hypot(L.rail - x, y), Math.hypot(x, vh - y), Math.hypot(L.rail - x, vh - y)) <= r;
      if (!((dOn && da >= 0.99 && rc(dx, dy, dr)) || (zone === 2 && !override && SUN.on && rc(SUN.x, SUN.y, SUN.r)))) railTone = "paper";
    }
    if (tone !== "paper") {
      const covers = (x, y, r) => Math.max(Math.hypot(x, y), Math.hypot(vw - x, y)) <= r;
      if (!((dOn && da >= 0.99 && covers(dx, dy, dr)) || (zone === 2 && !override && SUN.on && covers(SUN.x, SUN.y, SUN.r)))) tone = "paper";
    }
    if (zone !== 2 || override) trailOn = 0;
    const blend = zone === 2 && !override && D.blend ? "darken" : "";
    if (blend !== last.blend) { last.blend = blend; el.dot.style.mixBlendMode = blend; }
    drawDot(dOn && zone !== 0 || !!override, dx, dy, dr, dc, da, zone === 2 && !override ? D.w : 0, D.c2, D.wx2 || 0, D.wy2 || 0, zone === 2 && !override ? D.rx : 0, D.ry);
    // its trail: where it was 40, 80 and 120 ms ago, shown only while it really moves
    for (let i = 0; i < 3; i++) {
      const tr = trail[i]; let key = "";
      if (trailOn > 0.02 && TR[i].on) { const r = R0 * (0.62 - i * 0.15); key = `translate3d(${(TR[i].x - r).toFixed(1)}px,${(TR[i].y - 2 * r).toFixed(1)}px,0) scale(${(r / 10).toFixed(3)})|${(trailOn * (0.5 - i * 0.13)).toFixed(2)}`; }
      if (key !== tr.key) { tr.key = key; if (!key) tr.el.style.opacity = "0"; else { const p = key.split("|"); tr.el.style.transform = p[0]; tr.el.style.opacity = p[1]; } }
    }

    // ── the three layers share one camera ──
    const mode = zone === 1 ? "cover" : zone === 2 && worldA > 0 ? "world" : "off";
    if (mode !== last.mode) {
      last.mode = mode; stage.mode = mode;
      el.canvas.style.visibility = mode === "off" ? "hidden" : "visible";
      el.over.style.pointerEvents = mode === "world" ? "" : "none";
    }
    if (zone === 2 && !cardsInked) inkCards();
    if (zone !== last.zone) { if (zone === 0 && last.zone === 2) emit("dothandoff", { phase: "leave", sun: nav.sun() }); else if (zone === 2 && last.zone === 0) emit("dothandoff", { phase: "back", sun: nav.sun() }); last.zone = zone; el.under.style.visibility = zone === 2 ? "visible" : "hidden"; setClass("in-building", zone === 2); setClass("in-cover", zone === 1); if (zone === 0) emit("leave", {}); }
    if (zone === 2) {
      const s = view.unit / U, tx = vw / 2 - view.x * view.unit, ty = vh / 2 - view.y * view.unit;
      const tf = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${s.toFixed(5)})`;
      // the camera's travel on screen (px per second → −1…1): the halftone stretches along it
      const cvx = jumped || lastTx === null ? 0 : (lastTx - tx) / dt / 2600, cvy = jumped || lastTx === null ? 0 : (lastTy - ty) / dt / 2600;
      lastTx = tx; lastTy = ty;
      camV.x += (clamp(cvx, -1, 1) - camV.x) * Math.min(1, dt * 10); camV.y += (clamp(cvy, -1, 1) - camV.y) * Math.min(1, dt * 10);
      stage.life.vx = Math.abs(camV.x) < 0.004 ? 0 : camV.x; stage.life.vy = Math.abs(camV.y) < 0.004 ? 0 : camV.y;
      // the mastheads drift a few px against the models, with the pointer, the tilt of a phone, or by themselves: two planes, not one
      const k8 = 1 - Math.pow(0.92, dt * 60);
      par.x += (stage.mouse.x + stage.drift.x - par.x) * k8; par.y += (stage.mouse.y + stage.drift.y - par.y) * k8;
      const tfu = `translate3d(${(tx - par.x * 26).toFixed(1)}px,${(ty - par.y * 12).toFixed(1)}px,0) scale(${s.toFixed(5)})`;
      if (tf !== last.over) { last.over = tf; el.over.style.transform = tf; }
      if (tfu !== last.underT) { last.underT = tfu; underWorld.style.transform = tfu; }
      const sr = s.toFixed(3);
      if (sr !== last.s) { last.s = sr; el.over.style.setProperty("--s", sr); }
      if (worldA !== last.worldA) { last.worldA = worldA; const o = worldA >= 1 ? "" : worldA.toFixed(3); el.over.style.opacity = o; underWorld.style.opacity = o; }
      if (SUN.on !== last.sunOn) { last.sunOn = SUN.on; sunEl.style.visibility = SUN.on ? "visible" : "hidden"; }
      if (SUN.on) {
        const st = `translate3d(${(SUN.x - 500).toFixed(1)}px,${(SUN.y - 500).toFixed(1)}px,0) scale(${(SUN.r / 500).toFixed(5)})`;
        if (st !== last.sun) { last.sun = st; sunEl.style.transform = st; }
        const cut = SUN.cut > 0.0005 ? `inset(0 0 ${(SUN.cut * 100).toFixed(2)}% 0)` : "";
        if (cut !== last.sunCut) { last.sunCut = cut; sunEl.style.clipPath = cut; sunEl.style.webkitClipPath = cut; }
      }
    } else if (last.sunOn) { last.sunOn = false; sunEl.style.visibility = "hidden"; }

    if (tone !== last.tone && !probing) { last.tone = tone; root.style.backgroundColor = tone === "paper" ? "" : INK[tone]; emit("tone", { tone }); last.railTone = null; }
    if (tone !== "paper") railTone = tone;
    if (railTone !== last.railTone && !probing && railEl) { last.railTone = railTone; railEl.setAttribute("data-tone", railTone); }

    // nearest stop (from the real scroll position, not the eased one)
    if (dirty) {
      dirty = false;
      let best = 0, bd = Infinity;
      for (let i = 0; i < stops.length; i++) { const d = Math.abs(stops[i].y - scrollY); if (d < bd) { bd = d; best = i; } }
      if (best !== last.stop) { last.stop = best; emit("stop", { name: stops[best].name, index: best }); }
    }
    // a slow drift of the two planes when no pointer leads them (touch), and a breath of it when one does
    if (!tilt) { const amp = touch ? 0.2 : 0.05; stage.drift.x = Math.sin(time * 0.23) * amp; stage.drift.y = Math.cos(time * 0.17) * amp * 0.7; }
    if (zone !== 2) { stage.life.vx = stage.life.vy = 0; lastTx = null; }
    stage.render(time);
  }

  // ─────────────────────────────────────────── navigation ───────────────────────────────────────────
  let glide = null, glideTo = -1, jumping = null, jumpTo = -1, jumpWait = null, probing = false;
  let snapping = false, armIdle = null;
  const snapOff = () => {};
  const killGlide = () => { if (glide) { glide.kill(); glide = null; snapOff(false); } glideTo = -1; settling = false; if (direct === 1) direct = 0; };
  function scrollToY(y, seconds = 0.9, ease = "power3.inOut", walk = false) {
    killGlide();
    if (!(seconds > 0)) { window.scrollTo(0, y); scrollY = y; dirty = true; return null; }
    const o = { y: window.scrollY };
    direct = ease === "none" || walk ? 0 : 1;
    snapOff(true);
    // A glide never fights the reader: if the page is found somewhere the glide did not put it (the scrollbar, a page
    // search, a script), the glide lets go and the scroll stays where the reader took it.
    let putY = window.scrollY;
    const put = () => {
      if (!touch && Math.abs(window.scrollY - putY) > 3) { const yy = window.scrollY; killGlide(); scrollY = yy; dirty = true; if (armIdle) armIdle(); return; }
      window.scrollTo(0, o.y); putY = window.scrollY;
    };
    glide = gsap.to(o, { y, duration: seconds, ease, onUpdate: put, onComplete: () => { glide = null; glideTo = -1; snapOff(false); if (direct === 1) direct = 0; } });
    return glide;
  }
  const indexOf = (name) => stops.findIndex((s) => s.name === name);
  const current = () => (last.stop >= 0 && stops[last.stop] ? stops[last.stop].name : stops.length ? stops[0].name : "cover");
  function nearest() { let best = 0, bd = Infinity; for (let i = 0; i < stops.length; i++) { const d = Math.abs(stops[i].y - window.scrollY); if (d < bd) { bd = d; best = i; } } return best; }
  function jumpNow(y) { killGlide(); window.scrollTo(0, y); scrollY = y; dirty = true; direct = 2; frame(lastTime + 0.016); if (ScrollTrigger) ScrollTrigger.update(); }

  function goTo(name, opts = {}) {
    const i = indexOf(name); if (i < 0) return Promise.resolve(false);
    const y = stops[i].y, m = /^r(\d\d)$/.exec(name), n = m ? +m[1] : name === "f0" || name === "enter" ? 1 : name === "f1" ? 6 : name === "f2" ? 11 : 0;
    if (opts.instant) {
      if (jumping) { jumping.kill(); jumping = null; override = null; }
      jumpTo = -1; jumpWait = null;
      jumpNow(y);
      if (n) { loadTex(n, "lo"); streamHi(n, false); } else if (i >= indexOf("poster")) streamTo(15);
      return Promise.resolve(true);
    }
    const from = glideTo >= 0 ? glideTo : nearest();
    if (opts.step || Math.abs(i - from) <= 1) {
      return new Promise((res) => { const tw = scrollToY(y, 0.6, "power3.inOut"); glideTo = i; if (tw) tw.eventCallback("onComplete", () => { glide = null; glideTo = -1; snapOff(false); direct = 0; res(true); }); else res(true); });
    }
    if (jumpTo === i && jumpWait) return jumpWait;          // the same jump is already under way (a click and its focus both ask)
    jumpTo = i;
    jumpWait = longJump(i, n, opts.from).then((r) => { if (jumpTo === i) { jumpTo = -1; jumpWait = null; } return r; });
    return jumpWait;
  }
  function longJump(i, n, fromEl) {
    killGlide();
    if (jumping) jumping.kill();
    let ox = vw / 2, oy = vh / 2;
    if (fromEl && typeof fromEl.x === "number" && typeof fromEl.y === "number" && !fromEl.getBoundingClientRect) { ox = fromEl.x; oy = fromEl.y; }
    else if (fromEl && fromEl.getBoundingClientRect) { const r = fromEl.getBoundingClientRect(); if (r.width || r.height) { ox = r.left + r.width / 2; oy = r.top + r.height / 2; } }
    override = { x: ox, y: oy, r: 1, c: ORANGE.slice(), tone: "orange" };
    emit("jump", { on: true, to: stops[i].name });
    return new Promise((res) => {
      const done = () => { override = null; jumping = null; emit("jump", { on: false, to: stops[i].name }); res(true); };
      jumping = gsap.timeline({ onInterrupt: () => { override = null; } });
      jumping.to(override, { r: coverR(ox, oy), duration: 0.35, ease: "power2.in" });
      jumping.add(() => {
        jumping.pause();
        override.r = 1e5;
        jumpNow(stops[i].y);
        (n ? awaitLo(n) : Promise.resolve()).then(() => {
          if (!override) return;
          if (n) streamHi(n, false);
          // where does the flood land? Ask the story what the dot is doing at the target.
          const keep = override; override = null; direct = 2; probing = true; frame(lastTime + 0.016); probing = false; override = keep;
          const name = stops[i].name, tg = { x: ox, y: oy, r: 0 };
          let floodTo = null;
          if (last.zone === 2 && D.on && D.flood >= 0.999) floodTo = D.c.slice();
          else if (last.zone === 2 && D.on) { tg.x = D.sx; tg.y = D.sy; tg.r = D.r; }
          else if (last.zone === 2 && SUN.on) { tg.x = SUN.x; tg.y = SUN.y; tg.r = SUN.r; }
          else if (last.zone === 2 && n && !last.street) { const c = stage.spriteSun(ROOMS[n - 1].id); if (c) { tg.x = c.x; tg.y = c.y; tg.r = c.r; } }
          else if (name === "street") { tg.x = streetCircle.x; tg.y = streetCircle.y; tg.r = streetCircle.r; }
          else if (last.zone === 1) { const c = stage.coverSunCircle(); if (c.x > -c.r && c.x < vw + c.r && c.y > -c.r && c.y < vh + c.r) { tg.x = c.x; tg.y = c.y; tg.r = c.r; } }
          if (floodTo) gsap.to(override.c, { 0: floodTo[0], 1: floodTo[1], 2: floodTo[2], duration: 0.3, ease: "power1.inOut", onComplete: done });
          else {
            override.r = coverR(tg.x, tg.y); override.x = tg.x; override.y = tg.y; override.tone = null;
            const o = override, r0 = o.r, r1 = Math.max(0.5, tg.r), k = { v: 0 };
            jumping = gsap.to(k, { v: 1, duration: 0.45, ease: "power2.inOut", onUpdate: () => { o.r = geo(r0, r1, k.v); }, onComplete: done });
          }
        });
      });
    });
  }

  // ─────────────────────────────────────────── listeners ───────────────────────────────────────────
  const offs = [];
  const listen = (target, type, fn, o) => { target.addEventListener(type, fn, o); offs.push(() => target.removeEventListener(type, fn, o)); };
  // the reader's own last direction (wheel, keys, touch): the snap never pulls back against it
  let userDir = 0;
  listen(window, "scroll", () => { const y = window.scrollY; if (!glide && !override && !snapping && Math.abs(y - scrollY) > 0.5) userDir = y > scrollY ? 1 : -1; scrollY = y; dirty = true; }, { passive: true });
  let wheelAt = -1e9, settling = false;
  listen(window, "wheel", (e) => { if (e.deltaY) { userDir = e.deltaY > 0 ? 1 : -1; wheelAt = performance.now(); } }, { passive: true });
  // a glide the reader did not ask to finish (a step, the settle) is theirs to break: the wheel never fights one
  ["wheel", "touchstart"].forEach((t) => listen(window, t, (e) => { if (glide && (direct === 1 || settling) && !(e.type === "wheel" && (e.ctrlKey || !e.deltaY))) killGlide(); }, { passive: true }));
  listen(window, "pointermove", (e) => {
    if (e.pointerType !== "mouse" || !vw) return;
    stage.mouse.x = e.clientX / vw - 0.5; stage.mouse.y = e.clientY / vh - 0.5; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true;
    if (last.street && el.street) { const k = Math.round(stage.mouse.x * 120) + "|" + Math.round(stage.mouse.y * 120); if (k !== last.streetP) { last.streetP = k; el.street.style.setProperty("--px", stage.mouse.x.toFixed(3)); el.street.style.setProperty("--py", stage.mouse.y.toFixed(3)); } }
    // the poster lands in full colour; pointing at a room counts only once the pointer has really moved on the settled poster
    if (last.poster && !posterLive && p2 * S.T >= S.roof.s + 1.08) {
      if (!posterAt) posterAt = [e.clientX, e.clientY];
      else if (Math.hypot(e.clientX - posterAt[0], e.clientY - posterAt[1]) > 6) { posterLive = true; setClass("poster-live", true); }
    }
    if (last.zone === 2 && !last.poster) { stage.lens.x = e.clientX; stage.lens.y = e.clientY; stage.lens.r = Math.min(120, U * 0.16); } else stage.lens.r = 0;
  }, { passive: true });
  listen(document.documentElement, "pointerleave", () => { stage.lens.r = 0; setNear(0); ptr.on = false; });
  // A neighbouring room in print is a way in: pointing at its halftone lights it (the lens), a click walks there.
  /** The room (1…15, not the one in view) whose picture is under screen point x, y, or 0. */
  function roomUnder(x, y) {
    if (last.zone !== 2 || last.poster || last.street || !last.here || override || filmOn || x <= L.rail || y <= L.bar) return 0;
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
  // a phone that reports its tilt leads the two planes with it (where the browser asks permission first, the slow drift stays)
  if (touch) listen(window, "deviceorientation", (e) => {
    if (e.gamma == null || e.beta == null) return;
    tilt = true; stage.drift.x = clamp(e.gamma / 50, -0.4, 0.4); stage.drift.y = clamp((e.beta - 45) / 60, -0.4, 0.4);
  }, { passive: true });
  // picking the sun up
  let pend = null;                                      // a finger on the sun that has not yet said which way it is going
  const lift = (e, sx) => {
    const b = el.stage2.getBoundingClientRect();
    hold.on = true; hold.back = false; hold.n = last.here; hold.x = hold.hx || e.clientX - b.left; hold.y = hold.hy || e.clientY - b.top;
    hold.tx = e.clientX - b.left; hold.ty = e.clientY - b.top; hold.x0 = hold.tx; hold.ox = b.left; hold.oy = b.top;
    if (!hold.hx) { const c = stage.spriteSun(ROOMS[hold.n - 1].id, sunPt); if (c) { hold.x = c.x; hold.y = c.y; } }
    if (sx != null) hold.x0 = sx - b.left;
    try { grab.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
  };
  listen(grab, "pointerdown", (e) => {
    if (hold.on || !last.here) return;
    hold.pvx = hold.pvy = 0; hold.px = e.clientX; hold.py = e.clientY; hold.pt = performance.now();
    if (e.pointerType === "touch") {
      // a finger: sideways lifts it, so does resting on it; up or down is the page's own swipe
      const p = (pend = { id: e.pointerId, x: e.clientX, y: e.clientY });
      setTimeout(() => { if (pend === p && !hold.on && last.here) { pend = null; lift({ clientX: p.x, clientY: p.y, pointerId: p.id }); } }, 170);
      return;
    }
    lift(e); e.preventDefault();
  });
  // once the dot is in the hand the gesture is the hand's: the page does not scroll under it
  listen(grab, "touchmove", (e) => { if (hold.on && !hold.back && !hold.fly && e.cancelable) e.preventDefault(); }, { passive: false });
  listen(grab, "pointermove", (e) => {
    if (pend && e.pointerId === pend.id && !hold.on) {
      const dx = e.clientX - pend.x, dy = e.clientY - pend.y;
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) pend = null;                  // a scroll: the page has it
      else if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2 && last.here) { const p = pend; pend = null; lift(e, p.x); }
    }
    if (hold.on && !hold.back && !hold.fly) {
      hold.tx = clamp(e.clientX - hold.ox, 8, vw - 8); hold.ty = clamp(e.clientY - hold.oy, L.bar + 8, vh - 8);
      const now = performance.now(), ms = Math.max(4, now - hold.pt);      // how fast the hand is moving, for the throw
      hold.pvx = lerp(hold.pvx, ((e.clientX - hold.px) / ms) * 1000, 0.5); hold.pvy = lerp(hold.pvy, ((e.clientY - hold.py) / ms) * 1000, 0.5); hold.px = e.clientX; hold.py = e.clientY; hold.pt = now;
    }
  });
  const drop = (e) => {
    pend = null;
    if (!hold.on || hold.back || hold.fly) return;
    const fresh = performance.now() - hold.pt < 110, vx = fresh ? hold.pvx : 0, vy = fresh ? hold.pvy : 0;
    const dx0 = hold.tx - hold.x0, flick = e.type === "pointerup" && Math.abs(vx) > 850 && Math.abs(vx) > Math.abs(vy) && Math.abs(dx0) > 20 && vx * dx0 > 0;
    const dx = flick ? vx : dx0, far = flick || e.type === "pointerup" && (Math.abs(dx) > Math.min(220, vw * 0.3) || (Math.abs(dx) > 60 && (hold.tx <= 9 || hold.tx >= vw - 9)));      // carried to the edge of a narrow screen counts as thrown
    try { grab.releasePointerCapture(e.pointerId); } catch (err) { /* fine */ }
    // thrown well to one side: the dot goes on to the room that lies that way (the first floor is walked right to left)
    const f = ROOMS[hold.n - 1].floor, fwd = (dx > 0) === (f !== 1), room = hold.n + (fwd ? 1 : -1), same = room >= 1 && room <= 15 && ROOMS[room - 1].floor === f;
    if (far && !glide && !override) {
      userDir = fwd ? 1 : -1;
      // (along the floor it flies and lands on the line; at the end of a floor it comes home and the walk goes on by the stair)
      if (same) hold.fly = { vx: clamp(Math.abs(vx) > 300 ? vx * 0.5 : Math.sign(dx) * 620, -1500, 1500), vy: clamp(vy * 0.4, -700, 300) - 240, t: 0, b: 0, sq: 0, end: false }; else hold.back = true;
      if (fwd) nav.next(); else nav.prev();
    } else hold.back = true;
  };
  listen(grab, "pointerup", drop); listen(grab, "pointercancel", drop);
  // ── the reader's hand on the model ──
  const uvT = [0, 0];
  const padUV = (e) => {
    const b = el.stage2.getBoundingClientRect(), rc = stage.spriteRect(ROOMS[actP.n - 1].id, rcT);
    actP.mx = Math.round(e.clientX - b.left); actP.my = Math.round(e.clientY - b.top);
    uvT[0] = (actP.mx - rc.x) / rc.w; uvT[1] = (actP.my - rc.y) / rc.h; return uvT;
  };
  const padMove = (e, first) => {
    if (!actP.n) return;
    const A = ACT[actP.n - 1], id = ROOMS[actP.n - 1].id, uv = padUV(e), du = uv[0] - A.tx, dv = uv[1] - A.ty;
    A.tx = uv[0]; A.ty = uv[1]; A.at = lifeT;
    if (!A.in) { A.in = true; if (A.k <= 0) { A.x = A.tx; A.y = A.ty; } }
    else if (!first) {
      if (id === "verdant") { A.lvx += clamp(du, -0.08, 0.08) * 16; A.lvy += clamp(dv, -0.08, 0.08) * 11; A.v = Math.min(1, A.v + (Math.abs(du) + Math.abs(dv)) * 0.8); }
      A.acc = (A.acc || 0) + Math.abs(du) + Math.abs(dv);
      if (A.acc > 0.15 && !PRESS[id] && id !== "tectonics" && id !== "keystone") A.used = true;
    }
    if (A.down) {
      if (id === "common-ground") { A.far = clamp((Math.abs(e.clientX - actP.x0) / rcT.w) * 0.5, 0, 0.085); if (A.far > 0.02) A.used = true; }
      else if (id === "atelier") { inkTo(actP.mx, actP.my, false); A.used = true; }
    }
    if (id === "keystone" && threads && e.pointerType === "mouse") {
      const o = manifest.rooms[12].origin;
      threads.firstChild.setAttribute("d", `M${(uv[0] * 400).toFixed(1)} ${(uv[1] * 300).toFixed(1)}L${(o[0] * 400).toFixed(1)} ${(o[1] * 300).toFixed(1)}`); threads.classList.add("aim");
    }
  };
  const padPress = (e) => {
    const A = ACT[actP.n - 1], id = ROOMS[actP.n - 1].id;
    A.down = true;
    if (id === "common-ground") { A.far = 0; actP.x0 = e.clientX; }
    else if (id === "atelier") inkTo(actP.mx, actP.my, true);
  };
  // a finger: the gesture is the hand's own once it has gone sideways or has rested on the model; up or down is the page's swipe
  const padOwn = (e) => { actP.own = true; padMove(e, true); padPress(e); };
  // A resting mouse is not a hand. The walk brings each model in under wherever the pointer was left, so the model takes
  // the hand only once the pointer has really travelled over it (or pressed); a room always arrives as its whole picture.
  const padWake = (e) => {
    if (actP.n !== actP.armN) { actP.armN = actP.n; actP.armX = e.clientX; actP.armY = e.clientY; actP.awake = false; }
    if (!actP.awake && Math.hypot(e.clientX - actP.armX, e.clientY - actP.armY) > 14) actP.awake = true;
    return actP.awake;
  };
  listen(actPad, "pointerenter", (e) => { if (e.pointerType === "mouse" && padWake(e)) padMove(e, true); });
  listen(actPad, "pointermove", (e) => {
    if (e.pointerType === "mouse") { if (padWake(e)) padMove(e, false); return; }
    if (e.pointerId !== actP.id || !actP.n) return;
    if (!actP.own) { const dx = e.clientX - actP.x0, dy = e.clientY - actP.y0; if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy)) padOwn(e); else return; }
    padMove(e, false);
  });
  listen(actPad, "pointerleave", (e) => { if (e.pointerType !== "mouse") return; actP.mx = -1; if (threads) threads.classList.remove("aim"); if (actP.n && !ACT[actP.n - 1].down) ACT[actP.n - 1].in = false; });
  listen(actPad, "pointerdown", (e) => {
    if (!actP.n || e.button) return;
    const id = ROOMS[actP.n - 1].id;
    actP.id = e.pointerId; actP.x0 = e.clientX; actP.y0 = e.clientY; actP.t0 = performance.now(); actP.own = false;
    if (e.pointerType === "mouse") {
      actP.armN = actP.n; actP.awake = true;
      padMove(e, true); padPress(e);
      if (PRESS[id]) { e.preventDefault(); try { actPad.setPointerCapture(e.pointerId); } catch (err) { /* fine */ } }
    } else {
      const ev = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, pointerType: e.pointerType };
      clearTimeout(actP.timer); actP.timer = setTimeout(() => { if (actP.id === ev.pointerId && !actP.own && actP.n) padOwn(ev); }, 160);
    }
  });
  const padTap = (e) => {
    const i = actP.n - 1, A = ACT[i], id = ROOMS[i].id;
    if (id === "tectonics") { evJ[i] = Math.min(evJ[i], touch ? 0.42 : 0.5); A.set = true; A.used = true; }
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
    if (tap && e.pointerType !== "mouse" && !actP.own) padMove(e, true);            // a tap puts the hand there
    if (tap) padTap(e);
    A.down = false; A.at = lifeT; actP.own = false; actP.id = -1; inkLast = null;
    if (e.pointerType === "mouse") { try { actPad.releasePointerCapture(e.pointerId); } catch (err) { /* fine */ } }
  };
  listen(actPad, "pointerup", padUp); listen(actPad, "pointercancel", padUp);
  listen(actPad, "touchmove", (e) => { if (actP.own && e.cancelable) e.preventDefault(); }, { passive: false });
  // Palette: the pin that is pointed at (or has the focus) picks its sample out of the board
  pinEls.forEach((pin, j) => {
    listen(pin, "pointerenter", (e) => { if (e.pointerType === "mouse") pinHot = j; }); listen(pin, "pointerleave", () => { if (pinHot === j) pinHot = -1; });
    listen(pin, "focus", () => { try { if (pin.matches(":focus-visible")) pinHot = j; } catch (err) { /* fine */ } }); listen(pin, "blur", () => { if (pinHot === j) pinHot = -1; });
  });

  // a focused link must never scroll the sticky stage sideways (it is not a scroller)
  listen(el.stage2, "scroll", () => { if (el.stage2.scrollLeft) el.stage2.scrollLeft = 0; if (el.stage2.scrollTop) el.stage2.scrollTop = 0; });

  /**
   * A rest between two rooms of one floor shows neither: the leaving room is back in print and the next has not
   * developed. From there the walk glides on to the room ahead, in the reader's own direction (never back against it).
   */
  // Every place the building may come to rest is a composed frame: a chapter card, a developed room, the dot on a
  // stair, the poster, the street. `REST` lists them as [time to rest at, from, to]: inside from…to the walk may stay.
  const REST = (() => {
    const R = [[0.24, 0.08, 0.42], [0.8, 0.62, 0.96]];
    for (const r of S.rooms) {
      R.push([r.stop, r.bEnd - 0.03, r.n % 5 === 0 ? r.e + 0.01 : r.e - 0.12]);      // a room may be rested in only once it has developed
      if (r.n === 5 || r.n === 10) { const s = S.stairs[r.n / 5 - 1].s; R.push([s + CLIMB.turn, s + CLIMB.turn - 0.1, s + CLIMB.turn + 0.1, 1], [s + CLIMB.stop, s + CLIMB.full + 0.06, s + CLIMB.shrink - 0.04]); }
    }
    const rf = S.roof.s, ss = S.street.s;
    R.push([rf + 0.36, rf + 0.26, rf + 0.46, 1], [rf + 1.45, rf + 1.06, ss + 0.01], [ss + 1.0, ss + 0.84, S.T + 1]);
    return R;
  })();
  // act 1: each of the five hands is a rest of its own, then the closing words
  const NUDGE = 56;
  const REST1 = [0, 1, 2, 3, 4].map((i) => [A.hand(i) + 0.6, A.hand(i) + 0.3, A.hand(i) + 0.96]).concat([[A.e + 1.3, A.e + 0.8, A.flood + 0.2]]);
  const y1Of = (t) => Math.round(top1 + (t / A.T) * len1), y2Of = (t) => Math.round(top2 + (t / S.T) * len2);
  /** Where a rest at scroll position y should glide on to (in the reader's own direction), or null if y is already a composed frame. */
  function restAt(y, dir) {
    if (y < top2 - 1) {
      const t = ((y - top1) / len1) * A.T; if (t < 0.22) return null;                // the cover is the reader's own
      let prev = null, next = null;
      for (const r of REST1) { if (t >= r[1] && t <= r[2]) return null; if (r[0] < t) prev = r; else if (!next) next = r; }
      if (dir < 0) return prev ? y1Of(prev[0]) : top1;
      return next ? y1Of(next[0]) : y2Of(REST[0][0]);
    }
    const t = ((y - top2) / len2) * S.T;
    if (t >= S.T) return null;
    let prev = null, next = null;
    for (const r of REST) { if (t >= r[1] && t <= r[2]) return null; if (r[0] < t) prev = r; else if (!next) next = r; }
    if (dir < 0 && !prev) return y1Of(REST1[5][0]);
    const to = dir < 0 ? prev || next : next || prev;
    return to ? y2Of(to[0]) : null;
  }
  // a scroll that comes to rest between two composed frames glides on to the one ahead (touch, the scrollbar, the keys)
  let qaFree = false;                                   // QA: the page stays wherever a script puts it (no settle), so a scrub can be photographed
  let touching = false, idleT = 0, wheelPrev = -1e9, wheelFrom = -1, barHeld = false;
  const settle = () => {
    if (touching || glide || override || jumping || filmOn || dead || qaFree) return;
    if (barHeld) { if (armIdle) armIdle(); return; }
    const y = window.scrollY; if (y <= top1 + 2 || y >= top2 + len2) return;
    let to = restAt(y, userDir);
    // a nudge is not a walk: a wheel that moved the page less than a finger's width off a composed frame is taken back to it
    if (!touch && to != null && wheelFrom >= 0 && performance.now() - wheelAt < 2000 && Math.abs(y - wheelFrom) < NUDGE && (wheelFrom <= top1 + 2 || restAt(wheelFrom, userDir) == null)) to = Math.round(wheelFrom);
    if (to == null && !(touch && Math.abs(y - y0) > 8 && swiped)) return;
    swiped = false;
    // after a swipe: the nearest rest that lies beyond where the finger went down (on, never back behind the start)
    if (touch && Math.abs(y - y0) > 8) {
      // (the story walks behind the page, so the page may be brought back to that rest without anything being seen to turn)
      const d = y > y0 ? 1 : -1, ys = restYs(), first = d > 0 ? ys.find((ry) => ry > y0 + 14) : ys.slice().reverse().find((ry) => ry < y0 - 14);
      if (first != null) to = first;
      if (to == null || Math.abs(to - y) < 2) return;
    }
    if (touch) { scrollToY(to, 0.45, "power2.out", true); return; }
    // unhurried and even: it eases away from where the hand left it, half a second to three quarters
    const tw = scrollToY(to, clamp(0.4 + Math.abs(to - y) / 1800, 0.45, 0.75), "power2.inOut", true);
    if (tw) { settling = true; tw.eventCallback("onComplete", () => { glide = null; glideTo = -1; settling = false; }); }
  };
  // touch: one swipe, one rest. A fling is held at the first rest beyond where the finger went down (a hand, a room, a
  // card, the poster, the street), so a flick never runs past one; a short drag that ends between two rests glides on
  // to the one ahead (`settle`). Nothing is taken from the finger: while it is down the scroll is the reader's own.
  let y0 = 0, capY = null, capDir = 0, capT = 0, swiped = false;
  const restYs = () => [top1].concat(REST1.map((r) => y1Of(r[0])), REST.filter((r) => !r[3]).map((r) => y2Of(r[0])));
  let holdY = -1, holdN = 0, guardY = -1, guardT = 0;     // guard: momentum that outlives the hold is stopped again
  const stopFling = (y, frames) => {
    // The momentum is ended by holding the page still for a few frames (overflow:hidden, and the position put back
    // each frame); the story walks on to the rest by itself, so nothing is seen to stop dead.
    holdY = y; holdN = frames || 10; guardY = y; guardT = performance.now() + 650; root.style.overflow = "hidden"; window.scrollTo(0, y); scrollY = y; dirty = true;
    const hold = () => {
      if (holdY < 0) return;
      if (Math.abs(window.scrollY - holdY) > 1) window.scrollTo(0, holdY);
      if (--holdN > 0 && !touching) requestAnimationFrame(hold); else { root.style.overflow = ""; holdY = -1; }
    };
    requestAnimationFrame(hold);
  };
  if (touch) {
    listen(window, "touchstart", () => { touching = true; guardY = -1; clearTimeout(idleT); y0 = window.scrollY; capY = null; }, { passive: true });
    ["touchend", "touchcancel"].forEach((t) => listen(window, t, () => {
      touching = false; clearTimeout(idleT); idleT = setTimeout(settle, 150);      // (momentum, when there is any, re-arms this from its first scroll event)
      const y1 = window.scrollY, d = y1 - y0; capY = null;
      if (Math.abs(d) < 8 || glide || override || filmOn || dead) return;
      if (y1 >= top2 + len2 && y0 >= top2 + len2) return;                           // below the building the page is the reader's own
      const ys = restYs(); capDir = d > 0 ? 1 : -1;
      // the finger itself may carry the page a little past the first rest (rests are close together on a phone): the
      // swipe still belongs to that rest, so the flick is ended where it is and `settle` brings the frame back
      const first = capDir > 0 ? ys.find((y) => y > y0 + 14) : ys.slice().reverse().find((y) => y < y0 - 14);      // 14 px: the rest the finger started on is not ahead
      const c = first; swiped = c != null;
      // one swipe, one rest, however far the finger went: past it, the flick is ended where it is and `settle` brings the page back
      if (c != null && (capDir > 0 ? y1 >= c : y1 <= c)) { stopFling(y1, 16); clearTimeout(idleT); idleT = setTimeout(settle, 300); return; }
      if (c != null) capY = c;
      capT = performance.now();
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
        if (capDir > 0 ? y >= capY - 1 : y <= capY + 1) { const to = capY; capY = null; stopFling(to); }
      }
    }, { passive: true });
  } else {
    // mouse and trackpad: the scrollbar, the keys or a page search may leave the page between two frames
    // (after the wheel the settle comes quickly; after the scrollbar or a page search it waits a little longer)
    // The wheel is the reader's own: nothing moves the page between two turns of it. Only when the hand has plainly
    // stopped (well over half a second without a wheel event, so no ordinary notch-by-notch cadence and no trackpad
    // momentum is cut into) does the page ease on to the composed frame.
    const WHEEL_REST = 720, OTHER_REST = 420;
    const idle = () => { clearTimeout(idleT); const since = performance.now() - wheelAt; idleT = setTimeout(settle, since < WHEEL_REST ? Math.max(180, WHEEL_REST - since) : OTHER_REST); };
    armIdle = idle;
    listen(window, "scroll", () => { if (glide || override) return; idle(); }, { passive: true });
    listen(window, "wheel", (e) => {
      if (!e.deltaY || e.ctrlKey) return;
      // where this turn of the wheel began (a composed frame, or wherever the page was)
      const now = performance.now(); if (now - wheelPrev > WHEEL_REST) wheelFrom = window.scrollY; wheelPrev = now;
      if (!override) idle();
    }, { passive: true });
    // a scrollbar thumb held still is still held: nothing settles under a pressed pointer at the page edge
    listen(window, "pointerdown", (e) => { if (e.pointerType === "mouse" && e.clientX >= Math.min(root.clientWidth, window.innerWidth - 17)) { barHeld = true; wheelAt = -1e9; } }, { passive: true, capture: true });
    const barUp = (e) => { if (barHeld && !(e.buttons & 1)) { barHeld = false; idle(); } };
    listen(window, "pointerup", barUp, { passive: true, capture: true }); listen(window, "pointermove", barUp, { passive: true, capture: true });
  }
  let filmOn = false;
  if (bus) bus.on("film", (d) => { filmOn = !!(d && d.on); });
  ScrollTrigger.config({ ignoreMobileResize: true });
  ScrollTrigger.addEventListener("refreshInit", measure);
  // ScrollTrigger puts the old scroll position back at the end of a refresh: put ours back after it
  const afterRefresh = () => { if (pendingY >= 0) { const y = pendingY; pendingY = -1; window.scrollTo(0, y); scrollY = y; dirty = true; direct = 2; } };
  ScrollTrigger.addEventListener("refresh", afterRefresh);
  offs.push(() => { ScrollTrigger.removeEventListener("refreshInit", measure); ScrollTrigger.removeEventListener("refresh", afterRefresh); });
  const st1 = ScrollTrigger.create({ trigger: el.cover, start: "top top", end: "bottom bottom" });
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const st2 = ScrollTrigger.create({ trigger: el.building, start: "top top", end: "bottom bottom" });
  // Mouse wheel and trackpad: the page is the reader's own. The scroll follows the hand directly (a fast wheel covers
  // distance, a slow one scrubs the story); only once the hand has stopped does `settle` ease on to the composed frame
  // ahead, and the next turn of the wheel takes the page back at once.
  const nav = {
    stops, goTo, scrollToY, current,
    /** QA: the composed rests as [y to rest at, from, to] in page pixels. */
    get rests() { return REST1.map((r) => [y1Of(r[0]), y1Of(r[1]), y1Of(r[2])]).concat(REST.map((r) => [y2Of(r[0]), y2Of(r[1]), y2Of(r[2])])); },
    // a step goes to the first stop that lies ahead of where the page is (half-way to a room, the next stop is that room)
    next: () => { let i = glideTo >= 0 ? glideTo + 1 : stops.findIndex((s) => s.y > window.scrollY + 12); if (i < 0 || i >= stops.length) i = stops.length - 1; return goTo(stops[i].name, { step: true }); },
    prev: () => { let i = glideTo - 1; if (glideTo < 0) { i = -1; for (let k = 0; k < stops.length; k++) if (stops[k].y < window.scrollY - 12) i = k; } return goTo(stops[Math.max(0, i)].name, { step: true }); },
    refresh: () => ScrollTrigger.refresh(),
    /** The dot opens into the cover picture (the approved v3 opening). */
    intro(instant) {
      if (instant) { stage.cover.reveal = 1.6; return; }
      stage.cover.reveal = 0;
      gsap.to(stage.cover, { reveal: 1.6, duration: 2.6, ease: "power3.inOut", delay: 0.15 });
      gsap.from("#cover h1 .l", { yPercent: 60, opacity: 0, duration: 1.1, stagger: 0.12, ease: "power4.out", delay: 0.5 });
      gsap.from("#cover .lockup, #cover .issue-line, #cover .cover-lede, #cover .cue, #cover .play", { opacity: 0, y: 14, duration: 0.9, stagger: 0.1, delay: 1.2, clearProps: "opacity,transform" });
    },
    streamAll: () => { streamAll(); setTimeout(() => { loadTowerDepth(); loadFigures(); }, 2600); },
    /** Undo everything, for the switch to the static tier. */
    destroy() {
      dead = true; running = false;
      gsap.ticker.remove(frame);
      killGlide(); if (jumping) jumping.kill(); override = null;
      tl1.kill(); tl2.kill(); st1.kill(); st2.kill();
      offs.forEach((f) => f());
      gsap.set($$("#cover *, #dot, #dot *, #poster, #poster *, #street, #street *, #over, #hud *"), { clearProps: "all" });
      [el.cover, el.building].forEach((s) => { s.style.height = ""; });
      rooms.forEach((r) => r.classList.remove("is-ahead", "is-here", "is-past", "is-next", "is-soon"));
      cardRows.forEach((row) => { if (row && row.parentNode) row.parentNode.removeChild(row); });
      $$(".pin", el.over).forEach((p) => { p.style.left = ""; p.style.top = ""; });
      rooms.concat(figs, pinBoxes).forEach((e) => { if (e) { ["left", "top", "width", "height"].forEach((p) => { e.style[p] = ""; }); } });
      actPad.remove(); cue.remove(); grab.remove(); heldDot.remove(); clearTimeout(actP.timer); evBoxes.forEach((b) => b && b.remove()); masts.forEach((m) => m.style.removeProperty("--gap"));
      goNav.remove(); roomLinks.forEach((a) => a.removeAttribute("tabindex")); datums.forEach((d) => d.remove());
      el.under.textContent = ""; if (el.lines) el.lines.textContent = "";
      el.dot.removeAttribute("style"); el.canvas.style.visibility = "hidden"; el.under.removeAttribute("style"); el.over.removeAttribute("style");
      if (el.hudLevel) el.hudLevel.removeAttribute("style");
      if (el.callout) el.callout.removeAttribute("style");
      ["--poster-word", "--bubble", "--k", "--poster-l", "--poster-r", "--poster-top", "--poster-bottom", "--poster-base", "--lab"].forEach((v) => root.style.removeProperty(v));
      root.style.backgroundColor = ""; root.style.overflow = ""; holdY = -1;
      ["is-sheet", "near-room", "poster-tight", "is-holding", "here-15", "street-live", "poster-live", "world-on", "is-poster", "is-roof", "is-street", "is-rooms", "is-stair", "is-relay", "in-building", "in-cover"].forEach((c) => root.classList.remove(c));
      stage.mode = "off";
    },
    get room() { return last.here; },
    /** The street's sun (the dot at the end of the walk) as a circle in viewport px, for whoever receives the dot below. `on`: it is on the page now. */
    sun() { const b = el.stage2.getBoundingClientRect(); return { x: b.left + streetCircle.x, y: b.top + streetCircle.y, r: streetCircle.r, on: !!last.street && b.bottom > 0 && b.top < window.innerHeight }; },
    /** QA: the reader's hand in room n (1…15). */
    act: (n) => ACT[n - 1],
    /** QA: `nav.free = true` switches the idle settle off (scripted scrubs); false puts it back. */
    get free() { return qaFree; }, set free(v) { qaFree = !!v; },
  };

  /** Lay the world out again at the same size (fonts arrived: the captions and mastheads have their real measures). */
  function relayout() { layoutDOM(); buildCameras(); buildPieces(); layoutPoster(); dirty = true; }
  measure();
  nav.stops = stops;
  gsap.ticker.add(frame);
  // fonts that arrive later change every measure: lay out again then (not when they were here from the start)
  const fontsIn = !document.fonts || document.fonts.status === "loaded";
  if (!fontsIn && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) { relayout(); ScrollTrigger.refresh(); } });
  // the street picture is decoded while the reader is still on the second floor, so the hand-over does not wait for it
  let streetReady = false;
  primeStreet = () => { if (streetReady || !el.streetImg) return; streetReady = true; try { el.streetImg.loading = "eager"; if (el.streetImg.decode) el.streetImg.decode().catch(() => {}); } catch (e) { /* fine */ } };
  return nav;
}
