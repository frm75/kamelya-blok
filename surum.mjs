// Dosya adreslerine sürüm ekler (s-ab12cd/js/main.js). Araya giren Cloudflare ve tarayıcı dosyaları saatlerce saklasa da
// dosya değişince adres değiştiği için oyuncular yenilemeyle hep son sürümü alır; değişmeyen dosya yeniden inmez.
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto'; import { fileURLToPath } from 'url';
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
export function surum() {
  const h = createHash('sha1'), ekle = f => { const s = fs.statSync(path.join(PUB, f)); if (s.isFile()) h.update(`${f}:${s.size}:${s.mtimeMs | 0};`); };
  for (const d of ['js', 'vendor']) for (const f of fs.readdirSync(path.join(PUB, d), { recursive: true }).sort()) ekle(path.join(d, f));
  ekle('style.css'); return 's-' + h.digest('hex').slice(0, 10);
}
// Sayfadaki js/, vendor/ ve style.css adreslerini sürümlü yapar
export const bagla = html => { const s = surum(); return html.replace(/(["'])(\.\/)?(js\/|vendor\/|style\.css)/g, (_, t, n = '', y) => t + (n || (y === 'vendor/' ? './' : '')) + s + '/' + y); };
// '/s-ab12cd/js/main.js' → ['/js/main.js', true]
export const coz = u => { const m = /^\/s-[0-9a-f]{10}(\/(?:js\/|vendor\/|style\.css$).*)$/.exec(u); return m ? [m[1], true] : [u, false]; };
