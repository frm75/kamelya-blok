// Oyuncu hesabı yönetimi (asıl yer oyundaki /yonetim sayfasıdır; bu araç ilk yöneticiyi açmak ve kurtarma içindir)
//   node tools/hesap.mjs ekle <kullanıcı> [--ad "Oyundaki ad"] [--karakter 0-4] [--admin] [--sor]
//   node tools/hesap.mjs sifre <kullanıcı> [--sor] | sil <kullanıcı> | liste
// Şifre üretilip bir kez gösterilir; --sor ile siz yazarsınız.
import readline from 'readline/promises'; import { parseArgs } from 'util'; import { hesaplar, ekle, sifreDegis, sil, uret, temiz } from '../hesap.mjs';
try {
  const { values: v, positionals: [is, k] } = parseArgs({ allowPositionals: true, options: { ad: { type: 'string' }, karakter: { type: 'string' }, admin: { type: 'boolean' }, sor: { type: 'boolean' } } });
  if ((is === 'ekle' || is === 'sifre') && k) {
    let s = uret(); if (v.sor) { const r = readline.createInterface({ input: process.stdin, output: process.stdout }); s = await r.question('Şifre: '); r.close(); }
    if (is === 'ekle') await ekle(k, s, { ad: v.ad, ch: v.karakter === undefined ? null : +v.karakter, admin: v.admin }); else await sifreDegis(k, s);
    console.log(v.sor ? 'Kaydedildi.' : `Kullanıcı: ${temiz(k)}\nŞifre    : ${s}`);
  } else if (is === 'sil' && k) console.log(sil(k) ? 'Silindi.' : 'Böyle bir kullanıcı yok.');
  else if (is === 'liste') console.log(Object.entries(hesaplar().k).map(([a, q]) => `${a}\t${q.ad}\tkarakter ${q.ch ?? 'kendi görünümü'}${q.admin ? '\työnetici' : ''}`).join('\n') || 'Hiç hesap yok.');
  else { console.log('Kullanım: node tools/hesap.mjs ekle|sifre|sil <kullanıcı> | liste'); process.exitCode = 1; }
} catch (e) { console.error(e.message); process.exitCode = 1; }
