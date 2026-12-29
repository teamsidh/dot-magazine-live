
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
  ["room", { name: "The Room", format: "single page", line: "One product: its form, its finish and where to use it.", media: "Print and digital", sample: "p/08-the-room/" }],
  ["window", { name: "The Window", format: "half page", line: "One colour or texture, with a close-up and a caption.", media: "Print and digital", sample: "p/08-the-room/#window-title" }],
  ["dot", { name: "The Dot", format: "tag in a moodboard", line: "An architect selects your product. A reader taps the dot, and it opens your product’s page.", media: "Digital only", sample: "p/07-the-dot/" }],
  ["facade", { name: "The Façade", format: "outside back cover", line: "The magazine closes. Your brand stays in view.", media: "Print and digital", sample: "p/10-the-facade/" }],
]);
const SIDES = ["featured", "brands"];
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
  const state = { side: root.dataset.door === "brands" ? "brands" : "featured", kind: "", kindBy: "", place: "courtyard", name: "", city: "", about: "", brand: "", rooms: { featured: 0, brands: 0 }, held: false };
  const fields = $$("input[data-key]"), clean = (v) => v.replace(/\s+/g, " ").trim();
  const remember = () => {
    const o = { kind: state.kind, kindBy: state.kindBy, place: state.place, roomA: state.rooms.featured, roomB: state.rooms.brands, open: opened, "tp-kind": 1, "tp-place": 1 };
    fields.forEach((el) => { o[el.dataset.key] = el.value; });
    try { sessionStorage.setItem(STORE_FORM, JSON.stringify(o)); } catch (e) {   }
  };
  const recall = () => {
    let o = {}, fresh = true;
    try { o = JSON.parse(sessionStorage.getItem(STORE_FORM) || "{}") || {}; } catch (e) { o = {}; }
    try { fresh = performance.getEntriesByType("navigation")[0].type === "navigate"; } catch (e) {   }
    fields.forEach((el) => { const v = o[el.dataset.key]; if (typeof v === "string" && v && !el.value) el.value = v; state[el.dataset.key] = clean(el.value); });
    if (o.kindBy && KINDS.some((k) => k.id === o.kind)) { state.kind = o.kind; state.kindBy = o.kindBy; }
    if (PLACES.has(o.place)) state.place = o.place;
    const asked = new URLSearchParams(location.search).get("place");
    if (PLACES.has(asked) && (fresh || !o.place)) state.place = asked;
    if (!(fresh && /^#(join|featured|brands)$/.test(location.hash))) SIDES.forEach((s, i) => { const n = +o[i ? "roomB" : "roomA"]; if (n >= 1 && n <= 15) state.rooms[s] = n; });
    return !fresh && !!o.open;
  };
  const page = (side) => index.get(side === "brands" ? state.place : state.kind || (state.rooms.featured === 12 ? "student" : "house")), want = () => page(state.side);
  function load(i, now = true) {
    const s = spreads[i]; if (!s) return;
    s.el.classList.add("is-near");
    if (now && !s.here) { $$("img", s.el).forEach((im) => { if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute("data-src"); } im.loading = "eager"; }); ready(i); }
  }
  function ready(i) {
    const s = spreads[i];
    return s.here || (s.here = Promise.all($$("img", s.el).map((im) => (im.decode ? im.decode().then(() => true, () => false) : true))).then((all) => { s.ok = all.every(Boolean); }));
  }
  let base = 0, zoom = 1, stageH = 0, stageW = 0, stageX = 0, stageY = 0, laid = 0;
  const six = (n) => Math.round(n / 6) * 6;
  function measure() {
    const b = stage.getBoundingClientRect(), w = probe.getBoundingClientRect().width;
    stageX = b.left; stageY = b.top + window.scrollY; stageW = b.width; stageH = b.height;
    base = narrow.matches && w > stage.clientWidth - 2 ? Math.ceil(stage.clientWidth / 6) * 6 : Math.floor(w / 6) * 6;
    zoom = parseFloat(getComputedStyle(stage).getPropertyValue("--z")) || 1;
  }
  function cam(i) {
    const s = spreads[i], side = s.closed === "back" ? 0.25 : -0.25;
    if (state.held) { const w = heldW(); return { w, x: s.closed ? side * w : 0, y: (stageH - w / 1.5) / 2, rot: 0 }; }
    let z = 1, x = 0, rot = 0;
    if (s.closed) { z = zoom; x = side; if (s.closed === "back") { rot = narrow.matches ? -3 : -4; z *= narrow.matches ? 0.91 : 0.96; } }
    const w = six(base * z);
    return { w, x: x * w, y: 0, rot };
  }
  function fit(nm, free = 1e4) {
    const box = nm.parentNode, w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    const low = nm.dataset.low ? +nm.dataset.low : 1;
    const largest = (hi) => {
      let lo = 10; nm.classList.remove("two");
      for (let k = 0; k < 9; k++) {
        const s = (lo + hi) / 2; nm.style.fontSize = s + "px";
        const tall = nm.offsetHeight, room = tall > s * 1.5 ? h * low : h;
        if (nm.scrollWidth <= w + 1 && tall <= room + 1 && tall + s * 0.17 <= free) lo = s; else hi = s;
      }
      return lo;
    };
    nm.classList.remove("tiny"); nm.style.width = ""; let s = largest(h * 1.12);
    if (s < Math.max(13, w * 0.09)) {
      nm.style.fontSize = s + "px"; const whole = nm.scrollWidth <= w + 1 ? s : 0;
      nm.classList.add("tiny"); s = largest(Math.max(13, w * 0.12));
      if (s < whole * 1.15) { nm.classList.remove("tiny"); s = whole; }
    }
    nm.style.width = ""; nm.style.fontSize = Math.floor(Math.max(10, s * 0.985) * 4) / 4 + "px";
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
    const key = [laid, state.name, state.city, state.about, state.brand, state.kind].join("|"); if (printed[i] === key) return; printed[i] = key;
    load(i, false);
    [s.l, s.r].forEach((pg) => {
      if (!pg) return;
      if (pg.classList.contains("tp-pg-back")) pg.style.setProperty("--s", pg.clientWidth / 600);
      const nm = $(".tp-nm", pg); if (!nm) return;
      nm.textContent = nm.dataset.who === "brand" ? state.brand || "Your brand" : state.name || "Your name";
      nm.classList.toggle("indic", /[\u0900-\u0DFF]/.test(nm.textContent));
      const work = $(".tp-work", pg), city = $("[data-city]", pg);
      if (work) {
        $(".tp-f-kind", pg).hidden = s.id === "house" ? state.kind !== "house" : !state.kind;
        $("[data-by]", pg).textContent = state.name || "Your name"; city.textContent = state.city || "Your city"; $("[data-work]", pg).textContent = state.about || "Your work, in one line.";
        whole(work); whole(city, city.parentNode);
      }
      fit(nm, work ? work.offsetTop - nm.parentNode.offsetTop - 5 : undefined);
    });
  }
  let p = 0, v = 0, goal = 0, way = [0], raf = 0, last = 0, on = [], turns = 0;
  const lerp = (a, b, f) => a + (b - a) * f;
  const put = (el, z, t, shade) => { el.classList.add("on"); el.style.zIndex = z; el.style.transform = t || "none"; el.style.setProperty("--sh", shade || 0); on.push(el); };
  function draw() {
    const i = Math.floor(p + 1e-6); let f = p - i; if (f < 1e-4) f = 0;
    const A = way[i], B = f ? way[i + 1] : A, old = on, a = spreads[A], b = spreads[B], P = "perspective(" + Math.round(laid * 3.2) + "px) ", bend = Math.sin(Math.PI * f); on = [];
    if (!f) { if (a.l) put(a.l, 1); if (a.r) put(a.r, 1); }
    else {
      if (a.l) put(a.l, 1, "", f > 0.5 ? 0.3 * bend : 0);
      if (b.r) put(b.r, 1, "", f < 0.5 ? 0.3 * bend : 0);
      if (f < 0.5) { if (a.r) put(a.r, 3, P + "rotateY(" + (-180 * f).toFixed(2) + "deg) skewY(" + (-2.2 * bend).toFixed(2) + "deg)", 0.52 * f); }
      else if (b.l) put(b.l, 3, P + "rotateY(" + (180 * (1 - f)).toFixed(2) + "deg) skewY(" + (2.2 * bend).toFixed(2) + "deg)", 0.4 * (1 - f));
    }
    old.forEach((el) => { if (!on.includes(el)) { el.classList.remove("on"); el.style.transform = "none"; } });
    const c = cam(A), d = f ? cam(B) : c, w = lerp(c.w, d.w, f), r = lerp(c.rot, d.rot, f), left = -laid / 2, top = -laid / 3;
    let x = lerp(c.x, d.x, f), y = lerp(c.y, d.y, f);
    const ox = stageX + stageW / 2 + left, oy = stageY + stageH / 2 + top;
    if (!f && !r) { x = Math.round(x + ox) - ox; y = Math.round(y + oy) - oy; }
    book.style.transform = "translate(" + (x + left).toFixed(3) + "px," + (y + top).toFixed(3) + "px)" + (r ? " rotate(" + r.toFixed(2) + "deg)" : "") + (Math.abs(w / laid - 1) > 1e-4 ? " scale(" + (w / laid).toFixed(4) + ")" : "");
    const L = lerp(a.closed === "front" ? 0 : 1, b.closed === "front" ? 0 : 1, f), R = lerp(a.closed === "back" ? 0 : 1, b.closed === "back" ? 0 : 1, f), at = lerp(A, B, f) / N;
    paper.shL.style.opacity = L; paper.shR.style.opacity = R;
    paper.edL.style.transform = "scaleX(" + (0.35 + 0.65 * at) * L + ")"; paper.edR.style.transform = "scaleX(" + (1 - 0.65 * at) * R + ")";
  }
  const lay = () => { const w = cam(goal).w; if (w > 0 && Math.abs(w - laid) > 0.2) { laid = w; book.style.width = w + "px"; } };
  function tick(t) {
    const h = Math.min(0.034, (t - last) / 1000 || 0.016) / 4, W = 13, end = way.indexOf(goal); last = t;
    for (let k = 0; k < 4; k++) { v += (W * W * (end - p) - 2 * W * v) * h; p += v * h; }
    p = Math.max(0, Math.min(way.length - 1, p));
    if (Math.abs(end - p) < 0.004 && Math.abs(v) < 0.06) { rest(); return; }
    draw(); raf = requestAnimationFrame(tick);
  }
  function rest() { cancelAnimationFrame(raf); raf = 0; way = [goal]; p = 0; v = 0; book.classList.remove("moving"); draw(); if (opened) near(); }
  const near = () => { load(goal - 1); load(goal + 1); load(page(state.side === "brands" ? "featured" : "brands")); (window.requestIdleCallback || setTimeout)(() => { print(goal - 1); print(goal + 1); }); };
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  function turn(at) {
    const n = ++turns, to = opened ? want() : 0; load(to); load(want()); say();
    if (at || !opened || spreads[to].ok) { lift(at); return; }
    Promise.race([ready(to), wait(6000)]).then(() => { if (n === turns) lift(); });
  }
  function lift(at) {
    measure();
    const to = opened ? want() : 0, i = Math.floor(p + 1e-6), f = p - i > 1e-4 ? p - i : 0, A = way[i], B = f ? way[i + 1] : A, inside = to > A && to < B;
    way = spreads.map((s, j) => j).filter((j) => j === to || j === A && !(inside && f >= 0.5) || j === B && !(inside && f < 0.5) || (j > Math.min(A, to) && j < Math.max(B, to) && !(j > A && j < B) && spreads[j].ok));
    p = way.indexOf(inside && f >= 0.5 ? to : A) + f; goal = to; lay();
    way.forEach(print); print(want());
    if (at || still.matches || !opened) { rest(); return; }
    if (!raf) { book.classList.add("moving"); last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  const say = () => book.setAttribute("aria-label", "Sample: the magazine open at " + (state.side === "brands" ? PLACES.get(state.place).name + ", with the name " + (state.brand || "Your brand") : "an opening page, with the name " + (state.name || "Your name")));
  function again() { measure(); laid = 0; printed = {}; lay(); [goal, goal - 1, goal + 1, want()].forEach(print); draw(); }
  let opened = still.matches, seen = false, asked = false, watch = null;
  function open(at) { if (opened) return; opened = true; if (watch) watch.disconnect(); remember(); turn(at); }
  function arrive() {
    if (opened || asked || !seen || root.classList.contains("is-jumping")) return;
    asked = true; load(want());
    Promise.all([wait(260), Promise.race([Promise.all([type, ready(want())]), wait(2000)])]).then(() => { asked = false; if (seen) open(); });
  }
  if (typeof IntersectionObserver === "function") {
    watch = new IntersectionObserver((es) => { const e = es[es.length - 1]; seen = e.isIntersecting && (e.intersectionRatio >= 0.55 || e.intersectionRect.height > window.innerHeight * 0.5); arrive(); }, { threshold: [0, 0.3, 0.55, 0.8] });
    const ahead = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { ahead.disconnect(); load(0); load(want()); } }, { rootMargin: "160% 0px" });
    if (!opened) watch.observe(stage);
    ahead.observe(stage); off.push(() => { watch.disconnect(); ahead.disconnect(); });
  } else opened = true;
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
    fields.forEach(small); slide();
    tabs.forEach((t) => { const is = t.dataset.side === side; t.setAttribute("aria-selected", String(is)); t.tabIndex = is ? 0 : -1; });
    turn(at);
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
  const kinds = $("#tpKinds"), onward = $(".tp-kinds-on"), twice = $("#tpTwice");
  const goesOn = () => { onward.hidden = !(kinds.scrollWidth > kinds.clientWidth + 8 && kinds.scrollLeft < kinds.scrollWidth - kinds.clientWidth - 8); kinds.classList.toggle("goes-on", !onward.hidden); };
  function slide(soft) {
    const r = $("input:checked", kinds), l = r && r.parentNode;
    if (l && kinds.scrollWidth > kinds.clientWidth + 8) kinds.scrollTo({ left: l.offsetLeft - (kinds.clientWidth - l.offsetWidth) / 2, behavior: soft && !still.matches ? "smooth" : "auto" });
    goesOn();
  }
  const see = $("#tpSee"), sample = see.getAttribute("href").slice(0, -see.dataset.to.length);
  function chosen() {
    const q = PLACES.get(state.place);
    $$('input[name="tp-kind"]').forEach((r) => { r.checked = r.value === state.kind; });
    $$('input[name="tp-place"]').forEach((r) => { r.checked = r.value === state.place; });
    $(".tp-say-t").textContent = q.line; $(".tp-say-m").textContent = q.media; $(".tp-say-f").textContent = q.format.charAt(0).toUpperCase() + q.format.slice(1) + " · ";
    desk.dataset.place = state.place; $$("[data-ask]").forEach((e) => { e.textContent = q.name; });
    see.href = sample + q.sample; see.dataset.to = q.sample; $("span", see).textContent = q.name;
    drafts();
  }
  const kind = (id) => { state.kind = id; state.kindBy = id ? "me" : ""; chosen(); slide(true); remember(); open(); turn(); };
  listen(kinds, "change", (e) => { if (e.target.checked) kind(e.target.value); });
  listen(kinds, "click", (e) => { if (e.target.value && e.target.value === state.kind) { e.target.checked = false; kind(""); } });
  let spent = false;
  listen(kinds, "keydown", (e) => { if (e.key !== " " || !e.target.value) return; if (spent) e.preventDefault(); else if (e.target.value === state.kind) { e.preventDefault(); spent = true; kind(""); } });
  listen(kinds, "keyup", (e) => { if (e.key === " " && spent) { e.preventDefault(); spent = false; } });
  listen(kinds, "scroll", goesOn, { passive: true });
  listen(onward, "click", () => kinds.scrollBy({ left: kinds.clientWidth * 0.7, behavior: still.matches ? "auto" : "smooth" }));
  listen($(".tp-places"), "change", (e) => { state.place = e.target.value; chosen(); remember(); open(); turn(); });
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
      const k = KINDS.find((x) => x.room === n && !/^(house|student)$/.test(x.id));
      if (k && side === "featured") { state.kind = k.id; state.kindBy = "room"; }
      if (side === "brands" && PLACES.has(place)) state.place = place;
    }
    chosen(); rooms();
  }
  SIDES.forEach((s) => listen($("button", $(labels[s][0])), "click", () => { state.rooms[s] = 0; rooms(); turn(); quiet($(".tp-h", panels[SIDES.indexOf(s)])); }));
  function small(el) {
    if (!el.closest(".tp-field-name") || !el.clientWidth) return;
    el.style.fontSize = ""; let s = parseFloat(getComputedStyle(el).fontSize);
    while (s > 17 && el.scrollWidth > el.clientWidth) { s -= 1; el.style.fontSize = s + "px"; }
    if (el.style.fontSize) el.style.fontSize = s - 0.5 + "px";
  }
  fields.forEach((el) => {
    listen(el, "input", () => { small(el); state[el.dataset.key] = clean(el.value); if (state[el.dataset.key]) fault(el, false); open(state.held); print(goal); say(); drafts(); remember(); });
    listen(el, "focus", () => { if (/^(name|brand)$/.test(el.dataset.key)) book.classList.add("is-typing"); hold(); });
    listen(el, "blur", () => { book.classList.remove("is-typing"); setTimeout(() => { if (!fields.includes(document.activeElement)) release(); }, 60); });
  });
  $$(".tp-nmbox").forEach((b) => listen(b, "click", () => { $(state.side === "brands" ? "#tpMaker" : "#tpName").focus({ preventScroll: !narrow.matches }); }));
  const vv = window.visualViewport, free = () => (vv ? vv.height : window.innerHeight), vTop = () => (vv ? vv.offsetTop : 0);
  function heldW() { return six(Math.max(180, Math.min(base, (free() - 118) * 1.5))); }
  const holdTop = () => stage.style.setProperty("--hold", vTop() - (stageH - heldW() / 1.5) + "px");
  const behind = [$(".tp-reach"), $("#tpWork .tp-vow")];
  const covered = () => { const low = state.held ? stage.getBoundingClientRect().bottom + 13 : -1e4; behind.forEach((el) => { const r = el.getBoundingClientRect(); el.classList.toggle("tp-away", state.held && r.height > 0 && r.top < low); }); };
  function keep() {
    if (!state.held) return; holdTop(); covered();
    const el = document.activeElement; if (!fields.includes(el)) return;
    const r = el.getBoundingClientRect(), under = vTop() + heldW() / 1.5 + 34, low = vTop() + free() - 14;
    if (r.top < under || r.bottom > low) window.scrollBy(0, r.top - under);
    covered();
  }
  function hold() {
    if (!narrow.matches) return;
    if (!opened) open(true); else if (raf) rest();
    measure(); state.held = true; stage.classList.add("is-held"); root.classList.add("tp-typing"); holdTop(); lay(); print(goal); draw();
    setTimeout(keep, 40); setTimeout(keep, 380);
  }
  function release() { if (!state.held) return; state.held = false; size = ""; stage.classList.remove("is-held"); if (!document.activeElement.closest("#cpPrint")) root.classList.remove("tp-typing"); covered(); measure(); lay(); print(goal); draw(); }
  let size = "";
  const refit = () => { if (!state.held) { if (fields.includes(document.activeElement)) hold(); return; } if (!narrow.matches) { release(); return; } measure(); lay(); print(goal); draw(); keep(); };
  if (vv) { listen(vv, "resize", refit); listen(vv, "scroll", () => { if (state.held) holdTop(); }); }
  listen(window, "scroll", () => { if (state.held) covered(); }, { passive: true });
  listen(window, "resize", () => { refit(); fields.forEach(small); goesOn(); });
  function message(side) {
    const n = state.rooms[side], room = n ? "Room " + String(n).padStart(2, "0") + " " + roomName(n) : "";
    if (side === "brands") {
      const q = PLACES.get(state.place);
      return [CONTACT.drafts.join, "Brand: " + state.brand, "Place we ask about: " + q.name + " (" + q.format + ")", room && "Seen in: " + room, "Product photo or link: "].filter(Boolean).join("\n");
    }
    return [CONTACT.drafts.featured, "Name: " + state.name, state.city && "City: " + state.city, state.kind && "Kind of work: " + KINDS.find((k) => k.id === state.kind).name, state.about && "About the work: " + state.about, room && room.replace("Room", "Room:")].filter(Boolean).join("\n");
  }
  const parts = [[formWork, "featured", "A project for DOT. Magazine, Issue 01"], [formBrand, "brands", "Request to join DOT. Magazine, Issue 01"]];
  function drafts() {
    parts.forEach(([form, side, subject]) => {
      const m = encodeURIComponent(message(side));
      $('[data-send="wa"]', form).href = CONTACT.whatsapp[0].href + "?text=" + m;
      $('[data-send="mail"]', form).href = "mailto:" + CONTACT.email + "?subject=" + encodeURIComponent(subject) + "&body=" + m;
      const r = $(".tp-again", form); r.href = $('[data-send="' + (r.target ? "wa" : "mail") + '"]', form).href;
    });
    twice.href = $('[data-send="wa"]', formBrand).href;
  }
  function fault(el, is) {
    const err = el.getAttribute("aria-describedby"); if (!err) return;
    if (is) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    document.getElementById(err).hidden = !is;
  }
  const given = (name) => { if (clean(name.value)) return true; fault(name, true); name.focus(); return false; };
  let up = null, upT = 0;
  const rise = () => { const h = window.innerHeight, by = Math.min(Math.max(0, up.el.getBoundingClientRect().bottom + 16 - h), up.head.getBoundingClientRect().top - 72); if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: still.matches ? "auto" : "smooth" }); };
  const raise = (el, head = el) => { up = { el, head, at: performance.now() }; rise(); };
  listen(window, "resize", () => { if (!up || performance.now() - up.at > 1500) return; clearTimeout(upT); upT = setTimeout(() => { if (up && !state.held) rise(); up = null; }, 1000); });
  ["wheel", "touchmove"].forEach((t) => listen(window, t, () => { up = null; }, { passive: true }));
  parts.forEach(([form, side]) => {
    const own = $$("input[data-key]", form), name = own[0], note = $(".tp-note", form), idle = note.textContent, out = $(".tp-out", form), reopen = $(".tp-again", out), copy = $(".tp-copy", out);
    const ok = () => given(name);
    const send = () => { if (ok()) $('[data-send="wa"]', form).click(); };
    listen(form, "click", (e) => {
      const a = e.target.closest("[data-send]"); if (!a) return;
      if (!ok()) { e.preventDefault(); return; }
      drafts(); note.textContent = note.dataset[a.dataset.send]; note.classList.add("said");
      reopen.href = a.href; if (a.dataset.send === "mail") reopen.removeAttribute("target"); else reopen.target = "_blank";
      out.hidden = false; raise(out);
    });
    listen(form, "submit", (e) => { e.preventDefault(); send(); });
    listen(form, "input", () => { if (out.hidden) return; note.textContent = idle; note.classList.remove("said"); out.hidden = true; });
    listen(form, "keydown", (e) => {
      if (e.key === "Enter" && e.target.name === "tp-place") { e.preventDefault(); if (!e.repeat) send(); return; }
      const i = own.indexOf(e.target); if (e.key !== "Enter" || i < 0) return;
      if (e.isComposing || e.keyCode === 229) return;
      e.preventDefault(); if (!ok()) return;
      if (own[i + 1]) { own[i + 1].focus(); return; }
      e.target.blur(); if (side !== "brands") { send(); return; }
      $(".tp-places input:checked", form).focus({ preventScroll: true }); raise($(".tp-send", form), $(".tp-places", form));
    });
    listen(copy, "click", () => {
      copyMessage(copy, message(side), quiet);
    });
  });
  const heard = $("#tpTwiceNote");
  listen(twice, "click", (e) => { if (!given($("#tpMaker"))) { e.preventDefault(); return; } drafts(); heard.textContent = $(".tp-note", formBrand).dataset.wa; heard.classList.add("said"); raise(heard); });
  listen(formBrand, "input", () => { heard.textContent = ""; });
  listen($(".tp-more"), "click", (e) => { e.preventDefault(); const to = $("#tpSteps"); quiet(to); to.closest(".tp-next").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "start" }); });
  if (typeof IntersectionObserver === "function") {
    const eye = new IntersectionObserver((es) => root.classList.toggle("tp-titles", es[es.length - 1].isIntersecting), { rootMargin: "-64px 0px -45%", threshold: 0.6 });
    eye.observe(list); off.push(() => { eye.disconnect(); root.classList.remove("tp-titles"); });
  }
  const type = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('500 60px "Bodoni Moda"'), document.fonts.load('400 14px "Poppins"')]).catch(() => {}) : Promise.resolve();
  if (recall()) { opened = true; if (watch) watch.disconnect(); }
  chosen(); rooms();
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
  type.then(() => { fields.forEach(small); slide(); });
  return {
    show, from,
    back() { const m = /^#(featured|brands)$/.exec(location.hash), s = (history.state || {}).dotSide; show(m ? m[1] : s || state.side); },
    ahead(side) { load(0); load(page(side || state.side)); },
    entry(side) {
      const i = Math.max(0, SIDES.indexOf(side)), field = $("input[data-key]", panels[i]);
      const desktop = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 700px)").matches && field.getBoundingClientRect().bottom - join.getBoundingClientRect().top < window.innerHeight - 8;
      return desktop ? field : $(".tp-h", panels[i]);
    },
    destroy() { release(); cancelAnimationFrame(raf); off.splice(0).forEach((fn) => fn()); },
  };
}
