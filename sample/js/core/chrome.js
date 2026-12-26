const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const DARK = new Set(["ink", "indigo", "terracotta", "cobalt"]);
const SHORT = { "02": "Contents of features", "09": "Pictures and share studio", "08": "The Room and The Window" };
const ICON = {
  contents: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="2.5" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="11.5" y="2.5" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="2.5" y="11.5" width="6" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="14.5" cy="14.5" r="3" fill="var(--orange)"/></svg>`,
  share: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 13V3M6 6.5 10 2.5l4 4M4 10.5V17h12v-6.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  close: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  arrow: `<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
export function finishHTML(markup, issue) {
  const f = issue.finish;
  const offers = f.offers.map((o, i) => `<li class="finish__offer"><span class="finish__n">${String(i + 1).padStart(2, "0")}</span><a class="finish__t" href="${markup.href("page",["04","07","09","05"][i])}${["#feature-06","#feature-12","#feature-15","#feature-11"][i]}">${esc(o)} ↗</a></li>`).join("");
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
  <div class="finish__doors">${doors}<a class="finish__tell" href="${markup.href("link", "ask")}">Tell me when it is out</a></div>
  <ol class="finish__offers">${offers}</ol>
  <footer class="finish__foot">
    <button class="btn" type="button" data-action="share-issue">${ICON.share}<span>Share the issue</span></button>
    <a class="btn btn--ghost" href="${markup.href("page", "01")}">Back to the cover</a>
  </footer>
</div>
</section>`;
}
export function init(ctx) {
  const { issue, store, bus } = ctx;
  const rootStyle = getComputedStyle(document.documentElement), themeOf = {};
  for (const t of ["paper", "ink", "indigo", "terracotta", "cobalt"]) themeOf[t] = rootStyle.getPropertyValue("--" + t).trim();
  const doc = document.documentElement;
  const bar = document.getElementById("bar");
  const reach = document.getElementById("reach");
  const total = String(issue.pages.length).padStart(2, "0");
  const logoUrl = ctx.url("assets/logo/dot-logo.svg");
  bar.innerHTML = `
    <a class="bar__logo" href="${ctx.href("page", "01")}" aria-label="DOT. Magazine, back to the cover"><span class="bar__mark" style="--logo:url('${logoUrl}')"></span></a>
    <span class="bar__edition label"><span class="bar__edition-long">${esc(issue.edition)}</span><span class="bar__edition-short" aria-hidden="true">Sample</span></span>
    <button class="bar__folio label" type="button" aria-label="Contents"><span class="folio"></span></button>
    <div class="bar__tools">
      <button class="brands" type="button" role="switch" aria-checked="false" data-guide="brands" title="Show the products in each picture">
        <span class="brands__label">Brands</span><span class="switch" aria-hidden="true"></span></button>
      <button class="bar__btn bar__contents" type="button" data-guide="contents" aria-haspopup="dialog" aria-label="Contents">${ICON.contents}<span class="bar__btn-text">Contents</span></button>
      <button class="bar__btn bar__full" type="button" aria-label="Full screen"></button>
      <button class="bar__btn bar__help" type="button" aria-label="How to read" data-action="guide" aria-haspopup="dialog">?</button>
      <button class="bar__btn bar__share" type="button" data-guide="share" aria-label="Share this page">${ICON.share}<span class="bar__btn-text">Share</span></button>
    </div>
    <div class="timeline" role="slider" aria-label="Browse the ten pages" aria-valuemin="1" aria-valuemax="10" aria-valuenow="1" tabindex="0" data-keys>
      ${issue.pages.map(() => "<i></i>").join("")}
    </div>`;
  reach.innerHTML = `
    <a class="reach__line" href="${ctx.href("page","02")}"><strong></strong><span></span></a>
    <button class="reach__prev" type="button" aria-label="Back">${ICON.arrow}Back</button>
    <button class="reach__folio label" type="button" aria-label="Contents"><span class="folio"></span></button>
    <button class="reach__share" type="button" data-guide="share" aria-label="Share this page">${ICON.share}<span>Share</span></button>
    <button class="reach__full" type="button" aria-label="Full screen"></button>
    <button class="reach__next" type="button" data-guide="turn" aria-label="Next page"><span class="reach__hint" aria-hidden="true"></span><span class="full-stop" aria-hidden="true">${ICON.arrow}</span></button>`;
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
    doc.classList.toggle("large",measure.offsetWidth>19);
    if (doc.classList.contains("is-immersive")) return;
    const bottom = reach.offsetHeight - parseFloat(getComputedStyle(reach).paddingBottom) + (innerWidth<700 ? 4:6);
    const top = bar.offsetHeight - parseFloat(getComputedStyle(bar).paddingTop);
    if (bottom>0) doc.style.setProperty("--reach",bottom+"px");
    if (top>0) doc.style.setProperty("--bar",top+"px");
  }
  const observer = new ResizeObserver(fitRails);
  for (const node of [bar,reach,measure]) observer.observe(node);
  const sw = bar.querySelector(".brands");
  const apply = (on) => { doc.dataset.brands = on ? "on" : "off"; sw.setAttribute("aria-checked", String(on)); };
  const setBrands = (on, { quiet = false } = {}) => {
    store.set("brands", on ? "on" : "off"); apply(on); bus.emit("brands", { on });
    const tagged = Object.values(issue.pictures).filter(p => p.tags?.length);
    const pages = [...new Set(tagged.map(p => p.home))].sort();
    const here = tagged.filter(p => ctx.turn.current.pages.includes(p.home));
    const count = new Set(here.flatMap(p => p.tags.map(t => t.product))).size;
    if (!quiet) toast(!on ? "Brands off." : count ?
      `${count} sample product${count === 1 ? "" : "s"}. ${ctx.canHover() ? "Hover over" : "Tap"} the picture to see names.` :
      `Brands on. Find tags on pages ${pages[0]}–${pages.at(-1)}.`);
    if (count) ctx.feature?.(ctx.page(ctx.turn.current.pages[0]).features[0]);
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
  for (const b of [bar.querySelector(".bar__share"), reach.querySelector(".reach__share")]) b.addEventListener("click", () => share(shareSubject()));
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
          : `<span class="pagemap__icon" aria-hidden="true"></span>`;
        return `<li><a class="pagemap__item" href="${ctx.href("page", p.id)}" data-page="${p.id}"><span class="pagemap__art" style="background:var(--${p.tone})">${art}</span>` +
          `<span class="pagemap__n">${p.id}</span><span class="pagemap__title">${esc(SHORT[p.id] || p.title)}<span class="pagemap__feat">${p.features.map(n=>issue.features[Number(n)-1].name).join(" · ")}</span></span></a></li>`;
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
    ctx.media.pauseAll(); sheet.showModal(); contentsBtn.setAttribute("aria-expanded", "true");
    (sheet.querySelector("[aria-current]") || sheet.querySelector(".sheet__close")).focus();
    wake();
  }
  function closeContents() {
    if (!sheet.open) return;
    sheet.classList.add("is-closing");
    const done = () => { sheet.classList.remove("is-closing"); sheet.close(); };
    if (ctx.reducedMotion()) done(); else setTimeout(done, 200);
  }
  sheet.addEventListener("close", () => { contentsBtn.setAttribute("aria-expanded", "false"); if (returnFocus?.isConnected && !returnFocus.closest(".pagemap")) returnFocus.focus({ preventScroll: true }); wake(); });
  sheet.addEventListener("cancel", (e) => { e.preventDefault(); closeContents(); });
  sheet.querySelector(".sheet__close").addEventListener("click", closeContents);
  sheet.addEventListener("click", (e) => {
    const inner = sheet.querySelector(".sheet__inner").getBoundingClientRect();
    if (e.target === sheet && (e.clientY < inner.top || e.clientY > inner.bottom || e.clientX < inner.left || e.clientX > inner.right)) return closeContents();
    const a = e.target.closest("a[href]");
    if (!a) return;
    returnFocus = null; sheet.classList.remove("is-closing");
    const rel = ctx.router.relOf(a.href), r = rel == null ? null : ctx.router.parse(rel), cur = ctx.router.current;
    if (!r || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || ctx.router.same(r, cur)) sheet.close();
    else sheet.dataset.leaving = "1";
  });
  contentsBtn.addEventListener("click", () => (sheet.open ? closeContents() : openContents()));
  for (const b of [bar.querySelector(".bar__folio"), reach.querySelector(".reach__folio")]) b.addEventListener("click", openContents);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-action]"); if (!a) return;
    const act = a.dataset.action;
    if (act === "guide") { e.preventDefault(); if (sheet.open) { sheet.close(); } ctx.fullscreen?.exit(); ctx.guide?.open(0); }
    else if (act === "brands") { e.preventDefault(); setBrands(doc.dataset.brands !== "on"); }
    else if (act === "share-page") { e.preventDefault(); share(shareSubject()); }
    else if (act === "share-issue") { e.preventDefault(); share({ kind: "issue" }); }
  });
  const timeline = bar.querySelector(".timeline"), marks = [...timeline.children];
  const status = document.createElement("div");
  status.className="vh"; status.setAttribute("role","status"); document.body.append(status);
  const preview = document.createElement("div");
  preview.className = "scrub-preview"; preview.hidden = true;
  document.body.append(preview);
  const pageLabel = p => `Page ${p.id} of ${total} · ${SHORT[p.id] || p.title}`;
  function updateRail(pages) {
    const p = ctx.page(pages[0]);
    timeline.setAttribute("aria-valuenow", Number(p.id));
    timeline.setAttribute("aria-valuetext", pageLabel(p));
    marks.forEach((el,i) => {
      el.classList.toggle("active",pages.includes(issue.pages[i].id));
      el.classList.toggle("read",i < Number(p.id)-1);
    });
    preview.hidden = true;
  }
  let dragging = false;
  const indexAt = e => {
    const r=timeline.getBoundingClientRect();
    return Math.max(0, Math.min(9,Math.floor((e.clientX-r.left)/r.width*10)));
  };
  function peek(e) {
    if (!dragging && e.pointerType !== "mouse") return;
    const i=indexAt(e), p=issue.pages[i], thumb=thumbOf(p) || "tower-lines";
    if (preview.dataset.page !== p.id) {
      preview.innerHTML = `<img src="${ctx.url('assets/pics/'+thumb+'-t360.webp')}" alt="" width="72" height="72"><span>${esc(pageLabel(p))}</span>`;
      preview.dataset.page = p.id;
    }
    preview.hidden = false;
    preview.style.left = Math.max(8, Math.min(innerWidth - preview.offsetWidth - 8,e.clientX - preview.offsetWidth/2))+"px";
    marks.forEach((el,n) => el.classList.toggle("pointed",n===i));
  }
  const dismiss = () => { preview.hidden=true; marks.forEach(el => el.classList.remove("pointed")); };
  const scrub = i => {
    dismiss();
    const id=issue.pages[Math.max(0,Math.min(9,i))].id;
    ctx.router.go({kind:"page",page:id},{via:"scrub"});
  };
  timeline.onpointerdown = e => { dragging=true; timeline.setPointerCapture(e.pointerId); peek(e); };
  timeline.onpointermove = peek;
  timeline.onpointerup = e => { if(dragging) scrub(indexAt(e)); dragging=false; };
  timeline.onpointercancel = () => { dragging=false; dismiss(); };
  timeline.onpointerleave = () => { if (!dragging) dismiss(); };
  timeline.onkeydown = e => {
    const ids=ctx.turn.current.pages;
    const keys={Home:0,End:9,ArrowLeft:+ids[0]-2,ArrowDown:+ids[0]-2,ArrowRight:+ids.at(-1),ArrowUp:+ids.at(-1)};
    if (e.key in keys) { e.preventDefault(); scrub(keys[e.key]); }
    if (e.key === "Escape") dismiss();
  };
  const featureLine = reach.querySelector(".reach__line"), contents = ctx.pageEl("02");
  const cards = [...contents.querySelectorAll(".feature-card")];
  const trail = new Set(store.get("trail",[]));
  const sentences = [
    "Swipe or tap Next to begin.", "Choose a feature to try it.", "Zoom into the seated reader.",
    "Open all six project details.", "Tap through the project.", "See the tower from street to stair.",
    "Choose a point to see its detail.", "Drag the line to compare.", "Send this exact view.",
    "Play two silent project films.", "Switch on to see product names.", "Open a material for four views.",
    "Compare full and half pages.", "Find a picture by theme.", "Make a card your own.", "See what comes next."
  ];
  function updateTrail(){
    for(const a of cards) {
      const seen = trail.has(a.dataset.feature);
      a.classList.toggle("seen",seen);
      a.querySelector(".seen-label").textContent = seen ? " · Seen" : "";
    }
    const unseen = cards.find(a => !a.classList.contains("seen"));
    const count = contents.querySelector(".trail-count");
    if (count) count.textContent = `${trail.size} of 16 seen`;
    const link = contents.querySelector(".trail-next");
    if(link) {
      link.hidden=!unseen;
      link.onclick=()=>unseen?.click();
    }
    for(const a of sheet.querySelectorAll(".pagemap__item")) a.classList.toggle("seen",ctx.page(a.dataset.page).features.some(n=>trail.has(n)));
  }
  function mark(n){
    if(ctx.guide?.isOpen || trail.has(n)) return;
    trail.add(n); store.set("trail",[...trail]); updateTrail();
  }
  ctx.resetTrail = () => { trail.clear(); store.set("trail",[]); updateTrail(); };
  function showFeature(n) {
    const f=issue.features.find(f=>f.n===n);
    if(!f) return;
    featureLine.dataset.feature = n;
    featureLine.href=ctx.href("page","02")+"#tile-"+n;
    const name = `Feature ${n} · ${f.name}`;
    let sentence=sentences[Number(n)-1];
    if(n==="10" && ctx.turn.current.pages.includes("06")) sentence="Watch the Courtyard in motion.";
    if(n==="01" && ctx.canHover()) sentence="Use Next or the arrow keys.";
    if(["11","12","13"].includes(n) && doc.dataset.brands==="on") sentence=ctx.canHover()?"Hover to reveal the names.":n==="12"?"Tap once to name all four.":"Tap once to reveal names.";
    const [oldName, oldSentence] = [featureLine.querySelector("strong"), featureLine.querySelector("span")];
    if (oldName?.textContent !== name || oldSentence?.textContent !== sentence) {
      const strong = document.createElement("strong"), span = document.createElement("span");
      strong.textContent = name; span.textContent = sentence;
      featureLine.replaceChildren(strong, span);
    }
    mark(n);
  }
  ctx.feature=showFeature;
  const demo = contents.querySelector(".contents__preview");
  for(const a of cards) {
    const n=a.dataset.feature;
    const previewTile=()=>{
      if (!demo || !ctx.canHover()) return;
      const img = a.firstElementChild.cloneNode(true);
      demo.replaceChildren(img,document.createTextNode(issue.features[+n-1].line));
    };
    a.addEventListener("pointerenter",previewTile);
    a.addEventListener("focus",previewTile);
    a.addEventListener("click",e=>{
      mark(n);
      if(n==="02" && !e.button && !(e.ctrlKey || e.shiftKey || e.metaKey || e.altKey)){
        e.preventDefault();
        openContents();
      }
    });
  }
  updateTrail();
  bus.on("route",({route,cause,prev})=>{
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
      const next=cards.find(a=>!trail.has(a.dataset.feature));
      const note=document.createElement("a"); note.className="trail-finish";
      note.href=next?.href || ctx.href("page","02");
      note.textContent=next ? "Try another feature · "+issue.features[+next.dataset.feature-1].name : "All sixteen features seen";
      foot.append(note);
    }
    if(route.kind!=="page") return;
    nameBack();
    if(route.page==="02" && route.hash?.startsWith("#tile-")){
      const tile=contents.querySelector(route.hash);
      tile?.focus({preventScroll:true}); tile?.scrollIntoView({block:"center"});
    }
    if(!n || (cause==="pop" && prev?.kind!=="page")) return;
    const el=ctx.pageEl(route.page);
    if(route.page==="04") ctx.stack?.feature?.(n);
    if(n==="04"){
      const more=el.querySelector(".facts__more");
      if(more?.getAttribute("aria-expanded")==="false") more.click();
      el.querySelector(".facts")?.scrollIntoView({block:"center"});
      more?.focus({preventScroll:true});
    }
    if(n==="15") ctx.cardStudio?.focus();
    if(n==="02" && cause==="start") openContents();
    showFeature(n);
  });
  document.addEventListener("scroll",e=>{
    const p=e.target;
    if(p.dataset?.state!=="current" || ctx.guide?.isOpen || ctx.router.current?.kind!=="page") return;
    if (p.id==="p03" && p.scrollHeight>p.clientHeight+40)
      showFeature(p.scrollTop<50 ? "03" : p.querySelector(".facts").getBoundingClientRect().top < innerHeight*.64 ? "04":"05");
    if (p.id==="p09" && innerWidth<1100) showFeature(p.querySelector(".studio").getBoundingClientRect().top < innerHeight*.58?"15":"14");
  },true);
  addEventListener("keydown",e=>{
    if(e.defaultPrevented || e.target.closest?.("input,select,textarea,[contenteditable]") || e.ctrlKey || e.metaKey || e.altKey || ctx.guide?.isOpen || document.querySelector("dialog[open]") || ctx.router.current?.kind!=="page") return;
    if(e.key==="?") {e.preventDefault();ctx.fullscreen?.exit();ctx.guide.open();}
  });
  const folios = [...document.querySelectorAll("#bar .folio, #reach .folio")];
  const next = reach.querySelector(".reach__next"), hint = reach.querySelector(".reach__hint");
  bus.on("view", () => { clearTimeout(toastT); live.classList.remove("is-on"); live.textContent=""; });
  const featureOf = (pages) => {
    const asked = ctx.router.current?.kind === "page" && ctx.router.current.hash?.match(/^#feature-(\d+)/)?.[1];
    if (asked && pages.some((id) => ctx.page(id).features.includes(asked))) return asked;
    if (pages[0] === "06") return "10";
    if (pages[0] === "04") return ctx.pageEl("04").querySelector(".feature-line")?.dataset.feature || "06";
    return ctx.page(pages[0]).features[0];
  };
  const nameOf = n => { const id = ctx.turn.views()[n]?.[0]; return SHORT[id] || ctx.page(id)?.title || "Cover"; };
  function nameBack() {
    const from = ctx.router.askedFrom;
    reach.querySelector(".reach__prev").setAttribute("aria-label","Back · " + (from?.page === "09" ? ctx.picture(from.pic).label :
      nameOf(from ? ctx.turn.views().findIndex(v => v.includes(from.page)) : ctx.turn.current.index-1)));
  }
  bus.on("turned", ({ index, pages }) => {
    const text = `${pages.join("–")} / ${total}`;
    for (const f of folios) f.textContent = text;
    for (const b of [bar.querySelector(".bar__folio"), reach.querySelector(".reach__folio")]) b.setAttribute("aria-label", `${text} · Contents`);
    const tone = ctx.page(pages[0])?.tone || "paper";
    for (const el of [bar, reach, live]) {
      el.className = el.className.replace(/\btone-\S+/g, "").trim() + ` tone-${tone}`;
      el.dataset.dark = DARK.has(tone) ? "true" : "false";
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeOf[tone] || themeOf.paper || "#F6F1E7");
    const last = index === ctx.turn.views().length - 1;
    next.setAttribute("aria-label", last ? "Finish · What Issue 01 will have" : "Next · " + nameOf(index+1));
    nameBack();
    if(!ctx.guide?.isOpen) status.textContent = `Page ${pages.map(Number).join(" and ")} of ${total}, ${nameOf(index)}`;
    showFeature(featureOf(pages));
    updateRail(pages);
    hint.textContent = last ? "Finish" : "Next";
    reach.querySelector(".reach__prev").disabled = index === 0;
    doc.dataset.view = pages.join("-");
    wake();
  });
  let quietT = 0;
  const canQuiet = () => !(bar.contains(document.activeElement) || ctx.guide?.isOpen || sheet.open || bar.matches(":hover") ||
    ctx.router.current?.kind !== "page");
  function sleep() { if (doc.classList.contains("is-immersive")) return; if (canQuiet()) bar.classList.add("is-quiet"); else wake(); }
  function wake() { bar.classList.remove("is-quiet"); clearTimeout(quietT); if (!doc.classList.contains("is-immersive")) quietT = setTimeout(sleep, 2500); }
  let lastMove = 0;
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && e.timeStamp - lastMove > 120) { lastMove = e.timeStamp; wake(); } }, { passive: true });
  addEventListener("pointerdown", wake, { passive: true });
  addEventListener("keydown", wake);
  bar.addEventListener("focusin", wake);
  const scrolls = new WeakMap();
  document.addEventListener("scroll", (e) => {
    const el = e.target; if (!(el instanceof Element) || !el.classList.contains("page")) return;
    const y = el.scrollTop, before = scrolls.get(el) ?? 0; scrolls.set(el, y);
    if (y < before - 6) wake(); else if (y > before + 2 && canQuiet()) { bar.classList.add("is-quiet"); clearTimeout(quietT); }
  }, { capture: true, passive: true });
  bus.on("overlay", ({ open }) => { if (!open) wake(); });
  const host = document.getElementById("overlays");
  let finishEl = null, finishReturn = null;
  function buildFinish() {
    if (finishEl) return finishEl;
    const tmp = document.createElement("div");
    tmp.innerHTML = finishHTML(ctx.markup, issue);
    finishEl = tmp.firstElementChild;
    finishEl.querySelector(".finish__close").addEventListener("click", (e) => { e.preventDefault(); ctx.router.back({ kind: "page", page: "10" }); });
    finishEl.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); ctx.router.back({ kind: "page", page: "10" }); } trapTab(e, finishEl); });
    finishEl.addEventListener("click", (e) => { if (e.target === finishEl) ctx.router.back({ kind: "page", page: "10" }); });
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
        const x = r.left + r.width*.53, y = r.top + r.height*.45;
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
  wake();
  return {
    get brands() { return doc.dataset.brands === "on"; }, setBrands,
    openContents, closeContents, wake, toast, fitRails,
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
