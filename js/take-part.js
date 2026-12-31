
import { CONTACT } from "./data.js";
const STORE_FORM = "dot:forms", STORE_SIDE = "dot:door";
const FOLDER = "assets/img/";
const KINDS = [
  { id: "house", name: "House", room: 1, title: "Portrait", img: "rooms/01-portrait-800", ground: "sand" },
  { id: "interior", name: "Interior", room: 2, title: "Atmosphere", img: "take-part/interior-1280", w: 1280, h: 936, ground: "indigo" },
  { id: "landscape", name: "Landscape", room: 3, title: "Terrain", img: "rooms/03-terrain-800", ground: "lime" },
  { id: "public", name: "Public space", room: 4, title: "Common Ground", img: "take-part/public-space-1376", w: 1376, h: 936, ground: "indigo" },
  { id: "heritage", name: "Heritage", room: 5, title: "Patina", img: "rooms/05-patina-800", ground: "sand" },
  { id: "art", name: "Art", room: 6, title: "Atelier", img: "rooms/06-atelier-800", ground: "indigo" },
  { id: "student", name: "Student work", room: 12, title: "School of Thought", img: "rooms/12-school-800", ground: "lime" },
];
const PLACES = new Map([
  ["courtyard", { name: "The Courtyard", format: "double-page spread", line: "Both facing pages are yours: your product at scale and the space it transforms.", media: "Print and digital", sample: "p/05-courtyard/" }],
  ["room", { name: "The Room", format: "full page", line: "One product: its form, its finish and where to use it.", media: "Print and digital", sample: "p/08-the-room/" }],
  ["window", { name: "The Window", format: "half page", line: "One colour or texture, with a close-up and a caption.", media: "Print and digital", sample: "p/08-the-room/#window-title" }],
  ["dot", { name: "The Dot", format: "tag in a moodboard", line: "A dot on your product opens its page.", media: "Digital only", sample: "p/07-the-dot/" }],
  ["facade", { name: "The Façade", format: "outside back cover", line: "The magazine closes. Your brand stays in view.", media: "Print and digital", sample: "p/10-the-facade/" }],
]);
const SIDES = ["featured", "brands"];
export const aloud = (note, words) => { const s = document.createElement("span"); s.className = "vh"; s.textContent = " " + words.textContent; note.append(s); };
export function copyMessage(button, msg, quiet) {
  const label = button.dataset.label || (button.dataset.label = button.textContent);
  const done = () => { button.textContent = button.dataset.done; setTimeout(() => { button.textContent = label; }, 2600); };
  const plain = () => {
    const t = document.createElement("textarea"); t.value = msg; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0";
    document.body.appendChild(t); t.select();
    try { if (document.execCommand("copy")) done(); } catch (err) {   }
    t.remove(); quiet(button);
  };
  try { navigator.clipboard.writeText(msg).then(done, plain); } catch (err) { plain(); }
}
export function initTakePart({ bus = null, push = () => {}, quiet = (el) => el && el.focus({ preventScroll: true }), roomName = () => "" } = {}) {
  const root = document.documentElement, join = document.getElementById("join");
  const $ = (s, e = join) => e.querySelector(s), $$ = (s, e = join) => Array.from(e.querySelectorAll(s));
  const off = [];
  const listen = (t, type, fn, opts) => { if (!t) return; t.addEventListener(type, fn, opts); off.push(() => t.removeEventListener(type, fn, opts)); };
  const first = $('.tp-spread[data-id="house"]');
  KINDS.slice(1).reduce((after, k) => {
    const s = first.cloneNode(true), im = $(".tp-cut", s);
    s.dataset.id = k.id; $(".tp-pg-open", s).dataset.ground = k.ground;
    im.removeAttribute("src"); im.dataset.src = FOLDER + k.img + ".webp"; if (k.w) { im.width = k.w; im.height = k.h; }
    const no = document.createElement("span"); no.className = "tp-rn"; no.textContent = "Room " + String(k.room).padStart(2, "0") + " · ";
    $(".tp-run-room", s).replaceChildren(no, k.title); $("[data-kind]", s).textContent = k.name; $(".tp-f-kind", s).hidden = false;
    after.after(s); return s;
  }, first);
  const stage = $("#tpStage"), book = $("#tpBook"), probe = $("#tpProbe"), desk = $("#tpDesk");
  const formWork = $("#tpFormWork"), formBrand = $("#tpFormBrand");
  const spreads = $$(".tp-spread").map((el) => ({ el, id: el.dataset.id, closed: el.dataset.closed || "", l: $(".tp-pg.l", el), r: $(".tp-pg.r", el) }));
  const index = new Map(spreads.map((s, i) => [s.id, i])), N = spreads.length - 1;
  const paper = { shL: $(".tp-sh-l"), shR: $(".tp-sh-r"), edL: $(".tp-edge-l"), edR: $(".tp-edge-r") };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 639px), (max-width: 699px) and (min-height: 521px)");
  const beside = matchMedia("(min-width: 640px) and (max-width: 1079px) and (max-height: 520px)");
  const touch = matchMedia("(hover: none) and (pointer: coarse)");
  const low = matchMedia("(min-width: 1080px) and (max-height: 780px)");
  const state = { side: root.dataset.door === "brands" ? "brands" : "featured", kind: "", kindBy: "", place: "courtyard", name: "", city: "", about: "", brand: "", rooms: { featured: 0, brands: 0 }, held: false };
  const fields = $$("input[data-key]"), clean = (v) => v.replace(/\s+/g, " ").trim();
  const remember = () => {
    const o = { kind: state.kind, kindBy: state.kindBy, place: state.place, roomA: state.rooms.featured, roomB: state.rooms.brands, open: opened, askA: drafted.featured, askB: drafted.brands, "tp-kind": 1, "tp-place": 1 };
    fields.forEach((el) => { o[el.dataset.key] = el.value; });
    try { sessionStorage.setItem(STORE_FORM, JSON.stringify(o)); } catch (e) {   }
  };
  const LENT = [["brand", "dot-brand", "#tpMaker"], ["name", "dot-studio", "#tpName"]];
  const lend = (only) => LENT.forEach(([k, key]) => { if (only && k !== only) return; try { if (state[k]) sessionStorage.setItem(key, state[k]); else sessionStorage.removeItem(key); } catch (e) {   } });
  const recall = () => {
    let o = {}, fresh = true;
    try { o = JSON.parse(sessionStorage.getItem(STORE_FORM) || "{}") || {}; } catch (e) { o = {}; }
    try { fresh = performance.getEntriesByType("navigation")[0].type === "navigate"; } catch (e) {   }
    const lent = {}; LENT.forEach(([k, key, id]) => { try { o[k] = sessionStorage.getItem(key) || ""; if (o[k]) $(id).value = ""; } catch (e) {   } });
    let card = null; try { const note = sessionStorage.getItem("dot-card-words"); sessionStorage.removeItem("dot-card-words"); card = JSON.parse(note); } catch (e) {   }
    if (card) [["name", card.studio], ["about", card.project]].forEach(([k, v]) => { if (typeof v === "string") lent[k] = clean(v); });
    fields.forEach((el) => { const k = el.dataset.key, v = o[k] || (lent[k] || "").slice(0, el.maxLength > 0 ? el.maxLength : undefined); if (typeof v === "string" && v && !el.value) el.value = v; state[k] = clean(el.value); });
    lend();
    if (o.kindBy && KINDS.some((k) => k.id === o.kind)) { state.kind = o.kind; state.kindBy = o.kindBy; }
    if (PLACES.has(o.place)) state.place = o.place;
    const asked = new URLSearchParams(location.search).get("place");
    if (PLACES.has(asked) && (fresh || !o.place)) state.place = asked;
    if (!(fresh && /^#(join|featured|brands)$/.test(location.hash))) SIDES.forEach((s, i) => { const n = +o[i ? "roomB" : "roomA"]; if (n >= 1 && n <= 15) state.rooms[s] = n; });
    if (!fresh) [["featured", o.askA, state.name], ["brands", o.askB, state.brand]].forEach(([s, by, name]) => { if (/^(wa|mail)$/.test(by) && name) drafted[s] = by; });
    if (card) remember();
    return !fresh && !!o.open;
  };
  const page = (side) => index.get(side === "brands" ? state.place : state.kind || "house"), want = () => page(state.side);
  let dressed = 1;
  function dress() {
    const n = state.kind === "house" ? 1 : state.rooms.featured || 1, pic = document.querySelector("#room-" + String(n).padStart(2, "0") + " .room-fig img"); if (n === dressed || !pic) return;
    const s = spreads[index.get("house")], im = $(".tp-cut", s.el), no = $(".tp-rn", s.el); dressed = n;
    no.textContent = roomNo(n) + " · "; $(".tp-run-room", s.el).replaceChildren(no, roomName(n));
    im.removeAttribute("src"); im.dataset.src = pic.getAttribute("src"); s.here = null; s.ok = false;
  }
  function load(i, now = true) {
    const s = spreads[i]; if (!s) return;
    s.el.classList.add("is-near"); frame(i);
    if (now && !s.here) { $$("img", s.el).forEach((im) => { if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute("data-src"); } im.loading = "eager"; }); ready(i); }
  }
  function ready(i) {
    const s = spreads[i];
    return s.here || (s.here = Promise.all($$("img", s.el).map((im) => (im.decode ? im.decode().then(() => true, () => false) : true))).then((all) => { s.ok = all.every(Boolean); }));
  }
  const add = $("#tpAdd"), file = $("#tpFile"), only = $("#tpOnly"), takeOut = $("#tpTake"), MOST = 1600;
  let photo = "", picks = 0;
  const forWork = (i) => KINDS.some((k) => k.id === spreads[i].id);
  function frame(i) {
    if (!forWork(i)) return;
    const pg = $(".tp-pg-open", spreads[i].el); let im = $(".tp-own", pg); if (im ? im.src === photo : !photo) return;
    if (im) im.remove(); pg.classList.toggle("is-own", !!photo);
    if (photo) { im = document.createElement("img"); im.className = "tp-own"; im.alt = ""; im.src = photo; pg.prepend(im); }
    spreads[i].here = null; spreads[i].ok = false;
  }
  async function smaller(f) {
    const src = URL.createObjectURL(f), im = new Image(), c = document.createElement("canvas");
    try {
      await new Promise((done, no) => { im.onload = done; im.onerror = no; im.src = src; });
      const k = Math.min(1, MOST / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
      const x = c.getContext("2d"); x.fillStyle = "#FFFDF8"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height);
      const t = document.createElement("canvas"); t.width = t.height = 16; const y = t.getContext("2d", { willReadFrequently: true }); y.drawImage(c, 0, 0, 16, 16);
      const all = y.getImageData(0, 0, 16, 16).data; if (all.every((v, k) => v === all[k % 4]) && all[0] === 255 && all[1] === 253 && all[2] === 248) return null;
      return await new Promise((done) => c.toBlob(done, "image/jpeg", 0.88));
    } catch (e) { return null; } finally { im.onload = im.onerror = null; im.src = "data:,"; URL.revokeObjectURL(src); c.width = c.height = 0; }
  }
  function hangPhoto(url, words = "") {
    const was = photo, held = [add, takeOut].includes(document.activeElement); photo = url; if (!url) file.value = "";
    only.textContent = words; takeOut.hidden = !url; add.hidden = !!url; stage.classList.toggle("has-words", !!words);
    spreads.forEach((s, i) => { if (s.el.classList.contains("is-near") && forWork(i)) load(i, s.ok); }); load(goal);
    if (was) URL.revokeObjectURL(was); if (held) quiet(url ? takeOut : add); say();
    const im = url && !still.matches && $(".tp-own", spreads[goal].el); if (im && im.animate) im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease-out" });
  }
  listen(add, "click", () => { file.value = ""; file.click(); });
  listen(takeOut, "click", () => hangPhoto(""));
  listen(file, "change", async () => {
    const f = file.files[0], n = ++picks; if (!f) return;
    const copy = f.type && !/^image\//.test(f.type) ? null : await smaller(f); if (n !== picks) return;
    if (copy) hangPhoto(URL.createObjectURL(copy), "Only here. Not sent, not stored."); else hangPhoto("", "This file does not open here. A JPG or PNG will.");
  });
  off.push(() => { picks++; if (photo) URL.revokeObjectURL(photo); });
  const drafted = { featured: "", brands: "" }, tell = {}, cover = $(".tp-pg-cover");
  let mine = false;
  const next = $(".tp-done span"), sendIt = next.textContent, toAdd = () => (photo ? "Add the same photograph" : "Add photographs or a link");
  const whatNext = (side) => { next.textContent = side === "brands" ? sendIt : toAdd() + ", " + sendIt[0].toLowerCase() + sendIt.slice(1); };
  const ended = () => opened && !!drafted[state.side] && !state.held, folds = () => (ended() && state.side === "brands" ? 1 : 0);
  const aim = () => (opened && (!ended() || folds()) ? want() : 0), stale = () => goal !== aim() || foldTo !== folds();
  const claim = (is) => { mine = is; cover.classList.toggle("is-mine", is); if (!is) book.classList.remove("is-inked"); };
  const ink = () => { if (mine && !raf && goal === 0 && document.visibilityState !== "hidden") book.classList.add("is-inked"); };
  listen(document, "visibilitychange", () => { if (document.visibilityState !== "hidden") setTimeout(ink, 420); else if (raf && ((mine && goal === 0) || foldTo)) rest(); });
  function close(side, by) {
    drafted[side] = by; remember(); if (side !== state.side) return;
    const el = document.activeElement; if (fields.includes(el)) el.blur();
    release();
    if (!opened) open(true); else turn();
  }
  function reopen(side) { if (!drafted[side]) return; drafted[side] = ""; remember(); if (side === state.side) turn(state.held); }
  listen(cover, "click", () => { if (mine) reopen(state.side); });
  let base = 0, zoom = 1, stageH = 0, stageW = 0, stageX = 0, stageY = 0, laid = 0;
  const six = (n) => Math.round(n / 6) * 6;
  function measure() {
    const b = stage.getBoundingClientRect(), w = probe.getBoundingClientRect().width;
    stageX = b.left; stageY = b.top + window.scrollY; stageW = b.width; stageH = b.height;
    base = narrow.matches && w > stage.clientWidth - 2 ? Math.ceil(stage.clientWidth / 6) * 6 : Math.floor(w / 6) * 6;
    zoom = parseFloat(getComputedStyle(stage).getPropertyValue("--z")) || 1;
  }
  function cam(i, back = 0) {
    if (back) { const a = cam(i), b = putDown(i), mix = (k) => a[k] + (b[k] - a[k]) * back; return back === 1 ? b : { w: mix("w"), x: mix("x"), y: mix("y"), rot: mix("rot") }; }
    const s = spreads[i], side = s.closed === "back" ? 0.25 : -0.25;
    if (state.held) { const w = heldW(); return { w, x: s.closed ? side * w : 0, y: (stageH - w / 1.5) / 2, rot: 0 }; }
    let z = 1, x = 0, rot = 0;
    if (mine && s.closed === "front") { const w = six(base * zoom * (narrow.matches ? 0.9 : 0.925)); return { w, x: 0, y: 0, rot: 1.6 }; }
    if (s.closed) { z = zoom; x = side; if (s.closed === "back") { rot = narrow.matches ? -3 : -4; z *= narrow.matches || low.matches ? 0.885 : 0.925; } }
    const w = six(base * z);
    return { w, x: x * w, y: 0, rot };
  }
  function putDown(i) {
    if (spreads[i].id === "courtyard") { const words = $(".tp-done"), w = six(Math.min(base * 0.7, (words.offsetTop - 18) * 1.5)); return { w, x: words.offsetLeft + (w - stageW) / 2, y: (w - stageH * 1.5) / 3, rot: 0 }; }
    const w = six(base * zoom * (narrow.matches ? 0.9 : 0.925)); return { w, x: spreads[i].closed === "back" ? w / 2 : 0, y: 0, rot: 1.6 };
  }
  function fit(nm, free = 1e4, least = 10, unbroken = 0) {
    const box = nm.parentNode, w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    const low = nm.dataset.low ? +nm.dataset.low : 1;
    const largest = (hi) => {
      let lo = Math.min(10, least); nm.classList.remove("two");
      for (let k = 0; k < 9; k++) {
        const s = (lo + hi) / 2; nm.style.fontSize = s + "px";
        const tall = nm.offsetHeight, room = tall > s * 1.5 ? h * low : h;
        if (nm.scrollWidth <= w + 1 && tall <= room + 1 && tall + s * 0.17 <= free) lo = s; else hi = s;
      }
      return lo;
    };
    nm.classList.remove("tiny"); nm.style.width = ""; let s = largest(h * 1.12);
    if (s < (unbroken || Math.max(13, w * 0.09))) {
      nm.style.fontSize = s + "px"; const whole = nm.scrollWidth <= w + 1 ? s : 0;
      nm.classList.add("tiny"); s = largest(Math.max(13, w * 0.12));
      if (s < whole * 1.15) { nm.classList.remove("tiny"); s = whole; }
    }
    nm.style.width = ""; nm.style.fontSize = Math.floor(Math.max(least, s * 0.985) * 4) / 4 + "px";
    nm.classList.toggle("two", nm.offsetHeight > s * 1.5);
    if (nm.classList.contains("tiny")) {
      const tall = nm.offsetHeight; let a = w * 0.5, b = w;
      for (let k = 0; k < 7; k++) { const m = (a + b) / 2; nm.style.width = m + "px"; if (nm.offsetHeight <= tall && nm.scrollWidth <= m + 1) b = m; else a = m; }
      nm.style.width = Math.ceil(b) + "px";
    }
  }
  const whole = (el, mark = el) => { mark.classList.remove("long"); mark.classList.toggle("long", el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 4); };
  let printed = {};
  function print(i) {
    const s = spreads[i]; if (!s || !laid) return;
    const key = [laid, state.side, state.name, state.city, state.about, state.brand, state.kind].join("|"); if (printed[i] === key) return; printed[i] = key;
    load(i, false);
    [s.l, s.r].forEach((pg) => {
      if (!pg) return;
      const nm = $(".tp-nm", pg); if (!nm) return;
      if (nm.dataset.who === "cover") { nm.textContent = state.name; nm.classList.toggle("ends", /[.!?।]$/.test(nm.textContent)); }
      else nm.textContent = nm.dataset.who === "brand" ? state.brand || "Your brand" : state.name || "Your name";
      nm.classList.toggle("indic", /[\u0900-\u0DFF]/.test(nm.textContent));
      const work = $(".tp-work", pg), city = $("[data-city]", pg);
      if (work) {
        $(".tp-f-kind", pg).hidden = s.id === "house" ? state.kind !== "house" : !state.kind;
        $("[data-by]", pg).textContent = state.name || "Your name"; city.textContent = state.city || "Your city"; $("[data-work]", pg).textContent = state.about || "Your work, in one line.";
        whole(work); whole(city, city.parentNode);
      }
      if (nm.dataset.who === "cover") fit(nm, nm.parentNode.clientHeight, 8, 8); else if (nm.dataset.who === "brand") { nm.classList.remove("cut"); fit(nm, undefined, 8); cut(nm); } else fit(nm, work ? work.offsetTop - nm.parentNode.offsetTop - 5 : undefined);
    });
  }
  let p = 0, v = 0, goal = 0, way = [0], raf = 0, last = 0, on = [], turns = 0, by = false;
  let fold = 0, foldV = 0, foldTo = 0;
  const lerp = (a, b, f) => a + (b - a) * f;
  const put = (el, z, t, shade) => { el.classList.add("on"); el.style.zIndex = z; el.style.transform = t || "none"; el.style.setProperty("--sh", shade || 0); on.push(el); };
  function draw() {
    const i = Math.floor(p + 1e-6); let f = p - i; if (f < 1e-4) f = 0;
    const A = way[i], B = f ? way[i + 1] : A, old = on, a = spreads[A], b = spreads[B], P = "perspective(" + Math.round(laid * 3.2) + "px) ", bend = Math.sin(Math.PI * f); on = [];
    const back = !f && a.l && a.r && a.id !== "courtyard" ? fold : 0;
    if (!f) { if (a.l && back < 0.5) put(a.l, 1, back && P + "rotateY(" + (-180 * back).toFixed(2) + "deg)", 0.8 * back); if (a.r) put(a.r, 1); }
    else {
      if (a.l) put(a.l, 1, "", f > 0.5 ? 0.3 * bend : 0);
      if (b.r) put(b.r, 1, "", f < 0.5 ? 0.3 * bend : 0);
      if (f < 0.5) { if (a.r) put(a.r, 3, P + "rotateY(" + (-180 * f).toFixed(2) + "deg) skewY(" + (-2.2 * bend).toFixed(2) + "deg)", 0.52 * f); }
      else if (b.l) put(b.l, 3, P + "rotateY(" + (180 * (1 - f)).toFixed(2) + "deg) skewY(" + (2.2 * bend).toFixed(2) + "deg)", 0.4 * (1 - f));
    }
    old.forEach((el) => { if (!on.includes(el)) { el.classList.remove("on"); el.style.transform = "none"; } });
    const c = cam(A, f ? 0 : fold), d = f ? cam(B) : c, w = lerp(c.w, d.w, f), r = lerp(c.rot, d.rot, f), left = -laid / 2, top = -laid / 3;
    let x = lerp(c.x, d.x, f), y = lerp(c.y, d.y, f);
    const ox = stageX + stageW / 2 + left, oy = stageY + stageH / 2 + top;
    if (!f && !r) { x = Math.round(x + ox) - ox; y = Math.round(y + oy) - oy; }
    book.style.transform = "translate(" + (x + left).toFixed(3) + "px," + (y + top).toFixed(3) + "px)" + (r ? " rotate(" + r.toFixed(2) + "deg)" : "") + (Math.abs(w / laid - 1) > 1e-4 ? " scale(" + (w / laid).toFixed(4) + ")" : "");
    const L = lerp(a.closed === "front" ? 0 : 1, b.closed === "front" ? 0 : 1, f) * Math.max(0, 1 - 2 * back), R = lerp(a.closed === "back" ? 0 : 1, b.closed === "back" ? 0 : 1, f), at = lerp(A, B, f) / N;
    paper.shL.style.opacity = mine && L < 1 ? L ** 4 : L; paper.shR.style.opacity = R;
    paper.edL.style.transform = "scaleX(" + (0.35 + 0.65 * at) * L + ")"; paper.edR.style.transform = "scaleX(" + (1 - 0.65 * at * (1 - back)) * R + ")";
  }
  const lay = () => { const w = cam(goal, foldTo).w; if (w > 0 && Math.abs(w - laid) > 0.2) { laid = w; book.style.width = w + "px"; } };
  function tick(t) {
    const h = Math.min(0.034, (t - last) / 1000 || 0.016) / 4, W = goal === 0 ? 7.2 : 13, end = way.indexOf(goal); last = t;
    const to = p === end ? foldTo : 0;
    if (fold !== to) {
      for (let k = 0; k < 4; k++) { foldV += (81 * (to - fold) - 18 * foldV) * h; fold += foldV * h; }
      if (Math.abs(to - fold) < 0.004 && Math.abs(foldV) < 0.06) { fold = to; foldV = 0; }
    } else {
      for (let k = 0; k < 4; k++) { v += (W * W * (end - p) - 2 * W * v) * h; p += v * h; }
      p = Math.max(0, Math.min(way.length - 1, p));
      if (Math.abs(end - p) < 0.004 && Math.abs(v) < 0.06) { p = end; v = 0; }
    }
    if (p === end && fold === foldTo) { rest(); return; }
    draw(); raf = requestAnimationFrame(tick);
  }
  function rest() { cancelAnimationFrame(raf); raf = 0; way = [goal]; p = 0; v = 0; fold = foldTo; foldV = 0; book.classList.remove("moving"); if (mine && goal !== 0) { claim(false); lay(); print(goal); } draw(); if (opened) near(); if (mine) setTimeout(ink, still.matches ? 0 : 160); }
  const near = () => { if (!by) return; load(goal - 1); load(goal + 1); load(page(state.side === "brands" ? "featured" : "brands")); (window.requestIdleCallback || setTimeout)(() => { print(goal - 1); print(goal + 1); }); };
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  function turn(at) {
    dress(); const n = ++turns, to = aim(); if (!at) by = true; if (by) { load(to); load(want()); } say();
    if (at || !opened || spreads[to].ok) { lift(at); return; }
    Promise.race([ready(to), wait(6000)]).then(() => { if (n === turns) lift(); });
  }
  function lift(at) {
    measure();
    const to = aim(), i = Math.floor(p + 1e-6), f = p - i > 1e-4 ? p - i : 0, A = way[i], B = f ? way[i + 1] : A, inside = to > A && to < B;
    if (opened && to === 0 && !mine) claim(true); foldTo = folds(); stage.classList.toggle("is-done", ended()); if (ended()) whatNext(state.side); stage.classList.toggle("is-open", opened && forWork(to)); if (forWork(to)) add.dataset.ground = $(".tp-pg-open", spreads[to].el).dataset.ground;
    way = spreads.map((s, j) => j).filter((j) => j === to || j === A && !(inside && f >= 0.5) || j === B && !(inside && f < 0.5) || (j > Math.min(A, to) && j < Math.max(B, to) && !mine && !(j > A && j < B) && spreads[j].ok));
    p = way.indexOf(inside && f >= 0.5 ? to : A) + f; goal = to; lay();
    way.forEach(print); print(want());
    if (at || still.matches || !opened) { rest(); return; }
    if (!raf) { book.classList.add("moving"); last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  const say = () => book.setAttribute("aria-label", opened && aim() === 0 ? "Sample: the magazine closed, Issue 01, with the name " + state.name + " on its cover" : "Sample: the magazine open at " + (state.side === "brands" ? PLACES.get(state.place).name + ", with the name " + (state.brand || "Your brand") : "an opening page, with the name " + (state.name || "Your name") + (photo ? " and your own photograph" : "")));
  function again() { measure(); laid = 0; printed = {}; lay(); [goal, goal - 1, goal + 1, want()].forEach(print); draw(); hang(); }
  let opened = still.matches, seen = false, asked = false, watch = null;
  function open(at) { if (opened) return; opened = true; if (watch) watch.disconnect(); remember(); turn(at); }
  function arrive() {
    if (opened || asked || !seen || root.classList.contains("is-jumping")) return;
    asked = true; load(want());
    Promise.all([wait(260), Promise.race([Promise.all([type, ready(want())]), wait(2000)])]).then(() => { asked = false; if (seen) open(); });
  }
  if (typeof IntersectionObserver === "function") {
    watch = new IntersectionObserver((es) => { const e = es[es.length - 1]; seen = e.isIntersecting && (e.intersectionRatio >= 0.55 || e.intersectionRect.height > window.innerHeight * 0.5); arrive(); }, { threshold: [0, 0.3, 0.55, 0.8] });
    const ahead = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ahead.disconnect(); by = true; load(0); load(want()); if (opened && !raf) near(); } }, { rootMargin: "200% 0px" });
    if (!opened) watch.observe(stage);
    ahead.observe(stage); off.push(() => { watch.disconnect(); ahead.disconnect(); });
  } else opened = by = true;
  if (bus) { const landed = (d) => { if (!d || !d.on) requestAnimationFrame(arrive); }; bus.on("jump", landed); off.push(() => bus.off("jump", landed)); }
  const tabs = $$("#tpTabs a"), list = $("#tpTabs"), panels = $$(".tp-panel");
  list.setAttribute("role", "tablist");
  tabs.forEach((t) => { t.setAttribute("role", "tab"); t.setAttribute("aria-controls", t.dataset.side === "brands" ? "tpBrand" : "tpWork"); });
  panels.forEach((s) => { s.setAttribute("role", "tabpanel"); s.setAttribute("aria-labelledby", s.dataset.panel === "brands" ? "tpTabBrand" : "tpTabWork"); });
  function show(side, at) {
    if (!SIDES.includes(side)) return;
    if (state.side !== side) release();
    state.side = root.dataset.door = side;
    try { sessionStorage.setItem(STORE_SIDE, side); } catch (e) {   }
    fields.forEach(small);
    tabs.forEach((t) => { const is = t.dataset.side === side; t.setAttribute("aria-selected", String(is)); t.tabIndex = is ? 0 : -1; });
    turn(at); hang();
  }
  function pick(side) {
    if (side === state.side) return;
    try { history.replaceState({ ...history.state, dotSide: state.side }, ""); } catch (e) {   }
    push("#" + side); open(); show(side);
  }
  listen(list, "click", (e) => { const t = e.target.closest("a"); if (!t || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); pick(t.dataset.side); });
  listen(list, "keydown", (e) => {
    if (e.key === " ") { e.preventDefault(); e.target.click(); return; }
    const to = { ArrowLeft: 1 - SIDES.indexOf(state.side), ArrowRight: 1 - SIDES.indexOf(state.side), Home: 0, End: 1 }[e.key]; if (to === undefined) return;
    e.preventDefault(); pick(SIDES[to]); quiet(tabs[to]);
  });
  const kinds = $("#tpKinds"), twice = $("#tpTwice"), twiceWork = $("#tpTwiceWork");
  const sees = $$("[data-see]"), sample = sees[0].getAttribute("href").slice(0, -sees[0].dataset.to.length);
  function chosen() {
    const q = PLACES.get(state.place);
    $$('input[name="tp-kind"]').forEach((r) => { r.checked = r.value === state.kind; });
    $$('input[name="tp-place"]').forEach((r) => { r.checked = r.value === state.place; });
    $(".tp-say-t").textContent = q.line; $(".tp-say-m").textContent = q.media; $(".tp-say-f").textContent = q.format.charAt(0).toUpperCase() + q.format.slice(1) + " · ";
    desk.dataset.place = state.place; $$("[data-ask]").forEach((e) => { e.textContent = q.name; });
    sees.forEach((a) => { a.href = sample + q.sample; a.dataset.to = q.sample; $("span", a).textContent = q.name; });
    drafts();
  }
  const kind = (id) => { drafted.featured = ""; state.kind = id; state.kindBy = id ? "me" : ""; chosen(); remember(); open(); turn(); };
  listen(kinds, "change", (e) => { if (e.target.checked) kind(e.target.value); });
  listen(kinds, "click", (e) => { if (e.target.value && e.target.value === state.kind) { e.target.checked = false; kind(""); } });
  let spent = false;
  listen(kinds, "keydown", (e) => { if (e.key !== " " || !e.target.value) return; if (spent) e.preventDefault(); else if (e.target.value === state.kind) { e.preventDefault(); spent = true; kind(""); } });
  listen(kinds, "keyup", (e) => { if (e.key === " " && spent) { e.preventDefault(); spent = false; } });
  listen($(".tp-places"), "change", (e) => { state.place = e.target.value; chosen(); remember(); open(); turn(); setTimeout(shown, 120); });
  const roomNo = (n) => "Room " + String(n).padStart(2, "0"), roomText = (n) => roomNo(n) + " · " + roomName(n);
  const labels = { featured: ["#tpFromWork", "For "], brands: ["#tpFromBrand", "Seen in "] };
  function rooms() {
    SIDES.forEach((s) => {
      const el = $(labels[s][0]), n = state.rooms[s]; el.hidden = !n; if (!n) return;
      const span = (c, words) => { const e = document.createElement("span"); e.className = c; e.textContent = words; return e; };
      $(".tp-from-t", el).replaceChildren(span("tp-from-w", labels[s][1]), roomNo(n), span("tp-from-n", " · " + roomName(n))); $("button", el).setAttribute("aria-label", "Leave " + roomText(n) + " out of the message");
    });
    drafts(); remember();
  }
  function from(n, side, place) {
    state.rooms = { featured: 0, brands: 0 };
    if (state.kindBy === "room") state.kind = state.kindBy = "";
    if (n && SIDES.includes(side)) {
      state.rooms[side] = n;
      const k = KINDS.find((x) => x.room === n && x.id !== "house");
      if (k && side === "featured") { state.kind = k.id; state.kindBy = "room"; }
      if (side === "brands" && PLACES.has(place)) state.place = place;
    }
    chosen(); rooms();
  }
  SIDES.forEach((s) => listen($("button", $(labels[s][0])), "click", () => { state.rooms[s] = 0; rooms(); turn(); quiet($(".tp-h", panels[SIDES.indexOf(s)])); }));
  const yours = $("#tpYours"), sign = () => { yours.textContent = state.name; yours.hidden = !state.name; yours.classList.toggle("long", state.name.length > 36); yours.classList.toggle("word", /\S{14}/.test(state.name)); $("#tpYoursEnd").textContent = state.name ? ":" : "."; };
  function small(el) {
    if (!el.closest(".tp-field-name") || !el.clientWidth) return;
    el.style.fontSize = ""; let s = parseFloat(getComputedStyle(el).fontSize);
    while (s > 17 && el.scrollWidth > el.clientWidth) { s -= 1; el.style.fontSize = s + "px"; }
    if (el.style.fontSize) el.style.fontSize = s - 0.5 + "px";
  }
  fields.forEach((el) => {
    listen(el, "input", () => { moved = false; small(el); state[el.dataset.key] = clean(el.value); if (state[el.dataset.key]) fault(el, false); open(state.held); print(goal); if (el.dataset.key === "brand") hang(); if (/^(name|brand)$/.test(el.dataset.key)) lend(el.dataset.key); say(); sign(); drafts(); remember(); });
    listen(el, "focus", () => { moved = false; if (/^(name|brand)$/.test(el.dataset.key)) book.classList.add("is-typing"); hold(); });
    listen(el, "blur", () => { book.classList.remove("is-typing"); setTimeout(() => { if (!fields.includes(document.activeElement)) release(); }, 60); });
  });
  $$(".tp-nmbox", book).forEach((b) => listen(b, "click", () => { reopen(state.side); $(state.side === "brands" ? "#tpMaker" : "#tpName").focus({ preventScroll: !narrow.matches }); }));
  function cut(nm) {
    const h = nm.parentNode.clientHeight; if (nm.scrollWidth > nm.clientWidth + 1) nm.classList.add("tiny");
    if (nm.offsetHeight <= h + 1) return;
    nm.style.setProperty("--lines", Math.max(1, Math.floor((h + 1) / parseFloat(getComputedStyle(nm).lineHeight)))); nm.classList.add("cut");
  }
  const wall = $("#tpWall"), wallName = $("#tpWallName"), wallField = wallName.parentNode, wallIn = wallField.parentNode;
  function hang() {
    if (document.activeElement !== wallName) wallName.value = state.brand;
    if (!wall.clientWidth) return;
    wallField.dataset.v = wallName.value || wallName.placeholder; wallIn.style.fontSize = wallIn.style.maxWidth = "";
    const head = parseFloat(getComputedStyle(wallIn).fontSize), wide = wallIn.getBoundingClientRect(), room = $(".tp-wall-row").getBoundingClientRect().right - wide.left;
    if (wide.width > room) wallIn.style.fontSize = Math.max(17, Math.floor(head * room / wide.width * 0.99)) + "px";
    wallIn.style.maxWidth = room + "px";
    $$(".tp-nm", wall).forEach((nm) => { nm.textContent = state.brand || "Your brand"; nm.classList.toggle("indic", /[\u0900-\u0DFF]/.test(nm.textContent)); nm.classList.remove("cut"); const mini = nm.closest(".tp-pg").clientWidth < 130; fit(nm, undefined, mini ? 7 : 12, mini ? 7 : 0); cut(nm); });
  }
  listen(wallName, "input", () => { const m = $("#tpMaker"); m.value = wallName.value; m.dispatchEvent(new Event("input", { bubbles: true })); });
  listen(wallName, "keydown", (e) => {
    if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
    e.preventDefault(); if (e.repeat) return;
    if (!five.offsetWidth) { $("a", row).focus(); return; }
    $("a", slide(lit)).focus({ preventScroll: true }); raise(row, wallIn.parentNode);
  });
  listen(wallName, "blur", hang);
  const five = $("#tpFive"), row = $(".tp-wall-row"), slide = (id) => $(`a[data-place="${id}"]`, row).parentNode;
  $$(".tp-place").forEach((l) => {
    const go = document.createElement("button"); go.type = "button"; go.dataset.show = $("input", l).value;
    go.append($("svg", l).cloneNode(true), $("b", l).cloneNode(true)); five.append(go);
  });
  let lit = "courtyard", pressed = "", lamp = 0, own = false, pull = {};
  const light = () => {
    lamp = 0; if (!five.offsetWidth) return;
    const all = [...row.children], x = row.scrollLeft, far = (li) => Math.abs(li.offsetLeft - all[0].offsetLeft - x);
    lit = pressed || $("a", all.reduce((a, b) => (far(b) < far(a) ? b : a))).dataset.place;
    $$("button", five).forEach((b) => { const is = b.dataset.show === lit; b.classList.toggle("is-in", is); b.setAttribute("aria-pressed", String(is)); });
    all.forEach((li) => li.classList.toggle("is-in", own && li === slide(lit)));
    if (own && state.place !== lit) { state.place = lit; chosen(); remember(); }
  };
  const lamps = () => { if (!lamp) lamp = requestAnimationFrame(light); };
  listen(five, "click", (e) => { const go = e.target.closest("button"); if (!go) return; pressed = go.dataset.show; own = true; light(); row.scrollTo({ left: slide(pressed).offsetLeft - slide("courtyard").offsetLeft, behavior: still.matches ? "auto" : "smooth" }); });
  listen(row, "scroll", lamps, { passive: true }); listen(window, "resize", lamps); lamps();
  const atEnd = () => row.scrollLeft > 0 && row.scrollLeft >= row.scrollWidth - row.clientWidth - 2;
  const moves = (on) => { own = true; pressed = on && pull.end ? $("a", row.lastElementChild).dataset.place : ""; lamps(); };
  listen(row, "touchstart", (e) => { const t = e.touches[0]; pull = { x: t.clientX, y: t.clientY, end: atEnd() }; }, { passive: true });
  listen(row, "touchmove", (e) => { const t = e.touches[0], x = t.clientX - pull.x; if (Math.abs(x) > 12 && Math.abs(x) > Math.abs(t.clientY - pull.y)) moves(x < 0); }, { passive: true });
  listen(row, "wheel", (e) => {
    if (!five.offsetWidth || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const now = performance.now(); if (!(now - pull.at < 200)) pull = { end: atEnd() }; pull.at = now; moves(e.deltaX > 0);
  }, { passive: true });
  listen($(".btn", wall), "click", () => { if (own && five.offsetWidth) { state.place = lit; chose = true; } });
  listen($(".tp-wall-row"), "click", (e) => { const a = e.target.closest("a"); if (a && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) { state.place = a.dataset.place; chose = true; } });
  let chose = false;
  function arrived() {
    let was = -1, calm = 0;
    const look = () => {
      calm = window.scrollY === was ? calm + 1 : 0; was = window.scrollY; if (calm < 8) { requestAnimationFrame(look); return; }
      const line = $(".tp-place input:checked+.tp-p-in", formBrand), go = $('[data-send="wa"]', formBrand), at = go.getBoundingClientRect(); if (state.side !== "brands" || drafted.brands || !line.animate) return;
      if (!still.matches) line.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.2,.7,.2,1)", pseudoElement: "::before" });
      if (state.brand && at.top > 0 && at.bottom < window.innerHeight) go.animate([{ outline: "2px solid #E8490F", outlineOffset: "4px" }, { outline: "2px solid #E8490F", outlineOffset: "4px", offset: .75 }, { outline: "2px solid transparent", outlineOffset: "4px" }], { duration: 2600, delay: still.matches ? 0 : 450 });
    };
    requestAnimationFrame(look);
  }
  const vv = window.visualViewport, free = () => (vv ? vv.height : window.innerHeight), vTop = () => (vv ? vv.offsetTop : 0);
  function heldW() { return six(Math.max(180, Math.min(base, (free() - 118) * 1.5))); }
  const holdTop = () => stage.style.setProperty("--hold", vTop() - (stageH - heldW() / 1.5) + "px");
  const rows = [formWork, formBrand].flatMap((f) => $$(".tp-field,legend,.tp-kind-row label,.tp-place,.tp-say", f)), behind = [$(".tp-reach"), $("#tpWork .tp-vow"), ...rows];
  const covered = () => { const keyed = state.held && free() < window.innerHeight - 120, low = state.held ? stage.getBoundingClientRect().bottom + (keyed ? 13 : -4) : -1e4; stage.classList.toggle("is-keyed", keyed); behind.forEach((el) => { const r = el.getBoundingClientRect(); el.classList.toggle("tp-away", state.held && r.height > 0 && r.top < low && !el.contains(document.activeElement)); }); };
  function keep(part = 1) {
    if (!state.held) return; holdTop(); covered();
    const el = document.activeElement; if (!fields.includes(el)) return;
    const r = el.getBoundingClientRect(), under = vTop() + heldW() / 1.5 + 34, low = vTop() + free() * part - 14;
    if (r.top < under || r.bottom > low) window.scrollBy(0, r.top - under);
    const foot = stage.getBoundingClientRect().bottom + (free() < window.innerHeight - 120 ? 13 : 0);
    const lines = rows.map((e) => e.getBoundingClientRect()).filter((q) => q.height > 0 && q.bottom > foot + 4), first = Math.min(...lines.map((q) => q.top));
    if (first < foot + 6 && stage.getBoundingClientRect().top < vTop() + 1) window.scrollBy(0, foot + 10 - first < 20 ? first - foot - 10 : Math.min(...lines.map((q) => q.top).filter((t) => t >= foot + 6)) - foot - 10);
    covered();
  }
  function bare() {
    const el = document.activeElement, foot = stage.getBoundingClientRect().bottom; if (!state.held || moved || !fields.includes(el) || free() < window.innerHeight - 120) return;
    const half = behind.slice(0, 2).map((e) => e.getBoundingClientRect()).find((r) => r.height > 0 && r.top < foot - 4 && r.bottom > foot); if (!half) return;
    const r = el.getBoundingClientRect(), out = foot - half.top, on = r.top - foot - 34;
    window.scrollBy({ top: out <= on && r.bottom + out < window.innerHeight - 14 ? -out : Math.max(0, on), behavior: still.matches ? "auto" : "smooth" });
  }
  function hold() {
    if (!narrow.matches) return;
    if (!opened) open(true); else if (raf) rest();
    measure(); state.held = true; stage.classList.add("is-held"); root.classList.add("tp-typing"); holdTop(); if (stale()) turn(true); lay(); print(goal); draw();
    setTimeout(keep, 40, 1); setTimeout(keep, 380, 1); setTimeout(bare, 700);
  }
  function release() { if (!state.held) return; state.held = false; size = ""; stage.classList.remove("is-held"); if (!document.activeElement.closest("#cpPrint")) root.classList.remove("tp-typing"); covered(); measure(); lay(); print(goal); draw(); if (stale()) turn(); }
  let size = "";
  const refit = () => { if (!state.held) { if (fields.includes(document.activeElement)) { hold(); setTimeout(() => keep(0.5), 420); } return; }
    if (!narrow.matches) { release(); return; } measure(); lay(); print(goal); draw(); keep(); };
  if (vv) { listen(vv, "resize", refit); listen(vv, "scroll", () => { if (state.held) holdTop(); }); }
  let moved = false;
  ["wheel", "touchmove"].forEach((t) => listen(window, t, () => { moved = true; }, { passive: true }));
  const readsOn = () => { const el = document.activeElement; if (!moved || !fields.includes(el)) return; const r = el.getBoundingClientRect(); if (r.top + r.height / 2 < stage.getBoundingClientRect().bottom) el.blur(); };
  listen(window, "scroll", () => { if (state.held) { covered(); readsOn(); } }, { passive: true });
  listen(window, "resize", () => { refit(); fields.forEach(small); });
  function message(side) {
    const n = state.rooms[side], room = n ? "Room " + String(n).padStart(2, "0") + " " + roomName(n) : "";
    if (side === "brands") {
      const q = PLACES.get(state.place);
      return [CONTACT.drafts.join, "Brand: " + state.brand, "Place we ask about: " + q.name + " (" + q.format + ")", room && "Seen in: " + room, "Product photo or link: "].filter(Boolean).join("\n");
    }
    return [CONTACT.drafts.featured, "Name: " + state.name, state.city && "City: " + state.city, state.kind && "Kind of work: " + KINDS.find((k) => k.id === state.kind).name, state.about && "About the work: " + state.about, room && room.replace("Room", "Room:"), "Photographs or a link: "].filter(Boolean).join("\n");
  }
  const parts = [[formWork, "featured", "A project for DOT. Magazine, Issue 01"], [formBrand, "brands", "Request to join DOT. Magazine, Issue 01"]];
  function drafts() {
    parts.forEach(([form, side, subject]) => {
      const m = encodeURIComponent(message(side));
      $('[data-send="wa"]', form).href = CONTACT.whatsapp[0].href + "?text=" + m;
      $('[data-send="mail"]', form).href = "mailto:" + CONTACT.email + "?subject=" + encodeURIComponent(subject) + "&body=" + m;
      const r = $(".tp-again", form); r.href = $('[data-send="' + (r.target ? "wa" : "mail") + '"]', form).href;
    });
    twice.href = $('[data-send="wa"]', formBrand).href; twiceWork.href = $('[data-send="wa"]', formWork).href;
  }
  function fault(el, is) {
    const err = el.getAttribute("aria-describedby"); if (!err) return;
    if (is) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    document.getElementById(err).hidden = !is;
  }
  const given = (name) => { if (clean(name.value)) return true; fault(name, true); name.focus(); return false; };
  let up = null, upT = 0;
  const edged = (need, top) => {
    if (top < 24) return top < 0 || !document.getElementById("bar").classList.contains("is-hidden") ? top - 60 : 0;
    const by = Math.min(need, top - 2); return top - by < 72 ? top - 2 : by;
  };
  const rise = () => { const need = Math.max(0, up.el.getBoundingClientRect().bottom + 16 - window.innerHeight), top = up.head.getBoundingClientRect().top, by = up.head === stage && narrow.matches && drafted[state.side] ? edged(need, top) : Math.min(need, top - 72);
    if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: still.matches ? "auto" : "smooth" }); };
  const raise = (el, head = el) => { up = { el, head, at: performance.now() }; rise(); };
  listen(window, "resize", () => { if (!up || performance.now() - up.at > 1500) return; clearTimeout(upT); upT = setTimeout(() => { if (up && !state.held) rise(); up = null; }, 1000); });
  ["wheel", "touchmove"].forEach((t) => listen(window, t, () => { up = null; }, { passive: true }));
  const shown = () => { const r = stage.getBoundingClientRect(); if (narrow.matches && !state.held && Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 72) < r.height / 2) raise($(".tp-places"), stage); };
  parts.forEach(([form, side]) => {
    const own = $$("input[data-key]", form), name = own[0], note = $(".tp-note", form), idle = note.textContent, out = $(".tp-out", form), reopenDraft = $(".tp-again", out), copy = $(".tp-copy", out);
    const ok = () => given(name);
    const send = () => { if (ok()) $('[data-send="wa"]', form).click(); };
    listen(form, "click", (e) => {
      const a = e.target.closest("[data-send]"); if (!a) return;
      if (!ok()) { e.preventDefault(); return; }
      drafts(); tell[side](a.dataset.send); close(side, a.dataset.send); raise(window.innerWidth >= 1080 && stage.getBoundingClientRect().bottom > out.getBoundingClientRect().bottom ? stage : out, beside.matches ? out : stage);
    });
    tell[side] = (by) => {
      note.textContent = note.dataset[by]; note.classList.add("said"); whatNext(side); aloud(note, next);
      reopenDraft.href = $('[data-send="' + by + '"]', form).href; if (by === "mail") reopenDraft.removeAttribute("target"); else reopenDraft.target = "_blank";
      out.hidden = false;
    };
    listen(form, "submit", (e) => { e.preventDefault(); send(); });
    listen(form, "input", () => { reopen(side); if (out.hidden) return; note.textContent = idle; note.classList.remove("said"); out.hidden = true; });
    listen(form, "keydown", (e) => {
      if (e.key === "Enter" && e.repeat) { e.preventDefault(); return; }
      if (e.key === "Enter" && e.target.name === "tp-place") { e.preventDefault(); if (!e.repeat) send(); return; }
      const i = own.indexOf(e.target); if (e.key !== "Enter" || i < 0) return;
      if (e.isComposing || e.keyCode === 229) return;
      e.preventDefault(); if (!ok()) return;
      if (!i && side !== "brands" && touch.matches && !$(".tp-kinds input:checked", form)) { const kinds = $(".tp-kinds", form); e.target.blur(); raise(kinds, beside.matches ? kinds : stage); return; }
      if (own[i + 1]) { own[i + 1].focus(); return; }
      e.target.blur(); if (side !== "brands") { send(); return; }
      $(".tp-places input:checked", form).focus({ preventScroll: true }); raise($(".tp-send", form), $(".tp-places", form));
    });
    listen(copy, "click", () => {
      copyMessage(copy, message(side), quiet);
    });
  });
  [[twiceWork, formWork, "#tpName"], [twice, formBrand, "#tpMaker"]].forEach(([button, form, name]) => {
    const heard = $(".tp-note", button.parentNode);
    listen(button, "click", (e) => { if (!given($(name))) { e.preventDefault(); return; } drafts(); heard.textContent = form === formBrand ? $(".tp-note", form).dataset.wa : "WhatsApp opens with your draft. " + toAdd() + ". Nothing is sent until you send it."; heard.classList.add("said"); raise(heard); close(form === formBrand ? "brands" : "featured", "wa"); });
    listen(form, "input", () => { heard.textContent = ""; });
  });
  listen($(".tp-more"), "click", (e) => { e.preventDefault(); const to = $("#tpSteps"); push("#tpSteps"); quiet(to); (narrow.matches ? to : to.closest(".tp-next")).scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); });
  if (typeof IntersectionObserver === "function") {
    const eye = new IntersectionObserver((es) => root.classList.toggle("tp-titles", es[es.length - 1].isIntersecting), { rootMargin: "-64px 0px -45%", threshold: 0.6 });
    eye.observe(list); off.push(() => { eye.disconnect(); root.classList.remove("tp-titles"); });
  }
  if (document.fonts && document.fonts.addEventListener) listen(document.fonts, "loadingdone", () => { printed = {}; if (laid) print(goal); hang(); });
  const type = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('500 60px "Bodoni Moda"'), document.fonts.load('400 14px "Poppins"')]).catch(() => {}) : Promise.resolve();
  listen(window, "pageshow", (e) => { if (e.persisted) LENT.forEach(([k, key, id]) => { let is = ""; try { is = clean(sessionStorage.getItem(key) || ""); } catch (err) { return; } const m = $(id); if (is !== state[k]) { m.value = is; m.dispatchEvent(new Event("input", { bubbles: true })); } }); });
  if (recall()) { opened = true; if (watch) watch.disconnect(); }
  chosen(); rooms(); sign(); SIDES.forEach((s) => { if (drafted[s]) tell[s](drafted[s]); });
  book.classList.add("is-live"); show(state.side, true);
  type.then(again);
  let late = 0; const settle = () => { const was = base; if (state.held) return; measure(); if (base !== was) again(); };
  if (typeof ResizeObserver === "function") { const ro = new ResizeObserver(() => { const s = stage.clientWidth + "x" + stage.clientHeight; if (s !== size && !state.held) { size = s; again(); clearTimeout(late); late = setTimeout(settle, 200); } }); ro.observe(stage); off.push(() => ro.disconnect()); }
  else listen(window, "resize", again);
  [[".tp-places", index.get("courtyard"), N], ["#tpKinds", 1, index.get("courtyard") - 1]].forEach(([s, a, b]) => {
    const get = async (e) => {
      const l = e.target.closest("label"), first = l && index.get($("input", l).value), all = []; for (let i = a; i <= b; i++) all.push(i);
      for (const i of all.sort((x, y) => (y === first) - (x === first))) { load(i); await ready(i); }
    };
    ["pointerover", "touchstart", "focusin"].forEach((t) => listen($(s), t, get, { passive: true, once: true }));
  });
  type.then(() => fields.forEach(small));
  return {
    show, from,
    back() { const m = /^#(featured|brands)$/.exec(location.hash), s = (history.state || {}).dotSide; show(m ? m[1] : s || (location.hash === "#tpSteps" ? "featured" : state.side)); },
    ahead(side) { by = true; load(0); load(page(side || state.side)); },
    entry(side) {
      const brought = chose && side === "brands"; chose = false; if (brought) arrived();
      const i = Math.max(0, SIDES.indexOf(side)), field = $("input[data-key]", panels[i]), press = $('[data-send="wa"]', formBrand);
      const first = (el) => el.getBoundingClientRect().bottom - join.getBoundingClientRect().top < window.innerHeight - 8, desktop = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 700px)").matches && first(field);
      return desktop ? (brought && state.brand && first(press) ? press : field) : $(".tp-h", panels[i]);
    },
    destroy() { release(); cancelAnimationFrame(raf); off.splice(0).forEach((fn) => fn()); },
  };
}
