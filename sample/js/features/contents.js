
export function init(ctx) {
  const page = ctx.pageEl("02"), tower = page.querySelector(".plan__tower");
  const entries = [...page.querySelectorAll(".entry")];
  const rest = entries.find((el) => el.querySelector('[data-feature="03"]'));
  const move = (win) => {
    ["--cx", "--cy", "--r"].forEach((k, i) => tower.style.setProperty(k, win[i]));
    tower.classList.toggle("is-away", win.join(" ") !== rest.dataset.window);
  };
  function light(el) {
    entries.forEach((x) => x.classList.toggle("is-lit", x === el));
    move(el.dataset.window.split(" "));
  }
  light(rest);
  let asked = null;
  for (const el of entries) {
    el.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") { light(el); asked = el; } });
    el.addEventListener("focusin", () => { if (el.querySelector(":focus-visible")) light(el); });
    el.addEventListener("click", (e) => {
      const lit = el.classList.contains("is-lit");
      if (e.target.closest(".callout__n") && asked !== el && !(lit && ctx.reducedMotion())) {
        e.preventDefault(); e.stopPropagation(); light(el); asked = el;
        if (!ctx.reducedMotion()) el.querySelector(".entry__page").animate([{ translate: "0" }, { translate: "10px" }, { translate: "0" }, { translate: "5px" }, { translate: "0" }],
          { duration: 620, delay: lit ? 0 : 160, easing: "ease-in-out", pseudoElement: "::after" });
        const over = el.querySelector("ul").getBoundingClientRect().bottom - document.getElementById("reach").getBoundingClientRect().top + 8;
        if (over > 0) page.scrollBy({ top: over, behavior: ctx.reducedMotion() ? "instant" : "smooth" });
      } else light(el);
    });
  }
  let fresh = !ctx.reducedMotion() && ctx.router?.current?.page !== "02";
  const sun = entries.find((el) => el.querySelector('[data-feature="02"]')).dataset.window.split(" ");
  ctx.bus.on("view", ({ pages, cold }) => { if (fresh && !cold && pages.includes("02")) move(sun); });
  ctx.bus.on("turned", ({ pages }) => { asked = null; if (fresh && pages.includes("02")) { fresh = false; light(rest); } });
}
