// Blok tanımları: istemci, mesh worker'ı, sunucu ve harita üreticisi aynı dosyayı kullanır.
// HO: mahallenin tavanı. Üstündeki 96 kat (224-319) Alt Dünya'dır; oyunda ayrı bir dünya gibi çizilir.
// OF: harita sonradan her yöne 512 blok (toplam 1 km) genişletildi; eski mahallenin (0,0) köşesi şimdi (OF,OF).
export const OF = 512, W = 2240, H = 320, HO = 224, CS = 32, SH = 16, NC = W / CS, NS = H / SH, NSO = HO / SH;
export const KT = 5, NK = NC / KT; // harita karosu: 5x5 chunk; NK: bir kenardaki karo sayısı
export const ND = { x0: 416 + OF, x1: 800 + OF, z0: 416 + OF, z1: 800 + OF, k: W / 384 }; // Alt Dünya sınırları ve ölçeği
export const B = {}, BLOCKS = [], TEX = [];
const tex = n => { let i = TEX.indexOf(n); if (i < 0) { i = TEX.length; TEX.push(n); } return i; };
// kind: 0 hava, 1 opak küp, 2 kesik (yaprak), 3 saydam (cam/su), 4 çapraz bitki, 5 kutu model, 6 görünmez engel, 7 çit, 8 kızıltaş kablosu
function add(key, name, t, o = {}) {
  const a = Array.isArray(t) ? t : [t, t, t]; // üst, yan, alt
  const id = BLOCKS.length;
  B[key] = id;
  BLOCKS.push({ id, key, name, kind: 1, solid: true, light: 0, hard: 1, cat: 'Yapı', snd: 'stone', tex: t ? a.map(tex) : [0, 0, 0], ...o });
}
const G = [[0, 0, 0, 16, 16, 16]];
add('AIR', 'Hava', null, { kind: 0, solid: false, cat: null });
add('GRASS', 'Çimen', ['grass_top', 'grass_side', 'dirt'], { cat: 'Doğa', snd: 'grass' });
add('DIRT', 'Toprak', 'dirt', { cat: 'Doğa', snd: 'grass' });
add('STONE', 'Taş', 'stone', { cat: 'Doğa', hard: 1.6 });
add('BEDROCK', 'Ana kaya', 'bedrock', { cat: null, hard: Infinity });
add('SAND', 'Kum', 'sand', { cat: 'Doğa', snd: 'grass' });
add('WATER', 'Su', 'water', { kind: 3, solid: false, liquid: true, cat: 'Doğa' });
add('LOG', 'Odun', ['log_top', 'log', 'log_top'], { cat: 'Doğa', snd: 'wood' });
add('LEAVES', 'Çınar yaprağı', 'leaves', { kind: 2, cat: 'Doğa', snd: 'grass', hard: .5, sway: 1 });
add('PINE', 'Çam yaprağı', 'pine', { kind: 2, cat: 'Doğa', snd: 'grass', hard: .5, sway: 1 });
add('BLOSSOM', 'Çiçekli yaprak', 'blossom', { kind: 2, cat: 'Doğa', snd: 'grass', hard: .5, sway: 1 });
add('HEDGE', 'Çalı', 'hedge', { cat: 'Doğa', snd: 'grass', hard: .5 });
add('TALLGRASS', 'Uzun ot', 'tallgrass', { kind: 4, solid: false, cat: 'Doğa', snd: 'grass', hard: .2, sway: 1 });
add('FLOWER_R', 'Kamelya', 'flower_r', { kind: 4, solid: false, cat: 'Doğa', snd: 'grass', hard: .2, sway: 1 });
add('FLOWER_Y', 'Papatya', 'flower_y', { kind: 4, solid: false, cat: 'Doğa', snd: 'grass', hard: .2, sway: 1 });
add('FLOWER_P', 'Lavanta', 'flower_p', { kind: 4, solid: false, cat: 'Doğa', snd: 'grass', hard: .2, sway: 1 });
add('ASPHALT', 'Asfalt', 'asphalt', { cat: 'Sokak' });
add('LINE', 'Yol çizgisi', ['line', 'asphalt', 'asphalt'], { cat: 'Sokak' });
add('PAVE', 'Kaldırım', 'pave', { cat: 'Sokak' });
add('PAVE_RED', 'Kırmızı parke', 'pave_red', { cat: 'Sokak' });
add('CONCRETE', 'Beton', 'concrete', { cat: 'Sokak' });
add('TARTAN', 'Tartan zemin', 'tartan', { cat: 'Sokak', snd: 'grass' });
add('COURT_G', 'Yeşil saha', 'court_g', { cat: 'Sokak', snd: 'grass' });
add('COURT_B', 'Mavi saha', 'court_b', { cat: 'Sokak', snd: 'grass' });
add('PLASTER', 'Krem sıva', 'plaster');
add('PLASTER_W', 'Beyaz sıva', 'plaster_w');
add('PLASTER_P', 'Somon sıva', 'plaster_p');
add('PLASTER_Y', 'Sarı sıva', 'plaster_y');
add('PLASTER_G', 'Gri sıva', 'plaster_g');
add('PLASTER_B', 'Mavi sıva', 'plaster_b');
add('BRICK', 'Tuğla', 'brick', { hard: 1.4 });
add('ROOF', 'Kiremit', 'roof');
add('GRAVEL', 'Çatı çakılı', 'gravel');
add('MARBLE', 'Mermer', 'marble', { hard: 1.4 });
add('PLANKS', 'Tahta', 'planks', { snd: 'wood' });
add('GLASS', 'Cam', 'glass', { kind: 3, snd: 'glass', hard: .4 });
add('WINDOW', 'Pencere', 'window', { snd: 'glass', hard: .6 });
add('CURTAIN', 'Cam cephe', 'curtain', { snd: 'glass', hard: .6 });
add('RED', 'Kırmızı yün', 'w_red', { cat: 'Renkli', snd: 'grass' });
add('ORANGE', 'Turuncu yün', 'w_orange', { cat: 'Renkli', snd: 'grass' });
add('YELLOW', 'Sarı yün', 'w_yellow', { cat: 'Renkli', snd: 'grass' });
add('GREEN', 'Yeşil yün', 'w_green', { cat: 'Renkli', snd: 'grass' });
add('BLUE', 'Mavi yün', 'w_blue', { cat: 'Renkli', snd: 'grass' });
add('PURPLE', 'Mor yün', 'w_purple', { cat: 'Renkli', snd: 'grass' });
add('PINK', 'Pembe yün', 'w_pink', { cat: 'Renkli', snd: 'grass' });
add('WHITE', 'Beyaz yün', 'w_white', { cat: 'Renkli', snd: 'grass' });
add('BLACK', 'Siyah yün', 'w_black', { cat: 'Renkli', snd: 'grass' });
add('GOLD', 'Altın blok', 'gold', { cat: 'Renkli', hard: 1.5 });
add('DIAMOND', 'Elmas blok', 'diamond', { cat: 'Renkli', hard: 1.5 });
add('LAMP', 'Lamba', 'lamp', { light: 14, cat: 'Özel', snd: 'glass' });
add('POLE', 'Direk', 'metal', { kind: 5, boxes: [[6, 0, 6, 10, 16, 10]], cat: 'Özel' });
add('FENCE', 'Demir korkuluk', 'metal', { kind: 7, cat: 'Özel' });
add('RAIL', 'Beyaz korkuluk', 'metal_w', { kind: 7, cat: 'Özel' });
add('DOOR_X', 'Kapı', 'door', { kind: 5, boxes: [[0, 0, 6, 16, 16, 10]], door: 1, cat: 'Özel', snd: 'wood' });
add('DOOR_XO', 'Açık kapı', 'door', { kind: 5, boxes: [[0, 0, 6, 3, 16, 16]], door: -1, solid: false, cat: null, snd: 'wood' });
add('DOOR_Z', 'Kapı (yan)', 'door', { kind: 5, boxes: [[6, 0, 0, 10, 16, 16]], door: 1, cat: null, snd: 'wood' });
add('DOOR_ZO', 'Açık kapı (yan)', 'door', { kind: 5, boxes: [[6, 0, 0, 16, 16, 3]], door: -1, solid: false, cat: null, snd: 'wood' });
add('LIFT', 'Asansör', ['lift', 'metal', 'metal'], { cat: 'Özel', light: 7 });
add('BOUNCE', 'Zıpzıp', ['bounce', 'w_purple', 'w_purple'], { cat: 'Özel', snd: 'grass', bounce: 1 });
add('BENCH', 'Bank', 'planks', { kind: 5, boxes: [[0, 6, 2, 16, 8, 14], [1, 0, 3, 3, 6, 13], [13, 0, 3, 15, 6, 13]], cat: 'Özel', snd: 'wood' });
add('BOOKS', 'Kitaplık', ['planks', 'books', 'planks'], { cat: 'Özel', snd: 'wood' });
add('CRATE', 'Sandık', 'crate', { cat: 'Özel', snd: 'wood' });
add('FIREWORK', 'Havai fişek', 'firework', { kind: 4, solid: false, cat: 'Özel', hard: .2, use: 'fw' });
add('BARRIER', 'Engel', null, { kind: 6, cat: null, hard: Infinity });
add('COBBLE', 'Kırık taş', 'cobble', { cat: 'Doğa' });
add('COAL_ORE', 'Kömür madeni', 'ore_coal', { cat: 'Doğa', hard: 1.8, tier: 1 });
add('IRON_ORE', 'Demir madeni', 'ore_iron', { cat: 'Doğa', hard: 1.8, tier: 2 });
add('GOLD_ORE', 'Altın madeni', 'ore_gold', { cat: 'Doğa', hard: 1.8, tier: 3 });
add('DIAMOND_ORE', 'Elmas madeni', 'ore_diamond', { cat: 'Doğa', hard: 2.2, tier: 3 });
add('TABLE', 'Çalışma tezgâhı', ['table', 'table_side', 'planks'], { cat: 'Özel', snd: 'wood' });
add('FURNACE', 'Fırın', ['cobble', 'furnace', 'cobble'], { cat: 'Özel' });
add('CHEST', 'Eşya sandığı', ['chest_top', 'chest', 'planks'], { kind: 5, boxes: [[1, 0, 1, 15, 14, 15]], cat: 'Özel', snd: 'wood' });
add('BED_HEAD', 'Yatak', ['bed_head', 'planks', 'planks'], { kind: 5, boxes: [[0, 0, 0, 16, 9, 16]], cat: 'Özel', snd: 'wood', bed: 1 });
add('BED_FOOT', 'Yatak ucu', ['bed_foot', 'bed_foot', 'planks'], { kind: 5, boxes: [[0, 0, 0, 16, 9, 16]], cat: null, snd: 'wood', bed: 1 });
add('TORCH', 'Meşale', ['torch_top', 'torch', 'torch'], { kind: 5, boxes: [[7, 0, 7, 9, 10, 9]], solid: false, light: 13, cat: 'Özel', snd: 'wood', hard: .1 });
add('LADDER', 'Merdiven', 'ladder', { kind: 4, solid: false, climb: 1, cat: 'Özel', snd: 'wood', hard: .4 });
add('FARMLAND', 'Tarla', ['farmland', 'dirt', 'dirt'], { cat: 'Doğa', snd: 'grass' });
for (let i = 0; i < 4; i++) add('WHEAT' + i, 'Buğday filizi', 'wheat' + i, { kind: 4, solid: false, cat: null, snd: 'grass', hard: .1, sway: 1 });
add('SAPLING', 'Fidan', 'sapling', { kind: 4, solid: false, cat: 'Doğa', snd: 'grass', hard: .1, sway: 1 });
// ---- kızıltaş, Alt Dünya, büyü, iksir (kimlikler hep sona eklenir) ----
add('RS_ORE', 'Kızıltaş madeni', 'ore_rs', { cat: 'Doğa', hard: 2, tier: 3 });
add('LAPIS_ORE', 'Lacivert taş madeni', 'ore_lapis', { cat: 'Doğa', hard: 2, tier: 2 });
add('OBSIDIAN', 'Obsidyen', 'obsidian', { cat: 'Alt Dünya', hard: 9, tier: 4 });
// Işıyan dokular art arda durmalı (E0..E1 arası gölgelendiricide parlatılır)
add('LAVA', 'Lav', 'lava', { solid: false, liquid: true, light: 15, cat: 'Alt Dünya', hard: Infinity });
add('GLOW', 'Işıltaşı', 'glow', { light: 15, cat: 'Alt Dünya', snd: 'glass', hard: .4 });
add('PORTAL_X', 'Geçit', 'portal', { kind: 5, boxes: [[0, 0, 6, 16, 16, 10]], solid: false, light: 11, cat: null, tr: 1, hard: Infinity });
add('PORTAL_Z', 'Geçit', 'portal', { kind: 5, boxes: [[6, 0, 0, 10, 16, 16]], solid: false, light: 11, cat: null, tr: 1, hard: Infinity });
add('FIRE', 'Ateş', 'fire', { kind: 4, solid: false, light: 14, cat: null, snd: 'grass', hard: .05, sway: 1 });
add('RLAMP1', 'Kızıltaş lambası', 'rlamp1', { light: 15, cat: null, snd: 'glass', hard: .5, rs: 1 });
add('MAGMA', 'Magma taşı', 'magma', { light: 5, cat: 'Alt Dünya', hard: .6 });
add('RLAMP0', 'Kızıltaş lambası', 'rlamp0', { cat: 'Kızıltaş', snd: 'glass', hard: .5, rs: 1 });
add('NRACK', 'Alt Dünya taşı', 'nrack', { cat: 'Alt Dünya', hard: .5 });
add('SOUL', 'Ruh kumu', 'soul', { cat: 'Alt Dünya', snd: 'grass', hard: .7 });
add('NBRICK', 'Alt Dünya tuğlası', 'nbrick', { cat: 'Alt Dünya', hard: 1.6 });
add('QUARTZ_ORE', 'Kuvars madeni', 'ore_quartz', { cat: 'Alt Dünya', hard: 1.2, tier: 1 });
add('QUARTZ', 'Kuvars blok', 'quartz', { cat: 'Alt Dünya' });
for (let i = 0; i < 3; i++) add('WART' + i, 'Alt Dünya siğili', 'wart' + i, { kind: 4, solid: false, cat: i ? null : 'Alt Dünya', snd: 'grass', hard: .1 });
add('FURN_ON', 'Fırın', ['cobble', 'furnace_on', 'cobble'], { cat: null, light: 13 });
const rs = (k, n, t, o) => add(k, n, t, { cat: 'Kızıltaş', hard: .15, rs: 1, ...o });
rs('DUST0', 'Kızıltaş tozu', 'dust0', { kind: 8, solid: false, sup: 1 }); rs('DUST1', 'Kızıltaş tozu', 'dust1', { kind: 8, solid: false, sup: 1, cat: null, light: 5 });
rs('LEVER0', 'Kol', ['lever', 'lever', 'cobble'], { kind: 5, boxes: [[5, 0, 4, 11, 3, 12], [7, 3, 3, 9, 10, 5]], solid: false, sup: 1 }); rs('LEVER1', 'Kol', ['lever', 'lever', 'cobble'], { kind: 5, boxes: [[5, 0, 4, 11, 3, 12], [7, 3, 11, 9, 10, 13]], solid: false, sup: 1, cat: null });
rs('BTN0', 'Düğme', 'stone', { kind: 5, boxes: [[5, 0, 6, 11, 3, 10]], solid: false, sup: 1 }); rs('BTN1', 'Düğme', 'stone', { kind: 5, boxes: [[5, 0, 6, 11, 1, 10]], solid: false, sup: 1, cat: null });
rs('PLATE0', 'Basınç plakası', 'planks', { kind: 5, boxes: [[1, 0, 1, 15, 2, 15]], solid: false, sup: 1, snd: 'wood' }); rs('PLATE1', 'Basınç plakası', 'planks', { kind: 5, boxes: [[1, 0, 1, 15, 1, 15]], solid: false, sup: 1, cat: null, snd: 'wood' });
rs('RT1', 'Kızıltaş meşalesi', ['rt1', 'rt1', 'torch'], { kind: 5, boxes: [[7, 0, 7, 9, 10, 9]], solid: false, light: 7, sup: 1, snd: 'wood' }); rs('RT0', 'Kızıltaş meşalesi', ['rt0', 'rt0', 'torch'], { kind: 5, boxes: [[7, 0, 7, 9, 10, 9]], solid: false, sup: 1, cat: null, snd: 'wood' });
// yön sırası: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z
export const D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const REPD = [0, 1, 4, 5];
for (const on of [0, 1]) REPD.forEach((d, k) => rs(`REP${on}${k}`, 'Güçlendirici', [`rep${on}${k}`, 'stone', 'stone'], { kind: 5, boxes: [[0, 0, 0, 16, 2, 16], ...(d < 2 ? [[d ? 2 : 12, 2, 7, d ? 4 : 14, 6, 9], [7, 2, 7, 9, 6, 9]] : [[7, 2, d === 5 ? 2 : 12, 9, 6, d === 5 ? 4 : 14], [7, 2, 7, 9, 6, 9]])], solid: false, sup: 1, cat: on || k ? null : 'Kızıltaş', light: on ? 4 : 0, dir: d }));
rs('NOTE', 'Nota bloğu', 'note', { snd: 'wood', hard: .8 }); rs('RBLOCK', 'Kızıltaş blok', 'rblock', { hard: 1.5 }); rs('TNT', 'TNT', ['tnt_top', 'tnt', 'tnt_bot'], { snd: 'grass', hard: .2 });
// kutuyu +y yönünden d yönüne çevir
const turn = ([a, b, c, e, f, g], d) => { const p = (y0, y1) => d & 1 ? [16 - y1, 16 - y0] : [y0, y1], [l, h] = p(b, f), ax = d >> 1; return ax === 1 ? [a, l, c, e, h, g] : ax === 0 ? [l, a, c, h, e, g] : [a, c, l, e, g, h]; };
const f6 = (d, front, back, side) => D6.map((_, i) => tex(i === d ? front : i === (d ^ 1) ? back : side));
for (const [k, n, top] of [['PI', 'Piston', 'pist'], ['SP', 'Yapışkan piston', 'spist']]) for (const x of [0, 1]) for (let d = 0; d < 6; d++) rs(`${k}${x}${d}`, n, [top, 'pist_side', 'cobble'], { hard: 1, cat: x || d !== 2 ? null : 'Kızıltaş', dir: d, ext: x, sticky: +(k === 'SP'), piston: 1, f6: f6(d, x ? 'pist_in' : top, 'cobble', 'pist_side'), ...(x ? { kind: 5, boxes: [turn([0, 0, 0, 16, 12, 16], d)] } : {}) });
for (let d = 0; d < 6; d++) add('HEAD' + d, 'Piston kolu', 'pist', { kind: 5, boxes: [turn([0, 12, 0, 16, 16, 16], d), turn([6, -4, 6, 10, 12, 10], d)], cat: null, dir: d, hard: 1, f6: f6(d, 'pist', 'pist', 'planks') });
add('ENCH', 'Büyü masası', ['ench_top', 'ench', 'obsidian'], { kind: 5, boxes: [[0, 0, 0, 16, 12, 16], [4, 14, 4, 12, 15, 12]], light: 7, cat: 'Özel', hard: 2.5 });
add('BREW', 'İksir kazanı', ['cobble', 'brew', 'cobble'], { kind: 5, boxes: [[1, 0, 1, 15, 2, 15], [7, 2, 7, 9, 14, 9], [2, 2, 6, 5, 8, 10], [11, 2, 6, 14, 8, 10]], light: 3, cat: 'Özel', hard: .8 });
// Akan sıvılar (sivi.mjs yönetir, kayda girmez). kind 9: yüksekliği seviyeye göre değişen yüzey. sev: kaynaktan uzaklık, 8 = düşen
for (let i = 1; i <= 7; i++) add('SU' + i, 'Akan su', 'su_ak', { kind: 9, solid: false, liquid: true, cat: null, hard: Infinity, svi: 1, sev: i, kok: 'WATER' });
add('SUD', 'Düşen su', 'su_ak', { kind: 9, solid: false, liquid: true, cat: null, hard: Infinity, svi: 1, sev: 8, kok: 'WATER' });
for (let i = 1; i <= 3; i++) add('LAV' + i, 'Akan lav', 'lava', { kind: 9, solid: false, liquid: true, light: 13, cat: null, hard: Infinity, svi: 2, sev: i, kok: 'LAVA' });
add('LAVD', 'Düşen lav', 'lava', { kind: 9, solid: false, liquid: true, light: 13, cat: null, hard: Infinity, svi: 2, sev: 8, kok: 'LAVA' });
// ---- okul, market ve dükkân eşyaları (tools/ic-mekan.mjs yerleştirir) ----
const esya = (k, n, t, o) => add(k, n, t, { cat: 'Özel', snd: 'wood', ...o }), cevir = ([a, b, c, d, e, f], k) => { for (; k; k--) [a, c, d, f] = [16 - f, a, 16 - c, d]; return [a, b, c, d, e, f]; }; // 0. yön +x, sonra +z, -x, -z
esya('SIRA', 'Okul sırası', 'sira', { kind: 5, boxes: [[0, 10, 2, 16, 12, 14], [1, 0, 3, 2, 10, 13], [14, 0, 3, 15, 10, 13]] });
for (let k = 0; k < 4; k++) esya('ISK' + k, 'Sandalye', 'iskemle', { kind: 5, cat: k ? null : 'Özel', boxes: [[3, 6, 3, 13, 8, 13], [3, 8, 3, 5, 16, 13], [4, 0, 4, 12, 6, 5], [4, 0, 11, 12, 6, 12]].map(b => cevir(b, k)) });
for (let k = 0; k < 4; k++) esya('YTAHTA' + k, 'Yazı tahtası', 'ytahta', { kind: 5, cat: k ? null : 'Özel', boxes: [cevir([0, 1, 0, 2, 16, 16], k)] });
['Gıda rafı', 'İçecek rafı', 'Temizlik rafı', 'Oyuncak rafı', 'Giysi rafı'].forEach((n, k) => esya('RAF' + k, n, ['planks', 'raf' + k, 'planks']));
['Elma tezgâhı', 'Portakal tezgâhı', 'Sebze tezgâhı'].forEach((n, k) => esya('MANAV' + k, n, ['manav' + k, 'crate', 'planks'], { kind: 5, boxes: [[0, 0, 0, 16, 11, 16]] }));
esya('BUZD', 'Buzdolabı', ['metal_w', 'buzd', 'metal_w'], { snd: 'glass', light: 5 });
esya('KASA', 'Kasa', ['marble', 'kasa', 'metal'], { kind: 5, boxes: [[0, 0, 1, 16, 12, 15], [4, 12, 4, 12, 16, 11]] });
['Ekmek vitrini', 'Et vitrini', 'Pasta vitrini'].forEach((n, k) => esya('VITRIN' + k, n, ['metal_w', 'vitrin' + k, 'metal_w'], { kind: 5, snd: 'glass', boxes: [[0, 0, 1, 16, 15, 15]] }));
esya('ECZA', 'İlaç rafı', ['plaster_w', 'ecza', 'plaster_w']);
esya('MASA', 'Masa', 'planks', { kind: 5, boxes: [[1, 10, 1, 15, 12, 15], [7, 1, 7, 9, 10, 9], [4, 0, 4, 12, 1, 12]] });
esya('SEDYE', 'Muayene yatağı', ['w_white', 'metal_w', 'metal_w'], { kind: 5, boxes: [[0, 7, 2, 16, 10, 14], [2, 0, 3, 4, 7, 13], [12, 0, 3, 14, 7, 13]] });
esya('BILG', 'Bilgisayar masası', ['planks', 'bilg', 'planks'], { kind: 5, boxes: [[0, 9, 1, 16, 11, 15], [1, 0, 2, 3, 9, 14], [13, 0, 2, 15, 9, 14], [3, 11, 7, 13, 16, 9]] });
esya('PANO', 'Pano', ['plaster_w', 'pano', 'plaster_w']); esya('DOLAP', 'Okul dolabı', ['metal_w', 'dolap', 'metal_w'], { snd: 'stone' });
esya('TAVAN', 'Tavan lambası', ['planks', 'plaster_w', 'tavan'], { light: 14, snd: 'glass' });
// duvara takılan meşale: 0. yön +x'e bakar (duvarı -x tarafında), sonra +z, -x, -z. egik: tepesi duvardan bu kadar uzaklaşır, ciz: çizilen ince kutu
export const DUVY = [[1, 0], [0, 1], [-1, 0], [0, -1]];
for (let k = 0; k < 4; k++) add('MES' + k, 'Meşale', ['torch_top', 'torch', 'torch'], { kind: 5, ciz: [cevir([0, 1, 7, 2, 10, 9], k)], egik: DUVY[k].map(v => v * 3), boxes: [cevir([0, 1, 6, 5, 11, 10], k)], solid: false, light: 13, cat: null, snd: 'wood', hard: .1, duvar: 1 });
// ---- yapı, ev, bahçe blokları. don: elden konunca oyuncuya döner (0..3 art arda), asil: düşen hali, kt: kutu başına doku, acik: aynı türden komşu yüzü örtmez ----
// Dikkat: blok kimliği Uint8, en fazla 256 blok olabilir; bu listeden sonra yalnız 2 yer kaldı (dokuda 80)
const ev = (k, n, t, o) => add(k, n, t, { cat: 'Ev', snd: 'wood', hard: .8, ...o }), bahce = (k, n, t, o) => add(k, n, t, { cat: 'Bahçe', ...o }), kt = l => l.map(n => n ? tex(n) : -1), ON4 = [0, 4, 1, 5];
const dort = (f, k, n, t, kut, o) => { for (let q = 0; q < 4; q++) { f(k + q, n, t, { kind: 5, asil: k + '0', don: q ? 0 : 1, boxes: kut.map(b => cevir(b, q)), ...o, ...(o.on ? { f6: D6.map((_, i) => tex(i === ON4[q] ? o.on : t)) } : null), ...(q ? { cat: null } : null) }); } };
add('TASTUGLA', 'Taş tuğla', 'tas_tugla', { hard: 1.5 });
add('AHSAP_K', 'Koyu ahşap', 'ahsap_k', { snd: 'wood' }); add('AHSAP_A', 'Açık ahşap', 'ahsap_a', { snd: 'wood' }); add('AHSAP_R', 'Kızıl ahşap', 'ahsap_r', { snd: 'wood' });
[['R', 'Kırmızı'], ['M', 'Mavi'], ['Y', 'Yeşil'], ['S', 'Sarı']].forEach(([k, n]) => { add('CAM_' + k, n + ' cam', 'cam_' + k.toLowerCase(), { kind: 3, cat: 'Renkli', snd: 'glass', hard: .4 }); });
[['R', 'Kırmızı'], ['M', 'Mavi'], ['Y', 'Yeşil'], ['S', 'Sarı']].forEach(([k, n]) => { add('BETON_' + k, n + ' beton', 'beton_' + k.toLowerCase(), { cat: 'Renkli', hard: 1.2 }); });
add('YARIM_T', 'Tahta yarım blok', 'planks', { kind: 5, boxes: [[0, 0, 0, 16, 8, 16]], snd: 'wood' }); add('YARIM_S', 'Taş yarım blok', 'tas_tugla', { kind: 5, boxes: [[0, 0, 0, 16, 8, 16]], hard: 1.4 });
const BSM = [[0, 0, 0, 16, 8, 16], [0, 8, 0, 8, 16, 16]]; // alçak yanı oyuncuya bakar
dort(add, 'BSM_T', 'Tahta basamak', 'planks', BSM, { snd: 'wood', acik: 1 }); dort(add, 'BSM_S', 'Taş basamak', 'tas_tugla', BSM, { hard: 1.4, acik: 1 });
dort(ev, 'KOLTUK', 'Koltuk', 'koltuk', [[4, 0, 2, 15, 7, 14], [0, 0, 0, 4, 16, 16], [4, 0, 0, 15, 11, 2], [4, 0, 14, 15, 11, 16]], { snd: 'grass', acik: 1 });
dort(ev, 'TELEVIZYON', 'Televizyon', 'siyah', [[7, 3, 0, 9, 15, 16], [7, 1, 6, 9, 3, 10], [5, 0, 4, 11, 1, 12]], { snd: 'glass', light: 7, on: 'tv', acik: 1 });
ev('MUTFAK', 'Mutfak dolabı', ['marble', 'mutfak', 'planks']); ev('OCAK', 'Ocak', ['ocak_ust', 'ocak', 'metal'], { snd: 'stone' });
ev('LAVABO', 'Lavabo', ['lavabo', 'mutfak', 'planks'], { kind: 5, boxes: [[0, 0, 0, 16, 14, 16], [7, 14, 1, 9, 19, 3], [7, 17, 3, 9, 19, 7]], kt: kt([0, 'metal_w', 'metal_w']) });
ev('KUVET', 'Küvet', ['kuvet', 'plaster_w', 'plaster_w'], { kind: 5, boxes: [[0, 0, 0, 16, 10, 2], [0, 0, 14, 16, 10, 16], [0, 0, 2, 2, 10, 14], [14, 0, 2, 16, 10, 14], [2, 0, 2, 14, 7, 14]], snd: 'stone' });
ev('HALI_R', 'Kırmızı halı', 'hali_r', { kind: 5, boxes: [[0, 0, 0, 16, 1, 16]], solid: false, sup: 1, snd: 'grass', hard: .2 }); ev('HALI_M', 'Mavi halı', 'hali_m', { kind: 5, boxes: [[0, 0, 0, 16, 1, 16]], solid: false, sup: 1, snd: 'grass', hard: .2 });
dort(ev, 'TABLO', 'Tablo', 'planks', [[0, 1, 0, 1, 15, 16]], { solid: false, on: 'tablo', yuzde: 1, hard: .3 });
ev('SAKSI', 'Saksı', 'saksi', { kind: 5, boxes: [[5, 0, 5, 11, 5, 11], [4, 5, 4, 12, 7, 12], [7, 7, 7, 9, 9, 9], [4, 9, 4, 12, 15, 12]], kt: kt([0, 0, 'log', 'hedge']), hard: .4 });
bahce('SALINCAK', 'Salıncak', 'beton_r', { kind: 5, uzun: 1, boxes: [[0, 0, 7, 2, 30, 9], [14, 0, 7, 16, 30, 9], [0, 30, 7, 16, 32, 9], [4, 8, 7, 5, 30, 8], [11, 8, 7, 12, 30, 8], [3, 7, 5, 13, 8, 11]], kt: kt([0, 0, 0, 'metal_w', 'metal_w', 'beton_s']) });
dort(bahce, 'KAYDIRAK', 'Kaydırak', 'beton_s', [...Array.from({ length: 8 }, (_, i) => [i * 2, 0, 2, i * 2 + 2, 15 - i * 2, 14]), ...[0, 14].flatMap(z => [0, 1, 2, 3].map(i => [i * 4, 0, z, i * 4 + 4, 18 - i * 4, z + 2]))], { acik: 1, kay: 1, kt: kt([...Array(8).fill(0), ...Array(8).fill('beton_r')]) });
bahce('AHSAPCIT', 'Ahşap çit', 'planks', { kind: 7, snd: 'wood' });
bahce('CESME', 'Süs havuzu', ['cesme', 'marble', 'marble'], { kind: 5, boxes: [[0, 0, 0, 16, 7, 2], [0, 0, 14, 16, 7, 16], [0, 0, 2, 2, 7, 14], [14, 0, 2, 16, 7, 14], [2, 0, 2, 14, 5, 14], [6, 5, 6, 10, 13, 10], [4, 13, 4, 12, 15, 12]] });
for (let k = 0; k < 2; k++) bahce('LEVHA' + k, 'Dur levhası', 'metal', { kind: 5, uzun: 1, cat: k ? null : 'Bahçe', asil: 'LEVHA0', don: k ? 0 : 2, boxes: [cevir([7, 0, 7, 9, 16, 9], k), cevir([7, 16, 1, 9, 30, 15], k)], kt: kt([0, 'levha']) });
bahce('COP', 'Çöp kutusu', 'cop', { kind: 5, boxes: [[3, 0, 3, 13, 13, 13], [2, 13, 2, 14, 15, 14]], kt: kt([0, 'metal']) });
bahce('KONI', 'Trafik konisi', 'koni', { kind: 5, boxes: [[2, 0, 2, 14, 1, 14], [5, 1, 5, 11, 6, 11], [6, 6, 6, 10, 11, 10], [7, 11, 7, 9, 15, 9]], hard: .3, snd: 'grass' });
bahce('LALE', 'Lale', 'lale', { kind: 4, solid: false, snd: 'grass', hard: .2, sway: 1 }); bahce('AYCICEK', 'Ayçiçeği', 'aycicek', { kind: 4, solid: false, snd: 'grass', hard: .2, sway: 1 });
for (const k of ['ISK', 'YTAHTA']) for (let q = 0; q < 4; q++) Object.assign(BLOCKS[B[k + q]], { asil: k + '0', don: q ? 0 : 1, yuzde: k === 'YTAHTA' });
if (BLOCKS.length > 256) throw new Error('Haritadaki blok sayısı 256 sınırını aştı');
// ---- EK ve sonrası: 256 sınırına takılmayan yeni bloklar. 256-511 arası eşyalarındır (items.js), o aralık BLOCKS'ta boştur (undefined).
// Harita dosyaları tek bayttır, bu yüzden bu bloklar haritada değil yalnız oyuncuların koyduklarında bulunur. ----
export const EK = 512, blokMu = id => id > 0 && id < 256 || id >= EK; BLOCKS.length = EK;
export const FOSFOR = [['K', 'Kırmızı', '#ff2a2a'], ['T', 'Turuncu', '#ff8a14'], ['S', 'Sarı', '#ffe81e'], ['Y', 'Yeşil', '#3dff3a'], ['C', 'Turkuaz', '#1ef5e6'], ['M', 'Mavi', '#2f7bff'], ['E', 'Mor', '#a63dff'], ['P', 'Pembe', '#ff3fae'], ['B', 'Beyaz', '#f4fbff'], ['G', 'Gökkuşağı', '#ffffff']];
for (const [k, n] of FOSFOR) add('FOS_' + k, (k === 'G' ? n + ' ' : n + ' fosforlu ') + 'küp', 'fos_' + k.toLowerCase(), { light: 13, cat: 'Işıklı', snd: 'glass', hard: .4, fos: 1 }); // dokuları art arda durmalı
if (TEX.length > 256) throw new Error('Doku sayısı 256 sınırını aştı');

export const EMIS = [tex('lava'), tex('magma')], FOSD = [tex('fos_k'), tex('fos_g')];
// Hızlı tablolar
export const KIND = Uint8Array.from(BLOCKS, b => b ? b.kind : 0);
export const SOLID = Uint8Array.from(BLOCKS, b => +!!b?.solid);
export const OPAQUE = Uint8Array.from(BLOCKS, b => +(b?.kind === 1));
export const LIGHT = Uint8Array.from(BLOCKS, b => b ? b.light : 0);
// Yüz yüz doku tablosu ve kablonun bağlandığı bloklar
export const TX = new Uint8Array(BLOCKS.length * 6); for (const b of BLOCKS) if (b) for (let d = 0; d < 6; d++) TX[b.id * 6 + d] = b.f6 ? b.f6[d] : b.tex[d === 2 ? 0 : d === 3 ? 2 : 1];
// SUP 1: altında, 2: yanındaki duvarda dayanak ister. TAM: yanına meşale takılabilen dolu blok
export const TAM = Uint8Array.from(BLOCKS, b => +!!(b?.solid && b.kind > 0 && b.kind < 4));
export const askili = (get, x, y, z) => DUVY.flatMap(([a, c], k) => get(x + a, y, z + c) === B.MES0 + k ? [[x + a, y, z + c]] : []);
export const RS = Uint8Array.from(BLOCKS, b => +!!(b?.rs || b?.door)), SUP = Uint8Array.from(BLOCKS, b => !b ? 0 : b.duvar ? 2 : +!!(b.sup || b.kind === 4 && b.key !== 'LADDER' || b.key === 'TORCH')), LIQ = Uint8Array.from(BLOCKS, b => +!!b?.liquid);
// sıvı tabloları: SVI 1 su 2 lav, LVL kaynaktan uzaklık (0 kaynak, 8 düşen), AKAN akan hücre mi, KOK akanın kaynağı (diğerlerinde kendisi)
export const SVI = Uint8Array.from(BLOCKS, b => !b ? 0 : b.svi || (b.key === 'WATER' ? 1 : b.key === 'LAVA' ? 2 : 0)), LVL = Uint8Array.from(BLOCKS, b => b?.sev || 0), AKAN = Uint8Array.from(BLOCKS, b => +!!b?.sev), KOK = Uint16Array.from(BLOCKS, b => !b ? 0 : b.kok ? B[b.kok] : b.id);
