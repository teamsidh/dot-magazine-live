
export function init(ctx) {
  const page = ctx.pageEl("04"), item = page.querySelector("[data-reveal]");
  const frame = item.querySelector(".pic__frame");
  const over = document.createElement("span");
  over.className = "reveal__pic";
  over.innerHTML = ctx.markup.img(item.dataset.reveal,{sizes:"(min-width: 1100px) 46vw, 100vw", alt:""});
  frame.querySelector(".pic__open").append(over);
  frame.insertAdjacentHTML("beforeend", `
    <input class="reveal__range" type="range" min="0" max="100" step="1" value="50" aria-label="Drawing to picture">
    <span class="reveal__handle" data-no-turn aria-hidden="true"><span class="reveal__knob">↔</span></span>`);
  const range = frame.querySelector(".reveal__range"), handle = frame.querySelector(".reveal__handle");
  const buttons = [...page.querySelectorAll(".drawing-tools [data-set]")];
  let value;
  const set = (p, announce = true) => {
    value = Math.max(0, Math.min(100, Math.round(p)));
    frame.style.setProperty("--p", value*.68+"%");
    range.value = value;
    range.setAttribute("aria-valuetext", value+"% picture");
    buttons.forEach(b => b.setAttribute("aria-pressed", String(value === +b.dataset.set)));
    ctx.stack.pointCard();
    if (announce) {
      frame.querySelector(".hotspot.is-active")?.classList.remove("is-active");
      ctx.feature?.("08");
    }
  };
  ctx.reveal = {set, get front() { return value > 50 ? item.dataset.reveal : null; }};
  set(50,false);
  buttons.forEach(b => b.addEventListener("click",() => set(+b.dataset.set)));
  range.addEventListener("input", () => set(+range.value));
  let drag;
  handle.addEventListener("pointerdown", e => {
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    drag = frame.getBoundingClientRect();
  });
  handle.addEventListener("pointermove", e => {
    if (drag) set((e.clientX-drag.x)*100/(drag.width*.68));
  });
  for (const type of ["pointercancel","pointerup","lostpointercapture"]) handle.addEventListener(type,() => { drag=null; });
  const sheet = page.querySelector(".stack-wrap"), open = () => sheet.toggleAttribute("data-no-swipe", item.hasAttribute("data-active"));
  open();
  ctx.bus.on("stack", open);
  let pull, pulled = false;
  sheet.addEventListener("pointerdown", e => {
    pulled = false;
    pull = !sheet.hasAttribute("data-no-swipe") || !e.isPrimary || e.button || e.target.closest(".reveal__handle") ? null :
      {id:e.pointerId, x:e.clientX, y:e.clientY, from:value, width:frame.getBoundingClientRect().width*.68};
  });
  sheet.addEventListener("pointermove", e => {
    if (pull?.id !== e.pointerId) return;
    const dx = e.clientX-pull.x, dy = e.clientY-pull.y;
    if (pulled) return set(pull.from + dx*100/pull.width);
    if (Math.hypot(dx,dy) < 8) return;
    if (Math.abs(dx) < Math.abs(dy)*1.2) { pull = null; return; }
    pulled = true;
    pull.x = e.clientX;
    sheet.setPointerCapture(e.pointerId);
  });
  for (const type of ["pointercancel","pointerup"]) sheet.addEventListener(type,() => { pull = null; setTimeout(() => { pulled = false; }); });
  sheet.addEventListener("click", e => { if (pulled) { e.preventDefault(); e.stopPropagation(); } }, true);
  let played = false;
  const io = new IntersectionObserver(([e]) => {
    if (played || e.intersectionRatio < .6 || !item.hasAttribute("data-active") ||
        page.dataset.state !== "current" || ctx.router.current?.kind !== "page") return;
    played = true;
    io.disconnect();
    if (ctx.reducedMotion() || navigator.connection?.saveData || ctx.router.current.hash && history.state?.dot === 0) return;
    const wash = document.createElement("span");
    wash.className = "line-study-wash";
    wash.setAttribute("aria-hidden","true");
    frame.querySelector(".pic__open").append(wash);
    const ease = "cubic-bezier(.65,0,.35,1)";
    const animations = [wash.animate([{transform:"translateY(0)"},{transform:"translateY(100%)"}],{duration:800,easing:ease,fill:"forwards"})];
    frame.querySelectorAll(".hotspot__n").forEach((node,i) =>
      animations.push(node.animate([{transform:"scale(.6)"},{transform:"scale(1)"}],{delay:560+60*i,duration:200,fill:"backwards",easing:"cubic-bezier(.16,1,.3,1)"})));
    const delta = .14*frame.clientWidth*.68;
    const sweep = d => [{transform:"translateX(0)"},{transform:"translateX("+d+"px)"},{transform:"translateX(0)"}];
    const timing = {delay:1000,duration:500,easing:ease,composite:"add"};
    animations.push(handle.animate(sweep(delta),timing),over.animate(sweep(delta),timing),
      over.firstElementChild.animate(sweep(-delta),timing));
    const stop = new AbortController();
    const cancel = () => {
      stop.abort();
      wash.remove();
      animations.forEach(a => a.cancel());
    };
    for (const t of ["pointerdown","keydown","resize","popstate","wheel"]) {
      addEventListener(t,cancel,{signal:stop.signal,capture:true,passive:true});
    }
    matchMedia("(prefers-reduced-motion:reduce)").addEventListener("change",cancel,{signal:stop.signal});
    animations.at(-1).finished.then(cancel,cancel);
  }, {threshold:[.6]});
  io.observe(frame);
}
