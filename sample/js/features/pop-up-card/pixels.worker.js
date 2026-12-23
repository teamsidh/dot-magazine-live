
"use strict";
function blur(src, w, h, sigma) {
  const r = Math.ceil(sigma * 2.6), k = new Float32Array(2 * r + 1); let sum = 0;
  for (let i = -r; i <= r; i++) sum += (k[i + r] = Math.exp(-i * i / (2 * sigma * sigma)));
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  const a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0; for (let i = -r; i <= r; i++) { const q = x + i; v += k[i + r] * src[y * w + (q < 0 ? 0 : q >= w ? w - 1 : q)]; } a[y * w + x] = v;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0; for (let i = -r; i <= r; i++) { const q = y + i; v += k[i + r] * a[(q < 0 ? 0 : q >= h ? h - 1 : q) * w + x]; } b[y * w + x] = v;
  }
  return b;
}
function fromRim(w, h, yes) {
  const n = w * h, seen = new Uint8Array(n), queue = new Int32Array(n); let a = 0, b = 0;
  const push = (i) => { if (!seen[i] && yes(i)) { seen[i] = 1; queue[b++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (a < b) { const i = queue[a++], x = i % w; if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w); }
  return { seen, count: b };
}
const smooth = (a, b, v) => { v = (v - a) / (b - a); v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
function lines(d, w, h) {
  const n = w * h, lum = new Float32Array(n), al = new Float32Array(n);
  let clear = false;
  for (let i = 0; i < n; i++) {
    const a = d[i * 4 + 3] / 255; al[i] = a; if (a < 0.5) clear = true;
    lum[i] = ((0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255) * a + (1 - a) * 0.96;
  }
  const s = Math.max(0.8, Math.max(w, h) / 1100), g1 = blur(lum, w, h, s), g2 = blur(lum, w, h, s * 1.7), wide = blur(lum, w, h, s * 14);
  const out = new Uint8ClampedArray(n * 4), edge = clear ? blur(al, w, h, s) : null;
  const ground = clear ? null : fromRim(w, h, (i) => g1[i] < 0.2).seen;
  for (let i = 0; i < n; i++) {
    const local = Math.max(0.16, wide[i]);
    let v = smooth(0.011, 0.05, (g2[i] - g1[i]) / local * 0.9);
    if (!ground?.[i]) v = Math.max(v, smooth(0.2, 0.05, g1[i]) * 0.55);
    if (edge) { const e = edge[i]; v = Math.max(v * al[i], smooth(0.25, 0.5, e) * smooth(0.8, 0.5, e)); }
    out[i * 4 + 3] = 255 * Math.min(1, v);
  }
  return out;
}
function ink(d, n) {
  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) out[i * 4 + 3] = 255 * smooth(0.82, 0.25, (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255);
  return out;
}
function cut(d, w, h) {
  const n = w * h; let clearN = 0;
  for (let i = 0; i < n; i++) if (d[i * 4 + 3] < 20) clearN++;
  const clear = clearN > n * 0.04;
  if (!clear) {
    const rim = [];
    for (let x = 0; x < w; x += 3) for (const y of [1, 4, h - 5, h - 2]) rim.push((y * w + x) * 4);
    for (let y = 0; y < h; y += 3) for (const x of [1, 4, w - 5, w - 2]) rim.push((y * w + x) * 4);
    const mid = [0, 1, 2].map((c) => { const v = rim.map((i) => d[i + c]).sort((a, b) => a - b); return v[v.length >> 1]; });
    const far = (i) => Math.max(Math.abs(d[i] - mid[0]), Math.abs(d[i + 1] - mid[1]), Math.abs(d[i + 2] - mid[2]));
    const away = rim.map(far).sort((a, b) => a - b);
    if (away[Math.floor(away.length * 0.97)] > 12) return null;
    const { seen, count } = fromRim(w, h, (i) => far(i * 4) < 22);
    if (count < n * 0.08 || count > n * 0.96) return null;
    const m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = seen[i] ? 0 : 1;
    const soft = blur(m, w, h, 0.9);
    for (let i = 0; i < n; i++) d[i * 4 + 3] = 255 * smooth(0.42, 0.92, soft[i]);
  }
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 - x0 < w * 0.12 || y1 - y0 < h * 0.12) return null;
  return { clear, box: { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } };
}
onmessage = ({ data: m }) => {
  let d;
  if (m.bitmap) {
    try { const g = new OffscreenCanvas(m.w, m.h).getContext("2d", { willReadFrequently: true }); g.drawImage(m.bitmap, 0, 0); m.bitmap.close(); d = g.getImageData(0, 0, m.w, m.h).data; }
    catch { postMessage({ id: m.id, failed: true }); return; }
  } else d = new Uint8ClampedArray(m.data);
  if (m.type === "cut") { const r = cut(d, m.w, m.h); postMessage(r ? { id: m.id, cut: true, ...r, w: m.w, h: m.h, data: d.buffer } : { id: m.id }, r ? [d.buffer] : []); return; }
  const out = m.type === "ink" ? ink(d, m.w * m.h) : lines(d, m.w, m.h);
  postMessage({ id: m.id, w: m.w, h: m.h, data: out.buffer }, [out.buffer]);
};
