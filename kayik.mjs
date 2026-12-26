// Kayıklar (sunucu): konur, binilir (sürücü + bir yolcu), kırılınca eşya olur. Kalıcı liste: st.kayik = [[x, y, z, açı], ...]
import { W, HO, SOLID, SVI } from './public/js/blocks.js'; import { IT } from './public/js/items.js'; import { akisYonu, yuzey } from './public/js/su-yuzey.js';
const num = v => typeof v === 'number' && Number.isFinite(v), r = v => Math.round(v * 100) / 100, ENCOK = 60;
export class Kayiklar {
  constructor(motor) { this.m = motor; this.st = motor.st; this.K = new Map(); this.no = 1; this.gordu = new Set(); this.get = (x, y, z) => motor.sim.get(x, y, z); for (const q of Array.isArray(this.st.kayik) ? this.st.kayik.slice(0, ENCOK) : []) if (Array.isArray(q) && q.length === 4 && q.every(num)) this.ekle(...q); }
  bos(x, y, z) { for (const a of [-.64, 0, .64]) for (const c of [-.64, 0, .64]) if (SOLID[this.get(x + a, y + .35, z + c)]) return false; return true; }
  // kıyıya çok yakınsa suya doğru kaydır
  yer(x, y, z) { for (let R = 0; R < 1.5; R += .2) for (let i = 0; i < (R ? 12 : 1); i++) { const X = x + Math.cos(i * .5236) * R, Z = z + Math.sin(i * .5236) * R; if (SVI[this.get(X, y, Z)] === 1 && this.bos(X, y, Z)) return [X, Z]; } return null; }
  ekle(x, y, z, a) { const k = { id: this.no++, x, y, z, a, vy: 0, bin: [0, 0], d: true }; this.K.set(k.id, k); return k; }
  yaz() { this.st.kayik = [...this.K.values()].map(k => [r(k.x), r(k.y), r(k.z), r(k.a)]); this.m.mark(); }
  satir(k) { return [k.id, r(k.x), r(k.y), r(k.z), r(k.a), ...k.bin]; }
  in(pid) { for (const k of this.K.values()) for (const s of [0, 1]) if (k.bin[s] === pid) { k.bin[s] = 0; k.d = true; this.yaz(); } }
  // oyuncudan gelen mesaj; bizimse true
  mesaj(m, p) {
    if (!p?.s || typeof m.t !== 'string') return false; const yakin = k => Math.hypot(k.x - p.s[0], k.y - p.s[1], k.z - p.s[2]) < 8, k = this.K.get(m.id);
    if (m.t === 'kko') { const q = m.p; if (!Array.isArray(q) || q.length !== 3 || !q.every(num) || !num(m.a)) return true; const y = q[1] < HO && Math.hypot(q[0] - p.s[0], q[1] - p.s[1], q[2] - p.s[2]) < 9 && this.K.size < ENCOK ? yuzey(this.get, q[0], q[1], q[2])  : null, yr = y === null ? null : this.yer(q[0], y - .28, q[2]); if (!yr) { if (m.v) this.m.out({ t: 'give', l: [{ i: IT.KAYIK, n: 1 }] }, p.id); return true; } this.ekle(yr[0], y - .28, yr[1], m.a); this.yaz(); return true; }
    if (m.t === 'kbin') { if (k && yakin(k)) { this.in(p.id); const s = k.bin.indexOf(0); if (s >= 0) { k.bin[s] = p.id; k.d = true; } } return true; }
    if (m.t === 'kin') { this.in(p.id); return true; }
    if (m.t === 'kkir') { if (k && yakin(k) && !k.bin[0] && !k.bin[1]) { this.K.delete(k.id); this.m.out({ t: 'kyx', id: k.id }); this.m.drop({ i: IT.KAYIK, n: 1 }, k.x, k.y + .5, k.z); this.yaz(); } return true; }
    if (m.t === 'kyol') { if (k && k.bin[0] === p.id && Array.isArray(m.s) && m.s.length === 4 && m.s.every(num) && Math.hypot(m.s[0] - k.x, m.s[2] - k.z) < 12) { [k.x, k.y, k.z, k.a] = m.s; k.vy = 0; k.d = true; } return true; }
    return false;
  }
  tick(dt) {
    const P = this.m.players(), l = []; for (const p of P) if (!this.gordu.has(p.id)) { this.gordu.add(p.id); this.m.out({ t: 'kyk', yeni: 1, l: [...this.K.values()].map(k => this.satir(k)) }, p.id); } if (this.gordu.size > P.length) this.gordu = new Set(P.map(p => p.id));
    for (const k of this.K.values()) {
      for (const s of [0, 1]) if (k.bin[s] && !P.some(p => p.id === k.bin[s])) { k.bin[s] = 0; k.d = true; this.yaz(); }
      if (!k.bin[0]) { // boş kayık: yüzer, akıntıyla sürüklenir, su yoksa düşer
        const u = yuzey(this.get, k.x, k.y + .3, k.z), y0 = k.y; if (u !== null) { k.vy = 0; const h = u - .28 - k.y; if (Math.abs(h) > .01) k.y += h * Math.min(1, dt * 5); const d = akisYonu(this.get, k.x, k.y + .2, k.z); if (d) { const x = k.x + d[0] * 1.3 * dt, z = k.z + d[1] * 1.3 * dt, dolu = !this.bos(x, k.y, z); if (!dolu && x > 2 && z > 2 && x < W - 2 && z < W - 2) { k.x = x; k.z = z; k.d = true; } } }
        else if (!SOLID[this.get(k.x, k.y - .02, k.z)]) { k.vy = Math.max(-20, k.vy - 20 * dt); let n = Math.ceil(-k.vy * dt / .4); const s = k.vy * dt / n; for (; n > 0; n--) { if (SOLID[this.get(k.x, k.y + s, k.z)]) { k.y = Math.floor(k.y + s) + 1.001; k.vy = 0; break; } k.y += s; } } if (Math.abs(k.y - y0) > .004) k.d = true;
        if (k.y < 1) { this.K.delete(k.id); this.m.out({ t: 'kyx', id: k.id }); continue; }
      }
      if (k.d) { k.d = false; k.kay = true; l.push(this.satir(k)); }
    }
    if (l.length) this.m.out({ t: 'kyk', l }); this.kt = (this.kt || 0) + dt; if (this.kt > 5) { this.kt = 0; let v = false; for (const k of this.K.values()) if (k.kay) { v = true; k.kay = false; } if (v) this.yaz(); }
  }
}
