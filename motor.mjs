// Sunucu tarafı dünya motoru: kızıltaş, piston, TNT, yerdeki eşyalar, oklar, fırın, iksir kazanı, geçitler, sıvılar.
import { blokMu, W, H, HO, ND, B, BLOCKS, KIND, SOLID, OPAQUE, RS, SUP, TAM, askili, D6 } from './public/js/blocks.js';
import { IT, ITEMS, MOBS, SMELT, fuelOf, brew, drops, maxOf, valid, cleanE } from './public/js/items.js';
import { KOK } from './public/js/blocks.js'; import { Sivi } from './sivi.mjs'; import { Kayiklar } from './kayik.mjs';
const WW = W * W, idx = (x, y, z) => x + z * W + y * WW, xyz = i => { const y = Math.floor(i / WW), r = i - y * WW; return [r % W, y, Math.floor(r / W)]; };
const H4 = [0, 1, 4, 5], isDust = b => b === B.DUST0 || b === B.DUST1, isRep = b => b >= B.REP00 && b <= B.REP13;
const NOMOVE = new Set(['BEDROCK', 'BARRIER', 'OBSIDIAN', 'CHEST', 'FURNACE', 'FURN_ON', 'BREW', 'ENCH', 'PORTAL_X', 'PORTAL_Z', 'BED_HEAD', 'BED_FOOT', 'DOOR_X', 'DOOR_XO', 'DOOR_Z', 'DOOR_ZO', 'LIFT'].map(k => B[k]));
export const cleanS = q => { if (!q || !valid(q.i)) return null; const n = Math.min(maxOf(q.i), Math.floor(+q.n)), u = ITEMS[q.i]?.dur, e = cleanE(q.e); return n > 0 ? { i: q.i, n, ...(u ? { d: Number.isFinite(q.d) ? Math.max(1, Math.min(u, q.d)) : u } : {}), ...(e ? { e } : {}) } : null; };
const same = (a, b) => a.i === b.i && a.d === undefined && b.d === undefined && JSON.stringify(a.e || 0) === JSON.stringify(b.e || 0);
export class Motor {
  // out(mesaj, oyuncuKimliği?) ; players() -> [{id,s,surv,name}] ; mark(): kaydedilecek değişiklik var
  constructor(sim, st, out, players, mark) { this.sim = sim; this.st = st; this.out = out; this.players = players; this.mark = mark; this.lvl = new Map(); this.q = new Set(); this.later = []; this.t = 0; this.ents = new Map(); this.eid = 1; this.plates = new Map(); this.fires = new Map(); this.busy = new Map(); st.mach ||= {}; st.note ||= {}; st.gates ||= []; for (const k in st.edits) { const b = st.edits[k]; if (RS[b]) this.q.add(+k); if (b === B.BTN1) this.plan(1.2, +k, B.BTN0, b); else if (b === B.PLATE1) this.plates.set(+k, 1); else if (b === B.FIRE) this.fires.set(+k, 8); } }
  get kayik() { return this._kayik ||= new Kayiklar(this); }
  get sivi() { return this._sivi ||= new Sivi(this); }
  get(x, y, z) { return this.sim.get(x, y, z); }
  // yerde kalan eşyalar kayda girer, sunucu yeniden açılınca geri gelir
  dump() { return [...this.ents.values()].filter(e => e.k === 'i').map(e => [e.q, ...[e.x, e.y, e.z, e.t].map(v => Math.round(v * 100) / 100)]); }
  restore(l) { if (Array.isArray(l)) for (const r of l.slice(0, 500)) { const q = Array.isArray(r) && r.slice(1, 5).every(Number.isFinite) && r.length > 4 && cleanS(r[0]); if (q) this.add({ k: 'i', q, x: r[1], y: r[2], z: r[3], vx: 0, vy: 0, vz: 0, w: .6 }).t = Math.max(0, r[4]); } }
  // çantasında yer yoksa eşya yerde kalır (yoksa 3 saniyede bir alınıp geri düşerdi)
  room(p, q) { const inv = this.st.players?.[p.name]?.inv; return !Array.isArray(inv) || inv.length < 36 || inv.some((o, k) => !o ? k < 36 : o.i === q.i && !o.e && !q.e && o.n < maxOf(q.i)); }
  // değişiklikleri uygula ve herkese duyur (q: sessiz)
  put(l, extra) { l = l.filter(e => e[0] >= 0 && e[2] >= 0 && e[0] < W && e[2] < W && e[1] > 0 && e[1] < H); if (!l.length) return; const o = l.map(([x, y, z, id]) => { const old = this.get(x, y, z); this.st.edits[idx(x, y, z)] = id; return old; }); this.mark(); this.out({ t: 'b', l, by: 0, q: 1, ...extra }); l.forEach(([x, y, z, id], k) => this.touch(x, y, z, o[k], id)); }
  // patlama ya da aynı anda kırma kapının/yatağın bir yarısını bıraktıysa öbür yarısını da kaldır (eşi duran komşuya dokunmaz)
  half(x, y, z, k) { const N = k === 'door' ? [[0, 1, 0], [0, -1, 0]] : [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]; for (const [a, b, c] of N) { const X = x + a, Y = y + b, Z = z + c, q = this.get(X, Y, Z); if (BLOCKS[q][k] && !N.some(([d, e, f]) => { const o = this.get(X + d, Y + e, Z + f); return BLOCKS[o][k] && (k === 'door' || o !== q); })) this.put([[X, Y, Z, 0]]); } }
  // bir blok değişti: komşuları uyandır, dayanaksız kalanı düşür
  touch(x, y, z, old, id) {
    this.sivi.touch(x, y, z, old, id);
    if (old === id) return; const i = idx(x, y, z);
    if (old === B.CHEST) { const s = this.st.chests?.[i]; if (s) { delete this.st.chests[i]; for (const q of s) if (q) this.drop(q, x + .5, y + .5, z + .5); } this.out({ t: 'chest', gone: i }); }
    if (!id && (BLOCKS[old].door || BLOCKS[old].bed)) this.half(x, y, z, BLOCKS[old].door ? 'door' : 'bed');
    if (RS[old] || RS[id] || OPAQUE[old] !== OPAQUE[id]) this.wake(x, y, z);
    if (isDust(old) && !isDust(id)) this.lvl.delete(i);
    if (this.st.mach[i] && ![B.FURNACE, B.FURN_ON, B.BREW].includes(id)) { for (const q of this.st.mach[i].s) if (q) this.drop(q, x + .5, y + .5, z + .5); delete this.st.mach[i]; }
    if (this.st.note[i] && id !== B.NOTE) delete this.st.note[i];
    if (id === B.FIRE) this.fires.set(i, this.t + 7 + Math.random() * 4); else this.fires.delete(i);
    const up = this.get(x, y + 1, z); if (!TAM[id]) for (const [X, Y, Z] of askili((a, b, c) => this.get(a, b, c), x, y, z)) { this.put([[X, Y, Z, 0]]); this.drop({ i: B.TORCH, n: 1 }, X + .5, Y + .4, Z + .5); }
    if (SUP[up] === 1 && !SOLID[id]) { this.put([[x, y + 1, z, 0]]); if (up !== B.FIRE) for (const [a, n] of drops(up, 0)) this.drop({ i: a, n }, x + .5, y + 1.3, z + .5); }
    if (old === B.OBSIDIAN || old === B.PORTAL_X || old === B.PORTAL_Z) for (const [a, b, c] of D6) { const p = this.get(x + a, y + b, z + c); if (p === B.PORTAL_X || p === B.PORTAL_Z) this.unlight(x + a, y + b, z + c); }
    if (id === B.LAVA || id === B.WATER) { for (const [a, b, c] of D6) { const q = this.get(x + a, y + b, z + c); if (id === B.WATER && q === B.LAVA && !this.arsa?.gecmez(x, y, z, x + a, y + b, z + c)) { this.put([[x + a, y + b, z + c, B.OBSIDIAN]]); this.out({ t: 'fizz', p: [x + a, y + b, z + c] }); } else if (id === B.LAVA && q === B.WATER) { this.put([[x, y, z, B.OBSIDIAN]]); this.out({ t: 'fizz', p: [x, y, z] }); break; } } }
    if (id === B.WATER && y >= HO) { this.put([[x, y, z, 0]]); this.out({ t: 'fizz', p: [x, y, z] }); }
  }
  // ---------------- kızıltaş ----------------
  wake(x, y, z) { for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (let a = -2; a <= 2; a++) if (Math.abs(a) + Math.abs(b) + Math.abs(c) <= 3 && RS[this.get(x + a, y + b, z + c)]) this.q.add(idx(x + a, y + b, z + c)); }
  src(b) { return b === B.LEVER1 || b === B.BTN1 || b === B.PLATE1 || b === B.RT1 || b === B.RBLOCK; }
  // opak blok güçlü beslenmiş mi (üstünde kol/düğme/plaka, altında meşale, ona bakan güçlendirici)
  strong(x, y, z) { if (!OPAQUE[this.get(x, y, z)]) return false; const u = this.get(x, y + 1, z); if (u === B.LEVER1 || u === B.BTN1 || u === B.PLATE1 || this.get(x, y - 1, z) === B.RT1) return true; return this.repInto(x, y, z); }
  repInto(x, y, z) { for (const d of H4) { const [a, , c] = D6[d], b = this.get(x - a, y, z - c); if (isRep(b) && b >= B.REP10 && BLOCKS[b].dir === d) return true; } return false; }
  L(x, y, z) { return isDust(this.get(x, y, z)) ? this.lvl.get(idx(x, y, z)) || 0 : 0; }
  charged(x, y, z) { if (!OPAQUE[this.get(x, y, z)]) return false; if (this.strong(x, y, z) || this.L(x, y + 1, z) > 0) return true; return H4.some(d => this.L(x + D6[d][0], y, z + D6[d][2]) > 0); }
  // bir düzeneğe güç geliyor mu
  powered(x, y, z, skip) { for (let d = 0; d < 6; d++) { if (d === skip) continue; const [a, b, c] = D6[d], X = x + a, Y = y + b, Z = z + c, q = this.get(X, Y, Z); if (this.src(q) && !(q === B.RT1 && d === 2) || d !== 3 && this.L(X, Y, Z) > 0 || this.charged(X, Y, Z)) return true; } return this.repInto(x, y, z); }
  links(x, y, z) { const r = [], up = OPAQUE[this.get(x, y + 1, z)]; for (const d of H4) { const X = x + D6[d][0], Z = z + D6[d][2], q = this.get(X, y, Z); if (isDust(q)) r.push([X, y, Z]); if (!up && isDust(this.get(X, y + 1, Z))) r.push([X, y + 1, Z]); if (!OPAQUE[q] && isDust(this.get(X, y - 1, Z))) r.push([X, y - 1, Z]); } return r; }
  feed(x, y, z) { for (let d = 0; d < 6; d++) { const [a, b, c] = D6[d], X = x + a, Y = y + b, Z = z + c; if (this.src(this.get(X, Y, Z)) || this.strong(X, Y, Z)) return true; } return this.repInto(x, y, z); }
  net(i, seen) { // birbirine bağlı bütün tozları baştan hesapla
    const all = [i], at = new Map([[i, 0]]), L = new Map(); let f = []; seen.add(i);
    for (let k = 0; k < all.length && k < 3000; k++) { const p = xyz(all[k]); if (this.feed(...p)) { L.set(all[k], 15); f.push(all[k]); } for (const n of this.links(...p)) { const j = idx(...n); if (!at.has(j)) { at.set(j, 0); all.push(j); seen.add(j); } } }
    for (let l = 14; l > 0 && f.length; l--) { const g = []; for (const k of f) for (const n of this.links(...xyz(k))) { const j = idx(...n); if (!L.has(j)) { L.set(j, l); g.push(j); } } f = g; }
    const ch = []; for (const k of all) { const o = this.lvl.get(k) || 0, n = L.get(k) || 0, [x, y, z] = xyz(k), b = this.get(x, y, z), w = n ? B.DUST1 : B.DUST0; if (n) this.lvl.set(k, n); else this.lvl.delete(k); if (b !== w) ch.push([x, y, z, w]); if (!!o !== !!n) this.nudge.push([x, y, z]); } if (ch.length) this.quiet(ch);
  }
  quiet(l) { for (const [x, y, z, id] of l) this.st.edits[idx(x, y, z)] = id; this.mark(); this.pend.push(...l); }
  plan(dt, i, id, from) { if (this.busy.has(i)) return; this.busy.set(i, 1); this.later.push({ t: this.t + dt, i, id, from }); }
  red() {
    this.pend = []; this.nudge = []; const due = this.later.filter(l => l.t <= this.t + 1e-6); this.later = this.later.filter(l => l.t > this.t + 1e-6);
    for (const l of due) { this.busy.delete(l.i); const p = xyz(l.i), b = this.get(...p); if (b !== l.from) { if (RS[b]) this.q.add(l.i); continue; } this.quiet([[...p, l.id]]); this.nudge.push(p); this.q.add(l.i); if (l.from === B.BTN1) this.out({ t: 'snd', k: 'btn', p }); }
    for (const p of this.nudge) this.wake(...p); this.nudge = [];
    const list = [...this.q].slice(0, 1500); for (const i of list) this.q.delete(i); const seen = new Set(), acts = [];
    for (const i of list) if (isDust(this.get(...xyz(i))) && !seen.has(i)) this.net(i, seen); for (const p of this.nudge) this.wakeInto(p, list);
    for (const i of new Set(list)) {
      const [x, y, z] = xyz(i), b = this.get(x, y, z), k = BLOCKS[b]; if (!RS[b] || isDust(b)) continue;
      if (b === B.RT1 || b === B.RT0) { const w = this.charged(x, y - 1, z) ? B.RT0 : B.RT1; if (w !== b) this.plan(.1, i, w, b); }
      else if (isRep(b)) { const [a, , c] = D6[k.dir], X = x - a, Z = z - c, q = this.get(X, y, Z), on = this.src(q) || this.L(X, y, Z) > 0 || this.charged(X, y, Z) || isRep(q) && q >= B.REP10 && BLOCKS[q].dir === k.dir, w = (on ? B.REP10 : B.REP00) + (b - B.REP00) % 4; if (w !== b) this.plan(.2, i, w, b); }
      else if (b === B.RLAMP0 || b === B.RLAMP1) { const w = this.powered(x, y, z) ? B.RLAMP1 : B.RLAMP0; if (w !== b) this.quiet([[x, y, z, w]]); }
      else if (k.door) { const other = [1, -1].map(d => y + d).find(Y => BLOCKS[this.get(x, Y, z)].door), on = this.powered(x, y, z) || other !== undefined && this.powered(x, other, z), was = this.doors?.has(i); (this.doors ||= new Set()); if (on !== !!was) { on ? this.doors.add(i) : this.doors.delete(i); const open = k.door < 0; if (on !== open) { this.quiet([[x, y, z, b + (on ? 1 : -1)]]); if (other === undefined || other > y) this.out({ t: 'snd', k: 'door', p: [x, y, z] }); } } }
      else if (b === B.TNT) { if (this.powered(x, y, z)) acts.push(() => this.prime(x, y, z)); }
      else if (b === B.NOTE) { const on = this.powered(x, y, z), was = this.notes?.has(i); (this.notes ||= new Set()); if (on && !was) { this.notes.add(i); this.ring(x, y, z); } else if (!on) this.notes.delete(i); }
      else if (k.piston) { const on = this.powered(x, y, z, k.dir); if (on !== !!k.ext) acts.push(() => this.piston(x, y, z, on)); }
    }
    if (this.pend.length) { const m = new Map(this.pend.map(e => [idx(e[0], e[1], e[2]), e])); this.out({ t: 'b', l: [...m.values()], by: 0, q: 1 }); } this.pend = []; for (const f of acts) f();
  }
  wakeInto([x, y, z], list) { for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (let a = -2; a <= 2; a++) { const q = this.get(x + a, y + b, z + c); if (RS[q] && !isDust(q)) list.push(idx(x + a, y + b, z + c)); } }
  ring(x, y, z) { const u = BLOCKS[this.get(x, y - 1, z)]; this.out({ t: 'note', p: [x, y, z], n: this.st.note[idx(x, y, z)] || 0, k: u.snd === 'wood' ? 0 : u.snd === 'glass' ? 1 : u.snd === 'stone' ? 2 : 3 }); }
  piston(x, y, z, on) {
    const b = this.get(x, y, z), k = BLOCKS[b]; if (!k.piston || !!k.ext === on) return; const d = k.dir, [a, e, c] = D6[d], base = b + (on ? 6 : -6);
    if (on) { const line = []; let i = 1; for (; i <= 13; i++) { const X = x + a * i, Y = y + e * i, Z = z + c * i, q = this.get(X, Y, Z), t = BLOCKS[q]; if (!q || KIND[q] === 4 || t.liquid || SUP[q]) { if (q && !t.liquid) for (const [it, n] of drops(q, 0)) this.drop({ i: it, n }, X + .5, Y + .5, Z + .5); break; } if (i === 13 || NOMOVE.has(q) || t.key.startsWith('HEAD') || t.ext || Y <= 1 || X < 2 || Z < 2 || X > W - 3 || Z > W - 3) return; line.push(q); }
      const l = []; for (let j = line.length; j > 0; j--) l.push([x + a * (j + 1), y + e * (j + 1), z + c * (j + 1), line[j - 1]]); l.push([x + a, y + e, z + c, B.HEAD0 + d], [x, y, z, base]); if (l.some(q => this.arsa?.gecmez(x, y, z, q[0], q[1], q[2]))) return; this.put(l, { push: d }); }
    else { const l = [[x, y, z, base]]; if (this.get(x + a, y + e, z + c) === B.HEAD0 + d) { l.push([x + a, y + e, z + c, 0]); if (k.sticky) { const X = x + 2 * a, Y = y + 2 * e, Z = z + 2 * c, q = this.get(X, Y, Z); if (q && !this.arsa?.gecmez(x, y, z, X, Y, Z) && KIND[q] !== 4 && !BLOCKS[q].liquid && !SUP[q] && !NOMOVE.has(q) && !BLOCKS[q].ext && !BLOCKS[q].key.startsWith('HEAD')) { l[1][3] = q; l.push([X, Y, Z, 0]); } } } this.put(l, { push: d }); }
    this.out({ t: 'snd', k: on ? 'pist' : 'pist2', p: [x, y, z] });
  }
  // oyuncu bir düzeneğe dokundu
  act(x, y, z) { const b = this.get(x, y, z), i = idx(x, y, z); if (b === B.LEVER0 || b === B.LEVER1) { this.put([[x, y, z, b === B.LEVER0 ? B.LEVER1 : B.LEVER0]]); this.out({ t: 'snd', k: 'btn', p: [x, y, z] }); } else if (b === B.BTN0) { this.put([[x, y, z, B.BTN1]]); this.plan(1.2, i, B.BTN0, B.BTN1); this.out({ t: 'snd', k: 'btn', p: [x, y, z] }); } else if (b === B.NOTE) { this.st.note[i] = ((this.st.note[i] || 0) + 1) % 25; this.mark(); this.ring(x, y, z); } else if (isRep(b)) this.put([[x, y, z, B.REP00 + ((b - B.REP00) % 4 + [2, 3, 1, 0][(b - B.REP00) % 4] - (b - B.REP00) % 4)]]); }
  // uzak: yakınında oyuncu olmayan hayvan yerinde durur; harita karosu açtırmadan yalnız konulmuş plakalara bakılır
  stepPlates() { const on = new Set(), chk = (x, y, z, uzak) => { const X = Math.floor(x), Y = Math.floor(y + .05), Z = Math.floor(z), b = uzak ? this.st.edits[idx(X, Y, Z)] : this.get(X, Y, Z); if (b === B.PLATE0 || b === B.PLATE1) { const i = idx(X, Y, Z); on.add(i); if (b === B.PLATE0) { this.put([[X, Y, Z, B.PLATE1]]); this.out({ t: 'snd', k: 'btn', p: [X, Y, Z] }); } } }; for (const p of this.players()) if (p.s && !(p.s[5] & 2)) chk(p.s[0], p.s[1], p.s[2]); for (const m of this.sim.mobs.values()) chk(m.x, m.y, m.z, m.uzak); for (const e of this.ents.values()) if (e.k === 'i') chk(e.x, e.y, e.z); for (const i of on) this.plates.set(i, this.t + .9); for (const [i, t] of this.plates) if (t < this.t) { this.plates.delete(i); const p = xyz(i); if (this.get(...p) === B.PLATE1) { this.put([[...p, B.PLATE0]]); this.out({ t: 'snd', k: 'btn', p }); } } }
  // ---------------- TNT ----------------
  prime(x, y, z, fuse = 3.2) { if (this.get(x, y, z) !== B.TNT) return; this.put([[x, y, z, 0]]); this.add({ k: 't', x: x + .5, y: y + .02, z: z + .5, vx: (Math.random() - .5) * .6, vy: 3, vz: (Math.random() - .5) * .6, f: fuse }); }
  boom(x, y, z, r = 3.6) {
    const l = [], chain = []; let dr = 0; const wet = BLOCKS[KOK[this.get(x, y, z)]].key === 'WATER';
    if (this.st.tnt !== false && !wet) for (let b = -5; b <= 5; b++) for (let c = -5; c <= 5; c++) for (let a = -5; a <= 5; a++) { const X = Math.floor(x) + a, Y = Math.floor(y) + b, Z = Math.floor(z) + c, d = Math.hypot(X + .5 - x, Y + .5 - y, Z + .5 - z); if (d > r + 1) continue; const q = this.get(X, Y, Z), k = BLOCKS[q]; if (!q || k.liquid || !(k.hard < 8) || Y < 1 || this.arsa?.at(X, Y, Z)) continue; if (q === B.TNT) { chain.push([X, Y, Z]); continue; } if (d > r * (.75 + Math.random() * .35) - k.hard * .45) continue; l.push([X, Y, Z, 0]); if (Math.random() < .3 && dr < 40) { dr++; for (const [i, n] of drops(q, IT.PICK2)) this.drop({ i, n }, X + .5, Y + .5, Z + .5); } if (q === B.CHEST && this.st.chests[idx(X, Y, Z)]) { for (const s of this.st.chests[idx(X, Y, Z)]) if (s) this.drop(s, X + .5, Y + .5, Z + .5); delete this.st.chests[idx(X, Y, Z)]; } }
    this.out({ t: 'boom', p: [x, y, z], r }); this.put(l); for (const c of chain) this.prime(...c, .5 + Math.random() * .7);
    for (const m of [...this.sim.mobs.values()]) { const d = Math.hypot(m.x - x, m.y + .6 - y, m.z - z); if (d < r * 2 && !m.own) { const g = Math.round((1 - d / r / 2) * 26); if (g > 0 && this.sim.hit(m, g, { s: [x, y, z] })) { this.out({ t: 'poof', p: [m.x, m.y, m.z] }); this.loot(m); } } } for (const e of this.ents.values()) { const dx = e.x - x, dy = e.y - y, dz = e.z - z, d = Math.hypot(dx, dy, dz) || 1; if (d < 6 && e.k !== 'a') { e.vx += dx / d * (6 - d); e.vy += 2 + dy / d * 3; e.vz += dz / d * (6 - d); this.tell(e); } }
  }
  // ---------------- yerdeki eşyalar, oklar ----------------
  tell(e) { this.out({ t: 'en', l: [this.row(e)] }); }
  row(e) { const r = v => Math.round(v * 100) / 100; return [e.id, e.k, r(e.x), r(e.y), r(e.z), r(e.vx), r(e.vy), r(e.vz), e.q?.i || 0, e.q?.n || 0, e.f ? r(e.f) : 0]; }
  add(e) { if (e.k === 'i') this.mark(); e.id = this.eid++; e.t = 0; this.ents.set(e.id, e); if (this.ents.size > 500) { const o = [...this.ents.values()].find(q => q.k === 'i'); if (o) this.kill(o); } this.tell(e); return e; }
  kill(e, by) { if (e.k === 'i') this.mark(); this.ents.delete(e.id); this.out({ t: 'ex', id: e.id, by: by || 0 }); }
  drop(q, x, y, z, v, wait = .6, no) { q = cleanS(q); if (!q) return; this.add({ k: 'i', q, x, y, z, vx: v ? v[0] : (Math.random() - .5) * 2, vy: v ? v[1] : 2.6, vz: v ? v[2] : (Math.random() - .5) * 2, w: wait, no }); }
  loot(m, ber = 0) { for (const [i, n] of this.sim.dropsOf(m)) { const c = Math.floor(Math.random() * (n + 1 + ber)) + (m.k === 'iskelet' || m.k === 'fitil' || m.k === 'alevli' ? 0 : 1); if (c > 0) this.drop({ i, n: Math.min(n + ber, c) }, m.x, m.y + .5, m.z); } }
  stepEnts(dt) {
    const P = this.players().filter(p => p.s);
    for (const e of [...this.ents.values()]) {
      e.t += dt; if (e.k === 'a' || e.k === 'f') { // ok / ateş topu
        const n = Math.max(1, Math.ceil(Math.hypot(e.vx, e.vy, e.vz) * dt / .35)); let end = e.t > 8; if (e.stuck) { if (e.t > 40) this.kill(e); else if (e.by && !e.free) for (const p of P) if (p.surv && Math.hypot(p.s[0] - e.x, p.s[1] + .6 - e.y, p.s[2] - e.z) < 1.5) { this.kill(e, p.id); this.out({ t: 'give', l: [{ i: IT.ARROW, n: 1 }] }, p.id); break; } continue; }
        if (e.k === 'a') e.vy -= 12 * dt; for (let s = 0; s < n && !end; s++) { e.x += e.vx * dt / n; e.y += e.vy * dt / n; e.z += e.vz * dt / n; if (SOLID[this.get(e.x, e.y, e.z)]) { if (this.get(e.x, e.y, e.z) === B.TNT && e.k === 'f') this.prime(Math.floor(e.x), Math.floor(e.y), Math.floor(e.z)); if (e.k === 'a' && e.by) { e.stuck = 1; e.t = 0; e.vx = e.vy = e.vz = 0; this.tell(e); break; } if (e.k === 'f') { const X = Math.floor(e.x - e.vx * .04), Y = Math.floor(e.y - e.vy * .04), Z = Math.floor(e.z - e.vz * .04); if (!this.get(X, Y, Z) && SOLID[this.get(X, Y - 1, Z)] && !this.arsa?.at(X, Y, Z)) this.put([[X, Y, Z, B.FIRE]]); } end = true; }
          if (e.by) { for (const m of this.sim.mobs.values()) if (!m.own && Math.hypot(m.x - e.x, m.z - e.z) < .6 && e.y > m.y && e.y < m.y + 1.9) { const p = P.find(p => p.id === e.by) || { s: [e.x, e.y, e.z], id: e.by }; this.strike(m, e.d, p, 0); end = true; break; } }
          else for (const p of P) if (p.surv && !(p.s[5] & 128) && Math.hypot(p.s[0] - e.x, p.s[2] - e.z) < .5 && e.y > p.s[1] && e.y < p.s[1] + 1.8) { this.out({ t: 'hurt', d: e.k === 'f' ? 4 : 3, p: [e.x - e.vx, e.y, e.z - e.vz], fire: e.k === 'f' ? 3 : 0, k: 'ok' }, p.id); end = true; break; } }
        if (end) this.kill(e); continue; }
      this.sivi.it(e, dt);
      const f = KOK[this.get(e.x, e.y + .1, e.z)]; if (e.k === 'i' && (f === B.LAVA || f === B.FIRE) && ![B.OBSIDIAN].includes(e.q.i)) { this.kill(e); this.out({ t: 'fizz', p: [e.x, e.y, e.z] }); continue; }
      if (!e.rest || SOLID[this.get(e.x, e.y + .1, e.z)] || !SOLID[this.get(e.x, e.y - .1, e.z)]) { e.rest = false; const li = f === B.WATER && this.sivi.icinde(e); e.vy = li ? Math.min(1.2, e.vy + 6 * dt) : Math.max(-30, e.vy - 20 * dt); const mv = (k, d) => { const o = e[k], n = Math.max(1, Math.ceil(Math.abs(d) / .4)); for (let s = 0; s < n; s++) { const u = e[k]; e[k] += d / n; if (SOLID[this.get(e.x, e.y, e.z)]) { e[k] = u; return true; } } void o; return false; }; if (SOLID[f]) { e.y = Math.floor(e.y) + 1.01; e.vy = 1; } if (mv('x', e.vx * dt)) e.vx = 0; if (mv('z', e.vz * dt)) e.vz = 0; if (mv('y', e.vy * dt)) { if (e.vy < 0) { e.y = Math.floor(e.y + .001) + .01; e.vx *= .5; e.vz *= .5; if (Math.hypot(e.vx, e.vz) < .3) { e.rest = true; e.vx = e.vz = 0; } } e.vy = 0; if (e.rest) this.tell(e); } }
      if (e.k === 't') { e.f -= dt; if (e.f <= 0) { this.kill(e); this.boom(e.x, e.y + .5, e.z); } continue; }
      if (e.t > 300 || e.y < 0) { this.kill(e); continue; }
      if (e.t > e.w) { let bp = null, bd = 2.4; for (const p of P) { if (!p.surv || p.full > this.t || e.no === p.id && e.t < 2.2 || !this.room(p, e.q)) continue; const d = Math.hypot(p.s[0] - e.x, (p.s[1] + .6 - e.y) * .7, p.s[2] - e.z); if (d < bd) { bd = d; bp = p; } } if (bp) { if (e.no && e.no !== bp.id) this.hediye?.(e.no, bp); this.kill(e, bp.id); this.out({ t: 'give', l: [e.q] }, bp.id); continue; } }
      if (e.rest && e.t > 1 && (e.id + Math.floor(e.t * 10)) % 10 === 0) for (const o of this.ents.values()) if (o !== e && o.k === 'i' && o.rest && same(o.q, e.q) && Math.hypot(o.x - e.x, o.y - e.y, o.z - e.z) < 1 && o.q.n + e.q.n <= maxOf(e.q.i)) { e.q = { ...e.q, n: e.q.n + o.q.n }; e.t = Math.min(e.t, o.t); this.kill(o); this.tell(e); break; }
    }
  }
  // bir canlıya vur: ölürse eşya + tecrübe
  strike(m, d, p, ench) { if (!this.sim.mobs.has(m.id) || !MOBS[m.k].bad && this.arsa?.hayvan(m, p)) return; if (ench?.savur) m.push = 1 + ench.savur; if (ench?.alev) m.burn = 4 * ench.alev; const dead = this.sim.hit(m, d, p); if (dead) this.died(m, p, ench?.ber); }
  died(m, p, ber) { this.out({ t: 'poof', p: [m.x, m.y, m.z] }); this.loot(m, ber); if (p?.id) this.out({ t: 'xp', n: m.xp || 2 }, p.id); }
  shoot(k, from, v, o = {}) { return this.add({ k, x: from[0], y: from[1], z: from[2], vx: v[0], vy: v[1], vz: v[2], ...o }); }
  // ---------------- fırın ve iksir kazanı ----------------
  mach(i) { const p = xyz(i), b = this.get(...p), k = b === B.BREW ? 'b' : b === B.FURNACE || b === B.FURN_ON ? 'f' : null; if (!k) return null; return this.st.mach[i] ||= k === 'f' ? { k, s: [null, null, null], b: 0, m: 0, p: 0 } : { k, s: [null, null, null, null], p: 0 }; }
  fits(m, k, q) { if (m.k === 'f') return k === 0 ? SMELT.has(q.i) : k === 1 ? fuelOf(q.i) > 0 : false; return k < 3 ? !!ITEMS[q.i]?.brew : blokMu(q.i) || q.i === IT.SUGAR || q.i === IT.BLAZE || q.i === IT.FEATHER || q.i === IT.QUARTZI; }
  mput(i, k, q, pid) { const m = this.mach(i); q = cleanS(q); if (!q) return; const back = r => r && r.n > 0 && this.out({ t: 'give', l: [r] }, pid); if (!m || !(k >= 0 && k < m.s.length) || !this.fits(m, k, q)) return back(q); const o = m.s[k], mx = m.k === 'b' && k < 3 ? 1 : maxOf(q.i); if (o && !same(o, q)) { m.s[k] = null; back(o); } const c = m.s[k], n = Math.min(q.n, mx - (c?.n || 0)); if (n > 0) m.s[k] = { ...q, n: (c?.n || 0) + n }; back({ ...q, n: q.n - Math.max(0, n) }); if (k !== 1) m.w = 1; this.mark(); this.show(i); }
  mtake(i, k, pid) { const m = this.st.mach[i], q = m?.s[k]; if (!q) return; m.s[k] = null; this.mark(); this.out({ t: 'give', l: [q] }, pid); if (m.k === 'f' && k === 2 && m.xp) { this.out({ t: 'xp', n: Math.ceil(m.xp) }, pid); m.xp = 0; } this.show(i); }
  show(i, only) { const m = this.st.mach[i]; if (m) for (const p of this.players()) if (p.mach === i && (!only || only === p.id)) this.out({ t: 'mach', i, k: m.k, s: m.s, b: m.b, m: m.m, p: m.p }, p.id); }
  stepMach(dt) {
    for (const K in this.st.mach) {
      const i = +K, m = this.st.mach[K]; let ch = false;
      if (m.k === 'f') { const a = m.s[0], out = a && SMELT.get(a.i), ok = out && (!m.s[2] || m.s[2].i === out && m.s[2].n < 64); if (m.b > 0) { m.b = Math.max(0, m.b - dt); ch = true; } if (ok && m.b <= 0 && m.s[1]) { const f = m.s[1], v = fuelOf(f.i); m.b = m.m = v * 6; m.s[1] = f.i === IT.LBUCKET ? { i: IT.BUCKET, n: 1 } : f.n > 1 ? { ...f, n: f.n - 1 } : null; if (m.s[1]?.i === IT.BUCKET) { const p = xyz(i); this.drop(m.s[1], p[0] + .5, p[1] + 1.2, p[2] + .5); m.s[1] = null; } }
        if (ok && m.b > 0) { m.p += dt; if (m.p >= 6) { m.p = 0; m.s[0] = a.n > 1 ? { ...a, n: a.n - 1 } : null; m.s[2] = { i: out, n: (m.s[2]?.n || 0) + 1 }; m.xp = (m.xp || 0) + .5; } ch = true; } else if (m.p) { m.p = Math.max(0, m.p - dt * 2); ch = true; } if (!ok) m.p = 0;
        const p = xyz(i), b = this.get(...p), w = m.b > 0 ? B.FURN_ON : B.FURNACE; if ((b === B.FURNACE || b === B.FURN_ON) && b !== w) this.put([[...p, w]]); }
      else { const g = m.s[3], can = g && m.s.slice(0, 3).some(q => brew(g.i, q)); if (can) { m.p += dt; ch = true; if (m.p >= 10) { m.p = 0; for (let k = 0; k < 3; k++) { const r = brew(g.i, m.s[k]); if (r) m.s[k] = r; } m.s[3] = g.n > 1 ? { ...g, n: g.n - 1 } : null; this.out({ t: 'snd', k: 'brew', p: xyz(i) }); } } else if (m.p) { m.p = 0; ch = true; } }
      if (ch) { this.mark(); this.show(i); }
    }
  }
  // ---------------- ateş ve geçit ----------------
  light(x, y, z) { if (this.get(x, y, z)) { if (this.get(x, y, z) === B.TNT) this.prime(x, y, z); return; } for (const [a, b, c] of [[0, 0, 0], [0, 1, 0], ...D6, ...D6.map(d => [d[0], d[1] + 1, d[2]])]) for (const ax of [0, 1]) { const f = !this.get(x + a, y + b, z + c) && this.frame(x + a, y + b, z + c, ax); if (f) { this.put(f.map(p => [...p, ax ? B.PORTAL_Z : B.PORTAL_X])); const lo = f.reduce((a, b) => b[1] < a[1] || b[1] === a[1] && b[0] + b[2] < a[0] + a[2] ? b : a); this.reg(lo, ax); this.out({ t: 'snd', k: 'gate', p: [x, y, z] }); return 'gate'; } } if (SOLID[this.get(x, y - 1, z)]) this.put([[x, y, z, B.FIRE]]); }
  reg(p, ax) { this.st.gates = this.st.gates.filter(g => Math.hypot(g[0] - p[0], g[1] - p[1], g[2] - p[2]) > 1.5); this.st.gates.push([...p, ax]); this.mark(); }
  frame(x, y, z, ax) { const at = (u, v) => this.get(x + (ax ? 0 : u), y + v, z + (ax ? u : 0)), O = B.OBSIDIAN, free = b => !b || b === B.FIRE; let d = 0; while (d > -6 && free(at(0, d))) d--; if (at(0, d) !== O) return null; d++; let l = 0; while (l > -5 && free(at(l, d))) l--; if (at(l, d) !== O) return null; l++; let r = 0; while (r < 5 && free(at(r, d))) r++; if (at(r, d) !== O) return null; const w = r - l; if (w < 2 || w > 4) return null; let h = 0; while (h < 6 && free(at(l, d + h))) h++; if (h < 3 || h > 5) return null; const c = []; for (let v = 0; v < h; v++) { if (at(l - 1, d + v) !== O || at(r, d + v) !== O) return null; for (let u = l; u < r; u++) { if (!free(at(u, d + v))) return null; c.push([x + (ax ? 0 : u), y + d + v, z + (ax ? u : 0)]); } } for (let u = l; u < r; u++) if (at(u, d - 1) !== O || at(u, d + h) !== O) return null; return c; }
  unlight(x, y, z) { const l = [], s = [[x, y, z]], b = this.get(x, y, z), seen = new Set([idx(x, y, z)]); while (s.length && l.length < 40) { const p = s.pop(); l.push([...p, 0]); for (const [a, e, c] of D6) { const q = [p[0] + a, p[1] + e, p[2] + c]; if (this.get(...q) === b && !seen.has(idx(...q))) { seen.add(idx(...q)); s.push(q); } } } this.st.gates = this.st.gates.filter(g => !l.some(e => e[0] === g[0] && e[1] === g[1] && e[2] === g[2])); this.put(l); this.out({ t: 'snd', k: 'glass', p: [x, y, z] }); }
  gate(p) { // öbür dünyadaki eşini bul ya da kur
    const s = p.s, up = s[1] >= HO, cx = (ND.x0 + ND.x1) / 2, cz = (ND.z0 + ND.z1) / 2, lim = v => Math.max(12, Math.min(W - 13, v)), nl = (v, a, b) => Math.max(a + 10, Math.min(b - 11, v)); const tx = Math.floor(up ? lim((s[0] - cx) * ND.k + W / 2) : nl((s[0] - W / 2) / ND.k + cx, ND.x0, ND.x1)), tz = Math.floor(up ? lim((s[2] - cz) * ND.k + W / 2) : nl((s[2] - W / 2) / ND.k + cz, ND.z0, ND.z1)), max = up ? 90 : 26;
    let best = null; for (const g of this.st.gates) { if (g[1] >= HO === up) continue; const b = this.get(g[0], g[1], g[2]); if (b !== B.PORTAL_X && b !== B.PORTAL_Z) continue; const d = Math.hypot(g[0] - tx, g[2] - tz); if (d < max && (!best || d < best[0])) best = [d, g]; }
    let g = best?.[1]; if (!g) { let q = null; if (up) { for (let r = 0; r < 60 && !q; r++) for (let a = 0; a < 16 && !q; a++) { const x = Math.floor(tx + Math.cos(a / 16 * 6.283) * r), z = Math.floor(tz + Math.sin(a / 16 * 6.283) * r); if (x < 6 || z < 6 || x > W - 8 || z > W - 8) continue; const y = this.sim.top(x, z); if (y && [B.GRASS, B.DIRT, B.PAVE, B.PAVE_RED, B.SAND, B.CONCRETE, B.TARTAN, B.COURT_G, B.COURT_B].includes(this.get(x, y - 1, z)) && [-2, 3].every(o => !this.arsa?.at(x + o, y, z - 2) && !this.arsa?.at(x + o, y, z + 2)) && [-2, -1, 1, 2, 3].every(o => this.sim.top(x + o, z) === y && this.sim.top(x + o, z + 1) === y)) q = [x, y, z]; } }
      else { let bd = 1e9; for (let x = tx - 22; x <= tx + 22; x += 2) for (let z = tz - 22; z <= tz + 22; z += 2) for (let y = HO + 26; y < HO + 80; y++) { if (x < ND.x0 + 6 || z < ND.z0 + 6 || x > ND.x1 - 8 || z > ND.z1 - 8) continue; if (!SOLID[this.get(x, y - 1, z)] || this.get(x, y, z)) continue; let ok = 1; for (let o = -1; o <= 2 && ok; o++) for (let c = -1; c <= 1 && ok; c++) { if (!SOLID[this.get(x + o, y - 1, z + c)]) ok = 0; for (let h = 0; h < 5; h++) if (this.get(x + o, y + h, z + c)) { ok = 0; break; } } if (ok) { const d = Math.hypot(x - tx, z - tz) + Math.abs(y - HO - 40) * .3; if (d < bd) { bd = d; q = [x, y, z]; } } } }
      if (!q) q = [tx, up ? Math.min(HO - 12, this.sim.top(tx, tz) || 80) : HO + 40, tz]; const [x, y, z] = q, l = [], fl = up ? B.OBSIDIAN : B.NBRICK;
      for (let o = -2; o <= 3; o++) for (let c = -2; c <= 2; c++) { if (c || o < -1 || o > 2) l.push([x + o, y - 1, z + c, up ? this.get(x + o, y - 1, z + c) || fl : fl]); if (c >= -1 && c <= 1) for (let h = 0; h < 4; h++) l.push([x + o, y + h, z + c, 0]); }
      for (let o = -1; o <= 2; o++) for (let h = -1; h <= 3; h++) l.push([x + o, y + h, z, o === -1 || o === 2 || h === -1 || h === 3 ? B.OBSIDIAN : B.PORTAL_X]); const m = new Map(l.map(e => [e.slice(0, 3).join(), e])); this.put([...m.values()]); g = [x, y, z, 0]; this.reg(g.slice(0, 3), 0); }
    this.out({ t: 'tp', p: g[3] ? [g[0] + .5, g[1], g[2] + 1] : [g[0] + 1, g[1], g[2] + .5] }, p.id);
  }
  tick(dt) {
    this.sivi.tick(dt); this.kayik.tick(dt);
    this.t += dt; this.red(); this.stepPlates(); this.stepEnts(dt); this.mt = (this.mt || 0) + dt; if (this.mt >= .5) { this.stepMach(this.mt); this.mt = 0; }
    for (const [i, t] of this.fires) { const p = xyz(i); if (this.get(...p) !== B.FIRE) { this.fires.delete(i); continue; } if (t < this.t && ![B.NRACK, B.MAGMA].includes(this.get(p[0], p[1] - 1, p[2]))) { this.fires.delete(i); this.put([[...p, 0]]); } else if (t < this.t) this.fires.set(i, this.t + 60); }
  }
}
