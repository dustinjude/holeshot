// Offline support for Plate One. build.mjs fills in VERSION (a hash of the build) and FILES (everything Plate One ships),
// so an installed copy updates itself when a new build is published. Fonts are cached the first time they load.
// Until merge two Plate One lives at /t/ and this worker's scope is /t/. The root's own game has its own worker and its own
// caches on the same origin, so this one names its file caches t-files-<hash> and only ever deletes older t-files- caches.
// Pictures are kept in a cache of their own (ART) that outlives new builds: a picture's address changes whenever the
// picture does, so a kept copy is never out of date. ART has the same name at /t/ and at the root, so pictures cached
// during the preview carry over to the launch.
const VERSION = "t-files-ffef4f3c13";
const FILES = ["./","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","index.html","js/GLTFLoader.js","js/game.js","js/three.min.js","js/tour.js","manifest.webmanifest","models/green-black/model.json","models/green-black/tex0.jpg","models/green-black/tex1.jpg","models/green-black/tex2.jpg","models/racer-45/model.json","models/racer-45/tex0.jpg","models/racer-45/tex1.jpg","models/racer-45/tex2.jpg","models/racer-45-face/model.json","models/racer-45-face/tex0.jpg","models/racer-45-face/tex1.jpg","models/racer-45-face/tex2.jpg","models/rider-fly/model.json","models/rider-fly/tex0.jpg","models/rider-fly/tex1.jpg","models/rider-fly/tex2.jpg","models/rider-hero/model.json","models/rider-hero/tex0.jpg","models/rider-hero/tex1.jpg","models/rider-hero/tex2.jpg","models/ski-105/model.json","models/ski-105/tex0.jpg","models/ski-116/model.json","models/ski-116/tex0.jpg","models/ski-blue/model.json","models/ski-blue/tex0.jpg","models/ski-miami/model.json","models/ski-miami/tex0.jpg","models/ski-miami/tex1.jpg","models/ski-miami/tex2.jpg","models/vanjae-116/model.json","models/vanjae-116/tex0.jpg","models/vanjae-116/tex1.jpg","models/vanjae-116/tex2.jpg","packs/cay.json","packs/dab.json","packs/doh.json","packs/epi.json","packs/gyr.json","packs/hav.json","packs/mia.json","packs/olb.json","packs/pat.json","packs/tob.json","packs/tour.json","packs/tr.json"];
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
