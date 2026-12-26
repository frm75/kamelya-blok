// İnternete açık kurulum (INTERNET=1) için kullanıcı adı ve şifreyle giriş. INTERNET tanımlı değilse (evdeki yerel ağ) hiçbir şeyi değiştirmez.
import crypto from 'crypto'; import { hesaplar, bul, dogru, temiz } from './hesap.mjs';
const { INTERNET, IP_BASLIK = 'cf-connecting-ip' } = process.env, NET = INTERNET === '1', GUN = 30, AD = 'kb_giris';
if (NET && !Object.keys(hesaplar().k).length) console.log('Henüz hesap yok, kimse giremez. Eklemek için: node tools/hesap.mjs ekle <kullanıcı>');
const b64 = s => Buffer.from(s).toString('base64url');
// Şifre özeti imzaya girer: şifre değişince ya da hesap silinince eski girişler düşer
const imza = (ad, son) => crypto.createHmac('sha256', hesaplar().anahtar).update(JSON.stringify([ad, son, bul(ad).ozet])).digest();
const deneme = new Map(), SURE = 15 * 60000, HAK = 10, COK = 'Çok fazla yanlış deneme. 15 dakika sonra tekrar dene.'; setInterval(() => { const t = Date.now(); for (const [k, d] of deneme) if (d.son < t) deneme.delete(k); }, 60000).unref();
// IP başlığına güvenilir: INTERNET=1 kurulumunda sunucuya sadece aradaki vekil ulaşır
const ip = q => String(q.headers[IP_BASLIK] || q.socket.remoteAddress);

// Giriş yapmış kullanıcının adı, yoksa null
export function kimlik(q) {
  const c = (q.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(AD + '=')), [k, son, im] = (c || '').slice(AD.length + 1).split('.');
  if (!k || !im || !/^\d+$/.test(son) || +son <= Date.now()) return null;
  const ad = Buffer.from(k, 'base64url').toString(), a = Buffer.from(im, 'base64url'); if (!bul(ad) || !hesaplar().anahtar) return null;
  const b = imza(ad, son); return a.length === b.length && crypto.timingSafeEqual(a, b) ? ad : null;
}
// Hesabı silinen ya da şifresi değişen oyuncunun açık bağlantısı da kapanır
export const gecerliMi = q => !NET || !!kimlik(q);
// Bir hesabın kullandığı karakter adını başka hesap alamaz (çantası, arsası ada bağlı)
export const baskasinin = (st, ad, hesap) => NET && Object.hasOwn(st.sahip ||= {}, ad) && st.sahip[ad] !== hesap;
export const sahiplen = (st, ad, hesap) => { if (NET && !Object.hasOwn(st.sahip ||= {}, ad)) { st.sahip[ad] = hesap; return true; } return false; };
// WebSocket: hem giriş yapılmış olmalı hem de istek oyunun kendi sayfasından gelmeli
export function wsIzin({ req }) {
  if (!NET) return true;
  try { req.hesap = kimlik(req); return !!req.hesap && new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}
const sayfa = hata => `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Kamelya Blok</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#24433f;color:#22302d;font:18px/1.5 system-ui,sans-serif}form{background:#fff6ea;padding:28px;width:min(320px,calc(100vw - 88px));border-radius:8px}h1{margin:0 0 16px;font-size:28px}label{display:block;margin:12px 0 6px}input,button{box-sizing:border-box;width:100%;font:inherit;padding:12px;border-radius:6px;border:2px solid #24433f}button{margin-top:14px;background:#b34a27;border-color:#b34a27;color:#fff;font-weight:700;cursor:pointer}:focus-visible{outline:3px solid #ffc93a;outline-offset:2px}p{margin:12px 0 0;color:#a3161c}</style></head><body><form method="post" action="/giris"><h1>Kamelya Blok</h1><label for="k">Kullanıcı adı</label><input id="k" name="kullanici" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40" required autofocus><label for="s">Şifre</label><input id="s" name="sifre" type="password" autocomplete="current-password" maxlength="200" required><button>Gir</button>${hata ? `<p role="alert">${hata}</p>` : ''}</form></body></html>`;
const ver = (r, kod, hata, ek) => r.writeHead(kod, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY', ...ek }).end(sayfa(hata));

// true dönerse istek burada yanıtlanmıştır
export function kapi(q, r) {
  if (!NET) return false;
  const yol = q.url.split('?')[0];
  if (yol !== '/giris') { if (kimlik(q)) return false; if (yol === '/') ver(r, 200); else r.writeHead(401, { 'Cache-Control': 'no-store' }).end('Giriş gerekli'); return true; }
  if (q.method !== 'POST') { r.writeHead(303, { Location: '/' }).end(); return true; }
  const k = ip(q), d = deneme.get(k);
  if (d && d.son > Date.now() && d.n >= HAK) { q.resume(); ver(r, 429, COK); return true; }
  let b = '', bitti = false;
  q.on('data', v => { if (bitti) return; b += v; if (b.length > 2048) { bitti = true; r.writeHead(413, { Connection: 'close' }).end(); q.destroy(); } });
  q.on('end', async () => {
    if (bitti) return;
    // Deneme, şifre hesaplanmadan önce sayılır: aynı anda yollanan istekler sınırı aşamaz
    const t = Date.now(), y = deneme.get(k), say = y && y.son > t ? y : { n: 0, son: t + SURE }; deneme.set(k, say);
    if (++say.n > HAK) return ver(r, 429, COK);
    try {
      const f = new URLSearchParams(b), ad = temiz(f.get('kullanici')), sifre = (f.get('sifre') || '').slice(0, 200);
      if (!await dogru(ad, sifre)) return ver(r, 401, 'Kullanıcı adı ya da şifre yanlış.');
      deneme.delete(k); const son = String(Date.now() + GUN * 864e5);
      r.writeHead(303, { Location: '/', 'Cache-Control': 'no-store', 'Set-Cookie': `${AD}=${b64(ad)}.${son}.${imza(ad, son).toString('base64url')}; Path=/; Max-Age=${GUN * 86400}; HttpOnly; SameSite=Lax; Secure` }).end();
    } catch (e) { console.log('giriş hatası:', e.message); ver(r, 500, 'Bir sorun oldu, yeniden dene.'); }
  });
  q.on('error', () => { });
  return true;
}
