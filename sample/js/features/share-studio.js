
const FORMATS = {
  story: { w: 1080, h: 1920, name: "Story", ratio: "9:16" },
  square: { w: 1080, h: 1080, name: "Square", ratio: "1:1" },
  portrait: { w: 1080, h: 1350, name: "4:5", ratio: "4:5" },
  landscape: { w: 1200, h: 630, name: "Landscape", ratio: "1.91:1" },
};
const TONES = { paper: "#F6F1E7", ink: "#141312", indigo: "#1D2F55", terracotta: "#8F3418", cobalt: "#1F48B8" };
const PAPER = "#F6F1E7", INK = "#141312", ORANGE = "#E8490F", PAPER2 = "#EDE5D6";
const BRAND_PAGES = new Set(["05", "06", "07", "08", "10"]);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function init(ctx) {
  const { issue, manifest } = ctx;
  const P = issue.pictures;
  const pageOf = (id) => issue.pages.find((p) => p.id === id);
  const productOf = (id) => issue.products.find((p) => p.id === id);
  const host = document.getElementById("overlays") || document.body;
  const thumbOfPage = (p) => p.hero || (p.id === "02" ? "tower-lines" : (p.groups?.[1]?.pics[0] || "cover"));
  function describe(s) {
    if (s.kind === "issue") {
      return { key: "issue", kind: "issue", title: issue.title, line: `${issue.issueLine} · ${issue.edition}. Ten pages, every feature.`, credit: issue.credit,
        path: "", tone: TONES.paper, art: { type: "pic", id: "cover" }, where: "The issue", file: "issue" };
    }
    if (s.kind === "page") {
      const p = pageOf(s.page);
      let art;
      if (p.id === "02") art = { type: "mosaic", ids: [...new Set(issue.features.map((f) => f.thumb).filter(Boolean))].slice(0, 12) };
      else if (p.id === "09") art = { type: "mosaic", ids: p.groups.flatMap((g) => g.pics).slice(0, 12) };
      else art = { type: "pic", id: p.hero };
      const brand = BRAND_PAGES.has(p.id);
      return { key: `page:${p.id}`, kind: "page", title: p.title, line: `Page ${p.id} of ${String(issue.pages.length).padStart(2, "0")}${brand ? " · A place for Your brand" : ""}`,
        credit: issue.credit, path: ctx.markup.path.page(p.id), tone: TONES[p.tone] || PAPER, art, where: `Page ${p.id}`, file: p.slug };
    }
    if (s.kind === "product") {
      const pr = productOf(s.product);
      if (s.study && pr.studies[s.study]) {
        const id = pr.studies[s.study], pic = P[id];
        return { key: `product:${pr.id}:${s.study}`, kind: "product", title: pr.name, line: pic.caption, credit: `${pr.brand} · ${pic.credit || issue.credit}`,
          path: ctx.markup.path.product(pr.id, s.study), tone: PAPER, art: { type: "pic", id }, where: issue.studyNames[s.study], file: `${pr.id}-${s.study}` };
      }
      return { key: `product:${pr.id}`, kind: "product", title: pr.name, line: pr.line, credit: `${pr.brand} · ${issue.credit}`,
        path: ctx.markup.path.product(pr.id), tone: PAPER, art: { type: "contact", ids: ["opening", "detail", "texture", "loop"].map((k) => pr.studies[k]) }, where: `Product ${pr.n}`, file: pr.id };
    }
    const id = s.id || s.pic, pic = P[id]; if (!pic) return null;
    if (pic.product) return describe({ kind: "product", product: pic.product, study: pic.study });
    const home = pageOf(pic.home);
    return { key: `picture:${id}`, kind: "picture", title: pic.label, line: pic.caption, credit: pic.credit || issue.credit,
      path: ctx.markup.path.pic(id), tone: TONES[home.tone] || PAPER, art: { type: "pic", id }, where: `Page ${home.id}`, file: id };
  }
  const subjectName = (d) => `${d.title} · ${d.where}`;
  const urlOf = (d) => new URL(ctx.publicURL(d.path), ctx.base).href;
  const copyLabel = d => "Copy " + (d.kind === "product" && d.art.type === "pic" ? "study" : d.kind) + " link";
  const cache = new Map();
  function image(url) {
    if (!cache.has(url)) cache.set(url, new Promise((res, rej) => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = () => rej(new Error(url)); i.src = url; }));
    return cache.get(url);
  }
  const picUrl = (id, want = 1600) => { const m = manifest[id]; const w = m.widths.find((x) => x >= want) || m.widths[m.widths.length - 1]; return ctx.url(`assets/pics/${id}-${w}.webp`); };
  const thumbUrl = (id, s = 360) => ctx.url(`assets/pics/${id}-t${s}.webp`);
  let fontsReady = null;
  const fonts = () => fontsReady ||= Promise.all([
    document.fonts.load('400 80px "Bodoni Moda"'),
    document.fonts.load('400 28px "Poppins"'), document.fonts.load('600 24px "Poppins"'),
  ]).catch(() => {});
  const logo = () => image(ctx.url("assets/logo/dot-logo.svg"));
  function layoutOf(fmt) {
    const { w, h } = FORMATS[fmt];
    if (fmt === "landscape") return { w, h, art: { x: 0, y: 0, w: 690, h }, band: { x: 690, y: 0, w: w - 690, h }, pad: 44, side: true };
    const bandH = fmt === "story" ? 660 : fmt === "portrait" ? 420 : 380;
    return { w, h, art: { x: 0, y: 0, w, h: h - bandH }, band: { x: 0, y: h - bandH, w, h: bandH }, pad: fmt === "story" ? 72 : 60, side: false };
  }
  function lines(g, text, width, address = false) {
    const result = [];
    let line = "";
    const parts = address ? text.split(/(?<=[/._-])/) : text.trim().split(/\s+/);
    for (const part of parts) {
      const joined = line && !address ? line + " " + part : line + part;
      if (g.measureText(joined).width <= width) { line = joined; continue; }
      if (line) result.push(line);
      line = "";
      for (const c of part) {
        if (g.measureText(line + c).width > width) { result.push(line); line = ""; }
        line += c;
      }
    }
    if (line) result.push(line);
    if (!address && result.length > 1 && g.measureText(line).width < width * .24) {
      const previous = result.at(-2).split(" ");
      if (previous.length > 2 && g.measureText(previous.at(-1) + " " + line).width <= width) {
        result[result.length - 1] = previous.pop() + " " + line;
        result[result.length - 2] = previous.join(" ");
      }
    }
    return result;
  }
  function imprint(g, d, L, lg) {
    const { band: B, pad, side } = L;
    const story = L.h === FORMATS.story.h;
    const width = B.w - 2 * pad, x = B.x + pad;
    const scale = story ? 1.25 : side ? .9 : 1;
    const type = (size, weight = 400, face = "Poppins") => {
      g.font = weight + " " + size + 'px "' + face + '"';
      g.letterSpacing = "0px";
    };
    g.fillStyle = PAPER;
    g.fillRect(B.x, B.y, B.w, B.h);
    g.textBaseline = "top";
    let y = B.y + pad * .65;
    const lh = 34 * scale;
    g.drawImage(lg, x, y, lh * 3511 / 833, lh);
    type(Math.round(18 * scale), 600);
    g.letterSpacing = "2px";
    g.fillStyle = INK;
    const issueLine = issue.issueLine.toUpperCase();
    g.fillText(issueLine, x + width - g.measureText(issueLine).width, y + 5 * scale);
    y += lh + (side || story ? 36 : 18) * scale;
    const fs = Math.round(18 * scale);
    type(fs);
    const credit = lines(g, d.credit + " · " + issue.edition, width);
    const path = ctx.publicURL(d.path);
    let size = fs, url;
    do {
      type(size, 600);
      url = lines(g, path, width - fs * 1.3, true);
      if (url.length * size * 1.38 <= B.h * .2) break;
      size--;
    } while (size > 1);
    const urlY = B.y + B.h - pad * .55 - url.length * size * 1.38;
    const creditY = urlY - credit.length * fs * 1.38 - 4;
    g.fillStyle = ORANGE;
    g.beginPath();
    g.arc(x + fs * .4, urlY + size * .54, fs * .4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = INK;
    url.forEach((line, i) => g.fillText(line, x + fs * 1.3, urlY + i * size * 1.38));
    type(fs);
    g.fillStyle = "#49443F";
    credit.forEach((line, i) => g.fillText(line, x, creditY + i * fs * 1.38));
    type(Math.round(17 * scale), 600);
    g.letterSpacing = "2px";
    g.fillStyle = TONES.terracotta;
    g.fillText(d.where.toUpperCase(), x, y, width);
    y += (side || story ? 36 : 28) * scale;
    let font = story ? 105 : side ? 60 : L.h === FORMATS.square.h ? 72 : 80;
    let body = story ? 32 : side ? 23 : 25;
    const room = creditY - y - fs * .9;
    let title, caption;
    do {
      type(font, 400, "Bodoni Moda");
      g.letterSpacing = -font * .028 + "px";
      title = lines(g, d.title, width - .3 * font);
      type(body);
      caption = lines(g, d.line, width);
      if (title.length * font * 1.13 + body * (.5 + 1.33 * caption.length) <= room) break;
      if (font <= 42) body = Math.max(10, body - 1);
      font -= 2;
    } while (font > 10);
    type(font, 400, "Bodoni Moda");
    g.letterSpacing = -font * .028 + "px";
    g.fillStyle = INK;
    title.forEach((line, index) => {
      g.fillText(line, x, y);
      if (index === title.length - 1 && !/[.?…]$/.test(line)) {
        g.fillStyle = ORANGE;
        g.fillText(".", x + g.measureText(line).width, y);
      }
      y += font * 1.13;
    });
    type(body);
    g.fillStyle = "#3A3733";
    y += body * .5;
    caption.forEach((line, i) => g.fillText(line, x, y + i * body * 1.33));
  }
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  function placeImage(img, box, mode, point, cap = Infinity) {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const crop = mode === "cover";
    const scale = crop ? Math.max(box.w / iw, box.h / ih) : Math.min(box.w / iw, box.h / ih, cap);
    const w = iw * scale, h = ih * scale;
    const x = crop ? clamp(box.w / 2 - w * point.x, box.w - w, 0) : (box.w - w) * point.x;
    const y = crop ? clamp(box.h / 2 - h * point.y, box.h - h, 0) : (box.h - h) * point.y;
    return { x: box.x + x, y: box.y + y, w, h, freeX: box.w - w, freeY: box.h - h };
  }
  async function draw(canvas, st, scale = 1) {
    const d = st.desc, L = layoutOf(st.format);
    canvas.width = Math.round(L.w * scale); canvas.height = Math.round(L.h * scale);
    const g = canvas.getContext("2d");
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.imageSmoothingQuality = "high";
    const A = L.art;
    g.save(); g.beginPath(); g.rect(A.x, A.y, A.w, A.h); g.clip();
    g.fillStyle = d.tone; g.fillRect(A.x, A.y, A.w, A.h);
    st.geom = null;
    if (d.art.type === "pic") {
      const img = await image(picUrl(d.art.id, Math.max(A.w, A.h) * (scale < 1 ? scale * 2 : 1)));
      if (st.blur) {
        const bg = placeImage(img, A, "cover", { x: 0.5, y: 0.5 });
        g.save(); g.filter = `blur(${Math.round(36 * Math.max(scale, 0.35))}px) saturate(1.1)`;
        g.drawImage(img, bg.x - 40, bg.y - 40, bg.w + 80, bg.h + 80); g.restore();
        g.fillStyle = "rgba(20,19,18,.18)"; g.fillRect(A.x, A.y, A.w, A.h);
        const inner = { x: A.x + A.w * 0.06, y: A.y + A.h * 0.06, w: A.w * 0.88, h: A.h * 0.88 };
        const r = placeImage(img, inner, "contain", st.off, (manifest[d.art.id].w < 900 ? 1.5 : Infinity) * (img.naturalWidth ? manifest[d.art.id].w / img.naturalWidth : 1));
        g.drawImage(img, r.x, r.y, r.w, r.h); st.geom = { ...r, box: inner };
      } else {
        const r = placeImage(img, A, "cover", st.off);
        g.drawImage(img, r.x, r.y, r.w, r.h); st.geom = { ...r, box: A };
      }
    } else if (d.art.type === "mosaic") {
      const ids = d.art.ids, cols = L.side ? 4 : st.format === "story" ? 3 : 4, rows = Math.ceil(ids.length / cols);
      const gap = 12, cell = Math.min((A.w - gap * (cols + 1)) / cols, (A.h - gap * (rows + 1)) / rows);
      const ox = A.x + (A.w - (cell * cols + gap * (cols - 1))) / 2, oy = A.y + (A.h - (cell * rows + gap * (rows - 1))) / 2;
      const imgs = await Promise.all(ids.map((id) => image(thumbUrl(id, cell * scale > 360 ? 720 : 360)).catch(() => null)));
      imgs.forEach((im, i) => { if (im) g.drawImage(im, ox + (i % cols) * (cell + gap), oy + Math.floor(i / cols) * (cell + gap), cell, cell); });
    } else if (d.art.type === "contact") {
      g.fillStyle = PAPER2; g.fillRect(A.x, A.y, A.w, A.h);
      const ids = d.art.ids, cols = st.format === "square" ? 4 : 2, rows = Math.ceil(ids.length / cols);
      const gap = 28, cw = (A.w - gap * (cols + 1)) / cols, ch = (A.h - gap * (rows + 1)) / rows;
      const imgs = await Promise.all(ids.map((id) => image(picUrl(id, 720)).catch(() => null)));
      imgs.forEach((im, i) => {
        if (!im) return;
        const cell = { x: A.x + gap + (i % cols) * (cw + gap), y: A.y + gap + Math.floor(i / cols) * (ch + gap), w: cw, h: ch - 34 };
        const r = placeImage(im, cell, "contain", { x: 0.5, y: 1 });
        g.drawImage(im, r.x, r.y, r.w, r.h);
        g.fillStyle = INK; g.font = '600 20px "Poppins", sans-serif'; g.textBaseline = "top";
        g.textAlign = "center";
        g.fillText(`${i + 1} · ${issue.studyNames[["opening", "detail", "texture", "loop"][i]]}`.toUpperCase(), cell.x + cell.w / 2, cell.y + cell.h + 10, cell.w);
        g.textAlign = "left";
      });
    }
    g.restore();
    imprint(g, d, L, await logo());
  }
  const pagesList = issue.pages.map((p) => ({ subject: { kind: "page", page: p.id }, thumb: thumbOfPage(p), label: `Page ${p.id}`, title: p.title }));
  const productsList = issue.products.map((p) => ({ subject: { kind: "product", product: p.id }, thumb: p.studies.opening, label: p.name, title: p.name }));
  const picturesList = Object.entries(P).filter(([, p]) => !p.product).map(([id, p]) => ({ subject: { kind: "picture", id }, thumb: id, label: p.label, title: `${p.label}, page ${p.home}` }));
  const LISTS = { page: pagesList, product: productsList, picture: picturesList };
  let uid = 0;
  class Studio {
    constructor(root, initial) {
      this.root = root;
      this.id = "studio-" + ++uid;
      this.st = { format: "story", blur: false };
      this.render();
      this.bind();
      if (root.matches('[data-ui="share-studio"]') && "IntersectionObserver" in window) {
        this.waitForPreview = new IntersectionObserver(entries => {
          if (entries.some(e => e.isIntersecting)) this.activate();
        }, {rootMargin:"100px"});
        this.waitForPreview.observe(this.frame.parentElement);
      }
      this.setSubject(initial);
    }
    render() {
      const id = this.id;
      const radios = Object.entries(FORMATS).map(([k, f]) => `<label class="seg__opt"><input type="radio" name="${id}-fmt" value="${k}"${k === "story" ? " checked" : ""}><span class="seg__btn"><span class="fmt-glyph fmt-glyph--${k}" aria-hidden="true"></span>${f.name}</span></label>`).join("");
      const kinds = [["page", "Page"], ["product", "Product"], ["picture", "Picture"]].map(([k, n]) => `<label class="seg__opt"><input type="radio" name="${id}-kind" value="${k}"><span class="seg__btn">${n}</span></label>`).join("");
      const app = document.createElement("div");
      app.className = "studio__app";
      app.innerHTML = `
        <div class="studio__stage">
          <div class="studio__mat">
            <div class="studio__frame" data-keys tabindex="0" role="img" aria-describedby="${id}-hint">
              <canvas class="studio__canvas" aria-hidden="true"></canvas>
            </div>
          </div>
          <p class="studio__hint" id="${id}-hint"></p>
          <div class="studio__framing">
            <button type="button" data-nudge="-1" aria-label="Move picture left">←</button>
            <button type="button" data-reset>Reset framing</button>
            <button type="button" data-nudge="1" aria-label="Move picture right">→</button>
          </div>
        </div>
        <div class="studio__controls">
          <p class="studio__subject" aria-live="polite"><span class="studio__subject-name"></span><span class="studio__size"></span></p>
          <fieldset class="studio__field"><legend class="label">Format</legend><div class="seg seg--fmt">${radios}</div></fieldset>
          <div class="studio__blur">
            <button class="studio__switch" type="button" role="switch" aria-checked="false" aria-describedby="${id}-blur"><span class="switch" aria-hidden="true"></span>Blur fill</button>
            <span id="${id}-blur" class="vh">Fit the whole picture over a blurred copy.</span>
          </div>
          <details class="studio__pick">
            <summary>Change subject</summary>
            <fieldset class="studio__field"><legend class="vh">Choose a subject</legend><div class="seg seg--kind">${kinds}</div>
              <div class="studio__choices" data-no-turn role="group" aria-label="Choose what to share"></div>
            </fieldset>
          </details>
          <div class="studio__actions">
            <button class="btn btn--solid" type="button" data-save>Save card</button>
            <button class="btn" type="button" data-share>Share card</button>
            <button class="btn btn--ghost" type="button" data-copy></button>
          </div>
          <p class="studio__status" role="status"></p>
        </div>`;
      this.root.append(app);
      this.app = app;
      this.canvas = app.querySelector("canvas");
      this.frame = app.querySelector(".studio__frame");
      this.picker = app.querySelector(".studio__pick");
    }
    choices(kind) {
      const box = this.app.querySelector(".studio__choices");
      box.innerHTML = LISTS[kind].map((c, i) => `<button type="button" class="studio__choice" data-i="${i}" aria-pressed="false" title="${esc(c.title)}"><img src="${thumbUrl(c.thumb)}" alt="" width="64" height="64" loading="lazy" decoding="async"><span class="studio__choice-label">${esc(c.label)}</span></button>`).join("");
      box.dataset.kind = kind;
      this.mark();
    }
    mark() {
      const box = this.app.querySelector(".studio__choices"), kind = box.dataset.kind;
      const key = (s) => describe(s)?.key;
      const cur = this.st.desc.key;
      let hit = null;
      box.querySelectorAll(".studio__choice").forEach((b) => {
        const c = LISTS[kind][+b.dataset.i]; const on = key(c.subject) === cur || (kind === "product" && c.subject.product === this.st.subject.product && this.st.subject.kind === "product");
        b.setAttribute("aria-pressed", String(on)); if (on) hit = b;
      });
      if (hit) {
        const br = box.getBoundingClientRect(), hr = hit.getBoundingClientRect();
        box.scrollLeft += hr.left - br.left - (br.width - hr.width) / 2;
      }
    }
    setSubject(s) {
      const d = describe(s);
      if (!d) return;
      this.st.subject = s;
      this.st.desc = d;
      const pic = d.art.type === "pic";
      const m = pic && manifest[d.art.id];
      this.setBlur(!!m && (m.w / m.h > 2.2 || m.w < 900));
      this.app.querySelector(".studio__blur").hidden = !pic;
      this.app.querySelector(".studio__framing").hidden = !pic;
      const kind = d.kind === "issue" ? "page" : d.kind;
      this.app.querySelector(`input[name="${this.id}-kind"][value="${kind}"]`).checked = true;
      if (this.picker.open) this.choices(kind);
      this.app.querySelector(".studio__subject-name").textContent = d.kind === "picture" ? d.title : subjectName(d);
      this.app.querySelector("[data-copy]").textContent = copyLabel(d);
      this.status("");
      this.reset();
    }
    setBlur(on) {
      this.st.blur = on;
      this.app.querySelector(".studio__switch").setAttribute("aria-checked", String(on));
    }
    reset() {
      this.edits = new Map();
      this.focal = { x: .5, y: .5 };
      this.reframe();
    }
    get key() { return this.st.format + (this.st.blur ? "-fit" : ""); }
    reframe() {
      this.st.geom = null;
      this.st.off = this.edits.get(this.key) || (this.st.blur ? { x: .5, y: .5 } : this.focal);
      const type = this.st.desc.art.type, format = FORMATS[this.st.format];
      this.app.querySelector(".studio__hint").textContent = type === "contact" ? "Four studies in one card." : type === "mosaic" ? "A selection from this page." :
        this.st.blur ? "Drag to move the picture." : "Tap a detail or drag to frame.";
      this.app.querySelector(".studio__size").textContent = format.name + " · " + format.w + " × " + format.h;
      this.frame.setAttribute("aria-label", `Card preview of ${subjectName(this.st.desc)}, ${format.name}${type === "pic" ? ". Move picture with arrow keys." : ""}`);
      this.frame.classList.toggle("is-draggable", type === "pic");
      this.redraw();
    }
    size() {
      const f = FORMATS[this.st.format];
      const mat = this.frame.parentElement;
      const scale = Math.min(mat.clientWidth / f.w, mat.clientHeight / f.h);
      this.frame.style.width = f.w * scale + "px";
      this.frame.style.height = f.h * scale + "px";
      this.scale = scale;
      return scale;
    }
    activate() {
      if (!this.waitForPreview) return;
      this.waitForPreview.disconnect();
      this.waitForPreview = null;
      this.redraw();
    }
    redraw() {
      cancelAnimationFrame(this.raf);
      const token = this.token = (this.token || 0) + 1;
      this.raf = requestAnimationFrame(async () => {
        const scale = this.size();
        if (!scale || this.waitForPreview) return;
        const snapshot = { ...this.st };
        await fonts();
        if (token !== this.token) return;
        const off = document.createElement("canvas");
        try {
          await draw(off, snapshot, Math.min(1, scale * Math.min(devicePixelRatio || 1, 2)));
        } catch {
          if (token === this.token) this.status("The preview could not load. Try another picture.");
          return;
        }
        if (token !== this.token) return;
        this.canvas.width = off.width; this.canvas.height = off.height;
        this.canvas.getContext("2d").drawImage(off, 0, 0);
        if (this.st.geom === null && snapshot.geom) {
          const { freeX, freeY } = snapshot.geom;
          this.vertical = Math.abs(freeX) < Math.abs(freeY);
          for (const b of this.app.querySelectorAll("[data-nudge]")) {
            const prev = b.dataset.nudge === "-1";
            b.textContent = this.vertical ? (prev ? "↑" : "↓") : (prev ? "←" : "→");
            b.setAttribute("aria-label", "Move picture " + (this.vertical ? (prev ? "up" : "down") : (prev ? "left" : "right")));
            b.disabled = Math.max(Math.abs(freeX), Math.abs(freeY)) < 1;
          }
        }
        this.st.geom = snapshot.geom;
      });
    }
    move(point) {
      if (!this.st.blur) this.focal = point;
      this.edits.set(this.key, point);
      this.st.off = point;
      this.redraw();
    }
    nudge(dx, dy) {
      const geo = this.st.geom;
      if (!geo || !this.scale) return;
      const axis = (v, delta, free, length) => {
        if (!delta || Math.abs(free) < .5) return v;
        if (this.st.blur) return clamp(v + delta / this.scale / free);
        const limit = (1 + free / length) / 2;
        return clamp(clamp(v, limit, 1 - limit) - delta / this.scale / length, limit, 1 - limit);
      };
      this.move({
        x: axis(this.st.off.x, dx, geo.freeX, geo.w),
        y: axis(this.st.off.y, dy, geo.freeY, geo.h)
      });
    }
    centre(e) {
      const geo = this.st.geom;
      if (!geo || !this.scale || this.st.blur) return;
      const rect = this.frame.getBoundingClientRect();
      const x = (e.clientX - rect.left) / this.scale, y = (e.clientY - rect.top) / this.scale;
      if (x <= geo.box.w && y <= geo.box.h) {
        this.move({ x: clamp((x - geo.x) / geo.w), y: clamp((y - geo.y) / geo.h) });
      }
    }
    status(message) {
      this.app.querySelector(".studio__status").textContent = message;
    }
    async file() {
      const c = document.createElement("canvas"), snapshot = { ...this.st };
      const name = "dot-issue-01-" + snapshot.desc.file + "-" + snapshot.format + ".png";
      await fonts();
      await draw(c, snapshot, 1);
      const blob = await new Promise(resolve => c.toBlob(resolve, "image/png"));
      if (!blob) throw Error("Canvas unavailable");
      return new File([blob], name, { type: "image/png" });
    }
    bind() {
      const app = this.app;
      const announce = () => { if (app.closest(".pictures")) ctx.feature?.("15"); };
      app.addEventListener("focusin", announce);
      app.addEventListener("pointerdown", announce);
      app.addEventListener("change", e => {
        const t = e.target;
        if (t.name === this.id + "-fmt") {
          const from = this.frame.getBoundingClientRect();
          this.st.format = t.value;
          this.status("");
          this.reframe();
          this.size();
          morph(this.frame, from);
        }
        if (t.name === this.id + "-kind") this.setSubject(LISTS[t.value][0].subject);
      });
      this.picker.addEventListener("toggle", () => {
        if (this.picker.open) this.choices(this.st.desc.kind === "issue" ? "page" : this.st.desc.kind);
      });
      app.querySelector(".studio__choices").addEventListener("click", e => {
        const b = e.target.closest(".studio__choice");
        if (!b) return;
        const box = b.closest(".studio__choices");
        this.setSubject(LISTS[box.dataset.kind][+b.dataset.i].subject);
        this.picker.open = false;
        this.frame.focus();
        this.frame.scrollIntoView({ block: "center" });
      });
      app.querySelector(".studio__switch").addEventListener("click", () => { this.setBlur(!this.st.blur); this.reframe(); });
      app.querySelector("[data-reset]").addEventListener("click", () => { this.reset(); this.status("Framing reset for all four formats."); });
      for (const b of app.querySelectorAll("[data-nudge]")) b.addEventListener("click", () => {
        const delta = 12 * Number(b.dataset.nudge);
        this.nudge(...(this.vertical ? [0, delta] : [delta, 0]));
      });
      let drag;
      this.frame.addEventListener("pointerdown", e => {
        if (!e.isPrimary || this.st.desc.art.type !== "pic" || e.button) return;
        this.frame.focus({ preventScroll: true });
        drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
        this.frame.setPointerCapture(e.pointerId);
        this.frame.classList.add("is-dragging");
        e.preventDefault();
      });
      this.frame.addEventListener("pointermove", e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 3) return;
        drag.moved = true;
        drag.x = e.clientX; drag.y = e.clientY;
        this.nudge(dx, dy);
      });
      const end = e => {
        if (drag?.id !== e.pointerId) return;
        if (!drag.moved && e.type === "pointerup") this.centre(e);
        drag = null;
        this.frame.classList.remove("is-dragging");
      };
      for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) this.frame.addEventListener(event, end);
      this.frame.addEventListener("keydown", e => {
        const step = e.shiftKey ? 40 : 12;
        const k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        if (k) { e.preventDefault(); e.stopPropagation(); this.nudge(...k); }
      });
      app.querySelector("[data-save]").addEventListener("click", async () => {
        try {
          const file = await this.file();
          const a = document.createElement("a");
          a.href = URL.createObjectURL(file);
          a.download = file.name;
          document.body.append(a);
          a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 4000);
          this.status("Card made as " + file.name);
        } catch { this.status("This browser could not make the card."); }
      });
      app.querySelector("[data-share]").addEventListener("click", async () => {
        this.status("");
        try {
          if (navigator.share && navigator.canShare) {
            const file = await this.file();
            const payload = { files: [file] };
            if (navigator.canShare(payload)) { await navigator.share(payload); return; }
          }
          this.status("This browser cannot share a file. Choose Save card to download the image.");
        } catch (err) {
          if (err.name !== "AbortError") this.status("Sharing did not open. Choose Save card to download the image.");
        }
      });
      app.querySelector("[data-copy]").addEventListener("click", async () => {
        const url = urlOf(this.st.desc);
        this.status(await copy(url) ? "Link copied." : "Copy this link manually — " + url);
      });
      new ResizeObserver(() => this.redraw()).observe(this.frame.parentElement);
    }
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
  function makeSheet(kind, label) {
    const el = document.createElement("dialog");
    el.className = "share-sheet share-sheet--" + kind;
    el.setAttribute("aria-labelledby", kind + "-sheet-title");
    el.innerHTML = `
      <div class="share-sheet__panel tone-paper">
        <div class="share-sheet__head">
          <h2 id="${kind}-sheet-title" class="h2 studio__title" tabindex="-1" autofocus>${esc(label)}<span class="stop">.</span></h2>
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
      el.classList.add("is-open");
      el.querySelector("h2").focus({ preventScroll: true });
      ctx.bus.emit("overlay", { kind, open: true });
    }
    function hide({ instant = false } = {}) {
      if (!el.open) return;
      if (!instant && !ctx.reducedMotion()) {
        clearTimeout(closing);
        document.querySelector(".share-sheet-ghost")?.remove();
        const ghost = document.createElement("div");
        ghost.className = "share-sheet-ghost share-sheet--" + kind;
        ghost.setAttribute("aria-hidden", "true"); ghost.inert = true;
        const panel = el.querySelector(".share-sheet__panel"), r = panel.getBoundingClientRect(), copy = panel.cloneNode(true);
        copy.removeAttribute("id"); copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
        Object.assign(copy.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", margin: 0 });
        ghost.append(copy);
        document.body.append(ghost);
        closing = setTimeout(() => ghost.remove(), 220);
      }
      el.close();
      el.classList.remove("is-open");
      ctx.bus.emit("overlay", { kind, open: false });
      ctx.chrome?.wake?.();
    }
    el.addEventListener("click", e => {
      if (e.target === el || e.target.closest("[data-dismiss]")) hide();
    });
    el.addEventListener("cancel", e => { e.preventDefault(); hide(); });
    el.addEventListener("keydown", e => {
      e.stopPropagation();
      if (e.key === "Escape") { e.preventDefault(); hide(); }
      if (e.key !== "Tab") return;
      const stops = [...el.querySelectorAll("button:enabled,input:checked,summary,[tabindex='0']")].filter(n => n.getClientRects().length);
      const first = stops[0], last = stops.at(-1);
      if (e.shiftKey && (e.target === first || e.target.matches("h2"))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && e.target === last) {
        e.preventDefault(); first.focus();
      }
    });
    return { el, body, show, hide };
  }
  let animation;
  const settle = () => { animation?.cancel(); animation = null; };
  for (const event of ["pointerdown", "keydown", "resize"]) addEventListener(event, settle, true);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", settle);
  function transform(from, to) {
    return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
  }
  function morph(frame, from) {
    settle();
    if (ctx.reducedMotion() || !frame.animate || !from.width) return;
    const to = frame.getBoundingClientRect();
    if (!to.width) return;
    animation = frame.animate([{ transform: transform(from, to) }, { transform: "none" }], { duration: 160, easing: "cubic-bezier(.16,1,.3,1)" });
  }
  function fly(editor, source) {
    settle();
    if (!source || ctx.reducedMotion() || !editor.frame.animate || !editor.size()) return;
    const to = editor.frame.getBoundingClientRect();
    const art = layoutOf(editor.st.format).art;
    const overlay = document.createElement("div");
    overlay.className = "studio__transfer";
    overlay.setAttribute("aria-hidden", "true");
    Object.assign(overlay.style, { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px" });
    const image = new Image();
    image.alt = "";
    image.src = source.src;
    image.style.width = art.w * editor.scale + "px";
    image.style.height = art.h * editor.scale + "px";
    overlay.append(image);
    (editor.root.closest("dialog") || document.body).append(overlay);
    animation = overlay.animate([
      { transform: transform(source.rect, to), opacity: 1, easing: "cubic-bezier(.65,0,.35,1)" },
      { offset: 0.7, transform: "none", opacity: 1 },
      { opacity: 0, transform: "none" }
    ], { duration: 320 });
    const band = layoutOf(editor.st.format).band;
    overlay.style.background = editor.st.format === "landscape"
      ? `linear-gradient(90deg,transparent ${band.x * editor.scale}px,var(--paper) 0)`
      : `linear-gradient(transparent ${band.y * editor.scale}px,var(--paper) 0)`;
    image.animate([{opacity:1},{opacity:0}], {delay:224, duration:96, fill:"forwards"});
    animation.oncancel = animation.onfinish = () => overlay.remove();
  }
  const snapshot = img => img?.naturalWidth && { src: img.currentSrc, rect: img.getBoundingClientRect() };
  let shareSheet, studioSheet, sheetStudio, inline;
  function open(subject = { kind: "issue" }) {
    const d = describe(subject);
    if (!d) return;
    shareSheet ||= makeSheet("link", "Share");
    const url = urlOf(d);
    const card = (d.path || "cover").replace(/\/$/, "").replaceAll("/", "--");
    const body = shareSheet.body;
    body.innerHTML = `
      <img class="share-sheet__thumb" width="1200" height="630" src="${esc(ctx.url("assets/cards/" + card + ".jpg"))}" alt="">
      <p class="share-sheet__where">Opens <strong>${esc(subjectName(d))}</strong></p>
      <p class="share-sheet__url">${esc(url)}</p>
      <div class="share-sheet__actions">
        <button class="btn btn--solid" type="button" data-copy>${copyLabel(d)}</button>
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
    body.querySelector("[data-card]").onclick = () => {
      const from = snapshot(body.querySelector(".share-sheet__thumb"));
      shareSheet.hide({ instant: true });
      studio(subject, null, from);
    };
    shareSheet.show();
  }
  const inlineHost = () => ctx.pageEl("09")?.querySelector('[data-ui="share-studio"]');
  function mountInline() {
    if (inline) return inline;
    const host = inlineHost();
    if (!host) return null;
    inline = new Studio(host, { kind: "picture", id: "tower" });
    return inline;
  }
  function focusInline() {
    const s = mountInline();
    if (!s) return;
    s.activate();
    s.size();
    const heading = s.root.querySelector("h2");
    if (!ctx.guide?.isOpen) heading.focus({ preventScroll: true });
    s.root.scrollIntoView({ block: "start", behavior: "instant" });
    if (!ctx.guide?.isOpen) ctx.feature?.("15");
  }
  function studio(subject = { kind: "issue" }, img, from = snapshot(img)) {
    if (ctx.router.current?.kind === "page" && ctx.router.current.page === "09" && inlineHost()) {
      const s = mountInline();
      s.picker.open = false;
      s.setSubject(subject);
      focusInline();
      fly(s, from);
      return;
    }
    if (!studioSheet) {
      studioSheet = makeSheet("studio", "Share studio");
      const box = document.createElement("div");
      box.className = "studio studio--sheet";
      studioSheet.body.append(box);
      sheetStudio = new Studio(box, subject);
    } else {
      sheetStudio.picker.open = false;
      sheetStudio.setSubject(subject);
    }
    studioSheet.show();
    fly(sheetStudio, from);
  }
  ctx.bus.on("view", ({ pages }) => {
    if (pages.includes("09") && ctx.guide?.isOpen) mountInline();
  });
  ctx.bus.on("route", ({ route }) => {
    settle();
    shareSheet?.hide();
    studioSheet?.hide();
    if (route.kind === "page" && route.page === "09") mountInline();
  });
  ctx.share = { open, studio, describe, focusInline };
}
