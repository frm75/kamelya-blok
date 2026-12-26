// Akan su ve lav (sunucu). Kaynak: kalıcı WATER / LAVA. Akan hücreler yalnız bellekte tutulur, kayda girmez;
// kayıtta sadece akıtan kaynakların listesi (st.akis) durur ve açılışta akıntı yeniden kurulur.
// Harita göllerinin hepsi kaynaktır; yanlarında bir blok değişmedikçe hiç hesaplanmazlar.
import { W, H, HO, B, KIND, SOLID, SUP, D6, SVI, LVL, AKAN } from './public/js/blocks.js'; import { akisYonu, icinde } from './public/js/su-yuzey.js';
import { drops } from './public/js/items.js';
const WW = W * W, idx = (x, y, z) => x + z * W + y * WW, YAN = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// sıvı ailesi: kaynak, 1. seviye akan, düşen, en uzak seviye
const AILE = [null, { src: B.WATER, ilk: B.SU1, dus: B.SUD, max: 7, say: 700 }, { src: B.LAVA, ilk: B.LAV1, dus: B.LAVD, max: 3, say: 300 }];
const yikar = b => !!SUP[b] || KIND[b] === 4 && b !== B.LADDER, gecer = b => !b || AKAN[b] || yikar(b);
const ENCOK = 40000;
export class Sivi {
  constructor(motor) {
    this.m = motor; this.st = motor.st; this.F = new Map(); this.q = [null, new Set(), new Set()]; this.t = [0, 0, 0]; this.gordu = new Set(); this.st.akis ||= {};
    const sim = motor.sim, eski = sim.get.bind(sim), F = this.F; // akan hücre, haritanın ve kaydın üstünde görünür
    sim.get = (x, y, z) => { if (F.size) { const f = F.get(Math.floor(x) + Math.floor(z) * W + Math.floor(y) * WW); if (f !== undefined && x >= 0 && z >= 0 && x < W && z < W) return f; } return eski(x, y, z); };
    for (const k in this.st.akis) { const p = this.xyz(+k); if (SVI[this.get(...p)] && !AKAN[this.get(...p)]) this.uyan(...p); else delete this.st.akis[k]; }
    this.sus = true; for (let i = 0; i < 400 && (this.q[1].size || this.q[2].size); i++) { this.adim(1); if (i % 3 === 0) this.adim(2); } this.sus = false;
  }
  xyz(i) { const y = Math.floor(i / WW), r = i - y * WW; return [r % W, y, Math.floor(r / W)]; }
  get(x, y, z) { return this.m.sim.get(x, y, z); }
  ekle(x, y, z) { if (x < 0 || z < 0 || x >= W || z >= W || y < 1 || y >= H) return; const i = idx(x, y, z); this.q[1].add(i); this.q[2].add(i); }
  // hücre, altı komşusu ve bir üst kattaki yanları yeniden hesaplanacak
  uyan(x, y, z) { this.ekle(x, y, z); for (const [a, b, c] of D6) this.ekle(x + a, y + b, z + c); for (const [a, c] of YAN) this.ekle(x + a, y + 1, z + c); }
  // dünyada bir blok değişti (oyuncu, piston, patlama...)
  touch(x, y, z, old, id) {
    const i = idx(x, y, z); if (this.F.has(i) && this.F.get(i) !== id) this.F.delete(i); if (!SVI[id] || AKAN[id]) delete this.st.akis[i];
    if (old === id) return; if (SVI[old] || SVI[id] || D6.some(([a, b, c]) => SVI[this.get(x + a, y + b, z + c)])) this.uyan(x, y, z);
  }
  // bu hücrede hangi akan sıvı olmalı (0: hiç)
  hedef(x, y, z, f) {
    const A = AILE[f]; if (SVI[this.get(x, y + 1, z)] === f) return A.dus; let en = 99, kay = 0;
    for (const [a, c] of YAN) { const n = this.get(x + a, y, z + c); if (SVI[n] !== f) continue; if (!AKAN[n]) { kay++; en = 0; continue; } const u = this.get(x + a, y - 1, z + c); if (gecer(u) || SVI[u] === f) continue; en = Math.min(en, LVL[n] === 8 ? 0 : LVL[n]); }
    if (f === 1 && kay > 1) { const u = this.get(x, y - 1, z); if (SOLID[u] || u === B.WATER) return B.WATER; } // iki kaynağın arası dolar
    return en + 1 > A.max ? 0 : A.ilk + en;
  }
  adim(f) {
    const Q = this.q[f], l = []; let n = AILE[f].say; const is = []; for (const i of Q) { is.push(i); if (--n <= 0) break; } for (const i of is) Q.delete(i);
    const yaz = []; for (const i of is) { // önce hepsini hesapla, sonra birlikte yaz: yayılma her yöne eşit
      const [x, y, z] = this.xyz(i), b = this.get(x, y, z);
      if (SVI[b] === 2) { if (D6.some(([a, c, e]) => SVI[this.get(x + a, y + c, z + e)] === 1)) { this.don(x, y, z, b); continue; } if (f === 1) continue; }
      if (!gecer(b) || SVI[b] && SVI[b] !== f || f === 1 && y >= HO) continue; const w = this.hedef(x, y, z, f); if (w === b || !w && !AKAN[b] || w && this.m.arsa?.disaridan(x, y, z, f)) continue; yaz.push([x, y, z, i, b, w]);
    }
    for (const [x, y, z, i, b, w] of yaz) {
      if (w && !AKAN[b] && this.F.size >= ENCOK) continue;
      if (b && !AKAN[b]) { this.st.edits[i] = 0; this.m.mark(); if (b !== B.FIRE) for (const [it, k] of drops(b, 0)) this.m.drop({ i: it, n: k }, x + .5, y + .4, z + .5); delete this.st.crops?.[i]; this.m.touch(x, y, z, b, 0); }
      if (w === B.WATER) { this.F.delete(i); this.st.edits[i] = w; this.m.mark(); } else if (w) { this.F.set(i, w); this.not(x, y, z, f); } else this.F.delete(i);
      l.push([x, y, z, w]); this.uyan(x, y, z);
    }
    if (l.length && !this.sus) this.m.out({ t: 'b', l, by: 0, q: 1 });
  }
  // bu akıntıyı besleyen kaynakları kayda not et
  not(x, y, z, f) { const s = AILE[f].src; for (const [a, b, c] of D6) if (b >= 0 && this.get(x + a, y + b, z + c) === s) { const i = idx(x + a, y + b, z + c); if (!this.st.akis[i]) { this.st.akis[i] = 1; this.m.mark(); } } }
  // lav suya değdi: kaynak obsidyen, akan kırık taş olur
  don(x, y, z, b) { this.F.delete(idx(x, y, z)); this.m.put([[x, y, z, b === B.LAVA ? B.OBSIDIAN : B.COBBLE]]); this.m.out({ t: 'fizz', p: [x, y, z] }); }
  // akıntı yönü [x, z] ya da null
  yon(x, y, z) { return akisYonu(this.al ||= (a, b, c) => this.get(a, b, c), x, y, z); }
  icinde(e) { return icinde(this.al ||= (a, b, c) => this.get(a, b, c), e.x, e.y + .1, e.z); }
  // yerdeki eşyayı sürükle
  it(e, dt) { if (e.k !== 'i' || !this.F.size || SVI[this.get(e.x, e.y + .1, e.z)] !== 1) return; const d = this.yon(e.x, e.y + .1, e.z); if (!d) return; const k = 1 - Math.exp(-4 * dt); e.vx += (d[0] * 1.7 - e.vx) * k; e.vz += (d[1] * 1.7 - e.vz) * k; e.rest = false; if ((e.sut = (e.sut || 0) + dt) > .4) { e.sut = 0; this.m.tell(e); } }
  tick(dt) {
    const P = this.m.players(); for (const p of P) if (!this.gordu.has(p.id)) { this.gordu.add(p.id); this.m.out({ t: 'akis', l: [...this.F].flat() }, p.id); } if (this.gordu.size > P.length) this.gordu = new Set(P.map(p => p.id));
    for (const f of [1, 2]) { this.t[f] += dt; if (this.t[f] < (f === 1 ? .245 : .795)) continue; this.t[f] = 0; if (this.q[f].size) this.adim(f); }
  }
}
