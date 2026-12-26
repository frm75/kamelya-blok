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
test('şifresiz yerel ağ eskisi gibi', async t => { const u = await ac(t, 3981, { INTERNET: '' }); assert.equal((await fetch(u + '/adlar.json')).status, 200); assert.match(await (await fetch(u)).text(), /id="hud"/); assert.ok(await ws(u)); });
test('şifreli kurulum', async t => {
  const K = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-')); hesap(K, 'ekle', 'ayse', '--sor'); const u = await ac(t, 3982, { INTERNET: '1' }, K);
  for (const y of ['/adlar.json', '/map/world.bin.gz', '/map/meta.json', '/js/main.js', '/index.html', '//adlar.json', '/giris/../adlar.json']) assert.equal((await fetch(u + y)).status, 401, y);
  assert.match(await (await fetch(u)).text(), /name="sifre"/); assert.equal(await ws(u, { origin: u }), false);
  assert.equal((await gir(u, 'yanlis')).status, 401); for (const k of ['yok', '__proto__', 'constructor', '']) assert.equal((await gir(u, S, '4.4.4.4', k)).status, 401, k);
  const r = await gir(u, S), c = r.headers.get('set-cookie'); assert.equal(r.status, 303); assert.match(c, /HttpOnly; SameSite=Lax; Secure/); const cookie = c.split(';')[0];
  assert.equal((await fetch(u + '/adlar.json', { headers: { cookie } })).status, 200); assert.match(await (await fetch(u, { headers: { cookie } })).text(), /id="hud"/);
  assert.ok(await ws(u, { cookie, origin: u })); assert.equal(await ws(u, { cookie, origin: 'https://baska.example' }), false); assert.equal(await ws(u, { cookie }), false);
  for (const k of ['kb_giris=9999999999999.sahte', 'kb_giris=1.x', 'kb_giris=', 'kb_giris=X19wcm90b19f.9999999999999.x', cookie.replace(/\.\d/, '.9'), cookie.replace(/=[^.]+/, '=' + Buffer.from('mehmet').toString('base64url'))]) assert.equal((await fetch(u + '/adlar.json', { headers: { cookie: k } })).status, 401, k);
  const kod = await Promise.all(Array.from({ length: 14 }, () => gir(u, 'yanlis', '2.2.2.2').then(r => r.status))); assert.equal(kod.filter(k => k === 401).length, 10);
  assert.equal((await gir(u, S, '2.2.2.2')).status, 429); assert.equal((await gir(u, S, '3.3.3.3', ' AYSE ')).status, 303);
  // oyun açıkken eklenen hesap girer; başkasının karakter adını alamaz
  hesap(K, 'ekle', 'mehmet', '--sor'); const c2 = (await gir(u, S, '5.5.5.5', 'mehmet')).headers.get('set-cookie').split(';')[0];
  const katil = cookie => new Promise((ok, no) => { const s = new WebSocket(u.replace('http', 'ws'), { headers: { cookie, origin: u } }); s.on('error', no); s.on('open', () => s.send(JSON.stringify({ t: 'join', name: 'Kahraman', ch: 0 }))); s.on('message', d => { const m = JSON.parse(d); if (m.t === 'hi') { s.terminate(); setTimeout(() => ok(m.name), 100); } }); });
  assert.equal(await katil(cookie), 'Kahraman'); assert.equal(await katil(c2), 'Kahraman 2'); assert.equal(await katil(cookie), 'Kahraman');
  hesap(K, 'sil', 'ayse'); assert.equal((await fetch(u + '/adlar.json', { headers: { cookie } })).status, 401); assert.equal((await fetch(u + '/adlar.json', { headers: { cookie: c2 } })).status, 200);
});
test('hesap yokken kimse giremez', async t => { const u = await ac(t, 3983, { INTERNET: '1' }); assert.equal((await gir(u, S)).status, 401); assert.equal((await fetch(u + '/adlar.json')).status, 401); });
