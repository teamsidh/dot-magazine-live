
export function init(ctx) {
  const el = ctx.pageEl("04"), list = el.querySelector('[data-ui="stack"]');
  const entries = ctx.page("04").stack, frames = [...list.children], total = entries.length;
  let index = 0;
  const pad = n => String(n).padStart(2, "0");
  const views = entries.filter(e => e.pic).length;
  const label = (e, i) => e.pic ? pad(i+1) + " · " + ctx.picture(e.pic).label : e.label;
  list.tabIndex = 0;
  list.setAttribute("aria-label","Project views");
  frames.forEach((item, i) => {
    const id = entries[i].pic, m = id && ctx.manifest[id];
    if (m) item.style.setProperty("--ar", m.w / m.h);
    item.setAttribute("aria-label", label(entries[i], i));
  });
  const controls = document.createElement("div");
  controls.className = "gallery__controls";
  controls.innerHTML = `<div class="stack-bar" data-keys>
    <span class="stack-bar__count"></span>
    <button class="stack-bar__share" type="button" aria-label="Share picture">Share<span> picture</span></button>
    <button class="stack-bar__arrow" type="button" data-dir="-1" aria-label="Previous view">←</button>
    <button class="stack-bar__arrow" type="button" data-dir="1" aria-label="Next view">→</button>
    </div><div class="stack-caption" aria-live="polite" aria-atomic="true"></div>${ctx.markup.card(entries[0].pic)}
    <div class="drawing-tools" hidden>
      <div class="drawing-tools__actions"><button type="button" data-set="0">Line study</button><button type="button" data-set="50">Compare</button><button type="button" data-set="100">Picture</button></div>
      <details><summary>Five points<span class="vh"> on the drawing</span></summary></details>
    </div>`;
  list.parentElement.after(controls);
  const bar = controls.querySelector(".stack-bar"), count = bar.querySelector(".stack-bar__count");
  const share = bar.querySelector(".stack-bar__share"), caption = controls.querySelector(".stack-caption");
  const card = controls.querySelector(".make-card");
  const [prev,next] = bar.querySelectorAll("[data-dir]"), tools = controls.querySelector(".drawing-tools");
  const detail = tools.querySelector("details");
  detail.append(list.querySelector(".drawing-note"), list.querySelector(".hotspots-list"));
  detail.addEventListener("toggle", () => {
    const under = detail.getBoundingClientRect().bottom + 12 - document.getElementById("reach").getBoundingClientRect().top;
    if (detail.open && under > 0) el.scrollBy({top:under, behavior:ctx.reducedMotion() ? "instant" : "smooth"});
  });
  const find = el.querySelector('[data-action="find"]');
  const strip = el.querySelector('[data-ui="stack-strip"]');
  strip.innerHTML = '<ol class="strip" aria-label="Views">' + entries.map((entry, i) => {
    const m = entry.pic && ctx.manifest[entry.pic];
    const view = m ? `<img src="${ctx.url(`assets/pics/${entry.pic}-film.webp`)}" width="${m.w}" height="${m.h}" alt="" loading="lazy" decoding="async">${ctx.picture(entry.pic).kind === "loop" ? "<i></i>" : ""}` : '<span aria-hidden="true">↗</span>';
    const variant = !entry.pic ? " strip__item--cta" : ctx.picture(entry.pic).kind === "loop" ? " strip__item--loop" : "";
    return `<li><button class="strip__item${variant}" data-i="${i}" data-view="${entry.pic || "cta"}" type="button" aria-label="${ctx.markup.esc(label(entry, i))}">${view}</button></li>`;
  }).join("") + "</ol>";
  const choices = [...strip.querySelectorAll("button")];
  const film = strip.firstElementChild;
  const edges = () => {
    film.toggleAttribute("data-before", film.scrollLeft > 2);
    film.toggleAttribute("data-after", film.scrollLeft + film.clientWidth < film.scrollWidth - 2);
  };
  const follow = (instant) => {
    const a = film.getBoundingClientRect(), b = choices[index].getBoundingClientRect();
    if (a.width) film.scrollBy({left:b.left + b.width/2 - a.left - a.width/2, behavior:instant || ctx.reducedMotion() ? "instant" : "smooth"});
    edges();
  };
  film.addEventListener("scroll", edges, {passive:true});
  film.addEventListener("wheel", e => { if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, {passive:true});
  film.addEventListener("load", () => { for (const img of film.querySelectorAll("img")) img.loading = "eager"; }, {capture:true, once:true});
  film.addEventListener("focusin", e => { if (e.target.matches(":focus-visible")) e.target.scrollIntoView({block:"nearest", inline:"nearest", behavior:"instant"}); });
  new ResizeObserver(() => follow(true)).observe(film);
  let pull = null;
  film.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && !e.button && film.scrollWidth > film.clientWidth + 2) pull = {x:e.clientX, at:film.scrollLeft}; });
  addEventListener("pointermove", e => {
    if (!pull || e.pointerType !== "mouse") return;
    if (!(e.buttons & 1)) return drop();
    const dx = e.clientX - pull.x;
    if (!pull.moved && Math.abs(dx) < 6) return;
    if (!pull.moved) { pull.moved = true; film.classList.add("is-pulled"); film.setPointerCapture(e.pointerId); }
    film.scrollLeft = pull.at - dx;
  });
  const drop = () => { pull = null; film.classList.remove("is-pulled"); };
  addEventListener("pointerup", () => { if (pull) setTimeout(drop); });
  addEventListener("pointercancel", drop);
  film.addEventListener("click", e => { if (pull?.moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  function select(id, { instant = false, feature:requested } = {}) {
    const i = typeof id === "number" ? id : frames.findIndex(li => li.dataset.frame === id);
    if (!entries[i]) return;
    if (!instant && i === index) return;
    const dir = Math.sign(i-index);
    const current = frames[i], item = entries[i];
    const focused = document.activeElement;
    const focusLost = frames[index].contains(focused) || (tools.contains(focused) && !item.reveal);
    index = i;
    frames.forEach((li, k) => {
      li.toggleAttribute("data-active", i === k);
      li.inert = i !== k;
      if (i !== k) ctx.media?.pauseAll(li);
      choices[k].setAttribute("aria-current", i === k ? "true" : "false");
    });
    follow(instant);
    count.textContent = item.pic ? "View "+ pad(i+1) + " / " + pad(views) : "";
    caption.innerHTML = `<span class="vh">${ctx.markup.esc(label(item,i))}. </span>` + (current.querySelector(".pic__cap")?.innerHTML || "");
    caption.querySelector(".pic__play")?.remove();
    card.hidden = !item.pic;
    share.style.visibility = item.pic ? "" : "hidden";
    pointCard();
    tools.hidden = !item.reveal; whole();
    prev.disabled = !i;
    next.disabled = i === total-1;
    if (focusLost) list.focus({preventScroll:true});
    else if ((focused === next && next.disabled) || (focused === share && !item.pic)) prev.focus({preventScroll:true});
    else if (focused === prev && prev.disabled) next.focus({preventScroll:true});
    if (!instant && !ctx.reducedMotion()) {
      current.getAnimations().forEach(a => a.cancel());
      current.animate([{opacity:.25,transform:"translateX("+dir*18+"px)"}, {opacity:1,transform:"none"}],
        {duration:160,easing:"ease-out"});
    }
    const nn = requested || item.feature || "06";
    el.querySelector(".feature-line").dataset.feature = nn;
    if (el.dataset.state === "current") ctx.feature?.(nn);
    ctx.bus.emit("stack", { index:i, entry:item, feature:nn, instant });
  }
  function whole() {
    tools.style.marginTop = "";
    if (tools.hidden || !matchMedia("(max-width:699px)").matches) return;
    const row = tools.firstElementChild.getBoundingClientRect(), shows = document.getElementById("reach").getBoundingClientRect().top - row.top - el.scrollTop;
    if (shows > 0 && shows < row.height * .6) tools.style.marginTop = `calc(var(--s1) + ${Math.ceil(shows) + 2}px)`;
  }
  addEventListener("resize", whole); ctx.bus.on("turned", ({ pages }) => { if (pages.includes("04")) whole(); });
  function feature(nn) {
    const frame = nn === "07" ? "tower-lines" : entries.find(s => s.feature === nn)?.pic;
    select(frame || "tower", {instant:true, feature:nn});
    if (nn === "07" || nn === "08") ctx.reveal?.set(nn === "07" ? 0 : 50, false);
  }
  function pointCard() {
    const item = entries[index];
    if (item.pic) ctx.markup.pointCard(card, item.reveal && ctx.reveal?.front || item.pic);
  }
  ctx.stack = { select, feature, pointCard, get index() { return index; } };
  select(0, {instant:true});
  find.addEventListener("click", e => {
    if (e.button || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    feature("07");
    const first = list.querySelector(".hotspot");
    list.querySelectorAll(".hotspot").forEach(a => a.classList.toggle("is-active",a===first));
    first.focus({preventScroll:true});
    tools.style.marginTop = "";
    const box = (q) => document.querySelector(q).getBoundingClientRect(), bar = box("#bar").bottom, own = box("#p04 .gallery__actions");
    const title = own.top - 12 - bar, room = own.bottom - bar, under = box("#p04 .drawing-tools__actions").bottom + 12 - box("#reach").top;
    if (under > 0 && under <= room && room <= box("#p04 [data-active] .pic__frame").top - bar) el.scrollBy(0, Math.ceil(under <= title ? title : room));
    first.scrollIntoView({block:"nearest"});
  });
  strip.addEventListener("click", e => {
    const b = e.target.closest("[data-i]");
    if (b) select(+b.dataset.i);
  });
  bar.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b?.dataset.dir) select(index + Number(b.dataset.dir));
    else if (b === share) {
      ctx.feature?.("09");
      ctx.share.open({kind:"picture",id:entries[index].pic});
    }
  });
  ctx.bus.on("route", ({route}) => {
    if (route.kind === "picture" && route.page === "04" && !route.backLabel) select(route.pic, {instant:true});
  });
  const keys = e => {
    if (e.target.closest("input") || e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey) return;
    const k = { ArrowRight:index+1, ArrowLeft:index-1, Home:0, End:total-1 }[e.key];
    if (k !== undefined) { e.preventDefault(); select(k); }
  };
  for (const node of [list,bar]) node.addEventListener("keydown",keys);
  let horizontal = 0, locked = 0;
  list.addEventListener("wheel", e => {
    if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.stopPropagation(); e.preventDefault();
    if (e.timeStamp < locked) return;
    horizontal += e.deltaX;
    if (Math.abs(horizontal)>40) {
      select(index+Math.sign(horizontal)); horizontal = 0; locked = e.timeStamp + 380;
    }
  }, {passive:false});
  let drag;
  list.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch" || !e.isPrimary || e.button || e.target.closest("button,.hotspot,[data-no-swipe],.btn,input")) return;
    drag = {x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  list.addEventListener("pointermove", e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (Math.abs(dx)>10 && Math.abs(dx)>Math.abs(dy)*1.2) {
      list.setPointerCapture(e.pointerId);
      drag.dx = dx;
    }
  });
  list.addEventListener("pointerup", e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (Math.abs(drag.dx)>42) select(index-Math.sign(drag.dx));
    drag = null;
  });
  list.addEventListener("pointercancel", () => { drag=null; });
}
