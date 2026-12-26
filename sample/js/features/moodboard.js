
export function cropArea(source, item) {
  const [x, y, w, h] = source.crop || [0, 0, 1, 1];
  const [a, b, c, d] = item.crop;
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
  const place = ctx.pageEl("05");
  const image = place.querySelector(".courtyard__art .pic__frame");
  const buttons = [...place.querySelectorAll("[data-find]")];
  const labels = { kite:"Kite, against the blue wall", steps:"Steps, lower left", screen:"Screen, on the right" };
  function area(name) {
    if (name === "kite") return [.367, .557, .079, .104];
    return cropArea(ctx.picture("courtyard"), ctx.picture("courtyard-"+name));
  }
  let timer, selected;
  function locate(name) {
    clearTimeout(timer);
    if (name && image.closest(".is-tagging")) ctx.tags?.clear();
    bracket(image, name && area(name));
    place.querySelector(".locator [role=status]").textContent = labels[name] || "";
  }
  function choose(name) {
    selected = name;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.find === name));
    locate(name);
  }
  function track(el, name, condition) {
    el.addEventListener("pointerenter", e => {
      if (e.pointerType !== "touch" && condition()) timer = setTimeout(() => locate(name), 80);
    });
    el.addEventListener("pointerleave", e => {
      if (e.pointerType !== "touch" && condition()) locate(selected);
    });
    el.addEventListener("focusin", e => { if (e.target.matches(":focus-visible") && condition()) locate(name); });
    el.addEventListener("focusout", () => { if (condition()) locate(selected); });
  }
  for (const b of buttons) {
    track(b,b.dataset.find,()=>true);
    b.addEventListener("click", () => {
      choose(selected === b.dataset.find ? null : b.dataset.find);
      const r = image.getBoundingClientRect();
      if (selected && r.top < 60) image.scrollIntoView({block:"center",behavior:"instant"});
    });
  }
  for (const key of ["steps","screen"]) track(ctx.pageEl("06").querySelector(".courtyard__"+key),key,ctx.isSpread);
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
  const room = ctx.pageEl("08");
  const film = room.querySelector(".room__loop");
  const play = room.querySelector(".room__play"), card = room.querySelector(".room__controls .make-card");
  film.dataset.manual = "";
  film.setAttribute("aria-hidden","true");
  function syncFilm(playing) {
    film.classList.toggle("is-active",playing);
    play.setAttribute("aria-pressed", String(playing));
    ctx.markup.pointCard(card, playing ? "room-loop" : "room");
    play.textContent = playing ? "Pause room film" : "Play room film";
  }
  function stopFilm() {
    ctx.media?.pause(film);
    syncFilm(false);
  }
  play.addEventListener("click", () => {
    if (film.classList.contains("is-active")) return stopFilm();
    ctx.tags?.clear();
    syncFilm(true);
    ctx.media?.play(film,true);
  });
  for (const type of ["pause", "error"]) film.addEventListener(type, () => syncFilm(false), true);
  function goTo(target) {
    target.scrollIntoView({block:"start",behavior:"instant"});
    target.focus({preventScroll:true});
  }
  room.addEventListener("click", e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    e.preventDefault();
    stopFilm();
    goTo(room.querySelector(link.hash));
  });
  ctx.bus.on("view", () => { choose(null); stopFilm(); });
  ctx.bus.on("route", ({route,cause}) => {
    document.querySelector(".locate-dialog[open]")?.close();
    const n = route.hash?.match(/^#feature-(11|12|13)$/)?.[1];
    if (n) {
      ctx.feature?.(n);
      ctx.pageEl(route.page).scrollTop = 0;
    }
    if (cause !== "pop" && route.page === "08" && ["#room-title","#window-title"].includes(route.hash)) goTo(room.querySelector(route.hash));
    if (route.page !== "08" || route.kind !== "page") stopFilm();
  });
  ctx.places = { loupe, stopFilm, clear:()=>choose(null) };
}
