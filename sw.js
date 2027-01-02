// Raise V here and every ?v= in index.html together when any file changes.
const V = 11;
const CACHE = `lambfold-v${V}`;
const BIBLE = 'lambfold-bible-1'; // Kept between app updates.
const ASSETS = ['./', `manifest.webmanifest?v=${V}`, 'icons/icon.svg', `icons/home-180.png?v=${V}`,
  ...['css/app.css', 'js/config.js', 'js/art.js', 'js/stories-ot.js', 'js/stories-nt.js', 'js/lessons.js', 'js/verses.js', 'js/voice.js', 'js/books.js', 'js/data.js', 'js/firebase-config.js', 'js/lock.js', 'js/auth.js', 'js/notify.js', 'js/app.js'].map(f => `${f}?v=${V}`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('lambfold-') && k !== CACHE && k !== BIBLE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function cacheFirst(name, request) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) await cache.put(request, res.clone()).catch(() => {});
  return res;
}

// The page itself comes from the network so updates show right away, but a slow connection never holds it up.
async function page(request) {
  const cache = await caches.open(CACHE);
  const saved = await cache.match('./');
  const fresh = fetch(request).then(res => { if (res.ok) cache.put('./', res.clone()).catch(() => {}); return res; });
  if (!saved) return fresh;
  fresh.catch(() => {});
  return Promise.race([fresh.catch(() => saved), new Promise(r => setTimeout(r, 2500, saved))]);
}

self.addEventListener('fetch', e => {
  if (new URL(e.request.url).pathname.endsWith('/privacy.html')) return; // A page of its own, always read fresh.
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(registration.scope)) return;
  if (url.href.startsWith(registration.scope + 'audio/')) return; // Safari asks for sound in pieces, which only the server can answer.
  if (e.request.mode === 'navigate') e.respondWith(page(e.request));
  else e.respondWith(cacheFirst(url.href.startsWith(registration.scope + 'data/') ? BIBLE : CACHE, e.request));
});

// Notifications, sent from the Brief repo (notify/). Tapping one opens the app at the right place.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) {}
  e.waitUntil(registration.showNotification(d.title || 'Lambfold', { body: d.body || '', tag: d.tag || undefined, renotify: Boolean(d.tag), icon: new URL('icons/home-192.png', registration.scope).href, data: { go: d.go } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = String(e.notification.data?.go || ''), hash = go[0] === '#' ? go : '';
  e.waitUntil((async () => {
    const open = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => c.url.startsWith(registration.scope));
    if (!open) return clients.openWindow(registration.scope + hash);
    await open.focus();
    if (hash) open.postMessage({ vlinGo: hash });
  })());
});
