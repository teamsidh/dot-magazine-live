
export function init(ctx) {
  const { issue } = ctx;
  const bySlug = new Map(issue.pages.map((p) => [p.slug, p]));
  const productIds = new Set(issue.products.map((p) => p.id));
  const pictureIds = new Set(Object.keys(issue.pictures));
  const reserved = new Set(issue.reserved || ["story", "finish", "share"]);
  let current = null, depth = 0, generation = 0;
  const returns = new Map();
  let transition, pendingAddress, closeSheet = null, leaving = null;
  function writeAddress() {
    const push = pendingAddress;
    pendingAddress = null;
    push?.();
  }
  const step = () => history.pushState({ dot: depth, sheet: true }, "", location.href);
  const settle = () => { transition?.skipTransition(); transition = null; };
  addEventListener("pointerdown",settle,true);
  addEventListener("keydown",(e) => { if (!["Tab","Shift","Control","Alt","Meta","CapsLock"].includes(e.key)) settle(); },true);
  async function sharp(img, still) {
    const ready = img.decode().catch(() => {});
    if (!img.complete) {
      img.style.setProperty("--still", still);
      ready.then(() => img.style.removeProperty("--still"));
    }
    await Promise.race([ready, new Promise((r) => setTimeout(r, 120))]);
  }
  async function change(r, cause, extra = {}) {
    writeAddress();
    const ticket = ++generation;
    settle();
    try { await ctx.prepare(r, cause); } catch (e) { console.error(e); location.assign(address(r)); return; }
    if (leaving && cause === "go") await new Promise((gone) => { const then = leaving; leaving = () => { then(); gone(); }; });
    if (ticket !== generation) return;
    const { source, replace, link } = extra;
    function commit() {
      if (ticket !== generation) return;
      if (cause === "go") {
        const url = address(r);
        if (!replace) {
          returns.set(depth, { source: link || source || document.activeElement, scrolls: ctx.turn.current.pages.map(id => [id,ctx.pageEl(id).scrollTop]),
            route: current, place: ctx.overlays.get(current?.kind)?.place?.(link) });
          depth++;
        } else returns.delete(depth);
        const state = {dot:depth}, over = history.state?.sheet;
        closeSheet = null;
        const write = () => history[replace || over ? "replaceState":"pushState"](state, "", url);
        if (!ctx.reducedMotion() && extra.via === "tap" && !source && current?.page === "01" && r.page === "02") {
          pendingAddress = write;
          requestAnimationFrame(writeAddress);
        } else write();
      }
      emit(r,cause,extra);
      if (cause === "pop" && returns.has(depth)) {
        const {source,scrolls} = returns.get(depth);
        for(const [id,top] of scrolls) ctx.pageEl(id).scrollTop = top;
        if (source?.isConnected && !source.closest("[inert]") && source !== document.body) source.focus({preventScroll:true});
      }
    }
    if (!source || ctx.reducedMotion() || !document.startViewTransition || navigator.connection?.saveData) return commit();
    const tag = source.matches(".tag");
    const rect = tag && ctx.tags?.crop?.(source);
    let from = source.querySelector("img");
    if (rect) {
      from = document.createElement("div");
      Object.assign(from.style,{position:"fixed",pointerEvents:"none",zIndex:"59",left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px",
        background:`var(--paper) url("${ctx.pageEl("07").querySelector(`.legend__item[data-product=${r.product}] img`).currentSrc}") center/cover`});
      document.body.append(from);
    }
    if (!from || !source.matches(".tag,.legend__item,.index__item,.pagemap__item")) return commit();
    let to;
    const name = tag || source.matches(".legend__item") ? "study" : "hero";
    from.style.viewTransitionName = name;
    const vt = transition = document.startViewTransition(async () => {
      from.style.viewTransitionName = "";
      if (rect) from.remove();
      commit();
      if (ticket !== generation) return;
      const page = ctx.pageEl(r.page);
      const candidates = r.kind === "product" ? ".study.is-current .pic__img"
        : r.kind === "picture" ? ".loupe__box img" : r.kind === "story" ? ".story img"
        : r.kind === "finish" ? ".door__art img" : r.hash === "#feature-15" ? ".popup__card canvas" : ".pic__img,.index__item img";
      to = [...(r.kind === "page" ? page : document).querySelectorAll(candidates)].find(el => {
        const b=el.getBoundingClientRect();
        return b.width && b.bottom > 0 && b.top < innerHeight && !el.closest("[inert]") && getComputedStyle(el).visibility !== "hidden";
      });
      if (to && name === "study") await sharp(to, rect ? from.style.backgroundImage : `url("${from.currentSrc}")`);
      if (to && ticket === generation) to.style.viewTransitionName = name;
    });
    vt.ready.catch(()=>{});
    vt.finished.finally(() => {
      if (to && to.style.viewTransitionName === name) to.style.viewTransitionName = "";
      if (transition === vt) transition = null;
    });
  }
  const address = (r) => ctx.url(r.path) + (r.search || "") + (r.hash || "");
  const same = (a, b) => !!a && !!b && ["path", "search", "hash"].every((k) => (a[k] || "") === (b[k] || ""));
  function cardOf(search) {
    const asked = new URLSearchParams(search), known = new URLSearchParams(), pic = asked.get("card"), shape = asked.get("shape");
    if (pictureIds.has(pic)) known.set("card", pic);
    if (issue.cardShapes.includes(shape)) known.set("shape", shape);
    return `${known}` && { card: { pic: known.get("card"), shape: known.get("shape") }, search: `?${known}`, hash: "#feature-15" };
  }
  function stepsToAsker() {
    for (let d = depth, r = current; r?.card || r?.asked;) { r = returns.get(--d)?.route; if (r && (r.page !== "09" || r.kind !== "page")) return depth - d; }
    return 0;
  }
  function parse(rel) {
    rel = String(rel ?? "");
    let hash = "", search = "";
    const h = rel.indexOf("#"); if (h >= 0) { hash = rel.slice(h); rel = rel.slice(0, h); }
    const s = rel.indexOf("?"); if (s >= 0) { search = rel.slice(s); rel = rel.slice(0, s); }
    rel = rel.replace(/index\.html$/, "").replace(/^\.?\/+/, "");
    if (rel && !rel.endsWith("/")) rel += "/";
    if (rel === "") return { kind: "page", page: "01", path: "", hash };
    const m = rel.match(/^p\/([^/]+)\/(?:([^/]+)\/)?(?:([^/]+)\/)?$/);
    if (!m) return null;
    const page = bySlug.get(m[1]); if (!page) return null;
    const [, , a, b] = m;
    if (!a) return { kind: "page", page: page.id, path: rel, hash, ...(page.id === "09" && cardOf(search)) };
    if (a === "story" && !b) return { kind: "story", page: page.id, path: rel, hash };
    if (a === "finish" && !b && page.id === "10") return { kind: "finish", page: "10", path: rel, hash };
    if (page.id === "07" && productIds.has(a)) {
      const prod = issue.products.find((p) => p.id === a);
      if (!b) return { kind: "product", page: "07", product: a, path: rel, hash };
      if (prod.studies[b]) return { kind: "product", page: "07", product: a, study: b, pic: prod.studies[b], path: rel, hash };
      return null;
    }
    if (reserved.has(a)) return null;
    const pic = issue.pictures[a];
    if (pic && pic.home === page.id && !pic.product && !b) return { kind: "picture", page: page.id, pic: a, path: rel, hash };
    return null;
  }
  function format(r) {
    const { markup } = ctx;
    switch (r.kind) {
      case "page": return r.page === "01" && r.path === "" ? "" : markup.path.page(r.page);
      case "picture": return markup.path.pic(r.pic);
      case "product": return markup.path.product(r.product, r.study);
      case "story": return markup.path.story(r.page);
      case "finish": return markup.path.finish();
    }
    return "";
  }
  function relOf(url) {
    const u = new URL(url, location.href);
    if (u.origin !== ctx.base.origin) return null;
    const b = ctx.base.pathname;
    let p = decodeURIComponent(u.pathname);
    if (!p.startsWith(b)) { if (p + "/" === b) p = b; else return null; }
    return p.slice(b.length) + u.search + u.hash;
  }
  const relFromLocation = () => relOf(location.href) ?? "";
  const descEl = document.querySelector('meta[name="description"]');
  function emit(route, cause, extra = {}) {
    const prev = current; current = route;
    try { const m = ctx.markup.meta(route); document.title = m.title; descEl?.setAttribute("content", m.description); } catch {}
    ctx.bus.emit("route", { route, prev, cause, ...extra });
  }
  const api = {
    parse, format, relOf, same,
    get current() { return current; },
    get askedFrom() { const steps = stepsToAsker(); return steps ? returns.get(depth - steps).route : null; },
    backToAsker() { history.go(-stepsToAsker()); },
    nameCard(pic) {
      if (!current?.card || current.card.pic === pic) return;
      current = parse(current.path + current.search.replace(/card=[^&]*/, `card=${pic}`) + current.hash);
      history.replaceState(history.state, "", address(current));
    },
    openPart(hash) {
      writeAddress();
      returns.set(depth, { source: document.activeElement, scrolls: ctx.turn.current.pages.map((id) => [id, ctx.pageEl(id).scrollTop]), route: current });
      depth++;
      current = { ...current, hash };
      history.pushState({ dot: depth }, "", address(current));
    },
    closePart() {
      const below = returns.get(depth - 1)?.route;
      if (below?.path === current.path && below.hash !== current.hash) history.back(); else api.go({ kind: "page", page: current.page, path: current.path, asked: true }, { replace: true });
    },
    entry() {
      const r = parse(relFromLocation()) || { kind: "page", page: "01", path: "", hash: "" }, shelf = issue.pages.find((p) => p.groups);
      if (r.kind === "picture" && r.page !== shelf.id && shelf.groups.some((g) => g.pics.includes(r.pic))) r.context = shelf.id;
      return r;
    },
    start() {
      const r = api.entry();
      history.replaceState({ dot: 0 }, "", address(r));
      emit(r, "start");
    },
    go(target, { replace = false, origin, via, source, link } = {}) {
      let r;
      if (typeof target === "string") {
        const rel = /^[a-z]+:|^\//i.test(target) ? relOf(target) : target;
        r = rel == null ? null : parse(rel);
      } else if (target) r = { hash: "", ...target, path: target.path ?? format(target) };
      if (!r) return false;
      if (same(r, current)) return false;
      change(r, "go", {origin, via, replace, source, link});
      return true;
    },
    turnTo(page, how) {
      const studio = current.card || current.hash === "#feature-15";
      return api.go({ kind: "page", page }, { ...how, replace: current.kind === "page" && !studio });
    },
    cover(close) {
      writeAddress();
      if (closeSheet) return;
      closeSheet = close;
      if (!leaving) step();
    },
    uncover(then) {
      if (!closeSheet) return then?.();
      closeSheet = null;
      if (leaving) return then?.();
      leaving = then || (() => {});
      history.back();
    },
    back(fallback) {
      if (history.state && history.state.dot > 0) history.back();
      else api.go(fallback || { kind: "page", page: current?.page || "01" }, { replace: true });
    },
  };
  addEventListener("popstate", (e) => {
    pendingAddress = null;
    if (leaving) { const then = leaving; leaving = null; if (closeSheet) step(); return then(); }
    const close = closeSheet, at = e.state?.dot ?? 0;
    if (close) {
      closeSheet = null; close();
      if (at === depth) return;
    }
    if (e.state?.sheet) { leaving = () => {}; return history.back(); }
    depth = at;
    const r = parse(relFromLocation()), left = returns.get(depth);
    if (r) change(same(r, left?.route) ? { ...left.route, place: left.place } : r, "pop");
  });
  addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.target && a.target !== "_self" || a.hasAttribute("download")) return;
    if ((a.getAttribute("href") || "").startsWith("#")) return;
    const rel = relOf(a.href); if (rel == null) return;
    const r = parse(rel); if (!r) return;
    e.preventDefault();
    if (same(r, current)) return;
    api.go(r, { source: r.card ? null : a, link: a, origin: { x: e.clientX, y: e.clientY }, via: "tap" });
  });
  return api;
}
