
export function init(ctx) {
  const el = ctx.pageEl("03");
  const card = el.querySelector(".facts");
  const btn = card.querySelector(".facts__more");
  function expand(open) {
    card.classList.toggle("is-collapsed", !open);
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Fewer facts" : "All facts";
  }
  btn.addEventListener("click", () => {
    expand(card.classList.contains("is-collapsed"));
    ctx.feature?.("04");
    btn.scrollIntoView({block:"nearest"});
  });
  const link = el.querySelector('[data-action="tower"]');
  const target = { kind: "page", page: "04" };
  let decoded = false;
  const prepare = async () => {
    if (navigator.connection?.saveData || ctx.reducedMotion()) return;
    const tower = ctx.pageEl("04").querySelector('[data-frame="tower"] img');
    if (tower && !decoded && !ctx.reducedMotion()) {
      tower.loading = "eager";
      try { await tower.decode(); decoded = true; } catch {   }
    }
  };
  for (const t of ["pointerenter","touchstart","focus"]) link.addEventListener(t, prepare, {passive:true});
  let snapshot;
  link.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const img = el.querySelector(".opener__hero img");
    snapshot = decoded && img?.complete && !ctx.reducedMotion() ? sourceBox(img) : null;
    ctx.router.go(target, { via: "reader" });
  });
  ctx.bus.on("route", ({via, route, cause}) => {
    if (route.kind === "page" && route.page === "03" && cause === "go") prepare();
    if (via === "reader" && route.page === "04") {
      ctx.stack?.select("tower", {instant:true});
      const next = ctx.pageEl("04");
      const img = next.querySelector('[data-frame="tower"] img');
      const point = ctx.page("04").hotspots[0];
      if (snapshot && img?.complete && img.naturalWidth && !ctx.reducedMotion()) pullBack(snapshot, img, point);
      next.querySelector('[data-action="find"]').focus({preventScroll:true});
    }
    snapshot = null;
  });
}
function sourceBox(img) {
  const rect = img.getBoundingClientRect();
  const [x,y] = getComputedStyle(img).objectPosition.split(" ").map(s => parseFloat(s) / 100);
  const scale = Math.max(rect.width / img.naturalWidth, rect.height / img.naturalHeight);
  const width = img.naturalWidth * scale, height = img.naturalHeight * scale;
  const phone = img.currentSrc.includes("seat-phone");
  return { rect, src:img.currentSrc, position:getComputedStyle(img).objectPosition,
    x:rect.x + (rect.width-width) * x + width * (phone ? .425 : .19),
    y:rect.y + (rect.height-height) * y + height * (phone ? .615 : .677),
    size:height * (phone ? .26 : .224) };
}
function pullBack(from, img, point) {
  const to = img.getBoundingClientRect();
  if (!to.width || !isFinite(from.size)) return;
  const x = to.x + to.width*point.x, y = to.y + to.height*point.y;
  const scale = from.size / (to.height*.09);
  const layer = document.createElement("div");
  layer.className = "reader-pullback";
  layer.setAttribute("aria-hidden", "true");
  function copy(src, rect) {
    const picture = new Image();
    picture.src = src;
    Object.assign(picture.style, {left:rect.x+"px", top:rect.y+"px", width:rect.width+"px", height:rect.height+"px"});
    layer.append(picture);
    return picture;
  }
  const tower = copy(img.currentSrc, to);
  const detail = copy(from.src, from.rect);
  detail.style.objectPosition = from.position;
  tower.style.transformOrigin = (point.x*100)+"% "+(point.y*100)+"%";
  const bracket = document.createElement("span");
  Object.assign(bracket.style, {left:x+"px", top:y+"px", width:to.height*.1+"px", height:to.height*.115+"px"});
  layer.append(bracket);
  document.body.append(layer);
  tower.animate([{transform:'translate('+(from.x-x)+'px,'+(from.y-y)+'px) scale('+scale+')'}, {transform:'none'}],
    {duration:240, delay:60, fill:"backwards", easing:"cubic-bezier(.16,1,.3,1)"});
  detail.animate([{opacity:1},{opacity:0}], {duration:100, delay:60, fill:"forwards"});
  const flash = bracket.animate([{opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.745},{opacity:0}],
    {duration:470, delay:300, fill:"both"});
  const abort = new AbortController();
  const end = () => { layer.remove(); abort.abort(); };
  for (const t of ["keydown","pointerdown","wheel","resize","scroll","popstate"]) {
    addEventListener(t, end, {capture:true, passive:true, signal:abort.signal});
  }
  matchMedia("(prefers-reduced-motion:reduce)").addEventListener("change",end,{signal:abort.signal});
  flash.finished.then(end,end);
}
