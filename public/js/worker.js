import { CS, KIND, OPAQUE, LIGHT, BLOCKS, B, TX, RS } from './blocks.js';
import { akanlar, ortu } from './su-yuzey.js';
const PAD = 15, P = CS + 2 * PAD, PP = P * P;
const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], DI = [1, -1, PP, -PP, P, -P];
// her yön için düzlem eksenleri (u,v) ve köşe sırası
const AX = [[2, 1], [2, 1], [0, 2], [0, 2], [0, 1], [0, 1]], FLIP = [1, 0, 1, 0, 0, 1];
const STEP = [1, PP, P];
class Buf { constructor() { this.a = new Int16Array(1 << 16); this.d = new Uint8Array(1 << 16); this.i = new Uint32Array(1 << 15); this.n = 0; this.m = 0; }
  need() { if (this.n * 4 + 16 > this.a.length) { const a = new Int16Array(this.a.length * 2); a.set(this.a); this.a = a; const d = new Uint8Array(this.d.length * 2); d.set(this.d); this.d = d; } if (this.m + 6 > this.i.length) { const i = new Uint32Array(this.i.length * 2); i.set(this.i); this.i = i; } }
  v(x, y, z, l, n, ao, s, b) { const k = this.n++ * 4; this.a[k] = x; this.a[k + 1] = y; this.a[k + 2] = z; this.a[k + 3] = l; this.d[k] = n; this.d[k + 1] = ao; this.d[k + 2] = s; this.d[k + 3] = b; }
  q(f, flip) { const n = this.n - 4, i = this.i; let o = f ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; if (flip) o = f ? [1, 3, 2, 1, 0, 3] : [1, 2, 3, 1, 3, 0]; for (const k of o) i[this.m++] = n + k; }
  out() { const r = { a: this.a.slice(0, this.n * 4), d: this.d.slice(0, this.n * 4), i: this.n < 65536 ? Uint16Array.from(this.i.subarray(0, this.m)) : this.i.slice(0, this.m) }; this.n = this.m = 0; return r; } }
const bufs = [new Buf(), new Buf(), new Buf(), new Buf()];
let sky = new Uint8Array(0), blk = new Uint8Array(0), queue = new Int32Array(1 << 20);
let minTop = 0;
function light(v, yh) {
  const N = PP * yh; if (sky.length < N) { sky = new Uint8Array(N); blk = new Uint8Array(N); if (queue.length < N) queue = new Int32Array(N); } else { sky.fill(0, 0, N); blk.fill(0, 0, N); }
  const top = new Int16Array(PP);
  for (let c = 0; c < PP; c++) { let y = yh - 1; while (y >= 0 && !OPAQUE[v[c + y * PP]]) { sky[c + y * PP] = 15; y--; } top[c] = y; }
  minTop = 1e9; for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) minTop = Math.min(minTop, top[x + PAD + (z + PAD) * P]);
  const spread = (arr, t) => { for (let h = 0; h < t; h++) { const k = queue[h], l = arr[k] - 1; if (l <= 0) continue; const x = k % P, z = (k / P | 0) % P; for (let d = 0; d < 6; d++) { if (d === 0 && x === P - 1 || d === 1 && x === 0 || d === 4 && z === P - 1 || d === 5 && z === 0) continue; const n = k + DI[d]; if (n < 0 || n >= N || arr[n] >= l || OPAQUE[v[n]]) continue; arr[n] = l; if (t < queue.length) queue[t++] = n; } } };
  let t = 0;
  for (let z = 1; z < P - 1; z++) for (let x = 1; x < P - 1; x++) { const c = x + z * P, m = Math.max(top[c + 1], top[c - 1], top[c + P], top[c - P]); for (let y = top[c] + 1; y <= m && t < queue.length; y++) queue[t++] = c + y * PP; }
  spread(sky, t); t = 0;
  for (let k = 0; k < N; k++) if (LIGHT[v[k]]) { blk[k] = LIGHT[v[k]]; queue[t++] = k; }
  spread(blk, t);
}
const cAO = new Uint8Array(4), cS = new Uint8Array(4), cB = new Uint8Array(4), CU = [0, 1, 1, 0], CV = [0, 0, 1, 1];
function corners(v, k, d, N) { // k: yüzün önündeki hücre
  const [ua, va] = AX[d], su = STEP[ua], sv = STEP[va];
  for (let c = 0; c < 4; c++) { const a = CU[c] ? su : -su, b = CV[c] ? sv : -sv; let s = sky[k], l = blk[k], n = 1; const g = i => i >= 0 && i < N; const A = g(k + a) ? OPAQUE[v[k + a]] : 0, Bq = g(k + b) ? OPAQUE[v[k + b]] : 0, C = g(k + a + b) ? OPAQUE[v[k + a + b]] : 0;
    if (!A && g(k + a)) { s += sky[k + a]; l += blk[k + a]; n++; } if (!Bq && g(k + b)) { s += sky[k + b]; l += blk[k + b]; n++; } if (!C && !(A && Bq) && g(k + a + b)) { s += sky[k + a + b]; l += blk[k + a + b]; n++; }
    cAO[c] = A && Bq ? 0 : 3 - A - Bq - C; cS[c] = s / n * 4 + .5; cB[c] = l / n * 4 + .5; }
}
function mesh(v, yh, dim) {
  const N = PP * yh; light(v, yh); if (dim) minTop = -1;
  const dims = [CS, yh, CS];
  const mask = new Float64Array(CS * Math.max(CS, yh)), info = new Uint8Array(mask.length * 12), pos = [0, 0, 0];
  for (let d = 0; d < 6; d++) {
    const na = d >> 1, w = [0, 1, 2]; const [ua, va] = AX[d], U = dims[ua], Vv = dims[va]; void w; void na; const axis = d >> 1; const sgn = d & 1 ? -1 : 1;
    for (let s = 0; s < dims[axis]; s++) {
      let any = false; pos[axis] = s;
      for (let j = 0; j < Vv; j++) { pos[va] = j; for (let i = 0; i < U; i++) { pos[ua] = i; const m = i + j * U; mask[m] = 0; const k = pos[0] + PAD + (pos[2] + PAD) * P + pos[1] * PP, id = v[k], kd = KIND[id]; if (kd === 0 || kd > 3) continue; const n = k + DI[d]; const nb = n >= 0 && n < N ? v[n] : pos[1] === 0 ? 4 : 0; if (OPAQUE[nb]) continue; if (kd > 1 && (nb === id || ortu(id, nb))) continue; if (n < 0 || n >= N) { if (d === 3) continue; }
        const nk = n < N && n >= 0 ? n : k; corners(v, nk, d, N); const layer = TX[id * 6 + d], b = kd === 1 && pos[1] < minTop - 3 && !(cS[0] | cS[1] | cS[2] | cS[3]) ? 3 : kd - 1; const o = m * 12; let uni = true; for (let c = 0; c < 4; c++) { info[o + c] = cAO[c]; info[o + 4 + c] = cS[c]; info[o + 8 + c] = cB[c]; if (cAO[c] !== cAO[0] || cS[c] !== cS[0] || cB[c] !== cB[0]) uni = false; }
        const low = id === B.WATER && d !== 3 && (pos[1] + 1 >= yh || v[k + PP] !== id && !ortu(id, v[k + PP])) ? 1 : 0;
        mask[m] = uni && !low ? 1 + layer + b * 256 + cAO[0] * 1024 + cS[0] * 4096 + cB[0] * 4096 * 64 : -(1 + layer + b * 256 + low * 1024); any = true; } }
      if (!any) continue;
      for (let j = 0; j < Vv; j++) for (let i = 0; i < U;) { const m = i + j * U, key = mask[m]; if (!key) { i++; continue; } let ww = 1, hh = 1, low = 0, code; if (key > 0) { while (i + ww < U && mask[m + ww] === key) ww++; grow: while (j + hh < Vv) { for (let q = 0; q < ww; q++) if (mask[m + q + hh * U] !== key) break grow; hh++; } code = (key - 1) % 1024; } else { code = (-key - 1) % 1024; low = -key > 1024 ? 1 : 0; }
        const layer = code % 256, b = bufs[code >> 8]; const o = m * 12, sway = (code >> 8) === 1 ? 8 : 0; b.need();
        for (let c = 0; c < 4; c++) { pos[ua] = i + CU[c] * ww; pos[va] = j + CV[c] * hh; pos[axis] = s + (sgn > 0 ? 1 : 0); const topv = low && pos[1] > (axis === 1 ? s : j) ? 2 : 0; b.v(pos[0] * 16, pos[1] * 16 - topv, pos[2] * 16, layer, d + sway, info[o + c] * 85, info[o + 4 + c] * 4, info[o + 8 + c] * 4); }
        const x = o, br = c => info[x + c] * 20 + info[x + 4 + c] + info[x + 8 + c]; b.q(FLIP[d], br(0) + br(2) < br(1) + br(3));
        for (let y = 0; y < hh; y++) for (let q = 0; q < ww; q++) mask[m + q + y * U] = 0; i += ww; }
    } }
  akanlar(v, yh, sky, blk, bufs);
  // modeller
  for (let y = 0; y < yh; y++) for (let z = 0; z < CS; z++) for (let x = 0; x < CS; x++) { const k = x + PAD + (z + PAD) * P + y * PP, id = v[k], kd = KIND[id]; if (kd !== 4 && kd !== 5 && kd !== 7 && kd !== 8) continue; const bl = BLOCKS[id], s = sky[k] * 16, l = blk[k] * 16;
    if (kd === 4) { const b = bufs[1], t = bl.tex[1], X = x * 16, Y = y * 16, Z = z * 16, sw = bl.sway ? 14 : 6; for (const [ax, az, bx, bz] of [[2.4, 2.4, 13.6, 13.6], [2.4, 13.6, 13.6, 2.4]]) { const f = 0; b.need(); b.v(X + ax, Y, Z + az, t, 6, 200, s, l); b.v(X + bx, Y, Z + bz, t, 6, 200, s, l); b.v(X + bx, Y + 15, Z + bz, t, sw, 255, s, l); b.v(X + ax, Y + 15, Z + az, t, sw, 255, s, l); b.q(f, 0); } }
    else { const bx = kd === 5 ? bl.ciz || bl.boxes : kd === 8 ? wire(v, k, N) : fence(v, k); for (const ku of bx) { const [x0, y0, z0, x1, y1, z1] = ku; const dk = bl.kt ? bl.kt[bx.indexOf(ku)] : -1; const lo = [x0, y0, z0], hi = [x1, y1, z1], bs = [x * 16, y * 16, z * 16]; for (let d = 0; d < 6; d++) { const ax = d >> 1, [ua, va] = AX[d], b = bufs[bl.tr ? 2 : 0]; if ((d & 1 ? lo[ax] === 0 : hi[ax] === 16)) { const n = k + DI[d]; if (n >= 0 && n < N && (OPAQUE[v[n]] || v[n] === id && kd === 5 && !bl.acik)) continue; } b.need(); for (let c = 0; c < 4; c++) { const p = [0, 0, 0]; p[ax] = d & 1 ? lo[ax] : hi[ax]; p[ua] = CU[c] ? hi[ua] : lo[ua]; p[va] = CV[c] ? hi[va] : lo[va]; if (bl.egik && p[1] === hi[1]) { p[0] += bl.egik[0]; p[2] += bl.egik[1]; } b.v(bs[0] + p[0], bs[1] + p[1], bs[2] + p[2], dk >= 0 ? dk : TX[id * 6 + d], d, 240, s, l); } b.q(FLIP[d], 0); } } } }
}
function wire(v, k, N) { const r = [[6, 0, 6, 10, 1, 10]], up = k + PP < N && OPAQUE[v[k + PP]]; [[1, 10, 0, 7, 16, 1, 9], [-1, 0, 0, 7, 6, 1, 9], [P, 7, 0, 10, 9, 1, 16], [-P, 7, 0, 0, 9, 1, 6]].forEach(([o, ...b], i) => { const q = v[k + o], hi = !up && k + PP < N && KIND[v[k + o + PP]] === 8; if (RS[q] || hi || !OPAQUE[q] && k + o - PP > 0 && KIND[v[k + o - PP]] === 8) r.push(b); if (hi) r.push([[15, 0, 7, 16, 17, 9], [0, 0, 7, 1, 17, 9], [7, 0, 15, 9, 17, 16], [7, 0, 0, 9, 17, 1]][i]); }); return r; }
function fence(v, k) { const c = i => { const q = KIND[v[i]]; return q === 7 || q === 1; }; const r = [[7, 0, 7, 9, 16, 9]]; for (const [y0, y1] of [[13, 15], [2, 4]]) { if (c(k + 1)) r.push([9, y0, 7.4 | 0, 16, y1, 9]); if (c(k - 1)) r.push([0, y0, 7, 7, y1, 9]); if (c(k + P)) r.push([7, y0, 9, 9, y1, 16]); if (c(k - P)) r.push([7, y0, 0, 9, y1, 7]); } if (c(k + 1)) r.push([11, 4, 7, 12, 13, 8], [14, 4, 7, 15, 13, 8]); if (c(k - 1)) r.push([1, 4, 7, 2, 13, 8], [4, 4, 7, 5, 13, 8]); if (c(k + P)) r.push([7, 4, 11, 8, 13, 12], [7, 4, 14, 8, 13, 15]); if (c(k - P)) r.push([7, 4, 1, 8, 13, 2], [7, 4, 4, 8, 13, 5]); return r; }
onmessage = e => { const { id, ver, v, yh, dim } = e.data; mesh(v, yh, dim); const o = bufs.map(b => b.n ? b.out() : null); const tr = []; for (const m of o) if (m) tr.push(m.a.buffer, m.d.buffer, m.i.buffer); postMessage({ id, ver, yh, dim, o }, tr); };
