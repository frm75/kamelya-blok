// Sunucu tarafı canlılar, ekinler: herkes aynı hayvanı ve zombiyi görür
import fs from 'fs'; import zlib from 'zlib';
import { W, HO, H, ND, CS, SH, NC, NS, B, BLOCKS, SOLID, KIND } from './public/js/blocks.js'; import { MOBS, isNight } from './public/js/items.js';
export class Sim {
  constructor(file, edits) { const b = zlib.gunzipSync(fs.readFileSync(file)); this.ty = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + NC * NC * NS * 2)); this.off = new Int32Array(this.ty.length); this.b = b; let o = this.ty.length * 2; for (let i = 0; i < this.ty.length; i++) if (this.ty[i] === 65535) { this.off[i] = o; o += CS * CS * SH; } this.e = edits; this.mobs = new Map(); this.id = 1; }
  get(x, y, z) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if (y < 0) return B.BEDROCK; if (y >= H || x < 0 || z < 0 || x >= W || z >= W) return 0; const e = this.e[x + z * W + y * W * W]; if (e !== undefined) return e; const k = ((z >> 5) * NC + (x >> 5)) * NS + (y >> 4), t = this.ty[k]; return t === 65535 ? this.b[this.off[k] + (x & 31) + ((z & 31) + (y & 15) * CS) * CS] : t; }
  solid(x, y, z) { return SOLID[this.get(x, y, z)]; }
  stand(x, y, z) { for (let k = 1; k >= -3; k--) { const Y = Math.floor(y + .01) + k; if (this.solid(x, Y - 1, z) && !this.solid(x, Y, z) && !this.solid(x, Y + 1, z)) { if (this.get(x, Y, z) === B.LAVA || this.get(x, Y, z) === B.FIRE) continue; if (k === 1 && this.solid(x, y + 2, z)) continue; if (KIND[this.get(x, Y - 1, z)] === 7) continue; return Y; } } return null; }
  top(x, z) { for (let y = HO - 1; y > 0; y--) if (this.solid(x, y, z)) return y + 1; return null; }
  spawn(k, x, y, z) { const m = { id: this.id++, k, x, y, z, yaw: Math.random() * 6.28, hp: MOBS[k].hp, t: 0, go: 0, kx: 0, kz: 0, hurt: 0, cd: 1, sp: 0, xp: MOBS[k].xp || 2 }; this.mobs.set(m.id, m); return m; }
  populate(pasture) { this.past = pasture; const n = [...this.mobs.values()].filter(m => !MOBS[m.k].bad).length; for (let i = n; i < 34; i++) { const p = pasture[Math.random() * pasture.length | 0], y = this.stand(p[0], p[1], p[2]); if (y !== null) this.spawn(['sheep', 'sheep', 'cow', 'chicken', 'chicken', 'dog'][Math.random() * 6 | 0], p[0], y, p[2]); } }
  dropsOf(m) { return MOBS[m.k].drop; }
  // iki nokta arasında duvar yok mu
  sees(m, p) { const x = p.s[0] - m.x, y = p.s[1] + 1 - m.y - 1.3, z = p.s[2] - m.z, n = Math.ceil(Math.hypot(x, y, z) * 2); for (let i = 1; i < n; i++) if (this.solid(m.x + x * i / n, m.y + 1.3 + y * i / n, m.z + z * i / n)) return false; return true; }
  spawnBad(p) {
    const a = Math.random() * 6.28, nether = p.s[1] >= HO, r = (nether ? 12 : 18) + Math.random() * 16, x = p.s[0] + Math.cos(a) * r, z = p.s[2] + Math.sin(a) * r; if (x < 4 || z < 4 || x > W - 4 || z > W - 4) return;
    if (nether) { if (x < ND.x0 + 3 || z < ND.z0 + 3 || x > ND.x1 - 3 || z > ND.z1 - 3) return; for (const o of [0, 4, -4, 8, -8]) { const y = this.stand(x, p.s[1] + o, z); if (y === null || y < HO + 2) continue; const f = this.fort, by = f && Math.hypot(x - f[0], z - f[2]) < 50, k = Math.random() < (by ? .6 : .12) ? 'alevli' : by && Math.random() < .3 ? 'iskelet' : 'altd'; return this.spawn(k, x, y, z); } return; }
    const y = this.top(x, z); if (y && Math.abs(y - p.s[1]) < 9 && [B.GRASS, B.DIRT, B.PAVE, B.PAVE_RED, B.ASPHALT, B.SAND, B.CONCRETE].includes(this.get(x, y - 1, z))) this.spawn(Math.random() < .5 ? 'zombie' : Math.random() < .5 ? 'iskelet' : 'fitil', x, y, z);
  }
  tick(dt, players, phase, mon, motor) { // players: [{id,s,surv,name}]
    const out = motor.out, night = isNight(phase), P = players.filter(p => p.s), dim = y => y >= HO ? 1 : 0, bad = [0, 0], surv = P.filter(p => p.surv && !(p.s[5] & 128)), ns = [0, 0];
    for (const m of this.mobs.values()) if (MOBS[m.k].bad) bad[dim(m.y)]++; for (const p of surv) ns[dim(p.s[1])]++;
    if (mon) for (const p of surv) { const d = dim(p.s[1]); if ((night || d) && bad[d] < Math.min(d ? 14 : 10, ns[d] * (d ? 5 : 3)) && Math.random() < dt * .22) this.spawnBad(p); }
    const near = [];
    for (const m of [...this.mobs.values()]) {
      if (!this.mobs.has(m.id)) continue; const K = MOBS[m.k], md = dim(m.y); let pd = 1e9; for (const p of P) if (dim(p.s[1]) === md) pd = Math.min(pd, Math.hypot(p.s[0] - m.x, p.s[2] - m.z));
      if (K.bad && (!md && !night || !mon || pd > 80)) { this.mobs.delete(m.id); if (pd < 80) out({ t: 'poof', p: [m.x, m.y, m.z] }); continue; } if (pd > 95) continue; near.push(m);
      if (m.burn > 0 && !K.nether) { m.burn -= dt; if ((m.bt = (m.bt || 0) + dt) > 1) { m.bt = 0; m.hp -= 1; m.hurt = .3; if (m.hp <= 0) { this.mobs.delete(m.id); motor.died(m, null); continue; } } }
      m.t -= dt; m.hurt = Math.max(0, m.hurt - dt); m.cd -= dt; let sp = 0;
      if (K.bad) {
        let tg = null, td = 24; for (const p of surv) { if (dim(p.s[1]) !== md) continue; const d = Math.hypot(p.s[0] - m.x, p.s[2] - m.z); if (d < (p.s[5] & 256 ? 3.5 : td) && Math.abs(p.s[1] - m.y) < 9) { td = d; tg = p; } } if (m.k === 'altd' && !(m.ang > 0)) tg = null; if (m.ang > 0) m.ang -= dt;
        if (tg) {
          m.yaw = Math.atan2(-(tg.s[0] - m.x), -(tg.s[2] - m.z)); const face = m.yaw; m.yaw += m.det || 0; const dy = tg.s[1] - m.y;
          if (m.k === 'fitil') { sp = td > 1.6 && !(m.fuse > 0) ? 2.7 : 0; if (td < 2.6 && Math.abs(dy) < 2.5) m.fuse = (m.fuse || 0) + dt; else if (m.fuse > 0) { m.fuse -= dt * (td > 4.5 ? 2 : -.6); if (m.fuse < 0) m.fuse = 0; } if (m.fuse > 1.5) { this.mobs.delete(m.id); near.pop(); motor.boom(m.x, m.y + .6, m.z, 2.8); continue; } }
          else if (m.k === 'iskelet') { const see = this.sees(m, tg); sp = td > 11 || !see ? 2.2 : td < 5 ? -1.8 : 0; if (sp <= 0) m.yaw = face; if (see && m.cd <= 0 && td < 18) { m.cd = 1.9 + Math.random(); const t = td / 19 + .01, e = .7; motor.shoot('a', [m.x - Math.sin(face) * .5, m.y + 1.4, m.z - Math.cos(face) * .5], [(tg.s[0] - m.x) / t + (Math.random() - .5) * e * 2, (dy - .2) / t + 6 * t, (tg.s[2] - m.z) / t + (Math.random() - .5) * e * 2]); } }
          else if (m.k === 'alevli') { const see = this.sees(m, tg); sp = td > 9 ? 2.4 : 0; if (see && m.cd <= 0 && td < 20) { m.n = (m.n || 0) + 1; m.cd = m.n % 3 ? .35 : 3.5; const L = Math.hypot(td, dy) || 1; motor.shoot('f', [m.x - Math.sin(face) * .7, m.y + 1.2, m.z - Math.cos(face) * .7], [(tg.s[0] - m.x) / L * 12 + (Math.random() - .5), (dy - .2) / L * 12, (tg.s[2] - m.z) / L * 12 + (Math.random() - .5)]); } }
          else { sp = td > 1.25 ? m.k === 'altd' ? 3 : 2.3 : 0; if (td < 1.75 && Math.abs(dy) < 1.8 && m.cd <= 0) { m.cd = 1.2; out({ t: 'hurt', d: m.k === 'altd' ? 5 : 3, p: [m.x, m.y, m.z] }, tg.id); } }
        } else { sp = this.wander(m, 1); m.fuse = 0; }
      }
      else if (m.own) { const o = P.find(p => p.name === m.own); if (o && dim(o.s[1]) === md) { const d = Math.hypot(o.s[0] - m.x, o.s[2] - m.z); let tx = o.s[0], tz = o.s[2]; sp = d > 3 ? Math.min(8, 2 + d * .7) : 0; for (const q of this.mobs.values()) if (MOBS[q.k].bad && q.k !== 'fitil' && q.k !== 'alevli' && Math.abs(q.y - m.y) < 4) { const e = Math.hypot(q.x - m.x, q.z - m.z); if (e < 9 && d < 14) { tx = q.x; tz = q.z; sp = e > 1 ? 6 : 0; if (e < 1.5 && m.cd <= 0) { m.cd = .8; q.hp -= 4; q.hurt = .3; if (q.hp <= 0) { this.mobs.delete(q.id); motor.died(q, o); } } break; } } if (sp) m.yaw = Math.atan2(-(tx - m.x), -(tz - m.z)) + (m.det || 0); if (d > 34 && d < 90) { const y = this.stand(o.s[0] + 1, o.s[1], o.s[2] + 1); if (y !== null) { m.x = o.s[0] + 1; m.z = o.s[2] + 1; m.y = y; } } } }
      else sp = m.scare > 0 ? 4.5 : this.wander(m, m.k === 'chicken' ? 1 : 1.2); if (m.scare > 0) m.scare -= dt;
      const vx = -Math.sin(m.yaw) * sp + m.kx, vz = -Math.cos(m.yaw) * sp + m.kz; m.kx *= Math.exp(-6 * dt); m.kz *= Math.exp(-6 * dt); const x = m.x + vx * dt, Z = m.z + vz * dt, inW = x > 3 && Z > 3 && x < W - 3 && Z < W - 3;
      if (m.k === 'alevli') { m.fl = (m.fl || Math.random() * 6) + dt; const free = (a, b, c) => !this.solid(a, b, c) && !this.solid(a, b + 1.4, c); if (inW && free(x, m.y, Z)) { m.x = x; m.z = Z; } else m.yaw += 1.5; let g = 0; while (g < 5 && !this.solid(m.x, m.y - g - .1, m.z)) g++; const ny = m.y + ((g > 3 ? -1 : g < 2 ? 1 : 0) + Math.sin(m.fl * 2) * .6) * dt; if (free(m.x, ny, m.z) && ny > HO + 2) m.y = ny; m.sp = sp; continue; }
      let y = inW ? this.stand(x, m.y, Z) : null; if (y !== null && !K.bad && m.k !== 'dog' && BLOCKS[this.get(x, y - 1, Z)].key === 'ASPHALT') y = null;
      if (y === null) { if (sp) { m.det = (Math.random() < .5 ? 1 : -1) * (.7 + Math.random()); m.detT = .7; m.yaw += m.det; } sp = 0; if (!this.solid(m.x, m.y - .1, m.z) && !this.solid(m.x, m.y - 1, m.z)) { const q = this.stand(m.x, m.y - 3, m.z); if (q !== null) m.y = q; else if (m.y > (md ? HO + 2 : 2)) m.y -= 3; } } else { m.x = x; m.z = Z; m.y = y; } if (m.detT > 0) { m.detT -= dt; if (m.detT <= 0) m.det = 0; } m.sp = sp;
    }
    return near.map(m => [m.id, m.k, +m.x.toFixed(2), +m.y.toFixed(2), +m.z.toFixed(2), +m.yaw.toFixed(2), Math.abs(m.sp), (m.hurt > 0 ? 1 : 0) | (m.own ? 2 : 0) | (m.fuse > 0 ? 4 : 0) | (m.burn > 0 ? 8 : 0)]);
  }
  wander(m, v) { if (m.t <= 0) { m.t = 2 + Math.random() * 5; m.go = Math.random() < .55; if (m.go) m.yaw += (Math.random() - .5) * 2.6; } return m.go ? v : 0; }
  hit(m, d, p) { const L = Math.hypot(m.x - p.s[0], m.z - p.s[2]) || 1; m.hp -= d; m.hurt = .35; const f = 7 * (m.push || 1); m.push = 1; m.kx = (m.x - p.s[0]) / L * f; m.kz = (m.z - p.s[2]) / L * f; m.scare = 4; m.ang = 25; if (m.k === 'altd') for (const q of this.mobs.values()) if (q.k === 'altd' && Math.hypot(q.x - m.x, q.z - m.z) < 12) q.ang = 25; m.yaw = Math.atan2(-(m.x - p.s[0]), -(m.z - p.s[2])); if (m.hp <= 0) { this.mobs.delete(m.id); return true; } return false; }
  tree(x, y, z) { const l = [], h = 4 + Math.random() * 3 | 0, bl = Math.random() < .3 ? B.BLOSSOM : B.LEAVES; for (let b = -2; b <= 2; b++) for (let c = -3; c <= 3; c++) for (let a = -3; a <= 3; a++) if (Math.hypot(a, b * 1.25, c) < 2.7 && !this.get(x + a, y + h + b, z + c)) l.push([x + a, y + h + b, z + c, bl]); const s = new Map(l.map(e => [e.slice(0, 3).join(), e])); for (let k = 0; k <= h; k++) { const q = this.get(x, y + k, z); if (k && q && KIND[q] !== 4 && KIND[q] !== 2) break; s.set([x, y + k, z].join(), [x, y + k, z, B.LOG]); } return [...s.values()].filter(e => e[0] >= 0 && e[2] >= 0 && e[0] < W && e[2] < W && e[1] < H); }
}
