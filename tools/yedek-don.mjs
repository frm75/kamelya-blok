// Dünyayı eski bir yedeğe döndürür. Kullanım: yedekten-don.bat (ya da: node tools/yedek-don.mjs [sıra])
import fs from 'fs'; import path from 'path'; import net from 'net'; import readline from 'readline/promises'; import { fileURLToPath } from 'url';
import { yedekler, yedekle, gecerli } from '../guven.mjs';
const SAVE = path.join(process.env.KAYIT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kayit'), 'dunya.json');
const acik = port => new Promise(r => { const s = net.connect(port, '127.0.0.1'); s.on('connect', () => { s.destroy(); r(true); }); s.on('error', () => r(false)); });
if (!process.env.KAYIT && (await acik(3000) || await acik(3001))) { console.log('\n  Oyun açık görünüyor. Önce Kamelya Blok Sunucusu penceresini kapat, sonra yeniden dene.\n'); process.exit(1); }
const l = yedekler(SAVE).reverse().slice(0, 40); if (!l.length) { console.log('\n  Henüz yedek yok.\n'); process.exit(1); }
const yaz = f => path.basename(f).replace(/^dunya-(\d+)-(\d+)-(\d+)_(\d+)-(\d+)-(\d+)(.*)\.json$/, (_, y, a, g, s, d, n, e) => `${g}.${a}.${y} ${s}:${d}${e ? '  (geri dönmeden önceki hâl)' : ''}`);
console.log('\n  Yedekler (en yenisi üstte):\n'); l.forEach((f, i) => { let k = 'okunamıyor'; try { const s = JSON.parse(fs.readFileSync(f, 'utf8')); k = `${Object.keys(s.edits).length} değişen blok, ${Object.keys(s.players || {}).length} oyuncu`; } catch { } console.log(`  ${String(i + 1).padStart(2)}.  ${yaz(f)}   ${k}`); });
let c = process.argv[2]; if (!c) { const r = readline.createInterface({ input: process.stdin, output: process.stdout }); c = await r.question('\n  Hangisine dönülsün? (sıra numarası, vazgeçmek için boş bırak) '); r.close(); }
const f = /^\d+$/.test(c.trim()) && l[c - 1]; if (!f) { console.log('  Vazgeçildi, hiçbir şey değişmedi.\n'); process.exit(0); }
if (!gecerli(f)) { console.log('  Bu yedek okunamıyor, başka birini seç.\n'); process.exit(1); }
if (fs.existsSync(SAVE) && !yedekle(SAVE, '-once')) { console.log('  Şimdiki dünya yedeklenemedi, bu yüzden geri dönülmedi.\n'); process.exit(1); }
fs.copyFileSync(f, SAVE + '.tmp'); fs.renameSync(SAVE + '.tmp', SAVE); console.log(`  Tamam: dünya ${yaz(f)} hâline döndü. Şimdiki hâli de yedeklendi.\n`);
