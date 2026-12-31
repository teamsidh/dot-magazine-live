
import { bracket, cropArea } from "./moodboard.js";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ORDER = ["opening", "detail", "texture", "loop"];
const WIDE = "(max-width: 699px) 100vw, max(100vw, 200svh)", BESIDE = "(max-width: 699px) 100vw, 66vw";
const SIZES = { opening:WIDE, detail:WIDE, texture:BESIDE, loop:BESIDE };
export function seenIn(issue, productId) {
  const doors = issue.finish.actions.map((a) => a.pic);
  return Object.entries(issue.pictures).filter(([id, p]) => !doors.includes(id) && (p.tags || []).some((t) => t.product === productId && t.listed !== false)).map(([id]) => id);
}
export function productHTML(markup, issue, productId, study, interactive = false) {
  const products = issue.products, i = products.findIndex((p) => p.id === productId);
  const pr = products[i]; if (!pr) throw new Error(`unknown product ${productId}`);
  const prev = products[(i - 1 + products.length) % products.length], next = products[(i + 1) % products.length];
  const names = issue.studyNames || {};
  const cur = study && pr.studies[study] ? study : "opening";
  const short = {opening:"Opening", detail:"Detail", texture:"Texture", loop:"Loop"};
  const studies = (interactive ? ORDER : [cur]).map(s => {
    const id = pr.studies[s];
    const k = ORDER.indexOf(s);
    const art = markup.pic(id, { nolink:true, class:"study__pic", sizes:SIZES[s], eager:s === cur });
    return `<li class="study${s === cur ? " is-current" : ""}" id="study-${s}" data-study="${s}" data-pic-id="${id}" aria-label="Study ${k+1} of 4, ${esc(names[s])}"${s === cur ? "" : " hidden"}>` + art + "</li>";
  }).join("");
  const tabs = ORDER.map((s,k) =>
    `<li><a class="study-tab" href="${markup.href("product",pr.id,s)}" data-study="${s}"${s===cur?' aria-current="true"':''}>` +
    markup.thumb(pr.studies[s],{sizes:"64px"}) +
    `<span class="study-tab__n">${k+1}</span><span class="study-tab__name">${short[s]}</span></a></li>`
  ).join("");
  const place = (id) => issue.pictures[id].group ? "09" : issue.pictures[id].home;
  const seen = seenIn(issue, pr.id).sort((a, b) => place(a) - place(b)).map((id) => {
    const p = issue.pictures[id];
    return `<li><a class="seen__item" href="${markup.href("pic", id)}" data-pic="${id}">${markup.thumb(id, { sizes: "88px" })}<span class="seen__label">${esc(p.label)}</span><span class="seen__page">Page ${place(id)}</span></a></li>`;
  }).join("");
  return `<article class="product" data-product="${pr.id}" data-study="${cur}" aria-labelledby="product-title-${pr.id}">
  <header class="product__head">
    ${interactive ? "" : `<a class="static-view__back" href="${markup.href("page","07")}">Back to The Dot</a>`}
    <p class="product__kicker kicker"><span class="product__n" aria-hidden="true">${pr.n}</span> The Dot · Product ${pr.n} of ${products.length}${interactive ? "" : ' <span class="chip chip--sample">Sample</span>'}</p>
    <h2 class="product__name display" id="product-title-${pr.id}">${esc(pr.name)}<span class="stop">.</span></h2>
    <p class="product__brand"><span class="ph">${esc(pr.brand)}</span></p>
  </header>
  <section class="product__stage" aria-label="Four studies">
    <ol class="product__studies" tabindex="-1" data-keys aria-label="Studies">${studies}</ol>
    <div hidden class="origin palette-source">${markup.img("palette",{sizes:"(max-width:699px) 90vw, 660px"})}</div>
    <div class="product__navigate">
      <button type="button" data-turn="-1" aria-label="Previous study">←</button>
      <p class="product__counter" aria-live="polite"></p>
      <button type="button" data-turn="1" aria-label="Next study">→</button>
    </div>
  </section>
  <nav class="product__tabs" aria-label="Studies"><ol>${tabs}</ol></nav>
  <div class="product__study-bar">
    <p class="product__study-caption"></p>
    ${interactive ? `<button type="button" class="palette-toggle btn" aria-pressed="false">Show on moodboard</button>${markup.card(pr.studies[cur])}` : ""}
  </div>
  <section class="product__facts" aria-labelledby="facts-${pr.id}">
    <h3 class="label" id="facts-${pr.id}">Sample facts</h3>
    <dl>${["Size", "Finish", "Website"].map((f) => `<div><dt>${f}</dt><dd>Your ${f.toLowerCase()}</dd></div>`).join("")}</dl>
  </section>
  <div class="product__visit">${markup.ask("dot", true)}</div>
  <section class="product__seen seen" aria-labelledby="seen-${pr.id}">
    <h3 class="label" id="seen-${pr.id}">Sample placement</h3>
    <ul class="seen__list">${seen}</ul>
  </section>
  <nav class="product__nav" aria-label="Products">
    <a class="product__step product__step--prev" href="${markup.href("product", prev.id)}" data-product="${prev.id}"><span class="label">Previous</span><span class="product__step-name">${prev.n} · ${esc(prev.name)}</span></a>
    <a class="product__step product__step--next" href="${markup.href("product", next.id)}" data-product="${next.id}"><span class="label">Next</span><span class="product__step-name">${next.n} · ${esc(next.name)}</span></a>
  </nav>
</article>`;
}
export function init(ctx) {
  const {issue, markup, bus} = ctx;
  const sheet = document.createElement("div");
  sheet.className = "product-sheet tone-paper";
  sheet.setAttribute("role","dialog");
  sheet.setAttribute("aria-modal","true");
  sheet.hidden = true;
  sheet.innerHTML = `<div class="product-sheet__bar">
    <button class="product-sheet__close" type="button" data-close><span class="product-sheet__close-ring" aria-hidden="true"></span><span>Back</span></button>
    <a href="${markup.href("page","01")}" class="product-sheet__where" aria-label="Start from the cover of the DOT. sample">DOT.<span> Sample</span></a>
    <button class="product-share" type="button" data-share-study>Share<span class="vh"> this study</span></button>
  </div><div class="product-sheet__body"></div>`;
  const find = selector => sheet.querySelector(selector);
  const body = find(".product-sheet__body");
  document.getElementById("overlays").append(sheet);
  body.addEventListener("scroll", () => sheet.classList.toggle("is-scrolled", body.scrollTop > 4), { passive:true });
  let state, opener, drag, zoomReady = false, ignoreClick = false;
  const row = () => find(".product__studies");
  const move = step => {
    const name = ORDER[step];
    if (name && name !== state.study)
      ctx.router.go({kind:"product", page:"07", product:state.product, study:name}, {replace:true});
  };
  function palette(show) {
    const source = find(".palette-source");
    const current = find(".study.is-current");
    const picture = ctx.picture(current.dataset.picId);
    const toggle = find(".palette-toggle");
    if (show) ctx.media.pauseAll(row());
    row().hidden = show;
    source.hidden = !show;
    find(".product").toggleAttribute("data-origin",show);
    if (show) bracket(source, cropArea(ctx.picture("palette"),picture));
    toggle.setAttribute("aria-pressed",String(show));
    toggle.textContent = show ? "Return to "+state.study : "Show on moodboard";
    const index = ORDER.indexOf(state.study);
    find(".product__counter").textContent = (index+1)+" / 4 · "+ (show ? "On the moodboard" : issue.studyNames[state.study]);
    markup.pointCard(find(".make-card"), current.dataset.picId);
    find(".product__study-caption").innerHTML =
      '<span class="product__study-text">' + esc(picture.caption) + '</span> <span class="product__study-credit">' +
      esc(picture.credit || issue.credit) + '</span>';
  }
  function select(study) {
    state.study = study;
    find(".product").dataset.study = study;
    const focusInStudy = document.activeElement.closest?.(".study");
    for (const item of sheet.querySelectorAll(".study")) {
      const current = item.dataset.study === study;
      item.classList.toggle("is-current",current);
      item.hidden = !current;
      if (!current) ctx.media.pauseAll(item);
    }
    for (const t of sheet.querySelectorAll(".study-tab")) {
      if (t.dataset.study === study) t.setAttribute("aria-current","true");
      else t.removeAttribute("aria-current");
    }
    if (focusInStudy) find(".study-tab[aria-current]").focus({preventScroll:true});
    palette(false);
  }
  function render(route) {
    ctx.media.pauseAll(body);
    body.innerHTML = productHTML(markup,issue,route.product,route.study,true);
    ctx.nameBrand?.(body);
    state = {product:route.product, study:route.study || "opening"};
    sheet.setAttribute("aria-labelledby","product-title-"+route.product);
    find(".product__name").tabIndex = -1;
    for (const frame of sheet.querySelectorAll(".study:not([data-study=loop]) .pic__frame")) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "study__zoom";
      button.textContent = "Zoom +";
      button.setAttribute("aria-label","Zoom "+frame.closest(".study").dataset.study+" study");
      frame.append(button);
    }
    zoomReady = false;
    const current = state;
    const images = [...sheet.querySelectorAll(".study .pic__img")];
    for (const img of images) { img.loading = "eager"; img.draggable = false; }
    Promise.allSettled(images.map(img => img.decode())).then(() => {
      if (current === state) zoomReady = true;
    });
  }
  function open(route) {
    const fresh = sheet.hidden;
    const changed = fresh || state.product !== route.product;
    if (fresh) opener = document.activeElement;
    if (changed) render(route);
    if (fresh) {
      for (const id of ["issue","bar","reach"]) document.getElementById(id).inert = true;
      sheet.hidden = false;
      sheet.classList.add("is-open");
      bus.emit("overlay",{kind:"product",open:true});
    }
    select(route.study || "opening");
    if (changed) {
      body.scrollTop = 0;
      find(".product__name").focus({preventScroll:true});
    }
    if (route.place) {
      palette(route.place.palette);
      body.scrollTop = route.place.scroll;
      if (route.place.card) find(".make-card").focus({preventScroll:true});
      if (route.place.zoom) ctx.loupe.study(find(".study.is-current").dataset.picId, find(".study.is-current .study__zoom"), route.place.zoom);
    }
    ctx.feature?.("12");
  }
  function close() {
    if (sheet.hidden) return;
    if (ctx.loupe?.studying) ctx.loupe.close();
    ctx.media.pauseAll(sheet);
    sheet.classList.remove("is-open");
    sheet.hidden = true;
    body.replaceChildren();
    for (const id of ["issue","bar","reach"]) document.getElementById(id).inert = false;
    bus.emit("overlay",{kind:"product",open:false});
    if (opener?.isConnected && !opener.closest("[inert]")) opener.focus({preventScroll:true});
    opener = state = drag = null;
  }
  const back = () => ctx.router.back({kind:"page",page:"07"});
  const turn = delta => move((ORDER.indexOf(state.study)+delta+4)%4);
  sheet.addEventListener("click", e => {
    if ((ignoreClick && e.detail) || e.defaultPrevented || e.button || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey) return;
    const target = e.target;
    if (target.closest("[data-close]")) return back();
    if (target.closest("[data-share-study]")) return ctx.share.open({kind:"product",...state});
    const seen = target.closest(".seen__item"), home = seen && ctx.picture(seen.dataset.pic).home;
    if (home && home !== "09" && ctx.picture(seen.dataset.pic).group) {
      e.preventDefault();
      return ctx.router.go({kind:"picture",pic:seen.dataset.pic,page:home,trigger:seen,context:"09"});
    }
    const link = target.closest(".study-tab, .product__step");
    if (link) {
      e.preventDefault();
      if (link.dataset.study === state.study) palette(false);
      ctx.router.go(link.href,{replace:true});
      return;
    }
    if (target.closest(".palette-toggle")) {
      palette(find(".palette-source").hidden);
      if (find(".product__stage").getBoundingClientRect().top < 0)
        find(".product__stage").scrollIntoView({block:"start",behavior:"instant"});
      return;
    }
    const arrow = target.closest("[data-turn]");
    if (arrow) return turn(Number(arrow.dataset.turn));
    if (target.closest(".pic__loop,video")) return;
    const item = target.closest(".study.is-current");
    if (!item) return;
    const r = row().getBoundingClientRect();
    if (e.detail && !target.closest(".study__zoom")) {
      const x = (e.clientX-r.left)/r.width;
      if (x < .12 || x > .88) return turn(x < .12 ? -1 : 1);
    }
    if (state.study === "loop") return item.querySelector(".pic__loop")?.click();
    ctx.loupe.study(item.dataset.picId,item.querySelector(".study__zoom"));
  });
  document.addEventListener("keydown",e => {
    if (sheet.hidden || sheet.inert || !state || e.defaultPrevented || document.querySelector("dialog[open]")) return;
    if (e.target !== document.body && !sheet.contains(e.target)) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return back(); }
    if (["ArrowLeft","ArrowRight"].includes(e.key)) {
      e.preventDefault(); turn(e.key === "ArrowRight" ? 1 : -1); return;
    }
    if (e.key !== "Tab") return;
    const list = [...sheet.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')].filter(s=>s.offsetParent);
    if (e.shiftKey && document.activeElement === list[0]) { e.preventDefault(); list.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === list.at(-1)) { e.preventDefault(); list[0].focus(); }
  });
  sheet.addEventListener("pointerdown",e => {
    ignoreClick = false;
    if (!e.isPrimary || e.button || !zoomReady || !e.target.closest(".study") || e.target.closest("button")) return;
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,k:ORDER.indexOf(state.study),active:false};
  });
  sheet.addEventListener("pointermove",e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = drag.x-e.clientX, dy = drag.y-e.clientY;
    if (!drag.active) {
      if (Math.max(Math.abs(dx),Math.abs(dy)) < 8) return;
      if (Math.abs(dx) < Math.abs(dy)) { drag=null; return; }
      row().focus({preventScroll:true});
      row().setPointerCapture(e.pointerId);
      drag.active = ignoreClick = true;
    }
    const step = Math.round(dx*4/row().clientWidth);
    move(Math.max(0, Math.min(3, drag.k+step)));
  });
  const release = () => { drag = null; };
  sheet.addEventListener("pointerup",release);
  sheet.addEventListener("pointercancel",release);
  const place = link => ({palette:!find(".palette-source").hidden, scroll:body.scrollTop, card:!!link && body.contains(link),
    zoom:ctx.loupe?.studying && ctx.loupe.place(link)});
  ctx.overlays.register("product",{open,close,place});
}
