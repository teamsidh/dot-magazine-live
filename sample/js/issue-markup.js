
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export { esc };
export function createMarkup(issue, manifest, root = "") {
  const pages = new Map(issue.pages.map((p) => [p.id, p]));
  const products = new Map(issue.products.map((p) => [p.id, p]));
  const features = new Map(issue.features.map((f) => [f.n, f]));
  const P = issue.pictures;
  const path = {
    page: (id) => `p/${pages.get(id).slug}/`,
    pic(id) {
      const p = P[id]; if (!p) throw new Error(`unknown picture ${id}`);
      if (p.product) return `p/${pages.get("07").slug}/${p.product}/${p.study}/`;
      return `p/${pages.get(p.home).slug}/${id}/`;
    },
    product: (id, study) => `p/${pages.get("07").slug}/${id}/${study ? study + "/" : ""}`,
    story: (pageId) => `p/${pages.get(pageId).slug}/story/`,
    finish: () => `p/${pages.get("10").slug}/finish/`,
    link: (name) => issue.links[name],
    ask(place) { if (!issue.places[place]) throw new Error(`unknown brand place ${place}`); return issue.links.brands.replace("#", `?place=${place}#`); },
  };
  const href = (kind, a, b) => { const s = root + path[kind](a, b); return /^[a-z]+:\/\//i.test(s) ? new URL(s).href : s; };
  const cardHref = (id) => { if (!P[id]) throw new Error(`unknown picture ${id}`); return `${href("page", "09")}?card=${id}#feature-15`; };
  const cardName = (id) => ` of ${P[id].label.replace(/^Loop: (.)/, (all, c) => c.toUpperCase())}`;
  const card = (id) => `<a class="make-card" href="${cardHref(id)}" data-card="${id}">Make a card<span class="vh">${esc(cardName(id))}</span></a>`;
  function pointCard(link, id) {
    link.href = cardHref(id); link.dataset.card = id; link.lastElementChild.textContent = cardName(id);
  }
  const ask = (place, solid) => `<a class="ask-place${solid ? " ask-place--solid" : ""}" href="${href("ask", place)}">Ask for ${esc(issue.places[place])}${solid ? ' <span aria-hidden="true" data-cue-arrow>→</span>' : ""}</a>`;
  const src = (id, w, kind) => `${root}assets/pics/${id}${kind ? "-" + kind : ""}-${w}.webp`;
  const srcset = (id, widths, kind) => widths.map((w) => `${src(id, w, kind)} ${w}w`).join(", ");
  const parseOpts = (s = "") => Object.fromEntries(s.split(";").filter(Boolean).map((kv) => { const i = kv.indexOf("="); return i < 0 ? [kv.trim(), true] : [kv.slice(0, i).trim(), kv.slice(i + 1).trim()]; }));
  function img(id, o = {}) {
    const p = P[id], m = manifest[id];
    if (!m || !p) throw new Error(`picture ${id} is not derived; run node tools/derive.mjs`);
    const sizes = o.sizes || "100vw";
    const load = o.eager ? 'fetchpriority="high"' : 'loading="lazy"';
    const tag = `<img class="pic__img${o.cls ? " " + esc(o.cls) : ""}" src="${src(id, m.widths[0])}" srcset="${srcset(id, m.widths)}" sizes="${esc(sizes)}" width="${m.w}" height="${m.h}" alt="${esc(o.alt ?? p.alt)}" ${load} decoding="async">`;
    const cut = (media, of, c, name, s = sizes) => c ? `<source media="${esc(media)}" srcset="${srcset(of, c.widths, name)}" sizes="${esc(s)}" width="${c.w}" height="${c.h}">` : "";
    const cuts = (o.upright ? cut("(max-width: 699px) and (orientation: portrait)", o.upright, manifest[o.upright]) : "") + cut("(max-width: 699px)", id, m.phone, "phone") + (o.page ? cut("(min-width: 700px)", id, m.page, "page", o.page) : "") + (o.wide ? cut(issue.spreadQuery, o.wide, manifest[o.wide]) : "");
    return cuts ? `<picture>${cuts}${tag}</picture>` : tag;
  }
  function tagsFor(id) {
    const tags = P[id].tags || [];
    if (!tags.length) return "";
    return `<div class="pic__tags" data-tags aria-label="Products in this picture">` + tags.map((t) => {
      const pr = products.get(t.product);
      return `<a class="tag" href="${href("product", t.product)}" data-product="${t.product}" style="--x:${t.x};--y:${t.y}">` +
        `<span class="tag__dot" aria-hidden="true">${pr.n}</span><span class="tag__name">${esc(pr.name)}</span><span class="tag__brand">${esc(pr.brand)}</span></a>`;
    }).join("") + `</div>`;
  }
  function pic(id, o = {}) {
    const p = P[id], m = manifest[id];
    if (!p) throw new Error(`unknown picture ${id}`);
    const cls = ["pic", `pic--${p.kind}`, o.class, o.quiet ? "pic--quiet" : ""].filter(Boolean).join(" ");
    const attrs = [`class="${esc(cls)}"`, `data-pic="${id}"`, `data-kind="${p.kind}"`, `data-home="${p.home}"`];
    if (p.product) attrs.push(`data-product="${p.product}"`, `data-study="${p.study}"`);
    if (p.develop && m.ht) attrs.push(`data-develop`, `data-ht="${root}assets/pics/${id}-ht.png"`);
    if (m.video) attrs.push(`data-video="${root}${m.video}"`);
    const image = img(id, o);
    const inner = o.nolink ? image : `<a class="pic__open" href="${href("pic", id)}" aria-label="Open picture: ${esc(p.label)}">${image}</a>`;
    const play = m.video ? `<a class="pic__play" href="${root}${m.video}">Play the loop</a>` : "";
    const cap = o.nocap ? "" : `<figcaption class="pic__cap"><span class="pic__caption">${esc(p.caption)}</span> <span class="pic__credit">${esc(p.credit || issue.credit)}</span>${play}${o.card === "credit" ? card(id) : ""}</figcaption>`;
    return `<figure ${attrs.join(" ")}><div class="pic__frame">${inner}${tagsFor(id)}</div>${cap}${o.card === true ? card(id) : ""}</figure>`;
  }
  const thumb = (id, o = {}) => {
    const s = Number(o.size || 360), cut = manifest[id].page;
    if (o.page) return `<img class="thumb" src="${src(id, cut.widths[0], "page")}" srcset="${srcset(id, cut.widths, "page")}" sizes="${esc(o.sizes)}" width="${cut.w}" height="${cut.h}" alt="${esc(o.alt ?? "")}" loading="lazy" decoding="async">`;
    return `<img class="thumb" src="${root}assets/pics/${id}-t${s}.webp" srcset="${root}assets/pics/${id}-t360.webp 360w, ${root}assets/pics/${id}-t720.webp 720w" sizes="${esc(o.sizes || s / 2 + "px")}" width="${s}" height="${s}" alt="${esc(o.alt ?? "")}" loading="lazy" decoding="async">`;
  };
  function featureLine(n) {
    const f = features.get(n); if (!f) throw new Error(`unknown feature ${n}`);
    return `<p class="feature-line" data-feature="${n}"><span class="feature-line__n">Feature ${n} · ${esc(f.name)}</span> <span class="feature-line__t">${esc(f.line)}</span></p>`;
  }
  const featureHref = (n) => n === "05" ? href("story", "03") : n === "16" ? href("finish") : `${href("page", features.get(n).page)}#feature-${n}`;
  function featuresList() {
    const words = ["", "one", "two", "three", "four"], order = (e, f) => (e.show ? e.show.indexOf(f.n) : 0);
    const entries = issue.plan.map((e, i) => {
      const at = i < 3 ? "left" : "right", mine = issue.features.filter((f) => e.pages.includes(f.page)).sort((a, b) => order(e, a) - order(e, b));
      const style = `--x:${e.at[0]};--y:${e.at[1]}`;
      const head = `<span class="callout__n" data-name="${esc(e.short || e.name)}">${e.pages.join("–")}</span> <span class="callout__name">${esc(e.name)}</span>`;
      const n = `class="entry__page" data-n="${e.pages.join("–")}"`;
      const page = e.pages.includes("02") ? `<div ${n} aria-current="page">${head}</div>` : `<a ${n} href="${href("page", e.pages[0])}">${head}</a>`;
      return `<li class="entry entry--${at} callout" style="${style}" data-window="${e.window.join(" ")}">${page}<ul>` + mine.map((f) =>
        `<li><a class="callout__line" id="tile-${f.n}" href="${featureHref(f.n)}" data-feature="${f.n}"><span><b>${esc(f.name)}:</b> ${esc(f.short)}</span><span class="vh seen-label"></span></a></li>`).join("") + `</ul>${mine[1] ? `<span class="entry__more" aria-hidden="true">and ${words[mine.length - 1]} more</span>` : ""}</li>`;
    });
    const rest = issue.plan.find((e) => e.pages.includes("03")).window;
    return `<div class="plan" data-ui="features"><div class="plan__tower" role="img" aria-label="The tower as a line drawing: a face in a bowler hat and round glasses, arches, stairs and a clay lattice wall." style="--cx:${rest[0]};--cy:${rest[1]};--r:${rest[2]}">` +
      `<img class="plan__lines" src="${root}assets/pics/tower-drawing.svg" width="1600" height="2001" alt="">` +
      `<img class="plan__paint" src="${src("tower", 1080)}" srcset="${srcset("tower", manifest.tower.widths)}" sizes="(min-width: 1240px) 92svh, 480px" width="1600" height="2001" alt="" decoding="async">` +
      `<img class="plan__paint plan__paint--reader" src="${root}assets/pics/library-reader-t360.webp" srcset="${root}assets/pics/library-reader-t360.webp 360w, ${root}assets/pics/library-reader-t720.webp 720w" sizes="(min-width: 1240px) 21svh, 108px" width="360" height="360" alt="" decoding="async" style="--px:${rest[0] - rest[2]};--py:${rest[1] - rest[2]};--pw:${2 * rest[2]}"></div>` +
      `<ol class="plan__entries">${entries.join("")}</ol></div>`;
  }
  function wrapPage(page, inner) {
    const i = issue.pages.indexOf(page), prev = issue.pages[i - 1], next = issue.pages[i + 1];
    const attrs = [`class="page page--${page.id} tone-${page.tone}"`, `id="p${page.id}"`, `data-page="${page.id}"`, `data-slug="${page.slug}"`,
      `aria-label="Page ${page.id} of ${issue.pages.length}: ${esc(page.title)}"`];
    if (page.spread) attrs.push(`data-spread-side="${page.spread}"`);
    const turn = `<nav class="page__turn" aria-label="Pages">` +
      (prev ? `<a href="${href("page", prev.id)}" rel="prev">Page ${prev.id}: ${esc(prev.title)}</a>` : `<span></span>`) +
      (next ? `<a href="${href("page", next.id)}" rel="next">Page ${next.id}: ${esc(next.title)}</a>` : `<a href="${href("finish")}">What Issue 01 will have</a>`) + `</nav>`;
    return `<article ${attrs.join(" ")}>\n${inner.trim()}\n${turn}\n</article>`;
  }
  function meta(r) {
    const site = issue.title, page = pages.get(r.page);
    const studyName = (st) => issue.studyNames?.[st] || st;
    switch (r.kind) {
      case "root": return { title: `${site} · ${issue.issueLine} · ${issue.edition}`, description: issue.description, heading: page.headline || page.title };
      case "page":
        if (r.page === "01" && !r.path) return meta({ ...r, kind: "root" });
        return { title: `${page.title} · ${site}, ${issue.issueLine}`, description: page.description, heading: page.title };
      case "picture": { const p = P[r.pic]; return { title: `${p.label}${p.label === page.title ? ", the picture" : ` · ${page.title}`} · ${site}`, description: `${p.caption} ${p.credit || issue.credit}`, heading: p.label }; }
      case "product": {
        const pr = products.get(r.product);
        if (r.study) { const p = P[pr.studies[r.study]]; return { title: `${pr.name}, ${studyName(r.study).toLowerCase()} · ${pr.brand} · ${site}`, description: `${p.caption} Sample product study.`, heading: `${pr.name}: ${studyName(r.study)}` }; }
        return { title: `${pr.name} · ${pr.brand} · ${site}`, description: `${pr.line} Sample product page.`, heading: pr.name };
      }
      case "story": return page.ask ? { title: `${page.ask} · ${site}`, description: `A story of the magazine: ${page.story.split("\n")[0]} Sample text.`, heading: page.ask } : { title: `Read as Story · ${page.title} · ${site}`, description: `The architect’s feature “${page.title}” as a full-screen, tap-through story.`, heading: `Read as Story: ${page.title}` };
      case "finish": return { title: `${issue.finish.title} · ${site}`, description: issue.finish.offers.join(" "), heading: issue.finish.title };
    }
    return { title: site, description: issue.description, heading: site };
  }
  const strings = { root, issueLine: issue.issueLine, backedBy: issue.backedBy, edition: issue.edition, credit: issue.credit, provenance: issue.provenance };
  function expand(html) {
    return html.replace(/\{\{\s*([a-zA-Z]+)(?::([^}|]*))?(?:\|([^}]*))?\s*\}\}/g, (all, name, arg = "", opts) => {
      const o = parseOpts(opts);
      switch (name) {
        case "pic": return pic(arg.trim(), o);
        case "img": return img(arg.trim(), o);
        case "thumb": return thumb(arg.trim(), o);
        case "card": return card(arg.trim());
        case "ask": return ask(arg.trim(), o.solid);
        case "feature": return featureLine(arg.trim());
        case "features": return featuresList();
        case "story": return pages.get(arg.trim()).story.split("\n").map((t) => `<p>${esc(t)}</p>`).join("");
        case "sample": return `<span class="chip chip--sample">Sample</span>`;
        case "href": { const [kind, a, b] = arg.split(":"); return kind === "link" ? root + path.link(a) : href(kind, a, b); }
        default: if (name in strings) return esc(strings[name]); throw new Error(`unknown token ${all}`);
      }
    });
  }
  return { path, href, src, img, pic, card, pointCard, ask, thumb, featureHref, featureLine, featuresList, wrapPage, expand, esc, meta };
}
