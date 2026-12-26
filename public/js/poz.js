// Karakter duruşlarına eklenen canlılık: yüzme, yay germe, yeme, irkilme, boşta kalınca küçük hareketler, mimik.
// characters.js her karede poz() çağırır; q eklem açıları, st karakterin kalıcı durumu.
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), S = Math.sin, C = Math.cos;
// 4 ye/iç, 5 irkil, 6 yay ger, 7 yayı bırak, 8 konuş (1-3 characters.js ve main.js içinde)
export function pozEmote(st, e) { if (e === 4) st.eat = 1; if (e === 5) st.ht = .45; if (e === 6) st.bowOn = 1; if (e === 7) { st.bowOn = 0; st.sw = 0; } if (e === 8) st.say = 2.2; }
export function poz(st, s, q, o, dt) {
  st.nx = st.ny = st.nz = st.bp = st.bz = st.byy = 0; st.mood = 0; const t = st.t, mix = (k, v, w) => q[k] += (v - q[k]) * w, still = o.sit || o.car || o.sleep || o.scooter;
  if (o.zombie) { q.tx -= .1; q.ty += S(st.ph * .5) * .14; st.nz = .14 + S(t * .9) * .1; st.nx = -.08 + S(t * 1.7) * .05; q.zL = S(t * 1.1) * .1; q.zR = -S(t * 1.3) * .1; return; }
  const run = Math.min(1, o.speed / 7), a = st.amp, sn = S(st.ph), baba = !!s.beard, mini = s.h < 1.2;
  if (!still && a > .02) { q.ty += sn * a * .1 * run; st.nz = -sn * a * .03; if (mini) { q.zL -= .55 * run * a; q.zR += .55 * run * a; q.y += Math.abs(C(st.ph)) * .03 * a; } else if (baba) { q.tx -= .03 * run; q.zL -= .06; q.zR += .06; } else q.eL += .35 * run * a, q.eR += .35 * run * a; }
  // yüzme
  st.sm = damp(st.sm || 0, st.wet && !o.fly && !still ? 1 : 0, 6, dt); if (st.sm > .01) {
    st.pr = damp(st.pr || 0, Math.min(1, Math.max(0, o.speed - .4) / 1.4), 5, dt); st.st = (st.st || 0) + dt * (1.5 + Math.min(4, o.speed) * 1.1); const w = st.sm * (1 - st.pr), p = st.sm * st.pr, u = st.st * 1.6, k = st.st;
    mix('aL', .45 + S(u) * .3, w); mix('aR', .45 + S(u) * .3, w); mix('zL', -1 + C(u) * .4, w); mix('zR', 1 - C(u) * .4, w); mix('lL', .3 + S(k * 1.8) * .45, w); mix('lR', .3 - S(k * 1.8) * .45, w); mix('kL', .7 + C(k * 1.8) * .3, w); mix('kR', .7 - C(k * 1.8) * .3, w);
    if (p > .01) { const c = k * 1.25 % 6.2832, d = (c + 3.1416) % 6.2832; mix('aL', 3.1416 - c, p); mix('aR', 3.1416 - d, p); mix('zL', -.18, p); mix('zR', .18, p); mix('eL', .25 + .4 * Math.max(0, S(c)), p); mix('eR', .25 + .4 * Math.max(0, S(d)), p); mix('lL', S(k * 4) * .32, p); mix('lR', -S(k * 4) * .32, p); mix('kL', .22 + S(k * 4 + 1) * .16, p); mix('kR', .22 - S(k * 4 + 1) * .16, p); q.tx *= 1 - p; mix('ty', S(c) * .25, p); q.y *= 1 - p; st.bp = -1.28 * p; st.bz = s.h * .5 * p; st.byy = s.h * .42 * p; st.nx = .85 * p; }
  }
  // yay
  st.bw = damp(st.bw || 0, st.bowOn ? 1 : 0, 9, dt); st.dr = damp(st.dr || 0, st.bowOn ? 1 : 0, 3, dt); if (st.bw > .01) { const w = st.bw, e = Math.max(-1, Math.min(1, o.pitch)); mix('aR', 1.52 + e, w); mix('eR', .02, w); mix('zR', -.1, w); mix('aL', 1.5 + e, w); mix('zL', .5 - st.dr * .25, w); mix('eL', .25 + st.dr * 1.75, w); q.ty += .5 * w; mix('lR', .18, w * (1 - a)); mix('lL', -.2, w * (1 - a)); }
  // yeme içme
  if (st.eat > 0) { st.eat -= dt; const e = Math.max(0, Math.min(1, (1 - st.eat) * 8, st.eat * 6)); mix('aR', .95, e); mix('eR', 1.75 + S(t * 24) * .14, e); mix('zR', -.42, e); st.nx += (-.12 + S(t * 24) * .06) * e; st.mood = S(t * 24) > 0 ? 3 : 0; }
  if (st.ht > 0) { st.ht -= dt; const e = S(Math.max(0, st.ht) / .45 * Math.PI); q.tx += .38 * e; st.nx += .25 * e; st.nz += .2 * e; mix('zL', -.8, e); mix('zR', .8, e); q.eL += e * .8; q.eR += e * .8; st.mood = 2; }
  if (st.say > 0) { st.say -= dt; if (!st.mood) st.mood = S(t * 17) + S(t * 11) > .1 ? 3 : 0; st.nx += S(t * 6) * .04; }
  if (st.emoT > 0 && !st.mood) st.mood = 1;
  // boşta: nefes, ağırlık değiştirme, bakınma ve kişiye göre küçük hareketler
  const free = o.ground && o.speed < .25 && !still && !o.crouch && st.emoT <= 0 && !(st.eat > 0) && !(st.ht > 0) && st.bw < .05 && st.sm < .05 && st.sw >= 1; st.id = damp(st.id || 0, free ? 1 : 0, free ? 3 : 14, dt); if (st.id < .02) { st.it = 2 + (st.it2 = ((st.it2 || .37) * 7.13 + .29) % 1) * 4; st.ia = -1; return; }
  const w = st.id, sh = S(t * .55), kid = !baba; q.ty += sh * .05 * w; q.lL += sh * .03 * w; q.lR -= sh * .03 * w; st.bx = 0; q.zL -= (.03 + S(t * 1.8) * .025) * w; q.zR += (.03 + S(t * 1.8) * .025) * w; st.ny += (S(t * .43) * .16 + S(t * 1.07) * .05) * w; st.nx += S(t * .61) * .05 * w;
  st.it -= dt; if (st.it <= 0) { if (st.ia >= 0) { st.ia = -1; st.it = 2.5 + Math.random() * 5; } else { st.ia = Math.random() * 5 | 0; st.it = st.iT = [2.8, 2.6, 2.2, 3, 2.6][st.ia]; } }
  if (st.ia < 0) return; const e = w * Math.min(1, st.it * 3, (st.iT - st.it) * 3), k = e * e * (3 - 2 * e);
  if (st.ia === 0) { st.ny += S((st.iT - st.it) * 2.3) * .75 * k; q.ty += S((st.iT - st.it) * 2.3) * .2 * k; } // etrafa bak
  if (st.ia === 1) { mix('zL', -2.7, k); mix('zR', 2.7, k); mix('eL', .5, k); mix('eR', .5, k); q.tx += .14 * k; st.nx += .3 * k; q.y += .015 * k; if (k > .6) st.mood = 3; } // gerin, esne
  if (st.ia === 2) { mix('aL', 2.15 + S(t * 13) * .08, k); mix('eL', 1.75 + S(t * 13) * .12, k); mix('zL', .5, k); st.nz += -.16 * k; } // başını kaşı
  if (st.ia === 3) { if (baba) { mix('zL', -.72, k); mix('zR', .72, k); mix('aL', -.35, k); mix('aR', -.35, k); mix('eL', 1.35, k); mix('eR', 1.35, k); st.nx += .08 * k; } else { const h = Math.abs(S(t * 7)); q.y += h * .09 * k * (mini ? 1.4 : 1); q.kL += (1 - h) * .35 * k; q.kR += (1 - h) * .35 * k; q.lL += (1 - h) * .18 * k; q.lR += (1 - h) * .18 * k; mix('zL', -.5 - h * .5, k); mix('zR', .5 + h * .5, k); if (k > .3) st.mood = 1; } } // baba elleri belinde, çocuklar yerinde zıplar
  if (st.ia === 4) { if (baba) { mix('aR', 1.25, k); mix('eR', 1.7 + S(t * 6) * .1, k); mix('zR', -.45, k); st.nx += (.06 + S(t * 6) * .03) * k; } else { q.lR += (.28 + Math.max(0, S(t * 9)) * .12) * k; q.kR += .12 * k; mix('zL', .25, k); mix('aL', -.45, k); mix('eL', .5, k); if (!st.el) { mix('zR', -.25, k); mix('aR', -.45, k); mix('eR', .5, k); } st.nz += .1 * k; } } // baba sakalını sıvazlar, çocuk ellerini arkada kavuşturup ayağını vurur
}
// 1 mutlu, 2 irkilmiş, 3 ağız açık
export function mimik(g, s, base, k) {
  g.drawImage(base, 0, 0); const by = s.beard ? 48 : 46, X = [13, 40];
  if (k < 3) for (const x of X) { g.fillStyle = s.skin; g.fillRect(x - 2, 23, 15, 16); g.fillStyle = '#2a1a14'; if (k === 1) { g.fillRect(x + 1, 30, 3, 3); g.fillRect(x + 3, 27, 5, 3); g.fillRect(x + 7, 30, 3, 3); } else { const l = x < 30; for (let i = 0; i < 4; i++) { g.fillRect(l ? x + 1 + i * 2 : x + 8 - i * 2, 26 + i * 1.5, 3, 2); g.fillRect(l ? x + 1 + i * 2 : x + 8 - i * 2, 36 - i * 1.5, 3, 2); } } }
  g.fillStyle = s.beard ? s.hair : s.skin; g.fillRect(21, by - 2, 22, 10); g.fillStyle = '#7a2a24';
  if (k === 1) { g.fillRect(22, by - 1, 20, 4); g.fillRect(24, by + 3, 16, 3); g.fillStyle = '#fff'; g.fillRect(24, by - 1, 16, 2); } else if (k === 2) { g.fillRect(27, by, 10, 5); } else { g.fillRect(26, by - 1, 12, 7); g.fillStyle = '#d9706a'; g.fillRect(28, by + 3, 8, 3); }
}
