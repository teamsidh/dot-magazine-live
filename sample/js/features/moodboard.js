
export function cropArea(source, item) {
  const [x, y, w, h] = source.crop || [0, 0, 1, 1];
  const [a, b, c, d] = item.onPalette || item.crop;
  return [(a-x)/w, (b-y)/h, c/w, d/h];
}
export function bracket(frame, area) {
  let box = frame.querySelector(".origin__crop");
  if (!box) {
    const mask = document.createElement("div");
    mask.className = "origin__frame";
    mask.setAttribute("aria-hidden","true");
    mask.innerHTML = '<div class="origin__crop"><span></span><span></span><span></span><span></span></div>';
    frame.append(mask);
    box = mask.firstChild;
  }
  if (area) ["--cx","--cy","--cw","--ch"].forEach((v,i) => box.style.setProperty(v, (area[i]*100)+"%"));
  box.classList.toggle("is-located", !!area);
}
export function init(ctx) {
  const page = ctx.pageEl("07");
  const rows = [...page.querySelectorAll(".legend__item, .tag")];
  function light(e) {
    const item = e.target.closest(".legend__item,.tag");
    for (const link of rows) link.classList.toggle("is-lit", link.dataset.product === item?.dataset.product);
  }
  page.addEventListener("pointerover", light);
  page.addEventListener("focusin", light);
  for (const type of ["pointerleave","focusout"]) page.addEventListener(type, () => {
    for (const link of rows) link.classList.remove("is-lit");
  });
  const board = page.querySelector(".board__art"), dot = document.createElement("button");
  dot.type = "button"; dot.className = "board__dot";
  dot.setAttribute("aria-label", "The dot: show the four products");
  dot.addEventListener("click", e => {
    ctx.chrome.setBrands(true, {quiet:true});
    ctx.tags.preview(page);
    ctx.chrome.toast(`Now ${ctx.canHover() ? "click" : "tap"} a number.`);
    if (!e.detail) board.querySelector(".tag").focus({preventScroll:true});
  });
  board.querySelector(".pic__frame").append(dot);
  const labels = { steps:"Steps, lower left", screen:"Screen, on the right" };
  const area = name => cropArea(ctx.picture("courtyard"), ctx.picture("courtyard-"+name));
  function loupe(el, id) {
    const trigger = el.querySelector("[data-locate]");
    if (!trigger) return;
    const name = id.replace("courtyard-", "");
    trigger.hidden = !["courtyard-screen", "courtyard-steps"].includes(id);
    trigger.onclick = () => {
      const dialog = document.createElement("dialog");
      dialog.className = "locate-dialog tone-terracotta";
      dialog.setAttribute("aria-label", "The Courtyard");
      dialog.innerHTML = '<div class="origin">' + ctx.markup.img("courtyard",{sizes:"min(96vw,950px)",eager:true}) +
        '</div><p>' + labels[name] + '</p><button type="button" class="btn">Return to detail</button>';
      el.append(dialog);
      dialog.querySelector("button").onclick = () => dialog.close();
      dialog.addEventListener("close", () => dialog.remove(),{once:true});
      dialog.addEventListener("keydown", e => e.stopPropagation());
      dialog.showModal();
      bracket(dialog.querySelector(".origin"), area(name));
    };
  }
  ctx.bus.on("route", ({route}) => {
    document.querySelector(".locate-dialog[open]")?.close();
    const n = route.hash?.match(/^#feature-(11|12|13)$/)?.[1];
    if (n) {
      ctx.feature?.(n);
      ctx.pageEl(route.page).scrollTop = 0;
    }
  });
  ctx.places = { loupe };
}
