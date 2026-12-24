const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 12h12M12 6v12"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v6h14v-6"/></svg>',
};
const MAX = 5;
let current = { open() {}, close() {} };
export function open(route) { current.open(route); }
export function close() { current.close(); }
export function pictureHTML(markup, issue, id) {
  const p = issue.pictures[id]; if (!p) throw new Error(`unknown picture ${id}`);
  const page = issue.pages.find((x) => x.id === p.home);
  const esc = markup.esc;
  return `<article class="loupe loupe--static" aria-labelledby="pic-title">` +
    `<p><a class="loupe__back" href="${markup.href("page", page.id)}">Back to page ${page.id}: ${esc(page.title)}</a></p>` +
    `<h1 class="loupe__title" id="pic-title">${esc(p.label)}</h1>` +
    markup.pic(id, { nolink: true, sizes: "(min-width: 1100px) 1100px, 100vw" }) +
    `</article>`;
}
export function init(ctx) {
  const { issue, markup } = ctx;
  const esc = markup.esc;
  const host = document.getElementById("overlays") || document.body;
  let parent = null, returnTo = null, study = false;
  let el = null, refs = null, route = null, opener = null, isOpen = false;
  let s = 1, tx = 0, ty = 0, box = { x: 0, y: 0, w: 0, h: 0 }, stage = { w: 0, h: 0 }, ar = 1;
  const picsOf = (pageId) => Object.keys(issue.pictures).filter((k) => issue.pictures[k].home === pageId && !issue.pictures[k].product);
  function build() {
    el = document.createElement("div");
    el.className = "loupe";
    el.hidden = true;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-labelledby", "loupe-title");
    el.innerHTML = `
      <div class="loupe__top">
        <button class="loupe__back" type="button">${ICON.back}<span></span></button>
        <p class="loupe__count label"></p>
        <a class="loupe__cover" href="${ctx.href('page','01')}" aria-label="DOT. Sample · Cover, start the issue"><img alt="DOT." width="56" height="14" src="${ctx.url('assets/logo/dot-logo.svg')}"> <span>Sample · Cover</span></a>
      </div>
      <div class="loupe__stage" data-keys>
        <div class="loupe__box"></div>
        <p class="loupe__hint" aria-hidden="true"></p>
      </div>
      <div class="loupe__foot">
        <div class="loupe__text">
          <h2 class="loupe__title" id="loupe-title"></h2>
          <p class="loupe__cap"></p>
          <p class="loupe__credit"><span></span>${markup.card("cover")}</p>
        </div>
        <div class="loupe__tools">
          <button type="button" data-z="-1" aria-label="Zoom out">${ICON.minus}</button>
          <span class="loupe__zoom" aria-live="polite">100%</span>
          <button type="button" data-z="1" aria-label="Zoom in">${ICON.plus}</button>
          <button type="button" data-fit>Fit</button><button type="button" data-locate hidden>Show in whole</button>
          <span class="loupe__sep" aria-hidden="true"></span>
          <button type="button" data-go="-1" aria-label="Previous picture">${ICON.prev}</button>
          <button type="button" data-go="1" aria-label="Next picture">${ICON.next}</button>
          <button type="button" class="loupe__share">${ICON.share}<span>Share</span></button>
        </div>
      </div>`;
    host.append(el);
    refs = {
      back: el.querySelector(".loupe__back"), backText: el.querySelector(".loupe__back span"), count: el.querySelector(".loupe__count"),
      stage: el.querySelector(".loupe__stage"), box: el.querySelector(".loupe__box"), hint: el.querySelector(".loupe__hint"),
      title: el.querySelector(".loupe__title"), cap: el.querySelector(".loupe__cap"), credit: el.querySelector(".loupe__credit span"), card: el.querySelector(".make-card"),
      zoom: el.querySelector(".loupe__zoom"), zin: el.querySelector('[data-z="1"]'), zout: el.querySelector('[data-z="-1"]'),
      prev: el.querySelector('[data-go="-1"]'), next: el.querySelector('[data-go="1"]'), share: el.querySelector(".loupe__share"),
    };
    refs.back.addEventListener("click", leave);
    refs.share.addEventListener("click", share);
    el.querySelector(".loupe__tools").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-fit")) { layout(true); return; }
      if (b.dataset.z) zoomBy(b.dataset.z > 0 ? 1.6 : 1 / 1.6, stage.w / 2, stage.h / 2, true);
      if (b.dataset.go) step(Number(b.dataset.go));
    });
    wireGestures();
    el.addEventListener("keydown", onKey);
    new ResizeObserver(() => { if (isOpen && (Math.abs(stage.w - refs.stage.clientWidth) >= 1 || Math.abs(stage.h - refs.stage.clientHeight) >= 1)) layout(true); }).observe(refs.stage);
  }
  function layout(reset) {
    const r = refs.stage.getBoundingClientRect();
    stage = { w: r.width, h: r.height };
    const pad = ctx.isPhone() ? 0 : 24;
    const w = Math.max(1,Math.min(stage.w - pad * 2, (stage.h - pad * 2) * ar));
    const h = w / ar;
    box = { x: (stage.w - w) / 2, y: (stage.h - h) / 2, w, h };
    Object.assign(refs.box.style, { width: `${w}px`, height: `${h}px`, left: `${box.x}px`, top: `${box.y}px` });
    if (reset) { s = 1; tx = 0; ty = 0; }
    apply(false);
  }
  function clamp() {
    const cw = box.w * s, ch = box.h * s;
    tx = cw <= stage.w ? (stage.w - cw) / 2 - box.x : Math.min(-box.x, Math.max(stage.w - cw - box.x, tx));
    ty = ch <= stage.h ? (stage.h - ch) / 2 - box.y : Math.min(-box.y, Math.max(stage.h - ch - box.y, ty));
  }
  function apply(ease) {
    clamp();
    refs.box.classList.toggle("is-easing", !!ease && !ctx.reducedMotion());
    refs.box.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    refs.box.style.setProperty("--zoom", s);
    refs.stage.classList.toggle("is-zoomed", s > 1.01);
    refs.zoom.textContent = `${Math.round(s * 100)}%`;
    refs.zout.disabled = s <= 1.001; refs.zin.disabled = s >= MAX - 0.001;
    if (s > 1.05) { refs.hint.classList.add("is-gone"); upgrade(); }
  }
  function zoomBy(f, cx, cy, ease) {
    const s2 = Math.max(1, Math.min(MAX, s * f));
    const ux = (cx - box.x - tx) / s, uy = (cy - box.y - ty) / s;
    tx = cx - box.x - ux * s2; ty = cy - box.y - uy * s2; s = s2;
    apply(ease);
  }
  let sized = 0;
  function upgrade() {
    const want = Math.round(box.w * s);
    if (want <= sized * 1.15) return;
    sized = want;
    refs.box.querySelectorAll("img").forEach((img) => img.setAttribute("sizes", `${want}px`));
    refs.box.querySelectorAll("source").forEach((src) => src.setAttribute("sizes", `${want}px`));
  }
  let moved = false;
  function wireGestures() {
    const st = refs.stage, pts = new Map();
    let start = null, lastTap = { t: 0, x: 0, y: 0 };
    const local = (e) => { const r = st.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    st.addEventListener("pointerdown", (e) => {
      if (e.target.closest("a.tag,button")) { moved = false; return; }
      if (s > 1 || e.pointerType === "mouse") st.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, local(e));
      moved = false;
      start = snapshot();
      if (s > 1) st.classList.add("is-panning");
    });
    st.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, local(e));
      const now = snapshot();
      if (!start || now.n !== start.n) { start = now; return; }
      if (now.n === 1) {
        const dx = now.x - start.x, dy = now.y - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
        if (s > 1) { tx = start.tx + dx; ty = start.ty + dy; apply(false); }
      } else if (now.n >= 2 && start.d > 0) {
        moved = true;
        s = start.s; tx = start.tx + (now.x - start.x); ty = start.ty + (now.y - start.y);
        zoomBy(now.d / start.d, now.x, now.y, false);
      }
    });
    const up = (e) => {
      if (!pts.has(e.pointerId)) return;
      const p = pts.get(e.pointerId);
      pts.delete(e.pointerId);
      start = pts.size ? snapshot() : null;
      st.classList.remove("is-panning");
      if (!moved && !pts.size && e.type === "pointerup") {
        const t = performance.now();
        if (t - lastTap.t < 320 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 40) {
          if (s > 1.05) { s = 1; apply(true); } else zoomBy(2.5, p.x, p.y, true);
          lastTap = { t: 0, x: 0, y: 0 };
        } else lastTap = { t, x: p.x, y: p.y };
      }
    };
    st.addEventListener("pointerup", up);
    st.addEventListener("pointercancel", up);
    function snapshot() {
      const a = [...pts.values()], n = a.length;
      const x = a.reduce((m, p) => m + p.x, 0) / (n || 1), y = a.reduce((m, p) => m + p.y, 0) / (n || 1);
      const d = n >= 2 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0;
      return { n, x, y, d, s, tx, ty };
    }
    st.addEventListener("wheel", (e) => {
      e.preventDefault();
      const p = local(e);
      if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022)), p.x, p.y, false);
      else if (s > 1) { tx -= e.deltaX; apply(false); }
    }, { passive: false });
    let gs = 1;
    st.addEventListener("gesturestart", (e) => { e.preventDefault(); gs = s; });
    st.addEventListener("gesturechange", (e) => { e.preventDefault(); zoomBy((gs * e.scale) / s, stage.w / 2, stage.h / 2, false); });
  }
  function onKey(e) {
    if (e.defaultPrevented || document.querySelector("dialog[open]")) return;
    if (e.key === "Escape") { e.preventDefault(); leave(); return; }
    if (e.key === "Tab") { trap(e); return; }
    if (e.target.closest("button") && (e.key === "Enter" || e.key === " ")) return;
    const k = e.key;
    if (k === "+" || k === "=") { e.preventDefault(); zoomBy(1.4, stage.w / 2, stage.h / 2, true); }
    else if (k === "-" || k === "_") { e.preventDefault(); zoomBy(1 / 1.4, stage.w / 2, stage.h / 2, true); }
    else if (k === "0") { e.preventDefault(); s = 1; apply(true); }
    else if (k.startsWith("Arrow")) {
      e.preventDefault();
      if (s > 1.01) {
        const d = 60;
        if (k === "ArrowLeft") tx += d; if (k === "ArrowRight") tx -= d; if (k === "ArrowUp") ty += d; if (k === "ArrowDown") ty -= d;
        apply(true);
      } else if (k === "ArrowLeft") step(-1); else if (k === "ArrowRight") step(1);
    }
  }
  function trap(e) {
    const f = [...el.querySelectorAll("button:not(:disabled), a[href], [tabindex]:not([tabindex='-1'])")].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function fill(id) {
    const p = issue.pictures[id], m = ctx.manifest[id];
    const page = ctx.page(p.home);
    const format = ctx.isPhone() && m.phone ? m.phone : m;
    ar = format.w / format.h;
    sized = 0;
    refs.box.innerHTML = markup.pic(id, { nolink: true, nocap: true, sizes: `${Math.round(Math.min(innerWidth, innerHeight * ar))}px` });
    const fig = refs.box.firstElementChild;
    fig.removeAttribute("data-develop"); fig.classList.add("is-developed");
    fig.querySelector(".pic__frame").style.removeProperty("background-image");
    const img = fig.querySelector("img");
    function fitSource() {
      if (!img.isConnected || !img.naturalWidth) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      if (Math.abs(ar-ratio) > .001) { ar = ratio; layout(false); }
    }
    img.addEventListener("load",fitSource);
    ctx.places?.loupe?.(el, id);
    refs.share.setAttribute("aria-label",study ? "Share this study" : "Share this picture");
    refs.title.textContent = p.label;
    refs.cap.textContent = p.caption;
    refs.credit.textContent = p.credit || issue.credit;
    markup.pointCard(refs.card, id);
    const label = study ? "Back to study" : route.backLabel || `Back to page ${page.id}`;
    refs.backText.textContent = label;
    refs.back.setAttribute("aria-label", label);
    const list = study || route.backLabel ? [id] : picsOf(p.home), i = list.indexOf(id);
    refs.count.textContent = list.length > 1 ? `${String(i + 1).padStart(2, "0")} / ${String(list.length).padStart(2, "0")}` : "";
    refs.prev.disabled = i <= 0; refs.next.disabled = i < 0 || i >= list.length - 1;
    refs.prev.hidden = refs.next.hidden = list.length < 2;
    el.querySelector(".loupe__sep").hidden = list.length < 2;
    refs.hint.textContent = ctx.canHover() ? "Scroll or double-click to zoom" : "Pinch or double-tap to zoom";
    refs.hint.classList.remove("is-gone");
    clearTimeout(fill.t); fill.t = setTimeout(() => refs.hint.classList.add("is-gone"), 2600);
    layout(true);
    fitSource();
  }
  function step(d) {
    if (!route || study || route.backLabel) return;
    const list = picsOf(ctx.picture(route.pic).home), i = list.indexOf(route.pic) + d;
    if (i < 0 || i >= list.length) return;
    const id = list[i];
    ctx.router.go({ kind: "picture", page: issue.pictures[id].home, pic: id }, { replace: true });
  }
  function share() {
    if (!route) return;
    if (study) return ctx.share.open({kind:"product",product:ctx.picture(route.pic).product,study:ctx.picture(route.pic).study});
    if (ctx.share?.open) return ctx.share.open({ kind: "picture", id: route.pic });
    const url = ctx.url(markup.path.pic(route.pic)), p = issue.pictures[route.pic];
    if (navigator.share) navigator.share({ title: `${p.label} · DOT. Magazine`, url }).catch(() => {});
    else navigator.clipboard?.writeText(url).then(() => { refs.hint.textContent = "Link copied"; refs.hint.classList.remove("is-gone"); }).catch(() => {});
  }
  function leave() { if (study) return api.close(); if (route) ctx.router.back({ kind: "page", page: route.page }); }
  const api = {
    open(r) {
      if (!el) build();
      const was = isOpen;
      route = r;
      if (!was) {
        opener = r.trigger || document.activeElement;
        parent = opener?.closest('[role="dialog"]');
        if (parent && parent !== el) parent.inert = true;
        for (const id of ["issue","bar","reach"]) document.getElementById(id).inert = true;
        el.hidden = false; isOpen = true;
        el.classList.add("is-open");
        document.documentElement.classList.add("has-overlay");
      }
      fill(r.pic);
      if (!was) {
        refs.back.focus({ preventScroll: true });
        ctx.bus.emit("overlay", { kind: "picture", open: true });
      }
      if (r.place) {
        ({ s, tx, ty } = r.place); apply(false);
        el.scrollTop = r.place.scroll;
        refs.hint.classList.add("is-gone");
        if (r.place.card) refs.card.focus({ preventScroll: true });
      }
    },
    place: (link) => ({ s, tx, ty, scroll: el.scrollTop, card: link === refs.card }),
    close() {
      if (!el || !isOpen) return;
      isOpen = false; route = null;
      el.classList.remove("is-open");
      ctx.media?.pauseAll?.(el);
      const done = () => { if (!isOpen) { el.hidden = true; refs.box.innerHTML = ""; } };
      done();
      if (parent) parent.inert = false;
      if (!study && !parent) for (const id of ["issue","bar","reach"]) document.getElementById(id).inert = false;
      study = false; parent = null;
      returnTo?.(); returnTo = null;
      document.documentElement.classList.remove("has-overlay");
      if (opener && opener.isConnected && opener.offsetParent !== null) opener.focus({ preventScroll: true });
      opener = null;
      ctx.bus.emit("overlay", { kind: "picture", open: false });
    },
  };
  current = api;
  ctx.overlays.register("picture", api);
  ctx.loupe = {
    study(pic, trigger, place) {
      study = true;
      api.open({kind:"picture", pic, page:"07", trigger, place});
    },
    peek(pic, trigger, callback) {
      const story = !!trigger?.closest(".story");
      returnTo = callback;
      ctx.router.go({kind:"picture",pic,page:ctx.picture(pic).home,trigger,context:ctx.turn.current.pages[0],
        backLabel:story ? "Back to Story" : trigger?.closest('[data-action="find"]') ? "Back to tower" : "Back to drawing",
        overStory:story});
    },
    get studying() { return study; },
    place: api.place,
    close: api.close
  };
}
