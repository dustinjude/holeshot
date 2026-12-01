// Offline support for Plate One. build.mjs fills in VERSION (a hash of the build) and FILES (everything Plate One ships),
// so an installed copy updates itself when a new build is published. Fonts are cached the first time they load.
// Until merge two Plate One lives at /t/ and this worker's scope is /t/. The root's own game has its own worker and its own
// caches on the same origin, so this one names its file caches t-files-<hash> and only ever deletes older t-files- caches.
// Pictures are kept in a cache of their own (ART) that outlives new builds: a picture's address changes whenever the
// picture does, so a kept copy is never out of date. ART has the same name at /t/ and at the root, so pictures cached
// during the preview carry over to the launch.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const ART = 'tour-art-1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('t-files-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// The picture key a cached request is for: /api/tour-art/<tag>/<key>, asked for directly or through the Image CDN.
function picKey(url) {
  let u = new URL(url);
  if (u.pathname === '/.netlify/images') { const x = u.searchParams.get('url'); if (!x) return ''; u = new URL(x, u.origin); }
  const m = /^\/api\/tour-art\/[^/]+\/([^/]+)$/.exec(u.pathname);
  return m ? decodeURIComponent(m[1]) : '';
}
// Leaving a race town: {prune: c, keep: [key, ...]} deletes that town's cached pictures (keys that start with c-), but never
// Miami's (mia-), the shared ones (tr-), or the keys in keep, which the story still needs.
self.addEventListener('message', e => {
  const d = e.data;
  if (!d || typeof d.prune !== 'string' || !d.prune) return;
  const c = d.prune, keep = new Set(Array.isArray(d.keep) ? d.keep : []);
  if (c === 'mia' || c === 'tr') return;
  const job = caches.open(ART).then(cache => cache.keys().then(rs => Promise.all(rs.map(r => {
    const k = picKey(r.url);
    if (k && k.startsWith(c + '-') && !keep.has(k)) return cache.delete(r);
  }))));
  if (e.waitUntil) e.waitUntil(job);
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    // a photograph: the kept copy if there is one, else fetch it and keep it. These are matched on the whole address,
    // because every picture shares the Image CDN's one path and differs only after the question mark.
    if (u.pathname === '/.netlify/images' || /^\/api\/tour-art\/[^/]+\/[^/]+$/.test(u.pathname)) {
      e.respondWith(caches.open(ART).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
        if (r.ok) c.put(e.request, r.clone());
        return r;
      }))));
      return;
    }
    if (u.pathname.startsWith('/api/')) return;   // live answers: never from a cache, and never the page in their place
  }
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, {ignoreSearch: true})).then(hit => hit || fetch(e.request).then(r => {
    if (r && (r.ok || r.type === 'opaque') && /fonts\.(googleapis|gstatic)\.com/.test(e.request.url)) {
      const c = r.clone(); caches.open(VERSION).then(x => x.put(e.request, c));
    }
    return r;
  }).catch(() => caches.open(VERSION).then(c => c.match('index.html')))));
});
