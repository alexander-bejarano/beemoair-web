// Pruebas de los pendientes del día (pantalla de Inicio del administrador).
// Uso: node --no-warnings api/test/todo.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), SERVER = path.join(HERE, '..', 'server.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'beemo-todo-')), PORT = 21100 + Math.floor(Math.random() * 300), BASE = `http://127.0.0.1:${PORT}/api`, PW = 'clave-de-prueba-123';
const sleep = ms => new Promise(r => setTimeout(r, ms)); let passed = 0, failed = 0, errOut = '';
async function t(name, fn) { try { await fn(); passed++; console.log('  ✓ ' + name) } catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + String(e && e.message || e).split('\n').slice(0, 8).join('\n      ')) } }
async function call(method, p, body, token) { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body == null ? undefined : JSON.stringify(body) }); const txt = await r.text(); let j = {}; try { j = JSON.parse(txt) } catch (e) {} return { status: r.status, j, txt } }
const ok = async (...a) => { const r = await call(...a); assert.equal(r.status, 200, `${a[0]} ${a[1]} → ${r.status} ${r.txt.slice(0, 200)}`); return r.j };
const srv = spawn(process.execPath, ['--no-warnings', SERVER], { env: { ...process.env, PORT: String(PORT), DB_PATH: path.join(dir, 'beemo.db'), ADMIN_SETUP_CODE: 'prueba-local', UCP_ENABLED: '0' }, stdio: ['ignore', 'pipe', 'pipe'] }); srv.stderr.on('data', d => { errOut += d });
const C = { consents: { terms: true, privacy: true }, sensitive_ok: true };
try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/health')).ok) break } catch (e) {} await sleep(100) }
  let admin, A, date, pnr;
  await t('sin nada pendiente la lista sale vacía; solo el administrador la ve', async () => {
    await ok('POST', '/admin/setup', { code: 'prueba-local', email: 'admin@prueba.test', password: PW }); admin = (await ok('POST', '/auth/login', { email: 'admin@prueba.test', password: PW })).token;
    const d = await ok('GET', '/admin/todo', null, admin); assert.deepEqual(d.items, []); assert.equal(d.urgent, 0);
    const { id } = await ok('POST', '/admin/agencies', { name: 'Agencia A', country: 'Colombia' }, admin), u = await ok('POST', `/admin/agencies/${id}/users`, { email: 'a@prueba.test', name: 'Agente' }, admin);
    let tk = (await ok('POST', '/auth/login', { email: 'a@prueba.test', password: u.temp_password })).token; await ok('POST', '/me/password', { password: PW }, tk); A = (await ok('POST', '/auth/login', { email: 'a@prueba.test', password: PW })).token;
    assert.equal((await call('GET', '/admin/todo', null, A)).status, 403); assert.equal((await call('GET', '/admin/todo')).status, 401);
  });
  await t('efectivo por consignar y reembolsos aparecen con su destino, lo urgente primero', async () => {
    date = (await ok('GET', '/agency/flights?route=MIA-AXM&n=6', null, A))[5].date;
    pnr = (await ok('POST', '/agency/bookings', { legs: [{ route: 'MIA-AXM', date, fare: 'classic' }], pax: [{ first: 'Rosa', last: 'Marín' }], contact: { email: 'rosa@correo.test', phone: '+57 300 111 2233' }, pay: 'cash', ...C }, A)).pnr;
    let d = await ok('GET', '/admin/todo', null, admin); const by = k => d.items.find(i => i.key === k);
    assert.equal(by('cash').n, 1); assert.equal(by('cash').level, 'later'); assert.equal(by('cash').href, 'finanzas'); assert.match(by('cash').detail, /US\$/); assert.equal(d.urgent, 0);
    const rf = await call('POST', `/agency/bookings/${pnr}/refund`, { cause: 'voluntaria', note: 'No puede viajar' }, A);
    assert.equal(rf.status, 200, rf.txt); { d = await ok('GET', '/admin/todo', null, admin); assert.equal(by('refunds').n, 1); assert.equal(by('refunds').href, 'reservas'); assert.equal(d.urgent, 1); assert.equal(d.items[0].key, 'refunds', 'lo urgente va primero') }
  });
  await t('una reserva apartada que vence en menos de 24 horas se avisa', async () => {
    const b = await ok('POST', '/agency/bookings', { legs: [{ route: 'MIA-AXM', date, fare: 'classic' }], pax: [{ first: 'Luis', last: 'Rojas' }], contact: { email: 'luis@correo.test', phone: '' }, pay: 'hold', ...C }, A);
    const d = await ok('GET', '/admin/todo', null, admin), h = d.items.find(i => i.key === 'holds'); assert.equal(h.n, 1); assert.equal(h.href, 'reservas'); assert.equal(h.level, 'now'); assert.match(h.detail, /vence en \d+ h/);
    await ok('POST', `/agency/bookings/${b.pnr}/cancel`, {}, A); assert.equal((await ok('GET', '/admin/todo', null, admin)).items.find(i => i.key === 'holds'), undefined, 'al anularla deja de avisar');
  });
  await t('la agencia ve sus pasajeros sin datos de viaje y solo los suyos', async () => {
    const d = await ok('GET', '/agency/todo', null, A); assert.equal(d.whatsapp.unread, 0); assert.ok(d.travel.missing === 0 || d.travel.first >= new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10));
    const near = (await ok('GET', '/agency/flights?route=MIA-AXM&n=3', null, A)).find(f => (Date.parse(f.date) - Date.now()) / 864e5 < 20 && (f.left ? f.left.classic > 0 : true));
    if (near) { const b = await call('POST', '/agency/bookings', { legs: [{ route: 'MIA-AXM', date: near.date, fare: 'classic' }], pax: [{ first: 'Ana', last: 'Ríos' }, { first: 'Leo', last: 'Ríos' }], contact: { email: 'ana@correo.test', phone: '' }, pay: 'cash', ...C }, A);
      if (b.status === 200) { const e = await ok('GET', '/agency/todo', null, A); assert.equal(e.travel.missing, d.travel.missing + 2); assert.equal(e.travel.first, near.date <= (d.travel.first || '9') ? near.date : d.travel.first) } }
    assert.equal((await call('GET', '/agency/todo', null, admin)).status, 403); assert.equal((await call('GET', '/agency/todo')).status, 401);
  });
} finally { srv.kill(); await sleep(200); fs.rmSync(dir, { recursive: true, force: true }) }
if (errOut.trim()) console.log('\nstderr del servidor:\n' + errOut.trim().split('\n').slice(0, 20).join('\n'));
console.log(`\n${passed} pruebas pasaron, ${failed} fallaron.`); process.exit(failed ? 1 : 0);
