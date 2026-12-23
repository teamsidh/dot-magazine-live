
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
