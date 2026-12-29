
import { CONTACT } from "./data.js";
import { copyMessage } from "./take-part.js";
const STORE = "dot:copy";
const NAMES = ["name", "mobile", "email", "studio", "about", "address", "city", "pin"], PRINT = NAMES.slice(3);
export function initFreeCopy({ quiet = (el) => el && el.focus({ preventScroll: true }) } = {}) {
  const box = document.getElementById("ask"), root = document.documentElement;
  const $ = (s, e = box) => e.querySelector(s);
  const form = $("#cpForm"), post = $("#cpPost"), sheet = $(".cp", box), to = $("#cpTo"), fold = $(".cp-open"), narrow = matchMedia("(max-width: 599px)");
  const field = Object.fromEntries(NAMES.map((n) => [n, form.elements[n]])), { email, about } = field;
  const val = (n) => field[n].value.replace(/\s+/g, " ").trim(), wantsPrint = () => PRINT.some(val);
  const off = [], listen = (t, type, fn, opts) => { t.addEventListener(type, fn, opts); off.push(() => t.removeEventListener(type, fn, opts)); };
  const remember = () => { try { sessionStorage.setItem(STORE, JSON.stringify({ ...Object.fromEntries(NAMES.map((n) => [n, field[n].value])), open: form.classList.contains("is-open") })); } catch (e) {   } };
  const recall = () => {
    let o = {}; try { o = JSON.parse(sessionStorage.getItem(STORE) || "{}") || {}; } catch (e) { o = {}; }
    NAMES.forEach((n) => { if (typeof o[n] === "string" && !field[n].value) field[n].value = o[n]; });
    unfold(!!o.open);
  };
  const line = Object.fromEntries(Array.from(to.children, (p) => [p.dataset.line, p]));
  const blank = { name: line.name.textContent, studio: line.studio.textContent, address: line.address.textContent };
  const over = () => to.scrollHeight - to.clientHeight;
  function fit() {
    to.classList.remove("is-long"); sheet.style.removeProperty("--grow");
    let k = 1; do to.style.setProperty("--k", k.toFixed(2)); while (over() > 1 && (k -= 0.04) > 0.4);
    if (over() > 1) to.classList.add("is-long");
    if (over() > 1) sheet.style.setProperty("--grow", over() + 4 + "px");
  }
  function write() {
    for (const n of ["name", "studio", "address"]) { const v = val(n); line[n].textContent = v || blank[n]; line[n].classList.toggle("is-blank", !v); }
    const place = [val("city"), val("pin")].filter(Boolean).join(" ");
    line.place.textContent = place; line.place.hidden = !place;
    post.classList.toggle("is-posted", !!(val("address") || place));
    fit();
  }
  function fitEmail() {
    const row = email.parentElement, size = () => parseFloat(getComputedStyle(email).fontSize) * Math.min(1, email.clientWidth / email.scrollWidth);
    email.style.removeProperty("--fs"); row.classList.remove("is-tight");
    if (size() < 14) row.classList.add("is-tight");
    if (email.scrollWidth > email.clientWidth) email.style.setProperty("--fs", Math.max(14, Math.floor(size() * 2) / 2) + "px");
  }
  const grows = CSS.supports("field-sizing", "content");
  function fitAbout() {
    if (/\n/.test(about.value)) about.value = about.value.replace(/\s*\n\s*/g, " ");
    if (!grows) { about.style.height = "auto"; about.style.height = about.scrollHeight + "px"; }
  }
  const fitAll = () => { fit(); fitEmail(); fitAbout(); };
  function unfold(on) { fold.setAttribute("aria-expanded", String(on)); form.classList.toggle("is-open", on); fitAbout(); }
  listen(fold, "click", () => { unfold(fold.getAttribute("aria-expanded") !== "true"); remember(); });
  const folded = () => narrow.matches && !form.classList.contains("is-open");
  const vv = window.visualViewport, shown = () => (vv ? [vv.offsetTop, vv.offsetTop + vv.height] : [0, window.innerHeight]);
  function clear() {
    const el = document.activeElement; if (!narrow.matches || !$("#cpPrint").contains(el)) return;
    const [head, foot] = shown(), strip = post.offsetHeight - post.clientWidth * 0.71, lift = Math.max(0, strip - (foot - head) * 0.48);
    sheet.style.setProperty("--lift", lift + "px"); sheet.style.setProperty("--strip", strip - lift + "px");
    const r = el.closest(".cp-f").getBoundingClientRect(), high = Math.max(post.getBoundingClientRect().bottom + 6 - r.top, 0), low = r.bottom + 14 - foot;
    const by = high ? -high : Math.min(Math.max(low, 0), r.top - (head + strip - lift + 6));
    if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: "instant" });
  }
  listen(post, "mousedown", (e) => e.preventDefault());
  let led = false;
  for (const type of ["touchmove", "wheel"]) listen(window, type, () => { led = false; }, { passive: true });
  const reclear = () => { if (led) clear(); };
  const typing = () => root.classList.toggle("tp-typing", (narrow.matches && $("#cpPrint").contains(document.activeElement)) || !!document.querySelector("#join .tp-stage.is-held"));
  listen($("#cpPrint"), "focusin", () => { led = true; typing(); requestAnimationFrame(clear); });
  listen($("#cpPrint"), "focusout", () => setTimeout(typing, 60));
  listen(about, "focus", () => about.scrollIntoView({ block: "nearest" }));
  const seen = () => post.style.setProperty("--seen", vv.offsetTop + "px");
  if (vv) for (const type of ["resize", "scroll"]) listen(vv, type, () => { seen(); reclear(); });
  listen(window, "resize", () => { typing(); requestAnimationFrame(reclear); }, true);
  const digits = (v) => (v.match(/\p{Nd}/gu) || []).length, forPrint = (words) => (v) => (!v && wantsPrint() ? words : "");
  const CHECK = {
    name: (v) => (v ? "" : "Type your name first."),
    mobile: (v) => (!v ? "Add your mobile number." : digits(v) < 8 ? "This number looks too short." : ""),
    email: (v) => (!v ? "Add your email." : !/^[^\s@]+@[^\s@]+\.[^\s@.,;:]{2,}$/.test(v) ? "Check your email, please." : ""),
    studio: forPrint("Add your studio’s name."),
    about: forPrint("Add one line about your studio."),
    address: forPrint("Add the address we post to."),
    city: forPrint("Add the city."),
    pin: (v) => (!v ? forPrint("Add the PIN.")(v) : digits(v) !== 6 ? "Six digits, please." : ""),
  };
  function fault(n, words) {
    const el = field[n], err = document.getElementById(el.id + "Err");
    if (words) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    err.textContent = words; err.hidden = !words;
  }
  function complete() {
    const missing = NAMES.filter((n) => { const words = CHECK[n](val(n)); fault(n, words); return words; });
    if (!missing.length) return true;
    if (folded() && missing.some((n) => PRINT.includes(n))) unfold(true);
    field[missing[0]].focus(); return false;
  }
  const wa = $('[data-send="wa"]'), mail = $('[data-send="mail"]'), note = $(".cp-note"), idle = note.textContent, out = $(".tp-out"), again = $(".tp-again"), copy = $(".tp-copy");
  function message() {
    const print = wantsPrint(), { drafts } = CONTACT;
    return [drafts.copy, print && drafts.print, "Name: " + val("name"), "Mobile: " + val("mobile"), "Email: " + val("email"),
      print && "Studio: " + val("studio"), print && "About the studio: " + val("about"), print && "Postal address: " + [val("address"), val("city"), val("pin")].filter(Boolean).join(", ")].filter(Boolean).join("\n");
  }
  function drafts() {
    const m = encodeURIComponent(message());
    wa.href = CONTACT.whatsapp[0].href + "?text=" + m;
    mail.href = "mailto:" + CONTACT.email + "?subject=" + encodeURIComponent("My free copy of DOT. Magazine, Issue 01") + "&body=" + m;
  }
  listen(form, "click", (e) => {
    const a = e.target.closest("[data-send]"); if (!a) return;
    if (!complete()) { e.preventDefault(); return; }
    drafts(); note.textContent = note.dataset[a.dataset.send]; note.classList.add("said");
    again.href = a.href; if (a === mail) again.removeAttribute("target"); else again.target = "_blank";
    out.hidden = false; out.scrollIntoView({ block: "nearest" });
  });
  listen(copy, "click", () => copyMessage(copy, message(), quiet));
  listen(form, "submit", (e) => { e.preventDefault(); wa.click(); });
  listen(form, "keydown", (e) => {
    const i = NAMES.indexOf(e.target.name); if (e.key !== "Enter" || i < 0 || e.isComposing || e.keyCode === 229) return;
    e.preventDefault(); if (e.repeat) return;
    if (i === NAMES.length - 1 || (e.target === email && folded())) { e.target.blur(); wa.click(); } else field[NAMES[i + 1]].focus();
  });
  listen(form, "input", (e) => {
    write(); fitEmail(); fitAbout(); led = true; clear(); drafts(); remember();
    NAMES.forEach((n) => { if (field[n].hasAttribute("aria-invalid") && (field[n] === e.target || !wantsPrint())) fault(n, CHECK[n](val(n))); });
    if (!out.hidden) { out.hidden = true; note.textContent = idle; note.classList.remove("said"); }
  });
  recall(); write(); fitEmail(); fitAbout(); drafts();
  if (document.fonts) document.fonts.ready.then(fitAll);
  let wide = "";
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => { const now = post.clientWidth + " " + form.clientWidth; if (now !== wide) { wide = now; fitAll(); } });
    ro.observe(post); ro.observe(form); off.push(() => ro.disconnect());
  }
  return () => { root.classList.remove("tp-typing"); off.splice(0).forEach((fn) => fn()); };
}
