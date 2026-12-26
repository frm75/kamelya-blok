// Arsalar (istemci): arsa penceresi, sınır gösterimi, haritalar ve "buraya dokunamazsın" uyarısı
import * as THREE from 'three'; import { BOY, ENCOK, bul, izinli, SERBEST } from './arsa-ortak.js'; import * as A from './audio.js';
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; }, bt = (c, s, f) => { const b = el('button', c, s); b.type = 'button'; b.onclick = f; return b; };
export function makeArsa(g) {
  const { me, world, scene, send, toast, show, lock } = g, $ = s => document.querySelector(s); let L = [], ad = [], sil = 0, uyT = 0;
  const at = (x, y, z) => bul(L, x, y, z), benim = a => izinli(a, me.name);
  // hücrelerden biri başkasının arsasındaysa uyar ve true dön
  function engel(l) { for (const e of l) { const a = at(e[0], e[1], e[2]); if (benim(a)) continue; if (performance.now() - uyT > 1500) { uyT = performance.now(); toast(`Burası ${a.o} adlı oyuncunun arsası`); } return true; } return false; }
  // ---- pencere ----
  const s = el('section', 'panel ail'), hd = el('header'), ic = el('div', 'ic arsa'); s.id = 'arsa'; s.hidden = true; hd.append(el('h2', '', 'Arsalarım'), el('p', '', 'Arsandaki blokları, sandıkları ve hayvanları yalnız sen ve izin verdiklerin değiştirebilir.'), bt('kapat', 'Kapat', () => { show(null); lock(); })); s.append(hd, ic); document.body.append(s);
  function render() {
    const l = L.filter(a => a.o === me.name), b = at(me.p.x, me.p.y, me.p.z), out = [el('h3', '', 'Burayı arsam yap')];
    if (world.dim) out.push(el('p', '', 'Alt Dünya\'da arsa alınmaz.')); else if (b) out.push(el('p', '', b.o === me.name ? 'Şu an kendi arsandasın.' : `Şu an ${b.o} adlı oyuncunun arsasındasın.`)); else if (l.length >= ENCOK) out.push(el('p', '', `${ENCOK} arsan var. Yenisi için önce birini bırak.`));
    else { const r = el('div', 'seg'); for (const [n, w] of BOY) { const q = bt('', '', () => { A.click(); send({ t: 'arsa', k: 'al', r: w }); }); q.append(el('b', '', n), el('small', '', `${w} × ${w} blok`)); r.append(q); } out.push(r, el('p', '', 'Arsanın ortası, şu an durduğun yer olur.')); }
    l.forEach((a, i) => {
      const k = el('div', 'ar'), d = Math.round(Math.hypot((a.x0 + a.x1) / 2 - me.p.x, (a.z0 + a.z1) / 2 - me.p.z)), w = a.x1 - a.x0 + 1, r = el('div', 'seg'), u = bt('sil', sil === a.id ? 'Emin misin? Bırak' : 'Arsayı bırak', () => { A.click(); if (sil === a.id) { sil = 0; send({ t: 'arsa', k: 'sil', id: a.id }); } else { sil = a.id; render(); } });
      for (const n of ad) if (n !== me.name) { const v = a.d.includes(n), q = bt('', (v ? '✓ ' : '') + n, () => { A.click(); send({ t: 'arsa', k: 'izin', id: a.id, n, v: v ? 0 : 1 }); }); q.setAttribute('aria-pressed', v); r.append(q); }
      const h = el('div', 'cz'); h.append(el('h3', '', `Arsa ${i + 1}`), el('span', '', `${w} × ${w} blok, ${b === a ? 'içindesin' : d + ' m uzakta'}`), u); k.append(h, el('p', '', r.children.length ? 'Burada kimler değiştirebilsin?' : 'Başka biri oyuna girince ona buradan izin verebilirsin.'), r); out.push(k);
    }); const y = ic.scrollTop; ic.replaceChildren(...out); ic.scrollTop = y;
  }
  const ac = () => { sil = 0; render(); show('arsa'); };
  addEventListener('keydown', e => { if (e.code !== 'KeyP' || e.repeat || g.mode() !== 'play') return; if (!s.hidden) { show(null); lock(); } else if (!g.open()) ac(); });
  $('#home').before(bt('', 'Arsalarım', ac)); $('#chips').append(bt('bs', 'Arsa', ac)); { const x = el('dt'); x.append(el('kbd', '', 'P')); $('#keys').append(x, el('dd', '', 'Arsalarım: yapını koru')); }
  // ---- sınır: yaklaşınca görünen ince duvar ----
  const geo = new THREE.BufferGeometry(); { const p = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], v = []; p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % 4]; v.push(a, 0, b, c, 0, d, c, 1, d, a, 0, b, c, 1, d, a, 1, b); }); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); }
  const M = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false, fog: false }), yes = M('#5fe08a'), no = M('#ff6a4a'), duv = new Map();
  function step() {
    for (const [id, m] of duv) if (!L.some(a => a.id === id)) { m.removeFromParent(); duv.delete(id); }
    for (const a of L) { let m = duv.get(a.id); if (!m) { m = new THREE.Mesh(geo, yes); m.scale.set(a.x1 - a.x0 + 1.02, 3, a.z1 - a.z0 + 1.02); m.renderOrder = 4; m.frustumCulled = false; scene.add(m); duv.set(a.id, m); }
      const cx = (a.x0 + a.x1 + 1) / 2, cz = (a.z0 + a.z1 + 1) / 2, h = (a.x1 - a.x0 + 1) / 2, dx = Math.abs(me.p.x - cx) - h, dz = Math.abs(me.p.z - cz) - h, d = Math.max(dx, dz); m.visible = !world.dim && (d > 0 ? Math.hypot(Math.max(0, dx), Math.max(0, dz)) : -d) < 9 && !me.cine; if (m.visible) { m.position.set(cx, me.p.y - .6, cz); m.material = benim(a) ? yes : no; } }
  }
  // ---- haritalar ----
  const renk = a => benim(a) ? '#5fe08a' : '#ff6a4a';
  function mini(c) { if (world.dim || !L.length) return; c.save(); c.beginPath(); c.arc(90, 90, 90, 0, 7); c.clip(); c.translate(90, 90); c.rotate(me.yaw); c.scale(1.5, 1.5); c.lineWidth = 1.5; for (const a of L) { c.strokeStyle = renk(a); c.strokeRect(a.x0 - me.p.x, a.z0 - me.p.z, a.x1 - a.x0 + 1, a.z1 - a.z0 + 1); } c.restore(); }
  function big(cv) { if (world.dim) return; const c = cv.getContext('2d'); c.textAlign = 'center'; c.lineJoin = 'round'; const k = cv.k || 1; c.font = `800 ${15 * k}px Segoe UI`; for (const a of L) { c.lineWidth = 3; c.strokeStyle = renk(a); c.strokeRect(a.x0, a.z0, a.x1 - a.x0 + 1, a.z1 - a.z0 + 1); const x = (a.x0 + a.x1) / 2, z = a.z1 + 18 * k; c.lineWidth = 5 * k; c.strokeStyle = 'rgba(10,30,30,.9)'; c.strokeText(a.o, x, z); c.fillStyle = '#fff'; c.fillText(a.o, x, z); } }
  function yer() { const a = !world.dim && at(me.p.x, me.p.y, me.p.z); if (a) $('#place span').textContent = a.o === me.name ? 'Senin arsan' : `Arsa sahibi: ${a.o}`; }
  function msg(m) { if (m.s) toast(m.s, 3500); if (m.l) { L = m.l; ad = m.ad; if (!s.hidden) render(); } }
  return { engel, msg, step, mini, big, yer, serbest: id => SERBEST.has(id), ac, get l() { return L; }, get panel() { return !s.hidden; } };
}
