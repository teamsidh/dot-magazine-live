
export function init(ctx) {
  const page = ctx.pageEl("09");
  const index = page?.querySelector('[data-ui="pictures"]');
  if (!index) return;
  const studio = () => ctx.prepare({ page: "09" }).then(() => ctx.cardStudio);
  const filters = page.querySelector(".index__chips");
  filters.addEventListener("click", e => {
    const button = e.target.closest(".index__chip");
    if (!button) return;
    for (const item of filters.children) item.setAttribute("aria-pressed", String(item === button));
    for (const section of index.children) {
      section.hidden = !!button.dataset.group && section.dataset.group !== button.dataset.group;
    }
    ctx.feature?.("14");
  });
  index.addEventListener("click", e => {
    const more = e.target.closest(".index__more");
    if (more) {
      const group = more.closest("section");
      const count = group.querySelectorAll("li").length;
      const expanded = group.classList.toggle("is-expanded");
      more.setAttribute("aria-expanded", String(expanded));
      more.firstChild.textContent = expanded ? "See less" : "See all " + count;
      ctx.feature?.("14");
    }
    const card = e.target.closest(".index__card");
    if (card) {
      const item = card.closest("li").querySelector(".index__item");
      studio().then((s) => s.picture(item.dataset.pic, item.querySelector("img")));
    }
  });
  page.querySelector(".pictures__jump").addEventListener("click", () => studio().then((s) => s.focus()));
}
