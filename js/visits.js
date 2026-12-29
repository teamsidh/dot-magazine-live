
(() => {
  if (location.hostname !== "dot-magazine.dezignbank.com") return;
  const KEY = "phc_u8V5CZcSx6UfMzocudv9j8ABBMWjtxwHvmULgaZpULK8", waiting = [];
  let counter = null;
  const count = (action) => { if (counter) counter.capture("magazine_action", { action }); else waiting.push(action); };
  let visit = "dot-" + Array.from(crypto.getRandomValues(new Uint8Array(14)), (n) => (n % 36).toString(36)).join(""), from = "";
  try {
    const asked = new URLSearchParams(location.search).get("utm_source");
    if (/^[a-z]{2,16}([-_][a-z]{2,16}){0,2}$/.test(asked || "")) sessionStorage.setItem("dot_from", asked);
    from = sessionStorage.getItem("dot_from") || "";
    visit = sessionStorage.getItem("dot_visit") || visit; sessionStorage.setItem("dot_visit", visit);
  } catch (err) {   }
  const account = document.getElementById("account");
  if (account) { const to = new URL(account.href); to.searchParams.set("utm_id", visit); if (from) to.searchParams.set("utm_term", from); account.href = to.href; }
  const start = () => {
    const s = document.createElement("script");
    s.src = "https://us-assets.i.posthog.com/static/array.js"; s.async = true; s.crossOrigin = "anonymous";
    s.onload = () => {
      window.posthog.init(KEY, {
        api_host: "https://us.i.posthog.com", ui_host: "https://us.posthog.com", defaults: "2026-08-30",
        persistence: "sessionStorage", person_profiles: "identified_only",
        capture_pageview: "history_change", capture_pageleave: true,
        autocapture: false, rageclick: false, capture_dead_clicks: false, capture_heatmaps: false, capture_exceptions: false, capture_performance: false,
        disable_session_recording: true, disable_surveys: true, advanced_disable_flags: true, disable_external_dependency_loading: true,
        loaded: (p) => { p.register({ application: "dot-magazine", dot_visit: visit }); counter = p; waiting.splice(0).forEach(count); },
      });
    };
    document.head.append(s);
  };
  const soon = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 600));
  if (document.readyState === "complete") soon(); else addEventListener("load", soon, { once: true });
  const home = /^\/(index\.html)?$/.test(location.pathname), sample = new URL("/sample/", location.origin).href;
  const toSample = (href) => { try { return home && new URL(href, document.baseURI).href.startsWith(sample); } catch (err) { return false; } };
  addEventListener("click", (e) => {
    const t = e.target instanceof Element ? e.target.closest("a[href], button") : null; if (!t) return;
    const href = t.getAttribute("href") || "", door = t.closest('[data-panel="featured"]') ? "project" : t.closest('[data-panel="brands"]') ? "brand" : t.closest("#ask") ? "free_copy" : "other";
    if (t.getAttribute("role") === "tab") return;
    if (/^https:\/\/wa\.me\//.test(href)) { if (!e.defaultPrevented) count("whatsapp_" + door); }
    else if (/^mailto:/.test(href)) { if (!e.defaultPrevented) count("email_" + door); }
    else if (/^https:\/\/app\.dezignbank\.com\/signup/.test(href)) count("create_account");
    else if (/^https:\/\/app\.dezignbank\.com/.test(href)) count("visit_dezignbank");
    else if (/#featured$/.test(href)) count("go_to_get_featured");
    else if (/#brands$/.test(href)) count("go_to_request_to_join");
    else if (/#ask$/.test(href)) count("go_to_free_copy");
    else if (href && toSample(href)) count("open_sample");
    else if (t.id === "play") count("play_film");
    else if (t.matches("[data-save]")) count("card_save");
    else if (t.matches("[data-share]")) count("card_share");
    else if (t.matches("[data-film]")) count("card_film");
    else if (t.matches(".brands")) count("brands_switch");
  });
})();
