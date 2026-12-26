// Su ve lav davranışı (istemci): akan hücrelerin ucuz güncellenmesi, yüzme, akıntı, nefes, ses, su altı parçacıkları
import { W, H, HO, CS, NC, B, KIND, SOLID, SVI, AKAN, LVL } from './blocks.js'; import { akisYonu, yuzey, icinde } from './su-yuzey.js'; import * as A from './audio.js';
const NEFES = 18; // saniye
export function makeSu(g) {
  const { me, world, sv, toast, emit, keys } = g, get = (x, y, z) => world.get(x, y, z), F = new Set(), asil = world.set.bind(world), damla = [150, 205, 235], kop = [225, 242, 250]; let ses = 0, sesT = 0, bogT = 0, lavT = 0, hava = NEFES, uyari = false, islak = false, kabT = 0, gosterge = -1, dus = [];
  // Akan su ışığı ve gölgeyi değiştirmez: yalnız içinde olduğu parça, acelesiz sıradan (karede bir parça) yenilenir
  const kirlet = k => { const c = world.chunks[k]; if (c) { c.ver++; world.dirty = true; } };
  world.set = (x, y, z, id) => {
    const old = world.get(x, y, z); { const i = x + z * W + y * W * W; if (AKAN[id]) F.add(i); else if (F.size) F.delete(i); } if (!(AKAN[id] || AKAN[old]) || SVI[id] === 2 || SVI[old] === 2 || KIND[id] === 1 || KIND[old] === 1 || id && !SVI[id]) return asil(x, y, z, id); if (old === id || x < 0 || z < 0 || x >= W || z >= W || y < 1 || y >= H) return;
    world.raw(x, y, z, id); if ((y >= HO) !== !!world.dim) return; const cx = x >> 5, cz = z >> 5, a = (x & 31) === 0 ? -1 : (x & 31) === CS - 1 ? 1 : 0, b = (z & 31) === 0 ? -1 : (z & 31) === CS - 1 ? 1 : 0, ic = (i, j) => { if (cx + i >= 0 && cz + j >= 0 && cx + i < NC && cz + j < NC) kirlet(cx + i + (cz + j) * NC); }; ic(0, 0); if (a) ic(a, 0); if (b) ic(0, b); if (a && b) ic(a, b);
  };
  const kutu = document.createElement('div'), ic = document.createElement('i'); kutu.className = 'o'; kutu.hidden = true; kutu.setAttribute('role', 'img'); kutu.append(ic); document.querySelector('#vit').append(kutu);
  const sicra = (n, v) => { for (let i = 0; i < n; i++) emit(me.p.x + (Math.random() - .5) * .7, Math.floor(me.p.y + .4) + .95, me.p.z + (Math.random() - .5) * .7, (Math.random() - .5) * v, 1.5 + Math.random() * v, (Math.random() - .5) * v, .03 + Math.random() * .03, .5 + Math.random() * .4, i % 3 ? damla : kop); };
  return {
    icinde: (x, y, z) => icinde(get, x, y, z),
    // sunucudan bütün akan hücreler (oyuna girince, bağlantı yenilenince)
    liste(l) { const y = new Map(); for (let i = 0; i < l.length; i += 2) y.set(l[i], l[i + 1]); const at = (i, id) => { const Y = Math.floor(i / (W * W)), r = i - Y * W * W; world.set(r % W, Y, Math.floor(r / W), id); }; for (const i of [...F]) { const Y = Math.floor(i / (W * W)), r = i - Y * W * W; if (!y.has(i)) { if (AKAN[world.get(r % W, Y, Math.floor(r / W))]) at(i, 0); F.delete(i); } } for (const [i, id] of y) at(i, id); },
    // fizik adımı: akıntı iter, baktığın yöne yüzersin, yüzeyde sakin durursun, kıyıya tutunup çıkarsın
    yuz(dt, wet, ileri, up, dn) {
      const sig = SVI[get(me.p.x, me.p.y + .1, me.p.z)], s = !!wet && SVI[get(me.p.x, me.p.y + .4, me.p.z)] === 1; if (s && !islak && me.v.y < -3 && !me.fly) { A.splash(); sicra(Math.min(34, 8 - me.v.y * 2 | 0), 3.4); } islak = s; if (!sig && !wet || me.fly || me.car) return;
      const d = akisYonu(get, me.p.x, me.p.y + .1, me.p.z); if (d) { const k = (sig === 1 ? 1.7 : .8) * (1 - Math.exp(-(me.ground ? 13 : 3.2) * dt)); me.v.x += d[0] * k; me.v.z += d[1] * k; } if (!s) return;
      const ey = me.p.y + me.eye, dip = SVI[get(me.p.x, ey, me.p.z)] === 1, t = 1 - Math.exp(-8 * dt); if (dip) { if (!up && !dn) me.v.y += ((ileri > .3 && Math.abs(me.pitch) > .12 ? Math.sin(me.pitch) * 4.2 : -.6) - me.v.y) * t; else if (dn) me.v.y += (-3.4 - me.v.y) * t; }
      else if (!dn && (up || ileri > .1)) { const u = yuzey(get, me.p.x, me.p.y + .4, me.p.z); if (u !== null) me.v.y += (Math.max(-2, Math.min(3, (u - me.p.y - me.eye * .78) * 7)) - me.v.y) * t; }
      if (up && ileri > .3 && !dip) { const a = g.box(), x = -Math.sin(me.yaw) * .14, z = -Math.cos(me.yaw) * .14; a[0] += x; a[3] += x; a[2] += z; a[5] += z; if (world.hits(a)) { a[1] += 1.15; a[4] += 1.15; if (!world.hits(a)) me.v.y = 6.6; } }
    },
    tick(dt) {
      const c = g.cam.position, bas = SVI[get(me.p.x, me.p.y + me.eye * .94, me.p.z)] === 1 && !me.sleep, goz = SVI[get(c.x, c.y, c.z)] === 1;
      // nefes (yalnız Macera)
      if (sv.on && !sv.dead) { if (bas) { hava = Math.max(0, hava - dt); if (hava < 5 && !uyari) { uyari = true; toast('Nefesin bitiyor, yüzeye çık!', 2200); } if (hava <= 0 && (bogT -= dt) <= 0) { bogT = 1.1; sv.hurt(2, 'aclik'); } } else { hava = Math.min(NEFES, hava + dt * 7); if (hava > 8) uyari = false; bogT = 0; } } else hava = NEFES;
      const n = sv.on && hava < NEFES ? Math.ceil(hava / NEFES * 10) : -1; if (n !== gosterge) { if (n >= 0 && n < gosterge && bas) A.kabarcik(); gosterge = n; kutu.hidden = n < 0; ic.style.width = Math.max(0, n) * 10 + '%'; kutu.setAttribute('aria-label', `Nefes ${Math.max(0, n)}/10`); }
      if (bas && (kabT -= dt) <= 0) { kabT = .35 + Math.random() * .5; const x = -Math.sin(me.yaw), z = -Math.cos(me.yaw); for (let i = 0; i < 3; i++) emit(me.p.x + x * .4 + (Math.random() - .5) * .3, me.p.y + me.eye - .1, me.p.z + z * .4 + (Math.random() - .5) * .3, x * .6, 4.6, z * .6, .015 + Math.random() * .025, .55, kop); }
      // akan lav yakar (kaynak lavı zaten Macera kodu yakıyor)
      const l = get(me.p.x, me.p.y + .2, me.p.z); if (AKAN[l] && SVI[l] === 2 && sv.on && !sv.dead) { if (!sv.fx.ates) { sv.burn = 7; document.querySelector('#burn').classList.add('on'); if ((lavT -= dt) <= 0) { lavT = .5; sv.hurt(4, 'ates'); } } } else lavT = 0;
      // çevredeki akan suyun sesi ve dökülen suyun sıçraması
      if ((sesT -= dt) <= 0) { sesT = .4; let v = 0; dus = []; if (F.size) for (let y = -3; y <= 3; y++) for (let z = -7; z <= 7; z++) for (let x = -7; x <= 7; x++) { const b = get(me.p.x + x, me.p.y + y, me.p.z + z); if (!AKAN[b] || SVI[b] !== 1) continue; v += (LVL[b] === 8 ? 3 : 1) / (2 + x * x + y * y * 2 + z * z); if (LVL[b] === 8 && dus.length < 8) { const X = Math.floor(me.p.x + x), Y = Math.floor(me.p.y + y), Z = Math.floor(me.p.z + z); if (SOLID[get(X, Y - 1, Z)] || get(X, Y - 1, Z) === B.WATER) dus.push([X, Y, Z]); } } ses = Math.min(1, v * .5); A.su(ses, goz); }
      if (dus.length && Math.random() < dt * 14) { const [x, y, z] = dus[Math.random() * dus.length | 0]; for (let i = 0; i < 2; i++) emit(x + Math.random(), y + .15, z + Math.random(), (Math.random() - .5) * 2.4, 1.4 + Math.random() * 1.4, (Math.random() - .5) * 2.4, .025 + Math.random() * .03, .45, i ? kop : damla); }
    },
    get hava() { return hava; }, set hava(v) { hava = v; }, F, get ses() { return ses; }
  };
}
