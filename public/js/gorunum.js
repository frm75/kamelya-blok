// Yeni oyuncular için görünüm seçenekleri. Yönetim sayfası, sunucu ve oyun aynı listeyi kullanır; ilk seçenek varsayılandır.
export const GOR = {
  cin: { ad: 'Cinsiyet', s: { k: 'Kız', e: 'Erkek' } },
  yas: { ad: 'Yaş', s: { y10: '10 yaş', y5: '5 yaş', y8: '8 yaş', y12: '12 yaş', y15: '15 yaş', yet: 'Yetişkin' } },
  sac: { ad: 'Saç modeli', s: { long: 'Uzun açık', pony: 'At kuyruğu', tails: 'İki yandan bağlı', short: 'Kısa', curly: 'Kıvırcık', dad: 'Yana taranmış' } },
  renk: { ad: 'Saç rengi', s: { siyah: 'Siyah', kahve: 'Kahverengi', kumral: 'Kumral', sari: 'Sarı', kizil: 'Kızıl' } },
  ten: { ad: 'Ten rengi', s: { acik: 'Açık', bugday: 'Buğday', esmer: 'Esmer' } },
  kiyafet: { ad: 'Kıyafet', s: { kelebek: 'Turkuaz üst, kelebekli', gokkusagi: 'Beyaz üst, gökkuşaklı', simsek: 'Gri üst, şimşekli', forma: 'Yeşil forma, şort', benek: 'Mercan elbise, benekli', kareli: 'Kırmızı kareli gömlek', cizgili: 'Lacivert çizgili tişört', ay: 'Gece mavisi üst, ay ve yıldız' } }
};
const BOY = { k: { y5: 1.1, y8: 1.28, y10: 1.4, y12: 1.53, y15: 1.62, yet: 1.7 }, e: { y5: 1.12, y8: 1.29, y10: 1.42, y12: 1.54, y15: 1.7, yet: 1.8 } };
const SAC = { siyah: '#1b1719', kahve: '#6b3f24', kumral: '#a5713c', sari: '#e0b85c', kizil: '#b5502a' }, TEN = { acik: '#f4cbaa', bugday: '#dfaa80', esmer: '#a8734c' };
const KIYAFET = {
  kelebek: { top: '#1fa7a0', sleeve: '#1fa7a0', trim: '#fff1c9', leg: '#4a4f7a', shoe: '#ff8a5c', print: 'kelebek' }, gokkusagi: { top: '#f7f4ec', sleeve: '#f7f4ec', trim: '#4a9be0', leg: '#4a6fa5', shoe: '#e2483a', print: 'gokkusagi' },
  simsek: { top: '#5b6472', sleeve: '#5b6472', trim: '#ffb02e', leg: '#22252a', shoe: '#f4f1ea', print: 'simsek' }, forma: { top: '#1f8a4c', sleeve: '#f4f1ea', trim: '#f4f1ea', leg: '#f4f1ea', shoe: '#22252a', shorts: 1, print: 'forma' },
  benek: { top: '#f2705c', sleeve: '#fff0e2', trim: '#fff0e2', leg: '#fff0e2', shoe: '#7a3b4a', dress: 1, print: 'benek' }, kareli: { top: '#a8323a', sleeve: '#a8323a', trim: '#f1e3c4', leg: '#2f4a6b', shoe: '#5a3a24', print: 'shirt' },
  cizgili: { top: '#24365c', sleeve: '#24365c', trim: '#f4f1ea', leg: '#c7a86b', shoe: '#8a4a2a', print: 'stripe' }, ay: { top: '#2b2350', sleeve: '#2b2350', trim: '#ffd84a', leg: '#6a6590', shoe: '#ffd84a', print: 'ay' }
};
// Yalnız bilinen seçenekleri geçirir, eksik ya da yanlış olanın yerine varsayılanı koyar
export const gorT = g => Object.fromEntries(Object.entries(GOR).map(([a, { s }]) => { const v = g && Object.hasOwn(g, a) ? g[a] : ''; return [a, typeof v === 'string' && Object.hasOwn(s, v) ? v : Object.keys(s)[0]]; }));
// characters.js içindeki makeCharacter'ın istediği tanım
export function spec(g) { g = gorT(g); return { name: GOR.cin.s[g.cin], age: GOR.yas.s[g.yas], h: BOY[g.cin][g.yas], skin: TEN[g.ten], hair: SAC[g.renk], eye: g.ten === 'acik' ? '#4a6a8a' : '#4b3020', style: g.sac, girl: g.cin === 'k' ? 1 : 0, ...KIYAFET[g.kiyafet] }; }
