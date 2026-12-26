// Yerdeki eşyalar, uçan oklar, ateş topları ve fitili yanan TNT. Sunucu belirler, istemci aradaki hareketi hesaplar.
import { icinde } from './su-yuzey.js';
import * as THREE from 'three'; import { B, SOLID, HO, LIQ } from './blocks.js'; import { boxMaterials } from './textures.js';
const bx = new THREE.BoxGeometry(1, 1, 1);
export class Drops {
  constructor(scene, world, mesh, fx) { this.g = new THREE.Group(); scene.add(this.g); this.world = world; this.mesh = mesh; this.fx = fx; this.m = new Map(); this.wm = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .75 }); this.am = new THREE.MeshLambertMaterial({ color: '#8a5a2c' }); this.tm = new THREE.MeshLambertMaterial({ color: '#c9ccd1' }); this.fm = new THREE.MeshLambertMaterial({ color: '#f3f0e6' }); this.bm = new THREE.MeshBasicMaterial({ color: '#ffb03a' }); }
  build(k, item, n) {
    const g = new THREE.Group(), add = (m, sx, sy, sz, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(bx, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); g.add(o); return o; };
    if (k === 'a') { add(this.am, .035, .035, .62); add(this.tm, .06, .06, .1, 0, 0, .33); add(this.fm, .11, .015, .14, 0, 0, -.27); add(this.fm, .015, .11, .14, 0, 0, -.27); }
    else if (k === 'f') add(this.bm, .3, .3, .3); else if (k === 't') { const o = new THREE.Mesh(bx, this.tnt ||= boxMaterials(B.TNT)); o.position.y = .5; o.scale.setScalar(.98); g.add(o); g.userData.w = add(this.wm, 1.02, 1.02, 1.02, 0, .5, 0); }
    else for (let i = 0; i < Math.min(3, 1 + (n > 1) + (n > 16)); i++) { const o = this.mesh(item); if (!o) continue; const flat = o.geometry.type !== 'BoxGeometry'; o.rotation.set(0, flat ? 0 : .4, 0); o.scale.setScalar(flat ? .42 : .26); o.position.set(i * .07, (flat ? .24 : .17) + i * .05, i * .06); g.add(o); }
    return g;
  }
  set([id, k, x, y, z, vx, vy, vz, item, n, f]) { let e = this.m.get(id); if (!e) { e = { id, k, o: this.build(k, item, n), ph: Math.random() * 6, ox: 0, oy: 0, oz: 0 }; this.g.add(e.o); this.m.set(id, e); } else { e.ox += e.x - x; e.oy += e.y - y; e.oz += e.z - z; if (Math.hypot(e.ox, e.oy, e.oz) > 4) e.ox = e.oy = e.oz = 0; if (n !== e.n && k === 'i') { e.o.removeFromParent(); e.o = this.build(k, item, n); this.g.add(e.o); } } Object.assign(e, { x, y, z, vx, vy, vz, n, f, rest: k !== 'f' && !vx && !vy && !vz }); }
  del(id, to) { const e = this.m.get(id); if (!e) return; if (to) { e.to = to; e.tt = 0; } else { e.o.removeFromParent(); this.m.delete(id); } }
  clear() { for (const e of this.m.values()) e.o.removeFromParent(); this.m.clear(); }
  step(dt, cam, T) {
    const s = (x, y, z) => SOLID[this.world.get(x, y, z)];
    for (const e of [...this.m.values()]) {
      const o = e.o; if (e.to) { e.tt += dt * 5; const p = e.to(); if (e.tt >= 1 || !p) { this.del(e.id); continue; } o.position.lerpVectors(e.fr ||= o.position.clone(), p, e.tt * e.tt); o.scale.setScalar(1 - e.tt * .6); continue; }
      const K = Math.exp(-10 * dt); e.ox *= K; e.oy *= K; e.oz *= K;
      if (!e.rest) {
        if (e.k === 'f') { e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; if (Math.random() < dt * 40) this.fx(e.x, e.y, e.z); }
        else if (e.k === 'a') { e.vy -= 12 * dt; const x = e.x + e.vx * dt, y = e.y + e.vy * dt, z = e.z + e.vz * dt; if (!s(x, y, z)) { e.x = x; e.y = y; e.z = z; } o.rotation.set(-Math.atan2(e.vy, Math.hypot(e.vx, e.vz)), Math.atan2(e.vx, e.vz), 0, 'YXZ'); }
        else { e.vy = icinde(this.al ||= (a, b, c) => this.world.get(a, b, c), e.x, e.y + .1, e.z) ? Math.min(1.2, e.vy + 6 * dt) : Math.max(-30, e.vy - 20 * dt); for (const a of ['x', 'z', 'y']) { const q = e[a]; e[a] += e['v' + a] * dt; if (s(e.x, e.y, e.z)) { e[a] = q; if (a === 'y') { if (e.vy < 0) { e.y = Math.floor(q + .001) + .01; e.vx *= .5; e.vz *= .5; } } e['v' + a] = 0; } } }
      }
      e.ph += dt; const it = e.k === 'i'; o.position.set(e.x + e.ox, e.y + e.oy + (it ? .06 + Math.sin(e.ph * 2.4) * .05 : 0), e.z + e.oz); if (it) o.rotation.y = e.ph * 1.5; if (e.k === 'f') o.rotation.set(e.ph * 5, e.ph * 7, 0); if (e.k === 't') { e.f -= dt; o.userData.w.visible = Math.sin(e.f * (e.f < 1 ? 26 : 13)) > 0; o.scale.setScalar(e.f < .25 ? 1 + (.25 - Math.max(0, e.f)) * .9 : 1); if (Math.random() < dt * 22) this.fx(e.x, e.y + 1.1, e.z); }
      o.visible = Math.hypot(e.x - cam.x, e.z - cam.z) < 60 && (e.y >= HO) === (cam.y >= HO);
    }
  }
}
