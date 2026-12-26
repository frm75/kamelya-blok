// node --test test/   (geçici kayıt klasörü kullanır, gerçek dünyaya dokunmaz)
import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import WebSocket from 'ws'; import { execFileSync } from 'node:child_process';
const KOK = path.resolve(import.meta.dirname, '..'), S = 'deneme-sifresi-123';
const hesap = (K, ...a) => execFileSync(process.execPath, ['tools/hesap.mjs', ...a], { cwd: KOK, env: { ...process.env, KAYIT: K }, input: S + '\n' }).toString();
async function ac(t, port, env, K = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-'))) {
  const c = spawn(process.execPath, ['server.mjs', String(port)], { cwd: KOK, env: { ...process.env, KAYIT: K, HOST: '127.0.0.1', ...env }, stdio: 'ignore' });
  t.after(async () => { if (c.exitCode === null) { const e = new Promise(r => c.once('exit', r)); c.kill(); await e; } fs.rmSync(K, { recursive: true, force: true }); });
  const u = `http://127.0.0.1:${port}`; for (let i = 0; i < 100; i++) { try { await fetch(u); return u; } catch { await new Promise(r => setTimeout(r, 100)); } } throw new Error('açılmadı');
}
const ws = (u, headers) => new Promise(r => { const s = new WebSocket(u.replace('http', 'ws'), { headers }); s.on('open', () => { s.terminate(); r(true); }); s.on('error', () => r(false)); });
const gir = (u, sifre, ip = '1.1.1.1', kullanici = 'ayse') => fetch(u + '/giris', { method: 'POST', body: new URLSearchParams({ kullanici, sifre }), headers: { 'cf-connecting-ip': ip }, redirect: 'manual' });
test('şifresiz yerel ağ eskisi gibi', async t => { const u = await ac(t, 3981, { INTERNET: '' }); assert.equal((await fetch(u + '/adlar.json')).status, 200); assert.match(await (await fetch(u)).text(), /id="hud"/); assert.ok(await ws(u)); for (const y of ['/yonetim', '/ben.json']) assert.equal((await fetch(u + y)).status, 404); });
test('şifreli kurulum', async t => {
  const K = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-')); hesap(K, 'ekle', 'ayse', '--sor', '--admin'); const u = await ac(t, 3982, { INTERNET: '1' }, K);
  for (const y of ['/adlar.json', '/map/p/0.gz', '/map/meta.json', '/js/main.js', '/index.html', '//adlar.json', '/giris/../adlar.json']) assert.equal((await fetch(u + y)).status, 401, y);
  assert.match(await (await fetch(u)).text(), /name="sifre"/); assert.equal(await ws(u, { origin: u }), false);
  assert.equal((await gir(u, 'yanlis')).status, 401); for (const k of ['yok', '__proto__', 'constructor', '']) assert.equal((await gir(u, S, '4.4.4.4', k)).status, 401, k);
  const r = await gir(u, S), c = r.headers.get('set-cookie'); assert.equal(r.status, 303); assert.match(c, /HttpOnly; SameSite=Lax; Secure/); const cookie = c.split(';')[0];
  assert.equal((await fetch(u + '/adlar.json', { headers: { cookie } })).status, 200); assert.match(await (await fetch(u, { headers: { cookie } })).text(), /id="hud"/);
  assert.ok(await ws(u, { cookie, origin: u })); assert.equal(await ws(u, { cookie, origin: 'https://baska.example' }), false); assert.equal(await ws(u, { cookie }), false);
  for (const k of ['kb_giris=9999999999999.sahte', 'kb_giris=1.x', 'kb_giris=', 'kb_giris=X19wcm90b19f.9999999999999.x', cookie.replace(/\.\d/, '.9'), cookie.replace(/=[^.]+/, '=' + Buffer.from('mehmet').toString('base64url'))]) assert.equal((await fetch(u + '/adlar.json', { headers: { cookie: k } })).status, 401, k);
  const kod = await Promise.all(Array.from({ length: 14 }, () => gir(u, 'yanlis', '2.2.2.2').then(r => r.status))); assert.equal(kod.filter(k => k === 401).length, 10);
  assert.equal((await gir(u, S, '2.2.2.2')).status, 429); assert.equal((await gir(u, S, '3.3.3.3', ' AYSE ')).status, 303);
  // yönetim: yalnızca yönetici ve yalnızca kendi sayfasından
  const yon = (cookie, f, origin = u) => fetch(u + '/yonetim', { method: 'POST', body: new URLSearchParams(f), headers: { cookie, origin } });
  assert.match(await (await fetch(u + '/yonetim', { headers: { cookie } })).text(), /Yeni oyuncu/); assert.equal((await yon(cookie, { is: 'sil', k: 'x' }, 'https://baska.example')).status, 403);
  let y = await (await yon(cookie, { is: 'ekle', k: 'Mehmet', ad: 'Mehmet <b>', ch: '3', sifre: '' })).text(); const ms = y.match(/Şifre: ([a-z0-9-]{14})/)[1]; assert.doesNotMatch(y, /<b>Mehmet <b>|Mehmet <b>/);
  for (const f of [{ k: 'mehmet', ad: 'Z' }, { k: 'zeki', ad: 'mehmet b' }, { k: 'a b', ad: 'Z' }, { k: 'zeki', ad: 'Zeki', ch: '7' }, { k: 'zeki', ad: 'Zeki', sifre: 'kisa' }]) assert.match(await (await yon(cookie, { is: 'ekle', ...f })).text(), /role="alert"/, JSON.stringify(f));
  assert.match(await (await yon(cookie, { is: 'sil', k: 'ayse' })).text(), /Kendi hesabını/);
  const c2 = (await gir(u, ms, '5.5.5.5', 'mehmet')).headers.get('set-cookie').split(';')[0], ben = async c => (await fetch(u + '/ben.json', { headers: { cookie: c } })).json().then(({ o, ...b }) => b);
  assert.equal((await fetch(u + '/yonetim', { headers: { cookie: c2 } })).status, 403); assert.equal((await yon(c2, { is: 'sil', k: 'ayse' })).status, 403);
  assert.deepEqual(await ben(c2), { ad: 'Mehmet b', ch: 3, admin: false }); assert.deepEqual(await ben(cookie), { ad: 'ayse', ch: null, admin: true, g: { cin: 'k', yas: 'y10', sac: 'long', renk: 'siyah', ten: 'acik', kiyafet: 'kelebek' } });
  // aile karakteri ikinci kişiye verilmez; yeni görünümde bilinmeyen seçenek geçmez
  assert.match(await (await yon(cookie, { is: 'ekle', k: 'zeki', ad: 'Zeki', ch: '3' })).text(), /role="alert">Bu karakter Mehmet b/); assert.match(await (await yon(cookie, { is: 'karakter', k: 'ayse', ch: '3' })).text(), /role="alert"/);
  await yon(cookie, { is: 'karakter', k: 'ayse', ch: '', cin: 'e', yas: 'y12', sac: '__proto__', kiyafet: 'ay' }); assert.deepEqual((await ben(cookie)).g, { cin: 'e', yas: 'y12', sac: 'long', renk: 'siyah', ten: 'acik', kiyafet: 'ay' });
  const kim = async () => (await (await fetch(u + '/ben.json', { headers: { cookie } })).json()).o; assert.deepEqual((await kim()).map(o => [o.ad, o.ch, o.on]), [['ayse', null, false], ['Mehmet b', 3, false]]);
  const sm = new WebSocket(u.replace('http', 'ws'), { headers: { cookie: c2, origin: u } }); await new Promise(r => { sm.on('open', () => sm.send('{"t":"join"}')); sm.on('message', r); }); assert.equal((await kim())[1].on, true); sm.terminate(); await new Promise(r => setTimeout(r, 200));
  // başkasının adını ve karakterini isteyen, kendi hesabınınkini alır
  const katil = cookie => new Promise((ok, no) => { const s = new WebSocket(u.replace('http', 'ws'), { headers: { cookie, origin: u } }); s.on('error', no); s.on('open', () => s.send(JSON.stringify({ t: 'join', name: 'ayse', ch: 1 }))); s.on('message', async d => { const m = JSON.parse(d); if (m.t === 'hi') { const l = await (await fetch(u + '/adlar.json', { headers: { cookie } })).json(); s.terminate(); setTimeout(() => ok([m.name, l]), 100); } }); });
  let [n, l] = await katil(c2); assert.equal(n, 'Mehmet b'); assert.equal(l[3], 'Mehmet b'); assert.equal(l[1], ''); [n] = await katil(cookie); assert.equal(n, 'ayse');
  await yon(cookie, { is: 'karakter', k: 'mehmet', ch: '0' }); assert.equal((await ben(c2)).ch, 0);
  assert.match((await fetch(u + '/cikis', { method: 'POST', headers: { cookie: c2, origin: u }, redirect: 'manual' })).headers.get('set-cookie'), /Max-Age=0/);
  await yon(cookie, { is: 'sifre', k: 'mehmet', sifre: '' }); assert.equal((await fetch(u + '/adlar.json', { headers: { cookie: c2 } })).status, 401);
  hesap(K, 'sil', 'ayse'); assert.equal((await fetch(u + '/adlar.json', { headers: { cookie } })).status, 401);
});
test('alt klasörde çalışır', async t => {
  const K = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-')); hesap(K, 'ekle', 'ayse', '--sor', '--admin'); const u = await ac(t, 3984, { INTERNET: '1', YOL: '/escraft' }, K), o = '/escraft';
  const y = await fetch(u + o, { redirect: 'manual' }); assert.equal(y.status, 301); assert.equal(y.headers.get('location'), '/escraft/');
  for (const [a, k] of [['/', 404], ['/giris', 404], ['/escraftx/', 404], [o + '/adlar.json', 401], [o + '/map/meta.json', 401]]) assert.equal((await fetch(u + a)).status, k, a);
  assert.match(await (await fetch(u + o + '/')).text(), /action="\/escraft\/giris"/);
  const r = await gir(u + o, S), c = r.headers.get('set-cookie'), cookie = c.split(';')[0]; assert.equal(r.headers.get('location'), '/escraft/'); assert.match(c, /Path=\/escraft\/;/);
  assert.match(await (await fetch(u + o + '/', { headers: { cookie } })).text(), /id="hud"/); assert.doesNotMatch(await (await fetch(u + o + '/yonetim', { headers: { cookie } })).text(), /action="\/yonetim"/);
  assert.ok(await ws(u + o + '/', { cookie, origin: u })); assert.equal(await ws(u + o + '/', { origin: u }), false);
  const q = await fetch(u + o + '/cikis', { method: 'POST', headers: { cookie, origin: u }, redirect: 'manual' }); assert.equal(q.headers.get('location'), '/escraft/'); assert.match(q.headers.get('set-cookie'), /Path=\/escraft\/; Max-Age=0/);
});
test('dosya adresleri sürümlü', async t => {
  const K = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-')); hesap(K, 'ekle', 'ayse', '--sor', '--admin'); const u = await ac(t, 3986, { INTERNET: '1', YOL: '/escraft' }, K) + '/escraft/';
  const cookie = (await gir(u.slice(0, -1), S)).headers.get('set-cookie').split(';')[0], al = (y, h = { cookie }) => fetch(u + y, { headers: h });
  for (const [sayfa, js] of [['', 'main'], ['yonetim', 'onizle']]) {
    const r = await al(sayfa), y = await r.text(), s = y.match(new RegExp('src="(s-[0-9a-f]{10})/js/' + js + '.js"'))?.[1]; assert.ok(s, sayfa); assert.equal(r.headers.get('cache-control'), 'no-store'); assert.ok(y.includes('"./' + s + '/vendor/three.module.js"'));
    for (const f of ['js/' + js + '.js', 'js/worker.js', 'vendor/three.module.js', 'style.css']) { const d = await al(s + '/' + f); assert.equal(d.status, 200, f); assert.match(d.headers.get('cache-control'), /private.*immutable/); await d.arrayBuffer(); }
    assert.equal((await al(s + '/js/main.js', {})).status, 401); for (const f of ['/..%2f..%2fserver.mjs', '/js/..%2f..%2fserver.mjs', '/map/meta.json', '/index.html']) assert.ok((await al(s + f)).status >= 400, f);
  }
  assert.match((await al('js/main.js')).headers.get('cache-control'), /private, no-cache/);
});
test('hesap yokken kimse giremez', async t => { const u = await ac(t, 3983, { INTERNET: '1' }); assert.equal((await gir(u, S)).status, 401); assert.equal((await fetch(u + '/adlar.json')).status, 401); });
test('ilk hal: ayrı dünya, kaydedilmez, sıfırlanır', async t => {
  const K = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-')); hesap(K, 'ekle', 'ayse', '--sor'); const u = await ac(t, 3985, { INTERNET: '1', ILK_SN: '1' }, K);
  const cookie = (await gir(u, S)).headers.get('set-cookie').split(';')[0], bekle = ms => new Promise(r => setTimeout(r, ms));
  const katil = yol => new Promise((ok, no) => { const s = new WebSocket(u.replace('http', 'ws') + yol, { headers: { cookie, origin: u } }), l = {}; s.on('error', no); s.on('open', () => s.send(JSON.stringify({ t: 'join', name: 'sahte', ch: 0 }))); s.on('message', d => { const m = JSON.parse(d); l[m.t] ??= m; if (m.t === 'hi') ok({ s, hi: m, id: l.dunya?.id }); }); });
  assert.equal(await ws(u + '/?d=ilk', { origin: u }), false); // girişsiz olmaz
  const a = await katil('/'), i = await katil('/?d=ilk'); assert.equal(a.id, undefined); assert.ok(i.id); assert.equal(i.hi.name, 'ayse'); assert.deepEqual(i.hi.players, []);
  i.s.send(JSON.stringify({ t: 'b', l: [[1100, 60, 1100, 1]] })); await bekle(300); const i2 = await katil('/?d=ilk'); assert.equal(i2.id, i.id); assert.equal(Object.keys(i2.hi.edits).length, 1);
  a.s.terminate(); await bekle(200); const a2 = await katil('/'); assert.deepEqual(a2.hi.edits, {}); // aile dünyasına geçmedi
  i.s.terminate(); i2.s.terminate(); await bekle(2500); const i3 = await katil('/?d=ilk'); assert.notEqual(i3.id, i.id); assert.deepEqual(i3.hi.edits, {}); i3.s.terminate(); a2.s.terminate();
});
