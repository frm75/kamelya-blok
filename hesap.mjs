// Oyuncu hesapları: şifreler yalnızca tuzlu scrypt özeti olarak saklanır. Dosya kayıt klasöründedir, depoya girmez.
import crypto from 'crypto'; import fs from 'fs'; import path from 'path'; import { promisify } from 'util'; import { fileURLToPath } from 'url';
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
export async function kaydet(ad, sifre) {
  ad = temiz(ad); if (!AD_KURAL.test(ad)) throw new Error('Kullanıcı adı 2-20 karakter olmalı: harf, rakam, nokta, tire.'); if (sifre.length < 8 || sifre.length > 200) throw new Error('Şifre en az 8 karakter olmalı.');
  const h = guncel(), tuz = crypto.randomBytes(16).toString('base64url'); h.k[ad] = { tuz, ozet: (await ozet(sifre, tuz)).toString('base64') }; yaz(h); return ad;
}
export function sil(ad) { const h = guncel(); ad = temiz(ad); if (!Object.hasOwn(h.k, ad)) return false; delete h.k[ad]; yaz(h); return true; }
