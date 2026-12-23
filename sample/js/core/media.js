
export function init(ctx) {
  const done = new WeakSet(), wired = new WeakSet(), wanted = new WeakMap();
  const inView = new WeakMap();
  let atRest = true;
  ctx.bus.on("route",({cause})=>{atRest = cause === "start";});
  const DEVELOP_MS = 700;
  const primed = new Set();
  const layers = new Set();
  function prepare(fig) {
    if (done.has(fig) || fig.classList.contains("is-developed")) return;
    if (ctx.reducedMotion()) { fig.classList.add("is-developed"); done.add(fig); return; }
    const frame = fig.querySelector(".pic__frame");
    if (frame && fig.dataset.ht && !frame.style.backgroundImage) frame.style.backgroundImage = `url("${fig.dataset.ht}")`;
  }
  function finishDevelop(fig) {
    primed.delete(fig);
    fig.classList.remove("is-developing"); fig.classList.add("is-developed"); done.add(fig);
    fig.style.removeProperty("--r");
    const frame = fig.querySelector(".pic__frame"); if (frame) frame.style.backgroundImage = "";
  }
  function prime(fig) {
    if (done.has(fig) || primed.has(fig) || fig.classList.contains("is-developed") || ctx.reducedMotion()) return;
    prepare(fig);
    fig.style.setProperty("--r", "0%");
    fig.classList.add("is-developing");
    primed.add(fig);
  }
  const halfInView = (fig) => {
    const r = fig.querySelector(".pic__frame")?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return false;
    const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)), h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    return (w * h) / (r.width * r.height) >= 0.5;
  };
  async function develop(fig) {
    if (done.has(fig)) return;
    done.add(fig);
    if (ctx.reducedMotion() || !ctx.router.current || (fig.closest(".page") && (ctx.router.current.kind !== "page" || !primed.has(fig) || !halfInView(fig)))) return finishDevelop(fig);
    prepare(fig);
    const img = fig.querySelector(".pic__img");
    try {
      if (img) {
        if (img.loading === "lazy") img.loading = "eager";
        await Promise.race([img.decode(), new Promise((_, no) => setTimeout(() => no(new Error("slow")), 4000))]);
      }
    } catch { return finishDevelop(fig); }
    const sun = ctx.picture(fig.dataset.pic)?.sun;
    if (sun) { fig.style.setProperty("--sx", `${sun[0] * 100}%`); fig.style.setProperty("--sy", `${sun[1] * 100}%`); }
    fig.classList.add("is-developing");
    const dur = DEVELOP_MS, t0 = performance.now();
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    await new Promise((res) => {
      const tick = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        fig.style.setProperty("--r", `${(ease(t) * 150).toFixed(2)}%`);
        if (t < 1) requestAnimationFrame(tick); else res();
      };
      requestAnimationFrame(tick);
    });
    finishDevelop(fig);
  }
  const pageOf = (fig) => fig.closest(".page");
  const live = (fig) => {
    const p = pageOf(fig);
    if (document.hidden || fig.closest("[inert], [hidden]") || document.querySelector("dialog[open]") && !fig.closest("dialog[open]")) return false;
    if (p) return p.dataset.state === "current" && !layers.size && !ctx.guide?.isOpen;
    return fig.isConnected && !fig.closest("[inert]");
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) { inView.set(e.target, e.isIntersecting && e.intersectionRatio >= 0.35); evaluate(e.target); }
  }, { threshold: 0.35 });
  function wireLoop(fig) {
    if (wired.has(fig)) return; wired.add(fig);
    const frame = fig.querySelector(".pic__frame"); if (!frame) return;
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "pic__loop";
    btn.setAttribute("aria-label", "Play the loop"); btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = `<span class="pic__loop-icon" aria-hidden="true"></span><span class="pic__loop-text">Loop</span>`;
    btn.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      const v = fig.querySelector("video.pic__video");
      if (v && !v.paused) { wanted.set(fig, false); pause(fig); } else { wanted.set(fig, true); play(fig, true); }
    });
    frame.append(btn);
    io.observe(fig);
  }
  function videoFor(fig) {
    let v = fig.querySelector("video.pic__video");
    if (v) return v;
    const img = fig.querySelector(".pic__img");
    v = document.createElement("video");
    v.className = "pic__video"; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
    v.preload = "none"; v.disablePictureInPicture = true;
    if (img) v.poster = img.currentSrc || img.src;
    v.src = fig.dataset.video;
    v.addEventListener("playing", () => fig.classList.add("is-playing"));
    v.addEventListener("pause", () => fig.classList.remove("is-playing"));
    v.addEventListener("error", () => fig.classList.add("is-loop-failed"));
    (fig.querySelector(".pic__open") || fig.querySelector(".pic__frame")).append(v);
    return v;
  }
  function setBtn(fig, playing) {
    const b = fig.querySelector(".pic__loop"); if (!b) return;
    b.setAttribute("aria-pressed", String(playing));
    b.setAttribute("aria-label", playing ? "Pause the loop" : "Play the loop");
  }
  function play(fig, byUser = false) {
    if (!fig?.dataset.video) return;
    if (!live(fig)) return;
    if (!byUser && (atRest || ctx.reducedMotion() || fig.hasAttribute("data-manual") || !inView.get(fig) || wanted.get(fig) === false)) return;
    if (byUser) wanted.set(fig, true);
    const v = videoFor(fig);
    setBtn(fig, true);
    v.play().catch(() => setBtn(fig, false));
  }
  function pause(fig) {
    const v = fig?.querySelector("video.pic__video");
    if (v && !v.paused) v.pause();
    setBtn(fig, false);
  }
  function pauseAll(root = document) { for (const f of root.querySelectorAll(".pic[data-video]")) pause(f); }
  function evaluate(fig) {
    if (live(fig) && inView.get(fig)) play(fig); else pause(fig);
  }
  function scan(root) {
    if (!(root instanceof Element) && root !== document) return;
    const figs = root.matches?.(".pic") ? [root] : [];
    figs.push(...root.querySelectorAll(".pic"));
    for (const fig of figs) {
      if (fig.dataset.video) wireLoop(fig);
      if (fig.hasAttribute("data-develop") && !pageOf(fig)) develop(fig);
    }
  }
  scan(document);
  new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n); })
    .observe(document.body, { childList: true, subtree: true });
  const figsOf = (pages, sel) => pages.map((id) => ctx.pageEl(id)).filter(Boolean).flatMap((el) => [...el.querySelectorAll(sel)]);
  ctx.bus.on("view", ({ pages, turn, cold }) => {
    for (const fig of figsOf(pages, ".pic[data-develop]")) { if (turn && !cold) prime(fig); else finishDevelop(fig); }
    for (const fig of document.querySelectorAll(".page .pic[data-video]")) if (!pages.includes(pageOf(fig)?.dataset.page)) evaluate(fig);
  });
  ctx.bus.on("beneath", ({ pages }) => { for (const fig of figsOf(pages, ".pic[data-develop]")) prime(fig); });
  ctx.bus.on("turned", ({ pages, cold }) => {
    if (!cold) atRest = false;
    for (const fig of figsOf(pages, ".pic[data-develop]")) { if (cold) finishDevelop(fig); else develop(fig); }
    for (const fig of document.querySelectorAll(".page .pic[data-video]")) evaluate(fig);
  });
  ctx.bus.on("overlay", ({ kind, open }) => { if (open) layers.add(kind); else layers.delete(kind); });
  ctx.bus.on("overlay", () => setTimeout(() => { for (const fig of document.querySelectorAll(".pic[data-video]")) evaluate(fig); }, 0));
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseAll(); else for (const f of document.querySelectorAll(".pic[data-video]")) evaluate(f); });
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => { if(ctx.reducedMotion()) pauseAll(); });
  new MutationObserver(() => {
    for (const f of document.querySelectorAll(".pic[data-video]")) evaluate(f);
  }).observe(document.body,{attributes:true,subtree:true,attributeFilter:["open","inert","hidden"]});
  return { develop, play, pause, pauseAll };
}
