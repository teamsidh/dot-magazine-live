
import { init as popUp } from "./popup.js";
export function init(root, { quiet = () => false, change = (fn) => fn(), turned = () => {} } = {}) {
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const stage = $(".sp-stage"), canvas = $(".sp-canvas"), stops = $$(".sp-stop");
  const off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  let dead = false, used = null, later = 0;
  const sample = new URL(root.dataset.sample, document.baseURI);
  for (const a of $$("[data-to]")) a.setAttribute("href", new URL(a.dataset.to, sample).href);
  let again = null;
  on(window, "focus", () => { again = document.activeElement; setTimeout(() => { again = null; }); });
  on(root, "focusin", (e) => { if (quiet() || e.target === again || e.target.tabIndex < 0) e.stopImmediatePropagation(); }, true);
  const pop = popUp(root);
  on(root, "focusin", (e) => {
    if (!e.target.matches(":focus-visible") || !stage.contains(e.target)) return;
    const y = stage.getBoundingClientRect().top; if (Math.abs(y) > 1) window.scrollBy({ top: y, behavior: "instant" });
  });
  const io = new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) return; io.disconnect(); if (!canvas.getContext("webgl2")) change(() => api.destroy()); }, { rootMargin: "160% 0px" });
  io.observe(root); off.push(() => io.disconnect());
  const here = () => +root.dataset.stop || 0;
  function keep(sure) {
    clearTimeout(later); later = 0;
    const r = root.getBoundingClientRect(), h = stage.offsetHeight; if (dead || !h || r.top > h * 0.5 || r.bottom < h * 0.5) return;
    if (sure !== true && location.hash !== "#sample") { later = setTimeout(keep, 700); return; }
    const p = [+(-r.top / Math.max(1, r.height - h)).toFixed(5), pop.rest ?? here()], was = history.state && history.state.dotSample;
    if (location.hash === "#sample" && Array.isArray(was) && was[0] === p[0] && was[1] === p[1]) return;
    try { history.replaceState({ ...history.state, dotSample: p, dotStill: null }, "", location.pathname + location.search + "#sample"); } catch (e) {   }
  }
  on(window, "scroll", () => { clearTimeout(later); later = setTimeout(keep, 180); }, { passive: true });
  const mo = new MutationObserver(() => { clearTimeout(later); later = setTimeout(keep, 180); turned(); });
  mo.observe(root, { attributes: true, attributeFilter: ["data-stop"] }); off.push(() => mo.disconnect());
  on(root, "click", (e) => { const a = e.target.closest("a"); if (a) used = a; }, true);
  const api = {
    keep,
    async warm() {
      const at = { base: canvas.dataset.kit, art: canvas.dataset.art };
      for (const [, folder, name] of String(popUp).matchAll(/\b(base|art) \+ '([\w./-]+)'/g)) {
        if (dead) return;
        try { await (await fetch(at[folder] + name, { priority: "low" })).blob(); } catch (e) {   }
      }
    },
    seen: (ms) => new Promise((done) => {
      const end = performance.now() + ms, look = () => { if (dead || root.classList.contains("is-gl") || performance.now() > end) done(); else setTimeout(look, 40); };
      look();
    }),
    get el() { return here() ? stops[here()] : root; },
    get link() {
      const s = stops[here()], mine = used && used.tabIndex >= 0 && (s.contains(used) || used.closest(".sp-acts"));
      return mine ? used : s.querySelector("a[href]") || $(".sp-acts a");
    },
    destroy() { if (dead) return; dead = true; clearTimeout(later); off.forEach((f) => f()); pop.destroy(); root.classList.remove("is-live"); },
  };
  return api;
}
