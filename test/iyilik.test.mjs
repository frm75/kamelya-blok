// node --test test/iyilik.test.mjs   (gerçek harita, bellekte dünya; kayda dokunmaz)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
import { Sim } from '../mobs.mjs'; import { Iyilik } from '../iyilik.mjs'; import { IYI, DESTEK, yazi, sayi, bitti } from '../public/js/iyilik-ortak.js'; import { ESNAF } from '../public/js/esnaf.js'; import { B } from '../public/js/blocks.js'; import { IT, ITEMS } from '../public/js/items.js';
const PUB = path.resolve(import.meta.dirname, '../public'), meta = JSON.parse(fs.readFileSync(path.join(PUB, 'map/meta.json')));
function kur() {
  const st = { edits: {}, players: {} }, sim = new Sim(path.join(PUB, 'map/p'), st.edits), P = new Map(), git = [], her = [], out = [], G = { faz: .3, bas: [] };
  const ekle = (id, name, surv = true) => { const p = { id, name, surv, ws: id, s: [...meta.spawn, 0, 0, 0, 0, 0] }; P.set(id, p); return p; }, motor = { out: (m, to) => out.push([m, to]) };
  const iy = new Iyilik({ sim, motor, st, P, meta, send: (w, m) => git.push([w, m]), all: m => her.push(m), mark() { }, phase: () => G.faz, aile: { ac: (p, k) => G.bas.push(k) } }, PUB), p = ekle(1, 'Ayşe'); iy.sel(p);
  const ver = k => { const g = iy.yeni(p, k); iy.me(p).l = [g]; return g; }, sn = n => { for (let i = 0; i < n * 2; i++) iy.step(.5); }, git_ = q => { p.s[0] = q[0]; p.s[1] = q[1]; p.s[2] = q[2]; };
  return { st, sim, P, git, her, out, G, iy, p, ver, sn, git_, ekle, tamam: k => her.some(m => m.k === 'bitti' && m.g === k && m.id === 1) };
}
test('ilk liste: dört ayrı görev, üç konu da var, tek kişiyken hediye görevi yok', () => { for (let i = 0; i < 40; i++) { const o = kurHizli(); assert.equal(new Set(o.map(g => g.k)).size, 4); assert.equal(new Set(o.map(g => IYI[g.k].konu)).size, 3); assert.ok(!o.some(g => g.k === 'hediye')); for (const g of o) assert.ok(yazi(g) && sayi(g)); } });
let O; const kurHizli = () => { O ||= kur(); O.st.players = {}; O.iy.sel(O.p); return O.iy.me(O.p).l; };
test('çöp: toplanır, kutuya atılınca sayılır', () => {
  const o = kur(); o.ver('cop'); o.sn(12); assert.ok(o.iy.cop.size >= 6, 'çöp ' + o.iy.cop.size); for (const c of o.iy.cop.values()) { const u = o.sim.get(c.p[0], c.p[1] - 1, c.p[2]); assert.ok(u !== B.ASPHALT && u !== B.LINE); }
  const id = [...o.iy.cop.keys()][0]; o.git_([10, 40, 10]); o.iy.msg(o.p, { t: 'iy', k: 'cop', id }); assert.equal(o.iy.me(o.p).tas || 0, 0, 'uzaktan alınmaz');
  for (const [id, c] of [...o.iy.cop].slice(0, 6)) { o.git_(c.p); o.iy.msg(o.p, { t: 'iy', k: 'cop', id }); } assert.equal(o.iy.me(o.p).tas, 6); assert.ok(!o.tamam('cop'));
  const k = o.iy.kutu.find(q => q.y); assert.ok(k, 'yakında kutu var'); o.git_(k.y); o.iy.msg(o.p, { t: 'iy', k: 'kutu' }); assert.ok(o.tamam('cop')); assert.equal(o.iy.me(o.p).tas, 0); assert.equal(o.iy.me(o.p).n, 1); assert.ok(o.G.bas.includes('iyi1')); assert.ok(o.out.some(([m, to]) => to === 1 && m.l?.[0].i === IT.BONCUK));
});
test('fidan ve çiçek: aynı yere tekrar dikmek sayılmaz', () => { const o = kur(), [x, , z] = meta.pasture[0].map(Math.floor), l = []; for (let a = -3; a < 4; a++) for (let b = -3; b < 4; b++) { const y = o.sim.stand(x + a, meta.pasture[0][1], z + b); if (y && [B.GRASS, B.DIRT].includes(o.sim.get(x + a, y - 1, z + b))) l.push([x + a, y, z + b]); } assert.ok(l.length > 4); o.git_(l[0]); for (const [k, id, n] of [['fidan', B.SAPLING, 3], ['cicek', B.LALE, 4]]) { o.ver(k); for (let i = 0; i < 9; i++) o.iy.msg(o.p, { t: 'b', l: [[...l[0], id]] }); assert.ok(!o.tamam(k)); for (let i = 1; i < n; i++) o.iy.msg(o.p, { t: 'b', l: [[...l[i], id]] }); assert.ok(o.tamam(k), k); } });
test('doğa bekçisi: gezince ilerler, durunca durur, ağaç kesince baştan', () => {
  const o = kur(), g = o.ver('doga'); const gez = n => { for (let i = 0; i < n; i++) { o.p.s[0] += i % 2 ? 1 : -1; o.sn(1); } }; gez(30); assert.ok(g.v > 20); const v = g.v; o.sn(30); assert.ok(g.v < v + 10, 'dururken ilerlemez'); const i = [5, 40, 5]; o.st.edits[5 + 5 * 2240 + 40 * 2240 * 2240] = B.LOG; o.iy.msg(o.p, { t: 'b', l: [[...i, 0]] }); assert.equal(g.v, 0); gez(185); assert.ok(o.tamam('doga'));
});
test('emanet, kayıp eşya: doğru kişiye', () => {
  const o = kur(), E = k => ESNAF.findIndex(e => e.k === k), konus = k => { o.git_(ESNAF[E(k)].p); o.iy.msg(o.p, { t: 'iy', k: 'esnaf', e: E(k) }); };
  const g = o.ver('emanet'); assert.notEqual(g.a, g.b); konus(g.b); assert.equal(g.v, 0); konus(g.a); assert.equal(g.v, 1); konus(g.b); assert.ok(o.tamam('emanet'));
  o.git_(meta.spawn); const c = o.ver('kayip'); o.sn(1); assert.ok(c.yer); o.iy.msg(o.p, { t: 'iy', k: 'bul' }); assert.equal(c.v, 0, 'uzaktan bulunmaz'); o.git_(c.yer); o.iy.msg(o.p, { t: 'iy', k: 'bul' }); assert.equal(c.v, 1); konus(c.b); if (!o.tamam('kayip')) konus(c.b); /* aynı esnafta yeni bir emanet de çıkmışsa önce onu verir */ assert.ok(o.tamam('kayip'));
});
test('selam, ikram, torba, geçit, besle, hediye', async () => {
  const o = kur(), m = q => o.iy.msg(o.p, { t: 'iy', ...q }), ara = () => { o.p.iyT = {}; }; o.ver('selam'); for (let i = 0; i < 6; i++) { ara(); m({ k: 'selam', w: 7 }); } assert.ok(!o.tamam('selam')); for (const w of [1, 2, 3]) { ara(); m({ k: 'selam', w }); } assert.ok(o.tamam('selam'));
  o.ver('ikram'); o.p.s[6] = B.STONE; m({ k: 'ikram', w: 1 }); assert.equal(o.iy.me(o.p).l[0].v, 0); o.p.s[6] = IT.SIMIT; for (const w of [1, 1, 2]) { ara(); m({ k: 'ikram', w }); } assert.ok(o.tamam('ikram'));
  o.ver('yasli'); m({ k: 'yasli', a: 1 }); m({ k: 'yasli', a: 2 }); assert.ok(!o.tamam('yasli')); o.p.iyY = Date.now() - 19000; m({ k: 'yasli', a: 2 }); assert.ok(o.tamam('yasli'));
  o.ver('gecit'); m({ k: 'gecit' }); m({ k: 'gecit' }); assert.ok(!o.tamam('gecit')); ara(); m({ k: 'gecit' }); assert.ok(o.tamam('gecit'));
  o.ver('besle'); o.iy.olay(o.p, 'besle', 1, 'm1'); o.iy.olay(o.p, 'besle', 1, 'm1'); assert.ok(!o.tamam('besle')); o.iy.olay(o.p, 'besle', 1, 'm2'); assert.ok(o.tamam('besle'));
  o.ver('hediye'); o.iy.motor.hediye(1, o.p); assert.ok(!o.tamam('hediye')); o.iy.motor.hediye(1, o.ekle(2, 'Ali')); assert.ok(o.tamam('hediye'));
});
test('malzeme desteği bir kez; Serbest türde boncuk yok', () => { const o = kur(); for (const k in DESTEK) { o.ver(k); o.out.length = 0; const e = ESNAF.findIndex(q => q.k === DESTEK[k][0]); o.git_(ESNAF[e].p); for (let i = 0; i < 3; i++) o.iy.msg(o.p, { t: 'iy', k: 'esnaf', e }); assert.equal(o.out.length, 1, k); } o.p.surv = false; o.ver('gecit').v = 1; o.out.length = 0; o.iy.msg(o.p, { t: 'iy', k: 'gecit' }); assert.ok(o.tamam('gecit')); assert.equal(o.out.length, 0); });
test('sabah: biten yenilenir, bitmeyen kalır; değiştirme sınırı', () => {
  const o = kur(), y = o.iy.me(o.p), kal = y.l.slice(1); y.l[0].v = IYI[y.l[0].k].hed; o.G.faz = .9; o.sn(2); assert.equal(o.iy.me(o.p).l.filter(bitti).length, 1); o.G.faz = .03; o.sn(2); const l = o.iy.me(o.p).l; assert.equal(l.length, 4); assert.equal(l.filter(bitti).length, 0); for (const g of kal) assert.ok(l.includes(g)); assert.equal(new Set(l.map(g => g.k)).size, 4);
  for (let i = 0; i < 5; i++) o.iy.msg(o.p, { t: 'iy', k: 'degis', g: o.iy.me(o.p).l[0].k }); assert.equal(o.iy.me(o.p).deg, 2);
});
test('bozuk iletiler sunucuyu düşürmez', () => { const o = kur(); for (const m of [{}, { k: 'cop' }, { k: 'selam', w: 'x' }, { k: 'esnaf', e: 99 }, { k: 'esnaf', e: -1 }, { k: 'degis', g: '__proto__' }, { k: 'yok' }, { k: 'kutu' }]) assert.equal(o.iy.msg(o.p, { t: 'iy', ...m }), true); o.p.s = null; assert.equal(o.iy.msg(o.p, { t: 'iy', k: 'cop', id: 1 }), true); assert.equal(o.iy.msg(o.p, { t: 'b', l: [[1]] }), false); });
