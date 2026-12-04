import { defineConfig } from "vite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// Copy models/ and generate fresh service worker + PWA manifest into dist/ so iPhone Home Screen updates cleanly
function holeshotAssetsPlugin() {
  return {
    name: "holeshot-assets",
    closeBundle() {
      const root = process.cwd();
      const outDir = path.join(root, "dist");
      const srcModels = path.join(root, "models");
      const dstModels = path.join(outDir, "models");
      if (fs.existsSync(srcModels)) {
        fs.cpSync(srcModels, dstModels, { recursive: true, force: true });
      }
      // Copy PWA icons from src/icons/
      const iconDir = path.join(root, "src", "icons");
      for (const f of ["icon-192.png", "icon-512.png", "apple-touch-icon.png", "icon-maskable-512.png"]) {
        const p = path.join(iconDir, f);
        if (fs.existsSync(p)) fs.copyFileSync(p, path.join(outDir, f));
      }
      // Write clean manifest.json for iPhone Home Screen fullscreen launch (Portrait + Landscape)
      const manifest = {
        name: "HOLESHOT: Miami Bayfront",
        short_name: "HOLESHOT",
        start_url: "/",
        display: "standalone",
        orientation: "any",
        background_color: "#070b12",
        theme_color: "#070b12",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      };
      fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));

      // Fresh network-first SW with unique hash so iPhone immediately drops any old v1 cache
      const hash = crypto.createHash("sha256").update(String(Date.now())).digest("hex").slice(0, 10);
      const sw = `// Holeshot v2 Service Worker — flushes all legacy v1 caches immediately
const VERSION = "hs-v2-${hash}";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (u.pathname.startsWith("/models/")) {
    e.respondWith(
      caches.open(VERSION).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
        if (r.ok) c.put(e.request, r.clone());
        return r;
      })))
    );
    return;
  }
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
`;
      fs.writeFileSync(path.join(outDir, "sw.js"), sw);
      console.log(`Holeshot v2 build complete -> dist/ (cache ${"hs-v2-" + hash})`);
    }
  };
}

export default defineConfig({
  root: "v2",
  base: "/",
  publicDir: false,
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
    chunkSizeWarningLimit: 900
  },
  server: {
    port: 5173,
    fs: { allow: [".."] }
  },
  plugins: [holeshotAssetsPlugin()]
});
