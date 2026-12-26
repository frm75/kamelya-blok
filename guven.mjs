// Sunucu güvenliği: bozuk ileti, kopup dönen oyuncu, aynı anda kırma, kayıt yazma hatası.
import fs from 'fs'; import path from 'path'; import { W } from './public/js/blocks.js';
// Bir istemcinin bozuk iletisi ya da bir hata bütün evin oyununu kapatmasın
let lastErr = 0; export const safe = (f, ad = 'ileti') => (...a) => { try { return f(...a); } catch (e) { if (Date.now() - lastErr > 2000) { lastErr = Date.now(); console.log(ad + ' hatası:', e?.stack || e); } } };
// Bunlar yoğunlukta atılırsa eşya kaybolur; hız sınırına takılmaz
const FREE = new Set(['drop', 'mput', 'mtake', 'cset', 'cclose', 'mclose', 'sv', 'arm']); export const urgent = m => FREE.has(m.t);
// Aynı sayfa (ya da 8 saniyedir ses vermeyen aynı cihaz) yeniden bağlandı: eski bağlantıyı bırak ki adı ve kaydı değişmesin
export function takeOver(m, ws, P, drop) { const id = v => typeof v === 'string' && v ? v.slice(0, 40) : null; ws.kim = { k: id(m.k), pg: id(m.pg), n: String(m.name ?? '').trim() }; if (!ws.kim.pg) return; for (const q of [...P.values()]) { const o = q.ws.kim; if (!o || q.ws === ws || q.ws.hesap !== ws.hesap || o.pg !== ws.kim.pg && !(o.k && o.k === ws.kim.k && o.n === ws.kim.n && Date.now() - (q.ws.last || 0) > 8000)) continue; drop(q); q.ws.terminate(); } }
// İki kişi aynı bloğu aynı anda kırdıysa parçayı yalnız ilk kıran düşürür
export function mark(p, l, sim) { p.bad ||= new Map(); const now = Date.now(); for (const [k, t] of p.bad) if (now - t > 1500) p.bad.delete(k); for (const e of l.slice(0, 8)) if (Array.isArray(e) && e[3] === 0) { const k = e.slice(0, 3).join(); if (sim.get(e[0], e[1], e[2])) p.bad.delete(k); else p.bad.set(k, now); } }
export function twice(p, m) { return Array.isArray(m.p) && !!p.bad?.delete(m.p.map(Math.floor).join()); }
// Windows'ta virüs tarayıcı dosyayı bir an kilitleyebilir; oyun kapanmaz, sonraki turda yeniden denenir
export function write(file, st) { try { fs.writeFileSync(file + '.tmp', JSON.stringify(st)); fs.renameSync(file + '.tmp', file); return true; } catch (e) { console.log('Kayıt yazılamadı, yeniden denenecek:', e.code || e.message); return false; } }
// ---- dünya yedekleri: kayit/yedek/dunya-YYYY-AA-GG_SS-DD-ss.json ----
const YENI = 24, GUN = 30, iki = n => String(n).padStart(2, '0');
export const yedekler = file => { const d = path.join(path.dirname(file), 'yedek'); try { return fs.readdirSync(d).filter(f => /^dunya-\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d.*\.json$/.test(f)).sort().map(f => path.join(d, f)); } catch { return []; } };
export const gecerli = file => { try { const s = JSON.parse(fs.readFileSync(file, 'utf8')); return s && typeof s === 'object' && s.edits && typeof s.edits === 'object' ? s : null; } catch { return null; } };
// Son yedekten farklıysa kopyala; son 24 yedek ve son 30 günün her birinin son yedeği kalır, gerisi silinir
export function yedekle(file, ek = '') {
  try {
    if (!fs.existsSync(file) || !gecerli(file)) return false; const l = yedekler(file), v = fs.readFileSync(file); if (l.length && fs.readFileSync(l.at(-1)).equals(v)) return true;
    const t = new Date(), ad = `dunya-${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}_${iki(t.getHours())}-${iki(t.getMinutes())}-${iki(t.getSeconds())}${ek}.json`, f = path.join(path.dirname(file), 'yedek', ad); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', v); fs.renameSync(f + '.tmp', f); l.push(f);
    const gun = new Map(); for (const q of l) gun.set(path.basename(q).slice(6, 16), q); const kal = new Set([...l.slice(-YENI), ...[...gun.values()].slice(-GUN)]); for (const q of l) if (!kal.has(q)) fs.unlinkSync(q); return true;
  } catch (e) { console.log('Yedek alınamadı, yeniden denenecek:', e.code || e.message); return false; }
}
// Kaydı oku; bozuksa kenara al ve okunabilen en yeni yedeğe dön
export function oku(file) {
  if (!fs.existsSync(file)) return {}; const s = gecerli(file); if (s) return s;
  const bad = file + '.bozuk-' + Date.now(); fs.renameSync(file, bad); console.log('Kayıt okunamadı, kenara alındı:', bad);
  for (const f of yedekler(file).reverse()) { const y = gecerli(f); if (y) { fs.copyFileSync(f, file); console.log('En yeni yedeğe dönüldü:', path.basename(f)); return y; } } console.log('Yedek de yok, yeni dünya açılıyor.'); return {};
}
