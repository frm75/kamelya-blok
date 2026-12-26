// Haritanın geniş alanı için OpenStreetMap + yükseklik verisi -> data/osm-genis.json, data/elev-genis.json
// Eski dosyalar (osm.json, elev.json) aynen kalır: ortadaki eski mahalle onlardan üretilir ve değişmez.
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../data');
const LA = 40.9924, LO = 29.1316, dLat = 0.0128, dLon = 0.0170, sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const old = new Set(JSON.parse(fs.readFileSync(path.join(D, 'osm.json'))).map(e => e.type + e.id)), b = [LA - dLat, LO - dLon, LA + dLat, LO + dLon].map(v => v.toFixed(5)).join();
  const q = `[out:json][timeout:170];(way(${b});relation(${b})["type"="multipolygon"];node(${b})[~"."~"."];);out body geom;`; let osm;
  if (!process.argv.includes('--yukseklik')) { for (const h of ['https://overpass-api.de', 'https://overpass.kumi.systems', 'https://overpass-api.de']) { try { const r = await fetch(h + '/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'voxel-map-builder/1.0' } }); osm = JSON.parse(await r.text()); break; } catch (e) { console.log(h, String(e).slice(0, 80)); await sleep(8000); } }
    if (!osm?.elements?.length) throw new Error('OSM alınamadı'); const l = osm.elements.filter(e => !old.has(e.type + e.id)); fs.writeFileSync(path.join(D, 'osm-genis.json'), JSON.stringify(l)); console.log('osm toplam', osm.elements.length, 'yeni', l.length); }
  const N = 41, pts = [], e = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([LA - dLat + 2 * dLat * j / (N - 1), LO - dLon + 2 * dLon * i / (N - 1)]);
  for (let k = 0; k < pts.length; k += 90) { const s = pts.slice(k, k + 90); let j; for (let t = 0; t < 5; t++) { j = await (await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${s.map(p => p[0].toFixed(5))}&longitude=${s.map(p => p[1].toFixed(5))}`)).json(); if (j.elevation) break; await sleep(20000); } if (!j.elevation) throw new Error(JSON.stringify(j)); e.push(...j.elevation); await sleep(1500); }
  fs.writeFileSync(path.join(D, 'elev-genis.json'), JSON.stringify({ N, LA, LO, dLat, dLon, e })); console.log('elev', Math.min(...e), Math.max(...e));
})();
