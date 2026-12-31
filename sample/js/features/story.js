
const DUR = 5000, WORD = 330;
export function init(ctx) {
  const { markup, issue } = ctx;
  const { esc } = markup;
  const scenes = page => ctx.page(page).scenes || ctx.page(page).stack;
  let slides = [], end = 0;
  const stay = () => slides[i].title ? WORD * ctx.page(route.page).story.split(/\s+/).length : DUR;
  let i = 0, route, opener, elapsed = 0, last = 0, raf = 0, paused = true;
  let down, timer;
  const el = document.createElement("div");
  el.className = "story";
  el.hidden = true;
  el.tabIndex = -1;
  el.setAttribute("role","dialog");
  el.setAttribute("aria-modal","true");
  el.innerHTML = `<div class="story__col">
    <div class="story__progress" aria-hidden="true"></div>
    <header class="story__top"><p class="story__label" aria-live="polite" aria-atomic="true"></p>
      <button type="button" class="story__close" aria-label="Close Story">Close <span aria-hidden="true">×</span></button></header>
    <div class="story__stage"></div>
    <footer class="story__nav">
      <button class="story__prev" type="button">← Prev</button>
      <button class="story__pause" type="button">Pause</button>
      <button class="story__next" type="button">Next →</button>
    </footer>
  </div>`;
  document.getElementById("overlays").append(el);
  const $ = q => el.querySelector(q);
  const stage = $(".story__stage"), label = $(".story__label");
  const prev = $(".story__prev"), next = $(".story__next"), toggle = $(".story__pause");
  let segs = [];
  function tell(page) {
    if (slides === scenes(page)) return;
    slides = scenes(page); end = slides.length - 1;
    el.setAttribute("aria-label","Read as Story · "+(ctx.page(page).ask || ctx.page(page).title));
    $(".story__progress").innerHTML = slides.map(()=>'<span class="story__seg"><i></i></span>').join("");
    segs = [...el.querySelectorAll(".story__seg i")];
  }
  const inert = off => {
    for (const id of ["issue","bar","reach"]) document.getElementById(id).inert = off;
  };
  function tick(now) {
    if (paused || !route) return;
    elapsed += now-(last || now); last = now;
    segs[i].style.transform = "scaleX("+Math.min(1,elapsed/stay())+")";
    if (elapsed >= stay()) go(i+1);
    else raf = requestAnimationFrame(tick);
  }
  function pause(value, explicit = false) {
    paused = value || i === end;
    cancelAnimationFrame(raf);
    toggle.textContent = paused ? "Play" : "Pause";
    toggle.disabled = i === end;
    const loop = stage.querySelector("[data-video]");
    if (loop) {
      loop.toggleAttribute("data-manual", paused);
      if (paused) ctx.media.pause(loop);
      else if (explicit) ctx.media.play(loop,true);
    }
    if (!paused) { last = 0; raf = requestAnimationFrame(tick); }
  }
  const EO = "cubic-bezier(.16,1,.3,1)";
  let fading = null;
  const fadeIn = (node) => { if (!ctx.reducedMotion() && node?.animate) node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EO }); };
  function go(n, { quiet = false } = {}) {
    if (n > end || n < 0) return;
    const s = slides[n], p = s.pic && ctx.picture(s.pic);
    ctx.media.pauseAll(stage);
    const hadFocus = stage.contains(document.activeElement);
    i = n; elapsed = 0;
    el.classList.toggle("tone-ink",!!s.cta);
    el.classList.toggle("tone-paper",!s.cta);
    label.textContent = "Sample · Story "+(i+1)+" / "+slides.length;
    prev.disabled = i === 0;
    next.textContent = i === end ? "End ×" : "Next →";
    if (p) {
      const note = s.reveal ? '<p>Plans and sections can come from <span class="ph">Your studio</span>.</p>' : "";
      stage.innerHTML = `<div class="story__slide"><div class="story__media">
        ${markup.pic(s.pic,{nolink:true,nocap:true,eager:true,sizes:"(min-width:900px) 62vw, 100vw"})}
        </div><div class="story__cap">
        <p class="kicker">${esc(s.role)}</p>
        <h2 class="display">${esc(p.label)}<span class="stop">.</span></h2>
        <p>${esc(p.caption)}</p>${note}
        <p class="story__credit"><span>${esc(p.credit || issue.credit)}</span>${markup.card(s.pic)}</p>
        <div class="story__actions"><button class="btn btn--solid story__closer" type="button">Look closer</button>
          <button class="btn story__share" type="button">Share picture</button></div>
        </div></div>`;
      const fig = $(".story__media .pic");
      fig.removeAttribute("data-develop");
      fig.classList.add("is-developed");
      fig.querySelector(".pic__tags")?.remove();
      fig.style.setProperty("--ar", ctx.manifest[s.pic].w / ctx.manifest[s.pic].h);
      $(".story__closer").addEventListener("click", e => {
        pause(true);
        ctx.loupe.peek(s.pic,e.currentTarget,() => pause(true));
      });
      $(".story__share").addEventListener("click", () => {
        pause(true);
        ctx.share.open({kind:"picture",id:s.pic});
      });
    } else if (s.title) {
      const { ask, story } = ctx.page(route.page), text = `<div class="story__text"><p><b>Sample text</b></p>${story.split("\n").map((t) => `<p>${esc(t)}</p>`).join("")}</div>`;
      if (ask) {
        stage.innerHTML = `<div class="story__page">
          <div class="story__beside">${markup.pic(s.beside,{nolink:true,nocap:true,eager:true,sizes:"(min-width:900px) 60vw, 160vw"}).replace(/<source media="\(max-width[^>]*>/, "")}</div>
          <div class="story__words"><p class="kicker">${esc(s.role)}</p>
          <h2 class="display">${esc(ask.slice(0,-1))}<span class="stop">?</span></h2>${text}
          <p class="story__credit"><span>${esc(issue.credit)}</span>${markup.card(s.beside)}</p></div>
        </div>`;
        stage.querySelector(".pic__tags")?.remove();
        stage.querySelector(".pic").classList.add("is-developed");
      } else stage.innerHTML = `<div class="story__inner story__inner--text">
        <p class="kicker">The architect’s feature</p>
        <h2 class="display">Take a seat<span class="stop">.</span></h2>
        ${text}
        <p>Words and pictures: <span class="ph">${esc(ctx.studio || "Your studio")}</span></p>
        <p class="story__credit">Illustrations of imagined buildings, generated for DOT.</p>
      </div>`;
    } else {
      stage.innerHTML = `<div class="story__inner">
        <p class="kicker">For architects and studios</p>
        <h2 class="display">${esc(s.line.slice(0,-1))}<span class="stop">.</span></h2>
        <a class="btn btn--orange" href="${ctx.href("link","featured")}">Get featured</a>
        <span>On the DOT. website</span>
      </div>`;
    }
    $(".make-card")?.addEventListener("click", () => pause(true));
    if (!quiet) fadeIn(stage.firstElementChild);
    segs.forEach((node,k) => node.style.transform = k < i || (k === i && (paused || i === end)) ? "scaleX(1)" : "scaleX(0)");
    stage.scrollTop = 0;
    pause(paused);
    if (hadFocus || document.activeElement.disabled || document.activeElement === document.body) el.focus({preventScroll:true});
  }
  const leave = () => { if (route) ctx.router.back({kind:"page",page:route.page}); };
  $(".story__close").addEventListener("click",leave);
  prev.addEventListener("click",()=>go(i-1));
  const onward = () => i === end ? leave() : go(i+1);
  next.addEventListener("click",onward);
  toggle.addEventListener("click",()=>pause(!paused,true));
  stage.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button || e.target.closest("a,button")) return;
    down = {x:e.clientX,y:e.clientY,held:false,paused};
    timer = setTimeout(() => { if (down) { down.held=true; pause(true); } },260);
  });
  function release() {
    clearTimeout(timer);
    if (down?.held && !down.paused && route && !el.inert) pause(false,true);
    down = null;
  }
  stage.addEventListener("pointerup",e => {
    if (!down) return;
    const {x,y,held} = down;
    release();
    if (e.clientY-y > 80 && Math.abs(x-e.clientX)<60) return leave();
    if (held || Math.hypot(e.clientX-x,e.clientY-y)>18) return;
    const rect = stage.getBoundingClientRect();
    go(i + (x < rect.x + rect.width/3 ? -1 : 1));
  });
  for (const t of ["pointerleave","pointercancel"]) stage.addEventListener(t,release);
  let swipe = null;
  const give = dx => {
    if (ctx.reducedMotion()) return;
    stage.style.transform = dx ? "translateX("+Math.max(-16,Math.min(16,dx*.2))+"px)" : "";
    stage.style.opacity = dx ? String(Math.max(.4,1-Math.abs(dx)/240)) : "";
  };
  el.addEventListener("pointerdown",e => {
    if (swipe) { give(0); swipe = null; return; }
    if (e.pointerType !== "mouse" && e.isPrimary) swipe = {x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  el.addEventListener("pointermove",e => {
    if (swipe?.id !== e.pointerId) return;
    const dx = e.clientX-swipe.x, dy = e.clientY-swipe.y;
    give(Math.abs(dx)>10 && Math.abs(dx)>Math.abs(dy)*1.2 ? dx : 0);
  });
  el.addEventListener("pointerup",e => {
    if (swipe?.id !== e.pointerId) return;
    const dx = e.clientX-swipe.x, dy = e.clientY-swipe.y;
    swipe = null; give(0);
    if (route && Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.2) dx < 0 ? onward() : go(i-1);
  });
  el.addEventListener("pointercancel",() => { if (swipe) { swipe = null; give(0); } });
  el.addEventListener("keydown",e => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.defaultPrevented) return;
    if (e.key === "Escape") leave();
    else if (e.key === "ArrowRight") go(i+1);
    else if (e.key === "ArrowLeft") go(i-1);
    else if (["p","k"," "].includes(e.key) && (e.key !== " " || !e.target.closest("button,a"))) pause(!paused,true);
    else if (e.key === "Tab") {
      const nodes = [...el.querySelectorAll("a[href],button:enabled")].filter(n=>n.offsetWidth);
      if (e.shiftKey && [el,nodes[0]].includes(document.activeElement)) nodes.at(-1).focus();
      else if (!e.shiftKey && document.activeElement === nodes.at(-1)) nodes[0].focus();
      else return;
    } else return;
    e.preventDefault();
  });
  document.addEventListener("visibilitychange",()=>{if (route && document.hidden) pause(true);});
  matchMedia("(prefers-reduced-motion:reduce)").addEventListener("change",()=>{if (route && ctx.reducedMotion()) pause(true);});
  ctx.overlays.register("story",{
    open(r) {
      opener = document.activeElement;
      route = r;
      tell(r.page);
      fading?.cancel(); fading = null;
      el.inert = false;
      el.hidden = false;
      el.classList.add("is-open");
      inert(true);
      ctx.bus.emit("overlay",{kind:"story",open:true});
      document.documentElement.classList.add("has-overlay");
      paused = !!r.place || ctx.reducedMotion() || !history.state?.dot;
      go(r.place ? r.place.i : 0, { quiet: true });
      fadeIn(el);
      el.focus({preventScroll:true});
      if (r.place) {
        stage.scrollTop = r.place.scroll;
        if (r.place.card) $(".make-card").focus({preventScroll:true});
      }
    },
    place: link => ({i, scroll:stage.scrollTop, card:!!link && stage.contains(link)}),
    close() {
      route = null;
      release();
      pause(true);
      ctx.media.pauseAll(el);
      el.classList.remove("is-open");
      const gone = () => { if (route) return; el.hidden = true; stage.replaceChildren(); };
      if (ctx.reducedMotion() || !el.animate) gone();
      else {
        el.inert = true;
        const out = fading = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "cubic-bezier(.7,0,.84,0)", fill: "forwards" });
        out.finished.then(() => { if (fading === out) fading = null; el.inert = false; gone(); out.cancel(); }, () => { el.inert = false; });
      }
      inert(false);
      document.documentElement.classList.remove("has-overlay");
      ctx.bus.emit("overlay",{kind:"story",open:false});
      opener?.focus({preventScroll:true});
    }
  });
}
