
export function init(ctx) {
  const page = ctx.pageEl("09");
  const index = page?.querySelector('[data-ui="pictures"]');
  if (!index) return;
  const spread = index.closest(".pictures"), all = page.querySelector(".pictures__all"), models = [...page.querySelectorAll(".model")];
  const studio = () => ctx.prepare({ page: "09" }).then(() => ctx.cardStudio);
  const words = all.textContent;
  function showAll(yes) {
    spread.classList.toggle("is-all", yes);
    all.setAttribute("aria-expanded", String(yes));
    all.textContent = yes ? "Only four pictures" : words;
    ctx.chrome?.ground();
  }
  all.addEventListener("click", () => {
    const yes = !spread.classList.contains("is-all");
    showAll(yes); ctx.feature?.("14");
    if (!matchMedia("(min-width: 1100px)").matches) {
      const top = yes ? all.getBoundingClientRect().top - parseFloat(getComputedStyle(page).scrollPaddingTop) : -page.scrollTop;
      page.scrollBy({ top, behavior: ctx.reducedMotion() ? "instant" : "smooth" });
    }
  });
  ctx.showIndex = () => showAll(true);
  const mark = (pic) => { for (const m of models) m.setAttribute("aria-pressed", String(m.dataset.pic === pic)); };
  ctx.bus.on("card", ({ pic }) => mark(pic));
  for (const m of models) m.addEventListener("click", () => {
    const on = m.getAttribute("aria-pressed") === "true";
    studio().then((s) => s.place(on ? null : m.dataset.pic, m.querySelector("img")));
    ctx.feature?.("14");
  });
  const filters = page.querySelector(".index__chips");
  filters.addEventListener("click", e => {
    const button = e.target.closest(".index__chip");
    if (!button) return;
    for (const item of filters.children) item.setAttribute("aria-pressed", String(item === button));
    for (const section of index.children) section.hidden = !!button.dataset.group && section.dataset.group !== button.dataset.group;
    ctx.feature?.("14");
    ctx.chrome?.ground();
  });
  index.addEventListener("click", e => {
    const link = e.target.closest(".index__item"), home = link && ctx.picture(link.dataset.pic).home;
    if (home && home !== "09" && !(e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
      e.preventDefault();
      ctx.router.go({ kind:"picture", pic:link.dataset.pic, page:home, trigger:link, context:"09" });
    }
    const card = e.target.closest(".index__card");
    if (card) {
      const item = card.closest("li").querySelector(".index__item");
      studio().then((s) => s.picture(item.dataset.pic, item.querySelector("img")));
    }
  });
  page.querySelector(".pictures__jump").addEventListener("click", () => studio().then((s) => s.focus()));
}
