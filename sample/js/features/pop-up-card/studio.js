
import { SHAPES, PAPERS, LOOKS, compose, renderFlat, pieceOf } from "./compose.js";
import { ALWAYS, know, letters, loadArt, picture, withPhoto, withLines, ownPicture } from "./pictures.js";
import { Stage, WRITE, rhythm } from "./stage.js";
import { FlatStage } from "./flat-stage.js";
import { filmType, makeFilm } from "./film.js";
import { markup, tile, TABS, LIMIT } from "./markup.js";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const copy = (o) => JSON.parse(JSON.stringify(o));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const FRAME = () => ({ cut: { x: 0, y: 0, z: 1 }, win: { x: 0, y: 0, z: 1 } });
const FIRST = { shape: "story", look: "pop", paper: "cobalt", pic: "tower", words: { title: "Your project", studio: "Your studio", line: "" }, frame: FRAME() };
const EXAMPLES = new Set([FIRST.words.title, FIRST.words.studio, "Your brand"]);
const ORDER = ["shape", "look", "pic", "paper", "words", "frame"];
export function init(ctx) {
  const page = ctx.pageEl("09"), host = page?.querySelector('[data-ui="share-studio"]');
  if (!host) return;
  know(ctx.issue.pictures);
  const labelOf = (id) => ctx.picture(id).label;
  const app = document.createElement("div"); app.className = "popup"; app.innerHTML = markup(labelOf, ctx.canHover(), ctx.href("link", "featured")); host.append(app);
  const $ = (q) => app.querySelector(q), list = (key) => $(`[data-list="${key}"]`), word = (key) => $(`[data-word="${key}"]`);
  const card = $(".popup__card"), table = $(".popup__table"), hint = $(".popup__hint"), status = $(".popup__status"), zoom = $("#card-zoom"), chooser = $("input[type=file]");
  const root = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 559px), (max-width: 699px) and (min-height: 501px)"), beside = matchMedia("(min-width: 1100px)");
  const reduced = () => still.matches;
  const here = () => ctx.turn?.current.pages.includes("09");
  const active = () => here() && ctx.router.current?.kind === "page" && !ctx.guide?.isOpen && !document.querySelector("dialog[open]");
  let state = copy(FIRST), history = [], shown = null, gliding = null, own = null, pic = null, scene = null, art = null, turn = 0;
  let stage = null, deep = null;
  const flat = new FlatStage($(".popup__flat"), { reduced });
  let folded = !reduced() && "WebGL2RenderingContext" in window;
  const lay = () => folded ? flat.fold(scene) : flat.paint(scene);
  $("[data-film]").hidden = !filmType() || !("WebGL2RenderingContext" in window);
  const kind = (s = state, p = pic) => p?.cut && (s.look === "pop" || s.look === "drawing") ? "cut" : "win";
  const calm = (text = "") => text.replace(/^Loop: (.)/, (all, c) => c.toUpperCase());
  const wordsOf = (id) => { const p = ctx.picture(id), made = p.product && ctx.product(p.product); return { title: made?.name || calm(p.label), studio: made?.brand || FIRST.words.studio, line: "" }; };
  let typedHere = false;
  const came = () => typedHere ? "" : ctx.studio;
  let typedBrand = "";
  const signed = (s) => !!came() && !sold(s.pic) && s.words.studio === came();
  const isIssue = (s) => s.pic !== "own" && same(signed(s) ? { ...s.words, studio: FIRST.words.studio } : s.words, wordsOf(s.pic));
  function wordsWith(id, named) {
    const lent = lend(state.pic, state.words), was = lent && lent !== typedBrand && state.words.studio === lent ? { ...state, words: { ...state.words, studio: state.pic === "own" ? FIRST.words.studio : wordsOf(state.pic).studio } } : state;
    return withName(id, wordsFrom(was, id, named));
  }
  const withName = (id, w) => { const name = lend(id, w); return name && EXAMPLES.has(w.studio) ? { ...w, studio: name } : w; };
  const sold = (id) => id !== "own" && (/^(ad-|facade$)/.test(id) || !!ctx.picture(id).product);
  const brandOf = (id) => sold(id) ? whole("studio", ctx.brand) : "";
  const lend = (id, words) => sold(id) ? brandOf(id) : came() || (words.title === FIRST.words.title ? whole("studio", ctx.brand) : "");
  let borrowed = "";
  function borrow() {
    const name = lend(state.pic, state.words), now = state.words.studio;
    if (name && now !== name && (EXAMPLES.has(now) || now === borrowed)) change({ words: { ...state.words, studio: name } }, { keep: false, still: true, link: true });
    borrowed = name;
  }
  function wordsFrom(state, id, named) {
    if (same(state.words, FIRST.words) || isIssue(state)) return id === "own" ? FIRST.words : named || isIssue(state) ? wordsOf(id) : state.words;
    const w = { ...state.words }, old = state.pic === "own" || state.pic === id ? {} : wordsOf(state.pic);
    if (w.title === old.title) w.title = FIRST.words.title; if (w.line === old.line) w.line = "";
    return w;
  }
  const address = (s) => ctx.publicURL(ctx.markup.path.pic(s.pic));
  const small = (s) => isIssue(s) ? [`${ctx.picture(s.pic).credit || ctx.issue.credit} · ${ctx.issue.edition}`, address(s).replace(/^https?:\/\//, "")] : null;
  const composed = (s, p) => compose({ ...s, frame: s.frame[kind(s, p)], mark: small(s) }, p);
  async function load(id, look) {
    const p = id === "own" ? own : await picture(id);
    if (look === "drawing") await withLines(p).catch(() => {});
    if (look === "full" || look === "print" || (look === "drawing" && !p.lines && !p.cut)) await withPhoto(p);
    return p;
  }
  function remember(s, photo = own) { history.push({ ...copy(s), photo }); if (history.length > 60 || new Set(history.map((h) => h.photo)).size > 4) history.shift(); }
  async function change(part, { keep = true, from = 1, quiet = false, still = false, photo = own, link = false } = {}) {
    if (gliding) { state.frame = copy(gliding); gliding = null; }
    const old = state, next = { ...copy(state), ...copy(part) };
    if (ORDER.every((k) => same(old[k], next[k])) && !part.fresh) return;
    delete next.fresh;
    if (keep) remember(old, photo);
    state = next; mark(); hint.classList.remove("is-on"); pen?.cancel();
    if (!quiet) say("");
    const my = ++turn; let p;
    if (!shown) return;
    const slow = shown.pic !== state.pic || shown.look !== state.look ? setTimeout(() => { if (my === turn) stage.clear(); }, 70) : 0;
    try { [p] = await Promise.all([load(state.pic, state.look), letters(state.words)]); clearTimeout(slow); }
    catch { clearTimeout(slow); if (my === turn) { state = old; if (keep) history.pop(); mark(); stage.show(scene, "still"); say("That picture did not load. Try another one."); } return; }
    if (my !== turn) return;
    const was = shown; pic = p; shown = copy(state); mark(); if (!link) name();
    const how = still ? (folded ? "fold" : "still") : folded ? "first" : was.shape !== state.shape ? "shape" : was.look !== state.look ? "look" : was.pic !== state.pic || part.fresh ? "picture"
      : was.paper !== state.paper ? "paper" : !same(was.words, state.words) ? "words" : "frame";
    scene = composed(state, pic); room(); refit(); const write = how === "first" && !greeted && stage === deep && inSight(); if (how === "first") folded = false;
    stage.show(scene, how, { from, write }); if (write) sign(); if (how === "frame") stage.settleFrame();
    thumbs();
  }
  function mark() {
    for (const [key, v] of [["look", state.look], ["paper", state.paper], ["shape", state.shape], ["pic", state.pic]]) for (const b of list(key).children) b.setAttribute("aria-pressed", String(b.dataset.v === v));
    ctx.bus.emit("card", { pic: state.pic });
    card.dataset.shape = state.shape; list("look").dataset.shape = state.shape;
    for (const k of Object.keys(LIMIT)) {
      const i = word(k); if (whole(k, i.value) !== state.words[k]) i.value = state.words[k];
      i.setAttribute("value", i.value);
      const end = $(`[data-end="${k}"]`), text = i.value.length > LIMIT[k] && i.value !== state.words[k] ? `${LIMIT[k]} letters at most` : ""; if (end.textContent !== text) end.textContent = text;
    }
    const f = state.frame[kind()]; zoom.min = kind() === "cut" ? 60 : 100; zoom.value = Math.round(f.z * 100); zoom.setAttribute("value", zoom.value); zoom.setAttribute("aria-valuetext", zoom.value + " per cent");
    $('[data-do="centre"]').disabled = f.x === 0 && f.y === 0 && f.z === 1;
    $('[data-do="undo"]').disabled = !history.length; $('[data-do="again"]').disabled = same(state, FIRST);
    $("[data-copy]").hidden = state.pic === "own"; $("[data-featured]").hidden = state.pic !== "own";
    const w = [state.words.title, state.words.studio].filter(Boolean).join(", ");
    card.setAttribute("aria-label", `Your card: ${w || "no words"}. ${LOOKS[state.look]}, ${PAPERS[state.paper].name}, ${SHAPES[state.shape].name}. Arrow keys move the picture, plus and minus change its size.`);
  }
  let sayTimer;
  function say(text, action, late = 0) {
    status.style.animationDelay = late + "ms";
    clearTimeout(sayTimer); status.textContent = ""; status.classList.toggle("is-long", text.length > 70); app.classList.toggle("is-saying", !!text); if (text) { const t = document.createElement("span"); t.textContent = text; status.append(t); }
    if (action) { const b = document.createElement("button"); b.type = "button"; b.textContent = action[0]; b.onclick = action[1]; status.append(" ", b); }
    if (!text) return; sayTimer = setTimeout(() => say(""), action ? 9000 : (narrow.matches ? 2200 : 3600) + text.length * 45);
  }
  const touched = () => { hint.classList.remove("is-on"); pen?.cancel(); if (folded && scene) unfold(); };
  const pick = (key, fn) => list(key).addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) fn(b.dataset.v); });
  pick("look", (look) => change({ look }));
  pick("shape", (shape) => change({ shape }));
  pick("paper", (paper) => { const all = Object.keys(PAPERS); change({ paper }, { from: all.indexOf(paper) >= all.indexOf(state.paper) ? 1 : -1 }); });
  pick("pic", (id) => {
    if (id === "own" && (!own || state.pic === "own")) { chooser.click(); return; }
    if (id !== state.pic) take(id);
  });
  const take = (id, more, how) => change({ pic: id, frame: FRAME(), words: wordsWith(id), ...more }, how);
  let thumbJob = 0, thumbFor = "";
  function thumbs(now = false) {
    clearTimeout(thumbJob);
    if (open !== "look" && open !== "picture") return;
    thumbJob = setTimeout(async () => {
      const s = copy(state), my = turn, p = pic; if (!p) return;
      const key = JSON.stringify([s.shape, s.paper, s.pic, s.words, s.frame, s.pic === "own" ? own?.stamp : 0]); if (key === thumbFor) return;
      const r = SHAPES[s.shape], first = list("look").firstElementChild, css = (n) => parseFloat(getComputedStyle(first).getPropertyValue(n)) || 0, room = css("--mini") || 120, wide = first.clientWidth - css("--beside");
      if (wide <= 0) return;
      const k = Math.min((wide - 2) / r.w, (room - 4) / r.h), d = Math.min(devicePixelRatio || 1, 2.5);
      for (const look of Object.keys(LOOKS)) {
        try { await load(s.pic, look); } catch { continue; }
        if (my !== turn) return;
        const c = list("look").querySelector(`[data-v=${look}] canvas`);
        renderFlat(c, composed({ ...s, look }, p), art, k * d); c.style.width = r.w * k + "px"; c.style.height = r.h * k + "px";
        await new Promise((ok) => setTimeout(ok));
      }
      thumbFor = key;
    }, now ? 0 : 420);
  }
  let open = "words";
  function tab(name, { focus = false } = {}) {
    const side = Math.sign(TABS.indexOf(name) - TABS.indexOf(open)) || 1, was = open; open = name;
    for (const t of TABS) {
      const b = $(`[data-tab=${t}]`), p = $(`[data-panel=${t}]`), on = t === name;
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
      p.style.setProperty("--side", on ? side : t === was ? -side : side); if (on) void p.offsetWidth;
      p.classList.toggle("is-on", on); p.inert = !on;
    }
    dot(); if (focus) $(`[data-tab=${name}]`).focus();
    if (name === "look") thumbs(true);
    if (name === "picture") thumbs();
    if (name === "picture") (window.requestIdleCallback || setTimeout)(async () => { for (const id of ALWAYS) await picture(id).catch(() => {}); });
  }
  function dot() { const b = $(`[data-tab=${open}]`); if (b.offsetWidth) b.parentElement.style.setProperty("--x", b.offsetLeft + b.offsetWidth / 2 + "px"); }
  $(".popup__tabs").addEventListener("click", (e) => { const b = e.target.closest("[role=tab]"); if (b) { tab(b.dataset.tab); work(); } });
  $(".popup__tabs").addEventListener("keydown", (e) => {
    const i = TABS.indexOf(open), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); tab(TABS[(to + TABS.length) % TABS.length], { focus: true }); }
  });
  function whole(key, text) {
    if (text.length <= LIMIT[key]) return text;
    const cut = text.slice(0, LIMIT[key] + 1), i = cut.lastIndexOf(" "); return i > 0 ? cut.slice(0, i) : text.trim().split(/\s/)[0];
  }
  let typing = null, typed = 0;
  const given = (k, v) => !!v && (EXAMPLES.has(v) || state.pic !== "own" && v === wordsOf(state.pic)[k] || k === "studio" && v !== typedBrand && v === lend(state.pic, state.words));
  for (const k of Object.keys(LIMIT)) {
    const i = word(k); let came = false;
    i.addEventListener("focus", () => { typing = k; if (given(k, i.value)) i.select(); work(); startWriting(); });
    i.addEventListener("pointerdown", () => { came = document.activeElement !== i; });
    i.addEventListener("click", () => { if (came && i.selectionStart === i.selectionEnd && given(k, i.value)) i.select(); came = false; });
    i.addEventListener("input", () => {
      const now = performance.now(), keep = now - typed > 1200; typed = now; touched();
      if (k === "studio") {
        const typed = whole(k, i.value).trim(), name = EXAMPLES.has(typed) ? "" : typed;
        if (sold(state.pic)) { ctx.sell(name); typedBrand = borrowed = name; } else { typedHere = true; ctx.sign(name); }
      }
      change({ words: { ...state.words, [k]: whole(k, i.value) } }, { keep }); mark();
    });
    i.addEventListener("blur", () => {
      typing = null; typed = 0; if (i.value.length > LIMIT[k]) { i.value = state.words[k]; mark(); }
      setTimeout(() => { if (!typing) stopWriting(); }, 60);
    });
    i.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return; e.preventDefault();
      const n = { title: "studio", studio: "line" }[k]; if (n) word(n).focus(); else i.blur();
    });
  }
  $("[data-panel=words]").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement?.blur(); });
  const featured = new URL(ctx.href("link", "featured"), document.baseURI).href;
  addEventListener("click", (e) => {
    if (e.target.closest?.("a[href]")?.href !== featured) return;
    const [project, studio] = ["title", "studio"].map((k) => { const v = state.words[k].trim(); return k === "studio" && signed(state) ? v : given(k, v) || v === borrowed ? "" : v; });
    if (!project && !studio) return;
    try { sessionStorage.setItem("dot-card-words", JSON.stringify({ project, studio })); } catch {   }
  }, true);
  $('[data-do="done"]').addEventListener("pointerdown", (e) => e.preventDefault());
  $('[data-do="done"]').addEventListener("click", () => document.activeElement?.blur());
  const view = window.visualViewport, touch = () => navigator.maxTouchPoints > 0 && matchMedia("(pointer: coarse)").matches;
  let writing = false, before = 0, held = 0;
  const topOf = (el) => { let y = 0; for (; el && el !== page; el = el.offsetParent) y += el.offsetTop; return y; };
  function bringUp() {
    if (beside.matches) { page.scrollTop = 0; return; }
    const el = narrow.matches ? app : host; page.scrollTop = topOf(el) - parseFloat(getComputedStyle(page).scrollPaddingTop) - parseFloat(getComputedStyle(el).scrollMarginTop);
  }
  function measure() { if (writing) { host.style.setProperty("--vv-h", (view ? view.height : innerHeight) + "px"); host.style.setProperty("--vv-top", (view ? view.offsetTop : 0) + "px"); } }
  function startWriting() {
    if (!writing && narrow.matches && touch()) { writing = true; before = topOf(app) - page.scrollTop; host.parentElement.style.minHeight = host.parentElement.offsetHeight + "px"; measure(); root.classList.add("is-writing"); }
    refit();
  }
  function putBack() {
    page.scrollTop = topOf(app) - before; making();
    const bar = parseFloat(getComputedStyle(root).getPropertyValue("--bar")) || 0, foot = document.getElementById("reach").getBoundingClientRect().top;
    if ($(".popup__acts").getBoundingClientRect().bottom > foot || table.getBoundingClientRect().top < bar - 1) bringUp();
  }
  function stopWriting() {
    if (writing) { writing = false; root.classList.remove("is-writing"); host.parentElement.style.minHeight = ""; putBack(); held = performance.now() + 1500; }
    refit();
  }
  addEventListener("resize", () => { if (!writing && performance.now() < held) putBack(); });
  for (const t of ["pointerdown", "wheel"]) page.addEventListener(t, () => { held = 0; }, { passive: true });
  view?.addEventListener("resize", measure); view?.addEventListener("scroll", measure);
  const spread = host.parentElement, back = $(".popup__all");
  let tools = false, left = 0;
  const PART = "#feature-15", named9 = () => { const r = ctx.router.current; return r?.kind === "page" && r.page === "09" ? r.hash || "plain" : ""; };
  function show(yes) {
    if (yes === tools) return; tools = yes; quietUntil = performance.now() + 700;
    if (yes && here() && !ctx.guide?.isOpen && named9() && named9() !== PART) ctx.router.openPart(PART);
    if (yes) left = page.scrollTop;
    spread.classList.toggle("is-tools", yes); card.toggleAttribute("data-no-turn", yes); card.toggleAttribute("data-swipe", !yes);
    if (!yes) { document.activeElement?.closest?.(".popup__desk")?.querySelector(":focus")?.blur(); making(false); page.scrollTop = left; }
    hint.classList.remove("is-on"); dot(); thumbFor = ""; thumbs(); room(); refit(!beside.matches); if (here()) ctx.chrome?.ground();
  }
  let wide = false, sliding = null;
  const reach = () => { const P = getComputedStyle(spread), gap = parseFloat(P.columnGap) || 0, half = (spread.clientWidth - gap) / 2; return Math.max(0, Math.round(half + gap - Math.min(half, $(".popup__desk").offsetWidth || half) - gap * 0.75)); };
  function room() {
    if (ctx.turn?.busy) return;
    const want = tools && here() && beside.matches && !root.classList.contains("large") && (shown || state).shape !== "story";
    if (want === wide) return;
    const out = want ? reach() : parseFloat(host.style.getPropertyValue("--out")) || 0, from = sliding && getComputedStyle(table).clipPath;
    wide = want; quietUntil = performance.now() + 700; sliding?.cancel();
    host.style.setProperty("--out", out + "px"); host.classList.add("is-wide"); host.classList.toggle("is-going", !wide);
    const cut = (x) => `inset(0 0 0 ${x}px)`, done = () => { sliding = null; host.classList.toggle("is-wide", wide); host.classList.remove("is-going"); refit(); };
    if (reduced() || !greeted || !table.offsetWidth) return done();
    sliding = table.animate([{ clipPath: from || cut(wide ? out : 0) }, { clipPath: cut(wide ? 0 : out) }], wide ? { duration: 560, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" } : { duration: 460, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" });
    const mine = sliding; mine.onfinish = () => { if (sliding === mine) { done(); mine.cancel(); } };
  }
  const work = () => { if (tools) { room(); refit(); return; } show(true); making(); if (!beside.matches) bringUp(); refit(!beside.matches); ctx.feature?.("15"); };
  function calmly() { show(false); ctx.feature?.("14"); page.querySelector(".pictures__jump").focus({ preventScroll: true }); }
  function putAway() { calmly(); if (named9() === PART) ctx.router.closePart(); }
  back.addEventListener("click", putAway);
  let place = null, seenSize = "", quietUntil = 0;
  function refit(jump = false) {
    if (!deep || stage !== deep || !scene || !card.clientWidth) return;
    const r = card.getBoundingClientRect(), css = getComputedStyle(card), v = (n) => parseFloat(css.getPropertyValue(n)) || 0, w = card.clientWidth, h = card.clientHeight, L = v("--left");
    if (place && !jump) { deep.view.cx += place.left - r.left; deep.view.cy += place.top - r.top; }
    place = { left: r.left, top: r.top };
    const z = scene.zone, near = scene.look === "drawing" && scene.shape !== "landscape" ? { x: 90 * scene.unit, w: scene.W - 180 * scene.unit, y: z.y, h: scene.H - z.y - 40 * scene.unit } : z;
    const cut = deep.size(w, h, { x: L + v("--px"), y: v("--py") + v("--top"), w: w - L - 2 * v("--px"), h: h - 2 * v("--py") - v("--top") - v("--foot") }, writing ? near : null);
    deep.reframe(jump); if (cut) deep.draw();
  }
  new ResizeObserver(() => {
    const k = card.clientWidth + "x" + card.clientHeight; if (k === seenSize || !card.clientWidth) return; const first = !seenSize; seenSize = k;
    if (wide && !sliding) { host.style.setProperty("--out", reach() + "px"); room(); }
    refit(first || (!writing && performance.now() > quietUntil)); if (stage === flat && flat.scene) flat.reframe(); dot(); thumbFor = ""; thumbs();
  }).observe(card);
  new MutationObserver(() => { quietUntil = performance.now() + 700; }).observe(root, { attributes: true, attributeFilter: ["class"] });
  still.addEventListener("change", () => { folded = false; if (scene) stage.show(scene, "still"); });
  let loading = null, near = false, greeted = false, flatOnly = false, asked = 0;
  const ready = () => loading ||= (async () => {
    const [a, p] = await Promise.all([loadArt(), load(state.pic, state.look), letters(state.words)]);
    art = flat.art = a; pic = p;
    while (pic.id !== state.pic) pic = await load(state.pic, state.look);
    stage = flat; scene = composed(state, pic); shown = copy(state); mark();
  })().catch((e) => { loading = null; throw e; });
  function rise(first) {
    if (deep || flatOnly) return;
    const c = document.createElement("canvas"); c.className = "popup__paper"; c.setAttribute("aria-hidden", "true");
    try { deep = new Stage(c, { reduced, art, onlost: () => { folded = false; lie(); }, onback: () => { if (stage === flat) stand("still"); } }); }
    catch { flatOnly = true; folded = false; deep = null; $("[data-film]").hidden = true; flat.show(scene, "first"); return; }
    card.append(c);
    if (first && !reduced()) { const write = inSight(); folded = false; stand("first", { write }); deep.pose.yaw = -0.34; deep.pose.pitch = 0.2; if (write) sign(); } else stand(folded ? "fold" : "still");
  }
  function stand(how, o) { stage = deep; place = null; refit(true); deep.show(scene, how, o); deep.draw(); card.classList.add("is-deep"); }
  function lie() { lay(); stage = flat; card.classList.remove("is-deep"); }
  function rest() { if (!deep) return; if (stage === deep) deep.settleFrame(); lie(); deep.release(); deep = null; }
  async function wake() {
    const my = ++asked, prepared = !!flat.scene;
    if (!near || !here() || deep) return;
    try { await ready(); } catch { say("The studio did not open. Reload the page."); return; }
    if (my !== asked || !near || !here() || ctx.turn.busy) return;
    if (!prepared && !inSight()) lay();
    rise(!flat.scene); greet();
  }
  const inSight = () => { const r = table.getBoundingClientRect(), a = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); return r.height > 0 && a > r.height * 0.5; };
  let swayed = true, bringing = false;
  function unfold(write = false) { folded = false; greeted = swayed = true; if (stage !== deep) return flat.paint(scene); deep.show(scene, "first", { write }); deep.nudge(-1.5, 0.9); if (write) sign(); }
  let pen = null;
  function sign() {
    const i = word("title"), css = getComputedStyle(i), n = i.value.length, room = i.clientWidth - 4; if (!n || !i.offsetWidth) return;
    const g = document.createElement("canvas").getContext("2d"); g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const x = Math.min(room, g.measureText(i.value).width + n * (parseFloat(css.letterSpacing) || 0) + 2), T = rhythm(n).time, all = T + 4400, at = (t) => Math.min(1, t / all);
    const frames = [{ offset: 0, opacity: 1, transform: "none", easing: `steps(${n})` }, { offset: at(T), opacity: 1, transform: `translateX(${x}px)`, easing: "steps(1)" }];
    for (let k = 1; k < 9; k++) frames.push({ offset: at(T + k * 540), opacity: k % 2 ? 0 : 1, transform: `translateX(${x}px)`, easing: "steps(1)" });
    frames.push({ offset: 1, opacity: 0, transform: `translateX(${x}px)` });
    pen = $(".popup__pen").animate(frames, { delay: WRITE, duration: all }); pen.finished.catch(() => {}).finally(() => { pen = null; });
  }
  function greet() {
    if (!stage || stage !== deep && !flatOnly || bringing || !inSight()) return;
    if (!greeted) { greeted = swayed = true; if (folded) unfold(true); setTimeout(() => { if (!history.length && !typing) hint.classList.add("is-on"); }, reduced() ? 0 : WRITE + 900); }
    else if (!swayed) { swayed = true; stage.nudge(-0.8, 0.4); }
  }
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) wake(); }, { root: page, rootMargin: "400px 0px" }).observe(table);
  const making = (yes) => {
    const was = root.classList.contains("is-making"), now = yes ?? (tools && narrow.matches && here() && table.getBoundingClientRect().top < innerHeight * 0.55);
    if (now !== was) { root.classList.toggle("is-making", now); ctx.chrome?.fitRails(); }
  };
  page.addEventListener("scroll", () => { making(); greet(); }, { passive: true });
  const steps = () => Math.abs(ctx.turn.views().findIndex((v) => v.includes("09")) - ctx.turn.current.index);
  ctx.bus.on("turned", () => {
    if (here()) { swayed = false; borrow(); room(); refit(true); if (deep) greet(); else setTimeout(wake, 40); return; }
    show(false);
    if (steps() > 1) rest(); else early();
  });
  ctx.bus.on("view", () => { if (!here()) making(false); filming?.abort(); if (writing) document.activeElement?.blur(); deep?.level(); });
  ctx.bus.on("copy", ({ el }) => { if (el !== page || !scene) return; if (stage === deep && deep) { refit(true); deep.draw(); } else if (flat.scene !== scene) lay(); });
  function early() {
    setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (!here() && !deep && !flat.scene) ready().then(() => { if (!here() && !deep) lay(); }).catch(() => {}); }), 700);
  }
  const on = (p) => {
    if (!scene || p.x < 0 || p.y < 0 || p.x > scene.W || p.y > scene.H) return null;
    const z = scene.zone, q = 24 * scene.unit; if (p.x > z.x - q && p.x < z.x + z.w + q && p.y > z.y - q && p.y < z.y + z.h + q) return "words";
    if (scene.look === "drawing" && p.y > z.y) return "words";
    const s = scene.sheet.rect; if (scene.look === "full" && p.x > s.x && p.x < s.x + s.w && p.y > s.y && p.y < s.y + s.h) return "words";
    return "picture";
  };
  const fingers = new Map(); let grip = null, tapped = null, wait = 0;
  const at = (e) => { const r = card.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const under = (e) => { const p = at(e); return stage.point(p.x, p.y); };
  function lean(e, k = 1) { const p = at(e), V = stage.view; stage.tilt((p.x - V.cx) / (scene.W * V.s / 2 + 60), (p.y - V.cy) / (scene.H * V.s / 2 + 60), k); }
  function reframe(f, keep) {
    if (folded) unfold();
    const k = kind(), c = k === "cut", v = { x: f.x, y: f.y, z: clamp(f.z, c ? 0.6 : 1, 2.2) }; gliding = null;
    if (c) { v.x = clamp(v.x, -0.42, 0.42); v.y = clamp(v.y, -0.42, 0.3); }
    else {
      const { clip, img, sky } = compose({ ...state, frame: { x: 0, y: 0, z: v.z } }, pic).sub;
      v.x = clamp(v.x, (clip.x + clip.w - img.w - img.x) / clip.w, (clip.x - img.x) / clip.w);
      v.y = sky ? clamp(v.y, -0.35, 0.35) : clamp(v.y, (clip.y + clip.h - img.h - img.y) / clip.h, (clip.y - img.y) / clip.h);
    }
    const next = { ...state.frame, [k]: v }, S = composed({ ...state, frame: next }, pic);
    if (c) next[k] = { x: S.frame.x, y: S.frame.y, z: v.z };
    if (same(next, state.frame)) return;
    if (keep) remember(state);
    state.frame = next; shown = copy(state); scene = S; turn++; stage.scene = S; stage.framed(S); stage.wake(); mark();
  }
  const settle = () => { stage.settleFrame(); thumbs(); };
  const later = () => { typed = performance.now(); clearTimeout(wait); wait = setTimeout(settle, 180); };
  const fresh = () => performance.now() - typed > 900;
  function grab() { card.classList.add("is-held"); touched(); if (open !== "picture" && !typing) tab("picture"); }
  card.addEventListener("pointerdown", (e) => {
    if (!stage?.scene || e.button) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); card.setPointerCapture(e.pointerId);
    const what = on(under(e)), f = state.frame[kind()];
    if (fingers.size === 1) {
      const g = grip = { what, x: e.clientX, y: e.clientY, f: { ...f }, moved: false, kept: false, t: performance.now() };
      if (tools && e.pointerType !== "mouse" && what === "picture") g.hold = setTimeout(() => { if (grip === g && !g.moved) { g.held = g.moved = true; grab(); stage.nudge(0.4, 0.4); } }, 350);
    } else if (fingers.size === 2 && grip) { clearTimeout(grip.hold); const [a, b] = [...fingers.values()]; grip = { ...grip, what: "picture", pinch: Math.hypot(a.x - b.x, a.y - b.y), f: { ...f }, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, moved: true, held: true }; }
    if (e.pointerType !== "mouse") lean(e, 0.8);
  });
  card.addEventListener("touchmove", (e) => { if (grip?.held && e.cancelable) e.preventDefault(); }, { passive: false });
  card.addEventListener("contextmenu", (e) => { if (grip?.held) e.preventDefault(); });
  card.addEventListener("pointermove", (e) => {
    if (!stage?.scene) return;
    if (!fingers.has(e.pointerId)) {
      if (e.pointerType === "mouse") { lean(e); const w = on(under(e)); card.classList.toggle("on-words", w === "words"); card.classList.toggle("on-picture", w === "picture"); }
      return;
    }
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!grip) return;
    const s = stage.view.s, box = kind() === "cut" ? { w: scene.W, h: scene.H } : scene.sub.clip;
    if (grip.pinch && fingers.size === 2) {
      const [a, b] = [...fingers.values()], z = grip.f.z * Math.hypot(a.x - b.x, a.y - b.y) / grip.pinch;
      reframe({ x: grip.f.x + ((a.x + b.x) / 2 - grip.mx) / s / box.w, y: grip.f.y + ((a.y + b.y) / 2 - grip.my) / s / box.h, z }, !grip.kept); grip.kept = true; return;
    }
    const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
    if (!grip.moved && Math.hypot(dx, dy) < 6) return;
    if (!grip.moved) {
      grip.moved = true; clearTimeout(grip.hold);
      if (!tools && e.pointerType !== "mouse") grip.what = null;
      if (e.pointerType !== "mouse" && Math.abs(dy) >= Math.abs(dx)) grip.what = null;
      if (grip.what === "picture") grab();
    }
    if (e.pointerType !== "mouse" || grip.what) lean(e, 0.6);
    if (grip.what !== "picture" || fingers.size > 1) return;
    reframe({ ...grip.f, x: grip.f.x + dx / s / box.w, y: grip.f.y + dy / s / box.h }, !grip.kept); grip.kept = true;
  });
  const release = (e) => {
    if (!fingers.delete(e.pointerId)) return; clearTimeout(grip?.hold);
    if (fingers.size) { const f = [...fingers.values()][0]; grip = { what: "picture", x: f.x, y: f.y, f: { ...state.frame[kind()] }, moved: true, held: true, kept: grip?.kept }; return; }
    card.classList.remove("is-held");
    if (e.pointerType !== "mouse") stage.level();
    if (grip && !grip.moved && e.type === "pointerup" && performance.now() - grip.t < 600) tapped = { what: grip.what, y: under(e).y };
    if (grip?.moved) settle(); grip = null;
  };
  card.addEventListener("pointerup", release); card.addEventListener("pointercancel", release);
  card.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !fingers.size) stage?.level(); });
  card.addEventListener("click", () => {
    work(); const t = tapped; tapped = null; if (!t) return; touched();
    if (t.what === "picture") { tab("picture"); stage.nudge(0.5, 0.5); }
    if (t.what !== "words") return;
    tab("words"); const u = [...scene.words.units].sort((a, b) => Math.abs(t.y - a.y - a.h / 2) - Math.abs(t.y - b.y - b.h / 2))[0];
    word(u && u.role !== "stop" ? u.role : "title").focus({ preventScroll: true });
  });
  card.addEventListener("wheel", (e) => {
    if (!e.ctrlKey || !stage?.scene) return; e.preventDefault();
    const f = state.frame[kind()]; reframe({ ...f, z: f.z * Math.exp(-e.deltaY * 0.01) }, fresh()); later();
  }, { passive: false });
  card.addEventListener("keydown", (e) => {
    const f = state.frame[kind()], n = e.shiftKey ? 0.05 : 0.015, k = { ArrowLeft: [-n, 0, 0], ArrowRight: [n, 0, 0], ArrowUp: [0, -n, 0], ArrowDown: [0, n, 0], "+": [0, 0, 0.06], "=": [0, 0, 0.06], "-": [0, 0, -0.06] }[e.key];
    if (!k || !scene || e.metaKey || e.ctrlKey) return; e.preventDefault(); touched();
    reframe({ x: f.x + k[0], y: f.y + k[1], z: f.z + k[2] }, fresh()); later();
  });
  let zoomed = null; zoom.addEventListener("pointerdown", () => { zoomed = [{ ...state.frame[kind()] }, history.length]; });
  zoom.addEventListener("pointercancel", () => { if (!scene || !zoomed) return; reframe(zoomed[0]); history.length = Math.min(history.length, zoomed[1]); mark(); settle(); });
  zoom.addEventListener("input", () => { if (!scene) return; reframe({ ...state.frame[kind()], z: zoom.value / 100 }, fresh()); later(); });
  $('[data-do="centre"]').addEventListener("click", () => { remember(state); glide(FRAME()); });
  function glide(to) {
    if (folded) unfold();
    const k = kind(), a = state.frame[k], b = to[k], my = ++turn, t0 = performance.now(), D = reduced() ? 0 : 300; gliding = copy(to);
    const put = (f) => { state.frame = { ...to, [k]: f }; shown = copy(state); scene = composed(state, pic); stage.scene = scene; stage.framed(scene); stage.wake(); };
    const go = () => {
      if (my !== turn) return; if (grip) { gliding = null; return; } const t = D ? Math.min(1, (performance.now() - t0) / D) : 1, e = 1 - Math.pow(1 - t, 3), m = (n) => a[n] + (b[n] - a[n]) * e;
      put({ x: m("x"), y: m("y"), z: m("z") }); if (t < 1) requestAnimationFrame(go); else { gliding = null; state.frame = copy(to); shown = copy(state); settle(); mark(); }
    };
    go(); state.frame = D ? state.frame : copy(to); mark();
  }
  function ownTile() {
    const b = list("pic").firstElementChild, i = new Image(); b.classList.add("has"); b.querySelector("img")?.remove(); i.alt = ""; i.src = own.thumb; b.prepend(i);
    b.setAttribute("aria-label", "Your picture. Press again to choose another one.");
  }
  async function bring(file) {
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) return say("That is not a picture. Try a JPG or a PNG.");
    const b = list("pic").firstElementChild; b.classList.add("is-busy"); touched();
    try {
      const [p] = await Promise.all([ownPicture(file), ready()]), last = own; p.stamp = Date.now(); own = p; ownTile();
      await take("own", { fresh: true }, { photo: last }); if (open !== "picture") tab("picture");
      if (p.small) say("This picture is small. A larger one will be sharper.");
      setTimeout(() => withLines(p).catch(() => {}), 700);
    } catch (e) { say(e.message === "cut off" ? "This picture is not complete. Try another copy." : "It did not open. Try a JPG or a PNG."); }
    finally { b.classList.remove("is-busy"); chooser.value = ""; }
  }
  chooser.addEventListener("change", () => bring(chooser.files[0]));
  for (const t of ["dragenter", "dragover"]) card.addEventListener(t, (e) => { e.preventDefault(); card.classList.add("is-over"); });
  for (const t of ["dragleave", "drop"]) card.addEventListener(t, (e) => { e.preventDefault(); card.classList.remove("is-over"); if (t === "drop") bring(e.dataTransfer.files[0]); });
  for (const t of ["dragover", "drop"]) addEventListener(t, (e) => { if (active()) e.preventDefault(); });
  addEventListener("paste", (e) => { if (!active()) return; const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith("image/")); if (f) { e.preventDefault(); bring(f); } });
  const onlyFrame = (other) => ORDER.every((k) => k === "frame" || same(other[k], state[k]));
  function undo() {
    if (!history.length) return; const { photo, ...last } = history.pop(), other = last.pic === "own" && photo !== own;
    if (onlyFrame(last) && !other) { glide(last.frame); return; }
    if (other) { own = photo; ownTile(); }
    if (document.activeElement?.matches?.("[data-word]")) document.activeElement.blur();
    change({ ...last, fresh: other || !same(last.frame, state.frame) && last.pic === state.pic }, { keep: false, from: -1 }).then(mark); mark();
  }
  $('[data-do="undo"]').addEventListener("click", (e) => { undo(); if (!e.detail && e.currentTarget.disabled) (open === "words" ? word("title") : $(`[data-tab=${open}]`)).focus({ preventScroll: true }); });
  $('[data-do="again"]').addEventListener("click", (e) => {
    if (onlyFrame(FIRST)) { remember(state); glide(FRAME()); } else change(copy(FIRST));
    tab("words"); if (!e.detail || !touch()) word("title").focus({ preventScroll: true });
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && filming) { e.stopPropagation(); filming.abort(); }
    else if (e.key === "Escape" && tools && active() && !e.isComposing && !ctx.fullscreen?.active) { e.preventDefault(); putAway(); }
    if (active() && (e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !e.target.matches?.("input[type=text]")) { e.preventDefault(); undo(); }
  }, true);
  const SIZE = { story: "story", square: "square", portrait: "4x5", landscape: "landscape" };
  const plain = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").replace(/^(.{1,48})(-.*)?$/, (all, start) => start).slice(0, 48);
  const named = (ext) => (isIssue(state) ? "dot-issue-01-" + state.pic : plain(state.words.title) || "card") + "-" + (ext === "png" ? SIZE[state.shape] : "film") + "." + ext;
  const brief = (name) => name.length > 30 ? `${name.slice(0, 15)}…${name.slice(-14)}` : name;
  const chosen = () => gliding ? { ...state, frame: copy(gliding) } : state;
  async function png() {
    await ready(); const s = chosen(), p = await load(s.pic, s.look);
    const c = renderFlat(document.createElement("canvas"), composed(s, p), art, 1), blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
    if (!blob) throw new Error("canvas"); return new File([blob], named("png"), { type: "image/png" });
  }
  function give(file) { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
  const canShare = (type, name) => { try { return !!navigator.canShare?.({ files: [new File(["x"], name, { type })] }); } catch { return false; } };
  async function share(file) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== "AbortError") say("Sharing did not open. Save the card instead."); } }
  let filming = null;
  const done = new Map();
  function tick(b, text) {
    const t = b.querySelector("span"), was = done.get(b)?.was ?? t.textContent; clearTimeout(done.get(b)?.timer); t.textContent = text;
    if (!reduced()) t.animate([{ transform: "translateY(10px)", opacity: 0.3 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "cubic-bezier(.16,1,.3,1)" });
    done.set(b, { was, timer: setTimeout(() => { t.textContent = was; done.delete(b); }, 1800) });
  }
  $("[data-save]").addEventListener("click", async () => {
    touched(); stage?.lift();
    try { const f = await png(); give(f); say(`Saved: ${brief(f.name)}`, null, 760); tick($("[data-save]"), "Saved"); }
    catch { say("The card could not be made. Try again."); }
  });
  $("[data-share]").hidden = !canShare("image/png", "card.png");
  $("[data-share]").addEventListener("click", async () => { touched(); try { const f = await png(); stage?.lift(); await share(f); } catch { say("The card could not be made. Try again."); } });
  $("[data-film]").addEventListener("click", async () => {
    if (filming) { filming.abort(); return; }
    const b = $("[data-film]"), run = b.querySelector(".popup__run"), text = $("[data-film-text]"); touched(); say(""); filming = new AbortController(); b.setAttribute("aria-label", "Stop the film");
    app.classList.add("is-filming"); text.textContent = "Filming";
    try {
      const s = chosen(), f = await makeFilm({ state: { ...s, frame: s.frame[kind()], mark: small(s) }, pic, art, host: card, signal: filming.signal, onframe: (p) => { run.style.transform = `scaleX(${p})`; } });
      const file = new File([f.blob], named(f.ext), { type: f.blob.type }); give(file);
      say("Story film saved.", canShare(file.type, file.name) ? ["Share it", () => share(file)] : null);
    } catch (e) { say(e.name === "AbortError" ? "Film stopped." : "The film did not work. Save the card instead."); }
    filming = null; app.classList.remove("is-filming"); run.style.transform = ""; text.textContent = "Save film"; b.removeAttribute("aria-label");
  });
  $("[data-copy]").addEventListener("click", async () => { const url = new URL(address(state), ctx.base).href; if (await ctx.share.copy(url)) { say("Link copied."); tick($("[data-copy]"), "Link copied"); } else say("Copy this link: " + url); });
  function focus() {
    show(true); room(); making(narrow.matches); bringUp();
    refit(!beside.matches);
    if (!ctx.guide?.isOpen) { host.querySelector("h2").focus({ preventScroll: true }); ctx.feature?.("15"); }
    if (coming && stage && !folded) fly(coming); coming = null;
    greet();
  }
  function shelve(id) {
    if (list("pic").querySelector(`[data-v="${id}"]`)) return;
    list("pic").querySelector("[data-brought]")?.remove(); const own = list("pic").firstElementChild; own.insertAdjacentHTML("afterend", tile(id, labelOf(id))); own.nextElementSibling.dataset.brought = ""; list("pic").scrollLeft = 0;
  }
  let asking = "", coming = null;
  const asks = (id, shape) => id + " " + shape;
  function name() {
    const link = ctx.router.current?.card; if (!link || state.pic === "own") return;
    ctx.router.nameCard(state.pic); asking = asks(state.pic, link.shape);
  }
  async function bringLink({ pic: id, shape }, cause) {
    if (!here()) show(true);
    const ask = asks(id, shape), seen = here(); if (cause === "pop" && ask === asking) return; asking = ask;
    if (id) shelve(id);
    const set = change({ ...(id && { pic: id, words: wordsWith(id, true), frame: FRAME() }), ...(shape && { shape }) }, { keep: greeted, still: !seen, link: true });
    if (seen) { bringing = true; set.finally(() => { bringing = false; greet(); }); }
    if (cause === "start" || seen) return;
    await Promise.race([set.then(ready).then(() => { if (stage === flat && flat.scene !== scene) lay(); }).catch(() => {}), new Promise((ok) => setTimeout(ok, 700))]);
  }
  async function bringIssue(id, img) {
    const from = img?.naturalWidth && { src: img.currentSrc, rect: img.getBoundingClientRect() };
    if (!beside.matches) { coming = from; if (ctx.router.go(`${ctx.markup.path.page("09")}?card=${id}#feature-15`, { via: "tap" })) return; coming = null; }
    shelve(id); bringing = true; focus(); if (stage && from && !folded) fly(from);
    try { await change({ pic: id, words: wordsWith(id, true), frame: FRAME() }); } finally { bringing = false; }
    greet();
  }
  async function placeOne(id, img) {
    const from = id && img?.naturalWidth && { src: img.currentSrc, rect: img.getBoundingClientRect(), whole: img.naturalWidth / img.naturalHeight };
    if (page.scrollTop > 40) page.scrollTo({ top: 0, behavior: reduced() ? "instant" : "smooth" });
    if (id) shelve(id);
    if (stage && from && !folded) fly(from);
    await change(id ? { pic: id, words: wordsWith(id, true), frame: FRAME() } : { pic: FIRST.pic, words: isIssue(state) ? withName(FIRST.pic, FIRST.words) : wordsWith(FIRST.pic), frame: FRAME() });
  }
  function fly({ src, rect: a, whole }) {
    if (reduced() || !stage?.scene) return;
    const V = stage.view, r = card.getBoundingClientRect(), o = stage === deep ? { x: r.left + V.cx - scene.W * V.s / 2, y: r.top + V.cy - scene.H * V.s / 2 } : flat.el.getBoundingClientRect(), p = pieceOf(scene);
    const wide = whole ? p.w * V.s * 1.12 : Math.min(p.w, p.h) * V.s, high = whole ? wide / whole : wide, from = whole ? Math.min(a.width, a.height * whole) : a.width;
    const x = o.x + (p.x + p.w / 2) * V.s - wide / 2, y = o.y + (p.y + p.h) * V.s - high, i = new Image();
    i.src = src; i.alt = ""; i.className = "popup__fly"; Object.assign(i.style, { left: x + "px", top: y + "px", width: wide + "px", height: high + "px" }); document.body.append(i);
    i.animate([{ transform: `translate(${a.left + (a.width - from) / 2 - x}px,${(whole ? a.bottom - from / whole : a.top) - y}px) scale(${from / wide})`, opacity: 1, easing: "cubic-bezier(.65,0,.35,1)" }, { offset: 0.72, transform: "none", opacity: 1 }, whole ? { transform: `translateY(${high * 0.94}px) scaleY(.06)`, opacity: 0.6 } : { transform: "none", opacity: 0 }], { duration: 380 }).finished.catch(() => {}).finally(() => i.remove());
  }
  const announce = () => { if (active() && tools) ctx.feature?.("15"); };
  app.addEventListener("focusin", announce); app.addEventListener("pointerdown", announce);
  tab("words"); mark(); if (here()) borrow(); document.fonts.ready.then(dot);
  early();
  ctx.bus.on("route", () => { if (tools && here() && named9() && named9() !== PART) calmly(); });
  ctx.cardStudio = { open: bringLink, focus, picture: bringIssue, place: placeOne, bring, change, png, get tools() { return tools; }, putAway, get state() { return state; }, get scene() { return scene; }, get stage() { return stage; } };
}
