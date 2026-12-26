// Blok kırma ve koyma efektleri: bloğun kendi dokusundan kopan parçalar, 10 aşamalı çatlak, koyarken oturma hareketi.
import * as THREE from 'three'; import { BLOCKS, KIND, SOLID, B } from './blocks.js'; import { boxMaterials } from './textures.js'; import { U } from './world.js';
const MAX = 900, rnd = Math.random;
function parcaMat() {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = s => {
    s.uniforms.uTex = U.uTex;
    s.vertexShader = 'attribute vec4 aT; varying vec4 vT;\n' + s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal=normalize((viewMatrix*vec4(.3,1.,.2,0.)).xyz);').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=vec4(aT.xy+vec2(position.x+.5,.5-position.y)*.25,aT.z,aT.w);');
    s.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray uTex; varying vec4 vT;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 tx=textureLod(uTex,vT.xyz,0.); if(tx.a<.1)discard; diffuseColor.rgb*=tx.rgb*vT.w*.85;');
  };
  m.customProgramCacheKey = () => 'parca'; return m;
}
// Çatlak: aynı kol listesinin giderek uzayan bölümü çizilir, böylece her aşama öncekinin devamıdır
function catlaklar() {
  let s = 4711; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, L = [], var_ = new Set();
  const kol = (x, y, a, n, t) => { for (let i = 0; i < n; i++) { const X = Math.round(x), Y = Math.round(y), k = X + Y * 16; if (X < 0 || Y < 0 || X > 15 || Y > 15) return; if (!var_.has(k)) { var_.add(k); L.push([X, Y, t + i]); } if (R() < .2 && n > 4) kol(x, y, a + (R() < .5 ? -1 : 1) * (.7 + R() * .7), n * .6 | 0, t + i + 1); a += (R() - .5) * .9; x += Math.cos(a); y += Math.sin(a); } };
  for (let i = 0; i < 6; i++) kol(7.5 + (R() - .5) * 3, 7.5 + (R() - .5) * 3, i * 1.047 + R() * .6, 11, i * 1.2); L.sort((a, b) => a[2] - b[2]);
  return Array.from({ length: 10 }, (_, q) => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), n = Math.ceil(L.length * (q + 1) / 10), dolu = new Set(L.slice(0, n).map(([x, y]) => x + y * 16)); for (const k of dolu) { const x = k % 16, y = k / 16 | 0; if (!dolu.has(k + 17) && x < 15 && y < 15) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x + 1, y + 1, 1, 1); } } for (const k of dolu) { const x = k % 16, y = k / 16 | 0; g.clearRect(x, y, 1, 1); g.fillStyle = `rgba(16,12,10,${.5 + q * .025})`; g.fillRect(x, y, 1, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; });
}
export function makeKirma({ scene, world, cam, LS }) {
  const geo = new THREE.PlaneGeometry(1, 1), aT = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), m = new THREE.InstancedMesh(geo, parcaMat(), MAX); geo.setAttribute('aT', aT); m.frustumCulled = false; m.count = 0; scene.add(m);
  const P = [], X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const doku = id => { const t = BLOCKS[id].tex; return id === B.GRASS ? t[2] : rnd() < .7 ? t[1] : t[0]; };
  // üstü kapalı yerde (oda, tünel) parçalar da loş olur
  const isik = (x, y, z) => { if (world.dim) return .8; x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); for (let i = 1; i < 26; i++) if (KIND[world.get(x, y + i, z)] === 1) return .55; return 1; };
  function ekle(x, y, z, vx, vy, vz, id, l, s, t) { if (P.length >= MAX) P.shift(); P.push({ x, y, z, vx, vy, vz, s, t, T: t, u: (rnd() * 13 | 0) / 16, v: (rnd() * 13 | 0) / 16, d: doku(id), l }); }
  const omur = () => .3 + Math.min(1.3, .2 / (rnd() * .9 + .1)), boy = () => .09 + rnd() * .1;
  // küçük saçılma: yere düşme, zıplama
  const sac = (x, y, z, id, n = 14, k = 1) => { if (!id || !BLOCKS[id]) return; const l = isik(x + .5, y + .5, z + .5); for (let i = 0; i < n; i++) ekle(x + rnd(), y + rnd(), z + rnd(), (rnd() - .5) * 4 * k, rnd() * 4 * k, (rnd() - .5) * 4 * k, id, l, boy(), omur()); };
  // blok kırıldı: bütün hacminden, merkezden dışa doğru parçalanır
  function patla(x, y, z, id, uzak) {
    if (!id || !BLOCKS[id]) return; const n = LS.q && !uzak ? 4 : 3, l = isik(x + .5, y + .5, z + .5), ince = KIND[id] === 4 || KIND[id] === 8;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++) { if (ince && rnd() < .6) continue; const p = (a + .5) / n, q = (b + .5) / n, r = (c + .5) / n, k = .7 + rnd() * .8; ekle(x + p, y + q, z + r, ((p - .5) * 4.6 + (rnd() - .5) * 1.6) * k, ((q - .5) * 3.4 + 2 + (rnd() - .5) * 1.4) * k, ((r - .5) * 4.6 + (rnd() - .5) * 1.6) * k, id, l, boy() * (ince ? .8 : 1.1), omur()); }
  }
  // kırarken vurulan yüzden dökülen kırıntı
  function vur(t, n = 1) { const f = t.n || [0, 1, 0], l = isik(t.x + .5 + f[0], t.y + f[1], t.z + .5 + f[2]); for (let i = 0; i < n; i++) { const p = [.1 + rnd() * .8, .1 + rnd() * .8, .1 + rnd() * .8].map((v, j) => f[j] ? (f[j] > 0 ? 1.07 : -.07) : v); ekle(t.x + p[0], t.y + p[1], t.z + p[2], f[0] * 1.1 + (rnd() - .5) * 1.4, f[1] * 1.2 + .8 + rnd(), f[2] * 1.1 + (rnd() - .5) * 1.4, t.id, l, boy() * .75, omur() * .7); } }
  // blok kondu: kenarlardan toz ve hafif oturma hareketi
  const MT = {}, kutu = new THREE.BoxGeometry(1, 1, 1), otur = [];
  function koy(x, y, z, id) {
    if (!id || !BLOCKS[id]) return; const l = isik(x + .5, y + .5, z + .5), alt = SOLID[world.get(x, y - 1, z)] ? .06 : .5;
    for (let i = 0; i < 12; i++) { const yan = i & 3, k = rnd(), d = 1.04, [a, c, vx, vz] = [[k, d, 0, 1], [k, 1 - d, 0, -1], [d, k, 1, 0], [1 - d, k, -1, 0]][yan]; ekle(x + a, y + alt + rnd() * .1, z + c, vx * (1 + rnd()) + (rnd() - .5) * .6, .6 + rnd() * 1.1, vz * (1 + rnd()) + (rnd() - .5) * .6, id, l, boy() * .7, .25 + rnd() * .3); }
    if (KIND[id] !== 1) return; const mt = MT[id] ||= boxMaterials(id).map(q => { q.transparent = true; q.depthWrite = false; return q; }), o = new THREE.Mesh(kutu, mt); o.position.set(x + .5, y + .5, z + .5); scene.add(o); otur.push({ o, mt, t: 0 });
  }
  const ct = catlaklar(), crack = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), new THREE.MeshBasicMaterial({ map: ct[0], transparent: true, depthWrite: false })); crack.visible = false; scene.add(crack);
  return { sac, patla, vur, koy, crack, P, asama(k) { crack.material.map = ct[Math.max(0, Math.min(9, k * 10 | 0))]; }, step(dt) {
    for (let i = otur.length - 1; i >= 0; i--) { const q = otur[i]; q.t += dt / .16; if (q.t >= 1) { q.o.removeFromParent(); otur.splice(i, 1); continue; } const k = 1 - q.t; q.o.scale.setScalar(1.004 + .13 * k * k); for (const a of q.mt) a.opacity = .85 * k; }
    cam.matrixWorld.extractBasis(X, Y, Z); const M = m.instanceMatrix.array, T = aT.array, dr = Math.exp(-.45 * dt); let n = 0;
    for (const p of P) { if ((p.t -= dt) <= 0) continue; p.vy -= 16 * dt; p.vx *= dr; p.vz *= dr;
      for (const a of ['x', 'y', 'z']) { const e = p[a]; p[a] += p['v' + a] * dt; if (SOLID[world.get(p.x, p.y - (a === 'y' ? p.s * .5 : 0), p.z)]) { p[a] = e; if (a === 'y') { p.vy *= -.18; const f = Math.exp(-9 * dt); p.vx *= f; p.vz *= f; } else p['v' + a] = 0; } }
      const s = p.s * Math.min(1, p.t / .15), i = n * 16, j = n * 4; M[i] = X.x * s; M[i + 1] = X.y * s; M[i + 2] = X.z * s; M[i + 4] = Y.x * s; M[i + 5] = Y.y * s; M[i + 6] = Y.z * s; M[i + 8] = Z.x * s; M[i + 9] = Z.y * s; M[i + 10] = Z.z * s; M[i + 3] = M[i + 7] = M[i + 11] = 0; M[i + 12] = p.x; M[i + 13] = p.y; M[i + 14] = p.z; M[i + 15] = 1; T[j] = p.u; T[j + 1] = p.v; T[j + 2] = p.d; T[j + 3] = p.l; P[n++] = p; }
    P.length = n; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = true; aT.needsUpdate = true; }
  } };
}
