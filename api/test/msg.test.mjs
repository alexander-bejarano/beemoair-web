// Pruebas de mensajes: bandeja por agencia, canal de WhatsApp (con una API de Meta simulada), avisos salientes firmados y llaves de API.
// Uso: node --no-warnings api/test/msg.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), SERVER = path.join(HERE, '..', 'server.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'beemo-msg-')), PORT = 20100 + Math.floor(Math.random() * 300), MOCK = PORT + 400, BASE = `http://127.0.0.1:${PORT}/api`, PW = 'clave-de-prueba-123', SECRET = 'secreto-de-la-app';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let passed = 0, failed = 0, srv, errOut = '';
async function t(name, fn) { try { await fn(); passed++; console.log('  ✓ ' + name) } catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + String(e && e.message || e).split('\n').slice(0, 8).join('\n      ')) } }
async function call(method, p, body, token, headers = {}) { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers }, body: body == null ? undefined : typeof body === 'string' ? body : JSON.stringify(body) }); const txt = await r.text(); let j = {}; try { j = JSON.parse(txt) } catch (e) {} return { status: r.status, j, txt } }
const ok = async (...a) => { const r = await call(...a); assert.equal(r.status, 200, `${a[0]} ${a[1]} → ${r.status} ${r.txt.slice(0, 200)}`); return r.j };
async function start(extra = {}) { srv = spawn(process.execPath, ['--no-warnings', SERVER], { env: { ...process.env, PORT: String(PORT), DB_PATH: path.join(dir, 'beemo.db'), ADMIN_SETUP_CODE: 'prueba-local', UCP_ENABLED: '0', ...extra }, stdio: ['ignore', 'pipe', 'pipe'] }); srv.stderr.on('data', d => { errOut += d });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/health')).ok) return } catch (e) {} await sleep(100) } throw new Error('el servidor no arrancó') }
const stop = async () => { srv.kill(); await sleep(300) };
// servidor simulado: hace de API de Meta (/vXX/<id>/messages) y de receptor de avisos (/hook)
const meta = [], hooks = []; let metaFail = false;
const mock = http.createServer((req, res) => { const ch = []; req.on('data', c => ch.push(c)); req.on('end', () => { const raw = Buffer.concat(ch).toString();
  if (req.url === '/hook') { hooks.push({ headers: req.headers, raw }); res.writeHead(200); return res.end('ok') }
  meta.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(raw || '{}') });
  if (metaFail) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: { message: 'Número no registrado en WhatsApp' } })) }
  res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ messages: [{ id: 'wamid.OUT' + meta.length }] })) }) }); mock.listen(MOCK);
const signed = body => { const raw = JSON.stringify(body); return [raw, { 'X-Hub-Signature-256': 'sha256=' + crypto.createHmac('sha256', SECRET).update(raw).digest('hex') }] };
const inbound = (from, text, id, name = 'Cliente WA') => ({ entry: [{ changes: [{ value: { metadata: { phone_number_id: 'PHONE1' }, contacts: [{ wa_id: from, profile: { name } }], messages: [{ from, id, timestamp: '1', type: 'text', text: { body: text } }] } }] }] });
let admin, A, B, pnr, convA, hook, key;
async function agencyUser(name, email) { const { id } = await ok('POST', '/admin/agencies', { name, country: 'Colombia' }, admin), u = await ok('POST', `/admin/agencies/${id}/users`, { email, name: 'Agente' }, admin);
  let tk = (await ok('POST', '/auth/login', { email, password: u.temp_password })).token; await ok('POST', '/me/password', { password: PW }, tk); return { id, tk: (await ok('POST', '/auth/login', { email, password: PW })).token } }
const login = async () => { admin = (await ok('POST', '/auth/login', { email: 'admin@prueba.test', password: PW })).token; A.tk = (await ok('POST', '/auth/login', { email: 'a@prueba.test', password: PW })).token; B.tk = (await ok('POST', '/auth/login', { email: 'b@prueba.test', password: PW })).token };
try {
  await start();
  await t('modo de prueba: bandeja sin Meta, conversación unida a la ficha y a su agencia', async () => {
    await ok('POST', '/admin/setup', { code: 'prueba-local', email: 'admin@prueba.test', password: PW }); admin = (await ok('POST', '/auth/login', { email: 'admin@prueba.test', password: PW })).token;
    A = await agencyUser('Agencia A', 'a@prueba.test'); B = await agencyUser('Agencia B', 'b@prueba.test');
    const date = (await ok('GET', '/agency/flights?route=MIA-AXM&n=2', null, A.tk))[1].date;
    pnr = (await ok('POST', '/agency/bookings', { legs: [{ route: 'MIA-AXM', date, fare: 'classic' }], pax: [{ first: 'Rosa', last: 'Marín' }], contact: { email: 'rosa@correo.test', phone: '+57 300 111 2233' }, pay: 'cash', consents: { terms: true, privacy: true }, sensitive_ok: true }, A.tk)).pnr;
    const L0 = await ok('GET', '/admin/inbox', null, admin); assert.equal(L0.channel.live, false); assert.equal(L0.conversations.length, 0);
    assert.equal((await call('POST', '/admin/inbox/simulate', { phone: '123', text: 'hola' }, admin)).status, 400); assert.equal((await call('POST', '/admin/inbox/simulate', { phone: '573001112233', text: 'hola' }, A.tk)).status, 403);
    const c = await ok('POST', '/admin/inbox/simulate', { phone: '+57 300 111 2233', name: 'Rosita', text: '¿A qué hora sale mi vuelo?' }, admin);
    assert.equal(c.conversation.name, 'Rosa Marín', 'toma el nombre de la ficha'); assert.equal(c.conversation.agency, 'Agencia A'); assert.equal(c.conversation.window_open, true); assert.equal(c.messages.length, 1); convA = c.conversation.id;
    const x = await ok('POST', '/admin/inbox/simulate', { phone: '13055550199', name: 'Desconocido', text: 'Quiero viajar a Armenia' }, admin); assert.equal(x.conversation.agency, 'Beemo Air'); assert.equal(x.conversation.name, 'Desconocido'); assert.equal(x.conversation.customer_id, null);
  });
  await t('cada agencia ve y responde solo sus conversaciones', async () => {
    const la = await ok('GET', '/agency/inbox', null, A.tk); assert.deepEqual(la.conversations.map(c => c.name), ['Rosa Marín']); assert.equal(la.unread, 1); assert.equal((await ok('GET', '/agency/inbox', null, B.tk)).conversations.length, 0);
    assert.equal((await call('GET', `/agency/inbox/${convA}`, null, B.tk)).status, 404); assert.equal((await call('POST', `/agency/inbox/${convA}/send`, { text: 'no debería' }, B.tk)).status, 404);
    const r = await ok('POST', `/agency/inbox/${convA}/send`, { text: 'Sale a las 9:40 a. m. Preséntate 3 horas antes.' }, A.tk); assert.equal(r.messages.length, 2); assert.equal(r.messages[1].dir, 'out'); assert.equal(r.messages[1].status, 'simulado'); assert.equal(r.messages[1].by, 'a@prueba.test');
    assert.equal((await ok('GET', '/agency/inbox', null, A.tk)).unread, 0); assert.equal((await call('POST', `/agency/inbox/${convA}/send`, { text: '' }, A.tk)).status, 400);
    assert.match((await call('POST', '/agency/inbox', { phone: '13055550199', text: 'hola' }, A.tk)).j.error, /reservas con tu agencia/); assert.equal((await ok('POST', '/agency/inbox', { phone: '57 300 111 2233' }, A.tk)).conversation.id, convA);
    const all = await ok('GET', '/admin/inbox', null, admin); assert.equal(all.conversations.length, 2); assert.equal((await ok('GET', `/admin/inbox?agency=${A.id}`, null, admin)).conversations.length, 1); assert.equal((await ok('GET', '/admin/inbox?agency=beemo', null, admin)).conversations.length, 1);
    const other = all.conversations.find(c => c.agency === 'Beemo Air'); await ok('POST', `/admin/inbox/${other.id}/assign`, { agency_id: B.id }, admin); assert.deepEqual((await ok('GET', '/agency/inbox', null, B.tk)).conversations.map(c => c.name), ['Desconocido']);
    await ok('POST', `/agency/inbox/${other.id}/status`, { status: 'closed' }, B.tk); assert.equal((await ok('GET', '/agency/inbox?status=open', null, B.tk)).conversations.length, 0);
  });
  await t('avisos salientes firmados y llave de API', async () => {
    assert.equal((await call('POST', '/admin/hooks', { url: 'no-es-una-url' }, admin)).status, 400); assert.equal((await call('POST', '/admin/hooks', { url: `http://127.0.0.1:${MOCK}/hook` }, A.tk)).status, 403);
    hook = await ok('POST', '/admin/hooks', { name: 'n8n', url: `http://127.0.0.1:${MOCK}/hook`, events: ['booking.created', 'booking.paid', 'message.received', 'noexiste'] }, admin); assert.match(hook.secret, /^whsec_/); assert.deepEqual(hook.events, ['booking.created', 'booking.paid', 'message.received']);
    assert.equal((await ok('GET', '/admin/hooks', null, admin)).hooks[0].secret, undefined, 'el secreto no se vuelve a mostrar');
    const tst = await ok('POST', `/admin/hooks/${hook.id}/test`, {}, admin); assert.equal(tst.test.status, 'sent'); assert.equal(hooks.length, 1);
    const h = hooks[0], m = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(h.headers['x-beemo-signature']); assert.ok(m, h.headers['x-beemo-signature']); assert.equal(crypto.createHmac('sha256', hook.secret).update(`${m[1]}.${h.raw}`).digest('hex'), m[2], 'la firma se puede comprobar con el secreto'); assert.equal(h.headers['x-beemo-event'], 'test');
    const date = (await ok('GET', '/agency/flights?route=MIA-AXM&n=3', null, A.tk))[2].date;
    const b = await ok('POST', '/agency/bookings', { legs: [{ route: 'MIA-AXM', date, fare: 'classic' }], pax: [{ first: 'Otro', last: 'Cliente' }], contact: { email: 'otro@correo.test', phone: '' }, pay: 'hold', consents: { terms: true, privacy: true }, sensitive_ok: true }, A.tk);
    await ok('POST', `/agency/bookings/${b.pnr}/cancel`, {}, A.tk); await ok('POST', '/admin/inbox/simulate', { phone: '573001112233', text: 'Gracias' }, admin);
    for (let i = 0; i < 30 && hooks.length < 3; i++) await sleep(100);
    const ev = hooks.slice(1).map(x => JSON.parse(x.raw)); assert.deepEqual(ev.map(e => e.event), ['booking.created', 'message.received'], 'solo los eventos elegidos (la anulación no estaba)'); assert.equal(ev[0].data.pnr, b.pnr); assert.equal(ev[0].data.passengers[0].last, 'Cliente'); assert.equal(ev[1].data.text, 'Gracias');
    assert.equal(JSON.stringify(ev).includes('doc_no'), false);
    key = (await ok('POST', '/admin/api-keys', { name: 'n8n' }, admin)).key; assert.match(key, /^bm_[0-9a-f]{48}$/);
    assert.equal((await call('GET', `/int/booking/${pnr}`)).status, 401); assert.equal((await call('GET', `/int/booking/${pnr}`, null, null, { 'X-API-Key': 'bm_falsa' })).status, 401); assert.equal((await call('GET', `/int/booking/${pnr}`, null, A.tk)).status, 401, 'una sesión del portal no sirve como llave');
    const bi = await ok('GET', `/int/booking/${pnr}`, null, null, { 'X-API-Key': key }); assert.equal(bi.passengers[0].first, 'Rosa'); assert.equal(bi.channel, 'Agencia A');
    const fl = await ok('GET', '/int/flights?route=MIA-AXM', null, null, { 'X-API-Key': key }); assert.ok(fl.length > 3 && fl[0].left.light >= 0 && fl[0].dep);
    const w = await ok('POST', '/int/whatsapp', { phone: '573001112233', text: 'Recuerda completar tus datos de viaje.' }, null, { 'X-API-Key': key }); assert.equal(w.conversation.id, convA);
    assert.equal((await ok('GET', `/admin/inbox/${convA}`, null, admin)).messages.at(-1).by, 'api:n8n');
  });
  await stop(); await start({ WA_TOKEN: 'token-de-meta', WA_PHONE_ID: 'PHONE1', WA_APP_SECRET: SECRET, WA_VERIFY_TOKEN: 'verifica-123', WA_API_BASE: `http://127.0.0.1:${MOCK}/v99.0` }); await login();
  await t('canal real: verificación, firma del webhook, mensajes entrantes sin duplicar y estados de entrega', async () => {
    assert.equal((await call('GET', '/wa/webhook?hub.mode=subscribe&hub.verify_token=otra&hub.challenge=777')).status, 403);
    const v = await call('GET', '/wa/webhook?hub.mode=subscribe&hub.verify_token=verifica-123&hub.challenge=777'); assert.equal(v.status, 200); assert.equal(v.txt, '777');
    const [raw, hd] = signed(inbound('573001112233', 'Hola, soy Rosa', 'wamid.IN1'));
    assert.equal((await call('POST', '/wa/webhook', raw, null, { 'X-Hub-Signature-256': 'sha256=' + '0'.repeat(64) })).status, 401); assert.equal((await call('POST', '/wa/webhook', raw)).status, 401);
    assert.equal((await call('POST', '/wa/webhook', raw, null, hd)).status, 200); assert.equal((await call('POST', '/wa/webhook', raw, null, hd)).status, 200, 'Meta reintenta');
    let c = await ok('GET', `/admin/inbox/${convA}`, null, admin); assert.equal(c.messages.filter(m => m.body === 'Hola, soy Rosa').length, 1, 'no se duplica'); assert.equal(c.channel.live, true);
    assert.equal((await call('POST', '/admin/inbox/simulate', { phone: '573001112233', text: 'x' }, admin)).status, 400, 'con el canal real no hay mensajes de prueba');
    c = await ok('POST', `/agency/inbox/${convA}/send`, { text: 'Hola Rosa, ¿en qué te ayudo?' }, A.tk); const out = c.messages.at(-1); assert.equal(out.status, 'sent');
    const call1 = meta.at(-1); assert.equal(call1.url, '/v99.0/PHONE1/messages'); assert.equal(call1.auth, 'Bearer token-de-meta'); assert.deepEqual(call1.body, { messaging_product: 'whatsapp', to: '573001112233', type: 'text', text: { body: 'Hola Rosa, ¿en qué te ayudo?' } });
    const [r2, h2] = signed({ entry: [{ changes: [{ value: { metadata: { phone_number_id: 'PHONE1' }, statuses: [{ id: 'wamid.OUT' + meta.length, status: 'read' }] } }] }] }); await ok('POST', '/wa/webhook', r2, null, h2);
    assert.equal((await ok('GET', `/admin/inbox/${convA}`, null, admin)).messages.at(-1).status, 'read');
    const [r3, h3] = signed(inbound('5491100000000', 'otro número del negocio', 'wamid.IN9')); const other = JSON.parse(r3); other.entry[0].changes[0].value.metadata.phone_number_id = 'OTRO'; const [r4, h4] = signed(other); await ok('POST', '/wa/webhook', r4, null, h4);
    assert.equal((await ok('GET', '/admin/inbox?q=5491100000000', null, admin)).conversations.length, 0, 'ignora mensajes de otro número');
  });
  await t('regla de las 24 horas, plantillas y errores de Meta', async () => {
    assert.equal((await call('PUT', '/admin/wa-templates', { templates: [{ name: 'Con Mayúsculas', body: 'x' }] }, admin)).status, 400);
    const T = await ok('PUT', '/admin/wa-templates', { templates: [{ name: 'recordatorio_vuelo', lang: 'es', body: 'Hola {{1}}, tu vuelo {{2}} sale mañana.' }] }, admin); assert.equal(T.templates[0].params, 2);
    const n = await ok('POST', '/admin/inbox', { phone: '+1 305 555 0142', name: 'Nuevo Contacto' }, admin), id = n.conversation.id; assert.equal(n.conversation.window_open, false);
    const w = await call('POST', `/admin/inbox/${id}/send`, { text: 'Hola' }, admin); assert.equal(w.status, 409); assert.equal(w.j.code, 'window_closed');
    assert.equal((await call('POST', `/admin/inbox/${id}/send`, { template: 'recordatorio_vuelo', params: ['Ana'] }, admin)).status, 400); assert.equal((await call('POST', `/admin/inbox/${id}/send`, { template: 'no_existe' }, admin)).status, 400);
    const s = await ok('POST', `/admin/inbox/${id}/send`, { template: 'recordatorio_vuelo', params: ['Ana', 'BM 701'] }, admin); assert.equal(s.messages.at(-1).body, 'Hola Ana, tu vuelo BM 701 sale mañana.'); assert.equal(s.messages.at(-1).kind, 'template');
    assert.deepEqual(meta.at(-1).body.template, { name: 'recordatorio_vuelo', language: { code: 'es' }, components: [{ type: 'body', parameters: [{ type: 'text', text: 'Ana' }, { type: 'text', text: 'BM 701' }] }] });
    metaFail = true; const f = await call('POST', `/agency/inbox/${convA}/send`, { text: 'Este falla' }, A.tk); assert.equal(f.status, 502); assert.match(f.j.error, /Número no registrado/); metaFail = false;
    const last = (await ok('GET', `/admin/inbox/${convA}`, null, admin)).messages.at(-1); assert.equal(last.status, 'failed'); assert.equal(last.body, 'Este falla', 'el intento queda registrado como fallido');
  });
} finally { try { srv.kill() } catch (e) {} mock.close(); await sleep(200); fs.rmSync(dir, { recursive: true, force: true }) }
if (errOut.trim()) console.log('\nstderr del servidor:\n' + errOut.trim().split('\n').slice(0, 20).join('\n'));
console.log(`\n${passed} pruebas pasaron, ${failed} fallaron.`); process.exit(failed ? 1 : 0);
