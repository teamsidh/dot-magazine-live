
const ROOT = new URL("../../../assets/", import.meta.url), CUT = "pop-up-card/", PICS = "pics/", PAPER = "#F6F1E7";
const at = (path) => new URL(path, ROOT).href;
const scene = (id, w, h, x, y, r) => [id, { cut: [CUT + id + ".webp", 0, 0, w, h], full: PICS + id + "-1600.webp", sky: true, sun: { x, y, r } }];
const print = (id, x) => [id, { full: PICS + id + "-1600.webp", sky: true, ink: true, focus: { x, y: 0.5 } }];
const TABLE = Object.fromEntries([
  ["tower", { cut: [CUT + "tower.webp", 40, 66, 849, 1514], full: PICS + "door-1497.webp", focus: { x: 0.52, y: 0.36 },
    wide: PICS + "tower-1600.webp", wideFocus: { x: 0.36, y: 0.27 },
    lines: [PICS + "tower-1600.webp", 60, 118, 960, 1720], sun: { x: 0.519, y: 0.2773, r: 0.4646 } }],
  ["courtyard", { cut: [CUT + "courtyard.webp", 26, 111, 1323, 794], full: PICS + "courtyard-1376.webp", sky: true }],
  ["room", { cut: [CUT + "room.webp", 18, 106, 1244, 804], full: PICS + "room-1280.webp", sky: true }],
  ["facade", { cut: [CUT + "facade.webp", 21, 39, 1235, 949], full: PICS + "facade-1216.webp", sky: true, focus: { x: 0.5, y: 0.45 } }],
  ["window", { cut: [PICS + "window-1376.webp", 18, 35, 1352, 785], full: PICS + "window-1376.webp", sky: true }],
  scene("patina", 1200, 867, 0.6, 0.136, 0.098),
  scene("verdant", 1200, 754, 0.642, 0.149, 0.168),
  scene("school", 1200, 827, 0.505, 0.155, 0.133),
  scene("portrait", 1200, 825, 0.728, 0.089, 0.127),
  scene("atelier", 1200, 752, 0.627, 0.282, 0.108),
  scene("matter", 1200, 761, 0.494, 0.016, 0.059),
  scene("tectonics", 1200, 1176, 0.686, 0.221, 0.134),
  scene("almanac", 1200, 675, 0.496, -0.051, 0.074),
  scene("interface", 1200, 765, 0.764, 0.148, 0.123),
  print("floor-place", 0.82),
  print("floor-hand", 0.78),
  print("floor-idea", 0.8),
  ["ad-courtyard", { full: PICS + "ad-courtyard-2400.webp", focus: { x: 0.2, y: 0.6 } }],
  ["ad-lattice", { full: PICS + "ad-lattice-1580.webp", focus: { x: 0.5, y: 0.45 } }],
  ["ad-room", { full: PICS + "ad-room-phone-1080.webp", focus: { x: 0.5, y: 0.53 } }],
  ["ad-window", { full: PICS + "ad-window-2600.webp", focus: { x: 0.5, y: 0.5 } }],
  ["ad-facade", { full: PICS + "ad-facade-phone-1500.webp", focus: { x: 0.5, y: 0.53 } }],
  ["library-section", { full: PICS + "library-section-3232.webp", ink: true, focus: { x: 0.38, y: 0.5 } }],
  ["library", { full: PICS + "library-2000.webp", focus: { x: 0.4, y: 0.62 } }],
  ["seat", { full: PICS + "seat-1019.webp", focus: { x: 0.3, y: 0.62 } }],
]);
export const ALWAYS = ["tower", "courtyard", "room", "facade", "window"];
let all = {};
export const know = (pictures) => { all = pictures; };
const entry = (id) => TABLE[id] || (all[id] && { full: `${PICS}${id}-${Math.max(...all[id].widths)}.webp`, ink: all[id].kind === "lines" });
export const thumbOf = (id) => at(`${PICS}${id}-t360.webp`);
const loads = new Map();
function image(path) {
  if (!loads.has(path)) loads.set(path, new Promise((ok, no) => {
    const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = () => { loads.delete(path); no(new Error(path)); }; i.src = at(path);
  }));
  return loads.get(path);
}
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const whole = (img) => ({ img, box: { x: 0, y: 0, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height } });
function onPaper(img, sky = 0) {
  const b = whole(img).box, c = canvas(b.w, b.h * (1 + sky)), g = c.getContext("2d");
  g.fillStyle = PAPER; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, b.h * sky); return whole(c);
}
export async function loadArt() {
  const [sun, logo, logoLight] = await Promise.all([image(CUT + "sun.webp"), image("logo/dot-logo.svg"), image("logo/dot-logo-light.svg"),
    ...FONTS.map((f) => document.fonts.load(f).catch(() => {}))]);
  return { sun, logo, logoLight };
}
const FONTS = ['400 80px "Bodoni Moda"', '400 28px "Poppins"', '600 28px "Poppins"'];
export function letters(words) {
  const more = Object.values(words).join("").replace(/[^\u0100-\u017F]/g, "");
  return more && Promise.all(FONTS.map((f) => document.fonts.load(f, more).catch(() => {})));
}
const jobs = new Map(); let worker, n = 0;
async function pixels(type, src, w, h) {
  const b = src.box; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  worker ||= Object.assign(new Worker(new URL("pixels.worker.js", import.meta.url)), {
    onmessage: (e) => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); j?.(e.data); },
    onerror: () => { for (const j of jobs.values()) j({ failed: true }); jobs.clear(); },
  });
  const send = (m, move) => new Promise((ok) => { const id = ++n; jobs.set(id, ok); worker.postMessage({ id, type, w, h, ...m }, move); });
  if ("OffscreenCanvas" in window) try {
    const bitmap = await createImageBitmap(src.img, b.x, b.y, b.w, b.h, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" });
    const r = await send({ bitmap }, [bitmap]); if (!r.failed) return r;
  } catch {}
  const c = canvas(w, h), g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high"; g.drawImage(src.img, b.x, b.y, b.w, b.h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; return send({ data: d.buffer }, [d.buffer]);
}
const toCanvas = (r) => { const c = canvas(r.w, r.h); c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(r.data), r.w, r.h), 0, 0); return c; };
const ready = new Map();
export function picture(id) {
  if (!ready.has(id)) ready.set(id, (async () => {
    const p = entry(id), pic = { id, focus: p.focus || { x: 0.5, y: 0.5 }, sky: p.sky && PAPER, sun: p.sun };
    if (p.cut) pic.cut = { img: await image(p.cut[0]), box: { x: p.cut[1], y: p.cut[2], w: p.cut[3], h: p.cut[4] } }; else await withPhoto(pic);
    return pic;
  })().catch((e) => { ready.delete(id); throw e; }));
  return ready.get(id);
}
export async function withPhoto(pic) {
  if (!pic.photo) { const p = entry(pic.id), img = await image(p.full); pic.photo = onPaper(img, p.sky ? 0.12 : 0); if (p.wide) { pic.wide = onPaper(await image(p.wide)); pic.wideFocus = p.wideFocus; } }
  return pic;
}
export function withLines(pic) { return pic.drawn ||= draw(pic).then((lines) => { if (lines) pic.lines = lines; return pic; }); }
async function draw(pic) {
  const p = entry(pic.id), from = p?.lines;
  const src = from ? { img: await image(from[0]), box: { x: from[1], y: from[2], w: from[3], h: from[4] } } : pic.cut || (p?.ink ? whole(await image(p.full)) : pic.photo);
  const k = Math.min(1, (p?.ink ? 1600 : 1200) / Math.max(src.box.w, src.box.h)), r = await pixels(p?.ink ? "ink" : "lines", src, src.box.w * k, src.box.h * k);
  return r.failed ? null : Object.assign(whole(toCanvas(r)), { fine: true });
}
async function cutOff(file) {
  const b = new Uint8Array(await file.arrayBuffer());
  if (b[0] === 0x89 && b[1] === 0x50) { for (let i = b.length - 8; i > 0; i--) if (b[i] === 73 && b[i + 1] === 69 && b[i + 2] === 78 && b[i + 3] === 68) return false; return true; }
  if (b[0] !== 0xff || b[1] !== 0xd8) return false;
  let i = 2; while (i < b.length && !(b[i] === 0xff && b[i + 1] === 0xda)) i += b[i] !== 0xff || b[i + 1] === 0xff ? 1 : 2 + b[i + 2] * 256 + b[i + 3];
  for (; i < b.length - 1; i++) if (b[i] === 0xff && b[i + 1] === 0xd9) return false;
  return true;
}
export async function ownPicture(file) {
  if (await cutOff(file)) throw new Error("cut off");
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch {
    const url = URL.createObjectURL(file);
    try { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  const { w, h } = whole(img).box; if (!w || !h) throw new Error("empty");
  const k = Math.min(1, 2200 / Math.max(w, h)), c = canvas(w * k, h * k), g = c.getContext("2d");
  g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height); img.close?.();
  const src = whole(c), pic = { id: "own", photo: src, focus: { x: 0.5, y: 0.5 }, small: Math.max(w, h) < 900 };
  const q = Math.min(1, 1500 / Math.max(c.width, c.height)), r = await pixels("cut", src, c.width * q, c.height * q);
  if (r.cut) { pic.cut = { img: toCanvas(r), box: r.box }; if (r.clear) pic.photo = onPaper(c); }
  const t = canvas(160, 160), m = Math.min(c.width, c.height), tg = t.getContext("2d");
  tg.fillStyle = "#EDE5D6"; tg.fillRect(0, 0, 160, 160); tg.imageSmoothingQuality = "high"; tg.drawImage(c, (c.width - m) / 2, (c.height - m) / 2, m, m, 0, 0, 160, 160);
  pic.thumb = t.toDataURL("image/jpeg", 0.8);
  return pic;
}
