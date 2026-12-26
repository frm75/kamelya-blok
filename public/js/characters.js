import * as THREE from 'three'; import { ITEMS } from './items.js';
import { poz, pozEmote, mimik } from './poz.js';
// 5 oynanabilir karakter. Ölçüler metre. Animasyon tamamen yordamsal (diz/dirsek eklemli).
export const CHARS = [
  { name: 'Erkek', age: '10 yaş', h: 1.40, skin: '#f0c39c', hair: '#dcb35c', eye: '#4a7a3a', style: 'short', top: '#2f7de0', sleeve: '#2f7de0', trim: '#ffd84a', leg: '#39506f', shoe: '#f2f2f0', print: 'star' },
  { name: 'Erkek', age: '10 yaş', h: 1.42, skin: '#dba67c', hair: '#1f1a1a', eye: '#4b3020', style: 'curly', top: '#e2483a', sleeve: '#f4f1ea', trim: '#f4f1ea', leg: '#3f8a4a', shorts: 1, shoe: '#22252a', print: 'stripe' },
  { name: 'Kız', age: '12 yaş', h: 1.54, skin: '#f2c8a6', hair: '#7a4524', eye: '#3f6fa8', style: 'long', top: '#8a4cc0', sleeve: '#8a4cc0', trim: '#f08fb8', leg: '#2b3350', shoe: '#f08fb8', print: 'heart', girl: 1 },
  { name: 'Küçük kız', age: '5 yaş', h: 1.10, skin: '#f7d2b4', hair: '#c98a3a', eye: '#4a7a9a', style: 'tails', top: '#ffd03f', sleeve: '#fff4d8', trim: '#ff7fa8', leg: '#fff4f0', shoe: '#ff6f9a', dress: 1, print: 'flower', girl: 1 },
  { name: 'Baba', age: 'sakallı', h: 1.82, skin: '#e3b088', hair: '#33241b', eye: '#4b3020', style: 'dad', beard: 1, kir: 1, top: '#2d5a57', sleeve: '#2d5a57', trim: '#e6ddc8', leg: '#3a3d45', shoe: '#6d4a2e', print: 'shirt' },
];
export const NPCS = [['#c9ccd1', '#5a5f66', 'short', 1.75], ['#a3161c', '#22252a', 'pony', 1.66], ['#d99a20', '#39506f', 'dad', 1.78], ['#2f5d44', '#6d5138', 'short', 1.72], ['#8fb0c8', '#2b3350', 'pony', 1.62], ['#efe6d2', '#7a4524', 'curly', 1.7]].map(([t, l, style, h], i) => ({ h, skin: ['#f0c39c', '#dba67c', '#e3b088'][i % 3], hair: ['#33241b', '#7a4524', '#8a8a8a', '#1f1a1a'][i % 4], eye: '#4b3020', style, top: t, sleeve: t, trim: '#ffffff', leg: l, shoe: '#22252a', beard: style === 'dad', girl: style === 'pony' }));
const box = new THREE.BoxGeometry(1, 1, 1);
const mat = c => new THREE.MeshLambertMaterial({ color: c });
function B(p, m, w, h, d, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(box, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }
const G = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
function canvasMat(f, w = 64, h = 64) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return new THREE.MeshLambertMaterial({ map: t }); }
// Kır sakal: koyu zemine gri ve beyaz teller; yer hep aynı ki göz kırparken oynamasın
const kirla = (g, x, y, w, h) => { for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const r = Math.abs(Math.sin((x + i) * 12.9898 + (y + j) * 78.233) * 43758.5453) % 1; if (r < .24) { g.fillStyle = r < .07 ? '#cbc4b9' : '#7f756b'; g.fillRect(x + i, y + j, 2, Math.min(h - j, 3)); } } };
const face = (s, shut) => canvasMat(g => {
  g.fillStyle = s.skin; g.fillRect(0, 0, 64, 64); const kid = s.h < 1.6;
  g.fillStyle = 'rgba(235,110,100,.28)'; if (kid || s.girl) { g.fillRect(6, 38, 11, 6); g.fillRect(47, 38, 11, 6); }
  for (const x of [13, 40]) { if (shut) { g.fillStyle = '#5a3a2a'; g.fillRect(x, 32, 11, 2); } else { g.fillStyle = '#fff'; g.fillRect(x, 26, 11, 11); g.fillStyle = s.eye; g.fillRect(x + (x < 30 ? 4 : 1), 27, 7, 10); g.fillStyle = '#15110f'; g.fillRect(x + (x < 30 ? 6 : 3), 29, 4, 6); g.fillStyle = '#fff'; g.fillRect(x + (x < 30 ? 5 : 2), 28, 2, 2); if (s.girl) { g.fillStyle = '#2a1a14'; g.fillRect(x - 1, 24, 13, 2); g.fillRect(x < 30 ? x - 2 : x + 11, 23, 2, 3); } } g.fillStyle = s.hair; g.fillRect(x, s.beard ? 19 : 20, 11, s.beard ? 4 : 2); }
  g.fillStyle = 'rgba(120,60,30,.3)'; g.fillRect(29, 38, 6, 3);
  if (!s.beard) { g.fillStyle = '#a34a3f'; g.fillRect(24, 47, 16, 2); g.fillRect(22, 45, 2, 2); g.fillRect(40, 45, 2, 2); if (kid) { g.fillStyle = '#fff'; g.fillRect(26, 49, 12, 3); g.fillStyle = '#a34a3f'; g.fillRect(26, 52, 12, 1); } } else { g.fillStyle = s.hair; g.fillRect(16, 43, 32, 5); g.fillRect(0, 40, 10, 24); g.fillRect(54, 40, 10, 24); g.fillRect(0, 50, 64, 14); if (s.kir) { kirla(g, 16, 43, 32, 5); kirla(g, 0, 44, 10, 20); kirla(g, 54, 44, 10, 20); kirla(g, 10, 50, 44, 14); } g.fillStyle = '#c9776a'; g.fillRect(24, 48, 16, 3); }
});
const chest = s => canvasMat(g => {
  g.fillStyle = s.top; g.fillRect(0, 0, 64, 64); g.fillStyle = s.trim;
  if (s.print === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 16, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); } else if (s.print === 'stripe') for (let y = 6; y < 64; y += 16) g.fillRect(0, y, 64, 7); else if (s.print === 'heart') { g.beginPath(); g.moveTo(32, 46); g.bezierCurveTo(8, 28, 20, 12, 32, 24); g.bezierCurveTo(44, 12, 56, 28, 32, 46); g.fill(); } else if (s.print === 'flower') { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(32 + Math.cos(i * 1.257) * 9, 30 + Math.sin(i * 1.257) * 9, 7, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 30, 6, 0, 7); g.fill(); } else if (s.print === 'kelebek') { for (const q of [-1, 1]) { g.fillStyle = s.trim; g.beginPath(); g.ellipse(32 + q * 10, 25, 10, 8, q * -.5, 0, 7); g.fill(); g.fillStyle = '#ff9f6b'; g.beginPath(); g.ellipse(32 + q * 8, 39, 7, 6, q * .5, 0, 7); g.fill(); } g.fillStyle = '#2b2a3a'; g.fillRect(30, 18, 4, 28); }
  else if (s.print === 'gokkusagi') ['#e2483a', '#ff9d2e', '#ffd84a', '#3f9a4a', '#2f7de0'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.arc(32, 44, 24 - i * 4, Math.PI, 0); g.stroke(); });
  else if (s.print === 'simsek') { g.beginPath(); for (const [x, y] of [[37, 8], [18, 36], [30, 36], [25, 56], [46, 27], [34, 27]]) g.lineTo(x, y); g.fill(); }
  else if (s.print === 'forma') { g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('10', 32, 45); }
  else if (s.print === 'benek') { for (let y = 8; y < 64; y += 14) for (let x = 6 + (y % 28 > 14 ? 8 : 0); x < 64; x += 16) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); } }
  else if (s.print === 'ay') { g.beginPath(); g.arc(30, 32, 16, 0, 7); g.fill(); g.fillStyle = s.top; g.beginPath(); g.arc(38, 27, 14, 0, 7); g.fill(); g.fillStyle = s.trim; for (const [x, y] of [[46, 22], [52, 40], [12, 12]]) g.fillRect(x, y, 4, 4); }
  else if (s.print === 'shirt') { g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 64; i += 16) { g.fillRect(i, 0, 5, 64); g.fillRect(0, i, 64, 5); } g.fillStyle = s.trim; g.fillRect(20, 0, 9, 7); g.fillRect(35, 0, 9, 7); for (let y = 12; y < 64; y += 13) g.fillRect(31, y, 3, 3); }
});
export function makeCharacter(s, simple) {
  const root = new THREE.Group(), body = G(root), hS = .29 + s.h * .012, leg = (s.h - hS) * (s.h < 1.2 ? .5 : .545), tor = s.h - hS - leg, w = .2 + s.h * .125, dp = w * .55, aw = w * .29, lw = w * .46;
  const M = { skin: mat(s.skin), hair: mat(s.hair), top: mat(s.top), sl: mat(s.sleeve), leg: mat(s.leg), shoe: mat(s.shoe), trim: mat(s.trim) };
  const hip = G(body, 0, leg, 0), torso = G(hip), ch = B(torso, M.top, w, tor, dp, 0, tor / 2, 0); ch.material = [M.top, M.top, M.top, M.top, M.top, chest(s)];
  if (s.dress) { B(torso, M.top, w * 1.25, tor * .3, dp * 1.5, 0, .02, 0); B(torso, M.top, w * 1.5, tor * .28, dp * 1.9, 0, -tor * .2, 0); B(torso, M.trim, w * 1.53, .025, dp * 1.94, 0, -tor * .33, 0); } else if (!s.print || s.print !== 'stripe') B(torso, M.trim, w * 1.02, .03, dp * 1.03, 0, .03, 0);
  const neck = G(torso, 0, tor, 0), head = B(neck, M.skin, hS, hS, hS * .94, 0, hS / 2, 0), f0 = face(s), f1 = simple ? f0 : face(s, true); const hm = [M.skin, M.skin, M.skin, M.skin, M.skin, f0]; head.material = hm;
  const H = (a, b, c, x, y, z) => B(neck, M.hair, a * hS, b * hS, c * hS, x * hS, y * hS, z * hS); const sway = [];
  H(1.08, .2, 1.04, 0, 1.02, .01); H(1.08, .62, .24, 0, .76, .45); H(.1, .5, .75, -.52, .8, .14); H(.1, .5, .75, .52, .8, .14);
  if (s.style === 'short') { H(.8, .15, .12, -.12, .93, -.5); H(.3, .1, .3, .2, 1.13, -.2); }
  if (s.style === 'curly') for (let i = 0; i < 13; i++) H(.32, .3, .32, Math.sin(i * 2.4) * .4, 1.1 + (i % 3) * .05, Math.cos(i * 2.4) * .38);
  if (s.style === 'pony') { H(1.08, .16, .12, 0, .95, -.5); H(.12, .7, .3, -.54, .55, .2); H(.12, .7, .3, .54, .55, .2); B(neck, M.trim, hS * .3, hS * .22, hS * .16, 0, hS * .86, hS * .6); const p = G(neck, 0, hS * .86, hS * .66); B(p, M.hair, hS * .34, hS * .62, hS * .26, 0, -hS * .3, .02); const p2 = G(p, 0, -hS * .6, .02); B(p2, M.hair, hS * .26, hS * .6, hS * .2, 0, -hS * .25, 0); sway.push([p, 1], [p2, 1.6]); }
  let sac = null; if (s.style === 'long') { // bele kadar açık saç: sırtta iki parça, yanlarda birer tutam
    H(1.08, .16, .12, 0, .95, -.5); H(.12, .72, .32, -.55, .5, .2); H(.12, .72, .32, .55, .5, .2); B(neck, M.trim, hS * 1.14, hS * .09, hS * .5, 0, hS * 1.08, -hS * .1);
    const p = sac = G(neck, 0, hS * .8, hS * .6), u = hS * .8 + tor * .42; B(p, M.hair, hS * 1.1, u, hS * .24, 0, -u / 2, 0); const p2 = G(p, 0, -u + .02, 0); B(p2, M.hair, hS * .96, tor * .34, hS * .2, 0, -tor * .17, 0); sac.userData.alt = p2; sac.userData.on = [-1, 1].map(q => { const o = G(neck, q * hS * .5, hS * .55, -hS * .4), v = hS * .55 + tor * .42; B(o, M.hair, hS * .2, v, hS * .15, 0, -v / 2, 0); return o; }); }
  if (s.style === 'tails') { H(1.06, .2, .12, 0, .92, -.49); for (const q of [-1, 1]) { B(neck, M.trim, hS * .2, hS * .24, hS * .24, q * hS * .6, hS * .82, hS * .1); const p = G(neck, q * hS * .7, hS * .84, hS * .1); p.userData.r = q * .5; B(p, M.hair, hS * .3, hS * .6, hS * .3, 0, -hS * .28, 0); sway.push([p, 1.3]); } }
  if (s.style === 'dad') { H(1, .22, .16, 0, .98, -.46); H(.7, .14, .5, .05, 1.14, -.1); }
  if (s.beard) { const sac0 = M.hair; if (s.kir) M.hair = canvasMat(g => { g.fillStyle = s.hair; g.fillRect(0, 0, 32, 32); kirla(g, 0, 0, 32, 32); }, 32, 32); H(1.06, .3, .5, 0, .1, -.27); H(.7, .16, .14, 0, -.06, -.48); H(.09, .5, .24, -.52, .42, -.12); H(.09, .5, .24, .52, .42, -.12); H(.56, .08, .08, 0, .325, -.5); M.hair = sac0; }
  const al = tor * .56 + .02, limb = (px, py, L, wd, m1, m2, foot) => { const a = G(foot ? hip : torso, px, py, 0); B(a, m1, wd, L, wd * 1.02, 0, -L / 2, 0); const b = G(a, 0, -L, 0); B(b, m2, wd * .92, L, wd * .94, 0, -L / 2, 0); return [a, b]; };
  const [aL, eL] = limb(-(w / 2 + aw / 2), tor - .03, al, aw, M.sl, M.skin), [aR, eR] = limb(w / 2 + aw / 2, tor - .03, al, aw, M.sl, M.skin);
  if (!s.shorts && !s.dress && s.print !== 'stripe') for (const e of [eL, eR]) B(e, M.sl, aw * .98, al * .72, aw, 0, -al * .34, 0);
  const ll = leg / 2, [lL, kL] = limb(-w * .25, 0, ll, lw, M.leg, s.shorts ? M.skin : M.leg, 1), [lR, kR] = limb(w * .25, 0, ll, lw, M.leg, s.shorts ? M.skin : M.leg, 1);
  for (const k of [kL, kR]) B(k, M.shoe, lw * 1.08, ll * .3, lw * 1.5, 0, -ll * .85, -lw * .2);
  const hand = G(eR, 0, -al, -.06); let sc = null, cr0 = null;
  root.userData = { s }; const mim = [];
  const st = { ph: 0, amp: 0, by: 0, land: 0, sw: 1, blink: 2 + Math.random() * 3, t: Math.random() * 9, hs: 0, yawV: 0, lastYaw: 0, air: 0, emo: 0, emoT: 0, lean: 0, wasG: true };
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  return {
    root, spec: s, hand, neck, height: s.h, swing() { st.sw = 0; }, st, emote(e) { if (e > 3) return pozEmote(st, e); st.emo = e; st.emoT = e === 1 ? 2.2 : 6; },
    armor(ids) { const key = (ids || []).join(); if (key === st.ak) return; st.ak = key; for (const o of st.arm || []) { o.removeFromParent(); o.material.dispose(); } const l = st.arm = []; (ids || []).forEach((id, k) => { const it = ITEMS[id]; if (!it) return; const m = mat(it.col), d = mat(it.col); d.color.multiplyScalar(.72); if (it.mat) for (const q of [m, d]) { q.emissive.copy(q.color); q.emissiveIntensity = .12; } const A = (...a) => l.push(B(...a));
      if (k === 0) { A(neck, m, hS * 1.2, hS * .3, hS * 1.2, 0, hS * 1.06, hS * .02); A(neck, m, hS * 1.2, hS * .75, hS * .2, 0, hS * .62, hS * .54); for (const q of [-1, 1]) A(neck, m, hS * .12, hS * .7, hS * 1.1, q * hS * .6, hS * .62, hS * .04); A(neck, d, hS * 1.22, hS * .1, hS * .12, 0, hS * .9, -hS * .58); }
      if (k === 1) { A(torso, m, w * 1.16, tor * .86, dp * 1.3, 0, tor * .57, 0); A(torso, d, w * .5, tor * .3, dp * 1.38, 0, tor * .62, 0); for (const a of [aL, aR]) A(a, m, aw * 1.4, al * .8, aw * 1.4, 0, -al * .28, 0); }
      if (k === 2) { A(torso, d, w * 1.12, tor * .2, dp * 1.24, 0, tor * .06, 0); for (const a of [lL, lR]) A(a, m, lw * 1.16, ll * .96, lw * 1.16, 0, -ll * .5, 0); for (const a of [kL, kR]) A(a, m, lw * 1.1, ll * .4, lw * 1.12, 0, -ll * .2, 0); }
      if (k === 3) for (const a of [kL, kR]) { A(a, m, lw * 1.2, ll * .5, lw * 1.2, 0, -ll * .68, 0); A(a, d, lw * 1.22, ll * .32, lw * 1.66, 0, -ll * .84, -lw * .2); } }); },
    hold(o) { st.el = !!o; hand.clear(); if (o) hand.add(o); },
    // o: {speed, ground, vy, yaw, pitch, fly, scooter, crouch}
    update(dt, o) {
      st.t += dt; const run = Math.min(1, o.speed / 7), mv = o.speed > .3 && !o.scooter; st.amp = damp(st.amp, mv && o.ground ? .45 + run * .6 : 0, 10, dt); st.ph += dt * (3.4 + o.speed * 1.45) * (mv ? 1 : .3) * (1.55 / (.7 + s.h * .5));
      let dy = Math.atan2(Math.sin(o.yaw - st.by), Math.cos(o.yaw - st.by)); const lim = o.speed > .3 ? 0 : .7; if (Math.abs(dy) > lim) st.by += (dy - Math.sign(dy) * lim) * (1 - Math.exp(-12 * dt)); dy = Math.atan2(Math.sin(o.yaw - st.by), Math.cos(o.yaw - st.by));
      const yv = (o.yaw - st.lastYaw); st.lastYaw = o.yaw; st.lean = damp(st.lean, Math.max(-.4, Math.min(.4, yv / Math.max(dt, .004) * .09)) * Math.min(1, o.speed / 6), 7, dt);
      if (o.ground && !st.wasG) st.land = Math.min(1, st.fall / 9); st.wasG = o.ground; st.fall = Math.max(0, -(o.vy || 0)); st.land = damp(st.land, 0, 9, dt); st.air = damp(st.air, o.ground || o.scooter ? 0 : 1, 11, dt); st.sw = Math.min(1, st.sw + dt * 3.6);
      const p = st.ph, a = st.amp, sn = Math.sin(p), cs = Math.cos(p), br = Math.sin(st.t * 1.8) * .02, cr = o.crouch ? 1 : 0; root.rotation.y = st.by;
      let q = { lL: sn * a, lR: -sn * a, kL: Math.max(0, -cs) * a * 1.5, kR: Math.max(0, cs) * a * 1.5, aL: -sn * a * .9, aR: sn * a * .9, eL: .12 + a * (.4 + run * .7), eR: .12 + a * (.4 + run * .7), zL: -.06 - br, zR: .06 + br, tx: -a * .1 - run * a * .12, y: Math.abs(cs) * a * .07 - a * .035, ty: sn * a * .12 };
      const ar = st.air, mix = (k, v, t) => q[k] += (v - q[k]) * t;
      if (o.fly && !o.ground) { mix('lL', -.15 + Math.sin(st.t * 2) * .08, ar); mix('lR', -.3 - Math.sin(st.t * 2) * .08, ar); mix('kL', .3, ar); mix('kR', .55, ar); mix('zL', -.6, ar); mix('zR', .6, ar); q.tx -= run * .7 * ar; }
      else { const up = o.vy > 0; mix('lL', up ? .7 : .25, ar); mix('lR', up ? -.2 : -.35, ar); mix('kL', up ? 1.1 : .5, ar); mix('kR', .5, ar); mix('zL', up ? -.4 : -1.1, ar); mix('zR', up ? .4 : 1.1, ar); mix('aL', up ? -.5 : .3, ar); mix('aR', .4, ar); }
      if (o.scooter) q = { ...q, lL: -.12, lR: .16, kL: .28, kR: .2, aL: 1.0, aR: 1.0, eL: .35, eR: .35, zL: .04, zR: -.04, tx: -.1 - run * .12, y: .14 + Math.sin(st.t * 22) * .003 * o.speed, ty: 0 };
      if (o.zombie) { q.aL = 1.35 + sn * .12; q.aR = 1.35 - sn * .12; q.eL = q.eR = .08; }
      if (o.sit || o.car) { st.by = o.yaw; dy = 0; root.rotation.y = st.by; q = { ...q, lL: 1.45, lR: 1.45, kL: 1.15, kR: 1.15, aL: o.car ? 1.1 : .7, aR: o.car ? 1.1 : .7, eL: .25, eR: .25, zL: .05, zR: -.05, tx: .06, ty: 0, y: .5 - leg }; }
      q.kL += st.land * 1.2 + cr * .9; q.kR += st.land * 1.2 + cr * .9; q.lL += st.land * .6 + cr * .5; q.lR += st.land * .6 + cr * .5; q.y -= (st.land * .16 + cr * .13) * s.h; q.tx -= cr * .3 + st.land * .15;
      if (st.sw < 1) { const k = Math.sin(st.sw * Math.PI); q.aR = 1.5 * k + q.aR * (1 - k) - Math.sin(st.sw * 6.28) * .5; q.eR = .3; q.ty += k * .35; }
      st.emoT -= dt; if (o.speed > .5) st.emoT = 0; if (st.emoT > 0) { if (st.emo === 1) { q.zR = 2.7 + Math.sin(st.t * 11) * .35; q.aR = 0; q.eR = .3; } else { const t = st.t * 7; q.zL = -1.1 - Math.sin(t) * .8; q.zR = 1.1 - Math.sin(t) * .8; q.eL = q.eR = .9; q.lL = Math.sin(t) * .35; q.lR = -Math.sin(t) * .35; q.kL = q.kR = .35; q.y = Math.abs(Math.sin(t)) * .1 - .03; q.ty = Math.sin(t * .5) * .7; } }
      poz(st, s, q, o, dt);
      lL.rotation.x = q.lL; lR.rotation.x = q.lR; kL.rotation.x = -q.kL; kR.rotation.x = -q.kR; aL.rotation.set(q.aL, 0, q.zL); aR.rotation.set(q.aR, 0, q.zR); eL.rotation.x = q.eL; eR.rotation.x = q.eR;
      torso.rotation.set(q.tx + br * .5, q.ty, 0); { let y = leg + q.y; if (!(o.fly && !o.ground) && !o.scooter && !o.sit && !o.car && !o.sleep && !(st.sm > .05)) { const tb = (l, k) => ll * Math.cos(l) + ll * Math.cos(l - k) + Math.max(Math.sin(l - k) * -lw * .95, Math.sin(l - k) * lw * .55); y = Math.max(y, Math.max(tb(q.lL, q.kL), tb(q.lR, q.kR)) + Math.abs(Math.sin(st.lean)) * w * .48 + .004); } hip.position.y = y; } // tabanlar yere girmesin
      body.rotation.z = o.sleep || o.car || o.sit ? 0 : st.lean; body.rotation.x = o.sleep ? Math.PI / 2 : 0; body.position.set(o.car ? -.38 : 0, o.sleep ? .12 : 0, o.sleep ? -s.h * .1 : o.car ? .1 : 0); torso.scale.y = 1 + br * .4;
      neck.rotation.set(Math.max(-1, Math.min(1, o.pitch)) - q.tx * .8 + st.land * .2, dy - q.ty * .8, 0);
      neck.rotation.x += st.nx; neck.rotation.y += st.ny; neck.rotation.z = st.nz; body.rotation.x += st.bp; body.position.z += st.bz; body.position.y += st.byy; torso.scale.y -= st.land * .07;
      st.hs = damp(st.hs, -run * .9 - (o.vy || 0) * .05, 6, dt); for (const [g, k] of sway) g.rotation.set(-st.hs * k * .6 + Math.abs(cs) * a * .25 * k, 0, (g.userData.r || 0) + sn * a * .22 * k);
      if (sac) { st.sa = damp(st.sa || 0, run * .5 + Math.min(.6, Math.max(0, -(o.vy || 0)) * .05), 7, dt); sac.rotation.set(-.05 - st.sa - neck.rotation.x * .9 + Math.abs(cs) * a * .05, 0, sn * a * .06 - neck.rotation.z); for (const o of sac.userData.on) o.rotation.set(Math.max(-neck.rotation.x, -.1) + .03, 0, sn * a * .05 - neck.rotation.z); sac.userData.alt.rotation.set(-st.sa * .35 + br, 0, sn * a * .06); }
      st.blink -= dt; hm[5] = st.mood && !simple ? mim[st.mood] ||= canvasMat(g => mimik(g, s, f0.map.image, st.mood)) : st.blink < .12 ? f1 : f0; if (st.blink < 0) st.blink = 2 + Math.random() * 4;
      if (o.car && !cr0) { cr0 = makeCar(s.top); root.add(cr0); } if (cr0) { cr0.visible = !!o.car; for (const w of cr0.userData.w) w.rotation.x -= o.speed * dt / .32; }
      if (o.scooter && !sc) { sc = scooter(M.top); body.add(sc); } if (sc) { sc.visible = !!o.scooter; for (const wl of sc.userData.w) wl.rotation.x -= o.speed * dt / .1; }
    },
    dispose() { root.removeFromParent(); root.traverse(o => { for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); f1.map.dispose(); f1.dispose(); for (const m of mim) if (m) { m.map.dispose(); m.dispose(); } },
  };
}
function scooter(col) { const g = new THREE.Group(), d = mat('#2a2d33'), m = mat('#c9ccd1'); B(g, col, .17, .05, .72, 0, .13, .02); B(g, d, .15, .012, .62, 0, .16, .04); const st = G(g, 0, .13, -.36); st.rotation.x = .16; B(st, m, .045, .82, .045, 0, .41, 0); B(st, d, .46, .045, .045, 0, .83, 0); const l = B(st, new THREE.MeshBasicMaterial({ color: '#fff3c4' }), .06, .06, .04, 0, .7, -.03); l.castShadow = false; g.userData.w = [B(g, d, .06, .19, .19, 0, .1, -.4), B(g, d, .06, .19, .19, 0, .1, .38)]; return g; }

export function makeCar(col) { // üstü açık araba: içindekiler görünsün
  const g = new THREE.Group(), c = mat(col), d = mat('#23262b'), s = mat('#e6ddc8'), m = mat('#c9ccd1'), gl = new THREE.MeshLambertMaterial({ color: '#bfe3ee', transparent: true, opacity: .35 }), li = new THREE.MeshBasicMaterial({ color: '#fff3c4' }), rd = new THREE.MeshBasicMaterial({ color: '#ff3a2a' });
  B(g, d, 1.6, .16, 3.9, 0, .36, 0); B(g, c, 1.8, .42, 1.25, 0, .62, -1.42); B(g, c, 1.8, .44, .72, 0, .63, 1.72); for (const x of [-.85, .85]) { B(g, c, .12, .46, 2.3, x, .62, .25); B(g, m, .13, .03, 2.3, x, .86, .25); } B(g, m, 1.84, .12, .1, 0, .42, -2.08); B(g, m, 1.84, .12, .1, 0, .42, 2.1);
  for (const [x, z] of [[-.4, .22], [.4, .22]]) { B(g, s, .62, .14, .6, x, .48, z); B(g, s, .62, .62, .14, x, .8, z + .34); } B(g, s, 1.45, .14, .5, 0, .5, 1.02); B(g, s, 1.45, .5, .12, 0, .78, 1.3); B(g, d, 1.6, .2, .16, 0, .86, -.82); const w = B(g, gl, 1.56, .46, .04, 0, 1.12, -.84); w.castShadow = false; w.rotation.x = .35; B(g, m, 1.62, .04, .05, 0, 1.33, -.76).rotation.x = .35; const st = B(g, d, .36, .36, .05, -.4, .92, -.58); st.rotation.x = -.5;
  for (const x of [-.62, .62]) { B(g, li, .34, .17, .06, x, .68, -2.05).castShadow = false; B(g, rd, .34, .14, .06, x, .7, 2.09).castShadow = false; } B(g, mat('#fbf5e8'), .5, .13, .03, 0, .44, 2.16);
  g.userData.w = [[-.82, -1.3], [.82, -1.3], [-.82, 1.32], [.82, 1.32]].map(([x, z]) => { const w = G(g, x, .32, z); B(w, d, .24, .64, .64); B(w, m, .25, .3, .3); return w; }); return g;
}
