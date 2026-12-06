// Offline support for Holeshot: Plate One at the site root. build.mjs fills in VERSION (a hash of the build) and FILES
// (everything Plate One ships), so an installed copy updates itself when a new build is published. Fonts are cached the
// first time they load. On activate, every old cache except the current VERSION and ART ('tour-art-1') is deleted so phones
// upgrading from the old root build clean up stale caches while keeping cached photographs.
const VERSION = "t-files-1358c08b5f";
const FILES = ["./","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","index.html","js/GLTFLoader.js","js/game.js","js/three.min.js","js/tour.js","manifest.webmanifest","models/green-black/model.json","models/green-black/tex0.jpg","models/green-black/tex1.jpg","models/green-black/tex2.jpg","models/hero-race/model.json","models/hero-race/tex0.jpg","models/hero-race/tex1.jpg","models/hero-race/tex2.jpg","models/people-lod/ari/12k/model.bin","models/people-lod/ari/12k/model.json","models/people-lod/ari/25k/model.bin","models/people-lod/ari/25k/model.json","models/people-lod/boyd/12k/model.bin","models/people-lod/boyd/12k/model.json","models/people-lod/boyd/25k/model.bin","models/people-lod/boyd/25k/model.json","models/people-lod/camille/12k/model.bin","models/people-lod/camille/12k/model.json","models/people-lod/camille/25k/model.bin","models/people-lod/camille/25k/model.json","models/people-lod/dalia/12k/model.bin","models/people-lod/dalia/12k/model.json","models/people-lod/dalia/25k/model.bin","models/people-lod/dalia/25k/model.json","models/people-lod/hap/12k/model.bin","models/people-lod/hap/12k/model.json","models/people-lod/hap/25k/model.bin","models/people-lod/hap/25k/model.json","models/people-lod/hero-casual/12k/model.bin","models/people-lod/hero-casual/12k/model.json","models/people-lod/hero-casual/25k/model.bin","models/people-lod/hero-casual/25k/model.json","models/people-lod/hero-club/12k/model.bin","models/people-lod/hero-club/12k/model.json","models/people-lod/hero-club/25k/model.bin","models/people-lod/hero-club/25k/model.json","models/people-lod/hero-f1/12k/model.bin","models/people-lod/hero-f1/12k/model.json","models/people-lod/hero-f1/25k/model.bin","models/people-lod/hero-f1/25k/model.json","models/people-lod/hero-f2/12k/model.bin","models/people-lod/hero-f2/12k/model.json","models/people-lod/hero-f2/25k/model.bin","models/people-lod/hero-f2/25k/model.json","models/people-lod/hero-m2/12k/model.bin","models/people-lod/hero-m2/12k/model.json","models/people-lod/hero-m2/25k/model.bin","models/people-lod/hero-m2/25k/model.json","models/people-lod/hero-race/12k/model.bin","models/people-lod/hero-race/12k/model.json","models/people-lod/hero-race/25k/model.bin","models/people-lod/hero-race/25k/model.json","models/people-lod/jali/12k/model.bin","models/people-lod/jali/12k/model.json","models/people-lod/jali/25k/model.bin","models/people-lod/jali/25k/model.json","models/people-lod/lux/12k/model.bin","models/people-lod/lux/12k/model.json","models/people-lod/lux/25k/model.bin","models/people-lod/lux/25k/model.json","models/people-lod/marisa/12k/model.bin","models/people-lod/marisa/12k/model.json","models/people-lod/marisa/25k/model.bin","models/people-lod/marisa/25k/model.json","models/people-lod/marlo/12k/model.bin","models/people-lod/marlo/12k/model.json","models/people-lod/marlo/25k/model.bin","models/people-lod/marlo/25k/model.json","models/people-lod/mateo/12k/model.bin","models/people-lod/mateo/12k/model.json","models/people-lod/mateo/25k/model.bin","models/people-lod/mateo/25k/model.json","models/people-lod/nico/12k/model.bin","models/people-lod/nico/12k/model.json","models/people-lod/nico/25k/model.bin","models/people-lod/nico/25k/model.json","models/people-lod/nour/12k/model.bin","models/people-lod/nour/12k/model.json","models/people-lod/nour/25k/model.bin","models/people-lod/nour/25k/model.json","models/people-lod/quinn/12k/model.bin","models/people-lod/quinn/12k/model.json","models/people-lod/quinn/25k/model.bin","models/people-lod/quinn/25k/model.json","models/people-lod/rory/12k/model.bin","models/people-lod/rory/12k/model.json","models/people-lod/rory/25k/model.bin","models/people-lod/rory/25k/model.json","models/people-lod/sienna/12k/model.bin","models/people-lod/sienna/12k/model.json","models/people-lod/sienna/25k/model.bin","models/people-lod/sienna/25k/model.json","models/people-lod/teo/12k/model.bin","models/people-lod/teo/12k/model.json","models/people-lod/teo/25k/model.bin","models/people-lod/teo/25k/model.json","models/people-lod/vale/12k/model.bin","models/people-lod/vale/12k/model.json","models/people-lod/vale/25k/model.bin","models/people-lod/vale/25k/model.json","models/people-lod/yoyi/12k/model.bin","models/people-lod/yoyi/12k/model.json","models/people-lod/yoyi/25k/model.bin","models/people-lod/yoyi/25k/model.json","models/rider-fly/model.json","models/rider-fly/tex0.jpg","models/ski-105/model.json","models/ski-105/tex0.jpg","models/ski-116/model.json","models/ski-116/tex0.jpg","models/ski-apex/model.json","models/ski-apex/tex0.jpg","models/ski-apex/tex1.jpg","models/ski-apex/tex2.jpg","models/ski-blue/model.json","models/ski-blue/tex0.jpg","models/ski-blue/tex1.jpg","models/ski-blue/tex2.jpg","models/ski-miami/model.json","models/ski-miami/tex0.jpg","models/ski-miami/tex1.jpg","models/ski-miami/tex2.jpg","models/ski-viper/model.json","models/ski-viper/tex0.jpg","models/ski-viper/tex1.jpg","models/ski-viper/tex2.jpg","packs/cay.json","packs/dab.json","packs/doh.json","packs/epi.json","packs/gyr.json","packs/hav.json","packs/mia.json","packs/olb.json","packs/pat.json","packs/tob.json","packs/tour.json","packs/tr.json"];
const ART = 'tour-art-1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== ART).map(k => caches.delete(k))))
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
  }).catch(() => e.request.mode === 'navigate' ? caches.open(VERSION).then(c => c.match('index.html')) : Response.error())));
});
