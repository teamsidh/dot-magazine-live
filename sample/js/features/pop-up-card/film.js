
import { Stage, ease } from "./stage.js";
import { compose } from "./compose.js";
const TYPES = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1.4D0028", "video/mp4;codecs=avc1.42E028", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
export function filmType() {
  if (!("MediaRecorder" in window) || !HTMLCanvasElement.prototype.captureStream) return null;
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || null;
}
const mix = (a, b, t) => a + (b - a) * t, part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const SECONDS = 4.2;
export async function makeFilm({ state, pic, art, host, onframe, signal }) {
  const W = 1080, H = 1920, canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H; canvas.className = "popup__film";
  host.append(canvas);
  const box = host.getBoundingClientRect(), k = Math.min((box.width - 24) / W, (box.height - 24) / H);
  Object.assign(canvas.style, { width: W * k + "px", height: H * k + "px", left: (box.width - W * k) / 2 + "px", top: (box.height - H * k) / 2 + "px" });
  const S = compose({ ...state, shape: "story" }, pic), stage = new Stage(canvas, { dpr: 1, art });
  stage.size(W, H, { x: 0, y: 0, w: W, h: H }); stage.film = 0; stage.scene = S; stage.goal = stage.aim(S);
  const dark = S.ground.color === "#1D2F55";
  stage.back = dark ? [0.075, 0.125, 0.235] : [0.89, 0.85, 0.78];
  stage.keepView = true;
  const camera = (t) => {
    const a = ease.io(part(t, 1.9, 3.35)), b = ease.out(part(t, 0, 2.3));
    const s = mix(mix(0.66, 0.74, b), 1, a); stage.view.s = s; stage.view.cx = W / 2; stage.view.cy = H / 2; stage.vel = { cx: 0, cy: 0, s: 0 };
    stage.pose = { yaw: mix(-0.42, -0.2, b) * (1 - a), pitch: mix(0.3, 0.12, b) * (1 - a), vy: 0, vp: 0, ty: 0, tp: 0 };
  };
  const chunks = [], type = filmType(); let rec, done, failed;
  const over = new Promise((ok, no) => { done = ok; failed = no; });
  try {
    stage.first(S, { slow: 1.35 }); camera(0);
    while (stage.tasks.length) stage.tasks.shift()();
    stage.draw();
    rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 14_000_000 });
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => done(new Blob(chunks, { type: type.split(";")[0] })); rec.onerror = (e) => failed(e.error || new Error("recorder"));
    rec.start();
    canvas.classList.add("is-on");
    await new Promise((ok, no) => {
      let t0, last;
      const stop = () => no(new DOMException("stopped", "AbortError"));
      signal?.addEventListener("abort", stop, { once: true });
      const frame = (now) => {
        if (signal?.aborted) return;
        if (document.hidden) return stop();
        t0 ??= now; last ??= now; const t = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
        stage.film = t * 1000; camera(t);
        const goal = { ...stage.goal }; stage.goal = { cx: stage.view.cx, cy: stage.view.cy, s: stage.view.s }; stage.moved = false;
        stage.step(stage.film, dt); stage.goal = goal; camera(t); stage.draw();
        onframe?.(Math.min(1, t / SECONDS));
        if (t >= SECONDS) { signal?.removeEventListener("abort", stop); ok(); } else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    rec.stop(); const blob = await over; if (!blob.size) throw new Error("empty film");
    return { blob, ext: type.includes("mp4") ? "mp4" : "webm" };
  } catch (e) { if (rec && rec.state !== "inactive") { rec.onstop = null; rec.stop(); } throw e; }
  finally { canvas.classList.remove("is-on"); setTimeout(() => stage.release(), 230); }
}
