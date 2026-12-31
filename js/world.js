
import { ROOMS, MASTHEAD } from "./data.js";
export const CW = 1;
export const CH = 0.75;
export const BP = 1.04;
export const SW = 0.7;
export const LIFT = 0.02;
export const XR = 4 * BP + CW;
export const STEPS = 6;
export const RAIL = 72;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function layout(vw, vh, manifest, shrink = null) {
  const phone = vw < 900;
  const rail = phone ? 0 : RAIL;
  const bar = phone ? 56 : 64;
  const CAP = phone ? (vw < 600 ? 0.72 : 0.5) : 0.25;
  const GAP = phone ? 0.10 : 0.07;
  const FP = CH + CAP + GAP;
  const foot = phone ? 50 : 56;
  const topInset = bar + 10, botInset = foot;
  const availW = vw - rail;
  const availH = vh - topInset - botInset;
  const tall = phone && vw < 600 ? clamp(1 + (vh / vw - 2) * 0.55, 1, 1.09) : 1;
  const k = phone ? (vw < 600 ? clamp(vw / 390, 0.92, 1.12) * tall : clamp(vw / 640, 1.15, 1.45)) : clamp(Math.min(vw / 1440, vh / 860), 1, 1.75);
  const capEst = (phone ? 225 : 172) * k;
  const U = Math.max(120, Math.min((phone ? (vw < 600 ? 1.4 : 1.16) : 0.56) * availW, (availH - capEst - (phone && vw < 600 ? 8 : 20)) / (phone && vw < 600 ? 0.66 : 0.70)));
  const track = phone ? 0.008 : 0.018, edge = clamp(0.05 * vw, 20, 84) + track * U + 1;
  const capW = phone ? Math.min(1, (vw - edge - 16) / U) : 1;
  const bubblePx = phone ? 40 : 52;
  const bubbleR = bubblePx / 2 / U;
  const floorY = (f) => -f * FP;
  const roofY = floorY(2) - LIFT - CH - 0.12;
  const MODEL_H = 0.74;
  const cells = ROOMS.map((r) => {
    const bb = manifest && manifest.rooms && manifest.rooms[r.n - 1] && manifest.rooms[r.n - 1].bbox;
    let sc = bb ? Math.min(1, MODEL_H / Math.max(0.5, bb[3] - bb[1])) : 1;
    if (MASTHEAD[r.id]) sc *= phone ? 0.94 : 0.88;
    if (shrink && shrink[r.n - 1] < 1) sc *= shrink[r.n - 1];
    if (phone && vw < 600 && bb) sc = Math.min(sc, (vw - 10) / ((bb[2] - bb[0]) * U));
    const w = CW * sc, h = CH * sc;
    const x = r.col * BP + (CW - w) / 2, y = floorY(r.floor) - h + (bb ? (1 - bb[3]) * h : -LIFT);
    return { n: r.n, id: r.id, floor: r.floor, col: r.col, x, y, w, h, sc, cx: x + w / 2, cy: y + h / 2 };
  });
  const variant = (n) => (phone ? "A" : "ABC"[(n - 1) % 3]);
  const variantDx = (n) => (variant(n) === "B" ? 0.12 : variant(n) === "C" ? -0.12 : 0);
  const caps = cells.map((c) => (variant(c.n) === "B"
    ? { x: c.cx - 0.22, y: floorY(c.floor), w: Math.max(0.74, Math.min(1, 450 / U)), h: CAP }
    : { x: c.cx - (phone ? (vw / 2 - edge) / U : capW / 2), y: floorY(c.floor), w: capW, h: CAP }));
  const bubbles = caps.map((k, i) => ({ x: k.x + bubbleR, y: floorY(cells[i].floor), r: bubbleR }));
  const screenCx = rail + availW / 2;
  const restTop = topInset;
  const viewFor = (wx, wyTop, sx, syTop, unit) => ({ x: wx - (sx - vw / 2) / unit, y: wyTop + (vh / 2 - syTop) / unit, unit });
  const rest = (n, dx = 0) => { const c = cells[n - 1]; return viewFor(c.cx + dx, c.y, screenCx, restTop, U); };
  const small = vw < 600;
  const GC = 0.97, GR = 0.9, gx0 = 2 * BP + CW / 2 - (2 * GC + CW) / 2, gy0 = roofY - 0.1;
  const grid = small ? ROOMS.map((r, i) => {
    const bb = (manifest && manifest.rooms && manifest.rooms[i] && manifest.rooms[i].bbox) || [0.1, 0.14, 0.9, 0.88];
    const col = i % 3, row = Math.floor(i / 3), base = gy0 + row * GR + 0.68;
    return { x: gx0 + col * GC, y: base - bb[3] * CH, w: CW, h: CH, base, col, row };
  }) : null;
  const sun = small ? { x: 2 * BP + CW / 2, y: gy0 + 0.68, r: 0.86 } : { x: 2 * BP + CW / 2, y: floorY(2), r: phone ? 1.35 : 1.12 };
  const poster = () => {
    if (grid) {
      const x0 = gx0 - 0.02, x1 = gx0 + 2 * GC + CW + 0.02, y0 = gy0 - 0.06, y1 = gy0 + 4 * GR + 0.68 + 0.2;
      const tight = vh < 700, word = Math.min(0.2 * vw, 0.105 * vh);
      const top = bar + (tight ? 8 : 14) + word * 0.82 + (tight ? 8 : 34), bottom = vh - (tight ? 58 : 70);
      const unit = Math.min((vw - 12) / (x1 - x0), (bottom - top) / (y1 - y0));
      const w = (x1 - x0) * unit, h = (y1 - y0) * unit, bx = (vw - w) / 2, by = top + (bottom - top - h) * 0.5;
      const v = viewFor((x0 + x1) / 2, y0, bx + w / 2, by, unit);
      v.box = { left: bx, top: by, right: bx + w, bottom: by + h, ground: by + h, wordBand: 0, word, tight };
      return v;
    }
    const sunTop = sun.y - sun.r;
    const x0 = phone ? -0.08 : -SW, x1 = phone ? XR + 0.08 : XR + SW;
    const y0 = Math.min(roofY - 0.08, sunTop), y1 = phone ? CAP - 0.06 : 0.20;
    const m = phone ? 10 : Math.max(40, 0.05 * availW);
    const left = rail + m, right = vw - m;
    const wordBand = phone ? 0 : clamp(0.175 * vh, 110, 230);
    const top = phone ? bar + 20 + 0.2 * vw + 44 : bar + 14;
    const bottom = phone ? vh - 40 - 48 - 22 : vh - wordBand - 18;
    const unit = Math.min((right - left) / (x1 - x0), (bottom - top) / (y1 - y0));
    const w = (x1 - x0) * unit, h = (y1 - y0) * unit;
    const bx = (left + right - w) / 2, by = phone ? top + (bottom - top - h) * 0.36 : bottom - h;
    const v = viewFor((x0 + x1) / 2, y0, bx + w / 2, by, unit);
    v.box = { left: bx, top: by, right: bx + w, bottom: by + h, ground: by + (0 - y0) * unit, wordBand };
    return v;
  };
  function stair(f, side, rise) {
    const y0 = floorY(f), dir = side === "right" ? 1 : -1, xin = side === "right" ? XR : 0;
    const a = xin + dir * 0.10, b = xin + dir * (SW - 0.10);
    const run = (b - a) / STEPS, h = rise / (2 * STEPS);
    const treads = [];
    for (let i = 1; i <= STEPS; i++) treads.push([a + run * (i - 0.5), y0 - h * i]);
    for (let i = 1; i <= STEPS; i++) treads.push([b - run * (i - 0.5), y0 - h * (STEPS + i)]);
    const line = [[a, y0]];
    for (let i = 1; i <= STEPS; i++) line.push([a + run * (i - 1), y0 - h * i], [a + run * i, y0 - h * i]);
    for (let i = 1; i <= STEPS; i++) line.push([b - run * (i - 1), y0 - h * (STEPS + i)], [b - run * i, y0 - h * (STEPS + i)]);
    return { from: f, side, rise, start: [xin, y0], end: [xin, y0 - rise], turn: [b, y0 - rise / 2], treads, line };
  }
  const stairs = [stair(0, "right", FP), stair(1, "left", FP), stair(2, "right", floorY(2) - roofY)];
  const B = bubbles.map((b) => [b.x, b.y]);
  const route = {
    door: [[-SW - 0.9, 0], [-SW / 2, 0], B[0]],
    walk: (n) => [B[n - 2], B[n - 1]],
    climb: (f) => { const s = stairs[f], from = f === 0 ? 4 : 9; return { pre: [B[from], s.start], treads: s.treads, turn: s.turn, post: [s.end, B[from + 1]] }; },
    roof: { pre: [B[14], stairs[2].start], treads: stairs[2].treads, turn: stairs[2].turn, post: [stairs[2].end, [sun.x, roofY]], sun },
  };
  return {
    phone, rail, bar, foot, k, vw, vh, U, FP, CAP, GAP, capW, track, edge, bubblePx, topInset, botInset, restTop, screenCx,
    variant, variantDx, floorY, roofY, cells, caps, bubbles, stairs, route, sun, rest, poster, grid, small,
    interior: { x0: 0, x1: XR }, towers: { left: { x0: -SW, x1: 0 }, right: { x0: XR, x1: XR + SW } },
    halftoneCells: clamp(Math.round((CH * U) / (phone ? 6.5 : 7.5)), 26, 84),
  };
}
export const toScreen = (view, vw, vh, x, y) => [(x - view.x) * view.unit + vw / 2, (y - view.y) * view.unit + vh / 2];
export const toWorld = (view, vw, vh, sx, sy) => [(sx - vw / 2) / view.unit + view.x, (sy - vh / 2) / view.unit + view.y];
export const domTransform = (view, U, vw, vh) => ({ tx: vw / 2 - view.x * view.unit, ty: vh / 2 - view.y * view.unit, s: view.unit / U });
export const lerpView = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, unit: a.unit + (b.unit - a.unit) * t });
export function along(points, t) {
  if (points.length === 1) return points[0].slice();
  let total = 0; const seg = [];
  for (let i = 1; i < points.length; i++) { const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); seg.push(d); total += d; }
  let want = clamp(t, 0, 1) * total;
  for (let i = 0; i < seg.length; i++) {
    if (want <= seg[i] || i === seg.length - 1) { const k = seg[i] ? clamp(want / seg[i], 0, 1) : 0; return [points[i][0] + (points[i + 1][0] - points[i][0]) * k, points[i][1] + (points[i + 1][1] - points[i][1]) * k]; }
    want -= seg[i];
  }
  return points[points.length - 1].slice();
}
export function hop(from, treads, t, lift = 0.05) {
  const pts = [from, ...treads], n = treads.length, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  const a = pts[i], b = pts[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * lift];
}
export function fitRect(box, aspect, fit = "contain", pos = [0.5, 0.5]) {
  const boxAspect = box.width / box.height;
  const wide = fit === "cover" ? aspect > boxAspect : aspect < boxAspect;
  const h = wide ? box.height : box.width / aspect, w = wide ? box.height * aspect : box.width;
  return { x: box.left + (box.width - w) * pos[0], y: box.top + (box.height - h) * pos[1], width: w, height: h };
}
export const circleIn = (rect, c, r) => ({ x: rect.x + c[0] * rect.width, y: rect.y + c[1] * rect.height, r: r * rect.height });
