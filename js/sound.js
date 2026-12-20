// DOT. Magazine · sound
// Web Audio only. Everything is synthesised here: no audio files, nothing downloaded.
// Off by default and never starts by itself. A soft room tone (the v3 pad, quieter) and one small pluck per event,
// rising with the climb: D major pentatonic over two octaves.

const D3 = 146.83, E3 = 164.81, FS3 = 185.0, A3 = 220.0, B3 = 246.94;
const PENTA = [D3, E3, FS3, A3, B3];
// rooms 01…15 → D3 E3 F#3 A3 B3 D4 E4 F#4 A4 B4 D5 E5 F#5 A5 B5
const ROOM_NOTES = [1, 2, 4].flatMap((mul) => PENTA.map((f) => f * mul));
const MASTER = 0.45;                      // spec: master ≤ 0.5

const reducedMotion = () => {
  try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
};

export function createSound() {
  const AC = typeof window !== "undefined" ? (window.AudioContext || window.webkitAudioContext) : null;
  let ctx = null, master = null, bus = null, send = null;
  let enabled = false, ducked = false, hushUntil = 0, suspendTimer = 0;
  let lastKey = "", lastAt = 0;
  const listeners = new Set();

  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  const notify = () => listeners.forEach((fn) => { try { fn(enabled); } catch (e) { /* a listener must not break sound */ } });

  function build() {
    if (ctx || !AC) return !!ctx;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = 0.3;
      const delay = ctx.createDelay(1); delay.delayTime.value = 0.42;
      const fb = ctx.createGain(); fb.gain.value = 0.34;
      const wet = ctx.createGain(); wet.gain.value = 0.5;
      // everything → bus → low-pass → master → out; a feedback delay hangs off the low-pass
      bus = ctx.createGain(); bus.gain.value = 1;
      send = bus;
      bus.connect(lp); lp.connect(master);
      lp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
      master.connect(ctx.destination);

      // room tone: four quiet oscillators on D and A, breathing on a slow LFO
      const pad = ctx.createGain(); pad.gain.value = 0.042; pad.connect(bus);
      [73.42, 110, 146.83, 220.5].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = i % 2 ? "triangle" : "sine";
        o.frequency.value = f; o.detune.value = (i - 1.5) * 6;
        o.connect(pad); o.start();
      });
      const lfo = ctx.createOscillator(), depth = ctx.createGain();
      lfo.frequency.value = 0.07; depth.gain.value = 0.02;
      lfo.connect(depth); depth.connect(pad.gain); lfo.start();

      // a breath of air under it: two seconds of filtered noise, looped, very low
      const len = Math.floor(ctx.sampleRate * 2), buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = last * 0.985 + (Math.random() * 2 - 1) * 0.015; ch[i] = last * 6; }
      for (let i = 0; i < 2000; i++) { const k = i / 2000; ch[i] = ch[i] * k + ch[len - 2000 + i] * (1 - k); }   // seamless loop
      const air = ctx.createBufferSource(); air.buffer = buf; air.loop = true;
      const airLp = ctx.createBiquadFilter(); airLp.type = "lowpass"; airLp.frequency.value = 420;
      const airGain = ctx.createGain(); airGain.gain.value = 0.05;
      air.connect(airLp); airLp.connect(airGain); airGain.connect(bus); air.start();
      return true;
    } catch (e) { ctx = null; return false; }
  }

  function ramp(to, seconds) {
    if (!ctx || !master) return;
    const t = ctx.currentTime, g = master.gain;
    try {
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(to, t + seconds);
    } catch (e) { g.value = to; }
  }

  const level = () => (enabled && !ducked ? MASTER : 0);
  const audible = () => !!ctx && enabled && !ducked && ctx.state === "running" && now() >= hushUntil;

  // one voice: a triangle with a quiet sine an octave up, short attack, long tail
  function pluck(freq, { at = 0, vel = 0.13, attack = 0.012, tail = 2.2, type = "triangle" } = {}) {
    if (!ctx) return;
    try {
      const t = ctx.currentTime + at, g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0006, t + attack + tail);
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
      const o2 = ctx.createOscillator(), g2 = ctx.createGain(); o2.type = "sine"; o2.frequency.value = freq * 2; g2.gain.value = 0.22;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(send);
      const end = t + attack + tail + 0.05;
      o.start(t); o2.start(t); o.stop(end); o2.stop(end);
      o.onended = () => { try { g.disconnect(); } catch (e) { /* already gone */ } };
    } catch (e) { /* never throw from a sound */ }
  }

  // the same event may be emitted twice in a row by a scrubbed timeline: play it once
  function once(key, gap = 350) {
    const t = now();
    if (key === lastKey && t - lastAt < gap) return false;
    lastKey = key; lastAt = t;
    return true;
  }

  const api = {
    get enabled() { return enabled; },
    get supported() { return !!AC; },
    get state() { return ctx ? ctx.state : "none"; },

    // on({ auto: true }) is used by film mode: it does not start sound for a reader who asked for reduced motion.
    on(opts = {}) {
      if (!AC) return false;
      if (opts && opts.auto && reducedMotion()) return false;
      if (!build()) return false;
      clearTimeout(suspendTimer);
      enabled = true;
      try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* stays suspended */ }
      ramp(level(), 0.8);
      notify();
      return true;
    },
    off(seconds = 0.4) {
      if (!enabled && !ctx) { notify(); return; }
      enabled = false;
      ramp(0, seconds);
      clearTimeout(suspendTimer);
      suspendTimer = setTimeout(() => { if (ctx && !enabled) { try { ctx.suspend(); } catch (e) { /* fine */ } } }, seconds * 1000 + 80);
      notify();
    },
    toggle() { if (enabled) api.off(); else api.on(); return enabled; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    // leave(): the story is off screen, fade out over 0.4 s but stay switched on. enter(): come back.
    leave(seconds = 0.4) { if (ducked) return; ducked = true; ramp(0, seconds); },
    enter(seconds = 0.8) { if (!ducked) return; ducked = false; ramp(level(), seconds); },
    // no plucks for a while (long jumps pass many rooms at once)
    hush(ms = 900) { hushUntil = Math.max(hushUntil, now() + ms); },

    room(n) {
      n = Math.round(Number(n));
      if (!(n >= 1 && n <= 15) || !audible() || !once("room" + n)) return;
      pluck(ROOM_NOTES[n - 1], { vel: 0.12, tail: 2.4 });
    },
    hand(i) {
      if (!audible()) return;
      if (i === "end" || Number(i) >= 5) { api.relayEnd(); return; }
      i = Math.round(Number(i));
      if (!(i >= 0 && i <= 4) || !once("hand" + i)) return;
      pluck(PENTA[i], { vel: 0.12, tail: 2.4 });
    },
    relayEnd() {
      if (!audible() || !once("relayEnd")) return;
      [D3, FS3, A3, D3 * 2].forEach((f, k) => pluck(f, { at: k * 0.09, vel: 0.09, tail: 2.8 }));
    },
    // a three-note chord on the root of the floor that is about to open (0, 1, 2); 'enter' is the open fifth below
    chapter(floor) {
      if (!audible()) return;
      const f = floor === "enter" || floor === "f" ? -1 : Math.round(Number(String(floor).replace(/^f/, "")));
      if (!(f >= -1 && f <= 2) || !once("chapter" + f, 800)) return;
      const root = D3 * Math.pow(2, f);
      const notes = f < 0 ? [root, root * 1.5, root * 2] : [root, root * 1.26, root * 1.5];   // D A D · D F# A
      notes.forEach((hz, k) => pluck(hz, { at: k * 0.07, vel: 0.085, attack: 0.03, tail: 3 }));
    },
    // D major add9 over three octaves, slow attack
    poster() {
      if (!audible() || !once("poster", 1500)) return;
      [D3 / 2, A3 / 2 * 1, D3, FS3, A3, E3 * 2, FS3 * 2, D3 * 4].forEach((hz, k) =>
        pluck(hz, { at: k * 0.11, vel: 0.06, attack: 0.5, tail: 4.2, type: "sine" }));
    },
    // the smallest sound: a pin, a page
    tick() {
      if (!audible()) return;
      pluck(B3 * 4, { vel: 0.035, attack: 0.004, tail: 0.25, type: "sine" });
    },
    destroy() {
      document.removeEventListener("visibilitychange", onVisibility);
      clearTimeout(suspendTimer);
      listeners.clear();
      if (ctx) { try { ctx.close(); } catch (e) { /* fine */ } }
      ctx = null; enabled = false;
    },
  };

  function onVisibility() {
    if (!ctx) return;
    try {
      if (document.hidden) ctx.suspend();
      else if (enabled) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { /* fine */ }
  }
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);

  return api;
}
