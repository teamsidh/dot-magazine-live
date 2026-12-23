
import { renderFlat } from "./compose.js";
export class FlatStage {
  constructor(canvas, { reduced, art }) { this.el = canvas; this.reduced = reduced; this.art = art; }
  paint(S) {
    this.scene = S; this.shut = false; this.el.classList.remove("is-folded");
    const wide = this.el.clientWidth || Math.min(420, innerWidth * 0.62), d = Math.min(devicePixelRatio || 1, 2.5);
    this.el.style.setProperty("--ratio", S.W / S.H);
    renderFlat(this.el, S, this.art, Math.min(1, Math.max(0.3, wide * d / S.W)));
  }
  fold(S) {
    this.paint(S); this.shut = true; this.el.classList.add("is-folded");
    const g = this.el.getContext("2d"), k = this.el.width / S.W; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, S.W, S.H);
    g.fillStyle = S.sheet.whole ? S.sheet.color : S.ground.color; g.fillRect(0, S.H * 0.36, S.W, S.H * 0.28);
    if (S.sun) { g.fillStyle = S.sun.color; g.beginPath(); g.arc(S.W / 2, S.H / 2, 15 * S.unit, 0, 7); g.fill(); }
  }
  show(S, how) {
    if (how === "fold") return this.fold(S);
    if (this.scene && !this.reduced() && !["still", "words", "frame"].includes(how)) {
      const old = this.el.cloneNode(); old.getContext("2d").drawImage(this.el, 0, 0); this.el.after(old);
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "linear" }).finished.finally(() => old.remove());
    }
    this.paint(S);
  }
  framed(S) { this.paint(S); }
  reframe() { if (this.scene) this.shut ? this.fold(this.scene) : this.paint(this.scene); }
  point(x, y) { const r = this.el.getBoundingClientRect(), b = this.el.parentElement.getBoundingClientRect(), k = this.scene.W / r.width; return { x: (x + b.left - r.left) * k, y: (y + b.top - r.top) * k }; }
  get view() { return { s: (this.el.clientWidth || 1) / this.scene.W, cx: this.el.offsetLeft, cy: this.el.offsetTop }; }
  size() {} clear() {} tilt() {} level() {} nudge() {} lift() {} wake() {} settleFrame() {}
}
