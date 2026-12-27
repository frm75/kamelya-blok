// Sunucu: esnafla alışveriş, başarım kaydı, hayvan besleme/üretme. Kor Bekçi patron.mjs içinde.
// server.mjs'ye yalnız kısa kancalarla bağlanır; canlı simülasyonunu (sim) sararak genişletir.
import { HO } from './public/js/blocks.js'; import { IT, MOBS, DAY, maxOf, nameOf } from './public/js/items.js';
import { ESNAF, GUNLUK, UZAK, YEM, dolu } from './public/js/esnaf.js'; import { BASM } from './public/js/basarim.js'; import { Patron } from './patron.mjs';
const BUYUME = 240, DINLENME = 150, EVCIL = 24, d3 = (a, x, y, z) => Math.hypot(a[0] - x, a[1] - y, a[2] - z), num = v => Number.isInteger(v);
export class Aile {
  constructor(g) {
    Object.assign(this, g); const { sim, st } = g; this.patron = new Patron(this); this.t = 0; this.kt = 0; this.skip = st.skip;
    // kayıtlı evcil hayvanlar
    for (const r of Array.isArray(st.evcil) ? st.evcil.slice(0, EVCIL) : []) if (Array.isArray(r) && YEM[r[0]] && r.slice(1).every(Number.isFinite)) { const m = sim.spawn(r[0], r[1], r[2], r[3]); m.ev = 1; if (r[4] > 0) m.yavru = r[4]; }
    // elinde yem olan oyuncunun peşinden gel, eş ara
    const wander = sim.wander, tick = sim.tick, drops = sim.dropsOf, bad = sim.spawnBad, hit = sim.hit;
    sim.wander = (m, v) => { const s = YEM[m.k] && this.follow(m); return s === undefined || s === false ? wander.call(sim, m, v) : s; };
    sim.dropsOf = m => m.yavru > 0 ? [] : drops.call(sim, m);
    sim.spawnBad = p => this.patron.near(p) ? undefined : bad.call(sim, p); // savaş sırasında kaleye başka canavar gelmesin
    sim.hit = (m, d, p) => m.k === 'bekci' ? this.patron.hit(m, d, p) : hit.call(sim, m, d, p);
    sim.tick = (dt, players, ph, mon, motor) => { const b = this.patron.m; if (b) sim.mobs.delete(b.id); const l = tick.call(sim, dt, players, ph, mon, motor); if (b && this.patron.m === b) sim.mobs.set(b.id, b); for (const r of l) { const m = sim.mobs.get(r[0]); if (m) r[7] |= (m.yavru > 0 ? 16 : 0) | (m.ask > 0 ? 32 : 0); } this.step(dt, players); const q = this.patron.step(dt, players); if (q) l.push(q); return l; };
  }
  me(p) { return this.st.players[p.name] ||= {}; }
  tell(p, k, o) { this.send(p.ws, { t: 'ai', k, ...o }); }
  say(s) { this.all({ t: 'chat', n: 'Mahalle', id: 0, s }); }
  // ---- başarımlar ----
  ac(p, k) { if (!BASM[k] || !p?.surv) return; const s = this.me(p), l = s.bas ||= {}; if (l[k]) return; l[k] = Date.now(); this.mark(); this.all({ t: 'ai', k: 'bas', b: k, id: p.id, n: p.name }); }
  // ---- istemciden gelenler ----
  msg(p, m) {
    if (m.t === 'hit') return !!this.sim.mobs.get(m.id)?.yavru; // yavrulara vurulmaz
    if (m.t !== 'ai') return false; if (!p.s && m.k !== 'sel') return true;
    if (m.k === 'sel') { const s = this.st.players[p.name]; this.tell(p, 'sel', { bas: s?.bas || {}, tani: s?.tani || [], bk: this.patron.row() }); }
    else if (m.k === 'bas') { const b = typeof m.b === 'string' && Object.hasOwn(BASM, m.b) && BASM[m.b]; if (b && !b.s) this.ac(p, b.k); }
    else if (m.k === 'tani') { const e = num(m.e) && ESNAF[m.e]; if (!e || !p.surv || d3(e.p, ...p.s) > UZAK + 2) return true; const s = this.me(p), l = s.tani ||= []; if (!l.includes(e.k)) { l.push(e.k); this.mark(); if (l.length >= ESNAF.length) this.ac(p, 'komsu'); } this.tell(p, 'kota', { e: m.e, q: this.kota(p) }); }
    else if (m.k === 'tic') this.trade(p, m);
    else if (m.k === 'yem') this.feed(p, m);
    else if (m.k === 'cagir') this.patron.call(p);
    return true;
  }
  // bugün hangi eşyadan kaç öbek satıldı
  kota(p) { const s = this.me(p), g = Math.floor((Date.now() / 1000 + this.st.skip) / DAY); if (s.kota?.g !== g) s.kota = { g, m: {} }; return s.kota.m; }
  trade(p, m) {
    const no = s => this.tell(p, 'tic', { hata: s }), e = num(m.e) && ESNAF[m.e], sat = m.y === 'sat', o = e && num(m.i) && (sat ? e.sat : e.al)[m.i], c = m.n;
    if (!e || !o || !num(c) || c < 1 || c > 16) return no('Bu alışveriş yapılamadı'); if (!p.surv) return no('Alışveriş yalnız Macera türünde'); if (d3(e.p, ...p.s) > UZAK + 2) return no(e.ad + ' çok uzakta kaldı');
    const s = this.me(p), inv = s.inv; if (!Array.isArray(inv)) return no('Çantan henüz kaydedilmedi, tekrar dene'); const [vi, vn, ai, an] = sat ? [IT.BONCUK, o.b * c, o.i, o.n * c] : [o.i, o.n * c, IT.BONCUK, o.b * c];
    if (maxOf(ai) === 1 && an > 4) return no('Bir seferde en çok 4 tane'); const has = inv.reduce((n, q) => n + (q?.i === vi && !q.e ? q.n : 0), 0); if (has < vn) return no(sat ? 'Boncuğun yetmiyor' : nameOf(vi) + ' yetmiyor');
    if (!sat) { const q = this.kota(p), k = e.k + o.i; if ((q[k] || 0) + c > GUNLUK) return no('Bugünlük bu kadar yeter, yarın yine getir'); q[k] = (q[k] || 0) + c; }
    let n = vn; for (let k = inv.length - 1; k >= 0 && n; k--) { const q = inv[k]; if (q?.i === vi && !q.e) { const x = Math.min(n, q.n); q.n -= x; n -= x; if (!q.n) inv[k] = null; } }
    this.mark(); this.tell(p, 'tic', { e: m.e, v: [vi, vn], a: [ai, an, dolu(ai).d], q: this.kota(p) }); this.ac(p, 'esnaf');
  }
  // ---- hayvanlar ----
  follow(m) {
    if (m.es) { const o = this.sim.mobs.get(m.es); if (!o || !(o.ask > 0)) m.es = 0; else { m.yaw = Math.atan2(-(o.x - m.x), -(o.z - m.z)) + (m.det || 0); return Math.hypot(o.x - m.x, o.z - m.z) > 1 ? 1.6 : 0; } }
    let b = null, bd = 9; for (const p of this.P.values()) if (p.s && p.s[6] === YEM[m.k] && !(p.s[5] & 32) && Math.abs(p.s[1] - m.y) < 5) { const d = Math.hypot(p.s[0] - m.x, p.s[2] - m.z); if (d < bd) { bd = d; b = p; } } if (!b) return false; m.yaw = Math.atan2(-(b.s[0] - m.x), -(b.s[2] - m.z)) + (m.det || 0); return bd > 2.9 ? 2.4 : 0;
  }
  feed(p, m) {
    const q = this.sim.mobs.get(m.id), y = q && YEM[q.k]; if (!y || p.s[6] !== y || Math.hypot(q.x - p.s[0], q.y - p.s[1], q.z - p.s[2]) > 7) return; const no = s => this.tell(p, 'yem', { s });
    if (q.yavru > 0) q.yavru = Math.max(1, q.yavru - 30); else if (q.ask > 0) return no('Karnı tok, şimdi eşini arıyor'); else if (q.din > 0) return no('Biraz dinlensin, sonra yine besle'); else if ([...this.sim.mobs.values()].filter(o => o.ev).length >= EVCIL && !q.ev) return no('Mahallede yeterince evcil hayvan var'); else { q.ask = 40; q.kim = p.id; }
    q.ev = 1; q.hp = MOBS[q.k].hp; this.mark(); this.tell(p, 'yem', { ok: 1, i: y }); this.iyi?.olay(p, 'besle', 1, 'm' + q.id); this.all({ t: 'love', p: [q.x, q.y, q.z], id: 0 });
  }
  step(dt, players) {
    const sim = this.sim, say = [];
    for (const m of sim.mobs.values()) { if (!YEM[m.k]) continue; if (m.yavru > 0) m.yavru = Math.max(0, m.yavru - dt); if (m.din > 0) m.din -= dt; if (!(m.ask > 0)) continue; m.ask -= dt; if (m.es || m.ask <= 0) { const o = m.es && sim.mobs.get(m.es); if (o && o.ask > 0 && m.id < o.id && Math.hypot(o.x - m.x, o.z - m.z) < 1.7 && Math.abs(o.y - m.y) < 2) say.push([m, o]); continue; } let b = null, bd = 10; for (const o of sim.mobs.values()) if (o !== m && o.k === m.k && o.ask > 0 && !o.es) { const d = Math.hypot(o.x - m.x, o.z - m.z); if (d < bd && Math.abs(o.y - m.y) < 4) { bd = d; b = o; } } if (b) { m.es = b.id; b.es = m.id; } }
    for (const [a, b] of say) { const c = sim.spawn(a.k, (a.x + b.x) / 2, a.y, (a.z + b.z) / 2); c.yavru = BUYUME; c.ev = 1; c.xp = 1; for (const q of [a, b]) { q.ask = 0; q.es = 0; q.din = DINLENME; } this.all({ t: 'love', p: [c.x, c.y, c.z], id: 0 }); for (const i of new Set([a.kim, b.kim])) { const p = this.P.get(i); if (p) { this.tell(p, 'not', { s: `${MOBS[a.k].name} yavrusu doğdu!` }); this.ac(p, 'yavru'); } } this.mark(); }
    // birlikte uyuma: sabah olurken kimler uykudaydı
    if (this.skip !== this.st.skip) { this.skip = this.st.skip; if (this.uyku?.length > 1) for (const p of this.uyku) this.ac(p, 'birlikte'); } if ((this.t += dt) > .5) { this.t = 0; this.uyku = players.filter(p => p.sleep); for (const p of players) if (p.s && p.surv) { const l = this.st.players[p.name]?.bas; if (p.s[1] >= HO && !l?.altd) this.ac(p, 'altd'); if (this.st.scores[p.name] > 0 && !l?.kamelya) this.ac(p, 'kamelya'); } }
    if ((this.kt += dt) > 8) { this.kt = 0; const l = [...sim.mobs.values()].filter(m => m.ev && YEM[m.k]).slice(0, EVCIL).map(m => [m.k, +m.x.toFixed(1), Math.floor(m.y), +m.z.toFixed(1), Math.round(m.yavru || 0)]); if (l.length || this.st.evcil?.length) { this.st.evcil = l; this.mark(); } }
  }
}
