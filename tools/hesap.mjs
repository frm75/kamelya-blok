// Oyuncu hesabı yönetimi:  node tools/hesap.mjs ekle <kullanıcı> | sil <kullanıcı> | liste
// "ekle" var olan kullanıcının şifresini yeniler. Şifre üretilip bir kez gösterilir; kendi şifreniz için sonuna --sor ekleyin.
import crypto from 'crypto'; import readline from 'readline/promises'; import { hesaplar, kaydet, sil } from '../hesap.mjs';
const [is, ad, ek] = process.argv.slice(2), H = 'abcdefghjkmnpqrstuvwxyz23456789', uret = () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => H[crypto.randomInt(H.length)]).join('')).join('-');
try {
  if (is === 'ekle' && ad) { let s; if (ek === '--sor') { const r = readline.createInterface({ input: process.stdin, output: process.stdout }); s = await r.question('Şifre: '); r.close(); } else s = uret(); const k = await kaydet(ad, s); console.log(ek === '--sor' ? `Kaydedildi: ${k}` : `Kullanıcı: ${k}\nŞifre    : ${s}`); }
  else if (is === 'sil' && ad) console.log(sil(ad) ? 'Silindi.' : 'Böyle bir kullanıcı yok.');
  else if (is === 'liste') console.log(Object.keys(hesaplar().k).join('\n') || 'Hiç hesap yok.');
  else { console.log('Kullanım: node tools/hesap.mjs ekle <kullanıcı> [--sor] | sil <kullanıcı> | liste'); process.exitCode = 1; }
} catch (e) { console.error(e.message); process.exitCode = 1; }
