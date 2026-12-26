// Oyuncu hesapları: şifreler yalnızca tuzlu scrypt özeti olarak saklanır. Dosya kayıt klasöründedir, depoya girmez.
import crypto from 'crypto'; import fs from 'fs'; import path from 'path'; import { promisify } from 'util'; import { fileURLToPath } from 'url'; import { gorT } from './public/js/gorunum.js';
const scrypt = promisify(crypto.scrypt), ozet = (s, tuz) => scrypt(s, tuz, 32, { N: 32768, r: 8, p: 1, maxmem: 64 << 20 });
export const DOSYA = process.env.HESAPLAR || path.join(process.env.KAYIT || path.join(path.dirname(fileURLToPath(import.meta.url)), 'kayit'), 'hesaplar.json');
export const temiz = s => String(s ?? '').normalize('NFC').trim().toLocaleLowerCase('tr'), AD_KURAL = /^[a-z0-9çğıöşü._-]{2,20}$/;
let v = null, son = '';
// Dosya değişince kendiliğinden yeniden okunur: hesap eklemek için oyunu kapatmak gerekmez
export function hesaplar() {
  try { const s = fs.statSync(DOSYA), im = s.mtimeMs + ':' + s.size + ':' + s.ino; if (im !== son) { v = JSON.parse(fs.readFileSync(DOSYA, 'utf8')); son = im; } }
  catch (e) { if (e.code === 'ENOENT') { v = null; son = ''; } else console.log('Hesap dosyası okunamadı:', e.code || e.message); }
  return v || { anahtar: '', k: {} };
}
export const bul = ad => { const h = hesaplar(); return Object.hasOwn(h.k, ad) ? h.k[ad] : null; };
// Olmayan kullanıcıda da aynı hesap yapılır; yanıt süresi kullanıcının var olup olmadığını belli etmez
export async function dogru(ad, sifre) { const h = bul(ad), o = await ozet(sifre, h?.tuz || 'yok'); return !!h && crypto.timingSafeEqual(o, Buffer.from(h.ozet, 'base64')); }
const yaz = h => { fs.mkdirSync(path.dirname(DOSYA), { recursive: true }); fs.writeFileSync(DOSYA + '.tmp', JSON.stringify(h, null, 1), { mode: 0o600 }); fs.renameSync(DOSYA + '.tmp', DOSYA); };
const guncel = () => { const h = fs.existsSync(DOSYA) ? JSON.parse(fs.readFileSync(DOSYA, 'utf8')) : { k: {} }; h.anahtar ||= crypto.randomBytes(32).toString('base64url'); return h; };
const H = 'abcdefghjkmnpqrstuvwxyz23456789';
export const uret = () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => H[crypto.randomInt(H.length)]).join('')).join('-');
// Aile karakterleri kişiye özeldir: birine atanan karakter başkasına verilmez
const bosMu = (h, ch, k) => { const o = ch !== null && Object.entries(h.k).find(([a, q]) => a !== k && q.ch === ch); if (o) throw new Error(`Bu karakter ${o[1].ad} için ayrılmış. Yeni bir görünüm seç.`); };
const chT = ch => { if (ch === null || ch === undefined) return null; if (!Number.isInteger(ch) || ch < 0 || ch > 4) throw new Error('Böyle bir karakter yok.'); return ch; };
const sifrele = async s => { if (s.length < 8 || s.length > 200) throw new Error('Şifre en az 8 karakter olmalı.'); const tuz = crypto.randomBytes(16).toString('base64url'); return { tuz, ozet: (await ozet(s, tuz)).toString('base64') }; };
// ad: oyunda görünen ad (çanta ve arsa buna bağlı, iki hesapta aynı olamaz), ch: aile karakteri (0-4) ya da null; null ise görünüm gor alanındadır (public/js/gorunum.js)
export async function ekle(k, sifre, { ad, ch = null, gor, admin = false } = {}) {
  k = temiz(k); ad = String(ad || k).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16).trim(); ch = chT(ch);
  if (!AD_KURAL.test(k)) throw new Error('Kullanıcı adı 2-20 karakter olmalı: harf, rakam, nokta, tire. Boşluk olmaz.'); if (!ad || ad === '__proto__') throw new Error('Oyunda görünen adı yaz.');
  const s = await sifrele(sifre), h = guncel(); // dosya beklemeden sonra okunur: aynı anda yapılan iki iş birbirini ezmez
  if (Object.hasOwn(h.k, k)) throw new Error('Bu kullanıcı adı zaten var.'); if (Object.values(h.k).some(q => temiz(q.ad) === temiz(ad))) throw new Error('Bu oyun adını başka bir oyuncu kullanıyor.');
  bosMu(h, ch, k); h.k[k] = { ...s, ad, ch, ...(ch === null ? { gor: gorT(gor) } : {}), ...(admin ? { admin: true } : {}) }; yaz(h); return k;
}
const degis = (k, f) => { const h = guncel(); k = temiz(k); if (!Object.hasOwn(h.k, k)) throw new Error('Böyle bir oyuncu yok.'); Object.assign(h.k[k], typeof f === 'function' ? f(h, k) : f); yaz(h); };
export async function sifreDegis(k, sifre) { degis(k, await sifrele(sifre)); }
export const karakter = (k, ch, gor) => degis(k, (h, k) => { ch = chT(ch); bosMu(h, ch, k); return { ch, gor: ch === null ? gorT(gor) : undefined }; });
export function sil(ad) { const h = guncel(); ad = temiz(ad); if (!Object.hasOwn(h.k, ad)) return false; delete h.k[ad]; yaz(h); return true; }
