
const PREFIX = "dot-final:";
const mem = new Map();
const subs = new Map();
export function get(key, fallback = null) {
  if (mem.has(key)) return mem.get(key);
  for (const name of ["localStorage","sessionStorage"]) try {
    const storage = window[name];
    const raw = storage.getItem(PREFIX + key);
    if (raw != null) return JSON.parse(raw);
  } catch {}
  return mem.has(key) ? mem.get(key) : fallback;
}
export function set(key, value) {
  mem.set(key, value);
  for (const name of ["localStorage","sessionStorage"]) try { window[name].setItem(PREFIX + key, JSON.stringify(value)); break; } catch {}
  for (const fn of subs.get(key) || []) fn(value);
}
export function on(key, fn) {
  if (!subs.has(key)) subs.set(key, new Set());
  subs.get(key).add(fn);
  return () => subs.get(key).delete(fn);
}
export const brandName = () => named("dot-brand", "Your brand");
export const studioName = () => named("dot-studio", "Your studio");
function named(key, sample) {
  try {
    const words = (sessionStorage.getItem(key) || "").replace(/[\p{Cc}\p{Co}\p{Cs}\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff]+/gu, " ").replace(/\s+/g, " ").trim();
    if (words.length <= 45) return words === sample ? "" : words;
    const most = words.slice(0, 45);
    return `${(most.includes(" ") ? most.slice(0, most.lastIndexOf(" ")) : most.slice(0, 44)).replace(/[\s,;:·&+–—-]+$/, "")}…`;
  } catch { return ""; }
}
