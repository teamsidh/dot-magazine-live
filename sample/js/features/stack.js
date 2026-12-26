
export function init(ctx) {
  const el = ctx.pageEl("04"), list = el.querySelector('[data-ui="stack"]');
  const entries = ctx.page("04").stack, frames = [...list.children], total = entries.length;
  let index = 0;
  const pad = n => String(n).padStart(2, "0");
  const label = (e, i) => pad(i+1) + " · " + (e.pic ? ctx.picture(e.pic).label : e.label);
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
      <details><summary>Five points on the drawing</summary></details>
    </div>`;
  list.parentElement.after(controls);
  const bar = controls.querySelector(".stack-bar"), count = bar.querySelector(".stack-bar__count");
  const share = bar.querySelector(".stack-bar__share"), caption = controls.querySelector(".stack-caption");
  const card = controls.querySelector(".make-card");
  const [prev,next] = bar.querySelectorAll("[data-dir]"), tools = controls.querySelector(".drawing-tools");
  const detail = tools.querySelector("details");
  detail.append(list.querySelector(".drawing-note"), list.querySelector(".hotspots-list"));
  const find = el.querySelector('[data-action="find"]');
  const strip = el.querySelector('[data-ui="stack-strip"]');
  strip.innerHTML = '<ol class="strip" aria-label="Views">' + entries.map((entry, i) => {
    const thumb = entry.pic ? ctx.markup.thumb(entry.pic, {sizes:"104px"}) : '<span aria-hidden="true">↗</span>';
    const variant = !entry.pic ? " strip__item--cta" : ctx.picture(entry.pic).kind === "loop" ? " strip__item--loop" : "";
    return `<li><button class="strip__item${variant}" data-i="${i}" type="button" aria-label="${ctx.markup.esc(label(entry, i))}">${thumb}</button></li>`;
  }).join("") + "</ol>";
  const choices = [...strip.querySelectorAll("button")];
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
    count.textContent = "View "+ pad(i+1) + " / " + pad(total);
    caption.innerHTML = `<span class="vh">${ctx.markup.esc(label(item,i))}. </span>` + (current.querySelector(".pic__cap")?.innerHTML || "");
    caption.querySelector(".pic__play")?.remove();
    share.hidden = card.hidden = !item.pic;
    pointCard();
    tools.hidden = !item.reveal;
    prev.disabled = !i;
    next.disabled = i === total-1;
    if (focusLost) list.focus({preventScroll:true});
    else if ((focused === next && next.disabled) || (focused === share && share.hidden)) prev.focus({preventScroll:true});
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
    if (e.pointerType === "touch" || !e.isPrimary || e.button || e.target.closest("button,.hotspot,.reveal__handle,.btn,input")) return;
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
