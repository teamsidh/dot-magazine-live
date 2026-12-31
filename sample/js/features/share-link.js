
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function init(ctx) {
  const { issue } = ctx, path = ctx.markup.path;
  const host = document.getElementById("overlays") || document.body;
  function describe(s) {
    if (s.kind === "issue") return { kind: "sample", title: issue.title, where: "The sample", path: "", pic: "cover" };
    if (s.kind === "page") {
      const p = ctx.page(s.page);
      return { kind: "page", title: p.title, where: `Page ${p.id}`, path: path.page(p.id), pic: p.hero || null };
    }
    if (s.kind === "product") {
      const p = ctx.product(s.product), study = p.studies[s.study];
      return { kind: study ? "study" : "product", title: p.name, where: study ? issue.studyNames[s.study] : `Product ${p.n}`, path: path.product(p.id, study && s.study), pic: study || p.studies.opening };
    }
    const id = s.id || s.pic, p = ctx.picture(id); if (!p) return null;
    if (p.product) return describe({ kind: "product", product: p.product, study: p.study });
    return { kind: "picture", title: p.label, where: `Page ${p.home}`, path: path.pic(id), pic: id };
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const active = document.activeElement;
    const t = document.createElement("textarea");
    t.value = text;
    t.readOnly = true;
    t.style.cssText = "position:fixed;opacity:0;top:0;left:0";
    (active.closest("dialog") || document.body).append(t);
    try { t.select(); return document.execCommand("copy"); } catch { return false; }
    finally { t.remove(); active.focus({ preventScroll: true }); }
  }
  function makeSheet() {
    const el = document.createElement("dialog");
    el.className = "share-sheet";
    el.setAttribute("aria-labelledby", "share-sheet-title");
    el.innerHTML = `
      <div class="share-sheet__panel tone-paper">
        <div class="share-sheet__head">
          <h2 id="share-sheet-title" class="h2" tabindex="-1" autofocus>Share<span class="stop">.</span></h2>
          <button class="share-sheet__close" type="button" data-dismiss>Close <span aria-hidden="true">×</span></button>
        </div>
        <div class="share-sheet__body"></div>
      </div>`;
    host.append(el);
    const body = el.querySelector(".share-sheet__body");
    let closing = 0;
    function show() {
      clearTimeout(closing); document.querySelector(".share-sheet-ghost")?.remove();
      el.showModal();
      body.scrollTop = 0;
      el.querySelector("h2").focus({ preventScroll: true });
      ctx.router.cover(hide);
      ctx.bus.emit("overlay", { kind: "link", open: true });
    }
    function hide(keep) {
      if (!el.open) return;
      if (keep !== true) ctx.router.uncover();
      if (!ctx.reducedMotion()) {
        clearTimeout(closing);
        document.querySelector(".share-sheet-ghost")?.remove();
        const ghost = document.createElement("div");
        ghost.className = "share-sheet-ghost";
        ghost.setAttribute("aria-hidden", "true"); ghost.inert = true;
        const panel = el.querySelector(".share-sheet__panel"), r = panel.getBoundingClientRect(), twin = panel.cloneNode(true);
        twin.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
        Object.assign(twin.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", margin: 0 });
        ghost.append(twin);
        document.body.append(ghost);
        closing = setTimeout(() => ghost.remove(), 220);
      }
      el.close();
      ctx.bus.emit("overlay", { kind: "link", open: false });
    }
    el.addEventListener("click", (e) => {
      if (e.target === el || e.target.closest("[data-dismiss]")) hide();
    });
    el.addEventListener("cancel", (e) => { e.preventDefault(); hide(); });
    el.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); hide(); }
      if (e.key !== "Tab") return;
      const stops = [...el.querySelectorAll("button:enabled")].filter((n) => n.getClientRects().length);
      const first = stops[0], last = stops.at(-1);
      if (e.shiftKey && (e.target === first || e.target.matches("h2"))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && e.target === last) {
        e.preventDefault(); first.focus();
      }
    });
    return { body, show, hide };
  }
  function makeCard({ pic }) {
    if (ctx.router.go(`${path.page("09")}${pic ? `?card=${pic}` : ""}#feature-15`, { via: "tap" })) return;
    ctx.router.uncover();
    ctx.prepare({ page: "09" }).then(() => pic ? ctx.cardStudio.picture(pic) : ctx.cardStudio.focus());
  }
  let sheet;
  function open(subject = { kind: "issue" }) {
    const d = describe(subject);
    if (!d) return;
    sheet ||= makeSheet();
    const url = new URL(ctx.publicURL(d.path), ctx.base).href;
    const preview = (d.path || "cover").replace(/\/$/, "").replaceAll("/", "--");
    const { body } = sheet;
    body.innerHTML = `
      <img class="share-sheet__thumb" width="1200" height="630" src="${esc(ctx.url("assets/cards/" + preview + ".jpg"))}" alt="">
      <p class="share-sheet__where">Opens <strong>${esc(`${d.title} · ${d.where}`)}</strong></p>
      <p class="share-sheet__url">${esc(url).replace(/[^:/]\//g, (end) => end + "<wbr>")}</p>
      <div class="share-sheet__actions">
        <button class="btn btn--solid" type="button" data-copy>Copy ${d.kind} link</button>
        ${navigator.share ? '<button class="btn" type="button" data-native>Share link</button>' : ""}
        <button class="btn" type="button" data-card>Make a card</button>
      </div>
      <p class="share-sheet__status" role="status"></p>`;
    const status = body.querySelector(".share-sheet__status");
    body.querySelector("[data-copy]").onclick = async () => {
      status.textContent = await copy(url) ? "Link copied." : "Select the link above to copy it manually.";
    };
    const native = body.querySelector("[data-native]");
    if (native) native.onclick = async () => {
      status.textContent = "";
      try { await navigator.share({ title: d.title + " · " + issue.title, url }); }
      catch (err) { if (err.name !== "AbortError") status.textContent = "Sharing did not open. Try copying the link."; }
    };
    body.querySelector("[data-card]").onclick = () => { sheet.hide(true); makeCard(d); };
    sheet.show();
  }
  ctx.bus.on("route", () => sheet?.hide());
  ctx.share = { open, describe, copy };
}
