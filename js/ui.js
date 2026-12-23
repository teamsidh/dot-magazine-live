
import * as DATA from "./data.js";
import { createSound } from "./sound.js";
const WA = "https://wa.me/918796689847";
const STORE_STOP = "dot:stop";
const VERDICT = {
  none: "Your name is enough to start.",
  open: "The door is open, {name}.",
  openPlain: "The door is open.",
  all: "The door is open, {name}. All four windows are lit.",
  allPlain: "The door is open. All four windows are lit.",
  error: "Add your name first. It is all we need to start.",
};
const STORE_FORM = "dot:forms";
const FALLBACK = {
  status: "WhatsApp should open in a new tab with a draft. Nothing is sent until you send it.",
  forRoom: "For Room {n} · {name}",
  notes: [
    "One deep colour for a wall that should be remembered.",
    "Repeat the block to form a screen. Sunlight draws a second pattern on the floor.",
    "Open pores, warm tone. A stone that shows its age well.",
    "A calm grain for doors, panels and joinery.",
  ],
};
const TONE_BG = { paper: "", indigo: "#1D2F55", terra: "#8F3418", cobalt: "#1F48B8", orange: "#E8490F", ink: "#141312" };
const filmSeconds = (name) =>
  name === "hand1" ? 3.5 : /^hand/.test(name) ? 3 : name === "relay-end" ? 3 : name === "enter" ? 3 :
  name === "f0" ? 3 : /^f\d$/.test(name) ? 3.5 : /^r\d\d$/.test(name) ? 3.5 : name === "poster" ? 5 : name === "street" ? 4 : 0;
const $ = (sel, root = document) => { try { return root.querySelector(sel); } catch (e) { return null; } };
const $$ = (sel, root = document) => { try { return Array.from(root.querySelectorAll(sel)); } catch (e) { return []; } };
const pad = (n) => String(n).padStart(2, "0");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const text = (el) => (el && el.textContent ? el.textContent.replace(/\s+/g, " ").trim() : "");
const reducedMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
const isPhone = () => window.innerWidth < 900;
export function addressAtBoot(data = DATA) {
  const stops = (data && data.STOPS) || DATA.STOPS;
  const hash = (location.hash || "").slice(1);
  const out = { hash, stop: null, door: null, restored: false };
  const m = /^room-(\d\d?)$/.exec(hash);
  if (m && +m[1] >= 1 && +m[1] <= 15) out.stop = "r" + pad(+m[1]);
  else if (hash === "featured" || hash === "brands" || hash === "ask") { out.stop = "join"; out.door = hash; }
  else if (hash === "relay") out.stop = "hand1";
  else if (/^floor-[012]$/.test(hash)) out.stop = "r" + pad(+hash.slice(6) * 5 + 1);
  else if (hash && stops.includes(hash)) out.stop = hash;
  if (!out.stop && !hash && !/[?&]at=/.test(location.search)) {
    try {
      const nav = performance.getEntriesByType("navigation")[0];
      const saved = sessionStorage.getItem(STORE_STOP);
      if (nav && nav.type === "reload" && saved && saved !== "cover" && stops.includes(saved)) { out.stop = saved; out.restored = true; }
    } catch (e) {   }
  }
  return out;
}
export function initUI({ tier = null, nav = null, bus = null, data = null, manifest = null, sound = null, sample = null, under = null, stay = false } = {}) {
  data = data || DATA;
  const root = document.documentElement;
  const STOPS = data.STOPS || DATA.STOPS;
  const ROOMS = data.ROOMS || DATA.ROOMS;
  const FLOORS = data.FLOORS || DATA.FLOORS;
  const ROOF = data.ROOF || DATA.ROOF;
  if (!sound) { try { sound = createSound(); } catch (e) { sound = null; } }
  const state = { nav, cur: null, room: 0, selfFocus: false, stepping: false, chosen: null, chosenB: null, liftAt: null, keyIdx: -1, keyAt: 0, barHold: 0 };
  const undo = [];
  const listen = (target, type, fn, opts) => {
    if (!target || !target.addEventListener) return;
    target.addEventListener(type, fn, opts);
    undo.push(() => target.removeEventListener(type, fn, opts));
  };
  const on = (type, fn) => {
    if (!bus || typeof bus.on !== "function") return;
    const safe = (detail) => { try { fn(detail || {}); } catch (e) { console.warn("[ui]", type, e); } };
    bus.on(type, safe);
    undo.push(() => { try { bus.off && bus.off(type, safe); } catch (e) {   } });
  };
  const emit = (type, detail) => { try { bus && bus.emit && bus.emit(type, detail); } catch (e) {   } };
  const part = (name, fn) => { try { fn(); } catch (e) { console.warn("[ui] " + name + " skipped:", e); } };
  const snd = (method, ...args) => { try { return sound && typeof sound[method] === "function" ? sound[method](...args) : undefined; } catch (e) { return undefined; } };
  const motion = () => !!state.nav && root.classList.contains("motion");
  const stopNames = () => {
    try { const s = state.nav && state.nav.stops; if (s && s.length) return s.map((x) => x.name); } catch (e) {   }
    return STOPS;
  };
  const current = () => {
    if (state.cur) return state.cur;
    try { return state.nav ? state.nav.current() : null; } catch (e) { return null; }
  };
  const focusQuiet = (el) => {
    if (!el || typeof el.focus !== "function") return;
    state.selfFocus = true;
    try { el.focus({ preventScroll: true }); } catch (e) {   }
    state.selfFocus = false;
  };
  const makeFocusable = (el) => { if (el && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1"); return el; };
  const focusFirst = (...els) => {
    for (const el of els) { if (!el) continue; focusQuiet(makeFocusable(el)); if (document.activeElement === el) return el; }
    return null;
  };
  const resetStageScroll = () => {
    $$(".act-stage, #over, #street, #under, #dot").forEach((el) => { if (el.scrollLeft) el.scrollLeft = 0; if (el.scrollTop) el.scrollTop = 0; });
    if (window.scrollX) window.scrollTo(0, window.scrollY);
  };
  const stopOf = (el) => {
    if (!el || !el.closest) return null;
    if (el.closest(".poster-rooms")) return "poster";
    const room = el.closest("article.room");
    if (room) { const n = +room.getAttribute("data-n"); return n >= 1 && n <= 15 ? "r" + pad(n) : null; }
    if (el.closest("#poster")) return "poster";
    if (el.closest("#street")) return "street";
    return null;
  };
  const focusAtStop = (name) => {
    const m = /^r(\d\d)$/.exec(name || "");
    if (m) return focusFirst(roomHead(+m[1]));
    if (name === "poster") return focusFirst(isPhone() ? $("#poster .poster-open") : $(".poster-rooms .room-go"), $("#poster .poster-h"), $("#building-title"));
    if (name === "street") return focusFirst($("#street h2"), $("#building-title"));
    if (name === "sample") return focusFirst($("#sample-title"));
    if (name === "join") return focusFirst($("#join-title"));
    if (/^(enter|f\d)$/.test(name || "")) return focusFirst($("#building-title"));
    const play = $("#play");
    return focusFirst(play && !play.hidden && getComputedStyle(play).visibility !== "hidden" ? play : null, $("#cover"));
  };
  const roomEl = (n) => document.getElementById("room-" + pad(n));
  const roomHead = (n) => { const r = roomEl(n); return r ? makeFocusable($(".room-name", r)) : null; };
  const roomName = (n) => text($(".room-name", roomEl(n) || document.createElement("i"))) || (ROOMS[n - 1] ? ROOMS[n - 1].name : "");
  part("fallback styles", () => {
    if ($("#ui-states")) return;
    const style = document.createElement("style");
    style.id = "ui-states";
    style.textContent = [
      ":where(.bar){transition:transform .35s cubic-bezier(.2,.7,.1,1)}",
      ":where(.bar.is-hidden){transform:translateY(-110%)}",
      ":where(.film-stop){position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);min-height:48px;z-index:70}",
      ":where(.film-stop[hidden]){display:none}",
      ":where(.map-room.is-seen){fill:currentColor}",
      ":where(.map-room.is-here){fill:#E8490F;stroke:#E8490F}",
      ":where(.door){transition:opacity .4s}",
      ":where(.door.is-dim){opacity:.55}",
    ].join("\n");
    document.head.insertBefore(style, document.head.firstChild);
    undo.push(() => style.remove());
  });
  function setTone(tone) {
    if (!tone || !(tone in TONE_BG)) return;
    [$("#bar"), $("#rail"), $("#hud"), $("#filmStop"), root].forEach((el) => { if (el) el.setAttribute("data-tone", tone); });
    root.style.backgroundColor = TONE_BG[tone];
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", TONE_BG[tone] || "#F6F1E7");
  }
  on("tone", ({ tone }) => setTone(tone));
  const mapRooms = $$(".map-room");
  part("map titles", () => {
    mapRooms.forEach((c) => {
      const n = +c.getAttribute("data-n");
      if (!n || $("title", c)) return;
      const t = document.createElementNS("http://www.w3.org/2000/svg", "title");
      t.textContent = pad(n) + " " + roomName(n);
      c.appendChild(t);
    });
  });
  function setRoom(n, { roof = false } = {}) {
    state.room = n;
    const folio = $("#folio"); if (folio) folio.textContent = pad(n);
    const hudRoom = $("#hudRoom"); if (hudRoom && n) hudRoom.textContent = pad(n);
    mapRooms.forEach((c) => {
      const k = +c.getAttribute("data-n");
      c.classList.toggle("is-here", !roof && k === n);
      c.classList.toggle("is-seen", k < n || (roof && k <= n));
    });
    const sun = $(".map-sun"); if (sun) sun.classList.toggle("is-here", roof);
    $$('#index a[href^="#room-"]').forEach((a) => {
      if (!roof && a.getAttribute("href") === "#room-" + pad(n)) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  }
  let datumRaf = 0, datumNow = 0;
  const datumText = (v) => (v < 0 ? "−" : "+") + Math.abs(v).toFixed(2);
  function setDatum(to, instant) {
    const el = $("#hudDatum"); if (!el) return;
    cancelAnimationFrame(datumRaf);
    if (instant || reducedMotion()) { datumNow = to; el.textContent = datumText(to); return; }
    const from = datumNow, t0 = performance.now(), dur = 700;
    const step = (t) => {
      const k = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
      datumNow = from + (to - from) * e;
      el.textContent = datumText(datumNow);
      if (k < 1) datumRaf = requestAnimationFrame(step);
    };
    datumRaf = requestAnimationFrame(step);
  }
  function setFloor(floor, instant) {
    const hud = $("#hud"), label = $("#hudFloor");
    state.liftAt = null;
    $$("#floors a").forEach((a) => { if (a.dataset.fl === String(floor)) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    if (floor === "roof") {
      setDatum(parseFloat(ROOF.datum), instant);
      if (hud) hud.classList.add("is-roof");
      return;
    }
    const F = FLOORS[floor]; if (!F) return;
    if (hud) { hud.classList.remove("is-roof"); hud.setAttribute("data-floor", String(floor)); }
    if (label) {
      label.textContent = "";
      const a = document.createElement("span"), b = document.createElement("span");
      a.className = "hud-fl"; a.textContent = " · " + F.label; b.className = "hud-ft"; b.textContent = " · " + F.title;
      label.append(a, b);
    }
    setDatum(parseFloat(F.datum), instant);
  }
  on("floor", ({ floor }) => setFloor(floor));
  on("jump", ({ on: away }) => root.classList.toggle("is-jumping", !!away));
  function showBar(ms = 900) {
    state.barHold = performance.now() + ms;
    const bar = $("#bar"); if (bar) bar.classList.remove("is-hidden");
  }
  function setBarAct(name) {
    const bar = $("#bar"); if (!bar || !name) return;
    const inRooms = /^(enter|f\d|r\d\d)$/.test(name);
    const act = inRooms ? "rooms" : /^(poster|street)$/.test(name) ? "finale" : /^(sample|join)$/.test(name) ? "below" : "cover";
    bar.setAttribute("data-act", act);
    root.setAttribute("data-act", act);
    const link = $(".bar-link", bar); if (link) link.hidden = false;
    const lift = $("#lift"); if (lift) lift.hidden = !/^r\d\d$/.test(name);
  }
  part("bar scroll", () => {
    let lastY = window.scrollY, queued = false;
    const run = () => {
      queued = false;
      const bar = $("#bar"); if (!bar) return;
      const b = $("#building"), y = window.scrollY;
      const below = b ? b.getBoundingClientRect().bottom <= window.innerHeight - 2 : false;
      const jumped = Math.abs(y - lastY) > window.innerHeight * 1.5;
      bar.classList.toggle("is-solid", below && motion());
      if (!below || jumped || performance.now() < state.barHold || y < lastY - 4 || bar.contains(document.activeElement)) bar.classList.remove("is-hidden");
      else if (y > lastY + 4) bar.classList.add("is-hidden");
      lastY = y;
      railMarks();
    };
    let cutWas = null;
    const railMarks = () => {
      const rail = $("#rail"), foot = $(".foot"), b = $("#building"); if (!rail || !foot || !rail.offsetWidth) return;
      const vh = window.innerHeight, top = foot.getBoundingClientRect().top;
      const solid = !motion() || (b ? b.getBoundingClientRect().bottom <= vh - 2 : false);
      const dark = solid && top < vh - Math.min(foot.offsetHeight, vh) / 2;
      const key = (solid ? 1 : 0) + (dark ? 2 : 0);
      if (key === cutWas) return;
      cutWas = key;
      rail.classList.toggle("is-solid", solid); rail.classList.toggle("is-dark", dark);
    };
    listen(window, "scroll", () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
    listen(window, "resize", () => { cutWas = undefined; railMarks(); });
    requestAnimationFrame(run);
    listen($("#bar"), "focusin", () => { const bar = $("#bar"); if (bar) bar.classList.remove("is-hidden"); });
  });
  part("progress", () => {
    let q = false;
    const run = () => {
      q = false;
      const j = $("#join"); if (!j) return;
      const end = j.getBoundingClientRect().top + window.scrollY;
      root.style.setProperty("--prog", clamp(end > 0 ? window.scrollY / end : 1, 0, 1).toFixed(4));
    };
    listen(window, "scroll", () => { if (!q) { q = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  });
  part("door leaves", () => {
    const doors = $$(".door");
    if (!doors.length || reducedMotion() || typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { const d = e.target.closest(".door"); if (d) d.classList.add("is-open"); io.unobserve(e.target); } }), { threshold: 0.3 });
    doors.forEach((d) => { const fig = $(".door-fig", d); if (!fig) return; d.classList.add("has-leaf"); io.observe(fig); });
  });
  let live = null;
  let sayTimer = 0;
  function announce(n) {
    if (!(film.on || state.stepping)) { clearTimeout(sayTimer); sayTimer = setTimeout(() => { if (state.room === n) speak(n); }, 900); return; }
    speak(n);
  }
  function speak(n) {
    if (!live) {
      live = $("#live") || $("[data-live]");
      if (!live) {
        live = document.createElement("p");
        live.id = "live"; live.className = "vh";
        live.setAttribute("aria-live", "polite");
        live.style.cssText = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0";
        document.body.appendChild(live);
      }
    }
    const R = ROOMS[n - 1], F = R ? FLOORS[R.floor] : null;
    live.textContent = "Room " + pad(n) + " of 15. " + roomName(n) + "." + (F ? " " + F.label + "." : "");
  }
  const hashFor = (name) => (name === "cover" || !name ? "" : /^r\d\d$/.test(name) ? "#room-" + name.slice(1) : "#" + name);
  const urlFor = (hash) => location.pathname + location.search + (hash || "");
  function pushHash(hash) {
    if (sample) sample.keep(true);
    if (under) under.keep(true);
    try { if ((location.hash || "") !== (hash || "")) history.pushState({ dot: 1 }, "", urlFor(hash)); } catch (e) {   }
  }
  let replaceTimer = 0;
  function replaceHashSoon(name) {
    clearTimeout(replaceTimer);
    replaceTimer = setTimeout(() => {
      if (film.on) return;
      if (name === "join" && /^#(featured|brands|ask)$/.test(location.hash)) return;
      const shown = resolve(location.hash);
      if (location.hash && shown && shown.type === "stop" && shown.name === name) return;
      try { if ((location.hash || "") !== hashFor(name)) history.replaceState(history.state, "", urlFor(hashFor(name))); } catch (e) {   }
      if (under && name === "join") under.keep();
    }, 400);
  }
  function resolve(href) {
    const id = String(href || "").replace(/^#/, "");
    const names = stopNames();
    const stop = (name, focusEl, hash) => (names.includes(name) ? { type: "stop", name, focusEl: focusEl || null, hash: hash != null ? hash : hashFor(name) } : null);
    if (id === "" || id === "top" || id === "cover" || id === "main") return stop("cover", null, "");
    if (id === "index") return { type: "index" };
    if (id === "relay") return stop("hand1", null, "#relay");
    if (id === "building" || id === "contents-list" || id === "building-title") return stop("r01", roomHead(1));
    let m = /^room-(\d\d?)$/.exec(id);
    if (m && +m[1] >= 1 && +m[1] <= 15) return stop("r" + pad(+m[1]), roomHead(+m[1]));
    m = /^floor-([012])$/.exec(id);
    if (m) { const first = ROOMS.find((r) => r.floor === +m[1]); return first ? stop("r" + pad(first.n), roomHead(first.n)) : null; }
    if (id === "sample" || id === "sample-title") return stop("sample", makeFocusable($("#sample-title")), "#sample");
    if (id === "join" || id === "join-title") return stop("join", makeFocusable($("#join-title")), "#join");
    if (id === "featured" || id === "brands" || id === "ask") { const el = document.getElementById(id); return el ? { type: "door", el, hash: "#" + id } : stop("join", null, "#join"); }
    if (names.includes(id)) return stop(id);
    return null;
  }
  function whenArrived(ret, name, ms = 1500) {
    if (ret && typeof ret.then === "function") return Promise.race([ret.catch(() => {}), new Promise((r) => setTimeout(r, ms + 1500))]);
    return new Promise((done) => {
      let finished = false;
      const end = () => { if (finished) return; finished = true; try { bus && bus.off && bus.off("stop", seen); } catch (e) {   } done(); };
      const seen = (d) => { if (d && d.name === name) setTimeout(end, 60); };
      if (current() === name) { setTimeout(end, 60); return; }
      if (bus && bus.on) bus.on("stop", seen);
      setTimeout(end, ms);
    });
  }
  let doorTimer = 0;
  let selectDoor = () => {};
  function markDoor(el) {
    if (!el) return;
    selectDoor(el.id);
    const doors = $$("#join .door");
    doors.forEach((d) => d.classList.remove("is-target", "is-dim"));
    if (!doors.includes(el)) { focusQuiet(makeFocusable(el)); return; }
    el.classList.add("is-open");
    focusQuiet(makeFocusable($("h3", el)));
    walker.choose(el.id === "featured" ? "a" : "b");
    el.classList.add("is-target");
    clearTimeout(doorTimer);
    doorTimer = setTimeout(() => el.classList.remove("is-target"), 1600);
  }
  const pageY = (el) => Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY));
  const doorY = (el) => {
    const top = pageY(el), vh = window.innerHeight;
    if (!el.classList.contains("door")) return Math.max(0, Math.round(top - vh * 0.32));
    const bar = parseFloat(getComputedStyle(root).getPropertyValue("--bar")) || 60;
    const tabs = $("#doorTabs");
    if (tabs && !tabs.hidden && root.classList.contains("tabbed-doors")) return Math.max(0, pageY(tabs) - bar - 4);
    const task = $(".tell", el) || $(".req-form", el), r = task && task.getBoundingClientRect();
    if (!r || !(r.height > 0)) return top;
    const taskTop = r.top + window.scrollY, taskBottom = r.bottom + window.scrollY;
    const y = Math.round(clamp(taskBottom + 20 - vh, top, Math.max(top, taskTop - bar - 16)));
    const label = $(".kicker", el), whole = label ? Math.max(top, pageY(label) - bar - 2) : y;
    return y > whole && taskBottom + 2 - vh <= whole ? whole : y;
  };
  function scrollToY(y, seconds, ease) {
    try { if (state.nav && typeof state.nav.scrollToY === "function") return state.nav.scrollToY(y, seconds, ease); } catch (e) {   }
    window.scrollTo(0, y);
    return null;
  }
  function go(target, { push = false, from = null, focus = true, instant = false, at = 0, down = 0 } = {}) {
    if (!target) return;
    if (film.on) film.stop({ focus: false });
    if (target.type === "index") { index.open(from); return; }
    if (target.type === "door" && target.el) selectDoor(target.el.id);
    if (!motion()) {
      if (push) pushHash(target.hash);
      const el = target.type === "door" ? target.el : document.getElementById((target.hash || "").slice(1)) || (target.focusEl ? target.focusEl.closest("[id]") : null);
      if (el && target.type === "door") window.scrollTo(0, doorY(el));
      else if (el && el.scrollIntoView) el.scrollIntoView();
      else if (target.name === "cover") window.scrollTo(0, 0);
      if (target.type === "door") markDoor(target.el); else if (focus && target.focusEl) focusQuiet(target.focusEl);
      return;
    }
    const names = stopNames(), here = names.indexOf(current());
    if (target.type === "stop") {
      if (Math.abs(names.indexOf(target.name) - here) > 1) snd("hush", 1200);
      let ret = null;
      try { ret = state.nav.goTo(target.name, { instant, from, at, down }); } catch (e) { console.warn("[ui] goTo", e); }
      if (push) pushHash(target.hash);
      if (focus && target.focusEl) focusQuiet(target.focusEl);
      return ret;
    }
    const near = here >= names.indexOf("street") && here >= 0 && !(state.nav.far && state.nav.far(doorY(target.el)));
    if (push) pushHash(target.hash);
    if (near || instant) {
      if (instant) { try { state.nav.goTo("join", { instant: true }); } catch (e) {   } showBar(); }
      showBar(2600);
      scrollToY(doorY(target.el), instant ? 0 : 0.9, "power3.inOut");
      markDoor(target.el);
      return;
    }
    snd("hush", 1200);
    let ret = null;
    try { ret = state.nav.goTo("join", { from }); } catch (e) {   }
    focusQuiet(makeFocusable($("h3", target.el)));
    whenArrived(ret, "join").then(() => { showBar(2200); scrollToY(doorY(target.el), 0.5, "power3.inOut"); markDoor(target.el); });
  }
  const index = (() => {
    let trigger = null, anim = null, origin = null;
    const dlg = () => $("#index");
    const canAnimate = (d) => typeof d.animate === "function" && !reducedMotion();
    const frames = (o) => [{ clipPath: `circle(0px at ${o.x}px ${o.y}px)` }, { clipPath: `circle(${o.r}px at ${o.x}px ${o.y}px)` }];
    const mark = (open) => {
      root.classList.toggle("index-open", open);
      $$("[data-open-index]").forEach((b) => b.setAttribute("aria-expanded", String(open)));
    };
    let warmed = false;
    const warm = () => { if (warmed) return; warmed = true; $$("#index img[loading]").forEach((img) => { img.loading = "eager"; }); };
    function open(from) {
      const d = dlg(); if (!d || d.open) return;
      warm();
      if (film.on) film.stop({ focus: false });
      tag.close({ focus: false });
      trigger = from && from.focus ? from : document.activeElement;
      const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
      const x = r && r.width ? r.left + r.width / 2 : innerWidth / 2, y = r && r.width ? r.top + r.height / 2 : innerHeight / 2;
      origin = { x: Math.round(x), y: Math.round(y), r: Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + 8 };
      d.style.setProperty("--ox", origin.x + "px"); d.style.setProperty("--oy", origin.y + "px");
      try { d.showModal(); } catch (e) { d.setAttribute("open", ""); }
      mark(true);
      if (anim) { try { anim.cancel(); } catch (e) {   } anim = null; }
      if (canAnimate(d)) anim = d.animate(frames(origin), { duration: 650, easing: "cubic-bezier(.2,.7,.1,1)" });
      snd("tick");
    }
    function close({ instant = false, restore = true } = {}) {
      const d = dlg(); if (!d || !d.open) return;
      const finish = () => {
        state.selfFocus = true;
        try { d.close(); } catch (e) { d.removeAttribute("open"); }
        state.selfFocus = false;
        if (anim) { try { anim.cancel(); } catch (e) {   } anim = null; }
        mark(false);
        if (restore && trigger && document.contains(trigger)) focusQuiet(trigger);
        trigger = null;
      };
      if (instant || !origin || !canAnimate(d)) { finish(); return; }
      if (anim) { try { anim.cancel(); } catch (e) {   } }
      anim = d.animate(frames(origin).reverse(), { duration: 380, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
      let done = false; const end = () => { if (!done) { done = true; finish(); } };
      anim.onfinish = end; setTimeout(end, 460);
    }
    part("index", () => {
      const d = dlg(); if (!d) return;
      listen(d, "cancel", (e) => { e.preventDefault(); close(); });
      listen(d, "close", () => mark(false));
      listen(d, "click", (e) => { if (e.target === d || (e.target.closest && e.target.closest(".index-close"))) close(); });
      $$("[data-open-index]").forEach((b) => { listen(b, "pointerenter", warm); listen(b, "focus", warm); listen(b, "touchstart", warm, { passive: true }); });
    });
    return { open, close, get isOpen() { const d = dlg(); return !!(d && d.open); } };
  })();
  const tag = (() => {
    let openPin = null;
    const el = () => $("#tag");
    const pins = () => $$("#room-08 .pin");
    const pinName = (pin, i) => {
      if (pin.dataset.name) return pin.dataset.name;
      const m = manifest && manifest.pins && manifest.pins.palette && manifest.pins.palette[i];
      if (m && m.name) return m.name;
      return (pin.getAttribute("aria-label") || "").replace(/^Open the sample tag:\s*/i, "").replace(/,\s*sample tag$/i, "").trim();
    };
    const pinNote = (pin, i) => pin.dataset.note || FALLBACK.notes[i] || "";
    const hudBehindSheet = (yes) => {
      root.classList.toggle("tag-sheet-open", yes);
      [$("#hud"), $("#lifts")].forEach((x) => { if (x) x.style.visibility = yes ? "hidden" : ""; });
    };
    function place() {
      const t = el(); if (!t || t.hidden || !openPin) return;
      const stageEl = motion() ? $("#building .act-stage") : null;
      const sr = stageEl ? stageEl.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight };
      const box = { left: Math.max(sr.left, 0), top: Math.max(sr.top, 0), right: Math.min(sr.right, innerWidth), bottom: Math.min(sr.bottom, innerHeight) };
      if (!motion()) {
        t.style.cssText = "";
        try { t.scrollIntoView({ block: "nearest" }); } catch (e) {   }
        return;
      }
      t.classList.toggle("is-sheet", isPhone());
      hudBehindSheet(isPhone());
      t.style.cssText = "position:absolute;right:auto;bottom:auto;margin:0;z-index:80;left:0;top:0";
      const op = t.offsetParent || document.body, pr = op.getBoundingClientRect();
      const s = op.offsetWidth ? pr.width / op.offsetWidth || 1 : 1;
      const toLocal = (x, y) => [(x - pr.left) / s - op.clientLeft, (y - pr.top) / s - op.clientTop];
      const p = openPin.getBoundingClientRect();
      if (isPhone()) {
        const w = box.right - box.left - 24;
        t.style.width = w / s + "px";
        const h = t.offsetHeight * s;
        const [lx, ly] = toLocal(box.left + 12, box.bottom - h);
        t.style.left = lx + "px"; t.style.top = ly + "px";
        return;
      }
      const w = t.offsetWidth * s, h = t.offsetHeight * s, gap = 20, rail = box.left + (parseFloat(getComputedStyle(root).getPropertyValue("--rail")) || 0);
      const barH = parseFloat(getComputedStyle(root).getPropertyValue("--bar")) || 0;
      const dotOf = (pin) => ($("i", pin) || pin).getBoundingClientRect();
      const d = dotOf(openPin), others = pins().filter((x) => x !== openPin).map(dotOf);
      const minX = rail + 12, maxX = Math.max(minX, box.right - 12 - w);
      const sides = [d.right + gap, d.left - gap - w].map((x0, k) => {
        const x = clamp(x0, minX, maxX);
        const under = others.filter((o) => o.right > x - 6 && o.left < x + w + 6);
        return { x, k, moved: Math.abs(x - x0) > 1, under };
      }).sort((A, B) => (A.moved - B.moved) || (A.under.length - B.under.length) || (A.k - B.k));
      const side = sides[0];
      let bottom = d.top + d.height / 2 + 10;
      side.under.forEach((o) => { bottom = Math.min(bottom, o.top - 8); });
      const y = clamp(bottom - h, box.top + barH + 6, Math.max(box.top + barH + 6, box.bottom - 12 - h));
      const [lx, ly] = toLocal(side.x, y);
      t.style.left = lx + "px"; t.style.top = ly + "px";
      t.classList.toggle("is-flipped", side.x < d.left);
    }
    function open(pin) {
      const t = el(); if (!t || !pin) return;
      const list = pins(), i = Math.max(0, list.indexOf(pin));
      const name = $(".tag-name", t), note = $(".tag-note", t);
      if (name) { name.textContent = pinName(pin, i); makeFocusable(name); }
      if (note) note.textContent = pinNote(pin, i);
      list.forEach((p) => { p.setAttribute("aria-expanded", String(p === pin)); p.classList.toggle("is-open", p === pin); });
      openPin = pin;
      t.hidden = false;
      t.setAttribute("data-pin", String(i));
      place();
      focusQuiet(name || t);
      snd("tick");
    }
    function close({ focus = true } = {}) {
      const t = el(); if (!t || t.hidden) return;
      const pin = openPin; openPin = null;
      t.hidden = true;
      hudBehindSheet(false);
      t.style.cssText = "";
      t.classList.remove("is-sheet", "is-flipped");
      pins().forEach((p) => { p.setAttribute("aria-expanded", "false"); p.classList.remove("is-open"); });
      if (focus && pin && document.contains(pin)) focusQuiet(pin);
    }
    part("pins", () => {
      const coords = (manifest && manifest.pins && manifest.pins.palette) || [];
      pins().forEach((pin, i) => {
        pin.setAttribute("aria-expanded", "false");
        if (!pin.getAttribute("aria-controls")) pin.setAttribute("aria-controls", "tag");
        const c = coords[i];
        if (c && !pin.style.getPropertyValue("--x")) {
          pin.style.setProperty("--x", c.x * 100 + "%"); pin.style.setProperty("--y", c.y * 100 + "%");
        }
        listen(pin, "click", (e) => { e.preventDefault(); e.stopPropagation(); if (openPin === pin) close(); else open(pin); });
      });
      const t = el(); if (!t) return;
      listen($(".tag-close", t), "click", (e) => { e.preventDefault(); close(); });
      listen(t, "keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } });
      listen(document, "pointerdown", (e) => {
        if (!openPin || !e.target.closest) return;
        if (e.target.closest("#tag") || e.target.closest(".pin")) return;
        const pin = openPin, onControl = !!e.target.closest("a,button,input,select,textarea,summary,[tabindex]");
        close({ focus: false });
        if (onControl) return;
        let timer = 0;
        const back = () => {
          clearTimeout(timer); document.removeEventListener("click", back, true);
          const a = document.activeElement;
          if ((!a || a === document.body || a === root) && document.contains(pin)) focusQuiet(pin);
        };
        document.addEventListener("click", back, true);
        timer = setTimeout(back, 600);
      }, true);
      listen(window, "resize", () => place());
    });
    return { open, close, place, get isOpen() { const t = el(); return !!(t && !t.hidden && openPin); } };
  })();
  const film = (() => {
    const f = { on: false, timer: 0, tween: null, startedSound: false, armed: false };
    const pill = () => $("#filmStop");
    const haltScroll = () => {
      try { if (f.tween && typeof f.tween.kill === "function") f.tween.kill(); } catch (e) {   }
      f.tween = null;
      try { if (state.nav && state.nav.scrollToY) state.nav.scrollToY(window.scrollY, 0, "none"); } catch (e) {   }
    };
    const onInput = (e) => {
      if (!f.on || !f.armed) return;
      if (e.type === "keydown" && (e.repeat || ["Shift", "Control", "Alt", "Meta"].includes(e.key))) return;
      if (e.type === "keydown") { e.preventDefault(); e.stopPropagation(); }
      stop();
    };
    function leg(i) {
      if (!f.on) return;
      let stops = [];
      try { stops = state.nav.stops || []; } catch (e) {   }
      const next = stops[i];
      const streetAt = stops.findIndex((s) => s.name === "street");
      if (!next || (streetAt >= 0 && i > streetAt) || next.name === "join") { finish(); return; }
      const seconds = filmSeconds(next.name) || 3.5;
      try { f.tween = state.nav.scrollToY(next.y, seconds, "none"); } catch (e) { stop(); return; }
      f.timer = setTimeout(() => leg(i + 1), seconds * 1000);
    }
    function finish() {
      f.timer = setTimeout(() => {
        if (!f.on) return;
        end();
        focusQuiet($('#street a[href="#featured"]') || $('.street-cta a') || $('#bar .bar-cta'));
      }, 1800);
    }
    function end() {
      f.on = false; f.armed = false;
      clearTimeout(f.timer);
      const p = pill(); if (p) p.hidden = true;
      root.classList.remove("is-film");
      const play = $("#play"); if (play) play.setAttribute("aria-pressed", "false");
      emit("film", { on: false });
    }
    function play() {
      if (f.on || !motion()) return false;
      index.close({ instant: true, restore: false }); tag.close({ focus: false });
      let stops = [];
      try { stops = state.nav.stops || []; } catch (e) {   }
      if (stops.length < 2) return false;
      f.startedSound = !!sound && !sound.enabled;
      if (f.startedSound) f.startedSound = snd("on", { auto: true }) !== false && !!sound.enabled;
      f.on = true; f.armed = false;
      root.classList.add("is-film");
      emit("film", { on: true });
      let i = stops.findIndex((s) => s.name === current());
      const streetAt = stops.findIndex((s) => s.name === "street");
      if (i < 0 || (streetAt >= 0 && i >= streetAt)) {
        try { state.nav.goTo("cover", { instant: true }); } catch (e) {   }
        state.cur = "cover"; i = 0;
      }
      const p = pill();
      if (p) { p.hidden = false; focusQuiet(p); }
      const playBtn = $("#play"); if (playBtn) playBtn.setAttribute("aria-pressed", "true");
      setTimeout(() => { f.armed = true; }, 250);
      leg(i + 1);
      return true;
    }
    function stop({ focus = true } = {}) {
      if (!f.on) return;
      end();
      haltScroll();
      if (f.startedSound) snd("off");
      f.startedSound = false;
      if (!focus) return;
      try { if (motion() && state.nav && state.nav.goTo) state.nav.goTo(current(), { step: true }); } catch (e) {   }
      focusAtStop(current());
    }
    part("film", () => {
      listen(window, "wheel", onInput, { passive: true });
      listen(window, "touchstart", onInput, { passive: true });
      listen(window, "keydown", onInput, true);
      listen($("#filmStop"), "click", (e) => { e.preventDefault(); stop(); });
      const playBtn = $("#play");
      if (playBtn) {
        if (!state.nav) playBtn.hidden = true;
        listen(playBtn, "click", (e) => { e.preventDefault(); if (f.on) stop(); else play(); });
      }
      const p = pill(); if (p) p.hidden = true;
    });
    return { play, stop, get on() { return f.on; }, get playing() { return f.on; } };
  })();
  part("sound", () => {
    const buttons = $$("#sound, [data-sound]");
    const paint = (isOn) => buttons.forEach((b) => { b.setAttribute("aria-pressed", String(!!isOn)); b.setAttribute("title", isOn ? "Sound is on" : "Sound is off"); const l = $(".snd-state", b); if (l) l.textContent = isOn ? " on" : " off"; });
    paint(sound ? sound.enabled : false);
    if (sound && typeof sound.subscribe === "function") undo.push(sound.subscribe(paint));
    buttons.forEach((b) => listen(b, "click", (e) => {
      e.preventDefault();
      if (!sound) return;
      snd("toggle");
      snd("enter");
      paint(sound.enabled);
    }));
  });
  on("stop", ({ name }) => {
    if (!name) return;
    state.cur = name;
    resetStageScroll();
    setBarAct(name);
    const names = stopNames(), i = names.indexOf(name);
    if (i >= 0 && i < names.indexOf("r01")) setRoom(0);
    else if (/^(poster|street|sample|join)$/.test(name)) setRoom(15, { roof: true });
    else if (/^f[12]$/.test(name) && state.room < +name[1] * 5) setRoom(+name[1] * 5);
    if (name !== "sample" && name !== "join") snd("enter");
    try { sessionStorage.setItem(STORE_STOP, name); } catch (e) {   }
    replaceHashSoon(name);
  });
  on("room", ({ n }) => {
    n = +n; if (!(n >= 1 && n <= 15)) return;
    tag.close({ focus: false });
    setRoom(n);
    const lift = $("#lift"); if (lift) lift.hidden = false;
    snd("enter"); snd("room", n);
    announce(n);
  });
  on("floor", ({ floor }) => {
    if (floor !== 0 && floor !== 1 && floor !== 2) return;
    if (!(state.room >= 1)) return;
    if (state.room < floor * 5 + 1) setRoom(floor * 5 + 1); else if (state.room > floor * 5 + 5) setRoom(floor * 5 + 5);
  });
  on("hand", ({ i }) => { snd("enter"); snd("hand", i); });
  on("relayEnd", () => { snd("enter"); snd("relayEnd"); });
  on("chapter", ({ key }) => { snd("enter"); snd("chapter", key === "enter" ? "enter" : String(key || "").replace(/^f/, "")); });
  on("poster", () => {
    tag.close({ focus: false });
    setRoom(15, { roof: true });
    const lift = $("#lift"); if (lift) lift.hidden = true;
    const link = $("#bar .bar-link"); if (link) link.hidden = false;
    snd("enter"); snd("poster");
  });
  on("street", () => { const lift = $("#lift"); if (lift) lift.hidden = true; snd("enter"); });
  on("leave", () => {
    snd("leave", 0.4);
    tag.close({ focus: false });
    const link = $("#bar .bar-link"); if (link) link.hidden = false;
  });
  listen($("#lift"), "click", (e) => {
    e.preventDefault();
    const ret = go(resolve("#poster"), { push: true, from: e.currentTarget, focus: false });
    whenArrived(ret, "poster", 2500).then(() => { const a = document.activeElement; if (!a || a === document.body || a === e.target || a.id === "lift") focusAtStop("poster"); });
  });
  $$("#relay .ticks button").forEach((b) => listen(b, "click", () => { state.stepping = false; try { state.nav.goTo("hand" + b.dataset.hand); } catch (err) {   } }));
  listen(document, "click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !e.target.closest) return;
    const opener = e.target.closest("[data-open-index]");
    if (opener) { e.preventDefault(); index.open(opener); return; }
    const a = e.target.closest("a[href]");
    if (!a || a.getAttribute("aria-disabled") === "true") return;
    const href = a.getAttribute("href") || "";
    if (href.charAt(0) !== "#") return;
    const room = a.closest("article.room");
    if (room && href === "#featured") join.choose(+room.getAttribute("data-n"));
    if (room && href === "#brands") join.chooseB(+room.getAttribute("data-n"));
    const target = resolve(href);
    if (!target) return;
    if (target.type === "index") { e.preventDefault(); index.open(a); return; }
    if (a.closest("#index")) index.close({ instant: true, restore: false });
    if (a.closest("#tag")) tag.close({ focus: false });
    e.preventDefault();
    state.stepping = false;
    const ret = go(target, { push: true, from: e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : a });
    if (target.name === "poster" && a.closest("#floors")) whenArrived(ret, "poster", 2500).then(() => { const f = document.activeElement; if (!f || f === document.body || f === a) focusAtStop("poster"); });
  });
  let leftBy = null;
  listen(document, "click", (e) => { const a = e.target.closest && e.target.closest("#join a,.foot a"); if (a) leftBy = a; }, true);
  listen(window, "popstate", () => {
    const target = resolve(location.hash) || resolve("#cover");
    if (index.isOpen) index.close({ instant: true, restore: false });
    if (!target || target.type === "index") return;
    const y = under ? under.place() : null;
    if (!motion()) {
      if (target.type === "door") selectDoor(target.el.id);
      if (y !== null) window.scrollTo(0, y); else if (history.scrollRestoration !== "auto") go(target, { focus: false });
      if (target.type === "stop" && target.focusEl) focusQuiet(target.focusEl);
      return;
    }
    if (y !== null) {
      if (target.type === "door") selectDoor(target.el.id);
      const top = $("#join"), ret = go(resolve("#join"), { focus: false, down: y - pageY(top) });
      whenArrived(ret, "join", 2500).then(() => { const r = leftBy && leftBy.getBoundingClientRect(); focusQuiet(r && r.height && r.bottom > 0 && r.top < innerHeight ? leftBy : $("#join-title")); });
      return;
    }
    const place = target.name === "sample" && sample ? sample.place() : null;
    const ret = go(target, { push: false, focus: false, at: place ? place[0] : 0 });
    if (target.type !== "stop") return;
    const a = document.activeElement;
    if (a && a !== document.body && a.closest && a.closest("#bar, #rail")) return;
    if (place) whenArrived(ret, "sample", 2500).then(() => { const l = sample.link(); if (l && current() === "sample") focusQuiet(l); });
    else if (target.focusEl) focusQuiet(target.focusEl);
    else whenArrived(ret, target.name, 2500).then(() => { if (current() === target.name) focusAtStop(target.name); });
  });
  const inActs = () => { const b = $("#building"); return !!b && b.getBoundingClientRect().bottom > innerHeight * 0.5; };
  listen(document, "keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !motion() || film.on) return;
    const t = e.target;
    if (t && t.closest && t.closest("input,textarea,select,button,a,summary,dialog,[contenteditable]")) return;
    if (index.isOpen || !inActs()) return;
    if (e.repeat && performance.now() - state.keyAt < 620 && /^(Arrow(Up|Down)|Page(Up|Down)| |Home|End)$/.test(e.key)) { e.preventDefault(); return; }
    const names = stopNames();
    let to = null;
    const queued = performance.now() - state.keyAt < 950 && state.keyIdx >= 0;
    const base = queued ? state.keyIdx : names.indexOf(current());
    let lo = base, hi = base;
    if (!queued) {
      try {
        const ys = state.nav.stops, y = window.scrollY; let a = -1, z = -1;
        ys.forEach((st) => { const k = names.indexOf(st.name); if (k < 0) return; if (st.y <= y + 12) a = Math.max(a, k); if (st.y >= y - 12 && z < 0) z = k; });
        if (a >= 0) lo = a; if (z >= 0) hi = z;
      } catch (err) {   }
    }
    if (e.key === "ArrowDown" || e.key === "PageDown" || ((e.key === " " || e.code === "Space") && !e.shiftKey)) to = lo + 1;
    else if (e.key === "ArrowUp" || e.key === "PageUp" || ((e.key === " " || e.code === "Space") && e.shiftKey)) to = hi - 1;
    else if (e.key === "Home") to = names.indexOf("cover");
    else if (e.key === "End") to = names.indexOf("join");
    else return;
    const toEnd = e.key === "End";
    if (e.shiftKey && !(e.key === " " || e.code === "Space")) return;
    e.preventDefault();
    if (base < 0 && (e.key !== "Home" && e.key !== "End")) return;
    to = clamp(to, 0, names.length - 1);
    const from = names.indexOf(current());
    state.keyIdx = to; state.keyAt = performance.now(); state.stepping = true;
    if (Math.abs(to - from) > 2) snd("hush", 1200);
    tag.close({ focus: false });
    if (toEnd) {
      const bottom = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (from >= names.indexOf("street") && !(state.nav.far && state.nav.far(bottom()))) { scrollToY(bottom(), 0.8, "power3.inOut"); return; }
      const joinY = (() => { const j = $("#join"); return j ? pageY(j) : 0; })(), t0 = performance.now();
      try { state.nav.goTo("join"); } catch (err) { console.warn("[ui] goTo", err); }
      const wait = () => { if (window.scrollY >= joinY - 4) { window.scrollTo(0, bottom()); return; } if (performance.now() - t0 < 3000) requestAnimationFrame(wait); };
      requestAnimationFrame(wait);
      return;
    }
    try { state.nav.goTo(names[to], { step: e.key !== "Home" && e.key !== "End" }); } catch (err) { console.warn("[ui] goTo", err); }
  });
  listen(document, "keydown", (e) => { if (e.key === "Tab") state.tabAt = performance.now(); }, true);
  ["wheel", "touchstart", "pointerdown"].forEach((type) => listen(window, type, () => { state.stepping = false; state.keyIdx = -1; }, { passive: true }));
  listen(document, "focusin", (e) => {
    if (!motion()) return;
    resetStageScroll(); requestAnimationFrame(resetStageScroll);
    if (state.selfFocus || film.on || !e.target.closest) return;
    const name = stopOf(e.target);
    if (!name || current() === name) return;
    const names = stopNames();
    if (names.indexOf(name) < 0) return;
    if (Math.abs(names.indexOf(name) - names.indexOf(current())) > 1) snd("hush", 1200);
    const byKey = performance.now() - (state.tabAt || -1e9) < 500;
    try { state.nav.goTo(name, byKey ? { instant: true } : { from: e.target }); } catch (err) {   }
  });
  const tabbables = () => $$("a[href],button,input,select,textarea,summary,[tabindex]").filter((el) => {
    if (el.tabIndex < 0 || el.disabled || el.type === "hidden" || el.closest("[hidden],[inert]")) return false;
    const d = el.closest("dialog"); if (d && !d.open) return false;
    if (!el.getClientRects().length) return false;
    return getComputedStyle(el).visibility !== "hidden";
  });
  listen(document, "keydown", (e) => {
    if (e.key !== "Tab" || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !motion() || film.on || index.isOpen) return;
    const a = document.activeElement;
    if (!a || a === document.body || a === root) return;
    const lift = $("#lift"), foot = [lift, ...$$("#floors a")], isLift = (el) => !!el && foot.includes(el);
    const inRoom = /^r\d\d$/.test(current() || "") || !!(a.closest && a.closest("article.room")) || (isLift(a) && current() !== "poster");
    const list = tabbables().filter((el) => !inRoom || !isLift(el));
    const lastOf = (n) => { let k = -1; list.forEach((el, j) => { const r = el.closest("article.room"); if (r && +r.getAttribute("data-n") === n) k = j; }); return k; };
    const set = foot.filter((el) => el && getComputedStyle(el).display !== "none");
    if (set.length && inRoom) [15, 10, 5].forEach((n) => { const k = lastOf(n); if (k >= 0) list.splice(k + 1, 0, ...set); });
    const lifts = list.map((el, j) => (el === set[0] ? j : -1)).filter((j) => j >= 0);
    let i = list.indexOf(a), ni = -1;
    if (inRoom && isLift(a) && lifts.length) {
      const floor = ROOMS[(state.room || 1) - 1] ? ROOMS[(state.room || 1) - 1].floor : 0;
      i = lifts[Math.min(state.liftAt != null ? state.liftAt : floor, lifts.length - 1)] + set.indexOf(a);
    }
    if (i >= 0) ni = i + (e.shiftKey ? -1 : 1);
    else if (e.shiftKey) { list.some((el, j) => { if (a.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING) { ni = j; return false; } return true; }); }
    else ni = list.findIndex((el) => (a.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
    let next = list[ni];
    if (e.shiftKey && a.classList.contains("room-go") && !(next && next.classList.contains("room-go"))) { const back = $$("a[href],button", roomEl(15) || document.createElement("i")).pop(); if (back) next = back; }
    if (!next) return;
    if (!stopOf(next) && !isLift(next) && !isLift(a)) return;
    e.preventDefault();
    if (inRoom && isLift(next)) state.liftAt = Math.max(0, lifts.filter((j) => j <= ni).length - 1);
    if (isLift(next)) { if (next === lift) next.hidden = false; state.selfFocus = true; }
    try { next.focus({ preventScroll: true }); } catch (err) { next.focus(); }
    state.selfFocus = false;
  });
  const walker = (() => {
    const wrap = $("#doors"), w = $("#walker"), door = { a: $("#featured"), b: $("#brands") };
    let lean = null, inside = null, pending = null, held = false, seq = 0, back = 0, last = null, timers = [];
    const shown = (d) => !!d && d.getClientRects().length > 0;
    const calm = () => reducedMotion() || !w || typeof w.animate !== "function";
    const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    function points() {
      if (!wrap || !w) return null;
      const box = wrap.getBoundingClientRect(), out = { pair: false, seam: 0 };
      ["a", "b"].forEach((k) => {
        const d = door[k]; if (!shown(d)) return;
        const top = $(".door-top", d), arch = $(".arch", d), mark = $(".door-n", d); if (!top || !arch) return;
        const t = top.getBoundingClientRect(), a = arch.getBoundingClientRect(), m = mark ? mark.getBoundingClientRect() : t;
        out[k] = { y: t.bottom - 3 - box.top, sill: a.left + a.width / 2 - box.left, rest: m.right - box.left + 22, rise: a.height * 0.46 };
      });
      if (out.a && out.b && door.b.getBoundingClientRect().left > door.a.getBoundingClientRect().left + 40) { out.pair = true; out.seam = door.b.getBoundingClientRect().left - box.left; }
      return out;
    }
    const put = (x, y, instant) => {
      if (instant) w.style.transition = "none";
      w.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      if (instant) { void w.offsetWidth; w.style.transition = ""; }
    };
    function place(instant) {
      const p = points(); if (!p || !(p.a || p.b)) return;
      if (inside && shown(door[inside])) return;
      const k = lean && p[lean] ? lean : null, one = p.a ? "a" : "b";
      if (p.pair) put(k ? p.seam + (p[k].sill - p.seam) * 0.32 : p.seam, p.a.y, instant === true);
      else put(p[one].rest, p[one].y, instant === true);
      w.classList.remove("is-in");
      if (!held) w.classList.add("is-on");
      w.classList.toggle("is-home", p.pair && !k);
    }
    const mark = (k) => ["a", "b"].forEach((j) => {
      const d = door[j]; if (!d) return;
      d.classList.toggle("is-in", j === k); d.classList.toggle("is-shut", !!k && j !== k);
      if (j !== k) d.classList.remove("is-lit", "is-through");
    });
    function choose(k) {
      const d = door[k]; if (!d || !w || !wrap || inside === k) return;
      d.classList.add("is-open");
      if (held) { pending = k; return; }
      void d.offsetWidth;
      mark(k);
      const from = inside, my = ++seq; inside = k; lean = null; pending = null; clear();
      const p = points(), t = p && p[k];
      const lit = () => { if (my !== seq) return; w.classList.remove("is-on", "is-home", "is-walking"); w.classList.add("is-in"); d.classList.add("is-lit"); };
      if (calm() || !t) { lit(); return; }
      if (from && p[from]) put(p[from].sill, p[from].y, true);
      else if (!p.pair && !w.classList.contains("is-on")) put(t.rest, t.y, true);
      w.classList.remove("is-in", "is-home"); w.classList.add("is-on", "is-walking");
      requestAnimationFrame(() => { if (my === seq) put(t.sill, t.y); });
      later(() => {
        if (my !== seq) return;
        w.classList.remove("is-walking");
        let done = false; const fin = () => { if (done) return; done = true; lit(); };
        const at = (dy, sc) => "translate(" + t.sill.toFixed(1) + "px," + (t.y - dy).toFixed(1) + "px) scale(" + sc + ")";
        try {
          const a = w.animate([{ transform: at(0, 1), opacity: 1 }, { transform: at(t.rise * 0.2, 1.12), opacity: 1, offset: 0.3 }, { transform: at(t.rise * 0.72, 0.62), opacity: 1, offset: 0.78 }, { transform: at(t.rise, 0.3), opacity: 0 }], { duration: 620, easing: "cubic-bezier(.4,0,.25,1)" });
          a.onfinish = fin; a.oncancel = fin;
        } catch (e) { fin(); }
        later(fin, 900);
      }, 880);
    }
    function through(k, again) {
      const d = door[k]; if (!d) return;
      if (!again) last = { k, at: Date.now() };
      choose(k);
      d.classList.remove("is-through"); void d.offsetWidth; d.classList.add("is-through");
      clearTimeout(back); back = setTimeout(() => d.classList.remove("is-through"), 9000);
      const more = $("details.next", d); if (more) more.open = true;
    }
    part("walker", () => {
      if (!wrap || !w) return;
      root.classList.add("doors-live");
      const hover = () => { try { return matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (e) { return false; } };
      ["a", "b"].forEach((k) => {
        listen(door[k], "pointerenter", () => { if (!hover() || inside || lean === k) return; lean = k; place(); });
        listen(door[k], "pointerdown", () => choose(k));
        listen(door[k], "focusin", () => choose(k));
      });
      listen(wrap, "pointerleave", () => { if (!hover() || inside || !lean) return; lean = null; place(); });
      listen(window, "resize", () => place(true));
      listen(window, "load", () => place(true));
      if (typeof ResizeObserver === "function") { const ro = new ResizeObserver(() => place(true)); ro.observe(wrap); undo.push(() => ro.disconnect()); }
      listen(document, "visibilitychange", () => { if (!document.hidden && last && Date.now() - last.at < 120000 && shown(door[last.k])) { const k = last.k; last = null; setTimeout(() => through(k, true), 350); } });
      const arrive = () => {
        if (!held) return; held = false;
        place(true);
        if (!calm()) { try { w.animate([{ scale: "0" }, { scale: "1.4", offset: 0.55 }, { scale: "1" }], { duration: 560, easing: "cubic-bezier(.2,.7,.3,1)" }); } catch (e) {   } }
        const p = points(), k = pending || (p && !p.pair ? (p.a ? "a" : "b") : null);
        if (k) later(() => choose(k), calm() ? 0 : 620);
      };
      if (typeof IntersectionObserver === "function") {
        held = true;
        const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting && e.intersectionRatio >= 0.9)) arrive(); }, { rootMargin: "0px 0px -6% 0px", threshold: [0.9, 1] });
        $$(".door-top", wrap).forEach((t) => io.observe(t));
        listen(window, "dot:handoff", (e) => { if (!e.detail || tier !== "motion") return; if (e.detail.phase === "back" && !inside) { held = true; w.classList.remove("is-on"); } });
        undo.push(() => { io.disconnect(); held = false; });
      }
      place(true);
    });
    return { place, through, choose };
  })();
  part("door tabs", () => {
    const bar = $("#doorTabs"), doors = $$("#join .door"), tabs = bar ? $$('[role="tab"]', bar) : [];
    if (!bar || tabs.length !== 2 || doors.length !== 2 || !window.matchMedia) return;
    const mq = matchMedia("(max-width: 899px)");
    let on = false, cur = "featured";
    try { const kept = sessionStorage.getItem("dot:door"); if (kept && document.getElementById(kept)) cur = kept; } catch (e) {   }
    if (/^#(featured|brands)$/.test(location.hash)) cur = location.hash.slice(1);
    function select(id) {
      if (!doors.some((d) => d.id === id)) return;
      cur = id;
      try { sessionStorage.setItem("dot:door", id); } catch (e) {   }
      tabs.forEach((t) => { const sel = t.dataset.door === id; t.setAttribute("aria-selected", String(sel)); t.tabIndex = sel ? 0 : -1; });
      doors.forEach((d) => { d.classList.toggle("is-off", on && d.id !== id); if (on && d.id === id) d.classList.add("is-open"); });
      if (on) walker.choose(id === "featured" ? "a" : "b");
    }
    function mode() {
      on = mq.matches;
      bar.hidden = !on;
      root.classList.toggle("tabbed-doors", on);
      doors.forEach((d) => {
        const panel = d.parentElement;
        if (on) { panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", d.id === "featured" ? "tabFeatured" : "tabBrands"); }
        else { panel.removeAttribute("role"); panel.removeAttribute("aria-labelledby"); d.classList.remove("is-off"); }
      });
      select(cur);
      walker.place(true);
    }
    tabs.forEach((t, i) => {
      listen(t, "click", () => select(t.dataset.door));
      listen(t, "keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
        e.preventDefault();
        const to = tabs[e.key === "Home" ? 0 : e.key === "End" ? 1 : 1 - i];
        select(to.dataset.door); focusQuiet(to);
      });
    });
    if (mq.addEventListener) { mq.addEventListener("change", mode); undo.push(() => mq.removeEventListener("change", mode)); }
    selectDoor = (id) => { if (id === "featured" || id === "brands") select(id); };
    undo.push(() => { selectDoor = () => {}; });
    mode();
  });
  const join = (() => {
    const drafts = (data.CONTACT && data.CONTACT.drafts) || DATA.CONTACT.drafts;
    const wa = (msg) => WA + "?text=" + encodeURIComponent(msg);
    const mailBody = (link, msg) => {
      if (!link) return;
      const href = link.getAttribute("href") || "";
      const [addr, query = ""] = href.replace(/^mailto:/i, "").split("?");
      const subject = /(?:^|&)subject=([^&]*)/i.exec(query);
      link.setAttribute("href", "mailto:" + (addr || (data.CONTACT && data.CONTACT.email) || "") + "?" + (subject ? "subject=" + subject[1] + "&" : "") + "body=" + encodeURIComponent(msg));
    };
    const statusOf = (door) => {
      const el = $('[role="status"]', door); if (!el) return null;
      const line = $(".status-line", el) || el;
      if (!line.dataset.wa) line.dataset.wa = text(line) || FALLBACK.status;
      line.textContent = "";
      el.hidden = true;
      return el;
    };
    const say = (el, how, msg, href) => {
      if (!el) return;
      const line = $(".status-line", el) || el, again = $(".status-again", el), copy = $(".status-copy", el);
      el.hidden = false; line.textContent = "";
      setTimeout(() => { line.textContent = (how === "mail" && line.dataset.mail) || line.dataset.wa || FALLBACK.status; }, 30);
      if (again && href) { again.setAttribute("href", href); if (how === "mail") again.removeAttribute("target"); else again.setAttribute("target", "_blank"); }
      if (copy) copy.dataset.msg = msg || "";
    };
    listen(document, "click", (e) => {
      const b = e.target && e.target.closest ? e.target.closest(".status-copy") : null; if (!b) return;
      const msg = b.dataset.msg || "";
      if (!b.dataset.label) b.dataset.label = text(b);
      const done = () => { b.textContent = b.dataset.done || b.dataset.label; setTimeout(() => { b.textContent = b.dataset.label; }, 2600); };
      const plain = () => {
        const t = document.createElement("textarea"); t.value = msg; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0";
        document.body.appendChild(t); t.select();
        try { if (document.execCommand("copy")) done(); } catch (err) {   }
        t.remove(); focusQuiet(b);
      };
      try { navigator.clipboard.writeText(msg).then(done, plain); } catch (err) { plain(); }
    });
    const val = (input) => (input && input.value ? input.value.replace(/\s+/g, " ").trim() : "");
    const roomLine = (el, chosen, fallback) => (chosen ? "\n" + ((el && el.dataset.room) || fallback).replace("{n}", pad(chosen.n)).replace("{name}", chosen.name) : "");
    const showRoom = (el, chosen) => {
      if (!el || !chosen) return;
      el.textContent = (el.dataset.template || FALLBACK.forRoom).replace("{n}", pad(chosen.n)).replace("{name}", chosen.name);
      el.hidden = false;
    };
    const kept = $$("#join [data-key]");
    const remember = () => {
      const o = {};
      kept.forEach((el) => { o[el.dataset.key] = el.type === "checkbox" ? !!el.checked : el.value; });
      if (state.chosen) o.roomA = state.chosen.n;
      if (state.chosenB) o.roomB = state.chosenB.n;
      try { sessionStorage.setItem(STORE_FORM, JSON.stringify(o)); } catch (e) {   }
    };
    let saved = {};
    try { saved = JSON.parse(sessionStorage.getItem(STORE_FORM) || "{}") || {}; } catch (e) { saved = {}; }
    kept.forEach((el) => {
      const v = saved[el.dataset.key];
      if (el.type === "checkbox") { if (v === true) el.checked = true; }
      else if (typeof v === "string" && v && !el.value) el.value = v;
    });
    const doorA = $("#featured"), btn = $("#submitBtn"), verdict = $("#verdict"), forRoom = $("#forRoom");
    const boxes = doorA ? $$('input[type="checkbox"]', doorA) : [];
    const mailA = doorA ? $("#submitMail", doorA) || $('a[href^="mailto:"]', doorA) : null;
    const statusA = doorA ? statusOf(doorA) : null;
    const who = $("#subName"), city = $("#subCity"), about = $("#subAbout"), whoErr = $("#subNameErr");
    const fields = !!who;
    const pick = (key) => (verdict && verdict.dataset[key]) || VERDICT[key] || "";
    const ticked = () => boxes.filter((b) => b.checked);
    const tickLine = () => {
      const t = ticked().map((b) => b.dataset.short).filter(Boolean);
      return t.length ? "\n" + ((btn && btn.dataset.ticked) || "What I can say now: {list}").replace("{list}", t.join("; ")) : "";
    };
    const draftA = () => {
      const head = (btn && btn.dataset.draft) || drafts.featured.split("\n")[0];
      const body = fields ? "\nName: " + val(who) + (val(city) ? "\nCity: " + val(city) : "") + (val(about) ? "\nAbout the work: " + val(about) : "") : "\nName: \nCity: \nAbout the work: ";
      return head + body + tickLine() + roomLine(btn, state.chosen, "Room: {n} {name}");
    };
    const readyA = () => !fields || !!val(who);
    function updateA() {
      const n = ticked().length, ready = readyA(), all = boxes.length > 0 && n === boxes.length;
      const whole = val(who), first = whole.length <= 24 ? whole : "";
      if (verdict) {
        const t = !ready ? pick("none") : first ? pick(all ? "all" : "open").replace("{name}", first) : pick(all ? "allPlain" : "openPlain");
        if (ready) verdict.classList.remove("is-nudge");
        if (!verdict.classList.contains("is-nudge") && verdict.textContent !== t) verdict.textContent = t;
      }
      [btn, mailA].forEach((b) => { if (b) { b.removeAttribute("aria-disabled"); b.removeAttribute("inert"); } });
      if (btn && btn.tagName === "A") { btn.setAttribute("href", wa(draftA())); btn.setAttribute("target", "_blank"); btn.setAttribute("rel", "noopener"); }
      if (doorA) { doorA.classList.toggle("is-ready", ready); doorA.classList.toggle("is-all", all); doorA.style.setProperty("--ticks", String(n)); }
      if (who && val(who)) { who.removeAttribute("aria-invalid"); if (whoErr) whoErr.hidden = true; }
      mailBody(mailA, draftA());
    }
    function choose(n) {
      if (!(n >= 1 && n <= 15)) return;
      state.chosen = { n, name: roomName(n) };
      showRoom(forRoom, state.chosen);
      updateA(); remember();
    }
    function nudgeA(e) {
      e.preventDefault();
      if (verdict) {
        verdict.textContent = ""; verdict.classList.add("is-nudge");
        setTimeout(() => { verdict.textContent = pick("error"); }, 40);
      }
      if (who) {
        who.setAttribute("aria-invalid", "true"); if (whoErr) whoErr.hidden = false;
        focusQuiet(who);
        try { who.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" }); } catch (err) {   }
      }
    }
    part("door A", () => {
      boxes.forEach((b) => listen(b, "change", () => { updateA(); remember(); }));
      [who, city, about].forEach((input) => listen(input, "input", () => { updateA(); remember(); }));
      listen(btn, "click", (e) => { if (!readyA()) { nudgeA(e); return; } updateA(); say(statusA, "wa", draftA(), btn.getAttribute("href")); walker.through("a"); });
      listen(mailA, "click", (e) => { if (!readyA()) { nudgeA(e); return; } updateA(); say(statusA, "mail", draftA(), mailA.getAttribute("href")); walker.through("a"); });
      listen($("#tellForm"), "submit", (e) => { e.preventDefault(); if (btn) btn.click(); });
      if (saved.roomA) { state.chosen = { n: +saved.roomA, name: roomName(+saved.roomA) }; showRoom(forRoom, state.chosen); }
      if (doorA || btn) updateA();
    });
    const form = $("#reqForm"), doorB = $("#brands") || (form ? form.parentElement : null);
    const brand = form ? $("#reqBrand", form) || $('[name="brand"]', form) : null, product = form ? $("#reqProduct", form) || $('[name="product"]', form) : null;
    let hidden = form ? $('[name="text"]', form) : null;
    const mailB = doorB ? $('a[href^="mailto:"]', doorB) : null;
    const statusB = doorB ? statusOf(doorB) : null;
    const liveTag = $("#liveTag"), liveBrand = liveTag ? $(".tag-brand", liveTag) : null, liveName = liveTag ? $(".tag-name", liveTag) : null;
    const defaults = { brand: text(liveBrand), name: text(liveName) };
    const forRoomB = $("#forRoomB"), brandErr = $("#reqBrandErr"), verdictB = $("#verdictB");
    const draftB = () => ((form && form.dataset.draft) || drafts.join) + (val(brand) ? "\nBrand: " + val(brand) : "") + (val(product) ? "\nProduct: " + val(product) : "") + roomLine(form, state.chosenB, "Seen in: Room {n} {name}");
    function chooseB(n) {
      if (!(n >= 1 && n <= 15)) return;
      state.chosenB = { n, name: roomName(n) };
      showRoom(forRoomB, state.chosenB);
      updateB(); remember();
    }
    const brandOk = (show) => {
      const ok = !!val(brand);
      if (brand && (ok || show)) { if (ok) brand.removeAttribute("aria-invalid"); else brand.setAttribute("aria-invalid", "true"); }
      if (brandErr && (ok || show)) brandErr.hidden = ok;
      return ok;
    };
    function updateB() {
      if (liveBrand) liveBrand.textContent = val(brand) || defaults.brand;
      if (liveName) liveName.textContent = val(product) || defaults.name;
      if (hidden) hidden.value = draftB();
      mailBody(mailB, draftB());
      if (verdictB) {
        if (val(brand)) verdictB.classList.remove("is-nudge");
        const t = val(brand) ? (verdictB.dataset.all || "").replace("{brand}", val(brand)) : verdictB.dataset.none || "";
        if (t && !verdictB.classList.contains("is-nudge") && verdictB.textContent !== t) verdictB.textContent = t;
      }
      if (doorB && doorB.classList) doorB.classList.toggle("is-ready", !!val(brand));
      walker.place();
    }
    function nudgeB() {
      if (verdictB && verdictB.dataset.error) {
        verdictB.textContent = ""; verdictB.classList.add("is-nudge");
        setTimeout(() => { verdictB.textContent = verdictB.dataset.error; }, 40);
      }
      focusQuiet(brand);
      if (brand) try { brand.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" }); } catch (err) {   }
    }
    part("door B", () => {
      if (!form) return;
      if (!hidden) { hidden = document.createElement("input"); hidden.type = "hidden"; hidden.name = "text"; form.appendChild(hidden); }
      if (!form.getAttribute("action")) { form.setAttribute("action", WA); form.setAttribute("method", "get"); form.setAttribute("target", "_blank"); }
      form.noValidate = true;
      if (brand) brand.setAttribute("aria-required", "true");
      const swing = () => { if (!liveTag || reducedMotion()) return; liveTag.classList.remove("is-typed"); void liveTag.offsetWidth; liveTag.classList.add("is-typed"); };
      listen(liveTag, "animationend", (e) => { if (e.animationName === "tag-typed") liveTag.classList.remove("is-typed"); });
      [brand, product].forEach((input) => listen(input, "input", () => { updateB(); remember(); if (input === brand) brandOk(false); swing(); }));
      listen(form, "submit", (e) => {
        e.preventDefault();
        if (!brandOk(true)) { nudgeB(); return; }
        updateB();
        const href = wa(draftB()), a = document.createElement("a");
        a.href = href; a.target = "_blank"; a.rel = "noopener"; a.hidden = true; form.append(a); a.click(); a.remove();
        say(statusB, "wa", draftB(), href); walker.through("b");
      });
      listen(mailB, "click", (e) => { if (!brandOk(true)) { e.preventDefault(); nudgeB(); return; } updateB(); say(statusB, "mail", draftB(), mailB.getAttribute("href")); walker.through("b"); });
      if (saved.roomB) { state.chosenB = { n: +saved.roomB, name: roomName(+saved.roomB) }; showRoom(forRoomB, state.chosenB); }
      updateB();
    });
    return { choose, chooseB, updateA, updateB };
  })();
  part("take menu", () => {
    const pill = $("#barTake"), menu = $("#takeMenu");
    if (!pill || !menu) return;
    pill.setAttribute("aria-haspopup", "true"); pill.setAttribute("aria-controls", "takeMenu"); pill.setAttribute("aria-expanded", "false");
    const isOpen = () => !menu.hidden;
    const close = (focus) => { if (!isOpen()) return; menu.hidden = true; pill.setAttribute("aria-expanded", "false"); if (focus) focusQuiet(pill); };
    const open = () => { menu.hidden = false; pill.setAttribute("aria-expanded", "true"); showBar(60000); focusQuiet($("a", menu)); };
    listen(pill, "click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (isOpen()) close(true); else open();
    });
    listen(menu, "click", (e) => { if (e.target.closest && e.target.closest("a")) { state.barHold = 0; setTimeout(() => close(false), 0); } });
    listen(menu, "keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); state.barHold = 0; close(true); } });
    listen(document, "pointerdown", (e) => { if (isOpen() && e.target.closest && !e.target.closest("#takeMenu, #barTake")) { state.barHold = 0; close(false); } }, true);
    listen(document, "focusin", (e) => { if (isOpen() && e.target.closest && !e.target.closest("#takeMenu, #barTake")) { state.barHold = 0; close(false); } });
    listen(window, "resize", () => { if (isOpen() && !isPhone()) close(false); });
  });
  part("ending", () => {
    const foot = $(".foot"), fly = $("#endDot"), ball = fly ? fly.firstElementChild : null;
    const line = $(".foot-line"), stop = line ? $(".stop", line) : null, mark = $(".foot-mark"), img = mark ? $("img", mark) : null;
    if (tier !== "motion" || reducedMotion() || !foot || !fly || !ball || !stop || !img || typeof fly.animate !== "function" || typeof IntersectionObserver !== "function") return;
    let SLOW = 1; try { SLOW = Math.max(1, +new URLSearchParams(location.search).get("endslow") || 1); } catch (e) { SLOW = 1; }
    const BASE = 240, DOT = { x: 0.5829, y: 0.852, d: 0.0678 };
    let phase = 0, seenMark = false, anims = [], timers = [], due = false;
    const cls = (c) => root.classList.add(c);
    const at = () => {
      const f = foot.getBoundingClientRect(), s = stop.getBoundingClientRect(), m = img.getBoundingClientRect();
      return {
        top: Math.max(0, -f.top),
        a: { x: s.left + s.width / 2 - f.left, y: s.top + s.height / 2 - f.top, k: s.width / BASE },
        b: { x: m.left + m.width * DOT.x - f.left, y: m.top + m.height * DOT.y - f.top, k: (m.width * DOT.d) / BASE },
      };
    };
    const put = (p) => { fly.style.transform = `translate(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px)`; ball.style.transform = `scale(${p.k.toFixed(4)})`; };
    const clear = () => { anims.forEach((a) => { try { a.cancel(); } catch (e) {   } }); anims = []; timers.forEach(clearTimeout); timers = []; due = false; };
    const run = (el, frames, opts) => { const a = el.animate(frames, Object.assign({ fill: "both" }, opts)); anims.push(a); return a; };
    const H = BASE / 2;
    const tf = (dy, kx, ky = kx, foot = 0) => `translateY(${(dy + (foot ? (foot - ky) * H : 0)).toFixed(2)}px) scale(${kx.toFixed(4)},${ky.toFixed(4)})`;
    const way = (g) => {
      const f = foot.getBoundingClientRect(), a = g.a, r = a.k * H, nav = $(".foot-nav", foot), n = nav ? nav.getBoundingClientRect() : null;
      let textR = 0;
      try { const rg = document.createRange(); rg.selectNodeContents(line); Array.from(rg.getClientRects()).forEach((q) => { if (q.bottom - f.top < a.y - r) textR = Math.max(textR, q.right - f.left); }); } catch (e) { textR = f.width; }
      const beside = n && n.left - f.left > a.x && n.top - f.top < a.y + r + 8 && n.bottom - f.top > a.y - r - 8;
      if (!beside) return { mode: "roll", xs: f.width + r + 12 };
      const xs = Math.min(n.left - f.left - 40, a.x + 380), xl = Math.max(a.x + (xs - a.x) * 0.55, textR + 30);
      return xl < xs - 8 ? { mode: "fall", xs, xl } : { mode: "pop" };
    };
    function drop() {
      if (phase) return; phase = 1;
      const g = at(), a = g.a, k = a.k, w = way(g), tr = (x) => ({ transform: `translate(${x.toFixed(2)}px,${a.y.toFixed(2)}px)` });
      let T = 1000 * SLOW, lit = 0.9;
      fly.classList.add("is-on"); put(a);
      if (w.mode === "fall") {
        const F = 0.4; T = 1180 * SLOW;
        run(fly, [Object.assign(tr(w.xs), { easing: "linear" }), Object.assign(tr(w.xl), { offset: F, easing: "cubic-bezier(.3,.6,.4,1)" }), tr(a.x)], { duration: T });
        run(ball, [
          { transform: tf(g.top - 30 - a.y, k), easing: "cubic-bezier(.5,0,.95,.6)" },
          { transform: tf(0, k * 1.2, k * 0.8, k), offset: F, easing: "cubic-bezier(.2,.7,.3,1)" },
          { transform: tf(-k * H * 1.1, k), offset: F + 0.13, easing: "cubic-bezier(.5,0,.85,.6)" },
          { transform: tf(0, k * 1.06, k * 0.94, k), offset: F + 0.26, easing: "ease-out" },
          { transform: tf(0, k), offset: F + 0.34 },
          { transform: tf(0, k) },
        ], { duration: T });
      } else if (w.mode === "roll") {
        T = 1050 * SLOW;
        run(fly, [tr(w.xs), tr(a.x)], { duration: T, easing: "cubic-bezier(.2,.75,.25,1)" });
      } else {
        T = 520 * SLOW; lit = 0.5;
        run(ball, [{ transform: tf(0, 0.0001) }, { transform: tf(0, k * 1.25), offset: 0.6 }, { transform: tf(0, k) }], { duration: T, easing: "cubic-bezier(.2,.7,.3,1)" });
      }
      timers.push(setTimeout(() => { cls("end-line"); snd("tick"); }, T * lit));
      timers.push(setTimeout(() => { if (phase !== 1) return; phase = 2; clear(); put(at().a); if (seenMark) later(cross, 380 * SLOW); }, T + 30));
    }
    function cross() {
      if (phase !== 2) return; phase = 3; clear();
      const g = at(), a = g.a, b = g.b, D = b.y - a.y, far = Math.hypot(b.x - a.x, D);
      const T = Math.round(Math.max(820, Math.min(1250, 620 + far * 0.75))) * SLOW, HIT = 0.76;
      const L = D > 60 ? 26 : 0, v = D > 60 ? -(2 * L + 2 * Math.sqrt(L * L + L * D)) / D : 0;
      const arc = `cubic-bezier(.3333,${(v / 3).toFixed(4)},.6667,${(v / 3 + 1 / 3).toFixed(4)})`;
      cls("end-stop");
      put(b);
      run(fly, [{ transform: `translate(${a.x}px,${b.y}px)` }, { transform: `translate(${b.x}px,${b.y}px)` }], { duration: T * HIT, easing: "linear" });
      run(ball, [
        { transform: tf(a.y - b.y, a.k), easing: arc },
        { transform: tf(0, b.k * 1.09, b.k * 0.87, b.k), offset: HIT, easing: "cubic-bezier(.2,.7,.3,1)" },
        { transform: tf(0, b.k * 0.975, b.k * 1.035, b.k), offset: 0.89, easing: "ease-in-out" },
        { transform: tf(0, b.k) },
      ], { duration: T });
      timers.push(setTimeout(() => { cls("end-mark-lit"); snd("tick"); }, T * HIT));
      timers.push(setTimeout(() => { if (phase !== 3) return; phase = 4; clear(); cls("end-mark-lit"); cls("end-mark"); fly.classList.remove("is-on"); io.disconnect(); }, T + 60));
    }
    function later(fn, ms) { if (due) return; due = true; timers.push(setTimeout(() => { due = false; fn(); }, ms)); }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.target === line && e.isIntersecting && e.intersectionRatio >= 0.6) drop();
        if (e.target === mark && e.isIntersecting && e.intersectionRatio >= 0.7) { seenMark = true; if (phase === 2) later(cross, 200 * SLOW); else if (!phase) drop(); }
      });
    }, { threshold: [0.6, 0.7, 0.9] });
    root.classList.add("end-armed");
    io.observe(line); io.observe(mark);
    listen(window, "resize", () => { if (phase === 2) put(at().a); });
    undo.push(() => { io.disconnect(); clear(); phase = 9; fly.classList.remove("is-on"); root.classList.remove("end-armed", "end-line", "end-stop", "end-mark-lit", "end-mark"); });
  });
  part("opening card", () => {
    const card = $('#dot .card[data-card="enter"]');
    if (!card || $(".card-tower", card)) return;
    const tower = document.createElement("div"); tower.className = "card-tower"; tower.setAttribute("aria-hidden", "true");
    const marks = [];
    [2, 1, 0].forEach((f) => {
      const row = document.createElement("div"); row.className = "card-floor";
      ROOMS.filter((r) => r.floor === f).sort((a, b) => a.col - b.col).forEach((r) => {
        const i = document.createElement("i"), img = $('#index a[data-n="' + r.n + '"] img');
        const mr = manifest && manifest.rooms && manifest.rooms[r.n - 1], sil = mr && mr.sil && mr.sil[160];
        if (sil || img) { i.dataset.src = sil || img.getAttribute("src"); marks.push(i); }
        row.append(i);
      });
      const d = document.createElement("span"); d.textContent = "▽ " + FLOORS[f].datum; row.append(d);
      tower.append(row);
    });
    card.append(tower);
    undo.push(() => tower.remove());
    const ink = () => marks.forEach((i) => { try { i.style.setProperty("--m", `url("${new URL(i.dataset.src, document.baseURI).href}")`); } catch (e) {   } });
    const t = setTimeout(ink, root.classList.contains("is-loading") ? 1600 : 300);
    undo.push(() => clearTimeout(t));
  });
  part("a11y", () => {
    for (let n = 1; n <= 15; n++) roomHead(n);
    $$("#join .door h3").forEach(makeFocusable);
    makeFocusable($("#join-title"));
    [$("#cover"), $("#building-title"), $("#poster .poster-h"), $("#street h2")].forEach(makeFocusable);
    if (root.classList.contains("motion")) {
      $$(".room-fig").forEach((fig) => {
        const img = $("img", fig), alt = img ? img.getAttribute("alt") : "";
        if (alt && !fig.getAttribute("aria-label")) { fig.setAttribute("role", "img"); fig.setAttribute("aria-label", alt); }
      });
    }
  });
  part("boot", () => {
    setFloor(0, true);
    const lift = $("#lift"); if (lift) lift.hidden = true;
    let now = null;
    try { now = state.nav ? state.nav.current() : null; } catch (e) {   }
    if (now) { state.cur = now; setBarAct(now); }
    const m = /^r(\d\d)$/.exec(now || "");
    if (m) { setRoom(+m[1]); setFloor(ROOMS[+m[1] - 1].floor, true); }
    else if (/^(poster|street|sample|join)$/.test(now || "")) setRoom(15, { roof: true });
    else setRoom(0);
    const want = addressAtBoot(data);
    if (stay && motion()) {
      const a = document.activeElement, mid = document.elementFromPoint(window.innerWidth / 2, window.innerHeight * 0.6);
      const door = (a && a.closest && a.closest(".door")) || (mid && mid.closest(".door")), id = door ? door.id : want.door;
      if (id) selectDoor(id);
      showBar(); return;
    }
    if (!want.stop) return;
    if (motion()) {
      const target = resolve(want.door ? "#" + want.door : want.restored ? hashFor(want.stop) || "#cover" : "#" + want.hash);
      if (!target) return;
      const y = under ? under.place() : null;
      if (y !== null) { if (target.type === "door") selectDoor(target.el.id); go(resolve("#join"), { instant: true, focus: false, down: y - pageY($("#join")) }); state.cur = "join"; showBar(); return; }
      if (target.type === "door") { go(target, { instant: true }); return; }
      const place = target.name === "sample" && sample ? sample.place() : null;
      if (target.name !== now || !want.restored || place) { try { state.nav.goTo(target.name, { instant: true, at: place ? place[0] : 0 }); } catch (e) {   } state.cur = target.name; }
      if (target.name === "join") showBar();
      if (want.restored || (place && place[0] > 0.03)) return;
      if (target.focusEl) focusQuiet(target.focusEl);
      else if (target.name !== "cover") setTimeout(() => { const a = document.activeElement; if (!a || a === document.body) focusAtStop(target.name); }, 400);
    } else if (want.door) {
      const el = document.getElementById(want.door); if (el) markDoor(el);
    }
  });
  return {
    film: { play: () => film.play(), stop: () => film.stop(), get playing() { return film.on; } },
    index: { open: (from) => index.open(from), close: (o) => index.close(o) },
    tag: { open: (i) => tag.open($$("#room-08 .pin")[i || 0]), close: () => tag.close() },
    go: (href, opts) => go(resolve(href), opts),
    get quiet() { return state.selfFocus; },
    resolve,
    setTone,
    setNav(next) { if (!next && film.on) film.stop({ focus: false }); state.nav = next || null; state.cur = null; const p = $("#play"); if (p) p.hidden = !state.nav; },
    destroy() { if (film.on) film.stop({ focus: false }); undo.splice(0).forEach((fn) => { try { fn(); } catch (e) {   } }); },
  };
}
