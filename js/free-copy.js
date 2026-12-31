
import { CONTACT } from "./data.js";
import { aloud, copyMessage } from "./take-part.js";
const STORE = "dot:copy";
const NAMES = ["name", "mobile", "email", "studio", "about", "address", "city", "pin"], PRINT = NAMES.slice(3);
export function initFreeCopy({ quiet = (el) => el && el.focus({ preventScroll: true }) } = {}) {
  const box = document.getElementById("ask"), root = document.documentElement;
  const $ = (s, e = box) => e.querySelector(s);
  const form = $("#cpForm"), post = $("#cpPost"), sheet = $(".cp", box), to = $("#cpTo"), fold = $(".cp-open"), narrow = matchMedia("(max-width: 599px)");
  const field = Object.fromEntries(NAMES.map((n) => [n, form.elements[n]])), { email, about } = field;
  const val = (n) => field[n].value.replace(/\s+/g, " ").trim(), wantsPrint = () => !folded();
  const still = matchMedia("(prefers-reduced-motion: reduce)"); let sent = "", ink = 0;
  const off = [], listen = (t, type, fn, opts) => { t.addEventListener(type, fn, opts); off.push(() => t.removeEventListener(type, fn, opts)); };
  const remember = () => { try { sessionStorage.setItem(STORE, JSON.stringify({ ...Object.fromEntries(NAMES.map((n) => [n, field[n].value])), open: form.classList.contains("is-open"), sent })); } catch (e) {   } };
  const recall = () => {
    let o = {}; try { o = JSON.parse(sessionStorage.getItem(STORE) || "{}") || {}; } catch (e) { o = {}; }
    NAMES.forEach((n) => { if (typeof o[n] === "string" && !field[n].value) field[n].value = o[n]; });
    unfold(!!o.open);
    let back = false; try { back = performance.getEntriesByType("navigation")[0].type !== "navigate"; } catch (e) {   }
    if (back && /^(wa|mail)$/.test(o.sent) && !NAMES.some((n) => CHECK[n](val(n)))) { tell(o.sent); shut(o.sent); }
  };
  const line = Object.fromEntries(Array.from(to.children, (p) => [p.dataset.line, p]));
  const blank = { name: line.name.textContent, studio: line.studio.textContent, address: line.address.textContent, email: "Your email" };
  const over = () => to.scrollHeight - to.clientHeight;
  function fit() {
    to.classList.remove("is-long"); sheet.style.removeProperty("--grow");
    const m = line.studio, one = m.querySelector("wbr") ? m.style : null; m.style.fontSize = m.style.whiteSpace = "";
    if (one) { one.whiteSpace = "nowrap"; const s = m.clientWidth / m.scrollWidth; if (s < 0.7) one.whiteSpace = ""; else if (s < 1) one.fontSize = Math.floor(s * 98) / 100 + "em"; }
    let k = 1; do to.style.setProperty("--k", k.toFixed(2)); while (over() > 1 && (k -= 0.04) > 0.4);
    if (over() > 1) to.classList.add("is-long");
    if (over() > 1) sheet.style.setProperty("--grow", over() + 4 + "px");
  }
  function write() {
    for (const n of ["name", "studio", "address"]) { const v = val(n); line[n].textContent = v || blank[n]; line[n].classList.toggle("is-blank", !v); }
    const place = [val("city"), val("pin")].filter(Boolean).join(" ");
    line.place.textContent = place; line.place.hidden = !place;
    const print = post.classList.contains("is-shut") ? wantsPrint() : !folded(), mail = !print && val("email"); line.address.hidden = !print; if (!print) line.place.hidden = true;
    if (!print && !mail) { line.studio.textContent = blank.email; line.studio.classList.add("is-blank"); }
    if (mail) { const at = mail.lastIndexOf("@"); line.studio.replaceChildren(mail.slice(0, at < 0 ? undefined : at), document.createElement("wbr"), at < 0 ? "" : mail.slice(at)); line.studio.classList.remove("is-blank"); }
    fit();
  }
  function rise() { if (root.classList.contains("is-jumping")) { const t = setTimeout(rise, 120); off.push(() => clearTimeout(t)); } else post.classList.add("is-up"); }
  if (typeof IntersectionObserver === "function") {
    const eye = new IntersectionObserver((es) => { if (es.some((e) => e.intersectionRatio >= 0.5 || e.intersectionRect.height > window.innerHeight * 0.5)) { eye.disconnect(); rise(); } }, { threshold: [0.2, 0.35, 0.5] });
    const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); box.classList.add("is-near"); } }, { rootMargin: "100% 0px" });
    eye.observe(post); near.observe(box); off.push(() => { eye.disconnect(); near.disconnect(); });
  } else { box.classList.add("is-near"); rise(); }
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
  function folded() { return !form.classList.contains("is-open"); }
  function unfold(on) { fold.setAttribute("aria-expanded", String(on)); form.classList.toggle("is-open", on); write(); fitEmail(); fitAbout(); }
  const end = $(".cp-end"), born = $("#cpPrint");
  listen(fold, "click", () => {
    const on = folded(), moves = !narrow.matches && root.classList.contains("motion") && !!form.animate, was = end.getBoundingClientRect().top;
    post.classList.remove("is-asked"); unfold(on); drafts(); mend(); calm(); remember();
    if (on && !narrow.matches) { const by = Math.min($(".cp-note").getBoundingClientRect().bottom + 5 - window.innerHeight, fold.getBoundingClientRect().top - 84); if (by > 1) window.scrollBy({ top: by, behavior: still.matches ? "auto" : "smooth" }); }
    if (!moves) return;
    end.animate([{ transform: `translateY(${was - end.getBoundingClientRect().top}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.7,.1,1)" });
    if (on) { born.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 620 }); void post.offsetWidth; post.classList.add("is-asked"); }
  });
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
    email: (v) => (!v ? "Add your email." : /\.\.|^\.|\.@/.test(v) || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.,;:]{2,}$/.test(v) ? "Check your email, please." : ""),
    studio: forPrint("Add your studio’s name."),
    about: forPrint("Add one line about your studio."),
    address: forPrint("Add the address we post to."),
    city: forPrint("Add the city."),
    pin: (v) => (!v ? forPrint("Add the PIN.")(v) : wantsPrint() && digits(v) !== 6 ? "Six digits, please." : ""),
  };
  function fault(n, words) {
    const el = field[n], err = document.getElementById(el.id + "Err");
    if (words) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
    err.textContent = words; err.hidden = !words;
  }
  const only = $(".cp-only");
  function offer() { const n = PRINT.find((x) => field[x].hasAttribute("aria-invalid")); only.hidden = !n; if (n && only.parentNode !== field[n].parentNode) field[n].parentNode.append(only); }
  listen(only, "click", () => { fold.click(); quiet(wa); });
  const mend = (el) => { NAMES.forEach((n) => { if (field[n].hasAttribute("aria-invalid") && (field[n] === el || !wantsPrint())) fault(n, CHECK[n](val(n))); }); offer(); };
  function complete() {
    const missing = NAMES.filter((n) => { const words = CHECK[n](val(n)); fault(n, words); return words; }); offer();
    if (!missing.length) return true;
    field[missing[0]].focus(); return false;
  }
  const wa = $('[data-send="wa"]'), mail = $('[data-send="mail"]'), note = $(".cp-note"), idle = note.textContent, out = $(".tp-out"), again = $(".tp-again"), copy = $(".tp-copy");
  function message() {
    const print = wantsPrint(), { drafts } = CONTACT;
    return [drafts.copy, print && drafts.print, "Name: " + val("name"), "Mobile: " + val("mobile"), "Email: " + val("email"),
      print && "Studio: " + val("studio"), print && "About the studio: " + val("about"), print && "Postal address: " + [val("address"), val("city"), val("pin")].filter(Boolean).join(", ")].filter(Boolean).join("\n");
  }
  const asks = $("[data-copy]");
  function drafts() {
    const m = encodeURIComponent(message()); asks.textContent = wantsPrint() ? "the printed copy" : "the digital copy";
    wa.href = CONTACT.whatsapp[0].href + "?text=" + m;
    mail.href = "mailto:" + CONTACT.email + "?subject=" + encodeURIComponent("My free copy of DOT. Magazine, Issue 01") + "&body=" + m;
  }
  function calm() {
    if (sent) { shut(""); remember(); } if (out.hidden) return;
    const el = document.activeElement, was = el.getBoundingClientRect().top; out.hidden = true; note.textContent = idle; note.classList.remove("said");
    const by = el.getBoundingClientRect().top - was; if (narrow.matches && by && form.contains(el)) window.scrollBy({ top: by, behavior: "instant" });
  }
  function tell(by) {
    drafts(); note.textContent = note.dataset[by].replace("your draft", "your draft for the digital " + (wantsPrint() ? "and the printed " : "") + "copy"); note.classList.add("said"); aloud(note, $(".cp-done span"));
    again.href = by === "mail" ? mail.href : wa.href; if (by === "mail") again.removeAttribute("target"); else again.target = "_blank";
    out.hidden = false;
  }
  listen(form, "click", (e) => {
    const a = e.target.closest("[data-send]"); if (!a) return;
    if (!complete()) { e.preventDefault(); return; }
    const el = document.activeElement; if (NAMES.includes(el.name)) el.blur();
    tell(a.dataset.send); shut(a.dataset.send); remember();
    asked = performance.now(); seek(); if (!beside.matches) once();
  });
  let asked = 0, askedT = 0; const beside = matchMedia("(min-width: 1180px)");
  function seek() {
    const top = Math.min(0, post.getBoundingClientRect().top - 64), low = out.getBoundingClientRect().bottom + 16 - window.innerHeight, by = beside.matches ? Math.max(top, low) : top;
    if (Math.abs(by) > 8) window.scrollBy({ top: by, behavior: still.matches ? "auto" : "smooth" });
  }
  const once = () => { clearTimeout(askedT); askedT = setTimeout(() => { if (asked && sent) seek(); asked = 0; }, 1000); };
  listen(window, "resize", () => { if (!asked || performance.now() - asked > 1500) return; once(); });
  for (const type of ["touchmove", "wheel"]) listen(window, type, () => { asked = 0; }, { passive: true });
  function shut(by) {
    clearTimeout(ink); sent = by; post.classList.remove("is-asked"); post.classList.toggle("is-shut", !!by); post.classList.toggle("was-shut", !by); write();
    if (!by) post.classList.remove("is-marked"); else print(still.matches ? 0 : 1250);
  }
  function print(ms) { clearTimeout(ink); ink = setTimeout(() => { if (sent && document.visibilityState !== "hidden") post.classList.add("is-marked"); }, ms); }
  listen(document, "visibilitychange", () => { if (sent && document.visibilityState !== "hidden") print(420); });
  listen(post, "click", () => { if (sent) { shut(""); remember(); } });
  listen(copy, "click", () => copyMessage(copy, message(), quiet));
  listen(form, "submit", (e) => { e.preventDefault(); wa.click(); });
  listen(form, "keydown", (e) => {
    const i = NAMES.indexOf(e.target.name); if (e.key !== "Enter" || i < 0 || e.isComposing || e.keyCode === 229) return;
    e.preventDefault(); if (e.repeat) return;
    if (i === NAMES.length - 1 || (e.target === email && folded())) { e.target.blur(); wa.click(); } else field[NAMES[i + 1]].focus();
  });
  listen(form, "input", (e) => {
    write(); fitEmail(); fitAbout(); led = true; clear(); drafts(); remember();
    mend(e.target); calm();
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
