// Renk tonlaması: blok renkleri dokudaki gibi canlı kalır, yalnız çok parlak yerler (güneş, lav, lamba) yumuşar.
// three'nin film benzeri ACES eğrisi renkleri soldurup griye çektiği için onun gövdesi bununla değiştirilir (OutputPass da aynı işlevi kullanır).
import * as THREE from 'three';
const DOY = 1.07, C = THREE.ShaderChunk, eski = 'vec3 ACESFilmicToneMapping( vec3 color ) {';
if (!C.tonemapping_pars_fragment.includes(eski)) console.warn('ton: ACES işlevi bulunamadı');
// .7'ye kadar aynen, üstü 1'e yaklaşan yumuşak eğri; kanal kanal ve orantılı hâlin karışımı parlak turuncuyu sarıya götürür, pembeye değil
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(eski, `vec3 ACESFilmicToneMapping( vec3 c ) { c*=toneMappingExposure; c=max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,${DOY}),0.); float m=max(c.r,max(c.g,c.b)); if(m>.7) c=mix(c*(1.-.09/(m-.4))/m,mix(c,1.-.09/max(c-.4,.3),step(.7,c)),.6); return c; }
vec3 eskiACES( vec3 color ) {`);
// Aynı işlem işlemcide: sis rengi gökle birebir aynı çıksın diye
export function ton(c, e) {
  c.multiplyScalar(e); const l = c.r * .2126 + c.g * .7152 + c.b * .0722, K = ['r', 'g', 'b']; for (const k of K) c[k] = Math.max(0, l + (c[k] - l) * DOY);
  const m = Math.max(c.r, c.g, c.b); if (m > .7) for (const k of K) { const v = c[k]; c[k] = v * (1 - .09 / (m - .4)) / m * .4 + (v < .7 ? v : 1 - .09 / (v - .4)) * .6; }
}
