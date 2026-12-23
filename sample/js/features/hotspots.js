
export function init(ctx) {
  const page = ctx.pageEl("04"), frame = page.querySelector("[data-reveal] .pic__frame");
  const points = ctx.page("04").hotspots;
  const layer = document.createElement("div");
  layer.className = "hotspots";
  layer.innerHTML = points.map(h =>
    `<a class="hotspot" href="${ctx.href("pic",h.pic)}" data-pic="${h.pic}" style="--x:${h.x};--y:${h.y}" >
      <span class="hotspot__n">${h.n}</span> <span class="hotspot__label">${ctx.markup.esc(h.label)}</span></a>`).join("");
  frame.append(layer);
  const anchors = [...layer.querySelectorAll("a")];
  const links = [...page.querySelectorAll(".hotspots-list a")];
  for (const [i,h] of points.entries()) {
    for (const item of [anchors[i],links[i]]) item.addEventListener("click", e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      ctx.feature?.("07");
      anchors.forEach((a,j) => a.classList.toggle("is-active",i===j));
      ctx.loupe.peek(h.pic,item,() => {
        item.focus({preventScroll:true});
        ctx.feature?.("07");
      });
    });
  }
}
