// İki dünya: asıl (aile) dünya ve mahallenin el değmemiş ilk hali. Her oyuncu girişte seçer; adreste ?d=ilk varsa ilk hale bağlanır.
// İlk hal ayrı bir işlemde, diske hiç yazmadan çalışır; son oyuncu çıktıktan bir süre sonra kapanır ve bir dahaki girişte yine ilk halinden başlar.
import path from 'path'; import crypto from 'crypto'; import { fork } from 'child_process'; import WebSocket from 'ws'; import { uygula } from './giris.mjs';
export const KOPRU = process.env.KOPRU || ''; // doluysa bu işlem ilk halin kendisidir
const BEKLE = (+process.env.ILK_SN || 120) * 1000; // bağlantısı kopan oyuncu bu sürede dönerse yaptıkları durur

export function makeIlk(kok) {
  let ilk = null;
  function ac() {
    if (ilk) return ilk; const env = { ...process.env, KOPRU: crypto.randomBytes(24).toString('hex') }; for (const k of ['INTERNET', 'YOL', 'KAYIT', 'PORT']) delete env[k];
    const c = fork(path.join(kok, 'server.mjs'), [], { env, execArgv: [] }), d = { c, id: crypto.randomBytes(6).toString('hex'), anahtar: env.KOPRU, n: 0, sure: null };
    d.port = new Promise((ok, no) => { c.once('message', ok); c.once('exit', () => no(new Error('kapandı'))); c.once('error', no); }); d.port.catch(e => console.log('İlk hal açılamadı:', e.message));
    const bitti = () => { clearTimeout(d.sure); if (ilk === d) ilk = null; }; c.on('exit', bitti); c.on('error', bitti); console.log('Mahallenin ilk hali açıldı'); return ilk = d;
  }
  // true dönerse bağlantı ilk hale aittir, aile dünyasına girmez
  return function bagla(ws, q) {
    if (new URL(q.url, 'http://x').searchParams.get('d') !== 'ilk') return false;
    const d = ac(), kuyruk = []; let b = null, girdi = false; d.n++; clearTimeout(d.sure);
    ws.send(JSON.stringify({ t: 'dunya', id: d.id })); // kimlik değiştiyse dünya sıfırlanmıştır, sayfa yenilenir
    ws.on('message', raw => {
      let s = raw.toString(); if (!girdi) { let m; try { m = JSON.parse(s); } catch { return; } if (m?.t === 'join') { girdi = true; uygula(m, ws.hesap); ws.oyunda = m.name; s = JSON.stringify(m); } }
      if (b?.readyState === 1) b.send(s); else if (kuyruk.length < 100) kuyruk.push(s);
    });
    d.port.then(p => {
      if (ws.readyState !== 1) return; b = new WebSocket(`ws://127.0.0.1:${p}/`, { headers: { 'x-kopru': d.anahtar } });
      b.on('open', () => { for (const s of kuyruk.splice(0)) b.send(s); }); b.on('message', m => { if (ws.readyState === 1) ws.send(m.toString()); }); b.on('error', () => { }); b.on('close', () => ws.terminate());
    }).catch(() => ws.terminate());
    ws.on('close', () => { b?.terminate(); if (!--d.n) d.sure = setTimeout(() => { if (ilk === d) ilk = null; d.c.kill(); console.log('Mahallenin ilk hali kapandı'); }, BEKLE); }); return true;
  };
}
