// data/osm.json + data/elev.json + data/ayarlar.json -> public/map/p/*.gz + ust.gz + meta.json
import fs from 'fs'; import path from 'path'; import zlib from 'zlib'; import { fileURLToPath } from 'url';
import { BLOCKS, B, W, H, HO, OF, ND, CS, SH, NC, NS } from '../public/js/blocks.js'; import { parklar, detay, isiklar } from './sokak.mjs'; import { hatlar } from './otobus-hatti.mjs'; import { yaz } from './harita-yaz.mjs';
import { icMekan } from './ic-mekan.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
// Üretici eski mahallenin koordinatlarıyla çalışır (0..1215); harita her yöne OF blok genişletildi, yani x ve z A0..A1 arasıdır.
// Böylece eski bölge genişlemeden önceki gibi üretilir. Dosyaya yazarken her şeye OF eklenir.
const OW = 1216, A0 = -OF, A1 = W - OF, WW = W * W; const osm = [...rd('osm.json'), ...rd('osm-genis.json')], el = rd('elev.json'), eg = rd('elev-genis.json'), cfg = rd('ayarlar.json');
const LA = 40.9924, LO = 29.1316, KX = 111320 * Math.cos(LA * Math.PI / 180), KZ = 111050;
const ROT = cfg.izgaraAcisi * Math.PI / 180, C = Math.cos(ROT), S = Math.sin(ROT), HW = OW / 2;
const ll = g => { const x = (g.lon - LO) * KX, z = -(g.lat - LA) * KZ; return [x * C + z * S + HW, -x * S + z * C + HW]; };
const inv = (gx, gz) => { const a = gx - HW, b = gz - HW, x = a * C - b * S, z = a * S + b * C; return [LA - z / KZ, LO + x / KX]; };
const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 5); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const strh = s => { let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };
const I = (x, z) => x + OF + (z + OF) * W, XK = k => k % W - OF, ZK = k => Math.floor(k / W) - OF, inb = (x, z) => x >= A0 && z >= A0 && x < A1 && z < A1;
const XZ = k => [XK(k), ZK(k)]; // I'nın tersi

// ---- yükseklik ----
const elAt = (q, la, lo) => { const { N, e } = q, v = Math.max(0, Math.min(N - 1.001, (la - LA + q.dLat) / (2 * q.dLat) * (N - 1))), u = Math.max(0, Math.min(N - 1.001, (lo - LO + q.dLon) / (2 * q.dLon) * (N - 1))); const i = u | 0, j = v | 0, a = u - i, b = v - j; return (e[j * N + i] * (1 - a) + e[j * N + i + 1] * a) * (1 - b) + (e[j * N + N + i] * (1 - a) + e[j * N + N + i + 1] * a) * b; };
const blur = (src, r, W) => { for (let pass = 0; pass < 3; pass++) for (const [s, t] of [[1, W], [W, 1]]) { const out = new Float32Array(W * W); for (let k = 0; k < W; k++) { let sum = 0; const at = i => src[Math.max(0, Math.min(W - 1, i)) * s + k * t]; for (let i = -r; i <= r; i++) sum += at(i); for (let i = 0; i < W; i++) { out[i * s + k * t] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); } } src = out; } return src; };
const alan = (q, o, w) => { const h = new Float32Array(w * w); for (let z = 0; z < w; z++) for (let x = 0; x < w; x++) h[x + z * w] = elAt(q, ...inv(x + o, z + o)); return blur(h, 34, w); };
const eski = alan(el, 0, OW); let mn = 1e9; for (const v of eski) mn = Math.min(mn, v);
const hf = alan(eg, A0, W), gy = new Int16Array(WW); // eski bölge aynen kalır; dışarısı sınırdaki farkı 160 blokta eriterek ona bağlanır
{ const yn = hf.slice(), fark = (x, z) => eski[x + z * OW] - yn[I(x, z)]; for (let z = A0; z < A1; z++) for (let x = A0; x < A1; x++) { const cx = Math.max(0, Math.min(OW - 1, x)), cz = Math.max(0, Math.min(OW - 1, z)), d = Math.hypot(x - cx, z - cz), i = I(x, z), t = Math.max(0, 1 - d / 160), k = t * t * (3 - 2 * t); const v = (d ? yn[i] + fark(cx, cz) * k : eski[cx + cz * OW]) + 20 - mn; hf[i] = d && v < 16 ? 10 + 6 * Math.exp((v - 16) / 6) : v; gy[i] = Math.round(hf[i]); } }

// ---- geometri yardımcıları ----
const ways = osm.filter(o => o.type === 'way' && o.geometry).map(o => ({ id: o.id, t: o.tags || {}, p: o.geometry.map(ll) }));
for (const o of osm) if (o.type === 'relation' && o.members) for (const m of o.members) if (m.role === 'outer' && m.geometry && m.geometry.length > 3) ways.push({ id: m.ref, t: o.tags || {}, p: m.geometry.map(ll) });
const nodes = osm.filter(o => o.type === 'node' && o.tags).map(o => ({ t: o.tags, p: ll(o) }));
const pip = (x, z, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [e, f] = q[j]; if ((b > z) !== (f > z) && x < (e - a) * (z - b) / (f - b) + a) c = !c; } return c; };
const bbox = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
const cells = p => { const [a, b, c, d] = bbox(p), r = []; for (let z = Math.max(A0, Math.floor(b)); z <= Math.min(A1 - 1, d); z++) for (let x = Math.max(A0, Math.floor(a)); x <= Math.min(A1 - 1, c); x++) if (pip(x + .5, z + .5, p)) r.push([x, z]); return r; };
const cen = p => { const [a, b, c, d] = bbox(p); return [(a + c) / 2, (b + d) / 2]; };
function stroke(p, w, f) { let along = 0; const r = w / 2; for (let i = 1; i < p.length; i++) { const [x0, z0] = p[i - 1], [x1, z1] = p[i], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (!L) continue; for (let z = Math.max(A0, Math.floor(Math.min(z0, z1) - r)); z <= Math.min(A1 - 1, Math.max(z0, z1) + r); z++) for (let x = Math.max(A0, Math.floor(Math.min(x0, x1) - r)); x <= Math.min(A1 - 1, Math.max(x0, x1) + r); x++) { const px = x + .5 - x0, pz = z + .5 - z0; const u = Math.max(0, Math.min(1, (px * dx + pz * dz) / (L * L))); const d = Math.hypot(px - u * dx, pz - u * dz); if (d <= r) f(x, z, d, along + u * L, (px * dz - pz * dx) / L); } along += L; } }

// ---- yüzey boyama ----
const surf = new Uint8Array(W * W).fill(B.GRASS), zone = new Uint8Array(W * W); // zone: 1 park, 2 site, 3 yol, 4 yaya, 5 otopark, 6 saha, 7 havuz, 8 bina, 9 kaldırım, 10 boş arsa
const fill = (w, b, zn) => { for (const [x, z] of cells(w.p)) { surf[I(x, z)] = b; if (zn) zone[I(x, z)] = zn; } };
const closed = w => w.p.length > 3 && Math.hypot(w.p[0][0] - w.p.at(-1)[0], w.p[0][1] - w.p.at(-1)[1]) < .5;
const sites = ways.filter(w => w.t.landuse === 'residential' && closed(w));
for (const w of ways) if (closed(w)) { if (w.t.landuse === 'industrial' || w.t.landuse === 'commercial') fill(w, B.CONCRETE, 10); if (w.t.landuse === 'construction') fill(w, B.SAND, 10); }
for (const w of sites) fill(w, B.GRASS, 2);
for (const w of ways) if (closed(w) && (w.t.leisure === 'park' || w.t.leisure === 'garden' || w.t.landuse === 'forest' || w.t.natural === 'scrub')) fill(w, B.GRASS, 1);
for (const w of ways) if (closed(w) && /school|hospital/.test(w.t.amenity || '')) for (const [x, z] of cells(w.p)) if (hash(x >> 3, z >> 3, 4) > .3) { surf[I(x, z)] = B.PAVE; zone[I(x, z)] = 9; }
for (const w of ways) if (closed(w) && w.t.amenity === 'parking' && !/underground|multi-storey/.test(w.t.parking || '')) fill(w, B.ASPHALT, 5);
for (const w of ways) if (closed(w)) {
  const l = w.t.leisure;
  if (l === 'playground' || l === 'fitness_station') fill(w, B.TARTAN, 6);
  if (l === 'pitch' || l === 'track') { const c = w.t.sport || '', b = /basket|volley/.test(c) ? B.COURT_B : /tennis/.test(c) ? B.TARTAN : B.COURT_G; if (l === 'track') fill(w, B.TARTAN, 6); else { const cs = cells(w.p), set = new Set(cs.map(a => I(...a))); const bb = bbox(w.p); for (const [x, z] of cs) { const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => !set.has(I(x + d[0], z + d[1]))); const mid = bb[2] - bb[0] > bb[3] - bb[1] ? x === Math.round((bb[0] + bb[2]) / 2) : z === Math.round((bb[1] + bb[3]) / 2); surf[I(x, z)] = edge || mid ? B.WHITE : b; zone[I(x, z)] = 6; } } }
}
const RW = { motorway: 11, motorway_link: 6, primary: 9, primary_link: 6, secondary: 9, secondary_link: 6, tertiary: 9, tertiary_link: 6, residential: 7, living_street: 6, service: 5, track: 3 };
const FW = { footway: 2.4, pedestrian: 5, steps: 2.6, path: 2, cycleway: 2.6 };
const under = w => w.t.tunnel || +w.t.layer < 0 || w.t.indoor;
const roads = ways.filter(w => RW[w.t.highway] && !under(w)), foots = ways.filter(w => FW[w.t.highway] && !under(w));
for (const w of foots) if (w.t['area'] === 'yes') fill(w, B.PAVE, 4);
for (const w of foots) stroke(w.p, FW[w.t.highway], (x, z) => { const i = I(x, z); if (zone[i] === 5 || zone[i] === 6) return; surf[i] = w.t.highway === 'cycleway' ? B.COURT_B : zone[i] === 2 || zone[i] === 1 ? B.PAVE_RED : B.PAVE; zone[i] = 4; });
for (const w of roads) if (/primary|secondary|tertiary|residential|living/.test(w.t.highway)) stroke(w.p, RW[w.t.highway] + 4, (x, z) => { surf[I(x, z)] = B.PAVE; zone[I(x, z)] = 9; });
for (const w of roads) stroke(w.p, RW[w.t.highway], (x, z) => { surf[I(x, z)] = B.ASPHALT; zone[I(x, z)] = 3; });
for (const w of roads) if (/primary|secondary|tertiary|motorway$/.test(w.t.highway)) stroke(w.p, 1.1, (x, z, d, a) => { if (a % 9 < 4) surf[I(x, z)] = B.LINE; });
for (const n of nodes) if (n.t.highway === 'crossing') { // yaya geçidi
  let best = null; for (const w of roads) for (let i = 1; i < w.p.length; i++) { const [x0, z0] = w.p[i - 1], [x1, z1] = w.p[i], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((n.p[0] - x0) * dx + (n.p[1] - z0) * dz) / L / L)), d = Math.hypot(n.p[0] - x0 - u * dx, n.p[1] - z0 - u * dz); if (!best || d < best[0]) best = [d, dx / L, dz / L]; }
  if (!best || best[0] > 3) continue; const [, dx, dz] = best;
  for (let z = -7; z <= 7; z++) for (let x = -7; x <= 7; x++) { const X = Math.floor(n.p[0]) + x, Z = Math.floor(n.p[1]) + z; if (!inb(X, Z) || zone[I(X, Z)] !== 3) continue; const a = x * dx + z * dz, o = x * dz - z * dx; if (Math.abs(a) < 1.8 && Math.abs(o) < 6.5) surf[I(X, Z)] = ((Math.round(o) % 2) + 2) % 2 ? B.LINE : B.ASPHALT; }
}
// ailenin yapı yaptığı yerlere yeni ayrıntı koyma (data/koru.json: [x0, z0, x1, z1])
const koru = fs.existsSync(path.join(ROOT, 'data/koru.json')) ? rd('koru.json') : [], inbK = (x, z) => inb(x, z) && !koru.some(k => x >= k[0] && x <= k[2] && z >= k[1] && z <= k[3]);
const bolme = parklar({ ways, nodes, roads, closed, cells, bbox, I, inb: inbK, surf, zone, gy, pip, RW, B, parkYolu: cfg.otoparkYollari }); // otopark bölmeleri: [x, z, en, boy, yön]
// ---- zemin ----
const V = new Uint8Array(W * W * H), P3 = (x, y, z) => I(x, z) + y * WW;
const set = (x, y, z, b) => { if (inb(x, z) && y > 0 && y < H) V[P3(x, y, z)] = b; }, get = (x, y, z) => inb(x, z) && y >= 0 && y < H ? V[P3(x, y, z)] : 0;
for (let z = A0; z < A1; z++) for (let x = A0; x < A1; x++) { const h = gy[I(x, z)]; V[P3(x, 0, z)] = B.BEDROCK; for (let y = 1; y < h; y++) V[P3(x, y, z)] = y < h - 3 ? B.STONE : B.DIRT; V[P3(x, h, z)] = surf[I(x, z)]; }
for (const w of ways) if (closed(w) && (w.t.leisure === 'swimming_pool' || w.t.natural === 'water' || w.t.amenity === 'fountain')) { const cs = cells(w.p), st = new Set(cs.map(a => I(...a))); let y = 999; for (const [x, z] of cs) y = Math.min(y, gy[I(x, z)]); for (const [x, z] of cs) { const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => !st.has(I(x + d[0], z + d[1]))); for (let k = y; k <= gy[I(x, z)] + 1; k++) set(x, k, z, 0); gy[I(x, z)] = y; zone[I(x, z)] = 7; if (edge) set(x, y, z, B.MARBLE); else { set(x, y, z, B.WATER); set(x, y - 1, z, B.WATER); set(x, y - 2, z, B.COURT_B); } } }

// ---- binalar ----
const meta = { signs: [], labels: [], parked: [], traffic: [], flowers: [], lamps: 0, sites: [], roads: [], rot: cfg.izgaraAcisi };
const kam = sites.find(w => w.id === 856616013), kamBB = bbox(kam.p);
const blds = ways.filter(w => w.t.building && closed(w));
const siteOf = p => { const [x, z] = cen(p); return sites.find(s => pip(x, z, s.p)); };
for (const b of blds) { b.site = siteOf(b.p); b.lv = +b.t['building:levels'] || (parseFloat(b.t.height) / 3 | 0) || 0; }
const siteAvg = new Map(); for (const b of blds) if (b.site && b.lv) { const a = siteAvg.get(b.site) || []; a.push(b.lv); siteAvg.set(b.site, a); }
const PAL = [[B.PLASTER, B.PLASTER_W], [B.PLASTER_W, B.PLASTER_P], [B.PLASTER_Y, B.PLASTER_W], [B.PLASTER, B.PLASTER_P], [B.PLASTER_W, B.PLASTER_G], [B.PLASTER_G, B.PLASTER_W], [B.PLASTER_W, B.PLASTER_B], [B.PLASTER_P, B.PLASTER]];
const bid = new Int32Array(W * W).fill(-1);
blds.forEach((b, i) => { b.c = cells(b.p); for (const [x, z] of b.c) if (bid[I(x, z)] < 0) bid[I(x, z)] = i; });
const D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]];
let built = 0;
blds.forEach((b, bi) => {
  const cs = b.c.filter(([x, z]) => bid[I(x, z)] === bi); if (cs.length < 6) return; built++;
  const inside = (x, z) => inb(x, z) && bid[I(x, z)] === bi, area = cs.length, isK = b.site === kam, name = b.t.name || '', ty = b.t.building;
  let base = 0; for (const [x, z] of cs) base += gy[I(x, z)]; base = Math.round(base / area);
  let L = b.lv; const sn = b.site?.t.name || '';
  if (cfg.binaKat[b.t['addr:housenumber']] && isK) L = cfg.binaKat[b.t['addr:housenumber']];
  if (!L) for (const [k, v] of Object.entries(cfg.siteKat)) if (sn.startsWith(k)) { L = v; break; }
  if (!L && siteAvg.has(b.site)) { const a = siteAvg.get(b.site); L = Math.round(a.reduce((s, v) => s + v, 0) / a.length); }
  if (!L) L = ty === 'apartments' ? (area > 900 ? 12 : 8) : /commercial|office/.test(ty) ? 5 : /school|kinder|dorm|civic/.test(ty) ? 4 : ty === 'hospital' ? 8 : ty === 'retail' ? 3 : area < 70 ? 1 : area < 160 ? 3 : area < 500 ? 5 : 3;
  // çarşı ve AVM'ler alçaktır: harita verisi ya da site ortalaması apartman boyu verse de sınırı aşmaz
  const carsi = b.t.shop === 'mall' || ty === 'retail' || /AVM|Çarşı/.test(name) && !/apart/.test(ty);
  if (carsi) { const e = L; L = cfg.carsiKat?.[name] || Math.min(L, cfg.carsiEnFazlaKat || 3); if (e !== L) console.log('çarşı', b.id, name || '(adsız)', e, '->', L, 'site:', sn || '-', 'yer:', cs[0].join()); }
  // kenar koşuları (cephe)
  const runs = []; const edge = new Map(); let maxd = 0; const dist = new Map();
  for (const [x, z] of cs) for (let d = 0; d < 4; d++) if (!inside(x + D4[d][0], z + D4[d][1])) edge.set(I(x, z), (edge.get(I(x, z)) || 0) | 1 << d);
  let q = [...edge.keys()]; for (const k of q) dist.set(k, 0); while (q.length) { const n = []; for (const k of q) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = XK(k) + dx, Z = ZK(k) + dz; if (inside(X, Z) && !dist.has(I(X, Z))) { dist.set(I(X, Z), dist.get(k) + 1); maxd = dist.get(I(X, Z)); n.push(I(X, Z)); } } q = n; }
  const seen = new Set();
  for (const [x, z] of cs) for (let d = 0; d < 4; d++) { if (!((edge.get(I(x, z)) || 0) >> d & 1)) continue; const t = d % 2 ? [1, 0] : [0, 1]; const ok = (a, c) => inside(a, c) && (edge.get(I(a, c)) || 0) >> d & 1; if (ok(x - t[0], z - t[1])) continue; const r = { d, t, x, z, n: 0 }; while (ok(x + t[0] * r.n, z + t[1] * r.n)) r.n++; runs.push(r); }
  if (/mosque/.test(ty) || /Cami$/.test(name)) return mosque(cs, base, b, inside);
  if (ty === 'roof') { for (const [x, z] of cs) { set(x, base + 5, z, B.PLASTER_W); if ((edge.get(I(x, z)) || 0) && (x + z) % 7 === 0) for (let y = gy[I(x, z)] + 1; y < base + 5; y++) set(x, y, z, B.POLE); } return; }
  // giriş: yola/otoparka en yakın geniş cephe
  let door = null; for (const r of runs) { if (r.n < 5) continue; const m = r.n >> 1, x = r.x + r.t[0] * m, z = r.z + r.t[1] * m, [ox, oz] = D4[r.d]; let s = Math.min(r.n, 12) * .4; for (let k = 1; k <= 14; k++) { const X = x + ox * k, Z = z + oz * k; if (!inb(X, Z)) break; if (bid[I(X, Z)] >= 0) { s -= 12 - k; break; } const zn = zone[I(X, Z)]; if (zn === 3 || zn === 4 || zn === 5 || zn === 9) { s += 18 - k; break; } } if (!door || s > door.s) door = { s, x, z, ox, oz, d: r.d }; }
  const y0 = door && inb(door.x + door.ox * 2, door.z + door.oz * 2) ? Math.max(base - 3, Math.min(base + 3, gy[I(door.x + door.ox * 2, door.z + door.oz * 2)])) : base;
  L = Math.max(1, Math.min(L, Math.floor((HO - y0 - 14) / 3)));
  const slab = f => f === 0 ? 0 : 4 + 3 * (f - 1), top = y0 + slab(L);
  const [m1, m2] = isK ? [B.PLASTER_W, B.PLASTER_P] : PAL[Math.abs(strh(sn || String(b.id >> 3))) % PAL.length];
  const office = L > 14 || /commercial|office|hospital/.test(ty) || /Plaza|Tower|Metropol|Blok$/.test(name) && L > 12, win = isK ? B.GLASS : office ? B.CURTAIN : B.WINDOW;
  for (const [x, z] of cs) {
    const i = I(x, z), ed = edge.get(i), g = gy[i];
    for (let y = Math.min(g, y0); y <= Math.max(top, g); y++) set(x, y, z, 0);
    for (let y = Math.max(1, Math.min(g, y0) - 1); y < y0; y++) set(x, y, z, ed ? B.CONCRETE : B.STONE);
    for (let f = 0; f <= L; f++) set(x, y0 + slab(f), z, ed && f ? m1 : f === 0 ? B.MARBLE : isK ? B.PLANKS : B.CONCRETE);
    if (ed) for (let f = 0; f < L; f++) for (let y = slab(f) + 1; y < slab(f + 1); y++) set(x, y0 + y, z, f === 0 && !isK ? B.CONCRETE : m1);
    zone[i] = 8;
  }
  for (const r of runs) { // pencereler ve balkonlar
    const at = k => [r.x + r.t[0] * k, r.z + r.t[1] * k], [ox, oz] = D4[r.d];
    if (r.n < 3) continue;
    const pad = office ? 1 : (r.n % 4 === 3 || r.n % 4 === 2) ? 1 : r.n % 4 === 0 ? 1 : 2;
    const balc = !office && L >= 4 && ty !== 'school' && r.n >= 9 && area > 120, bs = balc ? (r.n >> 1) - 2 : 0;
    for (let k = 0; k < r.n; k++) { const [x, z] = at(k); const isB = balc && k >= bs && k < bs + 5;
      const wcol = office ? k > 0 && k < r.n - 1 : r.n < 5 ? k === r.n >> 1 : k >= pad && k < r.n - 1 && (k - pad) % 4 < 2;
      for (let f = 0; f < L; f++) { const a = y0 + slab(f) + 1, hh = slab(f + 1) - slab(f) - 1;
        if (wcol || isB) for (let h = 0; h < hh; h++) if (f || h < 2 || office) set(x, a + (f ? h : h + (office ? 0 : 1)), z, win);
        if (!wcol && !isB && (k - pad) % 4 === 2 && f && r.n > 6 && !office) for (let h = 0; h < hh; h++) set(x, a + h, z, m2);
        if (isB && f) { if (k === bs + 1) for (let h = 0; h < 2; h++) set(x, a + h, z, isK ? 0 : win); for (let o = 1; o <= 2; o++) { const X = x + ox * o, Z = z + oz * o; if (!inb(X, Z) || bid[I(X, Z)] >= 0 || a <= gy[I(X, Z)] + 2) continue; set(X, a - 1, Z, m2); if (o === 2 || k === bs || k === bs + 4) set(X, a, Z, isK ? B.RAIL : B.FENCE); } }
      } }
  }
  // asansör çekirdeği
  let core = null; for (const [k, d] of dist) { const x = XK(k), z = ZK(k); if (d < Math.min(4, maxd)) continue; const s = door ? Math.abs(x - door.x) + Math.abs(z - door.z) : 0; if (!core || s < core.s) core = { s, x, z }; }
  const flat = L > 13 || office || /school|retail|yes|dorm|civic|kinder/.test(ty) && area > 500 || L < 2;
  if (core && L > 1 && maxd >= 2) {
    if (isK) for (let f = 0; f < L; f++) rooms(cs, edge, core, y0 + slab(f), slab(f + 1) - slab(f) - 1, f, inside, bi);
    for (let f = 0; f <= (flat ? L : L - 1); f++) { const y = y0 + slab(f); set(core.x, y, core.z, B.LIFT); set(core.x, y + 1, core.z, 0); set(core.x, y + 2, core.z, 0); }
  }
  b.ic = { y0, L, door, core, runs, isK, inside, slab }; // tools/ic-mekan.mjs için
  // çatı
  if (flat) { for (const [x, z] of cs) if (get(x, top, z) !== B.LIFT) set(x, top, z, edge.has(I(x, z)) ? m1 : B.GRAVEL); for (const k of edge.keys()) set(XK(k), top + 1, ZK(k), m2); }
  else {
    const eave = new Set(); for (const k of edge.keys()) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = XK(k) + dx, Z = ZK(k) + dz; if (inb(X, Z) && bid[I(X, Z)] < 0) eave.add(I(X, Z)); }
    for (const k of eave) set(XK(k), top, ZK(k), B.ROOF);
    for (const [x, z] of cs) { const d = dist.get(I(x, z)), h = Math.min(5, d + 1 >> 1); for (let y = 1; y <= Math.max(1, h); y++) set(x, top + y, z, y === h || y === h - 1 || !h ? B.ROOF : B.CONCRETE); }
    if (core && L > 3) for (let y = 1; y < 8; y++) set(core.x + 2, top + y, core.z, B.BRICK); // baca
  }
  // kapı
  if (door) { const { x, z, ox, oz, d } = door, tx = Math.abs(oz), tz = Math.abs(ox);
    for (let k = -2; k <= 2; k++) for (let y = 1; y <= 3; y++) if (inside(x + tx * k, z + tz * k)) set(x + tx * k, y0 + y, z + tz * k, Math.abs(k) === 2 || y === 3 ? B.BRICK : k === 0 ? (d % 2 ? B.DOOR_X : B.DOOR_Z) : B.GLASS);
    for (let k = -2; k <= 2; k++) for (let o = 1; o <= 4; o++) { const X = x + tx * k + ox * o, Z = z + tz * k + oz * o; if (!inb(X, Z) || bid[I(X, Z)] >= 0) continue; const zn = zone[I(X, Z)], g = gy[I(X, Z)]; if (zn === 3 || zn === 5) break; for (let y = Math.min(g, y0); y <= y0; y++) set(X, y, Z, y === y0 ? B.PAVE : B.CONCRETE); for (let y = y0 + 1; y <= Math.max(g, y0 + 3); y++) set(X, y, Z, 0); gy[I(X, Z)] = y0; zone[I(X, Z)] = 4; if (o < 3 && L > 1) set(X, y0 + 4, Z, o === 1 && k === 0 ? B.LAMP : m2); }
    if (L > 1) for (const k of [-2, 2]) { const X = x + tx * k * 1.5 | 0, Z = z + tz * k * 1.5 | 0; void X; void Z; }
    const no = b.t['addr:housenumber'], label = name || (isK && no ? no + ' Blok' : no && b.site ? 'No ' + no : ''); if (label && L > 1) meta.signs.push({ s: label, x: x + .5 + ox * (L > 1 ? 2.56 : .56), y: y0 + 4.5, z: z + .5 + oz * (L > 1 ? 2.56 : .56), d, k: isK ? 1 : 0 });
  }
  if (name && L > 1) meta.labels.push({ s: name, x: cen(b.p)[0] | 0, z: cen(b.p)[1] | 0, y: top + 6, r: Math.sqrt(area) });
});
function rooms(cs, edge, c, y, hh, f, inside, bi) { // Kamelya 1 daire içleri
  const fur = [[], [], [], []];
  for (const [x, z] of cs) { if (edge.has(I(x, z))) continue; const dx = x - c.x, dz = z - c.z, ax = Math.abs(dx), az = Math.abs(dz), m = Math.max(ax, az);
    const wall = m === 3 && !(dz === 1 && ax === 3) && !(dz === -2 && ax === 3) || m > 3 && (dx === 0 || dz === 0);
    if (wall && f) for (let h = 1; h <= hh; h++) set(x, y + h, z, B.PLASTER);
    else if (m > 3 && f) { const nearW = D4.filter(d => edge.has(I(x + d[0], z + d[1]))).length; if (nearW) fur[(dx > 0 ? 1 : 0) + (dz > 0 ? 2 : 0)].push([x, z, nearW]); }
    else if (!f && m === 5 && (dx * dz) % 5 === 0 && ax === az) for (let h = 1; h <= hh; h++) set(x, y + h, z, B.MARBLE); }
  if (!f) { set(c.x + 2, y + 1, c.z + 2, B.LAMP); set(c.x - 2, y + 1, c.z - 2, B.HEDGE); return; }
  fur.forEach((L, qd) => { const wool = [B.RED, B.BLUE, B.GREEN, B.PURPLE, B.PINK, B.YELLOW][hash(bi, f, qd) * 6 | 0]; L.sort((a, b) => b[2] - a[2] || hash(a[0], a[1]) - hash(b[0], b[1])); const items = [B.LAMP, B.CHEST, B.BOOKS, B.TABLE, wool, B.FURNACE]; L.slice(0, items.length).forEach(([x, z], i) => { if (get(x, y + 1, z) === 0 && Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) > 4) set(x, y + 1, z, items[i]); if (items[i] === B.BOOKS) set(x, y + 2, z, B.BOOKS); }); for (const [x, z] of L.slice(items.length)) { const n = D4.find(d => L.some(q => q[0] === x + d[0] && q[1] === z + d[1]) && !get(x + d[0], y + 1, z + d[1])); if (n && !get(x, y + 1, z)) { set(x, y + 1, z, B.BED_HEAD); set(x + n[0], y + 1, z + n[1], B.BED_FOOT); break; } } });
}
function mosque(cs, base, b, inside) {
  const [a, bz, c, d] = bbox(b.p), cx = Math.round((a + c) / 2), cz = Math.round((bz + d) / 2), R = Math.max(4, Math.min(12, Math.floor(Math.min(c - a, d - bz) / 2) - 2)), hh = 9;
  for (const [x, z] of cs) { zone[I(x, z)] = 8; const ed = D4.some(d => !inside(x + d[0], z + d[1])); for (let y = Math.min(gy[I(x, z)], base); y <= Math.max(gy[I(x, z)], base + hh); y++) set(x, y, z, y < base ? B.CONCRETE : y === base ? B.PLANKS : y === base + hh ? B.PLASTER_W : ed ? ((x + z) % 5 < 2 && y > base + 2 && y < base + 7 ? B.WINDOW : B.MARBLE) : 0); if (!ed) { set(x, base, z, B.RED); } }
  for (let y = 0; y <= R + 2; y++) for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) { const r = y < 3 ? R - .2 : Math.sqrt(Math.max(0, R * R - (y - 2) ** 2)), q = Math.hypot(x, z); if (q < r + .3 && q >= r - 1.6) set(cx + x, base + hh + y, cz + z, y < 3 ? (y === 1 && (x + z & 1) ? B.WINDOW : B.MARBLE) : B.PLASTER_G); else if (q < r) set(cx + x, base + hh + y, cz + z, 0); }
  for (let y = 0; y < 4; y++) set(cx, base + hh + R + 2 + y, cz, B.GOLD);
  const mx = Math.round(a) - 1, mz = Math.round(bz) - 1; for (let y = 0; y < 44; y++) { const r = y < 6 ? 2 : y === 26 || y === 27 ? 2.6 : y > 36 ? Math.max(.4, 1.6 - (y - 36) * .22) : 1.5; for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, z) <= r) { set(mx + x, base + y, mz + z, y > 36 ? B.PLASTER_G : B.PLASTER_W); if (y < 2) zone[I(mx + x, mz + z)] = 8; } if (y === 28) for (const [ox, oz] of D4) set(mx + ox * 2, base + 28, mz + oz * 2, B.LAMP); }
  const dx = Math.round(a + (c - a) / 2); for (let z = Math.floor(bz) - 2; z < bz + 5; z++) for (let k = 0; k < 2; k++) for (let y = 1; y < 4; y++) set(dx + k, base + y, z, 0);
  meta.labels.push({ s: b.t.name && b.t.name !== 'Cami' ? b.t.name : 'Cami', x: cx, z: cz, y: base + hh + R + 8, r: 25 });
}

icMekan({ B, set, get, inb, I, XZ, gy, zone, hash, D4, meta, blds, bid, ways, nodes, closed, pip, cen }); // okul, market ve dükkân içleri
// ---- otobüs hatları ve duraklar ----
Object.assign(meta, hatlar({ nodes, roads, RW, I, inb: inbK, zone, gy, bid, set, get, B, meta, A0, A1, kam: cen(kam.p), hash }));

// ---- madenler ve mağaralar ----
for (const dis of [0, 1]) { let sd = dis ? 9191 : 4242; const kat = dis ? (WW - OW * OW) / (OW * OW) : 1, yer = () => dis ? A0 + 4 + R() * (W - 8) : R() * OW, ic = (x, z) => (x >= 0 && z >= 0 && x < OW && z < OW) !== !!dis; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const vein = (ore, n, y0, y1, k) => { for (let i = 0; i < n * kat; i++) { let x = Math.floor(yer()), z = Math.floor(yer()); if (!ic(x, z)) { if (dis) i -= .5; continue; } let y = y0 + R() * (Math.min(y1, gy[I(x, z)] - 4) - y0) | 0; for (let q = 0; q < k; q++) { if (ic(x, z) && get(x, y, z) === B.STONE) set(x, y, z, ore); const a = R() * 3 | 0, d = R() < .5 ? 1 : -1; if (a === 0) x += d; else if (a === 1) y += d; else z += d; } } };
  vein(B.COAL_ORE, 26000, 2, 90, 9); vein(B.IRON_ORE, 17000, 2, 70, 6); vein(B.GOLD_ORE, 5000, 2, 24, 5); vein(B.DIAMOND_ORE, 3600, 1, 14, 5); vein(B.RS_ORE, 9000, 1, 16, 7); vein(B.LAPIS_ORE, 4200, 4, 32, 5);
  for (let i = 0; i < 420 * (dis ? 3.3 : 1); i++) { let x = yer(), z = yer(), a = R() * 6.283, y = 6 + R() * 26, vy = 0; const n = 50 + R() * 90; for (let q = 0; q < n; q++) { const r = 1.5 + Math.sin(q * .2 + i) * .8 + .3; a += (R() - .5) * .7; vy = vy * .8 + (R() - .5) * .3; x += Math.cos(a); z += Math.sin(a); y = Math.max(4, y + vy); for (let c = -3; c <= 3; c++) for (let b = -3; b <= 3; b++) for (let d = -3; d <= 3; d++) if (d * d + b * b + c * c <= r * r) { const X = Math.floor(x + d), Y = Math.floor(y + b), Z = Math.floor(z + c); if (inb(X, Z) && ic(X, Z) && Y < gy[I(X, Z)] - 7 && Y > 1) { const o = get(X, Y, Z); if (o === B.STONE || o >= B.COAL_ORE && o <= B.DIAMOND_ORE || o === B.RS_ORE || o === B.LAPIS_ORE) set(X, Y, Z, Y <= 5 ? B.LAVA : 0); } } } }
  let ob = 0; for (let y = 2; y <= 5; y++) for (let z = A0 + 1; z < A1 - 1; z++) for (let x = A0 + 1; x < A1 - 1; x++) if (ic(x, z) && get(x, y, z) === B.LAVA && hash(x >> 2, y, z >> 2) < .16) { set(x, y, z, B.OBSIDIAN); ob++; } console.log('mağara obsidyeni', ob); }

// ---- otopark araçları ----
const CAR = ['#e8e8e8', '#f4f4f4', '#22252a', '#8a8f96', '#a3161c', '#1d3f7a', '#5a5f66', '#c9ccd1', '#2f5d44', '#d99a20'];
for (const [x, z, lx, lz, yon] of bolme) { let ok = hash(x, z, 9) < .7, y = -1, y2 = 999; for (let a = 0; a < lx; a++) for (let c = 0; c < lz; c++) { const i = I(x + a, z + c); if (!inb(x + a, z + c) || zone[i] !== 5 || get(x + a, gy[i] + 1, z + c)) { ok = false; continue; } y = Math.max(y, gy[i]); y2 = Math.min(y2, gy[i]); } if (!ok || y - y2 > 1) continue; for (let a = 0; a < lx; a++) for (let c = 0; c < lz; c++) set(x + a, y + 1, z + c, B.BARRIER); meta.parked.push([x + lx / 2, y + 1, z + lz / 2, yon, CAR[hash(x, z, 5) * CAR.length | 0]]); }

// ---- site çitleri ve tabelalar ----
for (const s of sites) { if (!s.t.name) continue; const [cx, cz] = cen(s.p); const isK = s === kam, cs = cells(s.p), st = new Set(cs.map(a => I(...a))); meta.sites.push({ s: s.t.name, p: s.p.map(p => p.map(v => Math.round(v))) }); meta.labels.push({ s: s.t.name, x: cx | 0, z: cz | 0, y: gy[I(Math.max(A0, Math.min(A1 - 1, cx | 0)), Math.max(A0, Math.min(A1 - 1, cz | 0)))] + 42, r: 60, site: 1 });
  let gate = null;
  for (const [x, z] of cs) { const out = D4.find(d => !st.has(I(x + d[0], z + d[1]))); if (!out) continue; const i = I(x, z), zn = zone[i]; if (zn === 3) { if (isK && inb(x + out[0] * 4, z + out[1] * 4)) { (gate ||= []).push([x, z, out]); } continue; } if (zn !== 2 && zn !== 1) continue; const y = gy[i]; if (get(x, y + 1, z)) continue; set(x, y, z, B.CONCRETE); set(x, y + 1, z, B.HEDGE); if (isK) set(x, y + 1, z, B.PLASTER_W), set(x, y + 2, z, B.FENCE); zone[i] = 11; }
  if (gate) { const used = []; for (const [x, z, o] of gate) { if (used.some(u => Math.hypot(u[0] - x, u[1] - z) < 16)) continue; used.push([x, z]); const t = [Math.abs(o[1]), Math.abs(o[0])]; const Y = gy[I(x, z)]; for (const k of [-5, 5]) { const X = x + t[0] * k, Z = z + t[1] * k; for (let y = Math.min(Y, gy[I(X, Z)]); y < Y + 7; y++) set(X, y, Z, B.PLASTER_W); } for (let k = -5; k <= 5; k++) for (let y = 6; y < 8; y++) set(x + t[0] * k, Y + y, z + t[1] * k, B.PLASTER_P); for (const sg of [1, -1]) meta.signs.push({ s: 'KAMELYA 1 SİTESİ', x: x + .5 + o[0] * sg * .56, y: Y + 7, z: z + .5 + o[1] * sg * .56, d: (D4.findIndex(d => d[0] === o[0] * sg && d[1] === o[1] * sg)), k: 2 }); } }
}
// ---- sokak lambaları, duraklar, banklar, park eşyaları ----
const free = (x, z, r, bad) => { for (let c = -r; c <= r; c++) for (let a = -r; a <= r; a++) if (!inb(x + a, z + c) || bad(zone[I(x + a, z + c)])) return false; return true; };
const lampAt = (x, z) => { const y = gy[I(x, z)]; if (get(x, y + 1, z)) return; for (let k = 1; k < 6; k++) set(x, y + k, z, B.POLE); set(x, y + 6, z, B.LAMP); zone[I(x, z)] = 12; meta.lamps++; };
const lampPts = []; const along = (p, step, off, f) => { let acc = step / 2; for (let i = 1; i < p.length; i++) { const [x0, z0] = p[i - 1], dx = p[i][0] - x0, dz = p[i][1] - z0, L = Math.hypot(dx, dz); while (acc < L) { const x = x0 + dx * acc / L, z = z0 + dz * acc / L; f(Math.floor(x - dz / L * off), Math.floor(z + dx / L * off)); acc += step; } acc -= L; } };
for (const w of [...roads, ...foots.filter(f => f.p.length > 1)]) { const r = RW[w.t.highway], off = r ? r / 2 + 1.2 : 2; along(w.p, r ? 26 : 30, off, (x, z) => { if (!inb(x, z) || lampPts.some(l => Math.abs(l[0] - x) + Math.abs(l[1] - z) < 20)) return; const zn = zone[I(x, z)]; if (zn === 3 || zn >= 5 && zn <= 8) return; lampPts.push([x, z]); lampAt(x, z); }); }
for (const n of nodes) { const x = Math.floor(n.p[0]), z = Math.floor(n.p[1]); if (!inb(x, z) || zone[I(x, z)] === 8) continue; const y = gy[I(x, z)];
  if (n.t.amenity === 'bench' && !get(x, y + 1, z)) set(x, y + 1, z, B.BENCH);
  if (n.t.name && (n.t.amenity || n.t.shop)) meta.labels.push({ s: n.t.name, x, z, y: y + 9, r: 14, poi: 1 }); }
for (const w of ways) if (closed(w) && w.t.leisure === 'playground') { const c = cells(w.p).filter(([x, z]) => zone[I(x, z)] === 6 && free(x, z, 1, v => v !== 6)); if (c.length < 12) continue; const pick = k => c[Math.floor(hash(w.id, k) * c.length)]; const [x, z] = c[c.length >> 1], y = gy[I(x, z)]; for (const [a, d] of [[0, 0], [2, 0], [0, 2], [2, 2]]) for (let h = 1; h < 4; h++) set(x + a, y + h, z + d, B.YELLOW); for (let a = 0; a < 3; a++) for (let d = 0; d < 3; d++) { set(x + a, y + 4, z + d, B.PLANKS); set(x + a, y + 7, z + d, B.RED); } for (const [a, d] of [[0, 0], [2, 0], [0, 2], [2, 2]]) for (let h = 5; h < 7; h++) set(x + a, y + h, z + d, B.POLE); for (let k = 0; k < 4; k++) { set(x + 3 + k, y + 4 - k, z + 1, B.BLUE); set(x - 1 - k, y + 4 - k, z + 1, B.PLANKS); } for (let k = 0; k < 3; k++) { const [a, d] = pick(k); if (!get(a, gy[I(a, d)] + 1, d)) set(a, gy[I(a, d)], d, B.BOUNCE); } }

isiklar({ nodes, roads, RW, I, inb: inbK, zone, gy, set, get, B });
detay({ ways, closed, cells, bbox, foots, FW, I, inb: inbK, zone, surf, gy, set, get, B, hash, free, meta, nodes });

// ---- ağaçlar ----
let trees = 0;
function tree(x, z, t, r0) { const y = gy[I(x, z)]; const h = t === 1 ? 8 + r0 * 5 | 0 : 4 + r0 * 4 | 0; const leaf = t === 1 ? B.PINE : t === 2 ? B.BLOSSOM : B.LEAVES; const put = (a, b, c) => { if (!get(a, b, c)) set(a, b, c, leaf); }; trees++;
  if (t === 1) { for (let k = 2; k <= h + 1; k++) { const r = k > h ? 0 : Math.max(.5, (h - k) / h * 3.2 + (k % 2 ? .5 : -.2)); for (let c = -4; c <= 4; c++) for (let a = -4; a <= 4; a++) if (Math.hypot(a, c) <= r) put(x + a, y + k, z + c); } }
  else { const R = 2.2 + r0 * 1.4, cy = y + h + .5; for (let b = -3; b <= 3; b++) for (let c = -4; c <= 4; c++) for (let a = -4; a <= 4; a++) if (Math.hypot(a, b * 1.25, c) <= R - hash(x + a, z + c, b) * .8) put(x + a, Math.round(cy + b), z + c); }
  for (let k = 1; k <= h; k++) set(x, y + k, z, B.LOG); set(x, y, z, B.DIRT); zone[I(x, z)] = 13; }
for (let gz = A0 + 2; gz < A1; gz += 5) for (let gx = A0 + 2; gx < A1; gx += 5) { const x = gx + (hash(gx, gz, 1) * 4 | 0), z = gz + (hash(gx, gz, 2) * 4 | 0); if (!inb(x, z)) continue; const zn = zone[I(x, z)], p = zn === 1 ? .55 : zn === 2 ? .5 : zn === 0 ? .2 : zn === 9 ? .1 : 0; if (hash(gx, gz, 3) > p || surf[I(x, z)] !== B.GRASS && zn !== 9 || get(x, gy[I(x, z)], z) === B.CONCRETE || get(x, gy[I(x, z)] + 1, z)) continue; if (!free(x, z, 1, v => v === 3 || v === 7 || v === 6 || v === 12) || !free(x, z, 3, v => v === 8) || !free(x, z, 4, v => v === 5) || !free(x, z, 2, v => v === 14)) continue; const r = hash(gx, gz, 6); const inK = pip(x, z, kam.p); tree(x, z, r < .22 ? 1 : r < (inK ? .45 : .27) ? 2 : 0, hash(gx, gz, 7)); }
for (let z = A0; z < A1; z++) for (let x = A0; x < A1; x++) { const i = I(x, z); if (surf[i] !== B.GRASS || zone[i] > 2) continue; const y = gy[i]; if (get(x, y, z) !== B.GRASS || get(x, y + 1, z)) continue; const r = hash(x, z, 11), patch = hash(x >> 3, z >> 3, 12); if (r < .05) set(x, y + 1, z, B.TALLGRASS); else if (patch < .12 && r < .3) set(x, y + 1, z, [B.FLOWER_R, B.FLOWER_Y, B.FLOWER_P][hash(x >> 3, z >> 3, 13) * 3 | 0]); }

// ---- trafik yolları (sunucu saatine bağlı, herkes aynı aracı görür) ----
const key = p => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4), adj = new Map(); const link = (a, b, w) => { if (!adj.has(key(a))) adj.set(key(a), []); adj.get(key(a)).push([b, w]); };
for (const w of roads) if (/primary|secondary|tertiary|residential|living/.test(w.t.highway)) for (let i = 1; i < w.p.length; i++) { if (w.t.oneway !== '-1') link(w.p[i - 1], w.p[i], w); if (w.t.oneway !== 'yes' && w.t.junction !== 'roundabout') link(w.p[i], w.p[i - 1], w); }
const starts = [...adj.values()].flat().map(a => a[0]).filter(p => inb(...p)); let tries = 0;
while (meta.traffic.length < 120 && tries++ < 9000) { let p = starts[hash(tries, 1, 77) * starts.length | 0], len = 0, prev = null, dir = null; const path = [[...p, 0]], seen = new Set(); while (len < 1600) { const o = (adj.get(key(p)) || []).filter(([q]) => (!prev || key(q) !== key(prev)) && inb(...q) && !seen.has(key(q))); if (!o.length) break; let best = null, bs = -9; for (const [q, w] of o) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; const s = (dir ? d[0] * dir[0] + d[1] * dir[1] : 0) + hash(tries, path.length, 5) * 1.2 * (o.indexOf(o.find(a => a[0] === q)) ? 1 : 0); if (s > bs) { bs = s; best = [q, w, L, d]; } } seen.add(key(p)); prev = p; p = best[0]; dir = best[3]; len += best[2]; path.push([...p, best[1].t.oneway === 'yes' ? 0 : 1.7]); } if (len < 260) continue;
  const pts = []; let acc = 0; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); while (acc < L) { const x = a[0] + dx * acc / L - dz / L * b[2], z = a[1] + dz * acc / L + dx / L * b[2]; let y = 0, n = 0; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (inb(Math.floor(x + q), Math.floor(z + r))) { y += gy[I(Math.floor(x + q), Math.floor(z + r))]; n++; } pts.push([+x.toFixed(1), +(y / Math.max(1, n) + 1).toFixed(2), +z.toFixed(1)]); acc += 3; } acc -= L; }
  meta.traffic.push({ v: +(6 + hash(tries, 8) * 5).toFixed(1), o: hash(tries, 9), c: CAR[hash(tries, 10) * CAR.length | 0], k: hash(tries, 11) < .22 ? 'taxi' : 'car', p: pts }); }

// ---- yaya yolları (NPC ve kediler) ----
adj.clear(); for (const w of [...foots, ...roads.filter(r => r.t.highway === 'service' || r.t.highway === 'living_street')]) for (let i = 1; i < w.p.length; i++) { link(w.p[i - 1], w.p[i], w); link(w.p[i], w.p[i - 1], w); }
meta.walkers = []; const ws = [...adj.values()].flat().map(a => a[0]).filter(p => inb(...p) && Math.hypot(p[0] - HW, p[1] - HW) < 1000).sort((a, b) => a[0] - b[0]);
for (let t = 0; meta.walkers.length < 150 && t < 9000; t++) { let p = ws[hash(t, 3, 55) * ws.length | 0], len = 0; const path = [p], seen = new Set(); while (len < 180) { seen.add(key(p)); const o = (adj.get(key(p)) || []).map(a => a[0]).filter(q => inb(...q) && !seen.has(key(q))); if (!o.length) break; const q = o[hash(t, path.length, 56) * o.length | 0]; len += Math.hypot(q[0] - p[0], q[1] - p[1]); path.push(p = q); } if (len < 60) continue;
  const pts = []; let acc = 0, bad = false; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); while (acc < L) { const x = a[0] + dx * acc / L, z = a[1] + dz * acc / L, X = Math.floor(x), Z = Math.floor(z), g = gy[I(X, Z)]; if (zone[I(X, Z)] === 8 || get(X, g + 1, Z)) bad = true; pts.push([+x.toFixed(1), g + 1, +z.toFixed(1)]); acc += 1; } acc -= L; } if (!bad) meta.walkers.push(pts); }

// ---- sokak adları, gizli kamelyalar, başlangıç ----
for (const w of roads) if (w.t.name) meta.roads.push({ s: w.t.name, w: RW[w.t.highway], p: w.p.map(p => p.map(v => Math.round(v))) });
const airTop = (x, z) => { for (let y = HO - 2; y > 0; y--) { const b = get(x, y, z); if (b && b !== B.TALLGRASS && b !== B.FLOWER_R && b !== B.FLOWER_Y && b !== B.FLOWER_P) return [y, b]; } return [0, 0]; };
for (let k = 0; meta.flowers.length < 30 && k < 9000; k++) { const near = k % 3 < 2, x = Math.floor(near ? HW + (hash(k, 1, 31) - .5) * 420 : hash(k, 1, 31) * (OW - 40) + 20), z = Math.floor(near ? HW + (hash(k, 2, 31) - .5) * 420 : hash(k, 2, 31) * (OW - 40) + 20); const [y, b] = airTop(x, z), zn = zone[I(x, z)]; if (![B.GRASS, B.PAVE_RED, B.TARTAN, B.PAVE].includes(b) || zn === 9 || y !== gy[I(x, z)] || meta.flowers.some(f => Math.hypot(f[0] - x, f[2] - z) < 34)) continue; meta.flowers.push([x + .5, y + 1.2, z + .5]); }
let sp = null; const [kx, kz] = [(kamBB[0] + kamBB[2]) / 2, (kamBB[1] + kamBB[3]) / 2]; for (let r = 0; r < 60 && !sp; r++) for (let a = 0; a < 64; a++) { const x = Math.round(kx + Math.cos(a / 64 * 6.283) * r), z = Math.round(kz + Math.sin(a / 64 * 6.283) * r); if ([2, 3, 4, 5].includes(zone[I(x, z)]) && free(x, z, 2, v => v === 8 || v === 13 || v === 11) && airTop(x, z)[0] === gy[I(x, z)]) { sp = [x + .5, gy[I(x, z)] + 1.02, z + .5]; break; } }
meta.pasture = []; for (let k = 0; meta.pasture.length < 60 && k < 20000; k++) { const x = Math.floor(HW + (hash(k, 5, 71) - .5) * (k % 2 ? 360 : 900)), z = Math.floor(HW + (hash(k, 6, 71) - .5) * (k % 2 ? 360 : 900)); if (zone[I(x, z)] <= 2 && surf[I(x, z)] === B.GRASS && free(x, z, 2, v => v > 2) && airTop(x, z)[0] === gy[I(x, z)]) meta.pasture.push([x + .5, gy[I(x, z)] + 1, z + .5]); }
const otlak = []; for (let k = 0; otlak.length < 90 && k < 40000; k++) { const x = Math.floor(HW + (hash(k, 5, 72) - .5) * 2100), z = Math.floor(HW + (hash(k, 6, 72) - .5) * 2100); if (x > 0 && z > 0 && x < OW && z < OW || !inb(x, z)) continue; if (zone[I(x, z)] <= 2 && surf[I(x, z)] === B.GRASS && free(x, z, 2, v => v > 2) && airTop(x, z)[0] === gy[I(x, z)]) otlak.push([x + .5, gy[I(x, z)] + 1, z + .5]); }
// ---- eski geçit: yarım kalmış obsidyen çerçeve + içinde eksik parçalar olan sandık ----
{ let best = null; for (const [x, y, z] of meta.pasture) { const d = Math.hypot(x - kx, z - kz), X = x | 0, Z = z | 0; if (d < 45 || meta.flowers.some(f => Math.hypot(f[0] - x, f[2] - z) < 9)) continue; let ok = 1; for (let a = -3; a <= 4 && ok; a++) for (let b = -2; b <= 2; b++) if (Math.abs(gy[I(X + a, Z + b)] - gy[I(X, Z)]) > 1 || zone[I(X + a, Z + b)] > 2 || airTop(X + a, Z + b)[0] > gy[I(X + a, Z + b)] + 1) { ok = 0; break; } if (ok && (!best || d < best[0])) best = [d, X, gy[I(X, Z)], Z]; }
  if (best) { const [, X, Y, Z] = best; for (let a = -3; a <= 4; a++) for (let b = -2; b <= 2; b++) { for (let y = Y - 2; y <= Y; y++) set(X + a, y, Z + b, hash(a, b, 5) < .7 ? B.NRACK : B.MAGMA); for (let y = Y + 1; y < Y + 8; y++) set(X + a, y, Z + b, 0); } for (let a = -1; a <= 2; a++) for (let y = 0; y <= 4; y++) if (a === -1 || a === 2 || y === 0 || y === 4) set(X + a, Y + y, Z, B.OBSIDIAN); set(X + 2, Y + 4, Z, 0); set(X + 1, Y + 4, Z, 0); set(X + 2, Y + 3, Z, 0); set(X, Y + 4, Z, 0); set(X - 1, Y + 4, Z, 0); set(X + 4, Y + 1, Z + 1, B.CHEST); meta.portal = [X, Y, Z]; meta.portalChest = P3(X + 4, Y + 1, Z + 1); } meta.pasture = meta.pasture.filter(p => !best || Math.hypot(p[0] - best[1], p[2] - best[3]) > 6); console.log('eski geçit', meta.portal); }
// ---- Alt Dünya ----
{ const [x0, x1, z0, z1] = [ND.x0, ND.x1, ND.z0, ND.z1].map(v => v - OF), Y0 = HO, HN = H - HO, sm = t => t * t * (3 - 2 * t), vn = (x, y, z, q) => { const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = sm(x - a), v = sm(y - b), w = sm(z - c), h = (i, j, k) => hash(a + i + q * 131, b + j, c + k), l = (p, r, t) => p + (r - p) * t; return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v), l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w); };
  const SEA = 24, at = (x, y, z) => V[P3(x, Y0 + y, z)], pt = (x, y, z, b) => { V[P3(x, Y0 + y, z)] = b; };
  for (let y = 0; y < HN; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const e = Math.min(x - x0, x1 - 1 - x, z - z0, z1 - 1 - z, y, HN - 1 - y); if (e < 1) { pt(x, y, z, B.BEDROCK); continue; } const n = vn(x / 34, y / 19, z / 34, 1) * .68 + vn(x / 13, y / 9, z / 13, 2) * .32, k = .5 + Math.max(0, 6 - e) * .09 + Math.max(0, y - 74) * .02 + Math.max(0, 9 - y) * .02 - (y > 20 && y < 40 ? .045 : 0); pt(x, y, z, n > k ? (y <= SEA ? B.LAVA : 0) : B.NRACK); }
  let sd = 777; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rx = () => x0 + 4 + R() * (x1 - x0 - 8) | 0, rz = () => z0 + 4 + R() * (z1 - z0 - 8) | 0;
  for (let z = z0 + 2; z < z1 - 2; z++) for (let x = x0 + 2; x < x1 - 2; x++) { const s = vn(x / 22, 3, z / 22, 5); for (let y = 6; y < 60; y++) if (at(x, y, z) === B.NRACK && !at(x, y + 1, z) && s > .6) { for (let k = 0; k < 3; k++) if (at(x, y - k, z) === B.NRACK) pt(x, y - k, z, B.SOUL); } if (at(x, SEA, z) === B.NRACK && hash(x, 9, z) < .35 && (at(x + 1, SEA, z) === B.LAVA || at(x - 1, SEA, z) === B.LAVA || at(x, SEA, z + 1) === B.LAVA || at(x, SEA, z - 1) === B.LAVA)) pt(x, SEA, z, B.MAGMA); }
  for (const [ore, n, k] of [[B.QUARTZ_ORE, 3600, 9], [B.MAGMA, 500, 10], [B.GOLD_ORE, 700, 5]]) for (let i = 0; i < n; i++) { let x = rx(), y = 4 + R() * (HN - 10) | 0, z = rz(); for (let q = 0; q < k; q++) { if (x > x0 + 1 && x < x1 - 2 && z > z0 + 1 && z < z1 - 2 && y > 1 && y < HN - 2 && at(x, y, z) === B.NRACK) pt(x, y, z, ore); const a = R() * 3 | 0, d = R() < .5 ? 1 : -1; if (!a) x += d; else if (a === 1) y += d; else z += d; } }
  let gl = 0; for (let i = 0; i < 9000 && gl < 620; i++) { const x = rx(), z = rz(); let y = SEA + 8 + R() * 50 | 0; if (at(x, y, z)) continue; while (y < HN - 3 && !at(x, y, z)) y++; if (at(x, y, z) !== B.NRACK) continue; gl++; for (let q = 0; q < 26; q++) { const a = x + (R() * 5 - 2 | 0), c = z + (R() * 5 - 2 | 0), b = y - 1 - (R() * R() * 5 | 0); if (!at(a, b, c) && (at(a, b + 1, c) === B.NRACK || at(a, b + 1, c) === B.GLOW)) pt(a, b, c, B.GLOW); } }
  // kale: iki uzun köprü, ortada salon, siğil bahçesi, alevli kulesi
  const fx = x0 + 250, fz = z0 + 140, fy = 40, box = (a, b, c, d, e, f, b0) => { for (let y = b; y <= e; y++) for (let z = c; z <= f; z++) for (let x = a; x <= d; x++) if (x > x0 + 1 && x < x1 - 2 && z > z0 + 1 && z < z1 - 2) pt(x, y, z, b0); };
  for (const [dx, dz, L] of [[1, 0, 90], [-1, 0, 110], [0, 1, 110], [0, -1, 80]]) for (let k = 8; k < L; k++) { const x = fx + dx * k, z = fz + dz * k, px = dz ? 1 : 0, pz = dx ? 1 : 0; for (let o = -3; o <= 3; o++) { const X = x + px * o, Z = z + pz * o; for (let y = fy; y <= fy + 7; y++) pt(X, y, Z, y === fy || Math.abs(o) === 3 && y <= fy + 1 ? B.NBRICK : 0); if (k % 14 < 3 && Math.abs(o) < 3) for (let y = fy - 1; y > 2 && at(X, y, Z) !== B.NRACK; y--) pt(X, y, Z, B.NBRICK); } if (k % 14 === 7) for (const o of [-3, 3]) { pt(x + px * o, fy + 2, z + pz * o, B.NBRICK); pt(x + px * o, fy + 3, z + pz * o, B.GLOW); } }
  box(fx - 9, fy - 1, fz - 9, fx + 9, fy + 11, fz + 9, B.NBRICK); box(fx - 8, fy + 1, fz - 8, fx + 8, fy + 10, fz + 8, 0); for (const [a, b] of [[9, 0], [-9, 0], [0, 9], [0, -9]]) box(fx + a - (a ? 0 : 2), fy + 1, fz + b - (b ? 0 : 2), fx + a + (a ? 0 : 2), fy + 5, fz + b + (b ? 0 : 2), 0); for (const a of [-7, 7]) for (const b of [-7, 7]) { box(fx + a, fy + 1, fz + b, fx + a, fy + 5, fz + b, B.NBRICK); pt(fx + a, fy + 6, fz + b, B.GLOW); }
  box(fx - 6, fy, fz - 6, fx - 3, fy, fz - 3, B.SOUL); for (let a = -6; a <= -3; a++) for (let b = -6; b <= -3; b++) pt(fx + a, fy + 1, fz + b, B.WART2); pt(fx + 5, fy + 1, fz + 6, B.CHEST); pt(fx - 5, fy + 1, fz + 6, B.CHEST); meta.fortChests = [P3(fx + 5, Y0 + fy + 1, fz + 6), P3(fx - 5, Y0 + fy + 1, fz + 6)];
  meta.fort = [fx + .5, Y0 + fy + 1, fz + .5]; let air = 0, la = 0; for (let y = 1; y < HN; y++) for (let z = z0; z < z1; z += 3) for (let x = x0; x < x1; x += 3) { const b = at(x, y, z); if (!b) air++; if (b === B.LAVA) la++; } console.log('alt dünya: hava', (air / (128 * 128 * 96)).toFixed(2), 'lav', (la / (128 * 128 * 96)).toFixed(2), 'ışıltaşı öbeği', gl); }
meta.spawn = sp; meta.center = [kx, gy[I(kx | 0, kz | 0)], kz];
meta.pasture.push(...otlak);
// ---- yaz ----
// otobüs yolunun üstüne sarkan dalları buda
for (const h of meta.otobus) h.p.forEach((p, i) => { const a = h.p[(i + 1) % h.p.length], dx = a[0] - p[0], dz = a[2] - p[2], l = Math.hypot(dx, dz) || 1; for (let t = 0; t < 2; t++) for (const o of [-1.6, -.8, 0, .8, 1.6]) { const x = Math.floor(p[0] + dx * t / 2 - dz / l * o), z = Math.floor(p[2] + dz * t / 2 + dx / l * o); if (!inb(x, z)) continue; for (let y = 1; y < 4; y++) { const b = get(x, Math.floor(p[1]) + y, z); if (b && /LOG|LEAVES|PINE|HEDGE|CHERRY|BLOSSOM/.test(BLOCKS[b].key)) set(x, Math.floor(p[1]) + y, z, 0); } } });
const boy = yaz({ V, meta, ROOT, P3, A0 });
console.log({ built, trees, lamps: meta.lamps, parked: meta.parked.length, traffic: meta.traffic.length, signs: meta.signs.length, walkers: meta.walkers.length, flowers: meta.flowers.length, spawn: sp, ...boy, kam: kamBB.map(Math.round) });
