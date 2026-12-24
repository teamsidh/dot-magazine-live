
import { paintSun, paintSub, paintWords, paintMark, paintShadow, shadowSpec, pieceOf } from "./compose.js";
const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
export const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3.4),
  in: (t) => t * t * t * 0.7 + t * 0.3 * t,
  io: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  stand: (t) => { const u = Math.pow(t, 1.3); return 1 - Math.exp(-6.2 * u) * Math.cos(6.9 * u) * (1 - t * t * t); },
  line: (t) => t,
  fold: (t) => 0.5 - Math.cos(PI * t) / 2,
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
const VS = `#version 300 es
in vec3 p; in vec2 uv; in vec2 c; in vec4 col; uniform mat4 M; out vec2 vuv; out vec2 vc; out vec4 vcol;
void main(){ vuv=uv; vc=c; vcol=col; gl_Position=M*vec4(p,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 vuv; in vec2 vc; in vec4 vcol; out vec4 o;
uniform sampler2D T; uniform int mode; uniform vec4 bounds; uniform vec2 wipe[3]; uniform vec4 box; uniform float sigma; uniform vec4 grow;
float erf(float x){ float s=sign(x),a=abs(x); x=1.+(.278393+(.230389+.078108*(a*a))*a)*a; x*=x; return s-s/(x*x); }
void main(){
  if(mode==2){ float k=.70710678/sigma;                       // the soft shadow of a rectangle, exactly
    float a=.25*(erf((vc.x-box.x)*k)-erf((vc.x-box.z)*k))*(erf((vc.y-box.y)*k)-erf((vc.y-box.w)*k)); o=vcol*a; return; }
  if(mode==1 && (vc.x<bounds.x||vc.y<bounds.y||vc.x>bounds.z||vc.y>bounds.w)) discard;
  for(int i=0;i<3;i++) if(wipe[i].y!=0. && (vc.x-wipe[i].x)*wipe[i].y<0.) discard;
  vec4 t = mode==1 ? texture(T,vuv) : vec4(1.);
  if(grow.w>0.) t*=1.-smoothstep(grow.z-grow.w,grow.z,distance(vc,grow.xy));
  o=t*vcol;
}`;
const TAU_REST = 0.0006, NONE = [0, 0, 0, 0, 0, 0];
export const WRITE = 1040;
export const rhythm = (letters) => { const gap = Math.max(26, Math.min(64, 900 / Math.max(1, letters))); return { gap, time: letters * gap }; };
export class Stage {
  constructor(canvas, { reduced = () => false, dpr = null, art, onlost, onback } = {}) {
    this.el = canvas; this.reduced = reduced; this.fixedDpr = dpr; this.art = art;
    const gl = this.gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no webgl2");
    this.build();
    canvas.addEventListener("webglcontextlost", (e) => { if (this.gone) return; e.preventDefault(); cancelAnimationFrame(this.raf); this.raf = 0; this.lost = true; onlost?.(); });
    canvas.addEventListener("webglcontextrestored", () => { if (this.gone) return; this.lost = false; this.build(); this.actors = []; this.tweens = []; onback?.(); });
    this.view = { w: 1, h: 1, cx: 0, cy: 0, s: 0.3 }; this.goal = { cx: 0, cy: 0, s: 0.3 }; this.vel = { cx: 0, cy: 0, s: 0 };
    this.pose = { yaw: 0, pitch: 0, vy: 0, vp: 0, ty: 0, tp: 0 };
    this.group = { lift: 0, roll: 0, a: 1 };
    this.actors = []; this.tweens = []; this.tasks = []; this.back = null;
  }
  release() { this.gone = this.lost = true; cancelAnimationFrame(this.raf); this.raf = 0; this.gl.getExtension("WEBGL_lose_context")?.loseContext(); this.actors = []; this.tweens = []; this.tasks = []; this.el.remove(); }
  build() {
    const gl = this.gl, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    ["p", "uv", "c", "col"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); gl.useProgram(p);
    this.u = Object.fromEntries(["M", "T", "mode", "bounds", "wipe", "box", "sigma", "grow"].map((n) => [n, gl.getUniformLocation(p, n)]));
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    [[0, 3, 0], [1, 2, 12], [2, 2, 20], [3, 4, 28]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, o); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    this.verts = [];
  }
  get dpr() { return this.fixedDpr || Math.min(window.devicePixelRatio || 1, 2.5); }
  size(w, h, fit, focus = null) {
    const d = this.dpr, W = Math.round(w * d), H = Math.round(h * d), other = this.el.width !== W || this.el.height !== H;
    if (other) { this.el.width = W; this.el.height = H; }
    this.view.w = w; this.view.h = h; this.fit = fit; this.focus = focus; return other;
  }
  aim(scene = this.scene) {
    const d = this.dpr, f = this.fit, o = this.focus; let s, cx, cy;
    if (o) {
      s = Math.min(f.w / (o.w * 1.12), f.h / (o.h * 1.22), Math.max(f.w / scene.W, f.h / scene.H) * 2.6);
      s = Math.max(s, Math.min(f.w / scene.W, f.h / scene.H));
      cx = f.x + f.w / 2 - (o.x + o.w / 2 - scene.W / 2) * s; cy = f.y + f.h / 2 - (o.y + o.h / 2 - scene.H / 2) * s;
    } else { s = Math.min(f.w / scene.W, f.h / scene.H); cx = f.x + f.w / 2; cy = f.y + f.h / 2; }
    const wpx = Math.max(2, Math.round(scene.W * s * d)); s = wpx / scene.W / d;
    const left = Math.round((cx - scene.W * s / 2) * d) / d, top = Math.round((cy - scene.H * s / 2) * d) / d;
    return { s, cx: left + scene.W * s / 2, cy: top + scene.H * s / 2 };
  }
  reframe(jump = false) {
    if (!this.scene) return;
    this.goal = this.aim();
    if (jump || this.reduced()) { Object.assign(this.view, this.goal); this.vel = { cx: 0, cy: 0, s: 0 }; this.repaint(); }
    this.wake();
  }
  get deep() { return 1.75 * Math.max(this.fit?.h || 600, (this.fit?.w || 400) * 0.8, 320); }
  raster(scene, rect, paint, R) {
    const m = 2, lim = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE);
    const x0 = Math.floor(rect.x * R) - m, y0 = Math.floor(rect.y * R) - m;
    const w = Math.min(lim, Math.max(1, Math.ceil((rect.x + rect.w) * R) + m - x0)), h = Math.min(lim, Math.max(1, Math.ceil((rect.y + rect.h) * R) + m - y0));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.setTransform(R, 0, 0, R, -x0, -y0);
    paint(g, -x0, -y0);
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    c.width = 0;
    return { t, x: x0 / R, y: y0 / R, w: w / R, h: h / R };
  }
  free(tex) { if (tex) this.gl.deleteTexture(tex.t); }
  get R() { return this.goal.s * this.dpr; }
  paint(a, inside = false) {
    const S = a.scene, R = this.R, art = this.art, old = [a.tex, inside ? null : a.shadow]; if (!inside) a.shadow = null;
    if (a.role === "sub") {
      const r = pieceOf(S), px = S.W * 0.35, py = S.H * 0.35;
      const x = Math.max(r.x, -px), y = Math.max(r.y, -py), q = { x, y, w: Math.min(r.x + r.w, S.W + px) - x, h: Math.min(r.y + r.h, S.H + py) - y };
      a.tex = this.raster(S, q, (g) => paintSub(g, S), R);
      const sp = shadowSpec(S, "sub");
      if (sp && !inside) { const e = sp.blur * 1.1; a.shadow = this.raster(S, { x: q.x + sp.dx - e, y: q.y + sp.dy - e, w: q.w + 2 * e, h: q.h + 2 * e }, (g, ox, oy) => paintShadow(g, S, "sub", R, ox, oy), R); }
      a.painted = r; a.base = a.sheetlike ? S.H : r.y + r.h;
    } else if (a.role === "sun") {
      a.tex = this.raster(S, S.sun.rect, (g) => paintSun(g, S, art), R);
      const sp = shadowSpec(S, "sun"), q = S.sun.rect;
      if (sp) { const e = sp.blur * 1.1; a.shadow = this.raster(S, { x: q.x + sp.dx - e, y: q.y + sp.dy - e, w: q.w + 2 * e, h: q.h + 2 * e }, (g, ox, oy) => paintShadow(g, S, "sun", R, ox, oy), R); }
    } else if (a.role === "words") {
      a.tex = S.words.units.length ? this.raster(S, a.rect, (g) => paintWords(g, S), R) : null;
    } else if (a.role === "mark") {
      const m = S.mark, h = m.size * 3; let q = { x: m.x - 6, y: m.y - h, w: m.w + 12, h: h * 2 };
      for (const [x, y, w, hh] of S.rules) { const r = Math.max(q.x + q.w, x + w), b = Math.max(q.y + q.h, y + hh); q.x = Math.min(q.x, x); q.y = Math.min(q.y, y); q.w = r - q.x; q.h = b - q.y; }
      a.tex = this.raster(S, q, (g) => paintMark(g, S, art), R);
    }
    a.R = R; old.forEach((t) => this.free(t));
  }
  repaint() { for (const a of this.actors) if (a.tex && !a.leaving && Math.abs(a.R - this.R) > 1e-6) this.paint(a); }
  later(fn) { this.tasks.push(fn); }
  to(o, key, end, dur, { delay = 0, e = ease.out, done } = {}) {
    this.tweens = this.tweens.filter((t) => t.o !== o || t.key !== key);
    if (this.reduced() || !dur) { if (!delay || this.reduced()) { o[key] = end; done?.(); return; } }
    this.tweens.push({ o, key, end, dur, delay, e, done, from: null, t0: this.clock() });
    this.wake();
  }
  via(o, key, mid, d1, end, d2, { delay = 0, e1 = ease.in, e2 = ease.out, wait = 0 } = {}) {
    this.to(o, key, mid, d1, { delay, e: e1, done: () => this.to(o, key, end, d2, { delay: wait, e: e2 }) });
  }
  clock() { return this.film ?? performance.now(); }
  wake() { if (!this.raf && !this.lost && this.film == null) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.tick(t)); } }
  tick(now) {
    this.raf = 0; now = Math.max(now, this.last);
    const dt = Math.min(0.034, (now - this.last) / 1000); this.last = now;
    const busy = this.step(performance.now(), dt);
    this.draw();
    if (busy) this.raf = requestAnimationFrame((t) => this.tick(t));
  }
  step(now, dt) {
    let busy = false;
    if (this.tasks.length) { this.tasks.shift()(); busy = true; }
    for (const t of [...this.tweens]) {
      if (!this.tweens.includes(t)) continue;
      const k = (now - t.t0 - t.delay) / t.dur;
      if (k < 0) { busy = true; continue; }
      if (t.from === null) t.from = t.o[t.key];
      if (k >= 1) { t.o[t.key] = t.end; this.tweens = this.tweens.filter((x) => x !== t); t.done?.(); }
      else { t.o[t.key] = mix(t.from, t.end, t.e(k)); busy = true; }
    }
    if (this.tweens.length) busy = true;
    for (const a of this.actors) {
      if (a.role === "words" && a.run) { if (now > a.run.t0 + a.run.end) a.run = null; else busy = true; }
      if (a.fold !== undefined) { const v = dt ? (a.fold - (a.was ?? a.fold)) / dt : 0; a.was = a.fold; a.bend = mix(a.bend || 0, clamp(v * 0.055, -0.6, 0.6), 0.45); if (Math.abs(a.bend) > 0.002) busy = true; else a.bend = 0; }
    }
    const V = this.view, G = this.goal, n = 4, h = dt / n;
    let far = false;
    for (let i = 0; i < n; i++) for (const k of ["cx", "cy", "s"]) { this.vel[k] += ((G[k] - V[k]) * 210 - this.vel[k] * 27) * h; V[k] += this.vel[k] * h; }
    for (const k of ["cx", "cy", "s"]) { const e = k === "s" ? 0.00004 : 0.03; if (Math.abs(G[k] - V[k]) > e || Math.abs(this.vel[k]) > e * 8) far = true; }
    if (far) { busy = true; this.moved = true; if (Math.abs(V.s / G.s - 1) < 0.03) this.repaint(); } else { V.cx = G.cx; V.cy = G.cy; V.s = G.s; this.vel = { cx: 0, cy: 0, s: 0 }; if (this.moved) { this.moved = false; this.repaint(); busy = true; } }
    const P = this.pose;
    for (let i = 0; i < n; i++) { P.vy += ((P.ty - P.yaw) * 90 - P.vy * 13) * h; P.vp += ((P.tp - P.pitch) * 90 - P.vp * 13) * h; P.yaw += P.vy * h; P.pitch += P.vp * h; }
    if (Math.abs(P.ty - P.yaw) + Math.abs(P.tp - P.pitch) > TAU_REST || Math.abs(P.vy) + Math.abs(P.vp) > TAU_REST * 4) busy = true;
    else { P.yaw = P.ty; P.pitch = P.tp; P.vy = P.vp = 0; }
    return busy;
  }
  tilt(x, y, k = 1) { if (this.reduced()) return; this.pose.ty = clamp(x, -1, 1) * 0.2 * k; this.pose.tp = clamp(y, -1, 1) * -0.13 * k; this.wake(); }
  level() { this.pose.ty = 0; this.pose.tp = 0; this.wake(); }
  nudge(yaw, pitch) { if (this.reduced()) return; this.pose.vy += yaw; this.pose.vp += pitch; this.wake(); }
  lift() {
    if (this.reduced()) return;
    this.level(); this.nudge(-0.7, 0.9);
    this.via(this.group, "lift", 1, 260, 0, 420, { e1: ease.out, e2: ease.io, wait: 240 });
  }
  point(x, y) { const S = this.scene, V = this.view; return { x: (x - V.cx) / V.s + S.W / 2, y: (y - V.cy) / V.s + S.H / 2 }; }
  get(role) { return this.actors.find((a) => a.role === role && !a.leaving); }
  drop(a) { this.actors = this.actors.filter((x) => x !== a); this.tweens = this.tweens.filter((t) => t.o !== a); this.free(a.tex); this.free(a.shadow); this.free(a.wide); a.tex = a.shadow = a.wide = null; }
  flatAngle(S, base) { const dy = (base - S.H / 2) * this.goal.s; return dy > 1 ? Math.atan2(this.deep, dy) : 1.54; }
  show(S, how, o = {}) {
    if (how === "fold") return this.shut(S);
    const before = this.scene; if (!before || !this.actors.length) { if (how !== "first") how = "still"; }
    this.scene = S;
    if (how === "still" || this.reduced()) { this.still(S); return; }
    this.goal = this.aim(S);
    if (!this.get("sub") && ["words", "paper", "frame"].includes(how)) this.stand(S, 40, 420);
    if (how === "first") this.first(S, o);
    else if (how === "words") { this.words(S, "set"); this.shift(S, before); }
    else if (how === "paper") { const sub = this.get("sub"); this.papers(S, o.from || 1); if (sub.sheetlike) { sub.scene = S; this.paint(sub); } else this.slide(sub, S); }
    else if (how === "frame") this.framed(S);
    else this.recompose(S, before, how, o);
    this.wake();
  }
  make(role, S, more = {}) {
    const a = { role, scene: S, q: 1, a: 1, dx: 0, dy: 0, dz: 0, ...more };
    if (role === "sub") Object.assign(a, { fold: 0, bend: 0, grow: 1, ord: S.look === "full" ? 5 : 41, base: S.sub.kind === "full" ? S.H : pieceOf(S).y + pieceOf(S).h, z: S.sub.z });
    if (role === "sub" && S.sub.kind === "full") Object.assign(a, { sheetlike: true, fly: 0, mv: 1, was0: null });
    if (role === "sun") Object.assign(a, { cx: S.sun.cx, cy: S.sun.cy, r: S.sun.r, z: S.sun.z, ord: 31 });
    if (role === "mark") Object.assign(a, { z: S.mark.z, ord: S.mark.on === "ground" ? 8 : 22 });
    if (role === "words") {
      const u = S.words.units; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      a.slices = u.map((k) => { const r = { x: k.first ? k.x - k.size * 0.14 : k.x, y: k.y, x1: k.last ? k.x1 + k.size * 0.2 : k.x1, y1: k.y + k.h }; if (k.role === "title" || k.role === "stop") { if (k.line === 0) r.y -= k.size * 0.12; if (!u.some((v) => v.role === "title" && v.line > k.line)) r.y1 += k.size * 0.16; }
        x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x1); y1 = Math.max(y1, r.y1); return r; });
      a.rect = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; a.z = S.words.z; a.ord = 50;
    }
    if (role === "ground" || role === "sheet") {
      const g = S[role], r = this.centred(S, g.rect), sp = role === "sheet" ? shadowSpec(S, "sheet") : null;
      Object.assign(a, { r0: r, r1: r, p: 1, color: hex(g.color), z: g.z || 0, ord: role === "sheet" ? 21 : 0, sh: sp ? sp.a : 0, sdx: sp?.dx || 0, sdy: sp?.dy || 0, sblur: sp?.blur || 30 * S.unit, crease: 0 });
    }
    this.actors.push(a); return a;
  }
  centred(S, r) { return { l: r.x - S.W / 2, t: r.y - S.H / 2, r: r.x + r.w - S.W / 2, b: r.y + r.h - S.H / 2 }; }
  still(S) {
    for (const a of [...this.actors]) this.drop(a);
    this.tweens = []; this.tasks = []; this.goal = this.aim(S); Object.assign(this.view, this.goal); this.vel = { cx: 0, cy: 0, s: 0 };
    for (const role of ["ground", "sheet", "mark", ...(S.sun ? ["sun"] : []), "sub", "words"]) { const a = this.make(role, S); if (role !== "ground" && role !== "sheet") this.paint(a); }
    this.wake();
  }
  leave(a, dur = 170, delay = 0) {
    if (!a) return; a.leaving = true; a.ord -= 0.3;
    this.tweens = this.tweens.filter((t) => t.o !== a);
    if (a.sheetlike) this.to(a, "dx", -this.reach(a.scene, -1), dur + 130, { delay, e: ease.in, done: () => this.drop(a) }), this.to(a, "fly", 1, 80);
    else if (a.role === "sub" && a.scene.sub.kind !== "lines") this.to(a, "fold", this.flatAngle(a.scene, a.base), dur, { delay, e: ease.in, done: () => this.drop(a) });
    else if (a.role === "sub") { this.reveal(a, 1); this.to(a, "seen", 0, dur, { delay, e: ease.in, done: () => this.drop(a) }); }
    else this.to(a, "a", 0, dur, { delay, e: ease.line, done: () => this.drop(a) });
  }
  reach(S, dir, r = { l: -S.W / 2, r: S.W / 2 }) { const V = this.view; return Math.min(((dir > 0 ? V.w - V.cx : V.cx) / V.s) + (dir > 0 ? -r.l : r.r) + 40, S.W * 2.2); }
  reveal(a, from) {
    const S = a.scene, r = S.sub.rect, sun = S.sun || { cx: r.x + r.w / 2, cy: r.y + r.h / 2 };
    a.eye = { x: sun.cx, y: sun.cy, r: Math.max(...[[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]].map(([x, y]) => Math.hypot(x - sun.cx, y - sun.cy))) * 1.25 };
    if (a.seen === undefined) a.seen = from;
  }
  stand(S, delay, dur = 430) {
    const a = this.make("sub", S); this.later(() => this.actors.includes(a) && this.paint(a));
    if (a.sheetlike) { a.dx = this.reach(S, 1); a.fly = 1; this.to(a, "dx", 0, dur, { delay: Math.max(0, delay - 90), e: ease.out }); this.to(a, "fly", 0, dur, { delay: Math.max(0, delay - 90), e: ease.in }); return a; }
    if (S.sub.kind === "lines") { this.reveal(a, 0); this.to(a, "seen", 1, dur + 260, { delay, e: ease.io, done: () => { a.seen = undefined; a.eye = null; } }); }
    else { a.fold = this.flatAngle(S, a.base); this.to(a, "fold", 0, dur, { delay, e: ease.stand }); }
    return a;
  }
  stop(S) {
    const u = S.words.units.find((k) => k.role === "stop") || S.words.units.filter((k) => k.role === "title").pop();
    return u ? { x: (u.x + u.x1) / 2, y: u.base - u.size * 0.05, r: u.size * 0.06 } : { x: S.W / 2, y: S.H / 2, r: 8 * S.unit };
  }
  now() { return this.clock(); }
  place(a, i, now) {
    const rest = { x: 0, y: 0, k: 1, fold: 0, a: 1 }; const f = a.run?.items[i]; if (!f) return rest;
    if (f.path) {
      const n = f.path.length - 1, p = clamp((now - a.run.t0 - f.delay) / f.dur) * n, j = Math.min(n - 1, Math.floor(p)), A = f.path[j], B = f.path[j + 1];
      if (now < a.run.t0 + f.delay) return { ...rest, a: 0 }; if (p >= n || n < 1) return rest; const e = A.y === B.y ? ease.out(p - j) : p - j < 0.5 ? 0 : 1; return { ...rest, x: mix(A.x, B.x, e), y: e < 1 ? A.y : B.y };
    }
    const t = clamp((now - a.run.t0 - f.delay) / f.dur); if (t >= 1) return rest;
    const e = (f.stand ? ease.stand : ease.out)(t), m = f.from;
    return { x: mix(m.x, 0, e), y: mix(m.y, 0, e), k: mix(m.k, 1, e), fold: mix(m.fold, 0, e), a: mix(m.a, 1, clamp(t * 6)) };
  }
  words(S, how, { delay = 0, gap: most = 16 } = {}) {
    const old = this.get("words"), now = this.now(), a = this.make("words", S); this.paint(a);
    const nu = S.words.units, items = []; let end = 0;
    const add = (i, from, d, dur, stand) => { items[i] = { from, delay: d, dur, stand }; end = Math.max(end, d + dur); };
    if (how === "write" && nu.some((u) => u.role === "title")) {
      const name = nu.filter((u) => u.role === "title"), gap = rhythm(name.length).gap, after = delay + name.length * gap; let k = 0;
      nu.forEach((u, i) => {
        if (u.role === "title") add(i, { x: 0, y: 0, k: 1, fold: this.flatAngle(S, u.y + u.h), a: 0 }, delay + k++ * gap, 300, true);
        else if (u.role === "stop") { items[i] = { path: [...name.map((v) => ({ x: v.x - u.x, y: v.base - u.base })), { x: 0, y: 0 }], delay, dur: name.length * gap }; end = Math.max(end, after); }
        else add(i, { x: 0, y: 0, k: 1, fold: this.flatAngle(S, u.y + u.h), a: 0 }, after - 60 + (i - name.length) * 5, 300, true);
      });
    } else if (how === "rise" || how === "write" || !old) {
      const n = nu.length, gap = Math.min(most, 14 * most / Math.max(1, n));
      nu.forEach((u, i) => add(i, { x: 0, y: 0, k: 1, fold: this.flatAngle(S, u.y + u.h), a: 0 }, delay + i * gap, 340, true));
      if (old) this.layWords(old, 130);
    } else {
      const ou = old.scene.words.units, O = old.scene, taken = new Set();
      const name = (us) => us.filter((u) => u.role === "title"), a0 = name(ou), a1 = name(nu), relaid = a0.length && a1.length && (a0.at(-1).line !== a1.at(-1).line || how === "set" && Math.abs(a0[0].y - a1[0].y) > 2);
      if (relaid) delay += how === "set" ? 100 : 60;
      for (const role of ["title", "stop", "line", "studio"]) {
        const oi = ou.map((u, i) => i).filter((i) => ou[i].role === role), ni = nu.map((u, i) => i).filter((i) => nu[i].role === role);
        let s = 0; while (s < oi.length && s < ni.length && ou[oi[s]].ch === nu[ni[s]].ch) s++;
        let e = 0; while (e < oi.length - s && e < ni.length - s && ou[oi[oi.length - 1 - e]].ch === nu[ni[ni.length - 1 - e]].ch) e++;
        ni.forEach((i, k) => {
          let j = k < s ? oi[k] : k >= ni.length - e ? oi[oi.length - (ni.length - k)] : -1; const u = nu[i];
          if (j >= 0 && role !== "stop" && ou[j].line !== u.line) j = -1;
          if (j < 0) { const wait = how === "set" ? Math.min(120, Math.max(0, k - s) * 14) : 90; add(i, { x: 0, y: 0, k: 1, fold: this.flatAngle(S, u.y + u.h) * 0.92, a: 0 }, delay + wait, 260, true); return; }
          taken.add(j); const w = ou[j], at = this.place(old, j, now), k0 = old.q;
          const ox = (w.x + at.x - O.W / 2) * k0 + S.W / 2, oy = (w.base + at.y - O.H / 2) * k0 + S.H / 2, kk = w.size / u.size * at.k * k0;
          const dx = ox - u.x, dy = oy - u.base;
          if (Math.abs(dx) + Math.abs(dy) > 0.3 || Math.abs(kk - 1) > 0.004 || at.fold > 0.01) add(i, { x: dx, y: dy, k: kk, fold: at.fold, a: at.a }, delay, how === "set" ? 240 : 400, at.fold > 0.01);
        });
      }
      const lost = ou.map((u, i) => i).filter((i) => !taken.has(i));
      if (lost.length) { old.only = new Set(lost); this.layWords(old, how !== "set" ? 130 : relaid ? 95 : 70); } else this.drop(old);
    }
    if (items.length && !this.reduced()) a.run = { t0: now, items, end };
    return a;
  }
  layWords(old, dur = 160) { old.leaving = true; old.ord -= 0.3; old.lie = old.lie || 0; this.to(old, "lie", 1, dur, { e: ease.in, done: () => this.drop(old) }); }
  papers(S, dir) {
    const old = this.get("sheet"), g = this.get("ground"), D = 430, colour = hex(S.ground.color);
    const a = this.make("sheet", S), n = (this.count = (this.count || 0) + 1) % 90 * 0.01; a.ord = 21.1 + n; a.enters = dir;
    a.dx = dir * this.reach(S, dir, a.r1); a.dz = 70 * S.unit; a.fly = 1;
    old.leaving = true;
    this.to(a, "dx", 0, D, { e: ease.out, done: () => { this.drop(old); if (this.scene.sheet.whole) g.color = hex(this.scene.ground.color); } }); this.to(a, "dz", 0, D, { e: ease.io }); this.to(a, "fly", 0, D, { e: ease.in });
    let card = null; const under = this.actors.filter((x) => x.role === "cover").at(-1) || g;
    if (S.look === "pop" && under.color.some((v, i) => Math.abs(v - colour[i]) > 0.002)) {
      card = this.make("ground", S); card.role = "cover"; card.leaving = true; card.enters = dir; card.ord = a.ord - 0.005; card.color = colour; card.dx = a.dx; card.fly = 1;
      this.to(card, "dx", 0, D, { e: ease.out, done: () => { g.color = colour; this.drop(card); const m = this.get("mark"); if (m?.scene.mark.on === "ground" && !this.actors.some((x) => x.role === "cover")) m.ord = 8; } }); this.to(card, "fly", 0, D, { e: ease.in });
    } else if (!S.sheet.whole && under === g) g.color = colour;
    g.scene = S;
    for (const role of ["words", "mark", "sun"]) {
      const o = this.get(role); if (!o || !S.sun && role === "sun") continue;
      const by = card && role !== "words" ? card : a, n = this.make(role, S); this.paint(n);
      if (role === "words" && o.run) n.run = o.run;
      if (role === "sun") { for (const k of ["cx", "cy", "r"]) { n[k] = o[k]; if (o[k] !== S.sun[k]) this.to(n, k, S.sun[k], 300); } }
      if (role === "mark" && S.mark.on === "ground") {
        if (card) n.ord = a.ord - 0.003;
        else { this.drop(o); continue; }
      }
      n.wipes = [{ by, side: dir }]; o.leaving = true;
      for (const x of this.actors) if (x.role === role && x.leaving) (x.wipes ||= []).push({ by, side: -dir });
      this.to(o, "gone", 1, D, { e: ease.line, done: () => { this.drop(o); n.wipes = n.wipes.filter((w) => w.by !== by); } });
    }
    if (S.sub.kind !== "cut" && S.sub.kind !== "full") { const s = this.get("sub"); this.later(() => this.actors.includes(s) && this.paint(s)); }
    this.nudge(dir * -0.55, 0.12);
  }
  framed(S) {
    const a = this.get("sub"), n = this.get("sun"); a.scene = S; a.trip = null;
    if (S.sub.kind === "cut") { a.moveTo = pieceOf(S); return; }
    this.paint(a, true);
    if (n && S.look === "drawing") { this.tweens = this.tweens.filter((t) => t.o !== n); n.scene = S; n.cx = S.sun.cx; n.cy = S.sun.cy; n.r = S.sun.r; this.paint(n); }
  }
  whereIs(a) {
    if (a.moveTo) return a.moveTo; const t = a.trip; if (!t) return a.painted;
    return { x: mix(t.from.x, t.to.x, a.mv), y: mix(t.from.y, t.to.y, a.mv), w: mix(t.from.w, t.to.w, a.mv), h: mix(t.from.h, t.to.h, a.mv) };
  }
  slide(a, S, { dur = 280, delay = 0, e = ease.io, conv = (x, y) => ({ x, y }), q = 1, edge = null } = {}) {
    if (!a || a.sheetlike) return;
    const w = this.whereIs(a) || pieceOf(a.scene), o = conv(w.x, w.y), to = pieceOf(S), from = { x: o.x, y: o.y, w: w.w * q, h: w.h * q };
    a.scene = S; a.moveTo = null; this.to(a, "z", S.sub.z, dur, { delay, e: ease.io });
    const there = (r) => r && ["x", "y", "w", "h"].every((k) => Math.abs(r[k] - to[k]) < 0.5);
    if (there(from)) { a.trip = null; if (!there(a.painted)) this.paint(a); return; }
    a.trip = { from, to, edge }; a.mv = 0;
    this.to(a, "mv", 1, dur, { delay, e, done: () => { a.trip = null; this.paint(a); } });
  }
  shift(S, O) {
    const sub = this.get("sub"), sun = this.get("sun"), D = 240, same = (a, b) => ["x", "y", "w", "h"].every((k) => Math.abs(a[k] - b[k]) < 0.5);
    const a0 = pieceOf(O), a1 = pieceOf(S), delay = a1.y + a1.h > a0.y + a0.h + 1 ? 120 : 0;
    if (sub.sheetlike) { if (!same(O.sub.img, S.sub.img)) this.morph(sub, S, (x, y) => ({ x, y }), 1); else sub.scene = S; } else this.slide(sub, S, { dur: D, delay, e: delay ? ease.io : ease.out });
    const sheet = this.get("sheet"), r1 = this.centred(S, S.sheet.rect);
    if (!same(O.sheet.rect, S.sheet.rect)) { sheet.r0 = this.extent(sheet); sheet.r1 = r1; sheet.p = 0; sheet.plain = true; this.to(sheet, "p", 1, D, { delay, e: ease.io, done: () => { sheet.plain = false; } }); }
    sheet.scene = this.get("ground").scene = S;
    if (sun && S.sun) for (const k of ["cx", "cy", "r"]) this.to(sun, k, S.sun[k], D, { delay, e: ease.io, done: () => { if (sun.scene !== S && this.scene === S && sun.cx === S.sun.cx && sun.cy === S.sun.cy && sun.r === S.sun.r) { sun.scene = S; this.paint(sun); } } });
    if (JSON.stringify([O.mark, O.rules]) !== JSON.stringify([S.mark, S.rules])) {
      const o = this.get("mark"), n = this.make("mark", S); this.paint(n); n.a = 0; n.ord += 0.1; this.to(n, "a", 1, 200, { e: ease.line, done: () => { n.ord = Math.floor(n.ord); } }); this.leave(o, 200);
    }
  }
  clear() { const s = this.get("sub"); if (s && !s.sheetlike && !this.reduced()) { this.leave(s, 160); this.nudge(-0.3, 0.6); this.wake(); } }
  recompose(S, O, how, o) {
    const shape = how === "shape", q = shape ? this.view.s / this.goal.s : 1, late = shape ? 230 : how === "look" ? 160 : 120;
    if (shape) { Object.assign(this.view, { s: this.goal.s }); this.vel.s = 0; }
    const conv = (x, y) => ({ x: (x - O.W / 2) * q + S.W / 2, y: (y - O.H / 2) * q + S.H / 2 });
    for (const c of this.actors.filter((x) => x.role === "cover")) { this.get("ground").color = c.color; this.drop(c); const m = this.get("mark"); if (m) m.ord = m.scene.mark.on === "ground" ? 8 : 22; }
    for (const a of this.actors) a.q *= q;
    const sub = this.get("sub"), same = shape && sub && sub.scene.sub.src === S.sub.src && sub.scene.sub.kind === S.sub.kind, over = how === "picture" && sub?.sheetlike;
    if (same && sub.sheetlike) this.morph(sub, S, conv, q);
    else if (same) {
      const c = conv(0, 0); sub.q = 1;
      this.slide(sub, S, { dur: 400, delay: 50, conv, q, edge: { x: c.x, y: c.y, w: O.W * q, h: O.H * q } });
      this.via(sub, "fold", 0.38, 190, 0, 420, { delay: 30, e1: ease.io, e2: ease.stand });
    } else if (over) { sub.leaving = true; sub.ord -= 0.3; } else this.leave(sub, shape ? 170 : 160);
    const mark = this.get("mark"), sameMark = !shape && how !== "look" && JSON.stringify([O.mark, O.rules]) === JSON.stringify([S.mark, S.rules]); if (!sameMark) this.leave(mark, 110);
    const refold = (role, delay, dur) => {
      const a = this.get(role), was = this.extent(a), T = this.make(role, S); this.drop(T);
      a.plain = false; a.r0 = { l: was.l * a.q, t: was.t * a.q, r: was.r * a.q, b: was.b * a.q }; a.q = 1; a.r1 = T.r1; a.scene = S; a.p = 0;
      this.to(a, "p", 1, dur, { delay, e: ease.fold }); a.wider = shape && S.W / S.H > O.W / O.H;
      for (const k of ["z", "sh", "sdx", "sdy", "sblur"]) this.to(a, k, T[k], dur, { delay, e: ease.io });
      if (role === "ground" && !shape && S.sheet.whole) { this.later(() => this.to(a, "t0", 1, dur + delay, { done: () => { if (this.scene === S) a.color = T.color; } })); }
      else if (role === "ground" && !shape && O.sheet.whole) a.color = T.color;
      if (!(role === "ground" && !shape && S.sheet.whole) && (a.next || a.color).some((v, i) => Math.abs(v - T.color[i]) > 0.002)) { if (a.next) a.color = a.next; a.next = T.color; a.t = 0; this.to(a, "t", 1, dur, { delay, e: ease.io, done: () => { a.color = a.next; a.next = null; } }); }
    };
    const pd = shape ? 60 : how === "look" ? 60 : 30;
    if (shape || how === "look" || S.ground.color !== O.ground.color) refold("ground", pd, shape ? 380 : 330);
    refold("sheet", pd, shape ? 380 : how === "look" ? 330 : 280);
    const sun = this.get("sun"), stop = this.stop(S);
    if (S.sun) {
      const n = this.make("sun", S); this.later(() => this.actors.includes(n) && this.paint(n));
      if (sun) { const c = conv(sun.cx, sun.cy); n.cx = c.x; n.cy = c.y; n.r = sun.r * q; this.drop(sun); } else { const o0 = this.stop(O), c = conv(o0.x, o0.y); n.cx = c.x; n.cy = c.y; n.r = o0.r * q; }
      const dot = 15 * S.unit, go = sun && !shape && how !== "look" ? 0 : 170;
      if (go) { this.via(n, "r", Math.min(n.r, dot), go, S.sun.r, 380, { wait: late - go + 40, e2: ease.stand }); if (shape) { this.to(n, "cx", S.W / 2, go, { e: ease.io, done: () => this.to(n, "cx", S.sun.cx, 380, { delay: late - go + 40 }) }); this.to(n, "cy", S.H / 2, go, { e: ease.io, done: () => this.to(n, "cy", S.sun.cy, 380, { delay: late - go + 40 }) }); } else { this.to(n, "cx", S.sun.cx, 420, { delay: 60, e: ease.io }); this.to(n, "cy", S.sun.cy, 420, { delay: 60, e: ease.io }); } }
      else { this.to(n, "cx", S.sun.cx, 420, { e: ease.io }); this.to(n, "cy", S.sun.cy, 420, { e: ease.io }); this.to(n, "r", S.sun.r, 420, { e: ease.io }); }
    } else if (sun) {
      sun.leaving = true; const c = (v, w0, w1, q0) => (v - w1 / 2) / q0 + w0 / 2;
      this.to(sun, "cx", c(stop.x, O.W, S.W, sun.q), 330, { e: ease.io }); this.to(sun, "cy", c(stop.y, O.H, S.H, sun.q), 330, { e: ease.io });
      this.to(sun, "r", stop.r / sun.q, 330, { e: ease.io, done: () => this.drop(sun) });
    }
    if (shape) this.words(S, "rise", { delay: late + 30, gap: 8 }).inside = true; else this.words(S, "move", { delay: how !== "look" ? 20 : S.sheet.whole && !O.sheet.whole ? 230 : 70 });
    if (!sameMark) { const m = this.make("mark", S); m.a = 0; this.later(() => this.actors.includes(m) && this.paint(m)); this.to(m, "a", 1, 200, { delay: late + 150, e: ease.line }); }
    else mark.scene = S;
    if (!same) { this.stand(S, late + 40, shape ? 420 : 460); if (over) this.to(sub, "gone", 1, late + 520, { done: () => this.drop(sub) }); }
    this.nudge(o.kick ?? (shape ? 0.5 : -0.5), shape ? 0.9 : 0.7);
  }
  morph(a, S, conv, q) {
    const i = this.placed(a), o = conv(i.x, i.y); a.was0 = { x: o.x, y: o.y, w: i.w * q, h: i.h * q }; a.scene = S; a.q = 1; a.mv = 0; a.ord = 5;
    const n = S.sub.img, x = Math.max(-1.3 * S.W, S.sub.sky ? -1.3 * S.W : n.x), y = Math.max(-1.6 * S.H, S.sub.sky ? -1.6 * S.H : n.y);
    const wide = { x, y, w: Math.min(2.3 * S.W, S.sub.sky ? 1e9 : n.x + n.w) - x, h: Math.min(2.6 * S.H, S.sub.sky ? 1e9 : n.y + n.h) - y };
    this.free(a.wide); a.wide = this.raster(S, wide, (g) => paintSub(g, S, true), this.R * Math.min(1, Math.sqrt(3e6 / (wide.w * wide.h * this.R * this.R))));
    this.later(() => this.actors.includes(a) && this.paint(a));
    this.to(a, "mv", 1, 380, { delay: 60, e: ease.fold, done: () => { this.free(a.wide); a.wide = null; a.was0 = null; } });
  }
  placed(a) { const n = a.scene.sub.img, o = a.was0; return o && a.mv < 1 ? { x: mix(o.x, n.x, a.mv), y: mix(o.y, n.y, a.mv), w: mix(o.w, n.w, a.mv), h: mix(o.h, n.h, a.mv) } : n; }
  shut(S) {
    for (const a of [...this.actors]) this.drop(a);
    this.scene = S; this.tweens = []; this.tasks = []; this.goal = this.aim(S); Object.assign(this.view, this.goal); this.vel = { cx: 0, cy: 0, s: 0 };
    for (const role of S.sheet.whole ? ["ground", "sheet"] : ["ground"]) { const a = this.make(role, S); a.r0 = this.folded(a.r1); a.p = 0; }
    if (S.sun) { const n = this.make("sun", S); this.paint(n); n.r = 15 * S.unit; n.cx = S.W / 2; n.cy = S.H / 2; }
    this.wake();
  }
  folded(r) { const h = (r.b - r.t) * 0.36; return { ...r, t: r.t + h, b: r.b - h }; }
  first(S, { slow = 1, dot = true, write = false } = {}) {
    for (const a of [...this.actors]) this.drop(a);
    this.tweens = []; this.tasks = []; if (!this.keepView) Object.assign(this.view, this.goal);
    const g = this.make("ground", S), k = slow, sh = this.make("sheet", S), full = sh.r1;
    g.r0 = this.folded(g.r1); g.p = 0; this.to(g, "p", 1, 420 * k, { e: ease.io, delay: 60 * k });
    sh.r0 = { ...g.r0 };
    if (!S.sheet.whole) { sh.a = 0; this.to(sh, "a", 1, 1, { delay: 500 * k }); sh.r0 = { ...full, t: full.b - 9 }; }
    sh.p = 0; this.to(sh, "p", 1, (S.sheet.whole ? 420 : 520) * k, { delay: (S.sheet.whole ? 60 : 240) * k, e: S.sheet.whole ? ease.io : ease.fold });
    if (S.sun) {
      const n = this.make("sun", S); this.paint(n); n.r = dot ? 15 * S.unit : 0; n.cx = S.W / 2; n.cy = S.H / 2; n.ord = 31;
      this.to(n, "r", S.sun.r, 520 * k, { delay: 520 * k, e: ease.stand }); this.to(n, "cx", S.sun.cx, 460 * k, { delay: 500 * k, e: ease.io }); this.to(n, "cy", S.sun.cy, 460 * k, { delay: 500 * k, e: ease.io });
    }
    this.stand(S, 680 * k, 560 * k);
    this.words(S, write ? "write" : "rise", { delay: (write ? WRITE : 840) * k });
    const mk = this.make("mark", S); mk.a = 0; this.paint(mk); this.to(mk, "a", 1, 260, { delay: 1000 * k, e: ease.line });
  }
  settleFrame() { const a = this.get("sub"); if (a?.moveTo) { a.moveTo = null; this.paint(a); this.wake(); } }
  extent(a) { const f = this.folds(a); return f.see; }
  folds(a) {
    const A = a.r0, B = a.r1, p = a.p;
    if (p >= 1 || A === B) return { c: B, see: B, flaps: [] };
    if (a.plain) { const m = { l: mix(A.l, B.l, p), t: mix(A.t, B.t, p), r: mix(A.r, B.r, p), b: mix(A.b, B.b, p) }; return { c: m, see: m, flaps: [] }; }
    const c = { l: Math.max(A.l, B.l), t: Math.max(A.t, B.t), r: Math.min(A.r, B.r), b: Math.min(A.b, B.b) };
    if (c.r - c.l < 8 || c.b - c.t < 8) { const m = { l: mix(A.l, B.l, p), t: mix(A.t, B.t, p), r: mix(A.r, B.r, p), b: mix(A.b, B.b, p) }; return { c: m, see: m, flaps: [] }; }
    const d = { l: [c.l - A.l, c.l - B.l], r: [A.r - c.r, B.r - c.r], t: [c.t - A.t, c.t - B.t], b: [A.b - c.b, B.b - c.b] }, way = ([x, y]) => Math.max(x, y) < 0.5 ? 0 : y > x ? 1 : -1;
    const shares = (dir) => (way(d.l) === dir || way(d.r) === dir) && (way(d.t) === dir || way(d.b) === dir);
    const side = (k) => {
      const w = way(d[k]), len = w ? Math.max(...d[k]) : 0, flat = k === "l" || k === "r", first = flat !== !!a.wider;
      const t = !w ? 1 : shares(w) ? clamp((p - (w > 0 ? 0.25 : 0) - (first ? 0 : 0.25)) * 2) : p, ang = PI * (w > 0 ? 1 - t : t);
      return { w, len, ang, vis: ang < PI / 2 ? len * Math.cos(ang) : 0, far: ang < PI / 2 ? 1 / (1 + len * Math.sin(ang) * this.view.s / this.deep) : 1 };
    };
    const f = { l: side("l"), r: side("r"), t: side("t"), b: side("b") };
    const flaps = Object.entries(f).filter(([, s]) => s.len && s.ang < PI / 2);
    return { c, f, wider: !!a.wider, flaps, air: Math.max(0, ...flaps.map(([, s]) => Math.sin(s.ang))),
      see: { l: (c.l - f.l.vis) * f.l.far, r: (c.r + f.r.vis) * f.r.far, t: (c.t - f.t.vis) * f.t.far, b: (c.b + f.b.vis) * f.b.far } };
  }
  v(x, y, z, u, v, cx, cy, r, g, b, a) { this.verts.push(x, y, z, u, v, cx, cy, r, g, b, a); }
  quad(p, uv, cc, col) {
    const i = [0, 1, 2, 0, 2, 3];
    for (const k of i) this.v(p[k][0], p[k][1], p[k][2], uv ? uv[k][0] : 0, uv ? uv[k][1] : 0, cc[k][0], cc[k][1], ...(Array.isArray(col[0]) ? col[k] : col));
  }
  flush(mode, tex, { bounds, wipe, box, sigma, grow } = {}) {
    const gl = this.gl, n = this.verts.length / 11; if (!n) return;
    gl.uniform1i(this.u.mode, mode); if (tex) gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform4f(this.u.bounds, ...(bounds || [-1e9, -1e9, 1e9, 1e9])); gl.uniform2fv(this.u.wipe, wipe || NONE);
    gl.uniform4f(this.u.grow, ...(grow || [0, 0, 0, 0])); if (box) { gl.uniform4f(this.u.box, ...box); gl.uniform1f(this.u.sigma, sigma); }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.verts), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, n); this.verts = [];
  }
  camera(lift = 0, turn = true) {
    const V = this.view, D = this.deep, P = this.pose, s = V.s, y = turn ? P.yaw : 0, x = turn ? P.pitch : 0;
    const cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x);
    const R = [[cy, 0, sy], [sx * sy, cx, -sx * cy], [-cx * sy, sx, cx * cy]];
    const ox = V.cx - V.w / 2, oy = V.cy - V.h / 2, L = lift, m = new Float32Array(16);
    for (let c = 0; c < 3; c++) {
      m[c * 4] = (R[0][c] * D - ox * R[2][c]) * s * 2 / V.w;
      m[c * 4 + 1] = -(R[1][c] * D - oy * R[2][c]) * s * 2 / V.h;
      m[c * 4 + 2] = 0; m[c * 4 + 3] = -R[2][c] * s;
    }
    m[12] = ox * (D - L) * 2 / V.w; m[13] = -oy * (D - L) * 2 / V.h; m[14] = 0; m[15] = D - L;
    this.gl.uniformMatrix4fv(this.u.M, false, m);
  }
  draw() {
    const gl = this.gl, V = this.view, now = this.now(); if (this.lost) return;
    gl.viewport(0, 0, this.el.width, this.el.height); const bg = this.back || [0, 0, 0, 0]; gl.clearColor(bg[0], bg[1], bg[2], this.back ? 1 : 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!this.scene) return;
    const Dc = this.deep / V.s, near = (z) => (Dc - z) / Dc, lift = this.group.lift, up = lift * 0.062 * this.deep;
    const list = [...this.actors].sort((a, b) => a.ord - b.ord);
    const ground = this.get("ground");
    if (ground) {
      this.camera(0); const { see: e, air = 0 } = this.folds(ground), q = ground.q;
      const px = 1 / V.s, blur = mix(20, 46, lift) * px, dy = mix(10, 44, lift) * px, al = mix(0.3, 0.2, lift) * this.group.a * (1 - 0.7 * air);
      this.soft({ l: e.l * q, t: e.t * q, r: e.r * q, b: e.b * q }, 0, 0, dy, blur, al); this.soft({ l: e.l * q, t: e.t * q, r: e.r * q, b: e.b * q }, 0, 0, 2 * px, 5 * px, 0.16 * (1 - lift) * (1 - 0.7 * air));
    }
    this.camera(up);
    for (const a of list) {
      if (a.role === "ground" || a.role === "sheet" || a.role === "cover") this.drawPaper(a, near);
      else if (a.role === "sub") this.drawSub(a, near);
      else if (a.role === "sun") this.drawSun(a, near);
      else if (a.role === "words") this.drawWords(a, near, now);
      else this.drawMark(a, near);
    }
  }
  soft(r, z, dx, dy, blur, al) {
    const s = blur / 2, e = s * 3, x0 = r.l + dx, x1 = r.r + dx, y0 = r.t + dy, y1 = r.b + dy, c = [28 / 255 * al, 14 / 255 * al, 4 / 255 * al, al];
    const P = [[x0 - e, y0 - e], [x1 + e, y0 - e], [x1 + e, y1 + e], [x0 - e, y1 + e]];
    this.quad(P.map(([x, y]) => [x, y, z]), null, P, c); this.flush(2, null, { box: [x0, y0, x1, y1], sigma: Math.max(0.01, s) });
  }
  leaves({ c, f, flaps, wider }) {
    const out = [];
    for (const [side, s] of flaps) {
      const o = s.vis, n = s.len, z = -n * Math.sin(s.ang), t = Math.sin(s.ang), sides = s.w > 0 ? wider : !wider, joined = (o, yes) => yes && o.w === s.w ? o.vis : 0;
      const hi = c.t - joined(f.t, sides), lo = c.b + joined(f.b, sides), le = c.l - joined(f.l, !sides), ri = c.r + joined(f.r, !sides);
      if (side === "l") out.push({ P: [[c.l - o, hi, z], [c.l, hi, 0], [c.l, lo, 0], [c.l - o, lo, z]], Q: [[c.l - n, hi], [c.l, hi], [c.l, lo], [c.l - n, lo]], m: [1 - 0.05 * t, 1 - 0.14 * t, 1 - 0.14 * t, 1 - 0.05 * t] });
      else if (side === "r") out.push({ P: [[c.r, hi, 0], [c.r + o, hi, z], [c.r + o, lo, z], [c.r, lo, 0]], Q: [[c.r, hi], [c.r + n, hi], [c.r + n, lo], [c.r, lo]], m: [1 - 0.16 * t, 1 - 0.32 * t, 1 - 0.32 * t, 1 - 0.16 * t] });
      else if (side === "t") out.push({ P: [[le, c.t - o, z], [ri, c.t - o, z], [ri, c.t, 0], [le, c.t, 0]], Q: [[le, c.t - n], [ri, c.t - n], [ri, c.t], [le, c.t]], m: [1 + 0.08 * t, 1 + 0.08 * t, 1 - 0.06 * t, 1 - 0.06 * t] });
      else out.push({ P: [[le, c.b, 0], [ri, c.b, 0], [ri, c.b + o, z], [le, c.b + o, z]], Q: [[le, c.b], [ri, c.b], [ri, c.b + n], [le, c.b + n]], m: [1 - 0.2 * t, 1 - 0.2 * t, 1 - 0.4 * t, 1 - 0.4 * t] });
    }
    const flat = [[c.l, c.t], [c.r, c.t], [c.r, c.b], [c.l, c.b]]; out.push({ P: flat.map(([x, y]) => [x, y, 0]), Q: flat, m: [1, 1, 1, 1] });
    return out;
  }
  drawPaper(a, near) {
    const f = this.folds(a), q = a.q, z = a.z + a.dz, k = near(z), al = a.a * this.group.a; if (al <= 0) return;
    const sc = (v) => v * q * k, dx = a.dx * k;
    const rgb = (C, m) => [...C.map((v, i) => (m > 1 ? mix(v, 1, m - 1) : v * (1 - (1 - m) * [0.8, 0.95, 1.12][i])) * al), al];
    const sh = Math.max(a.sh, a.fly ? 0.3 * Math.min(1, a.fly * 3) : 0) * al * (1 - 0.75 * (f.air || 0));
    if (sh > 0.004) { const e = f.see, hi = 1 + a.dz / (40 * a.scene.unit); this.soft({ l: sc(e.l) + dx, r: sc(e.r) + dx, t: sc(e.t), b: sc(e.b) }, z * 0.6, a.sdx, (a.sdy || 8 * a.scene.unit) * hi, a.sblur * (0.6 + 0.4 * hi), sh); }
    const lay = (C, wipe) => { for (const { P, m } of this.leaves(f)) this.quad(P.map(([x, y, zz]) => [x * q * k + dx, y * q * k, z + zz * q]), null, P, m.map((v) => rgb(C, v))); this.flush(0, null, { wipe }); };
    lay(a.color);
    if (a.next && a.t > 0) lay(a.next, [mix(f.see.r, f.see.l, clamp(a.t)), 1, 0, 0, 0, 0]);
  }
  bounds(S) { return [0, 0, S.W, S.H]; }
  cardBounds(S, role = "ground") { const g = this.get(role); if (!g || g.p >= 1) return this.bounds(S); const e = this.extent(g); return [e.l + S.W / 2, e.t + S.H / 2, e.r + S.W / 2, e.b + S.H / 2]; }
  wipeOf(a) {
    if (!a.wipes?.length) return null; const o = [...NONE];
    a.wipes.slice(-3).forEach(({ by: s, side }, i) => { o[i * 2] = a.scene.W / 2 + (s.enters > 0 ? s.r1.l : s.r1.r) + s.dx; o[i * 2 + 1] = side; });
    return o;
  }
  tint(a, shade = 1) { const al = a * this.group.a, d = 1 - shade; return [(1 - d * 0.78) * al, (1 - d * 0.92) * al, (1 - d * 1.08) * al, al]; }
  drawTex(t, near, z, S, q, col, opts, map, dx = 0) {
    const k = near(z), P = [[t.x, t.y], [t.x + t.w, t.y], [t.x + t.w, t.y + t.h], [t.x, t.y + t.h]];
    this.quad(P.map(([x, y]) => { const [X, Y] = map ? map(x, y) : [x, y]; return [((X - S.W / 2) * q + dx) * k, (Y - S.H / 2) * q * k, z]; }), [[0, 0], [1, 0], [1, 1], [0, 1]], map ? P.map(([x, y]) => map(x, y)) : P, col);
    this.flush(1, t.t, opts);
  }
  drawMark(a, near) { if (a.tex && a.a > 0) this.drawTex(a.tex, near, a.z, a.scene, a.q, this.tint(a.a), { wipe: this.wipeOf(a), bounds: this.cardBounds(a.scene) }); }
  drawSun(a, near) {
    if (!a.tex || a.r < 0.5) return; const S = a.scene, T = S.sun, k = a.r / T.r, map = (x, y) => [(x - T.cx) * k + a.cx, (y - T.cy) * k + a.cy], wipe = this.wipeOf(a), bounds = this.cardBounds(S);
    if (a.shadow) this.drawTex(a.shadow, near, Math.max(0, a.z * 0.2), S, a.q, this.tint(a.a * clamp(k * 2 - 0.3)), { wipe, bounds }, map);
    this.drawTex(a.tex, near, a.z * clamp(k * 1.2), S, a.q, this.tint(a.a), { wipe, bounds }, map);
  }
  drawSheetPicture(a, near) {
    const S = a.scene, g = this.get("ground"), f = g ? this.folds(g) : null, al = this.tint(a.a);
    if (a.fly > 0.01 && a.tex) this.soft({ l: -S.W / 2 + a.dx, r: S.W / 2 + a.dx, t: -S.H / 2, b: S.H / 2 }, 0, 0, 16 * S.unit, 44 * S.unit, 0.3 * Math.min(1, a.fly * 3));
    if (a.was0 && a.mv < 1 && a.wide) {
      const M = this.placed(a), n = S.sub.img, k = M.w / n.w, t = a.wide;
      const uv = ([x, y]) => [((x + S.W / 2 - M.x) / k + n.x - t.x) / t.w, ((y + S.H / 2 - M.y) / k + n.y - t.y) / t.h];
      for (const { P, Q, m } of this.leaves(f)) this.quad(P, Q.map(uv), Q, m.map((v) => this.tint(a.a, Math.min(1, v))));
      this.flush(1, t.t); return;
    }
    if (a.tex) this.drawTex(a.tex, near, 0, S, a.q, al, { bounds: this.bounds(S) }, null, a.dx);
  }
  drawSub(a, near) {
    if (a.sheetlike) return this.drawSheetPicture(a, near);
    if (!a.tex) return; const S = a.scene, t = a.tex, q = a.q, z = a.z, k = near(z), hx = S.W / 2, hy = S.H / 2;
    const P = a.painted, M = this.whereIs(a), f = M.w / P.w, map = M === P ? null : (x, y) => [(x - P.x) * f + M.x, (y - P.y) * f + M.y], base = M.y + M.h - (P.y + P.h - a.base) * f;
    let box = this.bounds(S); const e = a.trip?.edge;
    if (e) { const B = [e.x, e.y, e.x + e.w, e.y + e.h]; box = box.map((v, i) => mix(B[i], v, a.mv)); }
    const cos = Math.cos(a.fold), edge = this.flatAngle(S, base), vis = clamp((edge - a.fold) / 0.05);
    const grow = a.seen !== undefined && a.eye ? [a.eye.x, a.eye.y, a.eye.r * a.seen, a.eye.r * 0.16] : null;
    if (a.shadow && cos > 0.02) {
      const m = (x, y) => { if (map) [x, y] = map(x, y); return [x, base - (base - y) * cos * (1 - 0.3 * Math.sin(Math.max(0, a.fold)))]; }, w = a.shadow, kz = near(z * 0.1);
      const C = [[w.x, w.y], [w.x + w.w, w.y], [w.x + w.w, w.y + w.h], [w.x, w.y + w.h]];
      this.quad(C.map(([x, y]) => { const [X, Y] = m(x, y); return [(X - hx) * q * kz, (Y - hy) * q * kz, z * 0.1]; }), [[0, 0], [1, 0], [1, 1], [0, 1]], C.map(([x, y]) => map ? map(x, y) : [x, y]), this.tint(clamp(cos * 1.7 - 0.7) * a.a));
      this.flush(1, w.t, { bounds: box });
    }
    const flat = !a.fold && !a.bend, n = flat ? 1 : 14, top = t.y, bot = t.y + t.h, F = a.fold; let up = 0, out = 0; const rows = [];
    const at = (y) => (map ? map(0, y)[1] : y), y0 = at(bot);
    up = base - y0; let pu = up, po = 0;
    if (!flat && up < 0) { po = up * Math.sin(F); pu = up * Math.cos(F); }
    for (let i = 0; i <= n; i++) {
      const y = mix(bot, top, i / n), hgt = base - at(y);
      if (i) { const seg = hgt - up, th = F - a.bend * (i / n) * 1.4; pu += seg * Math.cos(th); po += seg * Math.sin(th); up = hgt; }
      const th = flat ? 0 : F - a.bend * (i / n) * 1.4, light = 1 - 0.3 * Math.sin(clamp(th, 0, PI / 2)) + 0.06 * Math.max(0, -Math.sin(th));
      rows.push([flat ? hgt : pu, flat ? 0 : po, y, light]);
    }
    for (let i = 0; i < n; i++) {
      const [u0, o0, yb, l0] = rows[i], [u1, o1, yt, l1] = rows[i + 1], xs = [t.x, t.x + t.w].map((x) => map ? map(x, 0)[0] : x);
      const at3 = (x, u, o) => [(x - hx) * q * k, (base - u - hy) * q * k, z + o * q];
      const v0 = (yb - t.y) / t.h, v1 = (yt - t.y) / t.h, c0 = this.tint(vis * a.a, Math.min(1, l0)), c1 = this.tint(vis * a.a, Math.min(1, l1)), Y0 = at(yb), Y1 = at(yt);
      this.quad([at3(xs[0], u1, o1), at3(xs[1], u1, o1), at3(xs[1], u0, o0), at3(xs[0], u0, o0)], [[0, v1], [1, v1], [1, v0], [0, v0]], [[xs[0], Y1], [xs[1], Y1], [xs[1], Y0], [xs[0], Y0]], [c1, c1, c0, c0]);
    }
    this.flush(1, t.t, { bounds: box, grow });
  }
  drawWords(a, near, now) {
    if (!a.tex) return; const S = a.scene, t = a.tex, u = S.words.units, z = a.z, k = near(z), q = a.q, hx = S.W / 2, hy = S.H / 2, lie = a.lie || 0;
    if (!a.run && !lie && !a.only) { this.drawTex(t, near, z, S, q, this.tint(a.a), { wipe: this.wipeOf(a) }); return; }
    a.slices.forEach((r, i) => {
      if (a.only && !a.only.has(i)) return;
      const m = this.place(a, i, now); if (m.a <= 0) return;
      const n = u[i], hinge = n.y + n.h, flat = lie ? this.flatAngle(S, hinge) : 0, F = Math.max(m.fold, lie * flat), al = m.a * a.a * (lie ? clamp((1 - lie) * 6) : 1), light = 1 - 0.3 * Math.sin(clamp(F, 0, PI / 2));
      const px = (x) => (x - n.x) * m.k + n.x + m.x, py = (y) => (y - n.base) * m.k + n.base + m.y, hh = py(hinge);
      const P = (x, y) => { const h = hh - py(y); return [(px(x) - hx) * q * k, (hh - h * Math.cos(F) - hy) * q * k, z + h * Math.sin(F) * q]; };
      const U = (x) => (x - t.x) / t.w, W = (y) => (y - t.y) / t.h;
      this.quad([P(r.x, r.y), P(r.x1, r.y), P(r.x1, r.y1), P(r.x, r.y1)], [[U(r.x), W(r.y)], [U(r.x1), W(r.y)], [U(r.x1), W(r.y1)], [U(r.x), W(r.y1)]], [[r.x, r.y], [r.x1, r.y], [r.x1, r.y1], [r.x, r.y1]], this.tint(al, light));
    });
    this.flush(1, t.t, { wipe: this.wipeOf(a), bounds: a.inside ? this.cardBounds(S, "sheet") : undefined });
  }
}
