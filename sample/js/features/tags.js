
export function init(ctx) {
  const on = () => document.documentElement.dataset.brands === "on";
  let active, origin, fromTouch = false;
  const tagged = node => node?.closest?.(".pic--tagged");
  const layer = fig => fig.querySelector(".pic__tags");
  const dotted = fig => fig.matches(".board__art");
  const observer = new ResizeObserver(() => { if (active) layout(active); });
  const names = { "blue-squares": "tl", "open-lattice": "bl", "pale-veins": "tr", "dark-grain": "br" };
  function prepare(fig) {
    const group = layer(fig);
    if (!group || fig.dataset.tagsReady || fig.matches(".ad__art")) return;
    fig.dataset.tagsReady = "1";
    fig.classList.add("pic--tagged");
    group.hidden = !dotted(fig);
    group.setAttribute("role", "group");
    const tags = group.querySelectorAll(".tag");
    tags.forEach((t, i) => t.style.setProperty("--i", Math.min(i, 3)));
    for (const t of tags) {
      const pill = document.createElement("span");
      pill.className = "tag__pill";
      pill.append(...t.querySelectorAll(".tag__name, .tag__brand"));
      t.append(pill);
      t.setAttribute("aria-label", ctx.product(t.dataset.product).name + ", Your brand. Open product");
      t.tabIndex = dotted(fig) ? 0 : -1;
      if (dotted(fig)) t.querySelector(".tag__dot").textContent = "";
      t.dataset.corner = tags.length === 1 ? (fig.dataset.pic === "courtyard" ? "tr" : "tl") : names[t.dataset.product];
      const line = document.createElement("span");
      line.className = "tag__leader";
      line.setAttribute("aria-hidden", "true");
      t.prepend(line);
    }
    ctx.nameBrand?.(fig);
    const badge = document.createElement("span");
    badge.className = "tags-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.innerHTML = '<span class="tags-badge__dot"></span>' + tags.length + (tags.length > 1 ? " products" : " product");
    group.before(badge);
  }
  function imageBox(fig) {
    const img = fig.querySelector(".pic__img");
    const r = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    const art = ctx.manifest[fig.dataset.pic];
    const cover = cs.objectFit === "cover";
    const scale = (cover ? Math.max : Math.min)(r.width/art.w, r.height/art.h);
    const w = art.w*scale, h = art.h*scale;
    const [px, py] = cs.objectPosition.split(" ").map(s => parseFloat(s) / 100);
    return new DOMRect(r.left + (r.width-w)*px, r.top + (r.height-h)*py, w, h);
  }
  function layout(fig) {
    const frame = fig.querySelector(".pic__frame"), r = frame.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const art = imageBox(fig), box = fig.closest(".loupe__stage")?.getBoundingClientRect();
    const room = box ?? fig.closest("[data-ui=moodboard]")?.getBoundingClientRect();
    const l = Math.max(art.left, r.left, room?.left ?? 0), t = Math.max(art.top, r.top, room?.top ?? -Infinity);
    const w = Math.min(art.right, r.right, room?.right ?? innerWidth) - l;
    const h = Math.min(art.bottom, r.bottom, box?.bottom ?? Infinity) - t;
    const zoom = r.width/frame.clientWidth;
    const group = layer(fig);
    Object.assign(group.style, { left:(l-r.left)/zoom+"px", top:(t-r.top)/zoom+"px",
      width:w+"px", height:h+"px", transform:"scale(" + (1/zoom) + ")" });
    const tags = [...group.querySelectorAll(".tag")];
    const gap = Math.max(4, Math.min(18, w * .023));
    group.style.setProperty("--inset", gap+"px");
    group.classList.remove("is-list", "is-compact", "is-bare");
    const rects = [], dots = [], near = !!box && zoom > 1.01;
    for (const tag of tags) {
      const adj = fig.dataset.pic === "palette" ? Math.max(0,46 - .13*art.width)/2 : 0;
      const shift = tag.dataset.product === "pale-veins" ? -adj : tag.dataset.product === "dark-grain" ? adj : 0;
      const x = art.left + art.width * Number(tag.style.getPropertyValue("--x")) - l + shift;
      const y = art.top + art.height * Number(tag.style.getPropertyValue("--y")) - t;
      const away = near && (x < 22 || y < 22 || x > w-22 || y > h-22);
      tag.style.display = away ? "none" : "";
      if (away) continue;
      tag.style.left = x+"px";
      tag.style.top = y+"px";
      dots.push({x:x-22,y:y-22,w:44,h:44});
      const pill = tag.querySelector(".tag__pill");
      const pw = pill.offsetWidth, ph = pill.offsetHeight;
      const lx = tag.dataset.corner[1] === "l" ? gap : w - pw - gap;
      const ly = tag.dataset.corner[0] === "t" ? gap : h - ph - gap;
      rects.push({x:lx,y:ly,w:pw,h:ph});
      pill.style.left = (lx-x+22)+"px";
      pill.style.top = (ly-y+22)+"px";
      const dx = lx+pw/2-x, dy = ly+ph/2-y;
      const line = tag.querySelector(".tag__leader");
      line.style.width = Math.hypot(dx,dy)+"px";
      line.style.rotate = Math.atan2(dy,dx)+"rad";
    }
    const boxes = [...rects, ...dots];
    const collision = boxes.some((a, i) => a.x < 0 || a.y < 0 || a.x + a.w > w || a.y + a.h > h ||
      boxes.slice(i+1).some(b => a.x < b.x+b.w && b.x < a.x+a.w && a.y < b.y+b.h && b.y < a.y+a.h));
    if (near) return dots.length ? group.classList.toggle("is-bare", collision) : clear();
    group.classList.toggle("is-list", collision);
    if (collision && tags.length > 1 && group.scrollHeight > group.clientHeight)
      group.classList.add("is-compact");
  }
  function clear() {
    if (!active) return;
    observer.disconnect();
    const fig = active, group = layer(fig);
    active = null;
    fig.classList.remove("is-tagging");
    if (!dotted(fig)) {
      group.hidden = true;
      for (const t of group.querySelectorAll(".tag")) t.tabIndex = -1;
      return;
    }
    group.removeAttribute("style");
    group.classList.remove("is-list", "is-compact");
    for (const t of group.querySelectorAll(".tag")) t.style.left = t.style.top = "";
    for (const part of group.querySelectorAll(".tag__pill, .tag__leader")) part.removeAttribute("style");
  }
  function reveal(fig) {
    if (!on() || !fig || active === fig) return;
    clear();
    active = fig;
    layer(fig).hidden = false;
    fig.classList.add("is-tagging");
    for (const t of fig.querySelectorAll(".tag")) t.tabIndex = 0;
    layout(fig);
    if (!active) return;
    observer.observe(fig.querySelector(".pic__frame"));
    observer.observe(fig.querySelector(".tag__pill"));
    if (fig.closest(".loupe")) {
      const box = fig.closest(".loupe__box");
      const reset = new MutationObserver(() => { if (active === fig) clear(); reset.disconnect(); });
      reset.observe(box,{attributes:true,attributeFilter:["style"]});
    }
  }
  document.addEventListener("pointerdown", e => {
    fromTouch = e.pointerType === "touch";
    if (active && !active.contains(e.target)) clear();
  }, true);
  document.addEventListener("pointerover", e => {
    if (e.pointerType !== "touch" && e.target.closest(".pic__frame")) reveal(tagged(e.target));
  });
  document.addEventListener("pointerout", e => {
    if (e.pointerType === "touch" || !active || !active.contains(e.target)) return;
    if (!active.contains(e.relatedTarget) && !active.matches(":has(.tag:focus-visible)")) clear();
  });
  document.addEventListener("focusin", e => {
    if (e.target.matches(":focus-visible") && !e.target.closest(".guide")) reveal(tagged(e.target));
  });
  document.addEventListener("focusout", e => {
    if (active?.contains(e.target) && !active.contains(e.relatedTarget) && !active.matches(":hover")) clear();
  });
  document.addEventListener("click", e => {
    if (!on() || e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const tag = e.target.closest("a.tag");
    if (tag) {
      if (tag.closest("[hidden]")) { e.preventDefault(); e.stopPropagation(); return; }
      origin = { tag, page:tag.closest(".page"), scroll:tag.closest(".page")?.scrollTop };
      return;
    }
    if (e.target.closest(".make-card")) return;
    const fig = tagged(e.target) || e.target.closest(".loupe__stage")?.querySelector(".pic--tagged");
    if (!fig || (!fromTouch && ctx.canHover()) || !e.detail) return;
    if (!fig.contains(e.target) && !e.target.matches(".loupe__stage")) return;
    if (active !== fig) {
      e.preventDefault();
      e.stopPropagation();
      reveal(fig);
    }
  }, true);
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape" || !active) return;
    if (active.contains(document.activeElement)) active.querySelector(".pic__open")?.focus({ preventScroll:true });
    clear();
  });
  ctx.bus.on("brands", clear);
  ctx.bus.on("route", ({route, prev}) => {
    clear();
    if (prev?.kind !== "product" || route.kind === "product" || !origin) return;
    const {tag,page,scroll} = origin;
    origin = null;
    if (!page || route.page !== page.dataset.page || !tag.isConnected || !on()) return;
    const restore = () => {
      if (ctx.router.current !== route || page.inert) return;
      page.scrollTop = scroll;
      reveal(tagged(tag));
      tag.focus({preventScroll:true});
    };
    if (!page.inert) requestAnimationFrame(restore);
    else { const off = ctx.bus.on("view", () => { off(); restore(); }); }
  });
  ctx.bus.on("view", clear);
  document.querySelectorAll("figure.pic").forEach(prepare);
  new MutationObserver(list => {
    for (const item of list) for (const n of item.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches("figure.pic")) prepare(n);
      n.querySelectorAll("figure.pic").forEach(prepare);
    }
  }).observe(document.body, {childList:true,subtree:true});
  ctx.tags = {
    preview:page => reveal(page.querySelector(".board__art")), clear,
    crop(tag) {
      const fig = tagged(tag);
      if (!fig || fig.dataset.pic !== "palette") return null;
      const r = imageBox(fig);
      const [x,y,w,h] = ctx.picture(ctx.product(tag.dataset.product).studies.opening).onPalette;
      return new DOMRect(r.left+x*r.width, r.top+y*r.height, w*r.width, h*r.height);
    }
  };
}
