// Belediye otobüsleri: konumları yalnız ortak sunucu saatinden hesaplanır, bu yüzden herkes aynı otobüsü aynı yerde görür.
// Her durakta BEKLE saniye durur, kapılarını açar; binen oyuncu inmek isteyince sıradaki durakta iner.
import * as THREE from 'three'; import { geo } from './entities.js'; import { CEVRIM } from './trafik.js';
const BEKLE = 10, VMAX = 9.5, IVME = 1.15, TABAN = .55, BOY = 3; // BOY: merkezden dingile (m)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// koltuklar [x, z]; ilk 10'u oyunculara, kalanında yolcular oturur
const KOLTUK = [[.9, -1.6], [-.9, -1], [.9, -.7], [-.9, -1.9], [-.9, -.1], [-.9, .8], [-.9, 1.7], [.9, 2.8], [-.9, 2.6], [.9, 3.7], [-.9, 3.5], [-.35, 4.35], [.35, 4.35], [-.35, -1.9], [-.35, .8], [.4, 3.7]], OYUNCU = 10;
export function tarife(h, kav) { // çizgi -> zaman çizelgesi: ta[i] i. noktaya varış, td[i] oradan kalkış
  const p = h.p, n = p.length, ds = p.map((a, i) => { const b = p[(i + 1) % n]; return Math.max(.01, Math.hypot(b[0] - a[0], b[2] - a[2])); }), sd = new Float64Array(n + 1); for (let i = 0; i < n; i++) sd[i + 1] = sd[i] + ds[i];
  const v = new Float64Array(n); for (let i = 0; i < n; i++) { const a = p[(i - 3 + n) % n], b = p[i], c = p[(i + 3) % n], ax = b[0] - a[0], az = b[2] - a[2], bx = c[0] - b[0], bz = c[2] - b[2], ac = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)), r = ac < .02 ? 1e4 : (Math.hypot(ax, az) + Math.hypot(bx, bz)) / 2 / ac; v[i] = clamp(Math.sqrt(1.5 * r), 2.4, VMAX); }
  const dur = new Map(); for (const [d, i] of h.d) { dur.set(i, d); v[i] = 0; }
  // ışıklar: sefer süresi ve otobüslerin arası ışık turunun katı olduğundan her otobüs aynı ışıkta aynı renge gelir
  const hizla = v0 => { const v = v0.slice(); for (let t = 0; t < 2; t++) { for (let i = 0; i < n; i++) { const j = (i + 1) % n; v[j] = Math.min(v[j], Math.sqrt(v[i] * v[i] + 2 * IVME * ds[i])); } for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * IVME * ds[i])); } } return v; };
  const L = (kav?.durak(p, 7.6, 2, true) || []).map(q => { let i = Math.floor(q.i); i = (i % n + n) % n; if (dur.has(i)) i = (i + 1) % n; return { i, j: q.j, gr: q.gr }; }).filter(q => q.i > 0 && !dur.has(q.i)), LI = new Map(L.map(q => [q.i, q]));
  // t = 0: baştaki duraktan (p[0]) kalkış; artan süre o durakta beklenir
  const hesap = bekle => { const isik = new Map(), ta = new Float64Array(n + 1), td = new Float64Array(n + 1); for (; ;) { const v1 = v.slice(); for (const i of isik.keys()) v1[i] = 0; const vv = hizla(v1); let T = 0, ek = 0; for (let i = 0; i < n; i++) { ta[i] = T; const q = LI.get(i); if (q && !isik.has(i) && kav.isik(q.j, q.gr, T)) { isik.set(i, 0); ek = 1; break; } if (i && dur.has(i)) T += bekle; else if (isik.has(i)) { const w = kav.yesile(q.j, q.gr, T); isik.set(i, w); if (w) T += w + .3; } td[i] = T; T += 2 * ds[i] / Math.max(.3, vv[i] + vv[(i + 1) % n]); } if (!ek) return { ta, td, v: vv, isik, T }; } };
  let en = null; for (let b = BEKLE; b < BEKLE + 6; b += .5) { const q = hesap(b); let H = CEVRIM * 2; while ((q.T + BEKLE) / H > 8) H += CEVRIM; q.say = Math.ceil((q.T + BEKLE) / H); q.P = q.say * H; q.ilk = q.P - q.T; if (!en || q.ilk < en.ilk) en = q; }
  const { ta, td, isik, P, ilk, say } = en; for (let i = 0; i < n; i++) { if (i) ta[i] += ilk; td[i] += ilk; } ta[n] = td[n] = P;
  return { p, n, ds, sd, v: en.v, dur, isik, ta, td, P, L: sd[n], say, faz: ilk, sira: h.d.map(([d, i]) => ({ d, i, t: ta[i] })).sort((a, b) => a.t - b.t) };
}
const bul = (a, x, n) => { let l = 0, r = n; while (l < r - 1) { const m = l + r >> 1; if (a[m] <= x) l = m; else r = m; } return l; };
const nokta = (h, d) => { d = (d % h.L + h.L) % h.L; const i = bul(h.sd, d, h.n), f = (d - h.sd[i]) / h.ds[i], a = h.p[i], b = h.p[(i + 1) % h.n]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
export function durum(h, k, now) { // k. otobüsün o andaki yeri
  const t = ((now + h.faz + k * h.P / h.say) % h.P + h.P) % h.P, i = bul(h.ta, t, h.n); let d = h.sd[i], v = 0, durak = -1, kal = 0, kapi = 0, isik = 0; for (let q = 0; q < 15 && !isik; q++) if (h.isik.get((i + q) % h.n)) isik = 1; // ışıkta bekliyor ya da ışığa yaklaşıyor
  if (t < h.td[i]) { if (h.isik.has(i)) isik = 1; else { durak = h.dur.get(i); kal = h.td[i] - t; const g = t - h.ta[i]; kapi = clamp(Math.min(g - .3, kal - .5) / .8, 0, 1); } }
  else { const u = t - h.td[i], v0 = h.v[i], v1 = h.v[(i + 1) % h.n], T = h.ta[i + 1] - h.td[i], a = (v1 - v0) / T; v = v0 + a * u; d += Math.min(h.ds[i], (v0 * u + a * u * u / 2) * (h.ds[i] / Math.max(1e-6, (v0 + v1) / 2 * T))); }
  const A = nokta(h, d + BOY), B = nokta(h, d - BOY), dx = A[0] - B[0], dz = A[2] - B[2], l = Math.hypot(dx, dz) || 1;
  const s = h.sira.find(s => s.t > t + .01) || h.sira[0], eta = s.t > t + .01 ? s.t - t : s.t + h.P - t;
  return { x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, z: (A[2] + B[2]) / 2, ux: dx / l, uz: dz / l, yaw: Math.atan2(-dx, -dz), egim: Math.atan2(A[1] - B[1], l), v, durak, kal, kapi, son: s.d, eta, d, isik };
}
export function makeOtobus({ araba, kav, meta, grup, me, now, toast, A, TOUCH, textTex, others, open, mode, hits, cap, LS }) {
  const H = (meta.otobus || []).map(h => ({ ...tarife(h, kav), ad: h.ad, renk: h.renk })), D = meta.duraklar || [], B = []; H.forEach((h, l) => { for (let k = 0; k < h.say; k++) B.push({ l, k, h, no: B.length, m: null, s: null, kp: 0 }); });
  const ui = document.querySelector('#otb'), yazi = ui.firstElementChild, dug = ui.lastElementChild; let etk = null; let ist = false, uiT = 0, sonSen = 0, kapida = null; dug.onclick = () => dugme() || araba.dugme(); dug.onpointerdown = e => e.stopPropagation();
  // ---- görünüş ----
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true }), cam = new THREE.MeshLambertMaterial({ color: '#9fc4d2', transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide }), isik = new THREE.MeshBasicMaterial({ vertexColors: true }), ORT = {}, K = '#1c2026';
  function parca(l) { // hat başına bir kez kurulan ortak geometri
    if (ORT[l]) return ORT[l]; const R = H[l].renk, g = [], c = [], q = (...a) => g.push(a); q(2.44, .16, 10, 0, .47, 0, '#5a6066'); q(2.5, .3, 10, 0, 2.95, 0, R); q(2.2, .05, 9.6, 0, 2.78, 0, '#eceae2'); q(1.3, .22, 2.4, 0, 3.2, 1.6, '#d9dcdc');
    for (const s of [-1, 1]) for (const z of [-4.9, -2.75, -.35, .35, 1.75, 3.4, 4.9]) if (s < 0 || z !== -.35) q(.1, 1.35, .14, s * 1.2, 2.15, z, K);
    const yan = (s, a, b) => { q(.1, .95, b - a, s * 1.2, 1, (a + b) / 2, R); q(.12, .16, b - a, s * 1.2, 1.36, (a + b) / 2, '#f4f1e8'); q(.12, .22, b - a, s * 1.2, .47, (a + b) / 2, K); c.push([.03, 1.3, b - a, s * 1.2, 2.13, (a + b) / 2, '#fff']); }; yan(-1, -5, 5); yan(1, -2.75, .35); yan(1, 1.75, 5); yan(1, -5, -4.25);
    q(2.4, .9, .1, 0, .96, -4.95, R); q(2.4, 1.1, .1, 0, 1.03, 4.95, R); q(2.4, .25, .14, 0, .5, -4.98, K); q(2.4, .25, .14, 0, .5, 4.98, K); c.push([2.3, 1.45, .03, 0, 2.1, -4.95, '#fff'], [2.3, 1.2, .03, 0, 2.2, 4.95, '#fff']);
    for (const z of [-3, 3]) for (const s of [-1, 1]) { q(.28, .92, .92, s * 1.12, .46, z, '#17181a'); q(.3, .4, .4, s * 1.12, .46, z, '#9aa0a4'); if (z > 0) q(.5, .5, 1.1, s * .9, .8, z, '#4a5056'); }
    for (const [x, z] of KOLTUK) { q(.46, .1, .46, x, .98, z, '#27639c'); q(.46, .62, .09, x, 1.32, z + .25, '#2f74b5'); q(.1, .4, .1, x, .75, z, '#7d848a'); }
    q(1.1, .7, .5, -.5, 1, -4.6, '#33383d'); q(.5, .1, .5, -.6, .98, -3.7, K); q(.5, .7, .1, -.6, 1.35, -3.44, K); q(.5, .06, .06, -.6, 1.42, -4.2, K); for (const [x, z] of [[.35, -2.6], [.35, .3], [.35, 1.85], [-.12, 2.4]]) q(.05, 2.2, .05, x, 1.65, z, '#f2c230'); for (const s of [-.5, .5]) q(.04, .04, 7.4, s, 2.55, .6, '#f2c230');
    q(.08, .4, .2, -1.4, 2.3, -4.9, K); q(.08, .4, .2, 1.4, 2.3, -4.9, K);
    const kisi = (x, z, t, sa, te) => { q(.36, .5, .24, x, 1.32, z + .04, t); q(.26, .28, .26, x, 1.72, z, te); q(.28, .1, .28, x, 1.89, z + .01, sa); q(.28, .2, .06, x, 1.78, z + .13, sa); q(.32, .13, .4, x, 1.09, z - .2, '#3a4252'); q(.3, .42, .13, x, .82, z - .36, '#3a4252'); }; kisi(-.6, -3.7, '#e9eef2', '#2a2422', '#e0ac85'); // sürücü
    KOLTUK.slice(OYUNCU).forEach(([x, z], i) => { if ((i * 5 + l * 3) % 7 < 4) kisi(x, z, ['#a3161c', '#d99a20', '#2f5d44', '#6a4c93', '#efe6d2', '#3c7f8f'][(i + l) % 6], ['#33241b', '#8a8a8a', '#1f1a18', '#7a4524'][(i + l) % 4], ['#f0c39c', '#dba67c', '#e3b088'][i % 3]); });
    const L = [[.36, .18, .06, -.9, .78, -5.02, '#fff4d0'], [.36, .18, .06, .9, .78, -5.02, '#fff4d0'], [.3, .3, .06, -.95, .85, 5.02, '#ff3a2a'], [.3, .3, .06, .95, .85, 5.02, '#ff3a2a'], [.16, .03, 6.5, 0, 2.74, .3, '#fff1cf']];
    const t = textTex(`${H[l].ad}  Kamelya Turu`, '#14181c', '#ffb43a', 512, 96), ta = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); return ORT[l] = { g: geo(g), c: geo(c), l: geo(L), kg: geo([[.05, 2.1, .66, 0, 1.6, 0, '#30363c'], [.07, 1.5, .5, 0, 1.75, 0, '#9fc4d2']]), ta, tg: new THREE.PlaneGeometry(1.9, .36) };
  }
  function kur(b) { const o = parca(b.l), r = new THREE.Group(), M = (g, m) => { const q = new THREE.Mesh(g, m); r.add(q); return q; }; const a = M(o.g, lam); a.castShadow = a.receiveShadow = true; M(o.c, cam).renderOrder = 2; M(o.l, isik); const t = M(o.tg, o.ta); t.position.set(0, 2.93, -5.02); t.rotation.y = Math.PI; const u = M(o.tg, o.ta); u.position.set(1.27, 2.95, -.6); u.rotation.y = Math.PI / 2; const w = M(o.tg, o.ta); w.position.set(0, 2.93, 5.02);
    r.kp = []; for (const z of [-3.5, 1.05]) for (const s of [-1, 1]) { const k = M(o.kg, lam); k.userData = { z, s }; r.kp.push(k); } r.rotation.order = 'YXZ'; grup.add(r); return b.m = r; }
  // ---- binme, inme ----
  const yerel = (s, x, z) => { const a = x - s.x, c = z - s.z; return [a * s.ux + c * s.uz, -a * s.uz + c * s.ux]; }; // [ileri, sağ]
  const koltukYeri = (s, i) => { const [x, z] = KOLTUK[i]; return [s.x - s.ux * z - s.uz * x, s.y + TABAN - z * Math.tan(s.egim), s.z - s.uz * z + s.ux * x]; }; // koltuk z arkaya doğru artı -> eğimde aşağı iner
  const uygun = () => { if (me.bus || me.car || me.ride || me.boat || me.sleep || me.lift || mode() !== 'play') return null; for (const b of B) { const s = b.s; if (!s || s.durak < 0 || s.kal < .8) continue; const [i, g] = yerel(s, me.p.x, me.p.z); if (Math.abs(i) < 6 && g > -1.3 && g < 5.5 && Math.abs(me.p.y - s.y) < 2.6) return b; } return null; };
  function bin(b) { const dolu = new Set(); for (const o of others.values()) if (o.lf >> 9) { const [n, k] = coz(o.lf); if (n === b.no) dolu.add(k); } let k = 0; while (k < OYUNCU && dolu.has(k)) k++; if (k >= OYUNCU) { toast('Otobüs dolu, sonrakini bekle'); return true; } me.scoot = me.fly = me.crouch = false; me.bus = b; me.ride = 'otobus'; me.koltuk = k; me.v.set(0, 0, 0); ist = false; me.view = 0; me.yaw = b.s.yaw; me.pitch = -.05; b.y0 = b.s.yaw; A.door(); surus(0); toast(`${b.h.ad} numaralı otobüstesin. İnmek için ${TOUCH ? '"İneceğim" düğmesine dokun' : 'R tuşuna bas'}`, 3500); return true; }
  function birak() { if (!me.bus) return; me.bus = null; me.ride = 0; me.view = LS.view || 0; me.sp = 0; me.v.set(0, 0, 0); ist = false; A.engine(-1); }
  function indir() { const s = me.bus.s, d = D[s.durak]; birak(); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { me.p.set(d.in[0] + a, d.in[1], d.in[2] + b); if (!hits()) break; } while (hits() && me.p.y < cap()) me.p.y += .5; A.door(); toast(d.s + ' durağında indin'); }
  function iste() { const s = me.bus.s; if (s.durak >= 0 && s.kapi > .3) return indir(); if (!ist) { ist = true; A.lift(); } toast(`${D[s.durak >= 0 && s.kal > 1 ? s.durak : s.son].s} durağında ineceksin`); }
  function dugme() { if (me.bus) { iste(); return true; } const b = uygun(); return b ? bin(b) : false; }
  function surus(dt) { const b = me.bus, s = b.s = durum(b.h, b.k, now()); me.p.set(...koltukYeri(s, me.koltuk)); me.yaw += Math.atan2(Math.sin(s.yaw - b.y0), Math.cos(s.yaw - b.y0)); b.y0 = s.yaw; me.sp = 0; me.ground = true; me.v.set(0, 0, 0); A.engine(s.v * .8); if (dt && ist && s.durak >= 0 && s.kapi > .9) indir(); }
  // ---- konum bayrağında otobüs ve koltuk: diğerleri oyuncuyu otobüsün içinde görür ----
  const kod = () => 1 + me.koltuk + me.bus.no * 16 << 9, coz = f => { const n = (f >> 9) - 1; return [n >> 4, n & 15]; }, yer = f => { const [n, k] = coz(f), b = B[n]; if (!b || !KOLTUK[k]) return null; const s = durum(b.h, b.k, now()); return [...koltukYeri(s, k), s.yaw]; };
  const kala = i => { const l = []; for (const b of B) { const j = b.h.sira.find(q => q.d === i); if (!j) continue; const t = ((now() + b.h.faz + b.k * b.h.P / b.h.say) % b.h.P + b.h.P) % b.h.P; l.push([(j.t - t + b.h.P) % b.h.P, b.h.ad]); } return l.sort((a, b) => a[0] - b[0]); };
  const sure = t => t < 60 ? `${Math.max(1, Math.round(t))} sn` : `${Math.floor(t / 60)} dk ${Math.round(t % 60)} sn`, yaz = (e, s) => { if (e.textContent !== s) e.textContent = s; };
  function arayuz() {
    let s = '', d = ''; if (mode() === 'play' && !open()) { const b = me.bus; if (b) { const q = b.s; s = q.durak >= 0 ? `Hat ${b.h.ad} · ${D[q.durak].s} · kalkışa ${sure(q.kal)}` : `Hat ${b.h.ad} · Sıradaki durak ${D[q.son].s} · ${sure(q.eta)}`; d = q.durak >= 0 && q.kapi > .3 ? 'İn' : ist ? 'İnecek var' : 'İneceğim'; }
      else if (kapida = uygun()) { s = `Hat ${kapida.h.ad} · ${D[kapida.s.durak].s} · kalkışa ${sure(kapida.s.kal)}`; d = 'Otobüse bin'; }
      else if (araba.icinde()) { if (TOUCH) d = 'İn'; }
      else if (araba.yakin()) d = 'Arabaya bin';
      if (!s && !d && !me.car && !me.ride) { const i = D.findIndex(q => Math.abs(q.in[0] - me.p.x) < 9 && Math.abs(q.in[2] - me.p.z) < 9 && Math.abs(q.in[1] - me.p.y) < 4 && Math.hypot(q.in[0] - me.p.x, q.in[2] - me.p.z) < 9); if (i >= 0) { const l = kala(i); if (l.length) s = `${D[i].s} durağı · ${l.slice(0, 2).map(q => `Hat ${q[1]}: ${sure(q[0])}`).join(', ')}`; } } }
    yaz(yazi, s); yazi.hidden = !s; if (d) yaz(dug, TOUCH ? d : d + ' (R)'); dug.hidden = !d; if (etk ||= document.querySelector('#etk')) etk.classList.toggle('ust', !!(s || d)); /* iki düğme üst üste binmesin */ ui.classList.toggle('bin', d === 'Otobüse bin');
  }
  function tick(dt, c, gece) {
    const T = now(); isik.color.setScalar(.7 + gece * 1.6); for (const b of B) { const s = b === me.bus && b.s ? b.s : durum(b.h, b.k, T), d = Math.hypot(s.x - c.x, s.z - c.z); b.s = s; b.u = d; if (d > 280) { if (b.m) b.m.visible = false; continue; } const m = b.m || kur(b); m.visible = true; m.position.set(s.x, s.y, s.z); m.rotation.set(s.egim, s.yaw, 0);
      if ((s.kapi > 0) !== b.ac && d < 30 && b.ac !== undefined) { A.door(); if (s.kapi > 0) A.lift(); } b.ac = s.kapi > 0; for (const k of m.kp) { const { z, s: y } = k.userData; k.position.set(1.21 + s.kapi * .1, 0, z + y * (.35 + s.kapi * .62)); } }
    uiT += dt; if (uiT > .15) { uiT = 0; arayuz(); }
  }
  // arabalar: önündeki duran/yavaş otobüsü soldan geç -> sola kayma (m)
  const solla = (a, ux, uz) => { let k = 0; for (const b of B) { const s = b.s; if (!s || s.ux * ux + s.uz * uz < .6) continue; const [i, g] = yerel(s, a[0], a[2]); if (Math.abs(i) > 16 || Math.abs(g) > 3.6 || Math.abs(a[1] - s.y) > 4) continue; if (s.isik) { if (i > -5) k = Math.min(k, -Math.min(1, (16 - Math.abs(i)) / 6) * 2.3); continue; } /* ışıkta: arkadaki sırada bekler, öndeki sağa çekilir */ k = Math.max(k, Math.min(1, (16 - Math.abs(i)) / 8) * Math.max(0, 3.1 + g)); } return Math.min(k, 3.6); };
  // yürüyen oyuncuya çarpmasın: hareket eden otobüs kenara iter
  const it = l => { for (const b of B) { const s = b.s; if (s && (s.v > .5 || s.isik) && b.u < 80) l.push([s.x, s.y, s.z, 5, s.ux, s.uz, s.v]); } };
  const yerAd = [];
  function big(g, k, tx, v) {
    g.lineJoin = 'round'; H.forEach((h, l) => { g.strokeStyle = h.renk; g.globalAlpha = .75; g.lineWidth = 3.2 * k; g.beginPath(); h.p.forEach((p, i) => { const o = (l - H.length / 2) * .9 * k; i ? g.lineTo(p[0] + o, p[2] + o) : g.moveTo(p[0] + o, p[2] + o); }); g.closePath(); g.stroke(); }); g.globalAlpha = 1; yerAd.length = 0; const bos = (x, z, w) => { if (yerAd.some(q => Math.abs(q[0] - x) < w * k && Math.abs(q[1] - z) < 17 * k)) return false; yerAd.push([x, z]); return true; };
    for (const y of meta.yerler || []) { if (v.tum && !/okul|market|saglik/.test(y.t) || !bos(y.x, y.z, v.tum ? 16 : 10)) continue; const m = ({ okul: '#7a3fc0', market: '#e0701e' })[y.t] || '#2f8a6a'; g.fillStyle = '#fff'; g.fillRect(y.x - 7 * k, y.z - 7 * k, 14 * k, 14 * k); g.fillStyle = m; g.fillRect(y.x - 5 * k, y.z - 5 * k, 10 * k, 10 * k); if (!v.tum && bos(y.x, y.z + 18 * k, 110)) tx(y.s, y.x, y.z + 18 * k, 12, '#fff'); }
    for (const d of D) { g.fillStyle = '#fff'; g.fillRect(d.x - 8 * k, d.z - 8 * k, 16 * k, 16 * k); g.fillStyle = '#1f4fa0'; g.fillRect(d.x - 6.5 * k, d.z - 6.5 * k, 13 * k, 13 * k); g.font = `800 ${11 * k}px Segoe UI`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('D', d.x, d.z + .5 * k); if (!v.tum && bos(d.x, d.z - 15 * k, 100)) tx(d.s, d.x, d.z - 15 * k, 11, '#cfe2ff'); }
    for (const b of B) if (b.s) { g.fillStyle = '#fff'; g.beginPath(); g.arc(b.s.x, b.s.z, 8 * k, 0, 7); g.fill(); g.fillStyle = b.h.renk; g.beginPath(); g.arc(b.s.x, b.s.z, 6.5 * k, 0, 7); g.fill(); g.font = `800 ${9 * k}px Segoe UI`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(b.h.ad, b.s.x, b.s.z + .5 * k); }
  }
  function mini(c) { c.save(); c.beginPath(); c.arc(90, 90, 90, 0, 7); c.clip(); c.translate(90, 90); c.rotate(me.yaw); c.scale(1.5, 1.5); for (const d of D) { const x = d.x - me.p.x, y = d.z - me.p.z; if (Math.abs(x) > 62 || Math.abs(y) > 62) continue; c.fillStyle = '#fff'; c.fillRect(x - 3.6, y - 3.6, 7.2, 7.2); c.fillStyle = '#1f4fa0'; c.fillRect(x - 2.6, y - 2.6, 5.2, 5.2); } for (const b of B) if (b.s && Math.abs(b.s.x - me.p.x) < 62 && Math.abs(b.s.z - me.p.z) < 62) { c.save(); c.translate(b.s.x - me.p.x, b.s.z - me.p.z); c.rotate(-b.s.yaw); c.fillStyle = '#fff'; c.fillRect(-2.4, -6, 4.8, 12); c.fillStyle = b.h.renk; c.fillRect(-1.6, -5.2, 3.2, 10.4); c.restore(); } c.restore(); }
  return { H, D, B, surus, tick, in: iste, birak, dugme, kod, yer, solla, it, big, mini, uygun, kullan: () => { const b = uygun(); return b ? bin(b) : false; }, kala };
}
