export function init(ctx) {
  const fine = () => ctx.canHover();
  const steps = [
    {target:"turn",text:()=> ctx.turn.current.pages.includes("10") ? "This is the sample. Finish shows what Issue 01 will have." : fine() ? "This is the sample. Click Next to turn the page." : "This is the sample. Swipe or tap Next to turn the page."},
    {target:"contents",text:()=>"Open Contents to find all ten pages and sixteen features."},
    {target:"brands",page:"07",text:()=>`Turn Brands on. ${fine() ? "Hover over" : "Tap"} the picture once to see every product name.`},
    {target:"picture",page:"03",text:()=>`${fine() ? "Click" : "Tap"} the reader to zoom in or share just this picture.`},
    {target:"studio",page:"09",text:()=>"Make a card your own. Change its words, picture, look, paper and shape, then save it."}
  ];
  let origin, serial = 0;
  const background = ["issue","bar","reach"].map(id=>document.getElementById(id));
  const root = document.createElement("div");
  root.className = "guide"; root.hidden = true;
  root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-labelledby", "guide-title"); root.setAttribute("aria-describedby", "guide-text");
  root.innerHTML = `
    <div class="guide__spot" aria-hidden="true"></div>
    <div class="guide__card tone-paper">
      <p class="guide__count label" id="guide-title"><span class="vh">How to read, step </span><span class="guide__n">1</span> of ${steps.length}</p>
      <ol class="guide__pips" aria-hidden="true">${steps.map(() => "<li></li>").join("")}</ol>
      <p class="guide__text" id="guide-text" aria-live="polite"></p>
      <div class="guide__actions">
        <button class="btn btn--ghost guide__skip" type="button">Skip</button>
        <button class="guide__reset" type="button" hidden>Reset trail</button>
        <button class="btn btn--solid guide__next" type="button">Next tip</button>
      </div>
    </div>`;
  document.body.append(root);
  const spot = root.querySelector(".guide__spot"), card = root.querySelector(".guide__card");
  const nEl = root.querySelector(".guide__n"), text = root.querySelector(".guide__text");
  const nextBtn = root.querySelector(".guide__next"), skipBtn = root.querySelector(".guide__skip");
  const pips = [...root.querySelectorAll(".guide__pips li")];
  const resetBtn = root.querySelector(".guide__reset");
  resetBtn.onclick = () => { ctx.resetTrail(); resetBtn.textContent="Trail reset"; };
  let index = -1, isOpen = false, returnFocus = null;
  const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== "hidden"; };
  function targetOf(name) {
    if(name==="studio") return ctx.pageEl("09").querySelector(".popup__tabs");
    if (name === "picture") {
      for (const id of ctx.turn.current.pages) {
        const el = ctx.pageEl(id);
        const a = [...(el?.querySelectorAll(".pic__open") || [])].find(visible);
        if (a) return a.querySelector("img") || a;
      }
      return null;
    }
    return [...document.querySelectorAll(`[data-guide="${name}"]`)].find(visible) || null;
  }
  function position() {
    if (!isOpen) return;
    const s = steps[index], t = targetOf(s.target);
    const pad = 8, m = 16;
    let r;
    if (t) {
      const b = t.getBoundingClientRect();
      const floor = s.target === "picture" ? 64 : 4;
      const top = Math.max(b.top, floor), bottom = Math.min(b.bottom, innerHeight - (s.target === "picture" ? document.getElementById("reach").offsetHeight + pad : 4));
      r = { left: Math.max(b.left - pad, 4), top: Math.max(3,top - pad), width: Math.min(b.width + pad * 2, innerWidth - 8), height: bottom - top + pad * 2 };
      spot.style.opacity = "1";
      spot.style.borderRadius = s.target === "turn" || b.width < 72 && Math.abs(b.width - b.height) < 8 ? "999px" : "14px";
    } else {
      r = { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
      spot.style.opacity = "1";
    }
    Object.assign(spot.style, { transform: `translate(${r.left}px, ${r.top}px)`, width: `${r.width}px`, height: `${r.height}px` });
    const cw = Math.min(380, innerWidth - m * 2);
    card.style.width = `${cw}px`;
    const ch = card.offsetHeight;
    const below = r.top + r.height + m, above = r.top - m - ch;
    let y = r.top + r.height / 2 > innerHeight / 2 ? above : below;
    if (y < m) y = Math.max(m, Math.min(below, innerHeight - ch - m));
    if (y + ch > innerHeight - m) y = Math.max(m, above);
    let x = r.left + r.width / 2 - cw / 2;
    x = Math.max(m, Math.min(x, innerWidth - cw - m));
    if (!t) { x = (innerWidth - cw) / 2; y = (innerHeight - ch) / 2; }
    if (s.target==="brands" && innerWidth<1100) y = innerHeight - ch - m;
    if(s.target==="brands" && innerWidth>=1100) x=m+36;
    if (s.target==="picture" && innerWidth > 899) x = innerWidth - cw - m;
    if (s.target==="turn") y = Math.max(m, r.top - ch - m);
    card.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function preview(on) {
    document.documentElement.dataset.brands = on ? "on" : "off";
    document.querySelector(".brands").setAttribute("aria-checked",String(on));
  }
  async function go(i) {
    const token = ++serial;
    index = Math.max(0,Math.min(steps.length-1,i));
    const step = steps[index], page = step.page || origin.page;
    if(step.page) await ctx.prepare({kind:"page",page});
    if(!isOpen || token !== serial) return;
    ctx.tags?.clear();
    preview(step.target === "brands");
    ctx.turn.show(page,{instant:true,via:"guide"});
    const scroller = ctx.pageEl(page);
    if (step.page) scroller.scrollTop=0;
    if (step.target==="brands") ctx.tags?.preview(scroller);
    if (step.target==="studio") { ctx.cardStudio.focus(); ctx.feature("15"); }
    nEl.textContent = index + 1;
    text.textContent = step.text();
    pips.forEach((p,k) => p.classList.toggle("is-on",k<=index));
    nextBtn.textContent = index === steps.length-1 ? "Done":"Next tip";
    resetBtn.hidden = !(index===4 && origin.replay);
    ctx.chrome.wake();
    position();
    requestAnimationFrame(()=>{ if(token===serial) position(); });
  }
  function open(step=0) {
    if(isOpen || ctx.router.current?.kind!=="page") return;
    ctx.chrome.closeContents();
    returnFocus = document.activeElement;
    origin = {
      page:ctx.router.current.page, brands:ctx.chrome.brands,
      scrolls:ctx.turn.current.pages.map(id=>[id,ctx.pageEl(id).scrollTop]),
      feature:document.querySelector(".reach__line").dataset.feature,
      replay:!!ctx.store.get("guide")
    };
    ctx.media.pauseAll();
    isOpen=true;
    root.hidden=false;
    root.classList.toggle("is-still",ctx.reducedMotion());
    document.documentElement.classList.add("has-guide");
    root.classList.add("is-open");
    background.forEach(e=>e.inert=true);
    resetBtn.textContent="Reset trail";
    go(step);
    nextBtn.focus({preventScroll:true});
    ctx.store.set("guide","shown");
  }
  function close(done=true) {
    if(!isOpen) return;
    serial++;
    if(done) ctx.store.set("guide","done");
    root.classList.remove("is-open");
    root.hidden=true;
    document.documentElement.classList.remove("has-guide");
    ctx.tags?.clear();
    preview(origin.brands);
    ctx.turn.show(origin.page,{instant:true,via:"guide"});
    ctx.feature(origin.feature);
    for (const [id,y] of origin.scrolls) ctx.pageEl(id).scrollTop=y;
    background.forEach(e=>e.inert=false);
    isOpen=false;
    const target=returnFocus?.isConnected && returnFocus!==document.body ? returnFocus : document.querySelector(".bar__help");
    target.focus({preventScroll:true});
    ctx.chrome.wake();
  }
  nextBtn.addEventListener("click", () => (index >= steps.length - 1 ? close(true) : go(index + 1)));
  skipBtn.addEventListener("click", () => close(true));
  root.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "ArrowRight") { e.preventDefault(); index >= steps.length - 1 ? close(true) : go(index + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
    else if (e.key === "Tab") {
      const f = [skipBtn, nextBtn];
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  function act(name) {
    const t = steps[index]?.target === name && targetOf(name);
    if (!t) return false;
    close(true); t.click(); return true;
  }
  let down = null;
  root.addEventListener("pointerdown", (e) => { down = e.pointerType !== "mouse" && e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
  root.addEventListener("pointercancel", () => { down = null; });
  root.addEventListener("pointerup", (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (dx < -36 && Math.abs(dx) > Math.abs(dy) * 1.2) act("turn");
  });
  root.addEventListener("click", (e) => {
    if (card.contains(e.target)) return;
    e.preventDefault();
    const r = spot.getBoundingClientRect(), on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!(on && (act("turn") || act("contents")))) nextBtn.focus({ preventScroll: true });
  });
  addEventListener("resize", () => position());
  ctx.bus.on("view", () => isOpen && setTimeout(position, 60));
  let timer;
  function cancel(){ clearTimeout(timer); }
  for (const type of ["pointerdown","keydown","wheel"]) addEventListener(type,cancel,{once:true,passive:true,capture:true});
  ctx.bus.on("route", ({route,cause}) => {
    cancel();
    if (cause!=="start" || route.kind!=="page" || route.page!=="01" || route.hash || ctx.store.get("guide")) return;
    const test = key => {try { window[key].setItem("dot-final:storage","1"); window[key].removeItem("dot-final:storage"); return true; } catch {return false;}};
    if(!test("localStorage") && !test("sessionStorage")) return;
    timer = setTimeout(()=>{
      if(!isOpen && !ctx.store.get("guide") && ctx.router.current===route && !document.querySelector("dialog[open]")) open();
    },900);
  });
  return { open, close, get isOpen() { return isOpen; } };
}
