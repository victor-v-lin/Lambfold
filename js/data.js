// What a family saves, and how two copies of it are combined. No page code here, so it can be tested on its own.
// marks: { done|saved|known: { storyId: [1 or 0, time] } }   prayers: { id: { text, done, at } or { gone: 1, at } }
// Every item carries the time it last changed, so the newest change wins, item by item, on every device.
window.LambData = (() => {
  'use strict';
  const KINDS = ['done', 'saved', 'known'], MAX = 300, YEAR = 31536e6;
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const time = t => Number.isFinite(t) && t > 0 ? Math.floor(t) : 1;
  const id = k => /^[\w-]{1,40}$/.test(k) && !/^__/.test(k);

  // Keeps only well-formed items, whatever arrives from an old version, another device or a damaged copy.
  function clean(raw) {
    const out = { v: 1, done: {}, saved: {}, known: {}, prayers: {} }, r = obj(raw);
    for (const k of KINDS) for (const [key, m] of Object.entries(obj(r[k]))) if (id(key) && Array.isArray(m)) out[k][key] = [m[0] ? 1 : 0, time(m[1])];
    for (const [key, p] of Object.entries(obj(r.prayers))) {
      if (!id(key) || !p || typeof p !== 'object') continue;
      if (p.gone) out.prayers[key] = { gone: 1, at: time(p.at) };
      else if (typeof p.text === 'string' && p.text.trim()) out.prayers[key] = { text: p.text.slice(0, 200), done: p.done ? 1 : 0, at: time(p.at) };
    }
    return out;
  }
  // On a tie both devices must choose the same copy, so compare the contents.
  const newer = (a, b, at) => !a ? b : !b ? a : at(a) !== at(b) ? (at(a) > at(b) ? a : b) : JSON.stringify(a) >= JSON.stringify(b) ? a : b;
  function merge(x, y, now = Date.now()) {
    const a = clean(x), b = clean(y), out = clean(null);
    for (const k of KINDS) for (const key of Object.keys({ ...a[k], ...b[k] })) out[k][key] = newer(a[k][key], b[k][key], m => m[1]);
    const all = Object.keys({ ...a.prayers, ...b.prayers }).map(key => [key, newer(a.prayers[key], b.prayers[key], p => p.at)]);
    // Removed prayers leave only a marker, so other devices remove them too. Markers go after a year.
    const live = all.filter(([, p]) => !p.gone).sort((m, n) => n[1].at - m[1].at || (m[0] < n[0] ? 1 : -1)).slice(0, MAX);
    for (const [key, p] of [...live, ...all.filter(([, p]) => p.gone && now - p.at < YEAR)]) out.prayers[key] = p;
    return out;
  }
  const flat = d => JSON.stringify([...KINDS, 'prayers'].map(k => Object.entries(d[k]).sort((m, n) => m[0] < n[0] ? -1 : 1).map(([key, x]) => [key, Array.isArray(x) ? x : [x.text ?? null, x.done ?? 0, x.gone ?? 0, x.at]])));
  const same = (x, y) => flat(clean(x)) === flat(clean(y));
  // Names a recording after its words (cyrb53, public domain).
  function voiceKey(lang, text) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (const ch of lang + text) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  return { clean, merge, same, voiceKey, MAX };
})();
