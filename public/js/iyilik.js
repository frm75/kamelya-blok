// İyilik görevleri (istemci): defter, yerdeki çöpler, geri dönüşüm kutuları, kayıp eşya, köylülere yardım, harita işaretleri.
// Görevi sunucu verir ve sayar (iyilik.mjs); ağ iletileri {t:'iy', k:...} biçimindedir.
import * as THREE from 'three'; import { ITEMS, IT, nameOf } from './items.js'; import { B, SOLID } from './blocks.js'; import { anyIcon } from './textures.js'; import { geo } from './entities.js'; import { ESNAF } from './esnaf.js'; import * as A from './audio.js';
import { IYI, KONU, RUTBE, DESTEK, rutbe, bitti, yazi, sayi } from './iyilik-ortak.js';
const $ = s => document.querySelector(s), el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; }, bt = (c, s, f) => { const b = el('button', c, s); b.type = 'button'; b.onclick = f; return b; };
const YESIL = '#2f9e4f', KOYU = '#1f6d37', BEYAZ = '#f4f7f2', SEC = l => l[Math.random() * l.length | 0];
const CGEO = [ // şişe, kâğıt topu, teneke kutu, meyve suyu kutusu
  [[.17, .3, .17, 0, .15, 0, '#7fd0ee'], [.09, .1, .09, 0, .34, 0, '#7fd0ee'], [.1, .05, .1, 0, .41, 0, '#d5342f'], [.18, .1, .18, 0, .16, 0, '#ffffff']],
  [[.24, .16, .2, 0, .09, 0, '#ffffff'], [.16, .2, .18, .05, .11, .04, '#e4e4de'], [.18, .1, .24, -.05, .12, -.03, '#f0f0ea']],
  [[.17, .26, .17, 0, .13, 0, '#e23b32'], [.15, .02, .15, 0, .27, 0, '#c9ccd1'], [.18, .06, .18, 0, .14, 0, '#ffffff']],
  [[.18, .28, .13, 0, .14, 0, '#ff9a2e'], [.19, .08, .14, 0, .17, 0, '#fff3c4'], [.03, .14, .03, .04, .34, 0, '#ffffff']],
];
const KUTU = [[.72, .9, .6, 0, .5, 0, YESIL], [.8, .14, .68, 0, 1.0, 0, KOYU], [.44, .1, .02, 0, .84, -.31, '#12301c'], [.12, .1, .12, -.26, .05, 0, '#22252a'], [.12, .1, .12, .26, .05, 0, '#22252a'], [.3, .07, .02, 0, .62, -.31, BEYAZ], [.07, .24, .02, -.13, .5, -.31, BEYAZ], [.07, .24, .02, .13, .5, -.31, BEYAZ], [.3, .07, .02, 0, .36, -.31, BEYAZ]];
const KGEO = { cüzdan: [[.36, .1, .26, 0, .05, 0, '#7a4524'], [.38, .03, .1, 0, .1, .06, '#5a3018'], [.07, .05, .08, 0, .12, .02, '#ffc93a']], anahtarlık: [[.2, .05, .2, 0, .04, 0, '#ffc93a'], [.06, .05, .3, .1, .04, .2, '#c9ccd1'], [.12, .05, .05, .15, .04, .3, '#c9ccd1']], 'oyuncak ayı': [[.3, .3, .22, 0, .16, 0, '#b07a45'], [.3, .26, .26, 0, .43, 0, '#c08a55'], [.1, .1, .08, -.13, .58, 0, '#b07a45'], [.1, .1, .08, .13, .58, 0, '#b07a45'], [.14, .09, .05, 0, .39, -.14, '#e8cfa0'], [.05, .05, .02, -.07, .48, -.135, '#1f1a1a'], [.05, .05, .02, .07, .48, -.135, '#1f1a1a']] };
const TESEK = ['Aleykümselam! Hoş geldin!', 'Selam, ne naziksin!', 'Merhaba, günün güzel olsun!', 'Sana da selam komşu!'], AFIYET = ['Eline sağlık, çok sağ ol!', 'Ne kadar cömertsin!', 'Çok lezzetli, teşekkürler!'];
export function makeIyilik(g) {
  const { me, world, scene, send, sv, toast, show, lock, emit, TOUCH } = g, D = { n: 0, l: [], tas: 0, deg: 0 }, cop = new Map(), kutu = new Map(), lam = new THREE.MeshLambertMaterial({ vertexColors: true }); let izle = '', hazir = false;
  const gor = k => D.l.find(q => q.k === k && !bitti(q)), esn = k => ESNAF.find(e => e.k === k), uzak = p => Math.hypot(p[0] - me.p.x, p[2] - me.p.z), yaya = () => !me.car && !me.ride && !me.scoot && !me.bus && !me.sleep && !sv.dead && !world.dim, tut = i => sv.on ? sv.heldQ()?.i === i : me.held === i;
  // ---- çizim ----
  const inst = (l, n) => { const o = new THREE.InstancedMesh(geo(l), lam, n); o.count = 0; o.frustumCulled = false; o.castShadow = true; scene.add(o); return o; }, cm = CGEO.map(l => inst(l, 60)), km = inst(KUTU, 40), O = new THREE.Object3D(), et = g.sprite('Geri dönüşüm', 1.5); et.visible = false; scene.add(et);
  let kay = null; function ciz() {
    const n = [0, 0, 0, 0]; let m = 0, yk = null, yd = 14; if (!world.dim) { for (const c of cop.values()) if (n[c.c] < 60 && uzak(c.p) < 70) { O.position.set(...c.p); O.rotation.set(c.c === 1 ? 0 : 1.45, c.id * 2.4, 0, 'YXZ'); if (c.c !== 1) O.position.y += .09; O.updateMatrix(); cm[c.c].setMatrixAt(n[c.c]++, O.matrix); }
      for (const p of kutu.values()) { const d = uzak(p); if (m > 39 || d > 130 || SOLID[world.get(p[0], p[1] + .5, p[2])]) continue; O.position.set(...p); O.rotation.set(0, Math.round((p[0] + p[2]) % 4) * Math.PI / 2, 0); O.updateMatrix(); km.setMatrixAt(m++, O.matrix); if (d < yd) { yd = d; yk = p; } } }
    cm.forEach((o, i) => { o.count = n[i]; o.instanceMatrix.needsUpdate = true; }); km.count = m; km.instanceMatrix.needsUpdate = true; et.visible = !!yk; if (yk) et.position.set(yk[0], yk[1] + 1.45, yk[2]);
    const k = gor('kayip'), y = k && !k.v && k.yer; if (kay && (!y || kay.a !== y.join())) { kay.m.removeFromParent(); kay = null; } if (y && !kay) { const o = new THREE.Group(), s = g.sprite('Kayıp ' + k.ne, 1.5); o.add(new THREE.Mesh(geo(KGEO[k.ne] || KGEO.cüzdan), lam), s); s.position.y = 1.1; o.children[0].scale.setScalar(1.25); o.position.set(...y); scene.add(o); kay = { a: y.join(), m: o }; } if (kay) kay.m.visible = !world.dim;
  }
  // ---- ekrandaki satır ----
  const aktif = () => D.l.find(q => q.k === izle && !bitti(q)) || D.l.find(q => !bitti(q)); let hs = '';
  function satir() { const q = aktif(), s = !hazir ? '' : eslik ? `Torbasını taşı|Komşunun yanında yürü, ${Math.max(1, Math.ceil(19 - eslik.t))} saniye kaldı` : q ? `${IYI[q.k].ad} ${sayi(q)}|${yazi(q, D.tas)}` : 'İyilikler tamam!|Sabah yeni görevler gelecek'; if (s === hs) return; hs = s; const [a, b] = s.split('|'); $('#iyi').replaceChildren(...(s ? [el('b', '', a), el('small', '', b)] : [])); }
  // ---- defter ----
  const P = el('section', 'panel ail'), hp = el('p'), ic = el('div', 'ic'); P.id = 'iyilik'; P.hidden = true; { const h = el('header'); h.append(el('h2', '', 'İyilik defteri'), hp, bt('kapat', 'Kapat', () => { show(null); lock(); })); P.append(h, ic); document.body.append(P); }
  function defter() {
    const s = RUTBE.find(r => r[0] > D.n), o = RUTBE.filter(r => r[0] <= D.n).at(-1); hp.textContent = `${D.n} iyilik yaptın. Sen bir "${rutbe(D.n)}" oldun.` + (s ? ` "${s[1]}" için ${s[0] - D.n} iyilik kaldı.` : ''); const pr = el('div', 'ilerle'); pr.append(el('i')); pr.firstChild.style.width = (s ? (D.n - o[0]) / (s[0] - o[0]) : 1) * 100 + '%';
    const l = el('div', 'iyl'); for (const q of D.l) { const T = IYI[q.k], b = bitti(q), d = el('div', b ? 'tam' : ''), w = el('span'), k = el('span', 'kn', KONU[T.konu][0]); k.style.setProperty('--c', KONU[T.konu][1]); w.append(k, el('b', '', T.ad)); const r = el('span', 'para'); if (sv.on) r.append(anyIcon(IT.BONCUK), String(T.b)); d.append(anyIcon(T.i), w, r); if (b) { d.append(el('p', 'ders', T.ders)); l.append(d); continue; }
      const i = el('div', 'ilerle'); i.append(el('i')); i.firstChild.style.width = q.v / T.hed * 100 + '%'; const a = el('div', 'alt'), iz = aktif() === q, x = bt('', iz ? 'Ekranda' : 'Bunu yap', () => { A.click(); izle = q.k; satir(); defter(); }), y = bt('', 'Değiştir', () => { A.click(); send({ t: 'iy', k: 'degis', g: q.k }); }); x.disabled = iz; y.disabled = D.deg >= 2; y.title = 'Günde iki görev değiştirebilirsin'; a.append(x, y); const D2 = DESTEK[q.k], ipucu = D2 && sv.on && !q.hed ? ` (${esn(D2[0]).ad} sana ${nameOf(D2[1]).toLocaleLowerCase('tr')} verir)` : ''; d.append(i, el('span', '', sayi(q)), el('p', '', yazi(q, D.tas) + ipucu), a); l.append(d); }
    ic.replaceChildren(pr, l, el('p', '', D.l.every(bitti) ? 'Hepsini bitirdin, eline sağlık! Sabah olunca yeni görevler gelir.' : 'Bitmeyen görev kaybolmaz, acele etme. Dördünü de bitirene fazladan boncuk var.'));
  }
  const ac = () => { defter(); show('iyilik'); };
  addEventListener('keydown', e => { if (e.code !== 'KeyN' || e.repeat || g.mode() !== 'play') return; if (!P.hidden) { show(null); lock(); } else if (!g.open()) ac(); });
  $('#home').before(bt('', 'İyilik defteri', ac)); $('#chips').append(bt('bs', 'İyilik', ac)); { const x = el('dt'); x.append(el('kbd', '', 'N')); $('#keys').append(x, el('dd', '', 'İyilik defteri: görevler')); }
  // ---- etkileşim: baktığın çöp, kutu, kayıp eşya ya da köylü ----
  const eye = new THREE.Vector3(), dir = new THREE.Vector3(), v = new THREE.Vector3(); let eslik = null, bekT = 0; const verilen = new Set();
  const bak = (p, h, siki, R = 4.6) => { v.set(p[0], p[1] + h, p[2]).sub(eye); const L = v.length(); if (L > R) return false; const t = v.dot(dir); return siki ? t > 0 && Math.sqrt(Math.max(0, L * L - t * t)) < .55 : L < 2 || t / L > .6; };
  const el_ = () => { me.swing = 0; me.ch.swing(); }, selamla = () => { me.ch.emote(1); send({ t: 'emote', e: 1 }); };
  function ek(siki) {
    if (!hazir || !yaya() || performance.now() < bekT) return null; eye.set(me.p.x, me.p.y + me.eye, me.p.z); dir.set(-Math.sin(me.yaw) * Math.cos(me.pitch), Math.sin(me.pitch), -Math.cos(me.yaw) * Math.cos(me.pitch)); const yap = f => () => { bekT = performance.now() + 350; f(); };
    const k = gor('kayip'); if (k && !k.v && k.yer && bak(k.yer, .3, siki)) return { s: 'Kayıp eşyayı al', f: yap(() => { el_(); A.pop(); send({ t: 'iy', k: 'bul' }); }) };
    let b = null, bd = 9; for (const c of cop.values()) { const d = uzak(c.p); if (d < bd && bak(c.p, .15, siki)) { bd = d; b = c; } } if (b) return { s: 'Çöpü al', f: yap(() => { el_(); A.pop(); send({ t: 'iy', k: 'cop', id: b.id }); }) };
    if (D.tas) for (const p of kutu.values()) if (uzak(p) < 4.6 && bak(p, .6, siki) && !SOLID[world.get(p[0], p[1] + .5, p[2])]) return { s: 'Çöpleri kutuya at', f: yap(() => { el_(); A.place('wood'); send({ t: 'iy', k: 'kutu' }); }) };
    const [t] = g.aim(); if (D.tas && t && t.id === B.COP) return { s: 'Çöpleri kutuya at', f: yap(() => { el_(); send({ t: 'iy', k: 'kutu' }); }) };
    const H = g.life()?.halk, ya = gor('yasli'), ik = gor('ikram'), se = gor('selam'); if (!H || !ya && !ik && !se) return null; const no = g.now();
    if (ya && !eslik) { const w = H.bul(eye, dir, 4.6, w => w.yasli); if (w) return { s: 'Yardım et, torbasını taşı', f: yap(() => { eslik = { w, t: 0, u: 0 }; w.yard = 1; H.soyle(w, 'Çok sağ ol, benimle yürür müsün?', no); w.dur = 1.6; selamla(); send({ t: 'iy', k: 'yasli', a: 1 }); }) }; }
    const h = me.held; if (ik && ITEMS[h]?.food && tut(h)) { const w = H.bul(eye, dir, 4.6, w => !verilen.has('i' + w.s)); if (w) return { s: `${nameOf(h)} ikram et`, f: yap(() => { el_(); send({ t: 'iy', k: 'ikram', w: w.s }); }) }; }
    if (se) { const w = H.bul(eye, dir, 4.6, w => !verilen.has('s' + w.s)); if (w) return { s: 'Selam ver', f: yap(() => { verilen.add('s' + w.s); selamla(); H.soyle(w, SEC(TESEK), no); send({ t: 'iy', k: 'selam', w: w.s }); }) }; } return null;
  }
  // esnafla konuşunca: emanet, kayıp eşya ya da görev malzemesi varsa dükkân yerine o iş görülür
  function esnaf(n) { if (!hazir) return false; const k = n.e.k, e = gor('emanet'), c = gor('kayip'); if (!(e && (e.v ? e.b : e.a) === k || c && c.v && c.b === k || sv.on && Object.entries(DESTEK).some(([q, d]) => d[0] === k && gor(q) && !gor(q).hed))) return false; A.pick(); send({ t: 'iy', k: 'esnaf', e: n.i }); return true; }
  // ---- her karede ----
  let gc = null, uyT = 0, ct = 0, pt = 0;
  function step(dt) {
    if (!hazir) return; if ((ct += dt) > .3) { ct = 0; ciz(); satir(); } if (kay) kay.m.children[0].rotation.y += dt * 1.2;
    if ((pt += dt) > .5) { pt = 0; if (gor('cop') && D.tas + gor('cop').v < IYI.cop.hed) for (const c of cop.values()) if (uzak(c.p) < 24) emit(c.p[0], c.p[1] + .4, c.p[2], 0, .9, 0, .06, .9, [255, 224, 120]); if (kay && uzak(kay.m.position.toArray()) < 40) emit(kay.m.position.x, kay.m.position.y + .5, kay.m.position.z, 0, 1.6, 0, .09, 1.2, [255, 201, 58]); }
    if (eslik) { const { w } = eslik, H = g.life().halk, gorunur = w.gor === H.kare; if (!gor('yasli') || !gorunur || Math.hypot(w.x - me.p.x, w.z - me.p.z) > 5.5 || !yaya()) eslik.u += dt; else { eslik.u = 0; eslik.t += dt; } if (eslik.u > 7 || !gor('yasli')) { if (gor('yasli')) toast('Komşundan uzaklaştın. Yeniden yardım edebilirsin.'); w.yard = 0; eslik = null; } else if (eslik.t > 19) { w.yard = 0; H.soyle(w, 'Eline sağlık evladım, çok yaşa!', g.now()); eslik = null; send({ t: 'iy', k: 'yasli', a: 2 }); } }
    // ışıklı geçit: yayaya yeşilken başla, karşı kaldırıma çık
    const kv = g.life()?.kav, gq = gor('gecit') && kv && !world.dim ? kv.uzerinde(me.p.x, me.p.z) : null; if (gq && gq.j >= 0 && Math.abs(me.p.y - gq.y) < 2) { const o = (me.p.x - gq.x) * gq.uz - (me.p.z - gq.z) * gq.ux; if (!gc || gc.g !== gq) { const w = kv.yaya(gq.j, gq.gr, g.now()); gc = { g: gq, o, ok: w === 1 && yaya() }; if (!gc.ok && yaya() && performance.now() - uyT > 6000) { uyT = performance.now(); toast('Yayaya kırmızı yanıyor. Kaldırımda yeşil adamı bekle.', 2600); } } gc.s = o; if (!yaya()) gc.ok = false; } else if (gc) { if (gc.ok && Math.abs(gc.s - gc.o) > (gc.g.sol + gc.g.sag) * .75) send({ t: 'iy', k: 'gecit' }); gc = null; }
  }
  // ---- ağ ----
  function msg(d) {
    if (d.startsWith('{"t":"hi"')) { cop.clear(); kutu.clear(); verilen.clear(); hazir = false; return send({ t: 'iy', k: 'sel' }); } if (!d.startsWith('{"t":"iy"')) return; const m = JSON.parse(d);
    if (m.k === 'hal') { const ilk = !hazir; Object.assign(D, { n: m.n, l: m.l, tas: m.tas, deg: m.deg }); hazir = true; if (m.cop) for (const [id, x, y, z, c] of m.cop) cop.set(id, { id, p: [x, y, z], c }); if (m.kutu) for (const [i, ...p] of m.kutu) kutu.set(i, p); if (m.ilk && gor(m.ilk)) izle = m.ilk; if (m.ilk) A.pick(); for (const [k, h] of [['selam', 's'], ['ikram', 'i']]) if (!gor(k)) for (const x of verilen) if (x[0] === h) verilen.delete(x); if (m.sabah) toast('Günaydın! İyilik defterinde yeni görevler var.', 4000); else if (ilk && !g.LS.iyi) { g.LS.iyi = 1; g.saveLS(); setTimeout(() => P.hidden && toast(TOUCH ? 'Yeni: iyilik görevleri! "İyilik" düğmesine dokun.' : 'Yeni: iyilik görevleri! N tuşuyla defterini aç.', 6000), 15000); } satir(); if (!P.hidden) defter(); }
    else if (m.k === 'cop') for (const [id, x, y, z, c] of m.l) cop.set(id, { id, p: [x, y, z], c }); else if (m.k === 'copal') cop.delete(m.id); else if (m.k === 'kutu') for (const [i, ...p] of m.l) kutu.set(i, p);
    else if (m.k === 'ver') { verilen.add('i' + m.w); if (sv.on) { sv.take(m.i, 1); sv.add(m.i, 0); } A.eat(); const H = g.life()?.halk; if (H) for (const y of H.yakin) for (const w of y.k || []) if (w.s === m.w) H.soyle(w, SEC(AFIYET), g.now()); }
    else if (m.k === 'not') toast(m.s, 5000);
    else if (m.k === 'bitti') { const T = IYI[m.g]; if (!T) return; if (m.id !== g.id()) return g.log(m.n, `bir iyilik yaptı: ${T.ad}`); g.bant({ i: T.i, ust: `İyilik tamam${m.b ? `, +${m.b} boncuk` : ''}`, ad: T.ad }); setTimeout(() => toast(T.ders, 6500), 900); if (m.tam) setTimeout(() => toast('Bugünün bütün iyiliklerini yaptın! Mahalle seninle gurur duyuyor.', 6000), 8000); for (let i = 0; i < 16; i++) emit(me.p.x, me.p.y + 1.6, me.p.z, (Math.random() - .5) * 4, 2 + Math.random() * 3, (Math.random() - .5) * 4, .13, 1.3, [255, 90, 130]); }
  }
  // ---- harita: ekrandaki görevin gidilecek yerleri ----
  function yerler() {
    const q = hazir && aktif(); if (!q) return []; const l = [], E = k => esn(k) && l.push(esn(k).p), en = (it, n) => [...it].sort((a, b) => uzak(a) - uzak(b)).slice(0, n); if (q.k === 'emanet') E(q.v ? q.b : q.a); else if (q.k === 'kayip') q.v ? E(q.b) : q.yer && l.push(q.yer);
    else if (q.k === 'cop') { if (q.v + D.tas < IYI.cop.hed) l.push(...en([...cop.values()].map(c => c.p), 8)); if (D.tas) l.push(...en(kutu.values(), 1).map(p => [...p, YESIL])); } else if (DESTEK[q.k] && sv.on && !q.hed) E(DESTEK[q.k][0]);
    else if (q.k === 'gecit') { const k = g.life()?.kav; if (k) l.push(...en(k.G.filter(a => a.j >= 0).map(a => [a.x, a.y, a.z]), 2)); } else if (q.k === 'yasli') { const H = g.life()?.halk, w = []; if (H) for (const y of H.yakin) for (const a of y.k || []) if (a.yasli && a.gor === H.kare) w.push([a.x, a.y, a.z]); l.push(...en(w, 4)); } return l;
  }
  function mini(c) { if (world.dim) return; c.save(); c.translate(90, 90); c.rotate(me.yaw); c.scale(1.5, 1.5); for (const p of yerler()) { let x = p[0] - me.p.x, y = p[2] - me.p.z; const L = Math.hypot(x, y); if (L > 53) { x *= 53 / L; y *= 53 / L; } c.fillStyle = '#1d2b2a'; c.beginPath(); c.arc(x, y, 3.7, 0, 7); c.fill(); c.fillStyle = p[3] || '#ffd23a'; c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill(); } c.restore(); }
  function big(cv) { if (world.dim) return; const c = cv.getContext('2d'), k = cv.k || 1; for (const p of yerler()) { c.fillStyle = '#1d2b2a'; c.beginPath(); c.arc(p[0], p[2], 11 * k, 0, 7); c.fill(); c.fillStyle = p[3] || '#ffd23a'; c.beginPath(); c.arc(p[0], p[2], 8 * k, 0, 7); c.fill(); } }
  return { ek, esnaf, step, msg, mini, big, D, cop, kutu, yerler, get eslik() { return eslik; }, get panel() { return !P.hidden; } };
}
