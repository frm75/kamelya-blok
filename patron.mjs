// Kor Bekçi: Alt Dünya kalesinde çağrı taşıyla uyandırılan, birlikte yenilen bekçi.
// Bütün saldırıları yerde önceden görünür; değerek zarar vermez, kimsenin üstüne kendiliğinden gelmez.
import { HO } from './public/js/blocks.js'; import { IT, ITEMS, MOBS } from './public/js/items.js'; import { SUNAK } from './public/js/esnaf.js';
const HIZ = 1.7, ALAN = 9, UZAK = 45, r2 = v => Math.round(v * 100) / 100;
export class Patron {
  constructor(a) { this.a = a; this.m = null; this.bekle = 0; this.orta = [a.meta.fort[0], a.meta.fort[1], a.meta.fort[2] + 1]; }
  out(e, o) { this.a.all({ t: 'ai', k: 'bk', e, ...o }); }
  row() { return this.m ? { hp: this.m.hp, max: this.m.max, id: this.m.id } : null; }
  near(p) { return (this.m || this.bekle > 0) && p.s[1] >= HO && Math.hypot(p.s[0] - this.orta[0], p.s[2] - this.orta[2]) < UZAK; }
  targets(players, r = UZAK) { return players.filter(p => p.s && p.surv && !p.sleep && p.s[1] >= HO && Math.abs(p.s[1] - this.orta[1]) < 14 && Math.hypot(p.s[0] - this.orta[0], p.s[2] - this.orta[2]) < r); }
  call(p) {
    const no = s => this.a.tell(p, 'not', { s }), s = this.a.me(p); if (!p.surv) return no('Kor Bekçi yalnız Macera türünde çağrılır'); if (Math.hypot(p.s[0] - SUNAK[0], p.s[1] - SUNAK[1], p.s[2] - SUNAK[2]) > 7) return no('Sunağa daha yakın dur'); if (this.m || this.bekle > 0) return no('Kor Bekçi zaten uyandı');
    const k = Array.isArray(s.inv) ? s.inv.findIndex(q => q?.i === IT.KORTAS) : -1; if (k < 0) return no('Bunun için bir çağrı taşı gerekir. Eski geçidin yanındaki Kâşif\'ten alabilir ya da yapabilirsin.');
    if (--s.inv[k].n <= 0) s.inv[k] = null; this.a.mark(); this.a.tell(p, 'al', { v: [IT.KORTAS, 1] }); this.kim = p.id; this.bekle = 6; this.out('geri', { s: 6, n: p.name }); this.a.say(`${p.name} kalede Kor Bekçi'yi çağırdı! Yardıma koşun.`);
  }
  wakeUp(players) {
    const n = Math.max(1, this.targets(players).length), sim = this.a.sim, m = this.m = sim.spawn('bekci', ...this.orta); m.yaw = 0; m.max = m.hp = MOBS.bekci.hp + 160 * (n - 1); m.vur = new Set(); m.dog = 2.2; m.cd = 2; m.bos = 0; m.n = 0; m.sp = 0;
    for (const q of [...sim.mobs.values()]) if (q !== m && MOBS[q.k].bad && q.y >= HO && Math.hypot(q.x - m.x, q.z - m.z) < 34) { sim.mobs.delete(q.id); this.a.all({ t: 'poof', p: [q.x, q.y, q.z] }); } this.out('dogdu', { hp: m.hp, max: m.max, id: m.id, p: [m.x, m.y, m.z] }); this.son = m.hp;
  }
  hit(m, d, p) { if (m !== this.m || m.dog > 0) return false; m.hp -= Math.min(14, d); m.hurt = .3; if (p?.id) m.vur.add(p.id); if (m.hp > 0) return false; this.a.sim.mobs.delete(m.id); this.win(m, p?.id); return true; }
  win(m, killer) {
    this.m = null; const a = this.a, l = [...a.P.values()].filter(p => p.surv && (m.vur.has(p.id) || this.targets([p]).length)); this.out('yendi', { n: l.map(p => p.name), p: [m.x, m.y, m.z] });
    for (const p of l) { const ilk = !a.me(p).bas?.bekci, g = [{ i: IT.BONCUK, n: 25 }, { i: IT.GEM, n: ilk ? 2 : 3 }, { i: IT.GAPPLE, n: 1 }]; if (ilk) g.push({ i: IT.KORKILIC, n: 1, d: ITEMS[IT.KORKILIC].dur }); a.motor.out({ t: 'give', l: g }, p.id); if (p.id !== killer) a.motor.out({ t: 'xp', n: 60 }, p.id); a.ac(p, 'bekci'); }
    a.say(l.length ? `Kor Bekçi yenildi! Kahramanlar: ${l.map(p => p.name).join(', ')}` : 'Kor Bekçi yenildi!'); for (let i = 0; i < 5; i++) setTimeout(() => a.all({ t: 'fw', p: [m.x + (Math.random() - .5) * 14, m.y, m.z + (Math.random() - .5) * 14], seed: Math.random() * 1e6 | 0 }), 600 + i * 700);
  }
  sleep(m) { this.m = null; this.a.sim.mobs.delete(m.id); this.out('uyudu', { p: [m.x, m.y, m.z] }); this.a.say('Kor Bekçi yeniden uykuya daldı, çağrı taşı geri döndü.'); const q = { i: IT.KORTAS, n: 1 }; if (this.a.P.has(this.kim)) this.a.motor.out({ t: 'give', l: [q] }, this.kim); else this.a.motor.drop(q, SUNAK[0], SUNAK[1] + 1.5, SUNAK[2] + 1.5); }
  arrows(m) { for (const e of [...this.a.motor.ents.values()]) { if (e.k !== 'a' || !e.by || e.gec) continue; const c = [e.x, e.y, e.z], s = this.a.P.get(e.by)?.s, o = e.on || (s ? [s[0], s[1] + 1.3, s[2]] : c); e.on = c; if (e.stuck) e.gec = 1; const dx = c[0] - o[0], dz = c[2] - o[2], L = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((m.x - o[0]) * dx + (m.z - o[2]) * dz) / L)), y = o[1] + (c[1] - o[1]) * k; if (Math.hypot(o[0] + dx * k - m.x, o[2] + dz * k - m.z) > 1.05 || y < m.y || y > m.y + 3.3) continue; const p = this.a.P.get(e.by); this.a.motor.kill(e); this.a.motor.strike(m, e.d, p || { s: o }, 0); if (!this.m) return; } }
  // bir vuruşu yerde göster, sonra uygula
  warn(m, k, l, t) { m.at = { k, l, t }; m.sp = 0; this.out('isaret', { l: l.map(q => q.map(r2)), s: t, v: k }); }
  floor(x, z) { const s = this.a.sim; for (let y = this.orta[1] + 5; y >= this.orta[1] - 6; y--) if (s.solid(x, y - 1, z) && !s.solid(x, y, z)) return y; return this.orta[1]; }
  step(dt, players) {
    if (this.bekle > 0 && (this.bekle -= dt) <= 0) this.wakeUp(players); const m = this.m; if (!m) return null; const T = this.targets(players), sim = this.a.sim; m.hurt = Math.max(0, m.hurt - dt); this.arrows(m); if (!this.m) return null;
    if (!T.length) { m.bos += dt; if (m.bos > 30) { this.sleep(m); return null; } } else m.bos = 0; if ((this.ct = (this.ct || 0) + dt) > .2 && this.son !== m.hp) { this.ct = 0; this.son = m.hp; this.out('can', { hp: Math.max(0, Math.round(m.hp)), max: m.max, id: m.id }); }
    if (m.dog > 0) m.dog -= dt; else if (m.at) { m.at.t -= dt; if (m.at.t <= 0) { const { l, k } = m.at; m.at = null; m.cd = (m.hp < m.max / 2 ? 1.7 : 2.6) + Math.random(); this.out('vur', { l: l.map(q => q.map(r2)), v: k }); for (const p of T) { const q = l.find(q => Math.hypot(p.s[0] - q[0], p.s[2] - q[2]) < q[3] && Math.abs(p.s[1] - q[1]) < 1.6); if (q) this.a.motor.out({ t: 'hurt', d: k === 'yer' ? 5 : 4, p: [q[0], q[1], q[2]] }, p.id); } } }
    else if (T.length) {
      let g = T[0], gd = 1e9; for (const p of T) { const d = Math.hypot(p.s[0] - m.x, p.s[2] - m.z); if (d < gd) { gd = d; g = p; } } const face = Math.atan2(-(g.s[0] - m.x), -(g.s[2] - m.z)); m.yaw = face; m.cd -= dt; m.sp = 0;
      if (m.cd <= 0) { m.n++; if (gd < 5.5 && m.n % 2) this.warn(m, 'yer', [[m.x, m.y, m.z, 4.6]], 1.8); else { const l = [], add = (x, z, r) => l.push([x, this.floor(x, z), z, r]); for (const p of T) { add(p.s[0], p.s[2], 1.9); for (let i = 0; i < (m.hp < m.max / 2 ? 3 : 1); i++) add(p.s[0] + (Math.random() - .5) * 9, p.s[2] + (Math.random() - .5) * 9, 1.6); } this.warn(m, 'kor', l.slice(0, 16), 1.6); } }
      else if (gd > 2.6) { const x = m.x - Math.sin(face) * HIZ * dt, z = m.z - Math.cos(face) * HIZ * dt, y = sim.stand(x, m.y, z), ic = Math.hypot(x - this.orta[0], z - this.orta[2]); if (y !== null && !sim.solid(x, y + 2, z) && (ic < ALAN || ic < Math.hypot(m.x - this.orta[0], m.z - this.orta[2]))) { m.x = x; m.z = z; m.y = y; m.sp = HIZ; } }
    } else m.sp = 0;
    return [m.id, 'bekci', r2(m.x), r2(m.y), r2(m.z), r2(m.yaw), m.sp, (m.hurt > 0 ? 1 : 0) | (m.at || m.dog > 0 ? 64 : 0)];
  }
}
