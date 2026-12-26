import * as THREE from 'three';
import { W, H, CS, SH, NC, NS, KT, NK, B, BLOCKS, KIND, SOLID, TEX, HO, NSO, ND, EMIS, LIQ } from './blocks.js';
import { AKAN, SVI } from './blocks.js'; import { akanGolge } from './su-yuzey.js';
const PAD = 15, P = CS + 2 * PAD;
export const U = { uTime: { value: 0 }, uNight: { value: 0 }, uTex: { value: null }, uSky: { value: new THREE.Color() }, uDim: { value: 0 }, uEye: { value: new THREE.Vector2() } };
const wi = TEX.indexOf('window'), cu = TEX.indexOf('curtain'), la = TEX.indexOf('lamp'), wa = TEX.indexOf('water');
const VH = `attribute float layerA; attribute vec4 data; uniform float uTime; uniform vec2 uEye; varying vec3 vP; varying vec3 vWP; flat varying int vN3; flat varying float vLay; varying vec3 vLi;
const vec3 NRM[7]=vec3[7](vec3(1.,0.,0.),vec3(-1.,0.,0.),vec3(0.,1.,0.),vec3(0.,-1.,0.),vec3(0.,0.,1.),vec3(0.,0.,-1.),vec3(0.,1.,0.));\n`;
const BEGIN = `vec3 transformed=vec3(position); vP=position/16.; vLay=layerA; vN3=int(mod(data.x,8.)); vLi=vec3(data.y/255.,data.z/240.,data.w/240.);
vec3 wp0=(modelMatrix*vec4(position,1.)).xyz; if(data.x>7.5){float t=uTime*1.7, sw=.85*(1.-smoothstep(14.,42.,distance(wp0.xz,uEye))); transformed.x+=(sin(t+wp0.x*.7+wp0.y*.9)+sin(t*2.3+wp0.z*1.3)*.4)*sw; transformed.z+=cos(t*.9+wp0.z*.8+wp0.y*.6)*sw;}
if(layerA>${wa - .5}&&layerA<${wa + .5}&&vN3==2){transformed.y+=sin(uTime*1.6+wp0.x*.9)*.7+cos(uTime*1.3+wp0.z*1.1)*.7;} vWP=wp0;`;
const FH = `precision highp sampler2DArray; uniform sampler2DArray uTex; uniform float uNight; uniform float uTime; uniform vec3 uSky; uniform float uDim; varying vec3 vP; varying vec3 vWP; flat varying int vN3; flat varying float vLay; varying vec3 vLi;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec4 blockTex(){vec2 uv; if(vN3==0)uv=vec2(-vP.z,-vP.y); else if(vN3==1)uv=vec2(vP.z,-vP.y); else if(vN3==2||vN3==3)uv=vP.xz; else if(vN3==4)uv=vec2(vP.x,-vP.y); else if(vN3==5)uv=vec2(-vP.x,-vP.y); else uv=vec2((fract(vP.x)-.15)/.7,1.-clamp(fract(vP.y+.001)/.9375,0.,.999));
 if(vLay>${EMIS[0] - .5}&&vLay<${EMIS[0] + .5}) uv+=vec2(sin(uTime*.23+vP.x*.4)*.12,uTime*.035); if(vLay>${TEX.indexOf('portal') - .5}&&vLay<${TEX.indexOf('portal') + .5}) uv+=vec2(sin(uTime*.9+vP.y*3.)*.12,uTime*.16); if(vLay>${wa - .5}&&vLay<${wa + .5}) uv+=vec2(sin(uTime*.5+vP.z),uTime*.12)*.25; vec4 r=vN3==6?textureLod(uTex,vec3(uv,vLay),0.):texture(uTex,vec3(uv,vLay)); return r;}\n`;
function patch(m, kind) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VH + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=NRM[int(mod(data.x,8.))];').replace('#include <begin_vertex>', BEGIN);
    s.fragmentShader = FH + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(vN3==6) normal=normalize(vNormal);').replace('#include <map_fragment>', `vec4 tx=blockTex(); ${kind === 1 ? 'if(tx.a<.35)discard; tx.a=1.;' : ''} diffuseColor*=tx;`)
      .replace('#include <aomap_fragment>', `float skl=vLi.y*vLi.y; float ao=.42+.58*vLi.x; reflectedLight.directDiffuse*=smoothstep(.35,.85,vLi.y)*mix(ao,1.,.5);
reflectedLight.indirectDiffuse*=ao*mix(max(.16,uDim),1.,skl); float bl=vLi.z*vLi.z*(.35+.65*max(uNight,1.-skl)); reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.72,.42)*bl*ao*.95;
bool isW=vLay>${wi - .5}&&vLay<${wi + .5}, isC=vLay>${cu - .5}&&vLay<${cu + .5}; if(isW||isC||${kind === 2 ? 'true' : 'false'}){ vec3 V=normalize(vWP-cameraPosition); vec3 nn=vN3==0?vec3(1,0,0):vN3==1?vec3(-1,0,0):vN3==4?vec3(0,0,1):vN3==5?vec3(0,0,-1):vec3(0,1,0); float fr=pow(1.-abs(dot(V,nn)),3.); reflectedLight.indirectDiffuse+=uSky*(.08+fr*.5)*skl*(tx.b>.75&&isW?0.:1.); ${kind === 2 ? 'diffuseColor.a=min(1.,diffuseColor.a+fr*.45);' : ''}
 if((isW||isC)&&vN3!=2&&vN3!=3){ vec3 c=floor(vWP-nn*.5); vec3 rm=floor(vec3(c.x/2.,(c.y)/3.,c.z/2.)); float r=h13(rm+7.); float on=step(isC?.62:.5,r)*uNight; vec2 f=fract(vWP.y)*vec2(1.); totalEmissiveRadiance+=mix(vec3(1.,.66,.3),vec3(.8,.9,1.),step(.86,r))*on*(.35+.4*fract(r*17.))*(tx.r>.8?0.:1.); } }
if(vLay>${la - .5}&&vLay<${la + .5}) totalEmissiveRadiance+=tx.rgb*(.12+1.5*uNight);
if(vLay>${EMIS[0] - .5}&&vLay<${EMIS[1] + .5}) totalEmissiveRadiance+=tx.rgb*tx.rgb*(vLay>${EMIS[1] - .5}?.7:1.1);`);
    if (kind === 2) akanGolge(s, TEX.indexOf('su_ak'));
  };
  m.customProgramCacheKey = () => 'v' + kind; return m;
}
export class World {
  constructor(scene) {
    this.scene = scene; this.mats = [patch(new THREE.MeshLambertMaterial(), 0), patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 1), patch(new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), 2)];
    this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); this.depth.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = VH + s.vertexShader.replace('#include <begin_vertex>', BEGIN); s.fragmentShader = FH + s.fragmentShader.replace('#include <map_fragment>', 'if(blockTex().a<.35)discard;'); };
    this.wait = []; this.calm = false; this.chunks = []; this.busy = 0; this.order = []; this.r = 8; this.count = 0; this.dim = 0; this.liq = false; const n = Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 2)); this.idle = []; for (let i = 0; i < n; i++) { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = e => { this.idle.push(w); const c = this.chunks[e.data.id]; c.busy = false; if (c.sent < c.ver) this.dirty = true; if (c.m && c.urg) { c.urg = 0; this.done(e.data); } else this.wait.push(e.data); }; w.onerror = e => console.error('worker', e.message); this.idle.push(w); }
  }
  // Harita karolar hâlinde gelir (5x5 chunk): yalnız çevredekiler bellekte açık durur, uzaklaşılanlar bırakılır.
  // Değişen bloklar c.ed içinde ayrıca saklanır; karo sonradan (ya da yeniden) gelince üstüne işlenir.
  async load(v, x, z, onP) {
    this.v = v; this.uni = { 0: new Uint8Array(CS * CS * SH) }; this.karo = new Uint8Array(NK * NK); this.yol = 0; this.tekrar = 0; const l = []; for (let k = 0; k < NC * NC; k++) l.push({ k, cx: k % NC, cz: k / NC | 0, s: null, ed: null, own: 0, ver: 1, sent: 0, m: null, top: 0, d: 99 }); this.chunks = l;
    const kd = this.yakin(x / CS, z / CS, 5); let n = 0; await Promise.all(kd.map(async t => { for (let i = 0; this.karo[t] !== 2; i++) { if (i > 4) throw new Error('Harita alınamadı'); if (i) await new Promise(r => setTimeout(r, 500 * i)); if (!this.karo[t]) await this.getir(t); } onP(++n / kd.length); }));
  }
  // (cx,cz) chunk konumuna r chunk'tan yakın karolar, yakından uzağa
  yakin(cx, cz, r) { const l = []; for (let j = 0; j < NK; j++) for (let i = 0; i < NK; i++) { const x = Math.max(i * KT - cx, 0, cx - (i + 1) * KT), z = Math.max(j * KT - cz, 0, cz - (j + 1) * KT), d = Math.hypot(x, z); if (d <= r) l.push([d, i + j * NK]); } return l.sort((a, b) => a[0] - b[0]).map(a => a[1]); }
  async getir(t) { this.karo[t] = 1; this.yol++; try { const r = await fetch(`map/p/${t}.gz?v=${this.v}`); if (!r.ok) throw new Error('karo ' + t + ': ' + r.status); this.isle(t, await r.arrayBuffer()); } catch (e) { this.karo[t] = 0; this.tekrar = performance.now() + 1500; console.warn(e.message); } this.yol--; }
  isle(t, buf) {
    const n = KT * KT * NS, ty = new Uint16Array(buf, 0, n), SZ = CS * CS * SH, x0 = t % NK * KT, z0 = Math.floor(t / NK) * KT; let o = n * 2;
    for (let q = 0; q < KT * KT; q++) { const c = this.chunks[x0 + q % KT + (z0 + Math.floor(q / KT)) * NC]; c.s = []; c.own = 0; c.top = 0; for (let i = 0; i < NS; i++) { const u = ty[q * NS + i]; if (u === 65535) { c.s.push(new Uint8Array(buf, o, SZ)); o += SZ; c.own |= 1 << i; } else c.s.push(this.uni[u] ||= new Uint8Array(SZ).fill(u)); if (u && i < NSO) c.top = i + 1; } if (c.ed) for (const [j, id] of c.ed) this.koy(c, j, id); c.ver++; }
    this.karo[t] = 2; this.dirty = true;
  }
  koy(c, j, id) { const i = j >> 14; if (!(c.own >> i & 1)) { c.s[i] = c.s[i].slice(); c.own |= 1 << i; } c.s[i][j & 16383] = id; if (id && i < NSO) c.top = Math.max(c.top, i + 1); }
  yuklu(x, z) { return x >= 0 && z >= 0 && x < W && z < W && !!this.chunks[(x >> 5) + (z >> 5) * NC].s; }
  // her karede: eksik karoları iste
  akit() { if (!this.ist?.length || this.yol >= 3 || performance.now() < this.tekrar) return; const t = this.ist.find(t => !this.karo[t]); if (t === undefined) this.ist = null; else this.getir(t); }
  birak(cx, cz) { const kal = new Set(this.yakin(cx, cz, this.r + 7)); for (let t = 0; t < NK * NK; t++) if (this.karo[t] === 2 && !kal.has(t)) { this.karo[t] = 0; for (let q = 0; q < KT * KT; q++) { const c = this.chunks[t % NK * KT + q % KT + (Math.floor(t / NK) * KT + Math.floor(q / KT)) * NC]; if (c.m) this.drop(c); c.s = null; c.own = 0; c.top = 0; c.sent = 0; c.ver++; } } }
  hazir(c) { for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) { const q = this.nb(c, x, z); if (q && !q.s) return false; } return true; }
  get(x, y, z) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); if (y < 0) return B.BEDROCK; if (y >= H || x < 0 || z < 0 || x >= W || z >= W) return 0; const c = this.chunks[(x >> 5) + (z >> 5) * NC]; if (!c.s) return c.ed?.get((x & 31) + ((z & 31) + y * CS) * CS) ?? 0; return c.s[y >> 4][(x & 31) + ((z & 31) + (y & 15) * CS) * CS]; }
  raw(x, y, z, id) { const c = this.chunks[(x >> 5) + (z >> 5) * NC], j = (x & 31) + ((z & 31) + y * CS) * CS; (c.ed ||= new Map()).set(j, id); if (c.s) this.koy(c, j, id); return c; }
  set(x, y, z, id) { if (x < 0 || z < 0 || x >= W || z >= W || y < 1 || y >= H) return; if (!this.yuklu(x, z)) { this.raw(x, y, z, id); return; } const old = this.get(x, y, z); if (old === id) return; this.raw(x, y, z, id); if ((y >= HO) !== !!this.dim) return; const far = BLOCKS[old].light || BLOCKS[id].light || (KIND[old] === 1) !== (KIND[id] === 1) ? 14 : 1; const seen = new Set(); for (const dz of [0, -far, far]) for (const dx of [0, -far, far]) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= W) continue; const k = (X >> 5) + (Z >> 5) * NC; if (seen.has(k)) continue; seen.add(k); const c = this.chunks[k]; c.ver++; const nx = Math.min(Math.abs((x >> 5) - c.cx) ? (x & 31) < 16 ? (x & 31) + 1 : 32 - (x & 31) : 0, 32); const near = Math.max(nx, (z >> 5) !== c.cz ? ((z & 31) < 16 ? (z & 31) + 1 : 32 - (z & 31)) : 0); c.urgent = near <= 1 ? 2 : 1; } this.dirty = true; }
  region(c) {
    let t = 0; const s0 = this.dim ? NSO : 0; if (this.dim) t = NS - NSO; else for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const q = this.nb(c, dx, dz); if (q) t = Math.max(t, q.top); } const yh = t * SH + 1, v = new Uint8Array(P * P * yh);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const q = this.nb(c, dx, dz); if (!q?.s) continue; const x0 = dx < 0 ? CS - PAD : 0, x1 = dx > 0 ? PAD : CS, z0 = dz < 0 ? CS - PAD : 0, z1 = dz > 0 ? PAD : CS, ox = PAD + dx * CS, oz = PAD + dz * CS; for (let s = 0; s < (this.dim ? t : q.top); s++) { const a = q.s[s0 + s]; if (a === this.uni[0]) continue; for (let y = 0; y < SH; y++) for (let z = z0; z < z1; z++) { const f = (z + y * CS) * CS; v.set(a.subarray(f + x0, f + x1), ox + x0 + (oz + z + (s * SH + y) * P) * P); } } } return { v, yh };
  }
  setDim(d) { if (d === this.dim) return; this.dim = d; U.uDim.value = d ? .5 : 0; for (const c of this.chunks) { if (c.m) this.drop(c); c.ver++; c.sent = 0; c.urgent = 0; } this.key = null; this.order = []; this.dirty = true; }
  nb(c, dx, dz) { const x = c.cx + dx, z = c.cz + dz; return x < 0 || z < 0 || x >= NC || z >= NC ? null : this.chunks[x + z * NC]; }
  update(px, pz) {
    U.uEye.value.set(px, pz);
    for (let k = this.calm ? 1 : 8; k-- && this.wait.length;) this.done(this.wait.shift()); // oyun sırasında karede tek parça: takılma olmasın
    const cx = Math.floor(px / CS), cz = Math.floor(pz / CS), key = cx + ',' + cz + ',' + this.r; this.akit();
    if (key !== this.key) { this.key = key; this.ist = this.yakin(px / CS, pz / CS, this.r + 3); this.birak(px / CS, pz / CS); const R = this.r, l = []; for (const c of this.chunks) { if (this.dim && (c.cx * CS < ND.x0 || c.cx * CS >= ND.x1 || c.cz * CS < ND.z0 || c.cz * CS >= ND.z1)) { c.d = 99; continue; } const d = Math.hypot(c.cx - cx, c.cz - cz); c.d = d; if (d <= R) l.push(c); else if (c.m && d > R + 1.5) { this.drop(c); c.sent = 0; } } l.sort((a, b) => a.d - b.d); for (const c of l) if (c.m?.[3]) c.m[3].visible = c.d <= 2.5; this.order = l; this.dirty = true; }
    if (!this.dirty || !this.idle.length) return; let n = 0; const go = c => { const w = this.idle.pop(); c.sent = c.ver; c.urg = c.urgent; c.urgent = 0; c.busy = true; const { v, yh } = this.region(c); w.postMessage({ id: c.k, ver: c.ver, v, yh, dim: this.dim }, [v.buffer]); n++; };
    for (const u of [2, 1]) for (const c of this.order) if (c.urgent === u && c.sent && c.sent < c.ver && !c.busy && this.idle.length && this.hazir(c)) go(c);
    for (const c of this.order) { if (!this.idle.length || n >= (this.calm ? 1 : 4)) return; if (c.sent < c.ver && !c.busy && this.hazir(c)) go(c); } if (!n && !this.order.some(c => c.sent < c.ver && this.hazir(c))) this.dirty = false;
  }
  drop(c) { if (c.m) for (const m of c.m) if (m) { this.scene.remove(m); m.geometry.dispose(); } if (c.m) this.count--; c.m = null; }
  done({ id, ver, yh, dim, o }) {
    const c = this.chunks[id]; if (dim !== this.dim) return; if (c.d > this.r + 1.5 || !c.s) return; this.drop(c); this.count++;
    c.m = o.map((b, i) => { if (!b) return null; const g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(b.a, 4); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('layerA', new THREE.InterleavedBufferAttribute(ib, 1, 3)); g.setAttribute('data', new THREE.BufferAttribute(b.d, 4)); g.setIndex(new THREE.BufferAttribute(b.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(256, yh * 8, 256), Math.hypot(256, 256, yh * 8)); g.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(512, yh * 16, 512)); const m = new THREE.Mesh(g, this.mats[i % 3]); m.scale.setScalar(1 / 16); m.position.set(c.cx * CS, dim ? HO : 0, c.cz * CS); m.castShadow = i < 2; m.receiveShadow = true; if (i === 3) m.visible = c.d <= 2.5; if (i === 1) m.customDepthMaterial = this.depth; m.matrixAutoUpdate = false; m.updateMatrix(); if (i === 2) m.renderOrder = 2; this.scene.add(m); return m; });
  }
  ready(r) { return this.order.length > 0 && this.order.filter(c => c.d <= r).every(c => c.m); }
  // Çarpışma kutuları (metre)
  boxes(x, y, z, all) { const id = this.get(x, y, z); if (!id || !all && !SOLID[id]) return []; const k = KIND[id]; if (all && (k === 6 || LIQ[id] && (!this.liq || AKAN[id]))) return []; if (k === 8) return [[x, y, z, x + 1, y + .07, z + 1]]; if (k === 5) return BLOCKS[id].boxes.map(b => [x + b[0] / 16, y + b[1] / 16, z + b[2] / 16, x + b[3] / 16, y + b[4] / 16, z + b[5] / 16]); if (k === 4) return [[x + .2, y, z + .2, x + .8, y + .8, z + .8]]; if (k === 7) { const c = (a, b) => { const q = KIND[this.get(x + a, y, z + b)]; return q === 7 || q === 1; }, r = [[x + .4, y, z + .4, x + .6, y + 1, z + .6]]; if (c(1, 0)) r.push([x + .5, y, z + .42, x + 1, y + 1, z + .58]); if (c(-1, 0)) r.push([x, y, z + .42, x + .5, y + 1, z + .58]); if (c(0, 1)) r.push([x + .42, y, z + .5, x + .58, y + 1, z + 1]); if (c(0, -1)) r.push([x + .42, y, z, x + .58, y + 1, z + .5]); return r; } return [[x, y, z, x + 1, y + 1, z + 1]]; }
  hits(a) { for (let y = Math.floor(a[1]); y <= Math.floor(a[4] - 1e-6); y++) for (let z = Math.floor(a[2]); z <= Math.floor(a[5] - 1e-6); z++) for (let x = Math.floor(a[0]); x <= Math.floor(a[3] - 1e-6); x++) for (const b of this.boxes(x, y, z)) if (a[0] < b[3] && a[3] > b[0] && a[1] < b[4] && a[4] > b[1] && a[2] < b[5] && a[5] > b[2]) return b; return null; }
  // Kutuya değen bütün çarpışma kutuları
  hepsi(a) { const r = []; for (let y = Math.floor(a[1]); y <= Math.floor(a[4] - 1e-6); y++) for (let z = Math.floor(a[2]); z <= Math.floor(a[5] - 1e-6); z++) for (let x = Math.floor(a[0]); x <= Math.floor(a[3] - 1e-6); x++) for (const b of this.boxes(x, y, z)) if (a[0] < b[3] && a[3] > b[0] && a[1] < b[4] && a[4] > b[1] && a[2] < b[5] && a[5] > b[2]) r.push(b); return r; }
  ray(o, d, max, solidOnly) { let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z); const s = [Math.sign(d.x), Math.sign(d.y), Math.sign(d.z)], inv = [1 / Math.abs(d.x || 1e-9), 1 / Math.abs(d.y || 1e-9), 1 / Math.abs(d.z || 1e-9)], t = [(s[0] > 0 ? x + 1 - o.x : o.x - x) * inv[0], (s[1] > 0 ? y + 1 - o.y : o.y - y) * inv[1], (s[2] > 0 ? z + 1 - o.z : o.z - z) * inv[2]]; for (let g = 0, T = 0; g < 400 && T <= max; g++) { let best = null; for (const b of this.boxes(x, y, z, !solidOnly)) { const h = slab(o, d, b); if (h && h.t <= max && (!best || h.t < best.t)) best = h; } if (best) return { x, y, z, id: this.get(x, y, z), n: best.n, t: best.t }; const i = t[0] < t[1] ? t[0] < t[2] ? 0 : 2 : t[1] < t[2] ? 1 : 2; T = t[i]; t[i] += inv[i]; if (i === 0) x += s[0]; else if (i === 1) y += s[1]; else z += s[2]; } return null; }
}
function slab(o, d, b) { let t0 = -1e9, t1 = 1e9, n = [0, 0, 0]; for (const [i, k] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const v = d[k] || 1e-9; let a = (b[i] - o[k]) / v, c = (b[i + 3] - o[k]) / v, s = -1; if (a > c) { [a, c] = [c, a]; s = 1; } if (a > t0) { t0 = a; n = [0, 0, 0]; n[i] = s; } t1 = Math.min(t1, c); } return t1 >= Math.max(t0, 0) && t0 > -.001 ? { t: t0, n } : null; }
