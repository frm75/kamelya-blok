// Mahalle esnafı: kim, nerede, ne alıp ne satıyor (istemci ve sunucu ortak kullanır)
import { B, OF } from './blocks.js'; import { IT, ITEMS } from './items.js';
const id = k => IT[k] ?? B[k], L = a => a.map(([k, n, b]) => ({ i: id(k), n, b }));
// sat: oyuncuya verilen [eşya, adet, boncuk]; al: oyuncudan alınan [eşya, adet, boncuk]
export const GUNLUK = 8, UZAK = 6; // bir esnaf, bir eşyadan bir oyun gününde en çok 8 öbek alır
export const ESNAF = [
  { k: 'bahcivan', ad: 'Bahçıvan', p: [619.5 + OF, 39, 612.5 + OF], yaw: 1.2, soz: 'Hoş geldin! Toprağı çapala, tohumu ek, gerisini güneşe bırak.', renk: ['#3f8a4a', '#fbf5e8'], tip: { style: 'dad', beard: 1, hair: '#8a8a8a', top: '#3f8a4a', sleeve: '#e6ddc8', leg: '#6d5138', h: 1.74 },
    sat: L([['SEEDS', 6, 1], ['SAPLING', 2, 1], ['HOE1', 1, 2], ['FLOWER_R', 4, 1], ['FLOWER_Y', 4, 1], ['FLOWER_P', 4, 1], ['LALE', 4, 1], ['AYCICEK', 4, 1], ['KARPUZ', 2, 1], ['WBUCKET', 1, 5]]), al: L([['WHEATI', 6, 1], ['LOG', 16, 1], ['APPLE', 8, 1]]) },
  { k: 'simitci', ad: 'Simitçi', p: [684.5 + OF, 37, 610.5 + OF], yaw: 0, soz: 'Taze simit, sıcak simit! Buğdayla yumurta getirirsen boncuğu benden.', renk: ['#d0633a', '#fbf5e8'], tip: { style: 'short', hair: '#33241b', top: '#fbf5e8', sleeve: '#fbf5e8', leg: '#39506f', h: 1.76 },
    sat: L([['SIMIT', 3, 2], ['AYRAN', 2, 1], ['BAKLAVA', 2, 4], ['DONDURMA', 1, 1], ['CIKOLATA', 2, 2], ['MEYVESU', 1, 1]]), al: L([['WHEATI', 6, 1], ['EGG', 8, 1]]) },
  { k: 'bakkal', ad: 'Bakkal', p: [575.5 + OF, 57, 897.5 + OF], yaw: 0, soz: 'Buyur komşum, aradığın her şey rafta. Bugün ne lazım?', renk: ['#1f4fa0', '#fbf5e8'], tip: { style: 'dad', beard: 1, hair: '#33241b', top: '#8fb0c8', sleeve: '#8fb0c8', leg: '#3a3d45', h: 1.78 },
    sat: L([['BREAD', 3, 2], ['APPLE', 3, 1], ['TORCH', 8, 2], ['STRING', 4, 1], ['BOTTLE', 3, 2], ['CHEST', 1, 2], ['BUCKET', 1, 4], ['BED_HEAD', 1, 6], ['FIREWORK', 3, 2]]), al: L([['APPLE', 8, 1], ['EGG', 8, 1], ['STRING', 8, 1]]) },
  { k: 'kasap', ad: 'Kasap', p: [570.5 + OF, 56, 884.5 + OF], yaw: Math.PI, soz: 'Köftelik etim taze! Deri ve yün de alırım.', renk: ['#a3161c', '#ffffff'], tip: { style: 'short', hair: '#1f1a1a', top: '#ffffff', sleeve: '#ffffff', trim: '#a3161c', leg: '#22252a', h: 1.8 },
    sat: L([['KOFTE', 2, 2], ['LAHMACUN', 2, 2], ['PIZZA', 1, 2], ['MEAT', 2, 1], ['BONE', 2, 1]]), al: L([['MEAT', 5, 1], ['LEATHER', 4, 1], ['WHITE', 6, 1]]) },
  { k: 'demirci', ad: 'Demirci', p: [1019.5 + OF, 61, 772.5 + OF], yaw: -Math.PI / 2, soz: 'Çekiç benden, demir senden. Aletin sağlamsa işin kolay olur.', renk: ['#5a5f66', '#ffc93a'], tip: { style: 'dad', beard: 1, hair: '#1f1a1a', top: '#6d4a2e', sleeve: '#dba67c', leg: '#3a3d45', h: 1.84 },
    sat: L([['PICK2', 1, 8], ['AXE2', 1, 7], ['SWORD2', 1, 7], ['SHOVEL2', 1, 4], ['BOW', 1, 5], ['ARROW', 16, 3], ['ARM10', 1, 7], ['ARM11', 1, 11], ['ARM12', 1, 10], ['ARM13', 1, 6], ['GEM', 1, 14], ['CEKIC2', 1, 12], ['MAKAS', 1, 3], ['DURBUN', 1, 5], ['BISIKLET', 1, 10], ['MOTOR', 1, 24]]), al: L([['COAL', 10, 1], ['IRON', 3, 1], ['GOLDI', 2, 1], ['GEM', 1, 4]]) },
  { k: 'aktar', ad: 'Aktar', p: [1019.5 + OF, 60, 763.5 + OF], yaw: -Math.PI / 2, soz: 'İksirin sırrı sabırdır. Siğili, tozu, tüyü bende bulursun.', renk: ['#8a4cc0', '#fbf5e8'], tip: { style: 'pony', girl: 1, hair: '#7a4524', top: '#8a4cc0', sleeve: '#8a4cc0', trim: '#f08fb8', leg: '#2b3350', h: 1.66 },
    sat: L([['WART0', 2, 3], ['SUGAR', 4, 1], ['FEATHER', 4, 1], ['BLAZE', 1, 3], ['QUARTZI', 2, 2], ['GLOW', 2, 2], ['DUST0', 4, 2], ['LAPIS', 4, 3], ['P_CAN', 1, 5]]), al: L([['BONE', 5, 1], ['POWDER', 4, 1], ['FLINT', 8, 1], ['LAPIS', 8, 1], ['DUST0', 12, 1], ['QUARTZI', 8, 1]]) },
  { k: 'kasif', ad: 'Kâşif', p: [625.5 + OF, 40, 661.5 + OF], yaw: -Math.PI / 2, soz: 'Eski geçidin öbür ucunda bir kale, kalede uyuyan bir bekçi var. Onu yalnız çağrı taşı uyandırır; ailenle git!', renk: ['#2d5a57', '#ffc93a'], tip: { style: 'curly', hair: '#7a4524', top: '#2d5a57', sleeve: '#e6ddc8', trim: '#ffc93a', leg: '#6d5138', h: 1.72 },
    sat: L([['KORTAS', 1, 14], ['OBSIDIAN', 2, 3], ['LIGHTER', 1, 3], ['P_ATES', 1, 6], ['GAPPLE', 1, 8]]), al: L([['RAW_GOLD', 3, 1], ['NBRICKI', 8, 1], ['ROD', 1, 2]]) },
];
export const SUNAK = [669.5 + OF, 265, 551.5 + OF]; // Alt Dünya kalesindeki çağrı sunağı
export const dolu = i => ITEMS[i]?.dur ? { d: ITEMS[i].dur } : {};
// ---- hayvanlar neyle beslenir ----
export const YEM = { sheep: IT.WHEATI, cow: IT.WHEATI, chicken: IT.SEEDS };
