const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ICON = {
  contents: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4.5h9.5M8 10h9.5M8 15.5h6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><g fill="currentColor"><circle cx="3.6" cy="4.5" r="1.7"/><circle cx="3.6" cy="10" r="1.7"/><circle cx="3.6" cy="15.5" r="1.7"/></g></svg>`,
  share: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 13V3M6 6.5 10 2.5l4 4M4 10.5V17h12v-6.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  close: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  more: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><g fill="currentColor"><circle cx="3.5" cy="10" r="1.9"/><circle cx="10" cy="10" r="1.9"/><circle cx="16.5" cy="10" r="1.9"/></g></svg>`,
  full: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  arrow: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
export function finishHTML(markup, issue) {
  const f = issue.finish;
  const shown = ["plan", "12", "14", "11"].map((n) => n === "plan" ? markup.href("pic", "library-plan") : markup.featureHref(n));
  const offers = f.offers.map((o, i) => `<li class="finish__offer"><span class="finish__n">${String(i + 1).padStart(2, "0")}</span><a class="finish__t" href="${shown[i]}">${esc(o)} ↗</a></li>`).join("");
  const doors = f.actions.map((a) => {
    const img = markup.img(a.pic, { sizes: "(min-width: 1100px) 22vw, (min-width: 700px) 40vw, 44vw", alt: "" });
    return `<a class="door door--${esc(a.id)}" href="${markup.href("link", a.id)}">` +
      `<span class="door__art">${img}</span>` +
      `<span class="door__for label">${esc(a.for)}</span>` +
      `<span class="door__label h2">${esc(a.label)}</span><span class="door__sample">On the DOT. website</span>` +
      `<span class="door__go" aria-hidden="true">${ICON.arrow}</span></a>`;
  }).join("");
  return `<section class="finish tone-paper" id="finish" role="dialog" aria-modal="true" aria-labelledby="finish-title" data-finish>
<div class="finish__sheet">
  <a class="finish__close" href="${markup.href("page", "10")}" aria-label="Close, back to The Façade">${ICON.close}</a>
  <header class="finish__head">
    <p class="kicker">${esc(issue.edition)}</p>
    <h2 class="finish__title display" id="finish-title" tabindex="-1">${esc(f.title)}&#8288;<span class="stop">.</span></h2>
    <p class="finish__lede lede">${esc(f.lede)}</p>
  </header>
  <div class="finish__doors">${doors}<a class="finish__tell" href="${markup.href("link", "ask")}">Get your free copy</a></div>
  <ol class="finish__offers">${offers}</ol>
  <footer class="finish__foot">
    <button class="btn" type="button" data-action="share-issue">${ICON.share}<span>Share the sample</span></button>
    <a class="btn btn--ghost" href="${markup.href("page", "01")}">Back to the cover</a>
  </footer>
</div>
</section>`;
}
export function init(ctx) {
  const { issue, store, bus, markup } = ctx;
  const rootStyle = getComputedStyle(document.documentElement), themeOf = {};
  for (const t of ["paper", "ink", "terracotta", "cobalt"]) themeOf[t] = rootStyle.getPropertyValue("--" + t).trim();
  const doc = document.documentElement;
  const bar = document.getElementById("bar");
  const reach = document.getElementById("reach");
  const total = String(issue.pages.length).padStart(2, "0");
  bar.innerHTML = `
    <div class="bar__side">
      <a class="bar__logo" href="${ctx.href("page", "01")}" aria-label="DOT. Magazine, back to the cover"><span class="bar__mark" style="--logo:url('${ctx.url("assets/logo/dot-logo.svg")}');--logo-light:url('${ctx.url("assets/logo/dot-logo-light.svg")}')"></span></a>
      <span class="bar__edition">Sample</span>
      <a class="bar__home" href="${ctx.href("link", "landing")}" aria-label="Back to the DOT. website">${ICON.arrow}<span class="bar__home-dot">DOT. website</span><span class="bar__home-short">Website</span></a>
    </div>
    <div class="bar__side bar__tools">
      <button class="brands" type="button" role="switch" aria-checked="false" data-brands data-guide="brands" title="Show the products in each picture">
        <span class="brands__label">Brands</span><span class="switch" aria-hidden="true"></span></button>
      <button class="bar__btn bar__contents" type="button" data-guide="contents" aria-haspopup="dialog" aria-label="Contents">${ICON.contents}<span class="bar__btn-text">Contents</span></button>
      <button class="bar__btn bar__full" type="button" aria-label="Full screen"></button>
      <button class="bar__btn bar__help" type="button" aria-label="How to read" title="How to read" data-action="guide" aria-haspopup="dialog">?</button>
      <button class="bar__btn bar__share" type="button" data-guide="share" aria-label="Share this page">${ICON.share}<span class="bar__btn-text">Share</span></button>
      <button class="bar__btn bar__more" type="button" aria-label="More" aria-haspopup="dialog" aria-expanded="false">${ICON.more}</button>
    </div>`;
  reach.innerHTML = `
    <button class="reach__line reach__side" type="button"><strong></strong> <span></span><span class="vh">. Show it on this page</span></button>
    <div class="reach__turns reach__side">
      <button class="reach__prev" type="button" aria-label="Back">${ICON.arrow}<span>Back</span></button>
      <button class="reach__folio" type="button" aria-label="Contents"><span class="folio"></span></button>
      <button class="reach__next" type="button" data-guide="turn" aria-label="Next page"><span class="reach__hint" aria-hidden="true"></span><span class="full-stop" aria-hidden="true">${ICON.arrow}</span></button>
    </div>`;
  const live = document.createElement("p");
  live.className = "toast"; live.setAttribute("role", "status"); live.setAttribute("aria-live", "polite");
  document.body.append(live);
  let toastT;
  const toast = (text) => {
    live.textContent = text; live.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(() => live.classList.remove("is-on"), 2600);
  };
  const measure = document.createElement("span");
  measure.style.cssText="position:fixed;width:1rem;height:1px;top:0;visibility:hidden;pointer-events:none";
  document.body.append(measure);
  function fitRails() {
    const large = measure.offsetWidth>19;
    if (large !== doc.classList.contains("large")) { doc.classList.toggle("large",large); ctx.chrome?.ground(); }
    if (doc.classList.contains("is-immersive")) return;
    const bottom = reach.offsetHeight - parseFloat(getComputedStyle(reach).paddingBottom);
    const top = bar.offsetHeight - parseFloat(getComputedStyle(bar).paddingTop);
    if (bottom>0) doc.style.setProperty("--reach",bottom+"px");
    if (top>0) doc.style.setProperty("--bar",top+"px");
  }
  const observer = new ResizeObserver(fitRails);
  for (const node of [bar,reach,measure]) observer.observe(node);
  const sw = bar.querySelector(".brands");
  const apply = (on) => { doc.dataset.brands = on ? "on" : "off"; for (const s of document.querySelectorAll("[role=switch][data-brands]")) s.setAttribute("aria-checked", String(on)); };
  const setBrands = (on, { quiet = false } = {}) => {
    store.set("brands", on ? "on" : "off"); apply(on); bus.emit("brands", { on });
    const tagged = (id) => [...ctx.pageEl(id).querySelectorAll(".pic .tag")].filter(t => t.closest(".pic").getClientRects().length);
    const here = ctx.turn.current.pages.flatMap(tagged), count = new Set(here.map(t => t.dataset.product)).size;
    const shown = here.find(t => t.closest(".ad__art") && t.getClientRects().length);
    const pages = issue.pages.map(p => p.id).filter(id => ctx.pageEl(id).querySelector(".pic .tag"));
    if (!quiet) toast(!on ? "Brands off." : shown ? `Brands on: ${ctx.product(shown.dataset.product).name}.` : count ?
      `${count} sample product${count === 1 ? "" : "s"}. ${ctx.canHover() ? "Hover over" : "Tap"} the picture${ctx.canHover() || innerWidth >= 700 ? " to see names" : ""}.` :
      `Brands on. See pages ${pages[0]} to ${pages.at(-1)}.`);
    const f = ctx.page(ctx.turn.current.pages[0]).features[0];
    if (count || f === "11") ctx.feature?.(f);
  };
  apply(store.get("brands", "off") === "on");
  sw.addEventListener("click", () => setBrands(doc.dataset.brands !== "on"));
  const shareSubject = () => {
    const r = ctx.router.current;
    return { kind: "page", page: r?.page || ctx.turn.current.pages[0] || "01" };
  };
  async function share(subject) {
    if (ctx.share?.open) return ctx.share.open(subject);
    const url = subject.kind === "issue" ? ctx.url("") : ctx.href("page", subject.page);
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else { await navigator.clipboard.writeText(url); toast("Link copied."); }
    } catch {}
  }
  bar.querySelector(".bar__share").addEventListener("click", () => share(shareSubject()));
  reach.querySelector(".reach__prev").addEventListener("click", (e) => ctx.router.askedFrom ? ctx.router.backToAsker() : ctx.turn.prev(e.detail ? { x: e.clientX, y: e.clientY } : centreOf(e.currentTarget)));
  reach.querySelector(".reach__next").addEventListener("click", (e) => ctx.turn.next(centreOf(e.currentTarget.querySelector(".full-stop"))));
  const centreOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const sheet = document.createElement("dialog");
  sheet.className = "sheet contents-sheet tone-ink";
  sheet.setAttribute("aria-labelledby", "contents-title");
  const thumbOf = (p) => p.hero || (p.groups ? p.groups[0].pics[0] : null);
  sheet.innerHTML = `
    <div class="sheet__inner">
      <header class="sheet__head">
        <div><p class="kicker sheet__kicker">${esc(issue.issueLine)}</p>
        <h2 class="sheet__title h2" id="contents-title">Ten pages<span class="stop">.</span></h2></div>
        <button class="sheet__close" type="button" aria-label="Close contents">${ICON.close}</button>
      </header>
      <ol class="pagemap">${issue.pages.map((p) => {
        const t = thumbOf(p);
        const art = t ? `<img src="${ctx.url(`assets/pics/${t}-t360.webp`)}" width="360" height="360" alt="" loading="lazy" decoding="async">`
          : `<img class="pagemap__plan" src="${ctx.url("assets/pics/tower-drawing.svg")}" width="1600" height="2001" alt="" loading="lazy" decoding="async">`;
        return `<li><a class="pagemap__item" href="${ctx.href("page", p.id)}" data-page="${p.id}"><span class="pagemap__art" style="background:var(--${p.tone})">${art}</span>` +
          `<span class="pagemap__n">${p.id}</span><span class="pagemap__title">${esc(p.title)}</span></a></li>`;
      }).join("")}</ol>
      <footer class="sheet__foot">
        <a class="btn btn--solid" href="${ctx.href("page", "02")}">Every feature · page 02</a>
        <button class="btn" type="button" data-action="guide">How to read</button>
        <a class="btn" href="${ctx.url("edition/")}">Continuous edition</a>
        <nav class="sheet__ways" aria-label="On the DOT. website"><a href="${ctx.href("link", "featured")}">Get featured</a><a href="${ctx.href("link", "brands")}">Request to join</a><a href="${ctx.href("link", "landing")}">DOT. website</a></nav>
      </footer>
    </div>`;
  document.body.append(sheet);
  const contentsBtn = bar.querySelector(".bar__contents");
  let returnFocus = null;
  function openContents() {
    if (sheet.open) return;
    returnFocus = document.activeElement;
    const cur = ctx.turn.current.pages;
    for (const a of sheet.querySelectorAll(".pagemap__item")) {
      if (cur.includes(a.dataset.page)) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    ctx.media.pauseAll(); sheet.showModal(); ctx.router.cover(closeContents); contentsBtn.setAttribute("aria-expanded", "true");
    (sheet.querySelector("[aria-current]") || sheet.querySelector(".sheet__close")).focus();
  }
  function closeContents() {
    if (!sheet.open || sheet.classList.contains("is-closing")) return;
    sheet.classList.add("is-closing");
    ctx.router.uncover();
    const done = () => { sheet.classList.remove("is-closing"); sheet.close(); };
    if (ctx.reducedMotion()) done(); else setTimeout(done, 200);
  }
  sheet.addEventListener("close", () => { contentsBtn.setAttribute("aria-expanded", "false"); if (returnFocus?.isConnected && !returnFocus.closest(".pagemap")) returnFocus.focus({ preventScroll: true }); });
  sheet.addEventListener("cancel", (e) => { e.preventDefault(); closeContents(); });
  sheet.querySelector(".sheet__close").addEventListener("click", closeContents);
  sheet.addEventListener("click", (e) => {
    const inner = sheet.querySelector(".sheet__inner").getBoundingClientRect();
    if (e.target === sheet && (e.clientY < inner.top || e.clientY > inner.bottom || e.clientX < inner.left || e.clientX > inner.right)) return closeContents();
    const a = e.target.closest("a[href]");
    if (!a) return;
    returnFocus = null; sheet.classList.remove("is-closing");
    const rel = ctx.router.relOf(a.href), r = rel == null ? null : ctx.router.parse(rel), cur = ctx.router.current;
    const elsewhere = e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
    if (r && !elsewhere && !ctx.router.same(r, cur)) { sheet.dataset.leaving = "1"; return; }
    sheet.close();
    if (!r && !elsewhere) { e.preventDefault(); ctx.router.uncover(() => location.assign(a.href)); } else ctx.router.uncover();
  });
  contentsBtn.addEventListener("click", () => (sheet.open ? closeContents() : openContents()));
  reach.querySelector(".reach__folio").addEventListener("click", openContents);
  const more = document.createElement("dialog"), moreBtn = bar.querySelector(".bar__more");
  more.className = "sheet more-sheet tone-paper";
  more.setAttribute("aria-label", "More");
  more.innerHTML = `
    <ul class="sheet__inner more">
      <li class="more__brands"><button class="more__row" type="button" role="switch" aria-checked="false" data-brands><span>Brands</span><span class="switch" aria-hidden="true"></span></button></li>
      <li><button class="more__row" type="button" data-more="full"><span>Full screen</span>${ICON.full}</button></li>
      <li><button class="more__row" type="button" data-more="share"><span>Share this page</span>${ICON.share}</button></li>
      <li><button class="more__row" type="button" data-action="guide"><span>How to read</span><span class="more__sign" aria-hidden="true">?</span></button></li>
      <li><a class="more__row more__home" href="${ctx.href("link", "landing")}"><span>DOT. website</span>${ICON.arrow}</a></li>
      <li><button class="more__row" type="button" data-more=""><span>Close</span>${ICON.close}</button></li>
    </ul>`;
  document.body.append(more);
  apply(doc.dataset.brands === "on");
  function openMore() {
    if (more.open) return;
    ctx.media.pauseAll(); more.showModal(); ctx.router.cover(closeMore); moreBtn.setAttribute("aria-expanded", "true");
  }
  function closeMore() {
    if (!more.open) return;
    more.close(); ctx.router.uncover();
  }
  moreBtn.addEventListener("click", openMore);
  more.addEventListener("close", () => moreBtn.setAttribute("aria-expanded", "false"));
  more.addEventListener("cancel", (e) => { e.preventDefault(); closeMore(); });
  more.addEventListener("click", (e) => {
    const row = e.target.closest(".more__row");
    if (row?.dataset.action || row?.href) return;
    if (row || !e.target.closest(".more")) closeMore();
    if (row?.dataset.brands !== undefined) setBrands(doc.dataset.brands !== "on");
    else if (row?.dataset.more === "full") ctx.fullscreen.enter();
    else if (row?.dataset.more === "share") share(shareSubject());
  });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-action]"); if (!a) return;
    const act = a.dataset.action;
    if (act === "guide") { e.preventDefault(); if (sheet.open) { sheet.close(); ctx.router.uncover(); } closeMore(); ctx.fullscreen?.exit(); ctx.guide?.open(0); }
    else if (act === "brands") { e.preventDefault(); setBrands(doc.dataset.brands !== "on"); }
    else if (act === "share-page") { e.preventDefault(); share(shareSubject()); }
    else if (act === "share-issue") { e.preventDefault(); share({ kind: "issue" }); }
  });
  const status = document.createElement("div");
  status.className="vh"; status.setAttribute("role","status"); document.body.append(status);
  const callout = reach.querySelector(".reach__line"), contents = ctx.pageEl("02");
  const entries = [...contents.querySelectorAll("[data-feature]:not(.feature-line)")];
  const trail = new Set(store.get("trail",[]));
  function updateTrail(){
    for(const a of entries) {
      const seen = trail.has(a.dataset.feature), label = a.querySelector(".seen-label");
      a.classList.toggle("seen",seen);
      if (label) label.textContent = seen ? " · Tried" : "";
    }
    for(const a of sheet.querySelectorAll(".pagemap__item")) a.classList.toggle("seen",ctx.page(a.dataset.page).features.some(n=>trail.has(n)));
  }
  function mark(n){
    if(ctx.guide?.isOpen || trail.has(n)) return;
    trail.add(n); store.set("trail",[...trail]); updateTrail();
  }
  ctx.resetTrail = () => { trail.clear(); store.set("trail",[]); updateTrail(); };
  const nameOfFeature = f => f.name.replace(/\s·.*/, "");
  function showFeature(n) {
    const f=issue.features.find(f=>f.n===n);
    if(!f) return;
    callout.dataset.feature = n;
    const [name, line] = callout.children;
    name.textContent = nameOfFeature(f);
    const on = doc.dataset.brands === "on", tag = n === "11" && ctx.turn.current.pages.some(id => ctx.pageEl(id).querySelector(".ad__art .tag"));
    line.textContent = n !== "11" || (tag && !on) ? f.short[0].toUpperCase() + f.short.slice(1) : tag ? "On. The label opens the product" : on ? "On. Turn the page to see a product" : "Turn it on, then turn the page";
    mark(n);
    ground();
  }
  ctx.feature=showFeature;
  callout.addEventListener("click", () => ctx.cues.show());
  for(const a of entries) a.addEventListener("click",e=>{
    const n=a.dataset.feature;
    mark(n);
    if(n==="02" && !e.button && !(e.ctrlKey || e.shiftKey || e.metaKey || e.altKey)){
      e.preventDefault();
      openContents();
    }
  });
  updateTrail();
  bus.on("route",({route,cause,prev})=>{
    if (more.open) more.close();
    if (sheet.open && (cause === "pop" || sheet.dataset.leaving)) {
      const jumped = !!sheet.dataset.leaving;
      returnFocus=null; sheet.close();
      if (jumped && route.kind === "page") ctx.turn.focusHeading();
    }
    delete sheet.dataset.leaving;
    const n = route.hash?.match(/^#feature-(\d+)/)?.[1];
    if(route.kind==="story") mark("05");
    if(route.kind==="product") mark("12");
    if(route.kind==="finish") {
      mark("16");
      const foot=finishEl.querySelector(".finish__foot");
      foot.querySelector(".trail-finish")?.remove();
      const next=issue.features.find(f=>!trail.has(f.n));
      const note=document.createElement("a"); note.className="trail-finish";
      note.href=next ? markup.featureHref(next.n) : ctx.href("page","02");
      note.textContent=next ? "Try another feature · "+nameOfFeature(next) : "All sixteen features tried";
      foot.append(note);
    }
    if(route.kind!=="page") return;
    nameBack();
    if(!n || (cause==="pop" && prev?.kind!=="page")) return;
    const el=ctx.pageEl(route.page);
    if(route.page==="04") ctx.stack?.feature?.(n);
    if(n==="04"){
      const facts=el.querySelector(".facts");
      facts.scrollIntoView({block:"center"});
      facts.focus({preventScroll:true});
    }
    if(n==="15") ctx.cardStudio?.focus();
    if(n==="02" && cause==="start") openContents();
    showFeature(n);
  });
  document.addEventListener("scroll",e=>{
    const p=e.target;
    if(p.dataset?.state!=="current" || ctx.guide?.isOpen || ctx.router.current?.kind!=="page") return;
    const above = (selector, part) => p.querySelector(selector)?.getBoundingClientRect().top < innerHeight*part;
    if (p.id==="p03" && p.scrollHeight>p.clientHeight+40) showFeature(p.scrollTop<50 ? "03" : above("#feature-04",.82) ? "04":"05");
    if (p.id==="p09" && innerWidth<1100) showFeature(p.querySelector(".pictures").classList.contains("is-tools") ? "15":"14");
  },true);
  addEventListener("keydown",e=>{
    if(e.defaultPrevented || e.target.closest?.("input,select,textarea,[contenteditable]") || e.ctrlKey || e.metaKey || e.altKey || ctx.guide?.isOpen || document.querySelector("dialog[open]") || ctx.router.current?.kind!=="page") return;
    if(e.key==="?") {e.preventDefault();ctx.fullscreen?.exit();ctx.guide.open();}
  });
  const folio = reach.querySelector(".folio");
  const next = reach.querySelector(".reach__next"), hint = reach.querySelector(".reach__hint");
  bus.on("view", ({ turn, cold }) => { doc.classList.toggle("is-turning", !!turn && !cold); clearTimeout(toastT); live.classList.remove("is-on"); live.textContent=""; });
  const featureOf = (pages) => {
    const asked = ctx.router.current?.kind === "page" && ctx.router.current.hash?.match(/^#feature-(\d+)/)?.[1];
    if (asked && pages.some((id) => ctx.page(id).features.includes(asked))) return asked;
    if (pages[0] === "04") return ctx.pageEl("04").querySelector(".feature-line")?.dataset.feature || "06";
    return ctx.page(pages[0]).features[0];
  };
  const nameOf = n => { const id = ctx.turn.views()[n]?.[0]; return ctx.page(id)?.title || "Cover"; };
  function nameBack() {
    const from = ctx.router.askedFrom;
    reach.querySelector(".reach__prev").setAttribute("aria-label","Back · " + (from?.page === "09" ? ctx.picture(from.pic).label :
      nameOf(from ? ctx.turn.views().findIndex(v => v.includes(from.page)) : ctx.turn.current.index-1)));
  }
  bus.on("turned", ({ index, pages }) => {
    const text = `${pages.join("–")} / ${total}`;
    folio.textContent = text;
    folio.parentElement.setAttribute("aria-label", `${text} · Contents`);
    const tone = ctx.page(pages[0])?.tone || "paper";
    for (const el of [bar, reach, live]) el.className = el.className.replace(/\btone-\S+/g, "").trim() + ` tone-${tone}`;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeOf[tone] || themeOf.paper || "#F6F1E7");
    const last = index === ctx.turn.views().length - 1;
    next.setAttribute("aria-label", last ? "Finish · What Issue 01 will have" : "Next · " + nameOf(index+1));
    nameBack();
    if(!ctx.guide?.isOpen) status.textContent = `Page ${pages.map(Number).join(" and ")} of ${total}, ${nameOf(index)}`;
    showFeature(featureOf(pages));
    hint.textContent = last ? "Finish" : "Next";
    reach.querySelector(".reach__prev").disabled = index === 0;
    doc.dataset.view = pages.join("-");
    bar.classList.toggle("has-brands", pages.some((id) => ctx.pageEl(id).querySelector(".pic .tag") || ctx.page(id).features.includes("11")));
    ground();
    doc.classList.remove("is-turning");
  });
  const sides = { bar: [...bar.querySelectorAll(".bar__side")], foot: [...reach.querySelectorAll(".reach__side")] };
  function ground() {
    const views = (ctx.turn?.current.pages || []).map(ctx.pageEl);
    if (!views.length) return;
    const scrolled = views.some((el) => el.scrollTop > 4), longer = views.some((el) => el.scrollHeight - el.clientHeight > 12);
    const says = (el, part) => {
      const at = el.querySelector(`[data-${part}]`) || el.firstElementChild;
      const words = (getComputedStyle(at).getPropertyValue(`--${part}-on`).trim() || at.dataset[part] || "page").split("/").map((w) => w.trim());
      return [words[0], words.at(-1)];
    };
    const still = getComputedStyle(views.at(-1).firstElementChild).getPropertyValue("--still").trim() === "on";
    for (const [part, rail] of [["bar", bar], ["foot", reach]]) {
      const own = [says(views[0], part)[0], says(views.at(-1), part)[1]], under = scrolled || (longer && rail === reach);
      const on = under ? ["page", still ? own[1] : "page"] : own;
      rail.classList.toggle("is-half", under && still);
      rail.classList.toggle("is-over", !(under && still) && on.some((w) => w !== "page"));
      sides[part].forEach((side, i) => { side.dataset.on = on[i]; });
    }
    bar.classList.toggle("is-scrolled", scrolled);
    runsOn(views);
  }
  const runsOn = (views) => reach.classList.toggle("is-more", views.some((el) => el.scrollHeight - el.clientHeight - el.scrollTop > 12));
  addEventListener("resize", ground);
  document.addEventListener("scroll", (e) => {
    if (e.target.dataset?.state !== "current") return;
    if (e.target.scrollTop > 4 !== bar.classList.contains("is-scrolled")) ground(); else runsOn(ctx.turn.current.pages.map(ctx.pageEl));
  }, { capture: true, passive: true });
  const host = document.getElementById("overlays");
  let finishEl = null, finishReturn = null;
  function buildFinish() {
    if (finishEl) return finishEl;
    const tmp = document.createElement("div");
    tmp.innerHTML = finishHTML(ctx.markup, issue);
    finishEl = tmp.firstElementChild; finishEl.tabIndex = -1;
    finishEl.querySelector(".finish__close").addEventListener("click", (e) => { e.preventDefault(); ctx.router.back({ kind: "page", page: "10" }); });
    finishEl.addEventListener("keydown", (e) => { if (["Escape", "ArrowLeft"].includes(e.key)) { e.preventDefault(); ctx.router.back({ kind: "page", page: "10" }); } trapTab(e, finishEl); });
    finishEl.addEventListener("click", (e) => { if (e.target === finishEl) ctx.router.back({ kind: "page", page: "10" }); });
    let from = null;
    finishEl.addEventListener("pointerdown", (e) => { from = e.pointerType !== "mouse" && e.isPrimary ? { x: e.clientX, y: e.clientY } : null; });
    finishEl.addEventListener("pointercancel", () => { from = null; });
    finishEl.addEventListener("pointerup", (e) => {
      const dx = from ? e.clientX - from.x : 0, dy = from ? Math.abs(e.clientY - from.y) : 0;
      from = null;
      if (dx > 56 && dx > dy * 1.6) ctx.router.back({ kind: "page", page: "10" });
    });
    const sheet = finishEl.querySelector(".finish__sheet"); let pull = null;
    finishEl.addEventListener("touchstart", (e) => { const t = e.touches[0]; pull = e.touches.length === 1 && sheet.scrollTop <= 0 && (visualViewport?.scale ?? 1) < 1.01 ? { x: t.clientX, y: t.clientY, at: e.timeStamp } : null; }, { passive: true });
    finishEl.addEventListener("touchcancel", () => { pull = null; });
    finishEl.addEventListener("touchend", (e) => {
      const s = pull, t = e.changedTouches[0]; pull = null;
      if (!s || e.touches.length || sheet.scrollTop > 2) return;
      const dy = t.clientY - s.y;
      if (dy < Math.abs(t.clientX - s.x) * 1.5) return;
      if (dy > innerHeight * .25 || (dy > 40 && dy / (e.timeStamp - s.at) > .4)) ctx.router.back({ kind: "page", page: "10" });
    });
    return finishEl;
  }
  bus.on("turned", ({ pages }) => {
    if (!pages.includes("10") || finishEl) return;
    (self.requestIdleCallback || setTimeout)(() => {
      for (const img of buildFinish().querySelectorAll(".door__art img")) { img.loading = "eager"; img.decode?.().catch(() => {}); }
    }, { timeout: 800 });
  });
  const finish = {
    open() {
      buildFinish();
      if (finishEl.isConnected && !finishEl.classList.contains("is-closing")) return;
      finishEl.classList.remove("is-closing");
      finishReturn = document.activeElement;
      host.append(finishEl);
      setBackground(true);
      finishEl.classList.add("is-open");
      finishEl.querySelector(".finish__title").focus({ preventScroll: true });
      finishEl.querySelector(".finish__sheet").scrollTop = 0;
      if (!ctx.reducedMotion() && history.state.dot > 0) {
        const r = ctx.pageEl("10").querySelector(".facade__art img").getBoundingClientRect();
        const x = r.left + r.width*.46, y = r.top + r.height*.53;
        const paper = document.createElement("div");
        paper.className="finish__paper";
        finishEl.prepend(paper);
        const eo="cubic-bezier(.16,1,.3,1)";
        const reveal=paper.animate([{transform:`translate(${x-16}px,${y-16}px) scale(1)`},{transform:`translate(${x-16}px,${y-16}px) scale(${Math.hypot(innerWidth,innerHeight)/16})`}],{duration:240,fill:"forwards",easing:eo});
        const period=finishEl.querySelector(".stop").animate([{transform:"scale(2)",opacity:0},{transform:"none",opacity:1}],{duration:160,delay:200,fill:"backwards",easing:eo});
        const end=()=>{reveal.cancel(); period.cancel(); paper.remove(); finishEl.classList.remove("revealing");};
        finishEl.classList.add("revealing");
        finishEl.addEventListener("pointerdown", end, {once:true});
        setTimeout(end,360);
      }
      bus.emit("overlay", { kind: "finish", open: true });
    },
    close() {
      if (!finishEl?.isConnected) return;
      const el = finishEl;
      el.classList.remove("is-open"); el.classList.add("is-closing");
      setBackground(false);
      const done = () => { if (el.classList.contains("is-closing")) { el.classList.remove("is-closing"); el.remove(); } };
      if (ctx.reducedMotion()) done(); else setTimeout(done, 220);
      if (finishReturn?.isConnected) finishReturn.focus({ preventScroll: true });
      bus.emit("overlay", { kind: "finish", open: false });
    },
  };
  function setBackground(off) {
    for (const el of [document.getElementById("issue"), bar, reach]) el.inert = off;
    doc.classList.toggle("has-layer", off);
  }
  ctx.overlays.register("finish", finish);
  return {
    get brands() { return doc.dataset.brands === "on"; }, setBrands,
    openContents, closeContents, toast, fitRails, ground,
  };
}
export function trapTab(e, root) {
  if (e.key !== "Tab") return;
  const f = [...root.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((n) => n.offsetParent || n.getClientRects().length);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
