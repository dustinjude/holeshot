// Makes the built game fit a host that serves only the kinds of file it knows (the private page Dustin tries it on):
//   npx vite build -c miami/vite.config.ts && node miami/tools/pack.mjs [miami/dist] [miami/dist-page]
// Files the host would refuse are kept as text and the page is told so (src/unpack.ts puts them back). Everything else is copied as it is.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(process.argv[2] ?? join(HERE, 'dist')), to = resolve(process.argv[3] ?? join(HERE, 'dist-page'));
const REFUSED = ['bin', 'glb', 'ktx2'], KNOWN = ['html', 'js', 'css', 'json', 'txt', 'wasm', 'webp', 'jpg', 'png', 'svg', 'woff2', 'mp3', 'wav'];

const files = [];
const walk = d => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
walk(from);
rmSync(to, { recursive: true, force: true });
let bytes = 0, turned = 0;
for (const f of files) {
  const kind = extname(f).slice(1).toLowerCase(), out = join(to, relative(from, f));
  mkdirSync(dirname(out), { recursive: true });
  if (REFUSED.includes(kind)) { writeFileSync(out + '.txt', readFileSync(f).toString('base64')); turned++; bytes += statSync(out + '.txt').size; continue; }
  if (!KNOWN.includes(kind)) { console.log('left out, a kind the host may refuse:', relative(from, f)); continue; }
  cpSync(f, out); bytes += statSync(out).size;
}
const page = join(to, 'index.html'), html = readFileSync(page, 'utf8');
if (!html.includes('<title>')) throw new Error('no title in the page');
writeFileSync(page, html.replace('<meta name="viewport"', `<meta name="packed" content="${REFUSED.join(' ')}">\n<meta name="viewport"`));
console.log(`${files.length} files, ${turned} of them as text, ${(bytes / 1e6).toFixed(1)} MB in ${relative(process.cwd(), to)}`);
