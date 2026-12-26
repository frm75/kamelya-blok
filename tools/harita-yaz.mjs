// Dünyayı parça parça yazar: public/map/p/<karo>.gz (5x5 chunk = 160x160 blok). Tablet yalnız çevresindeki karoları açar.
// Ayrıca ust.gz (kuşbakışı harita: her sütunun en üst bloğu ve yüksekliği) ve meta.json.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
import { B, W, H, HO, OF, CS, SH, NC, NS, KIND, KT, NK } from '../public/js/blocks.js';
export function yaz({ V, meta, ROOT }) {
  const D = path.join(ROOT, 'public/map'), WW = W * W, SZ = CS * CS * SH; fs.rmSync(path.join(D, 'p'), { recursive: true, force: true }); fs.mkdirSync(path.join(D, 'p'), { recursive: true }); let ham = 0, gz = 0, maxY = 0;
  for (let tz = 0; tz < NK; tz++) for (let tx = 0; tx < NK; tx++) {
    const types = new Uint16Array(KT * KT * NS), raws = []; let n = 0;
    for (let c = 0; c < KT * KT; c++) { const cx = tx * KT + c % KT, cz = tz * KT + Math.floor(c / KT); for (let s = 0; s < NS; s++, n++) { const a = new Uint8Array(SZ); for (let y = 0; y < SH; y++) for (let z = 0; z < CS; z++) { const o = cx * CS + (cz * CS + z) * W + (s * SH + y) * WW; a.set(V.subarray(o, o + CS), (y * CS + z) * CS); } const u = a[0]; if (a.every(v => v === u)) types[n] = u; else { types[n] = 65535; raws.push(a); if (s * SH < HO) maxY = Math.max(maxY, s * SH + SH); } } }
    const b = Buffer.concat([Buffer.from(types.buffer), ...raws]), z = zlib.gzipSync(b, { level: 9 }); ham += b.length; gz += z.length; fs.writeFileSync(path.join(D, 'p', tx + tz * NK + '.gz'), z);
  }
  const ust = new Uint8Array(WW * 2); for (let i = 0; i < WW; i++) for (let y = HO - 1; y > 0; y--) { const b = V[i + y * WW]; if (b && KIND[b] !== 6 && KIND[b] !== 4) { ust[i] = b; ust[WW + i] = y; break; } }
  fs.writeFileSync(path.join(D, 'ust.gz'), zlib.gzipSync(ust, { level: 9 }));
  // üretici koordinatı -> oyun koordinatı
  const r = v => Math.round((v + OF) * 100) / 100, q3 = p => { p[0] = r(p[0]); p[2] = r(p[2]); }, q2 = p => { p[0] = r(p[0]); p[1] = r(p[1]); }, o = l => { l.x = r(l.x); l.z = r(l.z); };
  for (const l of [meta.signs, meta.labels, meta.yerler || [], meta.duraklar]) l.forEach(o); for (const l of [meta.parked, meta.flowers, meta.pasture]) l.forEach(q3); for (const t of [...meta.traffic, ...meta.otobus]) t.p.forEach(q3); meta.walkers.forEach(w => w.forEach(q3)); for (const t of [...meta.sites, ...meta.roads]) t.p.forEach(q2); for (const d of meta.duraklar) { q3(d.in); q3(d.k); } for (const k of ['portal', 'fort', 'spawn', 'center']) if (meta[k]) q3(meta[k]);
  meta.w = W; meta.version = Date.now().toString(36); fs.writeFileSync(path.join(D, 'meta.json'), JSON.stringify(meta)); fs.rmSync(path.join(D, 'world.bin.gz'), { force: true });
  return { maxY, hamMB: ham / 1e6, gzMB: gz / 1e6 };
}
