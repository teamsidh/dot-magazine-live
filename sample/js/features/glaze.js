
export function init(ctx) {
  const fig = ctx.pageEl("10").querySelector(".facade__art"), frame = fig.querySelector(".pic__frame");
  const glaze = Object.assign(document.createElement("span"), { className: "glaze", ariaHidden: "true", innerHTML: "<i></i>" });
  frame.append(glaze);
  const light = glaze.firstChild, img = fig.querySelector("img");
  const here = () => ctx.turn?.current.pages.includes("10");
  const at = (x, y) => { const { width: w, height: h } = glaze.getBoundingClientRect(); return `translate(${x * w}px,${y * h}px)`; };
  let slide = null, done = false;
  async function pass() {
    if (done || ctx.reducedMotion() || document.hidden) return;
    done = true; fig.classList.add("is-lit");
    try { await img.decode(); } catch {}
    if (here()) {
      slide = light.animate([
        { transform: at(.12, .3), opacity: 0 }, { transform: at(.4, .42), opacity: 1, offset: .36 },
        { transform: at(.66, .56), opacity: .9, offset: .72 }, { transform: at(.95, .72), opacity: 0 }],
      { duration: 1500, easing: "cubic-bezier(.4,.1,.3,1)" });
      await slide.finished.catch(() => {});
    } else done = false;
    slide = null; fig.classList.remove("is-lit");
  }
  ctx.bus.on("turned", ({ pages }) => { if (pages.includes("10")) pass(); else slide?.cancel(); });
  if (here() && ctx.pageEl("10").dataset.state === "current") pass();
  fig.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || ctx.reducedMotion()) return;
    slide?.cancel();
    const r = glaze.getBoundingClientRect(), dark = light.style.opacity !== "1";
    light.style.transition = dark ? "opacity .5s" : "transform .45s cubic-bezier(.2,.7,.2,1),opacity .5s";
    light.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px)`;
    light.style.opacity = 1;
  });
  fig.addEventListener("pointerleave", () => { light.style.transition = "opacity .9s"; light.style.opacity = 0; });
}
