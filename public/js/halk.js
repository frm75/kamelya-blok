// Köylüler: kaldırımlarda ve site yollarında yürüyen mahalle halkı. Yolları tools/yasam.mjs üretir, yerleri ortak sunucu
// saatinden hesaplanır (herkes aynı köylüyü aynı yerde görür). Hepsi birkaç ortak ağla çizilir; sayı artınca çizim çağrısı artmaz.
import * as THREE from 'three'; import { geo } from './entities.js';
const UST = ['#a3161c', '#2f5d44', '#d99a20', '#39506f', '#8fb0c8', '#6a4c93', '#c96f3a', '#efe6d2', '#3c7f8f', '#b85c7a', '#6d5138', '#4f8a3c'], ALT = ['#2b3350', '#22252a', '#6d5138', '#39506f', '#7a7466', '#4a2f3a'], TEN = ['#f0c39c', '#dba67c', '#e3b088', '#c98d62'], SAC = ['#33241b', '#7a4524', '#1f1a1a', '#b98a4a', '#5a3a22'], AK = ['#c9ccd1', '#9a9a9a'], ORTU = ['#d0633a', '#3f7f9a', '#8a4cc0', '#d9a441', '#c94f6d', '#e8e0d0'], CANTA = ['#e8d9b0', '#d5342f', '#3fae5a', '#2f7de0'];
const SOZ = ['Merhaba komşu!', 'Selam! Nasılsın?', 'Hayırlı günler!', 'Bugün hava ne güzel!', 'Pazara gidiyorum.', 'Kolay gelsin!', 'Ne güzel yapmışsın!', 'Simitler taze çıkmış.', 'Otobüsü kaçırdım yine!', 'Yollara dikkat et!', 'Annene selam söyle!', 'Kediyi gördün mü?', 'Kendine iyi bak!'], GECE = ['İyi geceler komşu!', 'Geç oldu, eve gidiyorum.', 'Meşaleni yak, karanlık!'];
const h = (a, b) => { let k = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); k = Math.imul(k ^ k >>> 13, 1274126177); return ((k ^ k >>> 16) >>> 0) / 4294967296; };
const W = '#fff', K = '#2a2422';
// parça geometrileri, eklem yeri başlangıç noktasıdır; beyaz yerler köylünün kendi rengini alır
const GEO = {
  govde: [[.5, .64, .28, 0, .32, 0, W], [.53, .07, .3, 0, .06, 0, '#8a8a8a'], [.06, .5, .02, 0, .36, -.145, '#cfcfcf']],
  etek: [[.54, .3, .34, 0, -.1, 0, W], [.62, .24, .42, 0, -.32, 0, W], [.63, .04, .43, 0, -.42, 0, '#cfcfcf']],
  bas: [[.42, .44, .42, 0, .22, 0, W], [.12, .2, .13, 0, .13, -.26, '#e6d2c6']],
  yuz: [[.09, .07, .02, -.1, .25, -.212, '#fff'], [.09, .07, .02, .1, .25, -.212, '#fff'], [.045, .07, .02, -.08, .25, -.216, '#3b5a3a'], [.045, .07, .02, .08, .25, -.216, '#3b5a3a'], [.34, .035, .02, 0, .315, -.214, K], [.16, .025, .02, 0, .035, -.212, '#a34a3f']],
  kisa: [[.46, .12, .46, 0, .44, .01, W], [.46, .3, .12, 0, .3, .18, W], [.04, .18, .3, -.225, .34, .06, W], [.04, .18, .3, .225, .34, .06, W]],
  uzun: [[.46, .12, .46, 0, .44, .01, W], [.46, .6, .13, 0, .14, .19, W], [.06, .5, .28, -.23, .2, .07, W], [.06, .5, .28, .23, .2, .07, W], [.44, .07, .03, 0, .39, -.215, W]],
  ortu: [[.48, .14, .48, 0, .43, .01, W], [.48, .46, .16, 0, .18, .17, W], [.07, .46, .42, -.225, .2, .01, W], [.07, .46, .42, .225, .2, .01, W], [.42, .1, .3, 0, -.02, -.07, W], [.2, .22, .06, 0, -.12, .25, W]],
  sapka: [[.74, .05, .74, 0, .41, 0, '#e8cf86'], [.44, .2, .44, 0, .51, 0, '#e8cf86'], [.46, .06, .46, 0, .45, 0, '#a3161c'], [.44, .24, .1, 0, .28, .18, W]],
  kol: [[.15, .44, .17, 0, -.2, 0, W]], el: [[.13, .14, .15, 0, -.49, 0, W]],
  bacak: [[.2, .56, .22, 0, -.28, 0, W], [.21, .13, .3, 0, -.64, -.03, '#2c2a2a']],
  canta: [[.1, .34, .34, 0, -.78, 0, W], [.03, .1, .2, 0, -.58, 0, '#cfcfcf']],
};
const CAP = 160, BACAK = .7;
export class Halk {
  constructor(scene, yollar, env) {
    this.env = env; this.yol = yollar.map((l, i) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < l.length; k += 3) { const x = l[k] / 10, z = l[k + 2] / 10; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { l, i, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, p: null, k: null }; });
    const lam = new THREE.MeshLambertMaterial({ vertexColors: true }); this.m = {}; for (const k in GEO) { const n = k === 'kol' || k === 'el' || k === 'bacak' ? CAP * 2 : CAP, o = this.m[k] = new THREE.InstancedMesh(geo(GEO[k]), lam, n); o.count = 0; o.frustumCulled = false; o.castShadow = k !== 'yuz' && k !== 'el'; o.receiveShadow = true; o.setColorAt(0, new THREE.Color()); scene.add(o); }
    this.yakin = []; this.secT = 0; this.pos = []; this.M = new THREE.Matrix4(); this.A = new THREE.Matrix4(); this.Bm = new THREE.Matrix4(); this.o = new THREE.Object3D(); this.renk = new Map(); this.sozT = 0; this.dok = new Map();
    this.balon = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, fog: false, transparent: true, toneMapped: false })); this.balon.scale.set(2.5, .47, 1); this.balon.visible = false; scene.add(this.balon); this.kon = null;
  }
  ac(y) { // yolu birer metrelik noktalara böl, iki köylüsünü yarat
    const l = y.l, p = []; let acc = 0; for (let k = 3; k < l.length; k += 3) { const a = [l[k - 3] / 10, l[k - 2] / 10, l[k - 1] / 10], b = [l[k] / 10, l[k + 1] / 10, l[k + 2] / 10], L = Math.hypot(b[0] - a[0], b[2] - a[2]); for (; acc < L; acc++) { const f = acc / L; p.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); } acc -= L; } y.p = p; y.g = p.map(q => { const g = this.env.kav.uzerinde(q[0], q[2]); return g && g.j >= 0 ? g : null; });
    y.k = [0, 1].map(q => { const s = y.i * 2 + q, r = j => h(s, j), sec = (l, j) => l[r(j) * l.length | 0], kiz = r(1) < .5, cocuk = r(2) < .2, yasli = !cocuk && r(3) < .22, bas = kiz ? !cocuk && r(4) < .4 ? 'ortu' : 'uzun' : r(4) < .22 ? 'sapka' : 'kisa';
      return { s, yasli, r: r(5), v: (yasli ? .75 : 1) + r(6) * .4, f: r(7), boy: cocuk ? .62 + r(8) * .12 : .94 + r(8) * .12, bas, kiz, ten: sec(TEN, 9), sac: bas === 'ortu' ? sec(ORTU, 10) : sec(yasli ? AK : SAC, 10), ust: sec(UST, 11), alt: sec(ALT, 12), etek: kiz && r(13) < .55, canta: yasli || !cocuk && r(14) < .3 ? sec(CANTA, 15) : 0, g: 0, dur: 0, ara: 0, a: null, yaw: null, by: 0, sel: 0, d: 0 }; });
  }
  update(now, dt, cam, night) {
    const { me, others, q, solid } = this.env, R = [58, 80, 105, 120][q()] || 80, yog = (q() ? 1 : .6) * (1 - night * .55), m = this.m, n = {}, c = v => { let e = this.renk.get(v); if (!e) this.renk.set(v, e = new THREE.Color(v)); return e; }; for (const k in m) n[k] = 0;
    if ((this.secT -= dt) <= 0) { this.secT = .5; this.yakin = this.yol.filter(y => Math.hypot(y.x - cam.x, y.z - cam.z) < R + y.r + 8); for (const y of this.yakin) if (!y.p) this.ac(y); }
    this.kare = (this.kare || 0) + 1; this.pos.length = 0; const koy = (k, mat, v) => { const i = n[k]++; m[k].setMatrixAt(i, mat); m[k].setColorAt(i, c(v)); }, ek = (k, x, y, z, rx, rz, v) => { this.o.position.set(x, y, z); this.o.rotation.set(rx, 0, rz); this.o.updateMatrix(); koy(k, this.Bm.multiplyMatrices(this.M, this.o.matrix), v); };
    const ben = [me.p.x, me.p.y, me.p.z], yaya = !me.car && !me.ride && !me.bus && !me.fly; this.sozT -= dt;
    for (const y of this.yakin) { const p = y.p, N = p.length - 1; if (N < 4) continue; for (const w of y.k) {
      const hd = w.r < yog ? 1 : 0; if (w.a === null) w.a = hd; w.a += Math.sign(hd - w.a) * Math.min(Math.abs(hd - w.a), dt * 1.5); if (w.a <= .01 || n.govde >= CAP) continue;
      let d = (now * w.v + w.f * 2 * N - w.g) % (2 * N); if (d < 0) d += 2 * N; const geri = d > N, k = geri ? 2 * N - d : d, i = Math.min(N - 1, k | 0), f = k - i, a = p[i], b = p[i + 1], X = a[0] + (b[0] - a[0]) * f, Z = a[2] + (b[2] - a[2]) * f, uz = Math.hypot(X - cam.x, Z - cam.z);
      if (uz > R) { w.g = 0; w.dur = 0; w.yaw = null; continue; }
      const i2 = Math.max(0, Math.min(N, Math.round(k + (geri ? -1.5 : 1.5)))), D = p[i2], dx = D[0] - X, dz = D[2] - Z, L = Math.hypot(dx, dz) || 1, yon = L > .2 ? Math.atan2(-dx, -dz) : w.yaw ?? 0, sag = .24; const hx = X - dz / L * sag, hz = Z + dx / L * sag; w.x = w.yaw === null ? hx : w.x + (hx - w.x) * Math.min(1, dt * 9); w.z = w.yaw === null ? hz : w.z + (hz - w.z) * Math.min(1, dt * 9); const hy = a[1] + (b[1] - a[1]) * f; w.y = w.yaw === null ? hy : w.y + (hy - w.y) * Math.min(1, dt * 9);
      // ışıklı geçidin başında yayaya yeşil yanmasını bekler
      const i3 = Math.max(0, Math.min(N, geri ? Math.ceil(k) - 1 : Math.floor(k) + 1)), ge = y.g[i3], bek = ge && !y.g[Math.max(0, Math.min(N, geri ? i3 + 1 : i3 - 1))] && this.env.kav.yaya(ge.j, ge.gr, now) !== 1; if (bek) w.g += w.v * dt; w.bek = bek;
      // önüne blok konduysa görünmez geçer; duvarın içinde yürüyen köylü olmasın
      if (solid(w.x, w.y + .5, w.z) || solid(w.x, w.y + 1.3, w.z)) { w.yaw ??= yon; continue; }
      // selam: yanına gelince durur, döner, el sallar
      const px = ben[0] - w.x, pz = ben[2] - w.z, pu = Math.hypot(px, pz); w.ara -= dt; if (yaya && pu < 3 && Math.abs(ben[1] - w.y) < 2 && w.ara <= 0 && this.sozT <= 0 && !world0(me)) { w.dur = 3.2; w.ara = 45; this.sozT = 4; this.konus(w, night > .6 && h(w.s, now | 0) < .5 ? GECE : SOZ, now); }
      const dur = w.dur > 0; if (dur) { w.dur -= dt; w.g += w.v * dt; } else if (w.g > 0 && !bek) w.g = Math.max(0, w.g - dt * w.v * .35); w.sel += ((dur ? 1 : 0) - w.sel) * Math.min(1, dt * 7);
      const hedef = dur ? Math.atan2(-px, -pz) : yon; w.yaw ??= hedef; w.yaw += Math.atan2(Math.sin(hedef - w.yaw), Math.cos(hedef - w.yaw)) * Math.min(1, dt * 7);
      w.gor = this.kare; this.pos.push([w.x, w.y, w.z, bek]); w.d += dur || bek ? 0 : w.v * dt * (w.g > 0 ? 1.35 : 1); w.yur = (w.yur ?? 1) + ((bek ? 0 : 1) - (w.yur ?? 1)) * Math.min(1, dt * 8); const am = (1 - w.sel) * .55 * w.yur, sn = Math.sin(w.d * 4.4 / w.boy) * am, s = w.boy * w.a;
      this.o.position.set(w.x, w.y + Math.abs(Math.cos(w.d * 4.4 / w.boy)) * am * .05, w.z); this.o.rotation.set(0, w.yaw, 0); this.o.scale.setScalar(s); this.o.updateMatrix(); this.M.copy(this.o.matrix); this.o.scale.setScalar(1);
      ek('govde', 0, BACAK, 0, 0, 0, w.ust); if (w.etek) ek('etek', 0, BACAK, 0, 0, 0, w.ust); const bk = Math.sin(now * .7 + w.s) * .06; ek('bas', 0, BACAK + .64, 0, bk, 0, w.ten); if (uz < 45) ek('yuz', 0, BACAK + .64, 0, bk, 0, '#ffffff'); ek(w.bas, 0, BACAK + .64, 0, bk, 0, w.sac);
      const eS = w.sel * (2.7 + Math.sin(now * 10) * .3); for (const q of [-1, 1]) { ek('bacak', q * .12, BACAK, 0, q * sn, 0, w.alt); const kr = w.canta && q < 0 ? 0 : -q * sn * .9, kz = q > 0 ? eS : -.05; ek('kol', q * .33, BACAK + .6, 0, kr, kz, w.ust); ek('el', q * .33, BACAK + .6, 0, kr, kz, w.ten); } if (w.canta && !w.yard) ek('canta', -.33, BACAK + .6, 0, 0, -.05, w.canta);
      if (this.kon === w) this.balon.position.set(w.x, w.y + 1.95 * w.boy + .35, w.z);
    } }
    if (this.kon && (this.konT -= dt) <= 0) { this.kon = null; this.balon.visible = false; }
    for (const k in m) { m[k].count = n[k]; m[k].instanceMatrix.needsUpdate = true; m[k].instanceColor.needsUpdate = true; }
  }
  // baktığın yöndeki en yakın köylü
  bul(eye, dir, R, sart) { let b = null, bu = R; for (const y of this.yakin) for (const w of y.k || []) { if (!(w.a > .6) || w.yaw === null || w.x === undefined || w.gor !== this.kare) continue; const x = w.x - eye.x, Y = w.y + w.boy * .95 - eye.y, z = w.z - eye.z, L = Math.hypot(x, Y, z); if (L >= bu || L > 1.4 && (x * dir.x + Y * dir.y + z * dir.z) / L < .9 || !sart(w)) continue; b = w; bu = L; } return b; }
  soyle(w, s, now) { w.dur = 3.2; w.ara = 45; this.sozT = 4; this.konus(w, [s], now); }
  konus(w, l, now) { const s = l[h(w.s, now | 0) * l.length | 0]; let t = this.dok.get(s); if (!t) this.dok.set(s, t = this.env.textTex(s, '#fbf5e8', '#1d2b2a')); this.balon.material.map = t; this.balon.material.needsUpdate = true; this.kon = w; this.konT = 3.4; this.balon.visible = true; }
}
const world0 = me => me.sleep || me.lift;
