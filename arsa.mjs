// Arsalar (sunucu): oyuncunun yapısını başkaları bozamasın. Kalıcı liste: st.arsa = [{ id, o: sahip, x0, z0, x1, z1, d: [izinliler] }]
// Arsa, yerin dibinden göğe kadar bütün sütunu kapsar; Alt Dünya'da arsa yoktur.
import { W, HO, BLOCKS, SVI } from './public/js/blocks.js'; import { BOY, ENCOK, bul, izinli, SERBEST } from './public/js/arsa-ortak.js';
const TOPLAM = 60, tam = Number.isInteger, KOM = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
export class Arsalar {
  // g: { st, sim, meta, P, send, all, mark }
  constructor(g) {
    Object.assign(this, g); const s = v => typeof v === 'string' && v;
    this.st.arsa = (Array.isArray(this.st.arsa) ? this.st.arsa : []).filter(a => a && s(a.o) && [a.id, a.x0, a.z0, a.x1, a.z1].every(tam)).map(a => ({ ...a, d: Array.isArray(a.d) ? a.d.filter(s) : [] }));
  }
  at(x, y, z) { return bul(this.st.arsa, x, y, z); }
  izin(p, x, y, z) { return izinli(this.at(x, y, z), p.name); }
  // (x,y,z)'deki bir düzenek (X,Y,Z)'yi değiştirebilir mi: dışarıdan arsaya piston, sıvı, ağaç giremez
  gecmez(x, y, z, X, Y, Z) { const c = this.at(X, Y, Z); return !!c && c !== this.at(x, y, z); }
  // sıvı bu hücreye yalnız arsanın dışından mı geliyor
  disaridan(x, y, z, f) { const c = this.at(x, y, z); return !!c && !KOM.some(([a, b, d]) => SVI[this.sim.get(x + a, y + b, z + d)] === f && this.at(x + a, y + b, z + d) === c); }
  uyar(p, c) { if (Date.now() - (p.arU || 0) < 1500) return; p.arU = Date.now(); this.send(p.ws, { t: 'arsa', s: `Burası ${c.o} adlı oyuncunun arsası` }); }
  // başkasının arsasındaki hayvana vurulmaz
  hayvan(m, p) { const q = this.P.get(p?.id), c = q && this.at(m.x, m.y, m.z); if (!c || izinli(c, q.name)) return false; this.uyar(q, c); return true; }
  // blok değişikliği yasaksa istemciyi düzelt ve true dön
  blok(p, l) {
    l = l.slice(0, 8).filter(e => Array.isArray(e) && e.length === 4 && e.every(tam)); const kapi = l.length && l.every(e => { const c = this.sim.get(e[0], e[1], e[2]), d = BLOCKS[c]?.door; return d && e[3] === c + d; });
    const k = !kapi && l.find(e => !this.izin(p, e[0], e[1], e[2])); if (!k) return false;
    p.bad ||= new Map(); for (const e of l) if (!e[3]) p.bad.set(e.slice(0, 3).join(), Date.now()); // kırılmayan blok parça düşürmesin
    this.send(p.ws, { t: 'b', q: 1, by: 0, l: l.map(e => [e[0], e[1], e[2], this.sim.get(e[0], e[1], e[2])]) }); this.uyar(p, this.at(k[0], k[1], k[2])); return true;
  }
  liste() { return { t: 'arsa', l: this.st.arsa, ad: [...new Set([...(this.st.names || []).filter(Boolean), ...Object.keys(this.st.players), ...[...this.P.values()].map(p => p.name)])] }; }
  yolla(p) { this.send(p.ws, this.liste()); }
  // true: ileti işlendi ya da yasak
  msg(p, m) {
    if (m.t === 'arsa') { this.istek(p, m); return true; }
    if (m.t === 'b') return Array.isArray(m.l) && this.blok(p, m.l);
    let q = null; if (['act', 'light'].includes(m.t)) q = [m.x, m.y, m.z]; else if (['copen', 'mopen', 'mput', 'mtake'].includes(m.t) && tam(m.i)) { const y = Math.floor(m.i / (W * W)), r = m.i - y * W * W; q = [r % W, y, Math.floor(r / W)]; }
    if (!q || !q.every(tam) || this.izin(p, ...q) || m.t === 'act' && SERBEST.has(this.sim.get(...q))) return false;
    if (m.t === 'mput' && m.q) this.geri(m.q, p); this.uyar(p, this.at(...q)); return true;
  }
  istek(p, m) {
    const no = s => this.send(p.ws, { t: 'arsa', s }), L = this.st.arsa, son = () => { this.mark(); this.all(this.liste()); };
    if (m.k === 'al') {
      if (!p.s || !BOY.some(b => b[1] === m.r)) return; if (p.s[1] >= HO) return no('Alt Dünya\'da arsa alınmaz'); if (L.filter(a => a.o === p.name).length >= ENCOK) return no(`En çok ${ENCOK} arsan olabilir`); if (L.length >= TOPLAM) return no('Mahallede boş arsa kalmadı');
      const h = m.r >> 1, x = Math.floor(p.s[0]), z = Math.floor(p.s[2]), a = { x0: x - h, z0: z - h, x1: x + h, z1: z + h }; if (a.x0 < 2 || a.z0 < 2 || a.x1 > W - 3 || a.z1 > W - 3) return no('Haritanın kenarına çok yakın');
      const c = L.find(o => o.x0 <= a.x1 && o.x1 >= a.x0 && o.z0 <= a.z1 && o.z1 >= a.z0); if (c) return no(c.o === p.name ? 'Kendi arsanla çakışıyor, biraz uzaklaş' : `${c.o} adlı oyuncunun arsasıyla çakışıyor, biraz uzaklaş`);
      for (const [q, r, s] of [[this.meta.spawn, 5, 'Başlangıç noktası'], [this.meta.portal, 7, 'Eski geçit']]) if (q[0] > a.x0 - r && q[0] < a.x1 + r && q[2] > a.z0 - r && q[2] < a.z1 + r) return no(`${s} herkesin, biraz uzaklaş`);
      L.push({ id: L.reduce((n, o) => Math.max(n, o.id), 0) + 1, o: p.name, ...a, d: [] }); no('Arsa senin! Burayı artık yalnız sen değiştirebilirsin.'); return son();
    }
    const a = L.find(o => o.id === m.id); if (!a || a.o !== p.name) return;
    if (m.k === 'sil') { L.splice(L.indexOf(a), 1); no('Arsa bırakıldı'); son(); }
    else if (m.k === 'izin' && typeof m.n === 'string' && m.n !== p.name && this.liste().ad.includes(m.n)) { a.d = a.d.filter(n => n !== m.n); if (m.v) a.d.push(m.n); son(); }
  }
}
