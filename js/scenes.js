
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const prog = (t, a, b) => clamp((t - a) / (b - a));
const io2 = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
const out2 = (k) => 1 - (1 - k) * (1 - k);
const geo = (a, b, k) => a * Math.pow(b / a, k);
const n1 = (v) => v.toFixed(1);
const DEF = {
  2: { shape: "arch", at: [0.417, 0.423, 0.478, 0.655], tone: "indigo", side: -1, far: 0.62 },
  4: { shape: "kite", at: [0.4158, 0.5637, 0.4348, 0.5909], tone: "paper", side: -1, far: 1.42, lay: true, sun: [0.3119, 0.1333, 0.4219, 0.28],
    way: [[0.27, 0.27], [0.638, 0.527], [0.757, 0.782]], tall: [[0.62, 0.3], [0.4714, 0.6586], [0.21, 0.745]] },
  7: { shape: "rect", at: [0.573, 0.512, 0.645, 0.685], tone: "paper", side: 1, far: 0.5, grow: 0.09 },
  9: { shape: "rect", at: [0.775, 0.7017, 0.7975, 0.775], tone: "terra", side: 1, far: 0.62, leaf: [[-0.24, 0.26, -9, 0.08, 0.5], [-0.34, -0.2, 7, 0.1, 1], [0.6, -0.12, 9, 0.1, 1]],
    leafTall: [[-0.4, 0.02, -12, 0.02, 0.5], [-0.5, -0.24, 8, 0.1, 1], [0.95, -0.1, 10, 0.1, 1]] },
  12: { shape: "lune", at: [0.5454, 0.3388, 0.595, 0.375], tone: "ink", side: 0, up: true, far: 1 },
  14: { shape: "disc", at: [0.4378, 0.1342, 0.5618, 0.2996], tone: "cobalt", side: 0, far: 1 },
};
const KITE = [[1, 0], [0.158, 0.14], [0, 1], [1, 0.618]];
const T = { from: -0.05, to: 0.32, hold: 0.5, side: 0.27, close: 0.2 };
export function sceneTimes(n, a) {
  const d = DEF[n]; if (!d || !document.querySelector(`#room-${String(n).padStart(2, "0")}>.scene`)) return null;
  const o1 = a + T.to, c0 = o1 + T.hold;
  return { o0: a + T.from, o1, c0, c1: c0 + (d.side || d.up ? T.side : T.close), e: d.side || d.up ? c0 + 0.02 : c0 + T.close, stop: o1 + T.hold * 0.5 };
}
export function makeScenes({ plan, stage2, root }) {
  const all = Object.keys(DEF).map(Number).filter((n) => plan[n - 1].o).map((n) => {
    const box = document.querySelector(`#room-${String(n).padStart(2, "0")}>.scene`), q = (s) => box.querySelector(s);
    return { n, d: DEF[n], o: plan[n - 1].o, box, room: box.parentNode, inner: q(".scene-in"), grow: Array.from(box.querySelectorAll(".scene-grow")), text: [DEF[n].lay ? null : q(".scene-name"), q(".scene-say")], light: q(".scene-light"), cut: q(".scene-section"), sun: q(".scene-sun"), shade: q(".scene-shade"), dial: q(".dial"), arch: q(".arch"), umb: q(".scene-umb"), skin: q(".scene-umb img"), cast: q(".scene-cast"), leaf: Array.from(box.querySelectorAll(".scene-leaf")), pic: q(".scene-pic"), on: false, near: false, was: {} };
  });
  let W = 0, H = 0, now = null;
  const put = (s, key, el, prop, v) => { if (el && s.was[key] !== v) { s.was[key] = v; el.style[prop] = v; } };
  function layout(vw, vh, corner) {
    W = vw; H = vh; const tall = matchMedia("(max-width:899px),(max-aspect-ratio:5/4)").matches;
    all.forEach((s) => { const p = corner(s.n); s.box.style.left = -p[0] + "px"; s.box.style.top = -p[1] + "px"; s.box.style.width = vw + "px"; s.box.style.height = vh + "px"; s.was = {}; s.tall = tall; });
    all.forEach(measure);
  }
  function measure(s) {
    const beside = (s) => parseFloat(getComputedStyle(s.text[1]).top) + parseFloat(getComputedStyle(s.text[1].firstChild).height) / 2;
    if (s.d.leaf) { const c = getComputedStyle(s.text[0]); s.cueY = s.tall && parseFloat(c.top) + 0.8 * parseFloat(c.fontSize) > H - 108 ? beside(s) : 0; }
    if (s.sun) { const c = getComputedStyle(s.sun), r = parseFloat(c.width) / 2, x = parseFloat(c.left) + r, y = parseFloat(c.top) + r, far = (r * 0.208) / 0.124; s.g = { r, x, y, cy: y + far, far }; }
    if (s.arch) { const c = getComputedStyle(s.arch), w = parseFloat(c.width); s.a = { x: parseFloat(c.left) + w / 2, y: parseFloat(c.top) + (w * 215) / 320 }; s.cueY = s.tall ? beside(s) : H - 77; const y = chalk.fit(s); if (y && !s.tall) s.cueY = y; }
    if (s.umb) { const c = getComputedStyle(s.pic), w = parseFloat(c.width); s.p = { x: parseFloat(c.left), y: parseFloat(c.top), w, h: w * (s.tall ? 5773 / 3060 : 9 / 16), r: parseFloat(getComputedStyle(s.umb).width) / 2, way: s.tall ? s.d.tall : s.d.way, turn: s.tall ? 90 : 0 }; }
  }
  const onPic = (s, f) => [s.p.x + f[0] * s.p.w, s.p.y + f[1] * s.p.h];
  function hole(s, t, m, c) {
    const { d, o } = s, box = (x0, y0, x1, y1) => ({ d: `M${n1(x0)} ${n1(y0)}H${n1(x1)}V${n1(y1)}H${n1(x0)}Z`, inside: (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 });
    if (t >= o.o1 && t <= o.c0) return Object.assign(box(0, 0, W, H), { full: true, e: 1, q: 0 });
    if (d.shape === "disc") {
      const r = geo(((m.x1 - m.x0) / 2) * 0.6, Math.hypot(Math.max(c.x, W - c.x), Math.max(c.y, H - c.y)) + 3, c.e);
      return { d: `M${n1(c.x - r)} ${n1(c.y)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0Z`, inside: (x, y) => Math.hypot(x - c.x, y - c.y) <= r, full: false, e: c.e, q: 0 };
    }
    if (t > o.c0 && d.up) { const q = io2(prog(t, o.c0, o.c1)); return Object.assign(box(-2, -2, W + 2, lerp(H + 2, -2, q)), { full: false, e: 1, q }); }
    if (t > o.c0) {
      const q = io2(prog(t, o.c0, o.c1)), x = d.side < 0 ? lerp(W, -2, q) : lerp(0, W + 2, q);
      return Object.assign(d.side < 0 ? box(-2, -2, x, H + 2) : box(x, -2, W + 2, H + 2), { full: false, e: 1, q });
    }
    const k = prog(t, o.o0, o.o1), e = lerp(k, io2(k), 0.5), cx1 = W / 2, cy1 = H / 2;
    if (d.shape === "kite") {
      const w0 = m.x1 - m.x0, h0 = m.y1 - m.y0, mid = [0.58, 0.44], turn = 0.5 * Math.sin(Math.PI * e) * (1 - e);
      const P = KITE.map((q) => [(q[0] - mid[0]) * w0, (q[1] - mid[1]) * h0]), edge = (i) => { const a = P[i], b = P[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = (a[0] - b[0]) / l; return [nx, ny, Math.abs(a[0] * nx + a[1] * ny)]; };
      const z1 = Math.max(...[0, 1, 2, 3].map((i) => { const n = edge(i); return ((Math.abs(n[0]) * W + Math.abs(n[1]) * H) / 2 + 3) / n[2]; })), z = geo(1, z1, e), w = (z - 1) / (z1 - 1);
      const x = lerp(m.x0 + mid[0] * w0, cx1, w), y = lerp(m.y0 + mid[1] * h0, cy1, w) - 0.12 * H * Math.sin(Math.PI * e) * (1 - e), c = Math.cos(turn), n = Math.sin(turn);
      const Q = P.map((q) => [x + (q[0] * c - q[1] * n) * z, y + (q[0] * n + q[1] * c) * z]);
      return { d: `M${Q.map((q) => n1(q[0]) + " " + n1(q[1])).join("L")}Z`, inside: (px, py) => { let a = 0; for (let i = 0; i < 4; i++) { const u = Q[i], v = Q[(i + 1) % 4], g = Math.sign((v[0] - u[0]) * (py - u[1]) - (v[1] - u[1]) * (px - u[0])); if (a && g && g !== a) return false; a = a || g; } return true; }, full: false, e, q: 0 };
    }
    if (d.shape === "lune") {
      const g = s.a, a0 = (m.x1 - m.x0) / 2, a1 = Math.hypot(Math.max(g.x, W - g.x), g.y) + 3, a = geo(a0, a1, e), w = (a / a0 - 1) / (a1 / a0 - 1), x = lerp((m.x0 + m.x1) / 2, g.x, w), y = lerp(m.y1, g.y, w), foot = lerp(m.y1, H + 3, Math.pow(w, 0.8));
      return { d: `M${n1(x - a)} ${n1(foot)}V${n1(y)}A${n1(a)} ${n1(a)} 0 0 1 ${n1(x + a)} ${n1(y)}V${n1(foot)}Z`, inside: (px, py) => (py <= y ? Math.hypot(px - x, py - y) <= a : py <= foot && Math.abs(px - x) <= a), full: false, e, q: 0 };
    }
    const hw = (m.x1 - m.x0) / 2, hh = d.shape === "arch" ? hw : (m.y1 - m.y0) / 2, cx0 = (m.x0 + m.x1) / 2, cy0 = m.y0 + hh;
    const z1 = d.shape === "arch" ? (Math.hypot(cx1, cy1) + 3) / hw : Math.max((cx1 + 3) / hw, (cy1 + 3) / hh), z = geo(1, z1, e), w = (z - 1) / (z1 - 1);
    const cx = lerp(cx0, cx1, w), cy = lerp(cy0, cy1, w), a = hw * z, b = hh * z;
    if (d.shape === "rect") return Object.assign(box(cx - a, cy - b, cx + a, cy + b), { full: false, e, q: 0 });
    const foot = cy + (m.y1 - cy0) * z;
    return { d: `M${n1(cx - a)} ${n1(foot)}V${n1(cy)}A${n1(a)} ${n1(a)} 0 0 1 ${n1(cx + a)} ${n1(cy)}V${n1(foot)}Z`, inside: (x, y) => (y <= cy ? Math.hypot(x - cx, y - cy) <= a : y <= foot && Math.abs(x - cx) <= a), full: false, e, q: 0 };
  }
  function sunAt(s, t, m, p, time) {
    const g = s.g, k = t > s.o.c0 ? 1 - prog(t, s.o.c0, s.o.c1) : prog(t, s.o.o0, s.o.o1), e = lerp(k, io2(k), 0.5), w = io2(prog(e, 0.24, 1)), hk = io2(p.k);
    const own = lerp(-60, 8, prog(t, s.o.o1 - 0.12, s.o.c0 + 0.12)) + 3.5 * Math.sin(time * 0.4), by = clamp((Math.atan2(g.x - p.x * W, Math.max(p.y * H - g.cy, 0.1 * H)) * 180) / Math.PI, -82, 82);
    const a = lerp(own, by, hk), x = g.x + g.far * Math.sin((a * Math.PI) / 180), y = g.cy - g.far * Math.cos((a * Math.PI) / 180);
    return { a, e, x: lerp((m.x0 + m.x1) / 2, x, w), y: lerp((m.y0 + m.y1) / 2, y, w), r: lerp((m.x1 - m.x0) / 2, g.r, w) };
  }
  function umbAt(s, t, m, p, h) {
    const { o } = s, g = s.p, A = onPic(s, g.way[0]), B = onPic(s, g.way[1]), C = onPic(s, g.way[2]), a = out2(prog(t, o.o1 - 0.16, o.stop - 0.05)), b = Math.pow(prog(t, o.stop + 0.03, o.c0 + 0.12), 1.6);
    const own = [lerp(lerp(A[0], B[0], a), C[0], b), lerp(lerp(A[1], B[1], a), C[1], b)], hk = io2(p.k), w = io2(prog(h.e, g.turn ? 0.74 : 0.62, 1)), sx0 = m.x0, sx1 = m.x1;
    const x = lerp(own[0], p.x * W, hk), y = lerp(own[1], p.y * H, hk);
    return { x: lerp((sx0 + sx1) / 2, x, w), y: lerp((m.y0 + m.y1) / 2, y, w), r: lerp((sx1 - sx0) / 2, g.r, w), up: 1 - prog(h.e, 0.5, 1) + prog(t, o.c0, o.c0 + 0.12), skin: prog(h.e, 0.55, 0.95) * (1 - prog(t, o.c0, o.c0 + 0.04)), walk: x };
  }
  const chalk = (() => {
    let c = null, x = null, pat = null, wipe = null, dot = null, d = 1, last = null, len = 0, ink = 0, held = false, tray = null;
    const tile = new Image(), INKS = ["#f3eee3", "#74b6ea", "#ff7a3d"], STICKS = [[0.04, 0.27], [0.3, 0.56], [0.645, 0.945]];
    function fit(s) {
      const k = s.inner.querySelector(".scene-chalks"); tray = { x: k.offsetLeft, y: k.offsetTop, w: k.offsetWidth };
      if (!c) {
        c = document.createElement("canvas"); c.className = "scene-chalk"; c.setAttribute("aria-hidden", "true"); c.width = c.height = 1;
        wipe = document.createElement("button"); wipe.type = "button"; wipe.className = "chalk-wipe"; wipe.textContent = "Wipe the board"; wipe.hidden = true; wipe.addEventListener("click", clean);
        dot = document.createElement("i"); dot.className = "chalk-dot"; dot.setAttribute("aria-hidden", "true");
        s.inner.insertBefore(c, s.inner.querySelector(".scene-say")); s.inner.append(dot, wipe);
      } else if (c.width > 1 && (c.width !== Math.round(W * d) || c.height !== Math.round(H * d))) { c.width = c.height = 1; wipe.hidden = true; }
      mark(dot.classList.contains("on"));
      const y = !s.tall && tray.x + STICKS[2][1] * tray.w > W - 190 ? tray.y - 44 : 0; wipe.style.bottom = y ? H - y - 22 + "px" : ""; return y;
    }
    function mark(on) { const q = STICKS[ink]; dot.style.left = n1(tray.x + ((q[0] + q[1]) / 2) * tray.w) + "px"; dot.style.top = n1(tray.y - 13) + "px"; dot.style.background = INKS[ink]; dot.classList.toggle("on", !!on); }
    const at = (px, py) => { const u = tray && tray.w ? (px - tray.x) / tray.w : -1; return py > tray.y - 16 && py < tray.y + 34 ? STICKS.findIndex((q) => u >= q[0] && u <= q[1]) : -1; };
    function pick(px, py) { const i = at(px, py); if (i < 0) return false; ink = i; pat = null; last = null; held = true; if (x) ready(); mark(true); return true; }
    function ready() {
      if (c.width > 1 && pat) return true;
      if (c.width <= 1) { d = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(W * d); c.height = Math.round(H * d); x = c.getContext("2d"); x.lineCap = x.lineJoin = "round"; pat = null; }
      const set = () => { const k = document.createElement("canvas"), g = k.getContext("2d"); k.width = k.height = 256; g.drawImage(tile, 0, 0); if (ink) { g.globalCompositeOperation = "source-in"; g.fillStyle = INKS[ink]; g.fillRect(0, 0, 256, 256); } pat = x.createPattern(k, "repeat"); };
      if (tile.complete && tile.naturalWidth) set(); else { tile.onload = () => { if (x) set(); }; if (!tile.src) tile.src = new URL("../assets/img/scenes/12-chalk.webp", import.meta.url).href; }
      return !!pat;
    }
    function line(x0, y0, x1, y1, w) { x.strokeStyle = pat || INKS[ink]; x.globalAlpha = 0.95; x.lineWidth = w * d; x.beginPath(); x.moveTo(x0 * d, y0 * d); x.quadraticCurveTo(last.x * d, last.y * d, x1 * d, y1 * d); x.stroke(); }
    function to(px, py, first) {
      if (first) held = false; else if (held) return len;
      ready(); c.classList.remove("is-wiped");
      if (first || !last) { last = { x: px, y: py, mx: px, my: py, w: 5.6 }; line(px, py, px + 0.1, py, 5.6); return len; }
      const l = Math.hypot(px - last.x, py - last.y); if (l < 1.5) return len;
      const w = last.w + (lerp(6.4, 3.8, clamp(l / 42)) - last.w) * 0.25, mx = (px + last.x) / 2, my = (py + last.y) / 2;
      line(last.mx, last.my, mx, my, w); last = { x: px, y: py, mx, my, w }; len += l;
      if (len > 24 && wipe.hidden) { wipe.hidden = false; mark(true); }
      return len;
    }
    function clean() { c.classList.add("is-wiped"); len = 0; last = null; const back = document.activeElement === wipe; wipe.hidden = true; if (back) { const a = wipe.parentNode.querySelector(".scene-link a"); if (a) a.focus({ preventScroll: true }); } setTimeout(() => { if (x && !len) x.clearRect(0, 0, c.width, c.height); c.classList.remove("is-wiped"); }, 300); }
    return { fit, to, pick, at, end: () => { last = null; held = false; }, drop: () => { if (c) { c.remove(); wipe.remove(); dot.remove(); c = x = pat = wipe = dot = last = null; len = ink = 0; } } };
  })();
  function close(s) {
    s.on = false; s.box.classList.remove("is-open"); s.room.classList.remove("in-scene"); s.was = {};
    s.box.style.clipPath = s.box.style.webkitClipPath = ""; if (s.inner) s.inner.style.transform = "";
  }
  function frame(t, cam, model, hand, time) {
    now = null;
    for (const s of all) {
      if (!s.near && t > s.o.o0 - 2 && t < s.o.c1 + 1.2) { s.near = true; s.box.classList.add("is-near"); measure(s); }
      const on = t > s.o.o0 && t < s.o.c1;
      if (!on) { if (s.on) close(s); continue; }
      const b = model(s.n), at = s.d.at, m = { x0: b.x + at[0] * b.w, y0: b.y + at[1] * b.h, x1: b.x + at[2] * b.w, y1: b.y + at[3] * b.h }, p = hand(s.n), k = io2(p.k);
      const c = s.sun ? sunAt(s, t, m, p, time) : null, h = hole(s, t, m, c);
      if (!s.on) { s.on = true; s.box.classList.add("is-open"); s.room.classList.add("in-scene"); }
      put(s, "tf", s.box, "transform", `translate3d(${(-cam.x / cam.s).toFixed(3)}px,${(-cam.y / cam.s).toFixed(3)}px,0) scale(${(1 / cam.s).toFixed(6)})`);
      const clip = h.full ? "" : `path("${h.d}")`;
      if (s.was.clip !== clip) { s.was.clip = clip; s.box.style.clipPath = clip; s.box.style.webkitClipPath = clip; }
      const far = lerp(s.d.far, 1, out2(h.e)), rest = prog(t, s.o.o1, s.o.c0), by = s.d.side * W * h.q;
      put(s, "in", s.inner, "transform", s.d.up && h.q ? `translate3d(0,${n1(-H * h.q)}px,0)` : h.e >= 1 || s.d.lay ? "none" : `scale(${far.toFixed(4)})`);
      s.grow.forEach((g, i) => put(s, "g" + i, g, "transform", `translate3d(${n1(0.3 * by)}px,0,0) scale(${((s.d.lay ? far : 1) * (1 + (s.d.grow || 0.045) * prog(t, s.o.o1 - 0.1, s.o.c1))).toFixed(4)})`));
      s.text.forEach((g, i) => put(s, "t" + i, g, "transform", by ? `translate3d(${n1(Math.max(0.06 * by, -20))}px,0,0)` : "none"));
      if (c) {
        put(s, "sun", s.sun, "transform", `translate3d(${n1(c.x - s.g.x)}px,${n1(c.y - s.g.y)}px,0) scale(${(c.r / s.g.r).toFixed(4)})`);
        put(s, "sh", s.shade, "transform", `rotate(${c.a.toFixed(2)}deg)`); put(s, "so", s.shade, "opacity", prog(c.e, 0.45, 0.95).toFixed(3));
        const dr = out2(prog(c.e, 0.3, 1)).toFixed(3); if (s.was.dr !== dr) { s.was.dr = dr; s.dial.style.setProperty("--dr", dr); }
      }
      if (s.arch) {
        const dr = (t < s.o.stop ? 0.8 * prog(t, s.o.o0 + 0.14, s.o.stop - 0.05) : lerp(0.8, 1, prog(t, s.o.stop + 0.02, s.o.c0 - 0.04))).toFixed(3); if (s.was.dr !== dr) { s.was.dr = dr; s.arch.style.setProperty("--dr", dr); }
      }
      let um = null;
      if (s.umb) {
        const q = s.d.sun; um = umbAt(s, t, { x0: b.x + q[0] * b.w, y0: b.y + q[1] * b.h, x1: b.x + q[2] * b.w, y1: b.y + q[3] * b.h }, p, h); const z = um.r / s.p.r, sway = 5 * Math.sin(um.walk / 46);
        put(s, "um", s.umb, "transform", `translate3d(${n1(um.x)}px,${n1(um.y)}px,0) scale(${z.toFixed(4)})`); put(s, "sk", s.skin, "opacity", um.skin.toFixed(3)); put(s, "sr", s.skin, "transform", `rotate(${n1(s.p.turn + sway)}deg)`);
        put(s, "uo", s.umb, "visibility", t > s.o.c0 + 0.04 ? "hidden" : "visible");
        put(s, "ca", s.cast, "transform", `translate3d(${n1(um.x)}px,${n1(um.y)}px,0) rotate(${n1(s.p.turn - 31.3 + 0.35 * sway)}deg) scale(1,${(1 + 1.1 * um.up).toFixed(3)})`); put(s, "co", s.cast, "opacity", Math.max(0, 1 - 1.15 * um.up).toFixed(3));
      }
      if (s.d.leaf) {
        const on = prog(t, s.o.stop + 0.03, s.o.c1);
        s.leaf.forEach((g, i) => { const l = (s.tall ? s.d.leafTall : s.d.leaf)[i], z = l[4], c = 1 - io2(prog(t, s.o.o1 - 0.27, s.o.o1 + (i === 2 ? 0.01 : 0.12))), a = c - 0.32 * on, sw = clamp(p.lx, -0.12, 0.12) * 46 * z + (0.7 + 0.5 * z) * Math.sin(time * (0.62 + 0.11 * i) + i * 2.1);
          const f = i === 2 ? 0 : 0.8 + 0.2 * z, up = s.tall ? 0 : Math.max(0, -p.px) * f, R = (s.tall ? Math.abs(p.px) : Math.max(0, p.px)) * f;
          put(s, "l" + i, g, "transform", `translate3d(${n1((l[0] * a + clamp(p.lx, -0.12, 0.12) * 0.22 * z + 0.46 * R + 0.12 * up) * W + (0.35 + 0.5 * z) * by)}px,${n1((l[1] * a + clamp(p.ly, -0.1, 0.1) * 0.3 * z - 0.03 * R - 0.1 * up) * H)}px,0) rotate(${(l[2] * a + sw + 9 * R + 40 * up).toFixed(2)}deg) scale(${(1 - l[3] * a).toFixed(4)})`); });
      }
      if (s.light) {
        const x = lerp((W < H ? lerp(0.66, 0.92, rest) : lerp(0.42, 0.74, rest)) + 0.045 * Math.sin(time * 0.33), clamp(p.x, 0.3, 0.96), k);
        put(s, "lx", s.light, "transform", `translate3d(${n1((x - 0.5) * W)}px,0,0)`);
      }
      if (s.cut) put(s, "cut", s.cut, "clipPath", `circle(${n1(Math.min(W * 0.75, H) * 0.24 * k)}px at ${n1(p.x * W)}px ${n1(p.y * H)}px)`);
      now = { n: s.n, cueY: s.cueY || 0, tone: s.d.tone, full: h.full, live: h.full, inside: h.inside, d: h.d, sun: c || um, umb: um ? { x: um.x, y: um.y, r: um.r, k: prog(t, s.o.c0 + 0.02, s.o.c0 + 0.2) } : null };
    }
    const hd = now && !now.full ? `path(evenodd,"M0 0H${W}V${H}H0Z${now.d}")` : now ? "inset(50%)" : "";
    if (hd !== last.hole) { last.hole = hd; stage2.style.setProperty("--hole", hd || "none"); }
    if (!!now !== last.any) { last.any = !!now; root.classList.toggle("scene-on", !!now); }
    return now;
  }
  const last = { hole: "", any: false };
  function destroy() {
    chalk.drop();
    all.forEach((s) => { close(s); s.box.classList.remove("is-near"); s.box.removeAttribute("style"); [s.arch, s.inner, s.light, s.cut, s.sun, s.shade, s.dial, s.umb, s.skin, s.cast].concat(s.grow, s.text, s.leaf).forEach((e) => e && e.removeAttribute("style")); });
    stage2.style.removeProperty("--hole"); root.classList.remove("scene-on", "scene-foot"); now = null;
  }
  const mouth = (n) => { const a = DEF[n].at; return [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2]; };
  return { layout, frame, destroy, mouth, chalk, box: (n) => { const s = all.find((q) => q.n === n); return s ? s.inner : null; }, get now() { return now; } };
}
