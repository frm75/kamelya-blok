// İnternete açık kurulum (INTERNET=1) için kullanıcı adı ve şifreyle giriş. INTERNET tanımlı değilse (evdeki yerel ağ) hiçbir şeyi değiştirmez.
import { bagla } from './surum.mjs'; import crypto from 'crypto'; import { hesaplar, bul, dogru, temiz } from './hesap.mjs'; import { sayfa as yonet, yap } from './yonetim.mjs'; import { gorT } from './public/js/gorunum.js';
const { INTERNET, IP_BASLIK = 'cf-connecting-ip' } = process.env, NET = INTERNET === '1', GUN = 30, AD = 'kb_giris';
if (NET && !Object.keys(hesaplar().k).length) console.log('Henüz hesap yok, kimse giremez. Eklemek için: node tools/hesap.mjs ekle <kullanıcı> --admin');
// YOL=/escraft gibi: aynı alan adında birden çok oyun durabilsin diye oyunun alt klasörü
export const YOL = (process.env.YOL || '').replace(/\/+$/, ''); if (YOL && !/^(\/[a-z0-9-]+)+$/.test(YOL)) { console.error('YOL /escraft biçiminde olmalı.'); process.exit(1); }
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
// Oyuna girerken ad ve atanmış karakter hesaptan gelir, tarayıcının söylediği değil
export const uygula = (m, hesap) => { const h = NET && bul(hesap); if (h) { m.name = h.ad; if (h.ch !== null) { m.ch = h.ch; delete m.g; } else { m.ch = 5; m.g = gorT(h.gor); } } };
// Giriş ekranındaki adlar: aile karakterinin sahibi kimse onun adı
export const adlar = () => NET ? Array.from({ length: 5 }, (_, i) => Object.values(hesaplar().k).find(h => h.ch === i)?.ad || '') : null;
const ayniYer = q => { try { return new URL(q.headers.origin).host === q.headers.host; } catch { return false; } };
// WebSocket: hem giriş yapılmış olmalı hem de istek oyunun kendi sayfasından gelmeli
export function wsIzin({ req }) {
  if (!NET) return true;
  try { req.hesap = kimlik(req); return !!req.hesap && ayniYer(req); } catch { return false; }
}
const sayfa = hata => `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>EsCraft</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#24433f;color:#22302d;font:18px/1.5 system-ui,sans-serif}form{background:#fff6ea;padding:28px;width:min(320px,calc(100vw - 88px));border-radius:8px}h1{margin:0 0 16px;font-size:28px}label{display:block;margin:12px 0 6px}input,button{box-sizing:border-box;width:100%;font:inherit;padding:12px;border-radius:6px;border:2px solid #24433f}button{margin-top:14px;background:#b34a27;border-color:#b34a27;color:#fff;font-weight:700;cursor:pointer}:focus-visible{outline:3px solid #ffc93a;outline-offset:2px}p{margin:12px 0 0;color:#a3161c}</style></head><body><form method="post" action="${YOL}/giris"><h1>EsCraft</h1><label for="k">Kullanıcı adı</label><input id="k" name="kullanici" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40" required autofocus><label for="s">Şifre</label><input id="s" name="sifre" type="password" autocomplete="current-password" maxlength="200" required><button>Gir</button>${hata ? `<p role="alert">${hata}</p>` : ''}</form></body></html>`;
const ver = (r, kod, hata, ek) => r.writeHead(kod, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY', ...ek }).end(sayfa(hata));

function govde(q, r, f) {
  let b = '', bitti = false; q.setEncoding('utf8');
  q.on('data', v => { if (bitti) return; b += v; if (b.length > 4096) { bitti = true; r.writeHead(413, { Connection: 'close' }).end(); q.destroy(); } });
  q.on('end', () => { if (!bitti) f(new URLSearchParams(b)); }); q.on('error', () => { });
}
const html = (r, s) => r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' }).end(bagla(s));
const git = (r, ek) => r.writeHead(303, { Location: YOL + '/', 'Cache-Control': 'no-store', ...ek }).end();

// Alt klasörü adresten çıkarır; sunucunun geri kalanı hep kökteymiş gibi çalışır. true dönerse istek yanıtlanmıştır
export function altYol(q, r) {
  if (!YOL) return false; const [y] = q.url.split('?');
  if (y === YOL) { r.writeHead(301, { Location: YOL + '/' }).end(); return true; }
  if (!y.startsWith(YOL + '/')) { r.writeHead(404).end('Yok'); return true; }
  q.url = q.url.slice(YOL.length); return false;
}

// Giriş ekranında dizilen herkes: ad, karakter ya da görünüm, şu an oyunda mı
const kisiler = on => Object.values(hesaplar().k).map(h => ({ ad: h.ad, ch: h.ch, ...(h.ch === null ? { g: gorT(h.gor) } : {}), on: on.has(h.ad) }));

// true dönerse istek burada yanıtlanmıştır
export function kapi(q, r, oyunda = () => new Set()) {
  if (!NET) return false;
  const yol = q.url.split('?')[0];
  const ben = kimlik(q), post = q.method === 'POST';
  if (post && ben && yol !== '/giris' && !ayniYer(q)) { r.writeHead(403).end(); return true; }
  if (ben && yol === '/ben.json') { const h = bul(ben); r.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }).end(JSON.stringify({ ad: h.ad, ch: h.ch, admin: !!h.admin, ...(h.ch === null ? { g: gorT(h.gor) } : {}), o: kisiler(oyunda()) })); return true; }
  if (ben && yol === '/cikis' && post) { git(r, { 'Set-Cookie': `${AD}=; Path=${YOL}/; Max-Age=0; HttpOnly; SameSite=Lax; Secure` }); return true; }
  if (ben && yol === '/yonetim') {
    if (!bul(ben).admin) r.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Bu sayfa yalnızca yönetici için.');
    else if (post) govde(q, r, async f => { try { html(r, await yap(ben, f)); } catch (e) { console.log('yönetim hatası:', e.message); r.writeHead(500).end(); } }); else html(r, yonet(ben));
    return true;
  }
  if (yol !== '/giris') { if (ben) return false; if (yol === '/') ver(r, 200); else r.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }).end('Giriş gerekli'); return true; }
  if (q.method !== 'POST') { r.writeHead(303, { Location: YOL + '/' }).end(); return true; }
  const k = ip(q), d = deneme.get(k);
  if (d && d.son > Date.now() && d.n >= HAK) { q.resume(); ver(r, 429, COK); return true; }
  govde(q, r, async f => {
    // Deneme, şifre hesaplanmadan önce sayılır: aynı anda yollanan istekler sınırı aşamaz
    const t = Date.now(), y = deneme.get(k), say = y && y.son > t ? y : { n: 0, son: t + SURE }; deneme.set(k, say);
    if (++say.n > HAK) return ver(r, 429, COK);
    try {
      const ad = temiz(f.get('kullanici')), sifre = (f.get('sifre') || '').slice(0, 200);
      if (!await dogru(ad, sifre)) return ver(r, 401, 'Kullanıcı adı ya da şifre yanlış.');
      deneme.delete(k); const son = String(Date.now() + GUN * 864e5);
      r.writeHead(303, { Location: YOL + '/', 'Cache-Control': 'no-store', 'Set-Cookie': `${AD}=${b64(ad)}.${son}.${imza(ad, son).toString('base64url')}; Path=${YOL}/; Max-Age=${GUN * 86400}; HttpOnly; SameSite=Lax; Secure` }).end();
    } catch (e) { console.log('giriş hatası:', e.message); ver(r, 500, 'Bir sorun oldu, yeniden dene.'); }
  });
  return true;
}
