// OpenStreetMap + yükseklik verisini indirir -> data/osm.json, data/elev.json  (yalnızca haritayı yenilemek için gerekir)
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '../data');
const LA = 40.9924, LO = 29.1316, dLat = 0.0080, dLon = 0.0106;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = [LA - dLat, LO - dLon, LA + dLat, LO + dLon].map(v => v.toFixed(5)).join();
  const q = `[out:json][timeout:120];(way(${b});relation(${b})["type"="multipolygon"];node(${b})[~"."~"."];);out body geom;`;
  let osm;
  for (const h of ['https://overpass-api.de', 'https://overpass.kumi.systems', 'https://overpass-api.de']) {
    try {
      const r = await fetch(h + '/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'voxel-map-builder/1.0' } });
      osm = JSON.parse(await r.text()); break;
    } catch (e) { console.log(h, String(e).slice(0, 80)); await sleep(8000); }
  }
  if (!osm) throw new Error('OSM alınamadı');
  fs.writeFileSync(path.join(D, 'osm.json'), JSON.stringify(osm.elements));
  console.log('osm', osm.elements.length);
  const N = 25, pts = [], e = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) pts.push([LA - dLat + 2 * dLat * j / (N - 1), LO - dLon + 2 * dLon * i / (N - 1)]);
  for (let k = 0; k < pts.length; k += 90) {
    const s = pts.slice(k, k + 90);
    const j = await (await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${s.map(p => p[0].toFixed(5))}&longitude=${s.map(p => p[1].toFixed(5))}`)).json();
    if (!j.elevation) throw new Error(JSON.stringify(j));
    e.push(...j.elevation); await sleep(900);
  }
  fs.writeFileSync(path.join(D, 'elev.json'), JSON.stringify({ N, LA, LO, dLat, dLon, e }));
  console.log('elev', Math.min(...e), Math.max(...e));
})();
