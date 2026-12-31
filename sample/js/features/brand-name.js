
const SAMPLE = "Your brand", LONGEST = 45;
export function init(ctx) {
  const root = document.documentElement, fields = [...document.querySelectorAll("[data-brand-name]")];
  let name = ctx.brand || SAMPLE, editing = null, told = false, before = "";
  ctx.nameBrand = (part) => {
    for (const el of part.querySelectorAll(".legend__brand,.tag__brand,.product__brand .ph")) el.textContent = name;
    root.toggleAttribute("data-named", !!ctx.brand);
    for (const el of part.querySelectorAll(".ad__art .tag")) {
      const product = ctx.product(el.dataset.product).name, text = `${ctx.brand}\u00a0· ${product.replaceAll(" ", "\u00a0")}`, words = el.querySelector(".tag__name");
      words.replaceChildren(ctx.brand ? "" : product);
      if (ctx.brand) words.append(...halves(text).flatMap((line, i) => [i ? " " : "", Object.assign(document.createElement("span"), { textContent:line })]));
      words.classList.toggle("is-long", text.length > 42);
    }
    for (const el of part.querySelectorAll(".tag[aria-label]")) el.setAttribute("aria-label", `${ctx.product(el.dataset.product).name}, ${name}. Open product`);
  };
  function full() {
    if (told) return;
    told = true;
    ctx.chrome.toast(`A name has ${LONGEST} letters at most.`);
  }
  const ruler = document.createElement("span");
  ruler.className = "ad__write"; ruler.setAttribute("aria-hidden", "true");
  Object.assign(ruler.style, { position:"fixed", left:0, top:0, visibility:"hidden", pointerEvents:"none", whiteSpace:"pre", maxWidth:"none", minWidth:0, fontSize:"100px" });
  document.body.append(ruler);
  const em = (text) => { ruler.textContent = text; return Math.max(.4, ruler.getBoundingClientRect().width / 100 + .12); };
  function lines(words, n) {
    if (n === 1 || words.length === 1) return em(words.join(" "));
    let best = Infinity;
    for (let i = 1; i < words.length; i++) best = Math.min(best, Math.max(em(words.slice(0, i).join(" ")), lines(words.slice(i), n - 1)));
    return best;
  }
  function halves(text) {
    const words = text.split(" ");
    let best = [text, ""], width = Infinity;
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")], w = Math.max(em(pair[0]), em(pair[1]));
      if (w < width) { best = pair; width = w; }
    }
    return best;
  }
  function measure(text) {
    root.classList.toggle("indic", /[\u0900-\u0DFF]/.test(text));
    const words = text.split(" "), pair = halves(text);
    for (const n of [1, 2, 3]) root.style.setProperty("--em" + n, lines(words, n).toFixed(3));
    root.style.setProperty("--em-spread", Math.max(em(pair[0]), pair[1] ? em(pair[1]) : 0).toFixed(3));
  }
  function show() {
    const wide = ctx.isSpread(), [left, right] = halves(name);
    for (const el of fields) {
      if (el === editing) continue;
      const side = el.dataset.brandName, text = !wide || !side ? name : side === "first" ? left : right;
      el.textContent = text;
      el.hidden = !text;
      el.toggleAttribute("data-last", !wide || side !== "first" || !right);
      el.parentElement.style.removeProperty("--half");
    }
  }
  function start(el) {
    if (editing) return;
    editing = el; told = false;
    el.contentEditable = "true";
    try { el.contentEditable = "plaintext-only"; } catch {   }
    if (name !== SAMPLE && el.dataset.brandName) { el.textContent = name; wide(el); other(el, ""); }
    before = clean(el.textContent).trim();
    el.focus({ preventScroll:true });
    const range = document.createRange();
    range.selectNodeContents(el);
    getSelection().removeAllRanges(); getSelection().addRange(range);
  }
  const other = (el, text) => { for (const f of fields) if (f !== el && f.dataset.brandName) f.textContent = text; };
  const wide = (el) => el.parentElement.style.setProperty("--half", em(el.textContent.trim() || SAMPLE).toFixed(3));
  const clean = (text) => text.replace(/\s+/g, " ");
  function typed() {
    const el = editing;
    if (!el) return;
    if (el.textContent.length > LONGEST) {
      el.textContent = el.textContent.slice(0, LONGEST); full();
      getSelection().selectAllChildren(el); getSelection().collapseToEnd();
    }
    if (el.dataset.brandName) { other(el, ""); wide(el); }
    measure(clean(el.textContent).trim() || SAMPLE);
  }
  function tell() {
    root.style.setProperty("--brand", JSON.stringify(name));
    ctx.nameBrand(document);
  }
  function stop() {
    const el = editing;
    if (!el) return;
    const split = el.dataset.brandName && ctx.isSpread(), text = clean(el.textContent).trim();
    if (text !== before && !(split && name === SAMPLE && halves(SAMPLE).includes(text))) {
      name = text || SAMPLE;
      ctx.brand = name === SAMPLE ? "" : name;
      try { if (ctx.brand) sessionStorage.setItem("dot-brand", name); else sessionStorage.removeItem("dot-brand"); } catch {   }
      tell();
    }
    editing = null;
    el.removeAttribute("contenteditable");
    getSelection().removeAllRanges();
    measure(name);
    show();
  }
  for (const el of fields) {
    el.tabIndex = 0;
    el.setAttribute("role", "textbox");
    el.setAttribute("aria-label", "The brand’s name on this advertisement. Type your own");
    el.spellcheck = false;
    el.setAttribute("autocapitalize", "words");
    el.setAttribute("enterkeyhint", "done");
    el.addEventListener("click", () => start(el));
    el.addEventListener("focus", () => { if (el.matches(":focus-visible")) start(el); });
    el.addEventListener("blur", stop);
    el.addEventListener("input", typed);
    el.addEventListener("beforeinput", (e) => {
      if (e.inputType === "insertParagraph" || e.inputType === "insertLineBreak") { e.preventDefault(); return el.blur(); }
      if (!e.data || e.isComposing) return;
      const room = LONGEST - el.textContent.length + String(getSelection()).length;
      if (e.data.length > room) { e.preventDefault(); full(); if (room > 0) document.execCommand("insertText", false, e.data.slice(0, room)); }
    });
    el.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = clean(e.clipboardData?.getData("text/plain") || "").trim();
      if (text) document.execCommand("insertText", false, text);
    });
    el.addEventListener("drop", (e) => e.preventDefault());
    el.addEventListener("keydown", (e) => {
      if (e.key === "Tab") return;
      e.stopPropagation();
      if ((e.key === "Escape" || e.key === "Enter") && !e.isComposing) { e.preventDefault(); el.blur(); }
    });
  }
  matchMedia(ctx.issue.spreadQuery).addEventListener("change", () => { stop(); show(); });
  document.fonts.load('600 100px "Bodoni Moda"').then(() => { measure(name); }, () => {});
  document.fonts.addEventListener("loadingdone", () => measure(name));
  measure(name);
  show();
  if (ctx.brand) tell();
  ctx.bus.on("brand", () => { name = ctx.brand || SAMPLE; tell(); measure(name); show(); });
  addEventListener("pageshow", (e) => {
    const now = e.persisted && !editing ? ctx.store.brandName() : "";
    if (!now || now === name) return;
    name = ctx.brand = now;
    tell(); measure(name); show();
  });
  const places = ctx.pageEl("08").querySelector(".places"), buttons = [...places.querySelectorAll("[data-show]")];
  function choose(place) {
    if (editing) editing.blur();
    if (place === "window") places.dataset.show = place; else delete places.dataset.show;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.show === place));
    ctx.chrome?.ground();
  }
  for (const b of buttons) b.addEventListener("click", () => choose(b.dataset.show));
  ctx.bus.on("route", ({ route, cause }) => {
    if (route.page !== "08") return;
    const place = /^#(room|window)-title$/.exec(route.hash || "")?.[1];
    if (place && cause !== "pop") { choose(place); places.querySelector(route.hash).focus({ preventScroll:true }); }
    else if (route.kind === "story" || route.kind === "picture" && route.pic === "ad-window") choose("window");
  });
}
