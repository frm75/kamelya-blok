// Sunucu: iyilik görevleri. Görevleri verir, yapılanı denetler, çöpleri ve geri dönüşüm kutularını yerleştirir.
// Oyuncunun kaydı: st.players[ad].iy = { n: kalp, l: [görevler], gun, z, son, deg, tas, tam }
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
import { HO, B, SOLID } from './public/js/blocks.js'; import { IT, ITEMS, MOBS, DAY, nameOf } from './public/js/items.js'; import { ESNAF, UZAK } from './public/js/esnaf.js';
import { IYI, GUNDE, HEPSI, KAYIP, ESYA, DESTEK, CICEK, AGAC, bitti, rutbe } from './public/js/iyilik-ortak.js';
const KARE = 32, ARA = 48, YOL = new Set([B.ASPHALT, B.LINE, B.LEAVES, B.PINE, B.BLOSSOM, B.HEDGE]), KIR = new Set([B.GRASS, B.DIRT]), int = Number.isInteger, sec = l => l[Math.random() * l.length | 0], d2 = (a, p) => Math.hypot(a[0] - p.s[0], a[2] - p.s[2]), yakin = (a, p, r) => d2(a, p) < r && Math.abs(a[1] - p.s[1]) < 4;
export class Iyilik {
  constructor(g, pub) {
    Object.assign(this, g); this.t = 0; this.cop = new Map(); this.cid = 1; this.kare = new Map(); this.kutu = []; let yol = [];
    try { yol = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(pub, 'map/yasam.gz')))).yaya || []; } catch (e) { console.log('İyilik: yaya yolları okunamadı', e.message); }
    // yaya yollarını 4 metrede bir noktaya böl; kutular için birbirinden uzak noktalar seç
    const kk = new Map(), key = (x, z, n) => Math.floor(x / n) * 4096 + Math.floor(z / n);
    for (const l of yol) { let acc = 0; for (let k = 3; k < l.length; k += 3) { const a = [l[k - 3] / 10, l[k - 2] / 10, l[k - 1] / 10], b = [l[k] / 10, l[k + 1] / 10, l[k + 2] / 10], L = Math.hypot(b[0] - a[0], b[2] - a[2]); for (; acc < L; acc += 4) { const f = acc / L, p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f], c = key(p[0], p[2], KARE); if (!this.kare.has(c)) this.kare.set(c, []); this.kare.get(c).push(p);
      let bos = true; for (let x = -1; x < 2 && bos; x++) for (let z = -1; z < 2; z++) for (const i of kk.get(key(p[0] + x * ARA, p[2] + z * ARA, ARA)) || []) if (Math.hypot(this.kutu[i].p[0] - p[0], this.kutu[i].p[2] - p[2]) < ARA) bos = false; if (bos) { const c = key(p[0], p[2], ARA); if (!kk.has(c)) kk.set(c, []); kk.get(c).push(this.kutu.length); this.kutu.push({ p, y: undefined }); } } acc -= L; } }
    this.motor.hediye = (id, al) => { const p = this.P.get(id); if (p && al && p !== al) { this.olay(p, 'hediye', 1); } };
  }
  // yolun yanında, araç yolunda olmayan, ayakta durulan yer
  yer(p, r0, r1) { for (let k = 0; k < 10; k++) { const a = Math.random() * 6.283, r = r0 + Math.random() * (r1 - r0), x = p[0] + Math.cos(a) * r, z = p[2] + Math.sin(a) * r, y = this.sim.stand(x, p[1], z); if (y === null || Math.abs(y - p[1]) > 1.2) continue; const u = this.sim.get(x, y - 1, z), q = this.sim.get(x, y, z); if (YOL.has(u) || q === B.WATER || u === B.WATER || !SOLID[u]) continue; return [+x.toFixed(2), y, +z.toFixed(2)]; } return null; }
  nokta(s, r0, r1) { const l = [], n = Math.ceil(r1 / KARE); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const p of this.kare.get((Math.floor(s[0] / KARE) + a) * 4096 + Math.floor(s[2] / KARE) + b) || []) { const d = Math.hypot(p[0] - s[0], p[2] - s[2]); if (d > r0 && d < r1) l.push(p); } for (let k = 0; k < 14 && l.length; k++) { const q = this.yer(sec(l), 0, 2.2); if (q) return q; }
    // yakında kaldırım yoksa (doğuş yeri, kır) oyuncunun çevresinde üstü açık bir yer
    if (l.length < 12) for (let k = 0; k < 20; k++) { const q = this.yer([s[0], s[1] + (k % 5 - 2) * 2, s[2]], r0, Math.min(r1, r0 + 28)); if (q && KIR.has(this.sim.get(q[0], q[1] - 1, q[2])) && this.sim.top(q[0], q[2]) === q[1]) return q; }
    return null; }
  // ---- görev listesi ----
  me(p) { const s = this.st.players[p.name] ||= {}, y = s.iy ||= { n: 0, l: [] }; y.l = Array.isArray(y.l) ? y.l.filter(g => g && Object.hasOwn(IYI, g.k)) : []; return y; }
  yeni(p, k) {
    const g = { k, v: 0 }, s = p.s || this.st.players[p.name]?.pos || this.meta.spawn, l = [...ESNAF].sort((a, b) => Math.hypot(a.p[0] - s[0], a.p[2] - s[2]) - Math.hypot(b.p[0] - s[0], b.p[2] - s[2]));
    if (k === 'emanet') { g.a = l[0].k; g.b = sec(l.slice(1).filter((e, i) => !i || Math.hypot(e.p[0] - l[0].p[0], e.p[2] - l[0].p[2]) < 120)).k; g.ne = sec(ESYA); }
    if (k === 'kayip') { g.ne = sec(KAYIP); g.b = sec(l.slice(0, 2)).k; } return g; // yeri, oyuncu dışarıdayken seçilir
  }
  sec(p, y, konu) { const var_ = new Set([...y.l.map(g => g.k), ...(y.son || [])]), uy = k => (!IYI[k].cift || this.P.size > 1) && !y.l.some(g => g.k === k), l = Object.keys(IYI).filter(uy), ist = l.filter(k => !konu || IYI[k].konu === konu), yeni = ist.filter(k => !var_.has(k)); return sec(yeni.length ? yeni : ist.length ? ist : l); }
  // her oyun sabahında bitenlerin yerine yenisi gelir; bitmeyen görev bekler, hiçbir şey kaybolmaz
  doldur(p) {
    const y = this.me(p), g = this.st.iyGun || 0, now = Date.now(); if (y.l.length === GUNDE && y.gun === g && now - (y.z || 0) < DAY * 1000) return false;
    const eski = y.l.filter(bitti).map(q => q.k); y.gun = g; y.z = now; y.deg = 0; this.mark(); if (y.l.length === GUNDE && !eski.length) return true; y.l = y.l.filter(q => !bitti(q)).slice(0, GUNDE); if (eski.length) y.son = eski; y.tam = 0;
    for (const k of ['cevre', 'yardim', 'saygi', '']) if (y.l.length < GUNDE && (!k || !y.l.some(q => IYI[q.k].konu === k))) y.l.push(this.yeni(p, this.sec(p, y, k))); while (y.l.length < GUNDE) y.l.push(this.yeni(p, this.sec(p, y, ''))); return true;
  }
  hal(p, o) { const y = this.me(p); this.send(p.ws, { t: 'iy', k: 'hal', n: y.n || 0, l: y.l.map(({ k, v, a, b, ne, yer, hed }) => ({ k, v, a, b, ne, yer, hed })), tas: y.tas || 0, deg: y.deg || 0, ...o }); }
  bul(p, k) { return p.iyi ? this.me(p).l.find(g => g.k === k && !bitti(g)) : null; }
  // bir görevde ilerleme; im: aynı komşu ya da aynı yer iki kez sayılmasın
  olay(p, k, n = 1, im) {
    const g = this.bul(p, k); if (!g) return false; if (im !== undefined) { const l = g.im ||= []; if (l.includes(im)) return false; l.push(im); }
    g.v = Math.min(IYI[k].hed, g.v + n); this.mark(); if (!bitti(g)) { this.hal(p, { ilk: k }); return true; }
    const y = this.me(p), o = rutbe(y.n || 0), T = IYI[k]; y.n = (y.n || 0) + 1; delete g.im; const tam = !y.tam && y.l.every(bitti); if (tam) y.tam = 1; const b = p.surv ? T.b + (tam ? HEPSI : 0) : 0;
    if (b) { this.motor.out({ t: 'give', l: [{ i: IT.BONCUK, n: b }] }, p.id); this.motor.out({ t: 'xp', n: 6 }, p.id); }
    this.hal(p); this.all({ t: 'iy', k: 'bitti', g: k, id: p.id, n: p.name, b, tam }); const r = rutbe(y.n); if (r !== o) this.all({ t: 'chat', n: 'Mahalle', id: 0, s: `${p.name} artık "${r}"!` });
    for (const [c, e] of [[1, 'iyi1'], [10, 'iyi10'], [30, 'iyi30']]) if (y.n >= c) this.aile.ac(p, e); return true;
  }
  zarar(p, s) { const g = this.bul(p, 'doga'); if (!g || g.v < 1) return; g.v = 0; this.mark(); this.hal(p); this.send(p.ws, { t: 'iy', k: 'not', s }); }
  // ---- iletiler (true: bu ileti yalnız buraya aitti) ----
  msg(p, m) {
    if (m.t === 'iy' && m.k === 'sel') { this.sel(p); return true; } if (!p.s || !p.iyi) return m.t === 'iy';
    if (m.t === 'b' && Array.isArray(m.l)) { for (const e of m.l.slice(0, 8)) if (Array.isArray(e) && e.length === 4 && e.every(int)) this.blok(p, e); return false; }
    if (m.t === 'hit') { const q = this.sim.mobs.get(m.id); if (q && !MOBS[q.k].bad && Math.hypot(q.x - p.s[0], q.z - p.s[2]) < 7) { if (m.feed && q.k === 'dog' && !q.own) this.olay(p, 'besle', 1, 'm' + q.id); else if (!m.feed && !q.own) this.zarar(p, 'Hayvanların canı yanar. Doğa bekçisi baştan başladı.'); } return false; }
    if (m.t !== 'iy') return false; const y = this.me(p), now = Date.now(), sik = (k, ms) => { const o = p.iyT ||= {}; if (now - (o[k] || 0) < ms) return true; o[k] = now; return false; };
    if (m.k === 'cop') { const c = this.cop.get(m.id); if (c && yakin(c.p, p, 5)) { this.cop.delete(m.id); this.all({ t: 'iy', k: 'copal', id: m.id, by: p.id }); y.tas = Math.min(30, (y.tas || 0) + 1); this.mark(); this.hal(p, { ilk: 'cop' }); } }
    else if (m.k === 'kutu') { const n = y.tas || 0; if (!n || !this.kutuVar(p)) return true; y.tas = 0; if (!this.olay(p, 'cop', n)) { this.mark(); this.hal(p); this.send(p.ws, { t: 'iy', k: 'not', s: 'Teşekkürler, sokaklar tertemiz!' }); } }
    else if (m.k === 'selam' && int(m.w)) { if (!sik('selam', 900)) this.olay(p, 'selam', 1, m.w); }
    else if (m.k === 'ikram' && int(m.w)) { const i = p.s[6], g = this.bul(p, 'ikram'); if (ITEMS[i]?.food && g && !g.im?.includes(m.w) && !sik('ikram', 900)) { this.send(p.ws, { t: 'iy', k: 'ver', i, w: m.w }); this.olay(p, 'ikram', 1, m.w); } }
    else if (m.k === 'yasli') { if (m.a === 1) p.iyY = now; else if (p.iyY && now - p.iyY > 17000) { p.iyY = 0; this.olay(p, 'yasli'); } }
    else if (m.k === 'gecit') { if (!sik('gecit', 3500)) this.olay(p, 'gecit'); }
    else if (m.k === 'esnaf' && int(m.e)) this.esnaf(p, ESNAF[m.e]);
    else if (m.k === 'bul') { const g = this.bul(p, 'kayip'); if (g && !g.v && g.yer && yakin(g.yer, p, 5)) this.olay(p, 'kayip'); }
    else if (m.k === 'degis') { const i = y.l.findIndex(g => g.k === m.g && !bitti(g)); if (i < 0 || (y.deg || 0) >= 2) return true; const k = this.sec(p, y, IYI[m.g].konu); y.l[i] = this.yeni(p, k); y.deg = (y.deg || 0) + 1; this.mark(); this.hal(p); }
    return true;
  }
  sel(p) { p.iyi = true; this.doldur(p); const l = []; this.kutu.forEach((k, i) => { if (k.y) l.push([i, ...k.y]); }); this.hal(p, { cop: [...this.cop].map(([i, c]) => [i, ...c.p, c.c]), kutu: l }); }
  kutuVar(p) { if (this.kutu.some(k => k.y && yakin(k.y, p, 5))) return true; for (let y = -1; y < 3; y++) for (let z = -4; z < 5; z++) for (let x = -4; x < 5; x++) if (this.sim.get(p.s[0] + x, p.s[1] + y, p.s[2] + z) === B.COP) return true; return false; }
  blok(p, [x, y, z, id]) {
    const o = this.sim.get(x, y, z); if (AGAC.has(o) && !AGAC.has(id)) this.zarar(p, 'Ağaçlar da canlı. Doğa bekçisi baştan başladı.');
    if (id !== o && (id === B.SAPLING || CICEK.has(id)) && [B.GRASS, B.DIRT].includes(this.sim.get(x, y - 1, z)) && Math.hypot(x - p.s[0], y - p.s[1], z - p.s[2]) < 9) this.olay(p, id === B.SAPLING ? 'fidan' : 'cicek', 1, [x, y, z].join());
  }
  esnaf(p, e) {
    if (!e || !yakin(e.p, p, UZAK + 2)) return; const de = s => this.send(p.ws, { t: 'iy', k: 'not', s: `${e.ad}: ${s}` });
    const g = this.bul(p, 'emanet'); if (g && !g.v && g.a === e.k && ESNAF.some(q => q.k === g.b)) { de(`Bu ${g.ne} sana emanet. ${ESNAF.find(q => q.k === g.b).ad} bekliyor, ona götürür müsün?`); return this.olay(p, 'emanet'); }
    if (g && g.v && g.b === e.k) { de('Emaneti getirmişsin, çok sağ ol!'); return this.olay(p, 'emanet'); }
    const c = this.bul(p, 'kayip'); if (c && c.v && c.b === e.k) { de(`Kaybolan ${c.ne}! Ne kadar dürüstsün, çok teşekkür ederim.`); return this.olay(p, 'kayip'); }
    if (p.surv) for (const k in DESTEK) { const [n, i, a] = DESTEK[k], q = n === e.k && this.bul(p, k); if (!q || q.hed) continue; q.hed = 1; this.mark(); this.motor.out({ t: 'give', l: [{ i, n: a }] }, p.id); this.hal(p); return de(`Al bakalım, ${a} ${nameOf(i).toLocaleLowerCase('tr')}. İyiliğine benden katkı olsun.`); }
  }
  // saniyede bir: sabah oldu mu, çöpler, kutular, doğa bekçisinin süresi
  step(dt) {
    if ((this.t += dt) < 1) return; const gec = this.t; this.t = 0; const f = this.phase(); if (this.f !== undefined && f < this.f - .3) { this.st.iyGun = (this.st.iyGun || 0) + 1; this.mark(); } this.f = f; const P = [...this.P.values()].filter(p => p.s && p.iyi && p.s[1] < HO);
    for (const p of P) {
      if (this.doldur(p)) this.hal(p, { sabah: 1 }); const y = this.me(p);
      const k = this.bul(p, 'kayip'); if (k && !k.v && !k.yer && (k.yer = this.nokta(p.s, 20, 60) || undefined)) { this.mark(); this.hal(p); }
      const d = this.bul(p, 'doga'), e = p.iyP; p.iyP = [p.s[0], 0, p.s[2]]; if (e && d2(e, p) > .4) p.iyG = 8; if (d && (p.iyG = (p.iyG || 0) - gec) > 0) { const o = d.v; if (o + gec >= IYI.doga.hed) this.olay(p, 'doga', gec); else { d.v = +(o + gec).toFixed(1); if (Math.floor(o / 5) !== Math.floor(d.v / 5)) { this.mark(); this.hal(p); } } }
      const c = this.bul(p, 'cop'); if (c && c.v + (y.tas || 0) < IYI.cop.hed) { let n = 0; for (const q of this.cop.values()) if (d2(q.p, p) < 48) n++; if (n < 9 && this.cop.size < 150) { const q = this.nokta(p.s, 7, 42); if (q) { const o = { p: q, c: Math.random() * 4 | 0 }, id = this.cid++; this.cop.set(id, o); this.all({ t: 'iy', k: 'cop', l: [[id, ...q, o.c]] }); } } }
      let n = 0; for (let i = 0; i < this.kutu.length && n < 3; i++) { const q = this.kutu[i]; if (q.y !== undefined || d2(q.p, p) > 100) continue; n++; q.y = this.yer(q.p, 1.1, 1.9); if (q.y) this.all({ t: 'iy', k: 'kutu', l: [[i, ...q.y]] }); }
    }
    for (const [i, c] of this.cop) if (!P.some(p => d2(c.p, p) < 130)) { this.cop.delete(i); this.all({ t: 'iy', k: 'copal', id: i }); }
  }
}
