// İyilik görevleri: ne istenir, ne kazandırır, ne öğretir (istemci ve sunucu ortak kullanır)
import { B } from './blocks.js'; import { IT } from './items.js'; import { ESNAF } from './esnaf.js';
// konu: cevre, yardim, saygi. b: boncuk (yalnız Macera). hed: kaç kez. ders: görev bitince çıkan söz
export const IYI = {
  cop: { konu: 'cevre', ad: 'Sokağı temizle', is: 'Yerdeki 6 çöpü topla, geri dönüşüm kutusuna at', hed: 6, b: 4, i: B.COP, ders: 'Çöp yere değil, kutuya atılır. Sokaklar hepimizin evi.' },
  fidan: { konu: 'cevre', ad: 'Fidan dik', is: 'Çimene ya da toprağa 3 fidan dik', hed: 3, b: 4, i: B.SAPLING, ders: 'Diktiğin her ağaç kuşlara yuva, insanlara gölge olur.' },
  cicek: { konu: 'cevre', ad: 'Arılara çiçek', is: 'Çimene ya da toprağa 4 çiçek dik', hed: 4, b: 3, i: B.FLOWER_Y, ders: 'Arılar çiçekle yaşar. Küçük canlıların da bize ihtiyacı var.' },
  doga: { konu: 'cevre', ad: 'Doğa bekçisi', is: '3 dakika gez; ağaçlara ve hayvanlara zarar verme', hed: 180, b: 4, i: B.LEAVES, sn: 1, ders: 'Doğaya zarar vermeden de gezip eğlenebiliriz.' },
  yasli: { konu: 'yardim', ad: 'Torbasını taşı', is: 'Yaşlı bir komşuya yardım et, yanında yürü', hed: 1, b: 5, i: B.CRATE, ders: 'Büyüklerimize yardım etmek hem onları hem bizi mutlu eder.' },
  emanet: { konu: 'yardim', ad: 'Emaneti ulaştır', is: 'Bir komşunun emanetini sahibine götür', hed: 2, b: 5, i: B.CHEST, ders: 'Emanete iyi bakan insana herkes güvenir.' },
  ikram: { konu: 'yardim', ad: 'Lokmanı paylaş', is: 'Eline yiyecek al, 2 komşuna ikram et', hed: 2, b: 4, i: IT.SIMIT, ders: 'Paylaşınca lokma azalır, sevinç çoğalır.' },
  hediye: { konu: 'yardim', ad: 'Arkadaşına hediye', is: 'Oyundaki bir arkadaşına eşya ver: önüne at, o alsın', hed: 1, b: 4, i: B.PINK, cift: 1, ders: 'Hediyenin büyüğü küçüğü olmaz, düşünmek yeter.' },
  besle: { konu: 'saygi', ad: 'Hayvanları doyur', is: '2 hayvana yem ver', hed: 2, b: 4, i: IT.WHEATI, ders: 'Hayvanlar konuşamaz ama acıkır. Onları düşünmek bize düşer.' },
  selam: { konu: 'saygi', ad: 'Selam ver', is: '4 komşuna selam ver', hed: 4, b: 3, i: B.DOOR_X, ders: 'Bir selam, bir gülümseme birinin gününü güzelleştirir.' },
  gecit: { konu: 'saygi', ad: 'Yeşilde geç', is: 'Işıklı yaya geçidinden 2 kez yeşilde geç', hed: 2, b: 3, i: B.LEVHA0, ders: 'Kurallar bizi ve başkalarını korur.' },
  kayip: { konu: 'saygi', ad: 'Kaybolan eşya', is: 'Yerdeki kayıp eşyayı bul, sahibine ver', hed: 2, b: 5, i: IT.LEATHER, ders: 'Bulduğumuz şey bizim değildir. Dürüstlük, kimse görmese de doğruyu yapmaktır.' },
};
export const KONU = { cevre: ['Doğa ve çevre', '#4f9a55'], yardim: ['Yardım', '#d0633a'], saygi: ['Saygı ve sevgi', '#8a5cc0'] };
export const RUTBE = [[0, 'Yeni komşu'], [5, 'Güler yüzlü komşu'], [15, 'Yardımsever komşu'], [30, 'Doğa dostu'], [60, 'Mahallenin gururu'], [100, 'İyilik elçisi']];
export const rutbe = n => RUTBE.filter(r => n >= r[0]).at(-1)[1];
export const GUNDE = 4, HEPSI = 5, KAYIP = ['cüzdan', 'anahtarlık', 'oyuncak ayı'], ESYA = ['çay paketi', 'ilaç poşeti', 'mektup', 'kitap'];
// malzemesi olmayan çocuğa görev boyunca bir kez esnaf verir: [esnaf, eşya, adet]
export const DESTEK = { fidan: ['bahcivan', B.SAPLING, 3], cicek: ['bahcivan', B.FLOWER_Y, 4], besle: ['bahcivan', IT.WHEATI, 3], ikram: ['simitci', IT.SIMIT, 3] };
export const CICEK = new Set([B.FLOWER_R, B.FLOWER_Y, B.FLOWER_P, B.LALE, B.AYCICEK]), AGAC = new Set([B.LOG, B.LEAVES, B.PINE, B.BLOSSOM]);
export const bitti = g => g.v >= IYI[g.k].hed;
const E = k => ESNAF.find(e => e.k === k)?.ad || '';
// şu anda ne yapılacak
export function yazi(g, tas = 0) {
  if (g.k === 'cop' && tas) return g.v + tas >= IYI.cop.hed ? `Elindeki ${tas} çöpü yeşil geri dönüşüm kutusuna at` : `Çöp topla, sonra yeşil kutuya at (elinde ${tas})`;
  if (g.k === 'emanet') return g.v ? `Emanet sende: ${g.ne}. ${E(g.b)} bekliyor, ona götür` : `${E(g.a)} sana bir ${g.ne} emanet edecek, onunla konuş`;
  if (g.k === 'kayip') return g.v ? `Kayıp ${g.ne} sende. Sahibi ${E(g.b)}, ona geri ver` : `Biri ${g.ne} kaybetmiş. Haritadaki sarı işarette ara`;
  return IYI[g.k].is;
}
export const sayi = g => IYI[g.k].sn ? `${Math.floor(g.v / 60)}:${String(Math.floor(g.v % 60)).padStart(2, 0)} / 3:00` : `${g.v}/${IYI[g.k].hed}`;
