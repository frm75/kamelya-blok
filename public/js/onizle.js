// Yönetim sayfasındaki karakter resimleri: seçim değişince yeniden çizilir
import * as THREE from 'three'; import { CHARS, makeCharacter } from './characters.js'; import { spec } from './gorunum.js';
const W = 200, H = 280, r = new THREE.WebGLRenderer({ alpha: true, antialias: true }), k = new THREE.PerspectiveCamera(26, W / H, .1, 50), s = new THREE.Scene(), d = new THREE.DirectionalLight('#fff3e0', 2.4);
r.setSize(W, H, false); k.position.set(0, 1.05, 4.5); k.lookAt(0, .95, 0); d.position.set(-2, 4, 5); s.add(new THREE.HemisphereLight('#fff', '#b9a68a', 2.2), d);
function ciz(c, q) { const m = makeCharacter(q, true); s.add(m.root); m.st.by = Math.PI + .3; for (let i = 0; i < 20; i++) m.update(.05, { speed: 0, ground: true, vy: 0, yaw: Math.PI + .3, pitch: 0 }); r.render(s, k); const g = c.getContext('2d'); g.clearRect(0, 0, W, H); g.drawImage(r.domElement, 0, 0, W, H); m.dispose(); }
for (const kart of document.querySelectorAll('.kart')) {
  const c = kart.querySelector('canvas'), f = kart.querySelector('form.gor'), alan = f.querySelector('fieldset'); c.width = W; c.height = H;
  const yap = () => { const v = new FormData(f), ch = f.elements.ch.value; alan.hidden = ch !== ''; ciz(c, ch === '' ? spec(Object.fromEntries(v)) : CHARS[ch]); }; f.addEventListener('change', yap); yap();
}
