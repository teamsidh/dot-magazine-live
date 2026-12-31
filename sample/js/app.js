
import { createMarkup } from "./issue-markup.js";
import * as store from "./core/store.js";
const doc = document.documentElement;
const root = doc.dataset.root || "./";
const base = new URL(root, location.href);
async function json(id, url) {
  const inline = document.getElementById(id);
  if (inline) return JSON.parse(inline.textContent);
  const r = await fetch(new URL(url, base)); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}
function absolutize(el) {
  const abs = (u) => (u && !/^(?:[a-z]+:|#|\/\/)/i.test(u) ? new URL(u, location.href).href : u);
  for (const n of el.querySelectorAll("[src],[href],[poster],[data-video],[data-ht]")) {
    for (const a of ["src", "href", "poster", "data-video", "data-ht"]) if (n.hasAttribute(a)) n.setAttribute(a, abs(n.getAttribute(a)));
  }
  for (const n of el.querySelectorAll("[srcset]")) n.setAttribute("srcset", n.getAttribute("srcset").split(",").map((s) => { const [u, d] = s.trim().split(/\s+/); return `${abs(u)} ${d || ""}`.trim(); }).join(", "));
}
function bus() {
  const m = new Map();
  return {
    on(type, fn) { (m.get(type) || m.set(type, new Set()).get(type)).add(fn); return () => m.get(type).delete(fn); },
    emit(type, detail) { for (const fn of [...(m.get(type) || [])]) { try { fn(detail); } catch (e) { console.error(e); } } },
  };
}
async function boot() {
  const [issue, manifest] = await Promise.all([json("issue-data", "issue/issue.json"), json("pics-data", "assets/pics/manifest.json")]);
  const rootPrefix = base.href;
  const markup = createMarkup(issue, manifest, rootPrefix);
  const host = document.getElementById("issue");
  const present = new Map([...host.querySelectorAll(".page")].map((el) => [el.dataset.page, el]));
  if (present.size) absolutize(document.body);
  document.getElementById("static-view")?.remove();
  const fragments = JSON.parse(document.getElementById("fragments")?.textContent || "{}");
  for (const p of issue.pages) {
    if (present.has(p.id)) continue;
    const source = fragments[p.id] ?? await (await fetch(new URL(`issue/pages/${p.slug}/page.html`, base))).text();
    const t = document.createElement("template");
    t.innerHTML = markup.wrapPage(p, markup.expand(source));
    const el = t.content.firstElementChild;
    el.inert = true;
    for (const img of el.querySelectorAll("img")) {
      img.loading = "lazy";
      img.removeAttribute("fetchpriority");
    }
    host.append(el);
  }
  doc.classList.add("js");
  const icon = document.querySelector('link[rel="icon"]'); if (icon) icon.href = icon.href;
  const mq = (q) => matchMedia(q);
  const ctx = {
    issue, manifest, markup, store, base, root: rootPrefix,
    bus: bus(),
    url: (rel) => new URL(rel, base).href,
    publicURL: (path = "") => (doc.dataset.public || base.pathname) + path.replace(/^\.\//, ""),
    href: markup.href,
    page: (id) => issue.pages.find((p) => p.id === id),
    pageEl: (id) => document.getElementById(`p${id}`),
    picture: (id) => issue.pictures[id],
    product: (id) => issue.products.find((p) => p.id === id),
    reducedMotion: () => mq("(prefers-reduced-motion: reduce)").matches,
    isPhone: () => mq("(max-width: 699px)").matches,
    canHover: () => mq("(hover: hover) and (pointer: fine)").matches,
    isSpread: () => mq(issue.spreadQuery).matches,
    overlays: new Map(),
    brand: store.brandName(),
    share: null,
    cardStudio: null,
  };
  ctx.overlays.register = (kind, api) => ctx.overlays.set(kind, api);
  window.__dot = ctx;
  const [router,turn,chrome,media,guide,fullscreen,cues] = await Promise.all(
    ["router","turn","chrome","media","guide","fullscreen","after-turn-cues"].map(n => import(`./core/${n}.js`))
  );
  const loaded = new Map(), sheets = new Map();
  function style(name) {
    const href = ctx.url(`css/${name}.css`);
    if (!sheets.has(name)) sheets.set(name,new Promise((resolve, reject) => {
      let link = [...document.querySelectorAll('link[rel="stylesheet"]')].find(l => l.href === href);
      if (link?.sheet) return resolve();
      if (!link) {
        link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        document.querySelector('link[href*="css/make-card.css"]').before(link);
      }
      link.onload = resolve;
      link.onerror = reject;
    }));
    return sheets.get(name);
  }
  function feature(name) {
    if (!loaded.has(name)) loaded.set(name, import(`./features/${name}.js`).then(module => module.init(ctx)));
    return loaded.get(name);
  }
  const share = () => Promise.all([style("commerce"),style("sharing"),feature("share-link")]);
  ctx.share = { async open(subject) {
    const source = ctx.router.current;
    await share();
    if (source === ctx.router.current) ctx.share.open(subject);
  } };
  ctx.prepare = async ({page,kind,card,hash,context}, cause) => {
    const tasks = context && context !== page ? [ctx.prepare({page:context})] : [];
    if (page <= "02") tasks.push(style("opening"));
    if (page === "02") tasks.push(style("callout").then(() => style("contents")).then(() => feature("contents")));
    if (page === "03") tasks.push(style("callout").then(() => style("article")));
    if (["03","04"].includes(page) || kind === "story") tasks.push(style("feature"));
    if (page === "04") tasks.push(feature("stack").then(() => Promise.all([feature("hotspots"),feature("reveal")])));
    if (page >= "05") tasks.push(style("commerce"));
    if (page >= "05" && page <= "08") tasks.push(style("places"),feature("tags").then(() => feature("moodboard")));
    if (["05","06","08","10"].includes(page) || page === "07" && ctx.brand) tasks.push(feature("brand-name"));
    if (page === "10") tasks.push(feature("glaze"));
    if (page === "09") tasks.push(share(), feature("pictures").then(() => hash === "#feature-14" && ctx.showIndex?.()), style("pop-up-card").then(() => feature("pop-up-card/studio")).then(() => (card || hash === "#feature-15") && ctx.cardStudio?.open(card || {},cause)));
    if (kind === "story") tasks.push(feature("story"));
    if (kind === "product") tasks.push(feature("product"));
    if (kind === "picture" || kind === "product" || kind === "story" || ["03","04"].includes(page)) tasks.push(style("loupe"),feature("loupe"));
    await Promise.all(tasks);
  };
  ctx.sign = (name) => {
    if (name !== undefined) {
      try { if (name) sessionStorage.setItem("dot-studio", name); else sessionStorage.removeItem("dot-studio"); } catch {   }
    }
    ctx.studio = store.studioName();
    for (const el of document.querySelectorAll(".article__by .ph")) el.textContent = ctx.studio || "Your studio";
  };
  ctx.sell = (name) => {
    try { if (name) sessionStorage.setItem("dot-brand", name); else sessionStorage.removeItem("dot-brand"); } catch {   }
    ctx.brand = store.brandName();
    ctx.bus.emit("brand");
  };
  ctx.sign();
  addEventListener("pageshow", (e) => { if (e.persisted) ctx.sign(); });
  ctx.router = router.init(ctx);
  ctx.turn = turn.init(ctx);
  ctx.chrome = chrome.init(ctx);
  ctx.media = media.init(ctx);
  ctx.guide = guide.init(ctx);
  ctx.fullscreen = fullscreen.init(ctx);
  ctx.cues = cues.init(ctx);
  await ctx.prepare(ctx.router.entry(), "start");
  ctx.router.start();
  doc.classList.add("is-ready");
}
boot().catch((e) => { console.error(e); doc.classList.remove("js","interactive"); });
