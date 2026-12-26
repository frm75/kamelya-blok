// Akan sıvıların yüzeyi (worker.js çağırır): köşe yükseklikleri komşu dört hücrenin ortalaması, böylece yüzey kaynağa doğru kesintisiz yükselir.
import { CS, OPAQUE, KIND, TX, SVI, LVL, AKAN } from './blocks.js';
const PAD = 15, P = CS + 2 * PAD, PP = P * P, YAN = [[1, 0, 0, 1], [-1, 0, 1, 1], [0, 1, 4, P], [0, -1, 5, P]];
// kaynak suyun akan suya bakan yüzü çizilmez
export const ortu = (id, nb) => KIND[id] === 3 && AKAN[nb] === 1 && SVI[id] === SVI[nb] && SVI[id] > 0;
const boy = b => LVL[b] === 0 || LVL[b] === 8 ? 14 : SVI[b] === 1 ? 14 * (8 - LVL[b]) / 8 : 14 * (4 - LVL[b]) / 4;
export function akanlar(v, yh, sky, blk, bufs) {
  const N = PP * yh, at = k => k >= 0 && k < N ? v[k] : 0, H4 = [0, 0, 0, 0];
  // (x,z) köşesinin yüksekliği: k, köşenin artı tarafındaki hücre
  const kose = (k, f) => { let t = 0, n = 0; for (const o of [0, -1, -P, -P - 1]) { const b = at(k + o); if (SVI[b] === f) { if (SVI[at(k + o + PP)] === f) return 16; if (!AKAN[b]) return f === 2 ? 16 : 14; const h = boy(b); if (LVL[b] === 8) { t += h * 6; n += 6; } else { t += h; n++; } } } return n ? t / n : 14; };
  for (let k0 = 0; k0 < N; k0 += PP) for (let z = 0; z < CS; z++) { let k = k0 + PAD + (z + PAD) * P; for (let x = 0; x < CS; x++, k++) {
    const id = v[k]; if (KIND[id] !== 9) continue; const f = SVI[id], X = x * 16, Y = k0 / PP * 16, Z = z * 16, su = f === 1, buf = bufs[su ? 2 : 0], ust = SVI[at(k + PP)] === f, t = TX[id * 6]; let s = sky[k], l = blk[k]; if (sky[k + PP] > s) s = sky[k + PP]; s *= 16; l *= 16; if (s > 240) s = 240; if (l > 240) l = 240;
    H4[0] = ust ? 16 : kose(k, f); H4[1] = ust ? 16 : kose(k + 1, f); H4[2] = ust ? 16 : kose(k + P + 1, f); H4[3] = ust ? 16 : kose(k + P, f); // (0,0) (1,0) (1,1) (0,1)
    // akış yönü: alçalan tarafa; 1..16 = açı, 0 = durgun
    const gx = H4[0] + H4[3] - H4[1] - H4[2], gz = H4[0] + H4[1] - H4[2] - H4[3], yon = Math.hypot(gx, gz) < .6 ? 0 : 1 + (Math.round(Math.atan2(gz, gx) / 6.28319 * 16) + 16) % 16, ao = su ? yon : 240;
    if (!ust) { buf.need(); buf.v(X, Y + H4[0], Z, t, 2, ao, s, l); buf.v(X, Y + H4[3], Z + 16, t, 2, ao, s, l); buf.v(X + 16, Y + H4[2], Z + 16, t, 2, ao, s, l); buf.v(X + 16, Y + H4[1], Z, t, 2, ao, s, l); buf.q(0, H4[0] + H4[2] < H4[1] + H4[3]); }
    const alt = at(k - PP); if (k0 && !OPAQUE[alt] && SVI[alt] !== f) { buf.need(); buf.v(X, Y, Z, t, 3, ao, s, l); buf.v(X + 16, Y, Z, t, 3, ao, s, l); buf.v(X + 16, Y, Z + 16, t, 3, ao, s, l); buf.v(X, Y, Z + 16, t, 3, ao, s, l); buf.q(0, 0); }
    for (const [a, c, d] of YAN) { const n = at(k + a + c * P); if (OPAQUE[n]) continue; const [p, q] = a > 0 ? [2, 1] : a < 0 ? [0, 3] : c > 0 ? [3, 2] : [1, 0]; let taban = 0; if (SVI[n] === f) { if (AKAN[n] || !ust) continue; taban = 14; if (SVI[at(k + a + c * P + PP)] === f) continue; }
      const cx = i => X + (i === 1 || i === 2 ? 16 : 0), cz = i => Z + (i > 1 ? 16 : 0); buf.need(); buf.v(cx(p), Y + taban, cz(p), t, d, ao, s, l); buf.v(cx(q), Y + taban, cz(q), t, d, ao, s, l); buf.v(cx(q), Y + H4[q], cz(q), t, d, ao, s, l); buf.v(cx(p), Y + H4[p], cz(p), t, d, ao, s, l); buf.q(0, 0); }
  } }
}
// Gölgelendirici eki: akan suyun dokusu akış yönünde kayar, yanlarda aşağı dökülür (TEX sırası katman no'su verir)
export function akanGolge(s, kat) {
  const de = (m, a, b) => { if (!m.includes(a)) console.warn('su gölgesi: yer bulunamadı', a); return m.replace(a, b); }, L = `${kat - .5}&&LAY<${kat + .5}`;
  s.vertexShader = de('varying vec2 vAk;\n' + s.vertexShader, 'vWP=wp0;', `vWP=wp0; vAk=vec2(0.); if(layerA>${L.replace('LAY', 'layerA')}){vLi.x=1.; if(data.y>.5){float a=(data.y-1.)*.392699; vAk=vec2(cos(a),sin(a));}}`);
  s.fragmentShader = de('varying vec2 vAk;\n' + s.fragmentShader, ' vec4 r=vN3==6?', ` if(vLay>${L.replace('LAY', 'vLay')}){ float k=dot(vAk,vAk)>.2?1.:0.; if(vN3==2||vN3==3){vec2 d=k>.5?normalize(vAk):vec2(0.,1.); uv=vec2(dot(vP.xz,vec2(-d.y,d.x)),-dot(vP.xz,d)*.6+fract(uTime*.8)*k);} else uv=vec2(vN3<2?vP.z:vP.x,-vP.y*.6-fract(uTime*1.4)); }\n vec4 r=vN3==6?`);
}
// akıntı yönü [x, z] ya da null (oyuncu, eşya ve kayık için ortak)
const YON = [0, 0], KOMSU = [[1, 0], [-1, 0], [0, 1], [0, -1]], sev = n => LVL[n] === 8 ? 0 : LVL[n];
export function akisYonu(get, x, y, z) { x = Math.floor(x); y = Math.floor(y); z = Math.floor(z); const b = get(x, y, z), f = SVI[b]; if (!f) return null; let X = 0, Z = 0; const h = sev(b); for (const [a, c] of KOMSU) { const n = get(x + a, y, z + c); if (SVI[n] === f) { const d = sev(n) - h; X += a * d; Z += c * d; } else if (AKAN[b] && !n && SVI[get(x + a, y - 1, z + c)] !== 0) { X += a * 3; Z += c * 3; } } const L = Math.hypot(X, Z); if (L < .1) return null; YON[0] = X / L; YON[1] = Z / L; return YON; }
// su yüzeyinin yüksekliği (x,z sütununda, y çevresinde) ya da null
export function yuzey(get, x, y, z) { for (let Y = Math.floor(y) + 1; Y >= Math.floor(y) - 1; Y--) { const b = get(x, Y, z); if (SVI[b] === 1) return Y + boy(b) / 16; } return null; }
// nokta sıvının içinde mi (alçak akıntıda yüzeyin üstü kuru sayılır)
export const icinde = (get, x, y, z) => { const b = get(x, y, z); return SVI[b] > 0 && (!AKAN[b] || SVI[get(x, y + 1, z)] === SVI[b] || y - Math.floor(y) < boy(b) / 16); };
