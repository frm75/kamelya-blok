// Yönetici sayfası (/yonetim): oyuncu hesabı açma, karakter atama, şifre yenileme, silme. Yalnızca "admin" hesaplar görür.
import { YOL } from './giris.mjs'; import { hesaplar, bul, ekle, sifreDegis, karakter, sil, uret, temiz } from './hesap.mjs';
export const KARAKTER = ['Erkek, 10 yaş (sarışın, mavi)', 'Erkek, 10 yaş (kıvırcık, kırmızı)', 'Kız, 12 yaş', 'Küçük kız, 5 yaş', 'Baba, sakallı'];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sec = (ch, id) => `<select name="ch" ${id}><option value="">Oyuncu kendisi seçsin</option>${KARAKTER.map((k, i) => `<option value="${i}"${ch === i ? ' selected' : ''}>${k}</option>`).join('')}</select>`;
const satir = (k, q, ben) => `<li><h3>${h(q.ad)}</h3><p class="k">Kullanıcı adı: <b>${h(k)}</b>${q.admin ? ', yönetici' : ''}</p>
<form method="post" action="${YOL}/yonetim"><input type="hidden" name="k" value="${h(k)}">${sec(q.ch, `aria-label="${h(q.ad)} karakteri"`)}<button name="is" value="karakter">Karakteri kaydet</button></form>
<form method="post" action="${YOL}/yonetim"><input type="hidden" name="k" value="${h(k)}"><input name="sifre" autocomplete="off" maxlength="200" placeholder="Boş bırak, üretilsin" aria-label="${h(q.ad)} için yeni şifre"><button name="is" value="sifre">Şifreyi yenile</button></form>
${k === ben ? '' : `<form method="post" action="${YOL}/yonetim" onsubmit="return confirm('Hesap silinsin mi? Oyuncu bir daha giremez.')"><input type="hidden" name="k" value="${h(k)}"><button name="is" value="sil" class="sil">Hesabı sil</button></form>`}</li>`;
export const sayfa = (ben, not = '', hata = false) => `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Oyuncular: EsCraft</title><style>
*{box-sizing:border-box}body{margin:0;background:#24433f;color:#22302d;font:17px/1.5 system-ui,sans-serif}main{max-width:720px;margin:0 auto;padding:24px 16px 48px}h1,h2,a{color:#fff6ea}h1{margin:0;font-size:30px}h2{margin:32px 0 12px;font-size:21px}h3{margin:0;font-size:20px}ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}li,.yeni,.not{background:#fff6ea;border-radius:8px;padding:18px}.k{margin:0 0 6px}form{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.yeni{display:grid;margin:0}input,select,button{font:inherit;padding:10px;border-radius:6px;border:2px solid #24433f;background:#fff;color:inherit;min-width:0}form>input:not([type=hidden]),form>select{flex:1 1 220px}button{background:#24433f;color:#fff;font-weight:600;cursor:pointer}.sil{background:none;color:#a3161c;border-color:#a3161c}:focus-visible{outline:3px solid #ffc93a;outline-offset:2px}.not{margin-top:16px;white-space:pre-line;font-weight:600}.hata{color:#a3161c}</style></head><body><main>
<h1>Oyuncular</h1><p><a href="${YOL}/">Oyuna dön</a></p>${not ? `<div class="not${hata ? ' hata' : ''}" role="${hata ? 'alert' : 'status'}">${h(not)}</div>` : ''}
<h2>Yeni oyuncu</h2><form method="post" action="${YOL}/yonetim" class="yeni"><label for="k">Kullanıcı adı (girişte yazılır)</label><input id="k" name="k" required maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false"><label for="ad">Oyunda görünen ad (sonradan değişmez)</label><input id="ad" name="ad" required maxlength="16" autocomplete="off"><label for="ch">Karakter</label>${sec(null, 'id="ch"')}<label for="s">Şifre (en az 8 karakter)</label><input id="s" name="sifre" maxlength="200" autocomplete="off" placeholder="Boş bırak, üretilsin"><button name="is" value="ekle">Oyuncuyu ekle</button></form>
<h2>Hesaplar</h2><ul>${Object.entries(hesaplar().k).map(([k, q]) => satir(k, q, ben)).join('')}</ul></main></body></html>`;
// Formdan gelen işi yapar, gösterilecek sayfayı döner
export async function yap(ben, f) {
  const k = temiz(f.get('k')), ch = f.get('ch') === '' || f.get('ch') === null ? null : +f.get('ch'), s = (f.get('sifre') || '').trim() || uret();
  try {
    if (f.get('is') === 'ekle') { await ekle(k, s, { ad: f.get('ad'), ch }); return sayfa(ben, `Oyuncu eklendi. Şifre bir daha gösterilmez, şimdi not al.\nKullanıcı adı: ${k}\nŞifre: ${s}`); }
    if (!bul(k)) throw new Error('Böyle bir oyuncu yok.');
    if (f.get('is') === 'sifre') { await sifreDegis(k, s); return sayfa(ben, `Şifre değişti, oyuncu yeniden giriş yapmalı. Şifre bir daha gösterilmez, şimdi not al.\nKullanıcı adı: ${k}\nŞifre: ${s}`); }
    if (f.get('is') === 'karakter') { karakter(k, ch); return sayfa(ben, `${bul(k).ad} için karakter kaydedildi. Oyundaysa sayfayı yenileyince değişir.`); }
    if (f.get('is') === 'sil') { if (k === ben) throw new Error('Kendi hesabını silemezsin.'); sil(k); return sayfa(ben, `${k} silindi. Oyundaki eşyaları duruyor.`); }
    throw new Error('Bilinmeyen işlem.');
  } catch (e) { return sayfa(ben, e.message, true); }
}
