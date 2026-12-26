// Arsa kuralları (istemci ve sunucu ortak kullanır)
import { HO, B } from './blocks.js';
export const BOY = [['Küçük', 15], ['Orta', 25], ['Büyük', 41]], ENCOK = 3; // kenar uzunluğu (blok), kişi başı arsa
export const bul = (l, x, y, z) => { if (y >= HO) return null; x = Math.floor(x); z = Math.floor(z); for (const a of l) if (x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1) return a; return null; };
export const izinli = (a, ad) => !a || a.o === ad || a.d.includes(ad);
// misafirin de kullanabildiği düzenekler (kapılar ayrıca serbest)
export const SERBEST = new Set([B.LEVER0, B.LEVER1, B.BTN0, B.BTN1]);
