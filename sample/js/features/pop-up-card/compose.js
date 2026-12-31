
export const SHAPES = {
  story: { w: 1080, h: 1920, name: "Story", use: "For Instagram", also: " and Facebook stories" },
  square: { w: 1080, h: 1080, name: "Square", use: "For posts" },
  portrait: { w: 1080, h: 1350, name: "4:5", use: "For taller posts" },
  landscape: { w: 1200, h: 630, name: "Landscape", use: "For LinkedIn", also: " and links" },
};
const CREAM = "#F6F1E7", STONE = "#EDE5D6", INK = "#141312", ORANGE = "#E8490F";
export const PAPERS = {
  paper: { name: "Paper", bg: CREAM, ink: INK, quiet: "#3A3733", stop: ORANGE, sun: ORANGE, ground: STONE, mount: "#FFFCF4" },
  sun: { name: "Sun", bg: ORANGE, ink: INK, quiet: INK, stop: CREAM, sun: CREAM, ground: "#1D2F55", mount: CREAM },
  terracotta: { name: "Terracotta", bg: "#8F3418", ink: CREAM, quiet: "#F3E4D6", stop: ORANGE, sun: ORANGE, ground: CREAM, mount: CREAM },
  cobalt: { name: "Cobalt", bg: "#1F48B8", ink: CREAM, quiet: "#E9EAF0", stop: ORANGE, sun: ORANGE, ground: CREAM, mount: CREAM },
  indigo: { name: "Indigo", bg: "#1D2F55", ink: CREAM, quiet: "#DFDFDE", stop: ORANGE, sun: ORANGE, ground: CREAM, mount: CREAM },
  ink: { name: "Ink", bg: INK, ink: CREAM, quiet: "#D9D4CB", stop: ORANGE, sun: ORANGE, ground: CREAM, mount: CREAM },
};
export const LOOKS = { pop: "Pop-up", full: "Full", print: "Print", drawing: "Drawing" };
export const MADE = "Made with the DOT. sample studio";
const DISPLAY = '"Bodoni Moda","Didot","Bodoni 72",Georgia,serif', TEXT = '"Poppins",system-ui,sans-serif';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ruler = document.createElement("canvas").getContext("2d");
const segmenter = "Segmenter" in Intl ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
const single = (s) => segmenter ? [...segmenter.segment(s)].map((x) => x.segment) : [...s];
const graphemes = (s) => single(s).reduce((out, c) => { const l = out.at(-1); if (l && /^f{1,2}$/.test(l) && /^[fil]$/.test(c) && l.length + 1 < 4 && !(l === "ff" && c === "f")) out[out.length - 1] = l + c; else out.push(c); return out; }, []);
const joined = (s) => /[\u0590-\u109F\u1780-\u17FF\uA800-\uABFF]/.test(s);
function wrap(text, width, tracking) {
  const wide = (s) => ruler.measureText(s).width + graphemes(s).length * tracking;
  const out = []; let line = "";
  for (const word of text.trim().split(/\s+/)) {
    if (!word) continue;
    const next = line ? line + " " + word : word;
    if (wide(next) <= width) { line = next; continue; }
    if (line) out.push(line);
    line = "";
    if (wide(word) <= width) { line = word; continue; }
    for (const g of graphemes(word)) {
      if (line && wide(line + g) > width) { out.push(line); line = ""; }
      line += g;
    }
  }
  if (line) out.push(line);
  return out;
}
const broken = (text, width, tracking) => text.trim().split(/\s+/).some((w) => ruler.measureText(w).width + graphemes(w).length * tracking > width);
const SMALL = /^(?:a|an|and|at|by|for|from|in|of|on|or|the|to|with|&|de|la|le|du)$/i;
const clumsy = (lines) => lines.slice(0, -1).some((l) => SMALL.test(l.split(" ").at(-1)));
function even(text, n, width, tracking) {
  const w = text.trim().split(/\s+/), wide = (s) => ruler.measureText(s).width + graphemes(s).length * tracking;
  if (n < 2 || w.length < n || w.length > 26) return null;
  let best = null;
  const cost = (lines) => {
    const len = lines.map((l) => wide(l.join(" "))), most = Math.max(...len); if (most > width) return Infinity;
    let c = len.reduce((sum, l) => sum + ((most - l) / width) ** 2, 0);
    lines.forEach((l, i) => { if (l.length === 1 && len[i] < most * 0.42) c += 0.4; });
    lines.slice(0, -1).forEach((l, i) => { if (SMALL.test(l.at(-1))) c += 0.3; else if (/[:,;–]$/.test(l.at(-1)) && len[i] > most * 0.42) c -= 0.5; });
    return c;
  };
  const go = (from, lines) => {
    if (lines.length === n - 1) { const all = [...lines, w.slice(from)], c = cost(all); if (c < (best?.c ?? Infinity)) best = { c, all }; return; }
    for (let i = from + 1; i <= w.length - (n - 1 - lines.length); i++) { const line = w.slice(from, i); if (wide(line.join(" ")) > width) break; go(i, [...lines, line]); }
  };
  go(0, []); return best && best.all.map((l) => l.join(" "));
}
function setText(role, text, box, o) {
  text = (text || "").replace(/\s+/g, " ").trim();
  if (!text) return { units: [], h: 0, size: o.size };
  const face = o.face || TEXT, weight = o.weight || 400, lead = o.lead || 1.32, track = joined(text) ? 0 : (o.track || 0), most = o.lines || 9;
  let size = o.size, lines, w, first = null;
  for (;;) {
    ruler.font = `${weight} ${size}px ${face}`;
    w = box.w - (o.stop ? size * 0.22 : 0);
    lines = wrap(text, w, size * track);
    const fits = lines.length <= most && lines.length * size * lead <= box.h + size * (lead - 1);
    if ((fits && !(broken(text, w, size * track) && size > o.min * 1.25)) || size <= 9) {
      lines = even(text, lines.length, w, size * track) || lines;
      if (!o.stop || !clumsy(lines)) break;
      first ||= { size, lines };
    }
    if (first && size < first.size * 0.72) { ({ size, lines } = first); ruler.font = `${weight} ${size}px ${face}`; break; }
    size -= Math.max(1, Math.round(size * 0.03));
  }
  const units = [], lh = size * lead, total = lines.length * lh, tr = size * track;
  lines.forEach((line, li) => {
    const y = box.y + li * lh, base = y + lh * 0.5 + size * (o.drop ?? 0.35);
    const parts = joined(line) ? line.split(/(?<= )/) : graphemes(line);
    let at = 0; const from = units.length, xs = [];
    parts.forEach((p, i) => { at += p.length; xs.push(ruler.measureText(line.slice(0, at)).width - ruler.measureText(p).width + i * tr); });
    const end = ruler.measureText(line).width + parts.length * tr;
    parts.forEach((p, i) => units.push({ role, line: li, ch: p, x: box.x + xs[i], base, y, h: lh, x1: box.x + (xs[i + 1] ?? end), font: `${weight} ${size}px ${face}`, color: o.color, size }));
    if (o.stop && li === lines.length - 1 && !/[.?!…:]$/.test(line)) {
      const dot = ruler.measureText(".").width;
      units.push({ role: "stop", line: li, ch: ".", x: box.x + end, base, y, h: lh, x1: box.x + end + dot, font: `${weight} ${size}px ${face}`, color: o.stop, size });
      units[units.length - 2].x1 = box.x + end;
    }
    if (units[from]) { units[from].first = true; units[units.length - 1].last = true; }
  });
  return { units, h: total, size };
}
const down = (set, dy) => set.units.map((u) => ({ ...u, y: u.y + dy, base: u.base + dy }));
function plan(shape, look, tall) {
  const { w: W, h: H } = SHAPES[shape], full = { x: 0, y: 0, w: W, h: H };
  const P = {
    pop: {
      story: { side: 72, sheet: [0, 1752], sub: { cx: 540, base: 1206, top: 118, w: 1000 }, words: [138, 1286, 804, 408], title: 146, mark: [72, 1836, 936], give: 150 },
      square: tall ? { side: 60, sheet: [0, 944], sub: { cx: 770, base: 898, top: 56, w: 470 }, words: [116, 466, 400, 418], title: 112, mark: [60, 1012, 960], beside: "right" }
        : { side: 60, sheet: [0, 944], sub: { cx: 540, base: 664, top: 78, w: 900 }, words: [116, 714, 848, 180], title: 108, mark: [60, 1012, 960], give: 130 },
      portrait: { side: 64, sheet: [0, 1210], sub: { cx: 540, base: 884, top: 84, w: 960 }, words: [124, 942, 832, 212], title: 128, mark: [64, 1280, 952], give: 180 },
      landscape: tall ? { side: 44, sheet: [116, 536], sub: { cx: 330, base: 506, top: 30, w: 540 }, words: [650, 168, 456, 320], title: 98, mark: [44, 584, 1112], beside: "left", grow: [24, 20] }
        : { side: 44, sheet: [116, 536], sub: { cx: 322, base: 556, top: 60, w: 604 }, words: [668, 168, 438, 320], title: 96, mark: [44, 584, 1112], beside: "left", grow: [24, 20] },
    },
    full: {
      story: { label: [64, 1318, 952, 538], sub: full, words: [124, 1376, 832, 330], title: 148, mark: [124, 1786, 832], rule: [124, 1734, 832], give: 170 },
      square: { label: [52, 690, 976, 338], sub: full, words: [104, 726, 872, 184], title: 104, mark: [104, 978, 872], rule: [104, 932, 872], give: 130 },
      portrait: { label: [56, 906, 968, 388], sub: full, words: [112, 950, 856, 214], title: 122, mark: [112, 1236, 856], rule: [112, 1186, 856], give: 160 },
      landscape: { label: [704, 40, 456, 550], sub: full, words: [748, 84, 368, 372], title: 84, mark: [748, 542, 368], rule: [748, 492, 368], grow: [8, 12] },
    },
    print: {
      story: { sub: { cx: 540, cy: 660, w: 888, h: 1060 }, words: [96, 1290, 888, 400], title: 158, mark: [96, 1818, 888], give: 120 },
      square: tall ? { sub: { cx: 776, cy: 490, w: 456, h: 812 }, words: [72, 460, 432, 436], title: 116, mark: [72, 1008, 936] }
        : { sub: { cx: 540, cy: 380, w: 900, h: 600 }, words: [72, 724, 936, 192], title: 112, mark: [72, 1008, 936], give: 120 },
      portrait: { sub: { cx: 540, cy: 490, w: 900, h: 800 }, words: [84, 948, 912, 230], title: 132, mark: [84, 1278, 912], give: 160 },
      landscape: { sub: { cx: 332, cy: 315, w: 548, h: 506 }, words: [672, 104, 468, 356], title: 98, mark: [672, 558, 468], grow: [30, 34] },
    },
    drawing: {
      story: { frame: [48, 48, 984, 1824], sub: { cx: 540, base: 1310, top: 150, w: 880 }, words: [104, 1428, 872, 218], title: 142, block: { y: 1382, foot: 1718, split: 462 }, studio: [104, 1718, 334, 154], mark: [508, 1795, 468], give: 170 },
      square: { frame: [40, 40, 1000, 1000], sub: { cx: 540, base: 690, top: 88, w: 880 }, words: [88, 762, 904, 134], title: 104, block: { y: 730, foot: 920, split: 540 }, studio: [88, 920, 420, 120], mark: [584, 980, 416], give: 130 },
      portrait: { frame: [44, 44, 992, 1262], sub: { cx: 540, base: 880, top: 96, w: 880 }, words: [96, 966, 888, 160], title: 120, block: { y: 926, foot: 1166, split: 530 }, studio: [96, 1166, 400, 140], mark: [574, 1236, 418], give: 160 },
      landscape: { frame: [28, 28, 1144, 574], sub: { cx: 330, base: 560, top: 64, w: 520 }, words: [676, 66, 456, 292], title: 88, grow: [6, 16], block: { x: 636, y: 398, foot: 500, side: true }, studio: [676, 398, 456, 102], mark: [676, 551, 456] },
    },
  }[look][shape];
  return { W, H, ...P };
}
function makeRoom(P, look, d) {
  if (P.grow) { P.words[1] -= d * P.grow[0] / (P.grow[0] + P.grow[1]); P.words[3] += d; return; }
  P.words[1] -= d; P.words[3] += d;
  if (look === "print") { P.sub.cy -= d / 2; P.sub.h -= d; } else if (look === "full") { P.label[1] -= d; P.label[3] += d; } else P.sub.base -= d;
  if (P.block) P.block.y -= d;
}
const rectOf = (a) => ({ x: a[0], y: a[1], w: a[2], h: a[3] });
const meet = (a, b) => { const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y); return { x, y, w: Math.max(1, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(1, Math.min(a.y + a.h, b.y + b.h) - y) }; };
const typeset = new Map();
function setWords(P, shape, look, w, paper) {
  const key = JSON.stringify([shape, look, P.words, w, paper.name]), known = typeset.get(key);
  if (known) { makeRoom(P, look, known.d); return known.units; }
  const small = { story: 40, square: 32, portrait: 36, landscape: 26 }[shape], line = { story: 34, square: 27, portrait: 30, landscape: 22 }[shape];
  const box = rectOf(P.words), own = !!P.studio;
  const text = { weight: 600, lead: 1.24, color: paper.ink };
  const studioIn = (width, size, tall) => setText("studio", w.studio, { x: 0, y: 0, w: width, h: tall }, { ...text, size, lines: 2 });
  const deep = shape === "landscape" ? 3 : 2;
  const lineIn = (width, size, n) => setText("line", w.line, { x: 0, y: 0, w: width, h: size * 1.36 * n }, { size, lines: n, lead: 1.36, color: paper.quiet });
  const one = (set, least, two) => set.size >= least ? set : two();
  const sets = [[studioIn(box.w, small, small * 2.6), lineIn(box.w, line, deep)],
    [one(studioIn(box.w, small * 0.86, small * 1.24), small * 0.72, () => studioIn(box.w, small * 0.8, small * 2.1)), lineIn(box.w, line * 0.88, deep)],
    [one(studioIn(box.w, small * 0.76, small * 1.1), small * 0.7, () => studioIn(box.w, small * 0.7, small * 1.8)), one(lineIn(box.w, line * 0.86, 1), line * 0.8, () => lineIn(box.w, line * 0.82, deep))]];
  const tries = [], room = P.give || (P.grow ? P.grow[0] + P.grow[1] : 0); let best = null;
  for (const d of room ? [0, 1 / 3, 2 / 3, 1] : [0]) for (const s of sets) tries.push([d * room, ...s]);
  for (const [d, studio, cap] of tries) {
    const foot = own || !studio.h ? 0 : studio.h + small * 0.44, gap = cap.h ? line * 0.6 : 0;
    const title = setText("title", w.title, { x: box.x, y: 0, w: box.w, h: box.h + d - foot - cap.h - gap }, { face: DISPLAY, size: P.title, min: 26, lead: 1.02, track: -0.03, drop: 0.3, lines: box.w < 480 ? 5 : 3, color: paper.ink, stop: paper.stop });
    if (!best || title.size > best.title.size * 1.04) best = { d, title, cap, studio, gap };
    if (title.size >= P.title * 0.62) break;
  }
  makeRoom(P, look, best.d);
  const at = P.words[1], end = P.words[1] + P.words[3], left = (set, x) => set.map((u) => ({ ...u, x: u.x + x, x1: u.x1 + x }));
  const units = [...down(best.title, at), ...left(down(best.cap, at + best.title.h + best.gap), box.x)];
  if (own) {
    const s = rectOf(P.studio), set = setText("studio", w.studio, { x: 0, y: 0, w: s.w, h: s.h - small }, { ...text, size: small * 0.86, lines: 4, lead: 1.2 });
    units.push(...left(down(set, s.y + (s.h - set.h) / 2), s.x));
  } else units.push(...left(down(best.studio, end - best.studio.h), box.x));
  if (typeset.size > 40) typeset.clear();
  typeset.set(key, { d: best.d, units }); return units;
}
export function compose(state, pic) {
  const { shape, look } = state, paper = PAPERS[state.paper], { w: W, h: H } = SHAPES[shape];
  const unit = Math.min(W, H) / 1080, z = state.frame?.z || 1;
  let fx = state.frame?.x || 0, fy = state.frame?.y || 0;
  const cut = pic.cut && look !== "full" && look !== "print";
  const wide = look === "full" && W > H && pic.wide;
  const src = wide || (look === "drawing" ? (pic.lines || pic.cut || pic.photo) : cut ? pic.cut : pic.photo);
  const ratio = src.box.w / src.box.h, P = plan(shape, look, ratio < 0.95);
  const S = { shape, look, paper: state.paper, W, H, unit };
  const units = setWords(P, shape, look, state.words, paper);
  const words = rectOf(P.words);
  const sub = { src, z: 170 * unit };
  if (look === "full") {
    sub.kind = "full"; sub.z = 0;
    sub.clip = { x: 0, y: 0, w: W, h: H };
    const label = rectOf(P.label), beside = P.label[0] > 200, view = beside ? { x: 0, y: 0, w: label.x + 20, h: H } : { x: 0, y: 0, w: W, h: label.y + 40 };
    const b = src.box, need = Math.max(W / b.w, H / b.h);
    if (pic.sky && (need > 1.25 || beside)) {
      const k = Math.max(Math.min(1.25, need), W / b.w) * z, iw = b.w * k, ih = b.h * k;
      sub.sky = pic.sky;
      sub.img = { x: clamp(view.w / 2 - (pic.focus?.x ?? 0.5) * iw + fx * W, view.w - iw, 0), y: (beside ? Math.max(0, (H - ih) / 2) + Math.min(0, H - ih) / 2 : label.y + label.h * (ratio > 2 ? 0.12 : 0.6) - ih) + fy * H, w: iw, h: ih, k };
    } else sub.img = cover(src, sub.clip, view, (wide ? pic.wideFocus : pic.focus) || { x: 0.5, y: 0.5 }, fx, fy, wide ? z * 1.12 : z);
    sub.rect = sub.clip;
  } else if (look === "print") {
    const r = clamp(ratio, 0.74, 1.9), B = P.sub, b = Math.round(26 * unit), w = Math.min(B.w, (B.h) * r), h = w / r;
    sub.kind = "print"; sub.border = b;
    sub.rect = { x: B.cx - w / 2, y: B.cy - h / 2, w, h };
    sub.clip = { x: sub.rect.x + b, y: sub.rect.y + b, w: w - 2 * b, h: h - 2 * b };
    sub.img = cover(src, sub.clip, sub.clip, pic.focus || { x: 0.5, y: 0.5 }, fx, fy, z);
    sub.z = 90 * unit;
  } else if (cut) {
    const B = P.sub, h0 = B.base - B.top, k = Math.min(B.w / src.box.w, h0 / src.box.h) * z;
    const w = src.box.w * k, h = src.box.h * k, x0 = B.cx - w / 2;
    sub.kind = look === "drawing" ? "lines" : "cut";
    if (look === "drawing") B.base -= Math.max(0, h0 - h / z) * 0.42;
    else {
      const free = 24 * unit;
      if (P.beside) fy = Math.min(fy, Math.max(0, P.mark[1] - 40 * unit - B.base) / H);
      if (P.beside === "right") fx = Math.max(fx, (words.x + words.w + free - x0) / W);
      else if (P.beside === "left") fx = Math.min(fx, (words.x - free - x0 - w) / W);
      else fy = Math.min(fy, (words.y - free - B.base) / H);
    }
    sub.img = { x: x0 + fx * W, y: B.base - h + fy * H, w, h };
    sub.rect = sub.img;
  } else {
    const B = P.sub, room = B.base - B.top, arch = look === "pop";
    const r = arch ? (P.beside === "right" ? 0.62 : ratio > 1.15 ? 1.06 : 0.76) : clamp(ratio, 0.7, 1.6);
    const h = Math.min(room, (arch ? Math.min(B.w, 860 * unit + (shape === "landscape" ? 60 : 0)) : B.w) / r), w = h * r;
    sub.kind = arch ? "arch" : "lines";
    sub.border = arch ? Math.round(16 * unit) : 0;
    if (!arch) B.base -= (room - h) * 0.42;
    sub.rect = { x: B.cx - w / 2, y: B.base - h, w, h };
    const b = sub.border; sub.clip = { x: sub.rect.x + b, y: sub.rect.y + b, w: w - 2 * b, h: h - b };
    sub.img = cover(src, sub.clip, sub.clip, pic.focus || { x: 0.5, y: 0.5 }, fx, fy, z);
  }
  S.frame = { x: fx, y: fy, z };
  let area = null;
  if (look === "drawing") {
    const [ax, ay, aw, ah] = P.frame, b = P.block; area = { x: ax, y: ay, w: b.side ? b.x - ax : aw, h: b.side ? ah : b.y - ay };
    sub.z = 60 * unit; sub.color = paper.ink;
    if (cut) { sub.clip = area; sub.rect = meet(sub.img, area); }
  }
  S.sub = sub;
  if (look === "pop" || look === "drawing") {
    const q = { ...sub.rect }, own = pic.sun;
    if (cut) { const w = sub.img.w / z, h = sub.img.h / z; Object.assign(q, { x: P.sub.cx - w / 2, y: P.sub.base - h, w, h }); }
    const tallish = q.w / q.h < 0.95; let r, cx, cy;
    if (look === "pop") {
      r = tallish ? Math.min(q.w * 0.6, q.h * 0.36) : q.h * 0.5;
      if (sub.kind === "arch") r = q.w * 0.5;
      if (own && cut && !tallish) { r = Math.max(q.h * 0.42, own.r * q.w * 1.05); cx = q.x + own.x * q.w; cy = q.y + own.y * q.h; }
      else { cx = q.x + q.w * (sub.kind === "arch" ? 0.72 : tallish ? 0.47 : 0.6); cy = q.y + q.h * (sub.kind === "arch" ? 0.3 : tallish ? 0.31 : 0.16); }
      const m = 40 * unit; cy = Math.max(cy, r + m); cx = clamp(cx, r + m, W - r - m);
      if (P.beside === "left") cx = Math.min(cx, Math.max(words.x - 26 * unit - r, r)); else if (P.beside === "right") { const x = words.x + words.w + 26 * unit; r = Math.min(r, (W - 20 * unit - x) / 2); cx = Math.max(cx, x + r); }
    } else if (own) { const p = sub.img; r = own.r * p.w; cx = p.x + own.x * p.w; cy = p.y + own.y * p.h; }
    else { r = q.h * 0.2; cx = q.x + q.w * 0.74; cy = q.y + q.h * 0.16; }
    S.sun = { cx, cy, r, z: look === "drawing" ? 12 * unit : 70 * unit, color: paper.sun, rect: { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r } };
    if (area) S.sun.clip = area;
  }
  S.ground = { rect: { x: 0, y: 0, w: W, h: H }, color: look === "pop" || look === "full" ? paper.ground : paper.bg };
  if (look === "pop") {
    const tall = sub.kind === "arch" ? sub.rect.h : sub.img.h / z, over = tall * (sub.kind === "arch" ? 0.24 : ratio < 0.95 ? 0.27 : 0.36);
    const y = P.sheet[0] || Math.round(P.sub.base - tall + over);
    S.sheet = { rect: { x: P.side, y, w: W - 2 * P.side, h: P.sheet[1] - y } };
  } else if (look === "full") S.sheet = { rect: rectOf(P.label) };
  else S.sheet = { rect: { x: 0, y: 0, w: W, h: H } };
  Object.assign(S.sheet, { color: paper.bg, z: look === "pop" ? 14 * unit : look === "full" ? 120 * unit : 0, whole: look === "print" || look === "drawing" });
  S.words = { units, z: look === "full" ? 122 * unit : look === "pop" ? 60 * unit : 30 * unit };
  S.zone = words;
  const on = look === "pop" ? "ground" : "sheet", night = on === "ground" ? paper.ground === "#1D2F55" : paper.ink === CREAM;
  S.mark = { x: P.mark[0], y: P.mark[1], w: P.mark[2], lines: state.mark || [MADE], on, tone: night ? "light" : "ink", color: on === "ground" ? (night ? "#DFDFDE" : "#3A3733") : paper.quiet, z: on === "ground" ? 0 : S.sheet.z, size: { story: 27, square: 24, portrait: 25, landscape: 18 }[shape] };
  S.rules = [];
  const hair = Math.max(1.5, 2 * unit);
  if (P.rule) S.rules.push([P.rule[0], P.rule[1], P.rule[2], hair]);
  if (P.frame) {
    const [x, y, fw, fh] = P.frame, b = P.block;
    S.rules.push([x, y, fw, hair], [x, y + fh - hair, fw, hair], [x, y, hair, fh], [x + fw - hair, y, hair, fh]);
    if (b.side) S.rules.push([b.x, y, hair, fh], [b.x, b.y, x + fw - b.x, hair], [b.x, b.foot, x + fw - b.x, hair]);
    else S.rules.push([x, b.y, fw, hair], [x, b.foot, fw, hair], [b.split, b.foot, hair, y + fh - b.foot]);
  }
  S.ruleColor = paper.ink === CREAM ? "rgba(246,241,231,.42)" : "rgba(20,19,18,.38)";
  S.colors = paper;
  return S;
}
export const pieceOf = (S) => S.sub.kind === "cut" ? S.sub.img : S.sub.rect;
function cover(src, clip, view, focus, fx, fy, z) {
  const b = src.box, k = Math.max(clip.w / b.w, clip.h / b.h) * z, w = b.w * k, h = b.h * k;
  let x = view.x + view.w / 2 - focus.x * w + fx * clip.w, y = view.y + view.h / 2 - focus.y * h + fy * clip.h;
  return { x: clamp(x, clip.x + clip.w - w, clip.x), y: clamp(y, clip.y + clip.h - h, clip.y), w, h, k };
}
function sized(src, px) {
  const m = src.mips ||= [src];
  for (let i = 0; ; i++) {
    const c = m[i], b = c.box; if (b.w * 0.5 < px || b.w < 48) return c;
    if (!m[i + 1]) {
      const k = document.createElement("canvas"); k.width = Math.round(b.w / 2); k.height = Math.max(1, Math.round(b.h / 2));
      const g = k.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(c.img, b.x, b.y, b.w, b.h, 0, 0, k.width, k.height);
      if (src.fine) { g.globalAlpha = 0.45; g.drawImage(k, 0, 0); }
      m.push({ img: k, box: { x: 0, y: 0, w: k.width, h: k.height } });
    }
  }
}
const drawSrc = (g, src, r) => { const c = sized(src, r.w * g.getTransform().a), b = c.box; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c.img, b.x, b.y, b.w, b.h, r.x, r.y, r.w, r.h); };
function archPath(g, r) {
  const rad = r.w / 2;
  g.beginPath(); g.moveTo(r.x, r.y + r.h); g.lineTo(r.x, r.y + rad); g.arc(r.x + rad, r.y + rad, rad, Math.PI, 0); g.lineTo(r.x + r.w, r.y + r.h); g.closePath();
}
export function paintSun(g, S, art) {
  const { cx, cy, r, color, clip } = S.sun;
  g.save(); if (clip) { g.beginPath(); g.rect(clip.x, clip.y, clip.w, clip.h); g.clip(); }
  if (color === ORANGE && art.sun) g.drawImage(art.sun, 3, 3, art.sun.width - 6, art.sun.height - 6, cx - r, cy - r, 2 * r, 2 * r);
  else { g.fillStyle = color; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
  g.restore();
}
export function paintSub(g, S, free = false) {
  const s = S.sub, r = s.rect;
  g.save();
  if (s.kind === "cut") drawSrc(g, s.src, s.img);
  else if (s.kind === "full") { if (!free) { g.beginPath(); g.rect(0, 0, S.W, S.H); g.clip(); } if (s.sky) { g.fillStyle = s.sky; g.fillRect(-3 * S.W, -3 * S.H, 7 * S.W, 7 * S.H); } drawSrc(g, s.src, s.img); }
  else if (s.kind === "print") {
    g.fillStyle = S.colors.mount; g.fillRect(r.x, r.y, r.w, r.h);
    g.beginPath(); g.rect(s.clip.x, s.clip.y, s.clip.w, s.clip.h); g.clip(); drawSrc(g, s.src, s.img);
  } else if (s.kind === "arch") {
    archPath(g, r); g.fillStyle = S.colors.mount; g.fill();
    archPath(g, s.clip); g.clip(); drawSrc(g, s.src, s.img);
  } else if (s.kind === "lines") {
    if (s.clip) { g.beginPath(); g.rect(s.clip.x, s.clip.y, s.clip.w, s.clip.h); g.clip(); }
    drawSrc(g, s.src, s.img);
    g.globalCompositeOperation = "source-in"; g.fillStyle = s.color; g.fillRect(-4000, -4000, 12000, 12000);
  }
  g.restore();
}
function paintShape(g, S, who) {
  if (who === "sun") { g.beginPath(); g.arc(S.sun.cx, S.sun.cy, S.sun.r, 0, 7); g.fill(); return; }
  const s = S.sub;
  if (s.kind === "cut") drawSrc(g, s.src, s.img);
  else if (s.kind === "arch") { archPath(g, s.rect); g.fill(); }
  else if (s.kind === "print") g.fillRect(s.rect.x, s.rect.y, s.rect.w, s.rect.h);
}
export const SHADOWS = {
  sun: (S) => ({ dx: 4 * S.unit, dy: 10 * S.unit, blur: 34 * S.unit, a: 0.2 }),
  cut: (S) => ({ dx: 14 * S.unit, dy: 22 * S.unit, blur: 46 * S.unit, a: 0.42 }),
  arch: (S) => ({ dx: 14 * S.unit, dy: 22 * S.unit, blur: 50 * S.unit, a: 0.4 }),
  print: (S) => ({ dx: 8 * S.unit, dy: 24 * S.unit, blur: 52 * S.unit, a: 0.36 }),
  sheet: (S) => ({ dx: 0, dy: 12 * S.unit, blur: 34 * S.unit, a: 0.24 }),
  label: (S) => ({ dx: 0, dy: 20 * S.unit, blur: 60 * S.unit, a: 0.34 }),
};
export function shadowSpec(S, who) {
  if (who === "sun") return S.look === "drawing" ? null : SHADOWS.sun(S);
  if (who === "sheet") return S.sheet.whole ? null : SHADOWS[S.look === "full" ? "label" : "sheet"](S);
  return SHADOWS[S.sub.kind] ? SHADOWS[S.sub.kind](S) : null;
}
export function paintShadow(g, S, who, scale, ox = 0, oy = 0) {
  const p = shadowSpec(S, who); if (!p) return;
  const far = 20000;
  g.save(); g.setTransform(scale, 0, 0, scale, ox - far, oy);
  g.shadowColor = `rgba(28,14,4,${p.a})`; g.shadowBlur = p.blur * scale; g.shadowOffsetX = p.dx * scale + far; g.shadowOffsetY = p.dy * scale;
  g.fillStyle = "#000";
  if (who === "sheet") { const r = S.sheet.rect; g.fillRect(r.x, r.y, r.w, r.h); }
  else if (who === "sub" && S.sub.kind === "cut") {
    drawSrc(g, S.sub.src, S.sub.img);
  } else paintShape(g, S, who);
  g.restore();
}
export function paintWords(g, S) {
  g.textBaseline = "alphabetic"; g.textAlign = "left";
  for (const u of S.words.units) { if (g.font !== u.font) g.font = u.font; g.fillStyle = u.color; g.fillText(u.ch, u.x, u.base); }
}
export function paintMark(g, S, art) {
  const m = S.mark, h = m.size * 1.42, logo = art[m.tone === "light" ? "logoLight" : "logo"], lw = h * 4.215;
  if (S.rules.length) { g.fillStyle = S.ruleColor; for (const r of S.rules) g.fillRect(...r); }
  const wide = (size) => { g.font = `400 ${size}px ${TEXT}`; return Math.max(...m.lines.map((l) => g.measureText(l).width)); };
  const room = m.w - lw - 20 * S.unit, beside = wide(m.size) * 0.8 <= room;
  const size = m.size * Math.min(1, (beside ? room : m.w) / wide(m.size)), lh = size * 1.36, n = m.lines.length;
  g.textBaseline = "alphabetic"; g.fillStyle = m.color;
  g.font = `400 ${size}px ${TEXT}`;
  if (!beside && n === 2 && g.measureText(m.lines[0]).width <= room) {
    const y = m.y - (h + lh) / 2; if (logo) g.drawImage(logo, m.x, y, lw, h);
    g.textAlign = "right"; g.fillText(m.lines[0], m.x + m.w, y + h * 0.68); g.fillText(m.lines[1], m.x + m.w, y + h + lh * 0.9); g.textAlign = "left"; return;
  }
  const tall = beside ? n * lh : h + size * 0.5 + n * lh, top = m.y - tall / 2;
  if (logo) g.drawImage(logo, m.x, beside ? m.y - h / 2 : top, lw, h);
  g.textAlign = beside ? "right" : "left";
  m.lines.forEach((l, i) => g.fillText(l, beside ? m.x + m.w : m.x, (beside ? top : top + h + size * 0.5) + i * lh + size * 1.04));
  g.textAlign = "left";
}
export function renderFlat(canvas, S, art, scale = 1) {
  canvas.width = Math.round(S.W * scale); canvas.height = Math.round(S.H * scale);
  const g = canvas.getContext("2d"), to = () => g.setTransform(scale, 0, 0, scale, 0, 0);
  to(); g.fillStyle = S.ground.color; g.fillRect(0, 0, S.W, S.H);
  const layer = (paint) => {
    const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
    const k = c.getContext("2d"); k.setTransform(scale, 0, 0, scale, 0, 0); paint(k);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); to();
  };
  if (S.look === "full") paintSub(g, S);
  if (S.mark.on === "ground") paintMark(g, S, art);
  paintShadow(g, S, "sheet", scale); to();
  g.fillStyle = S.sheet.color; g.fillRect(S.sheet.rect.x, S.sheet.rect.y, S.sheet.rect.w, S.sheet.rect.h);
  if (S.mark.on === "sheet") paintMark(g, S, art);
  if (S.sun) { paintShadow(g, S, "sun", scale); to(); paintSun(g, S, art); }
  if (S.look !== "full") {
    paintShadow(g, S, "sub", scale); to();
    if (S.sub.kind === "lines") layer((k) => paintSub(k, S)); else paintSub(g, S);
  }
  to(); paintWords(g, S);
  return canvas;
}
