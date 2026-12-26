#!/usr/bin/env node
// End-to-end sync protocol test against a live headless Mac hub.
// Starts "Glovesky" in --server-only mode on a free port with a temp data dir,
// then plays an Android client: push, pull, LWW conflict, tombstone, wrong pairing code.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const BIN = join(ROOT, 'dist', 'Glovesky.app', 'Contents', 'MacOS', 'Glovesky');

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForPing(base, timeoutMs = 8000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    try {
      const r = await fetch(`${base}/api/v1/ping`);
      if (r.ok) return await r.json();
    } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('server did not come up');
}

const results = [];
function pass(name) { results.push(name); console.log('  ok  ' + name); }

const dataDir = await mkdtemp(join(tmpdir(), 'glovesky-sync-test-'));
const port = await freePort();
const base = `http://127.0.0.1:${port}`;

if (!existsSync(BIN)) {
  console.error(`Missing ${BIN}. Run ./scripts/build-macos.sh first.`);
  process.exit(1);
}

const child = spawn(BIN, [
  '--server-only', '--port', String(port), '--data-dir', dataDir, '--web-dir', join(ROOT, 'web')
], { stdio: ['ignore', 'pipe', 'pipe'] });
let stderr = '';
child.stderr.on('data', d => { stderr += String(d); });

let exitCode = 1;
try {
  const ping = await waitForPing(base);
  assert.equal(ping.ok, true);
  assert.equal(ping.app, 'Glovesky');
  assert.equal(ping.protocol, 1);
  assert.equal(ping.needsCode, true);
  pass('GET /api/v1/ping identifies the hub');

  // Loopback UI routes expose the pairing code the Mac shows in Garage.
  const state0 = await (await fetch(`${base}/api/v1/ui-state`)).json();
  assert.equal(state0.ok, true);
  const code = state0.meta.pairCode;
  assert.match(code, /^\d{6}$/);
  assert.equal(state0.records.length, 0);
  pass('GET /api/v1/ui-state exposes a 6-digit pairing code');

  // Static web assets are served on loopback with security headers; the page
  // has no inline scripts so the CSP can keep script-src 'self'.
  const indexRes = await fetch(`${base}/`);
  assert.equal(indexRes.status, 200);
  const indexHtml = await indexRes.text();
  assert.match(indexHtml, /Glovesky/);
  assert.equal(indexRes.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(indexRes.headers.get('x-frame-options'), 'DENY');
  assert.match(indexRes.headers.get('content-security-policy') || '', /script-src 'self'/);
  assert.equal(/<script(?![^>]*\bsrc=)[^>]*>/.test(indexHtml), false);
  pass('static web UI is served with CSP and security headers');

  // Loopback UI API rejects a foreign Host (DNS rebinding), a foreign Origin
  // (CSRF), cross-site fetches, non-JSON POSTs and oversized bodies.
  function raw(reqPort, { method = 'GET', path, headers = {}, body = '' }) {
    const payload = body ? Buffer.from(body) : null;
    const h = Object.assign({}, headers);
    if (payload && !Object.keys(h).some(k => k.toLowerCase() === 'content-length')) {
      h['Content-Length'] = String(payload.length);
    }
    return new Promise((resolve, reject) => {
      const req = httpRequest({ host: '127.0.0.1', port: reqPort, method, path, headers: h, agent: false }, res => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', c => { data += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data, json: () => JSON.parse(data) }));
      });
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  }
  const rebinding = await raw(port, { path: '/api/v1/ui-state', headers: { Host: `evil.example:${port}` } });
  assert.equal(rebinding.status, 403);
  assert.equal(rebinding.json().error, 'bad_origin');
  const wrongOrigin = await raw(port, { method: 'POST', path: '/api/v1/ui-sync', headers: { Host: `127.0.0.1:${port}`, Origin: 'http://evil.example', 'Content-Type': 'application/json' }, body: '{"records":[]}' });
  assert.equal(wrongOrigin.status, 403);
  const crossSite = await raw(port, { path: '/api/v1/ui-state', headers: { Host: `127.0.0.1:${port}`, 'Sec-Fetch-Site': 'cross-site' } });
  assert.equal(crossSite.status, 403);
  const localhostOk = await raw(port, { path: '/api/v1/ui-state', headers: { Host: `localhost:${port}` } });
  assert.equal(localhostOk.status, 200);
  const plainPost = await raw(port, { method: 'POST', path: '/api/v1/ui-sync', headers: { Host: `127.0.0.1:${port}`, Origin: `http://127.0.0.1:${port}`, 'Content-Type': 'text/plain' }, body: '{"records":[]}' });
  assert.equal(plainPost.status, 415);
  const sameOrigin = await raw(port, { method: 'POST', path: '/api/v1/ui-sync', headers: { Host: `127.0.0.1:${port}`, Origin: `http://127.0.0.1:${port}`, 'Content-Type': 'application/json' }, body: '{"records":[]}' });
  assert.equal(sameOrigin.status, 200);
  const phonePlain = await fetch(`${base}/api/v1/sync`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"code":"x","records":[]}' });
  assert.equal(phonePlain.status, 415);
  const tooBig = await raw(port, { method: 'POST', path: '/api/v1/ui-sync', headers: { Host: `127.0.0.1:${port}`, 'Content-Type': 'application/json', 'Content-Length': String(64 * 1024 * 1024) }, body: '{"records":[]}' });
  assert.equal(tooBig.status, 413);
  pass('loopback UI API enforces loopback Host/Origin, JSON POSTs and body size');

  // A wrong pairing code is rejected and writes nothing.
  const bad = await fetch(`${base}/api/v1/sync`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: '000000', records: [{ id: 'evil', type: 'vehicle', updatedAt: 1, origin: 'x' }] })
  });
  assert.equal(bad.status, 401);
  assert.equal((await bad.json()).error, 'wrong_pair_code');
  assert.equal((await (await fetch(`${base}/api/v1/ui-state`)).json()).records.length, 0);
  pass('wrong pairing code is rejected with 401 and stores nothing');

  const sync = async (records) => {
    const r = await fetch(`${base}/api/v1/sync`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, records })
    });
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.equal(body.ok, true);
    assert.equal(body.protocol, 1);
    return body;
  };

  const vehicle = { id: 'veh-1', type: 'vehicle', name: 'Civic', distanceUnit: 'km', initialOdometer: 52051, updatedAt: 1000, origin: 'android' };
  const service = { id: 'svc-1', type: 'service', vehicleId: 'veh-1', date: '2026-12-20', odometer: 52800, items: [{ name: 'Oil change', cost: 45 }], updatedAt: 1000, origin: 'android' };

  // Push from the phone, first sync.
  let res = await sync([vehicle, service]);
  assert.equal(res.records.length, 2);
  assert.equal(res.serverTime > 0, true);
  assert.match(res.deviceId, /^mac-/);
  pass('POST /api/v1/sync accepts a push and returns the merged set');

  // Pull from a second client (empty push): server returns everything.
  res = await sync([]);
  assert.equal(res.records.length, 2);
  assert.equal(res.records.find(r => r.id === 'svc-1').items[0].cost, 45);
  pass('empty push pulls the full record set');

  // LWW: newer edit wins, older edit is ignored.
  const newer = { ...service, items: [{ name: 'Oil change', cost: 52 }], updatedAt: 2000, origin: 'mac' };
  res = await sync([newer]);
  assert.equal(res.records.find(r => r.id === 'svc-1').items[0].cost, 52);
  res = await sync([{ ...service, items: [{ name: 'Oil change', cost: 1 }], updatedAt: 1500, origin: 'android' }]);
  assert.equal(res.records.find(r => r.id === 'svc-1').items[0].cost, 52);
  pass('last-write-wins: newer edit survives, stale edit is ignored');

  // Equal timestamps break deterministically by origin (higher origin string wins).
  res = await sync([{ ...service, items: [{ name: 'Oil change', cost: 77 }], updatedAt: 2000, origin: 'zzz' }]);
  assert.equal(res.records.find(r => r.id === 'svc-1').items[0].cost, 77);
  res = await sync([{ ...service, items: [{ name: 'Oil change', cost: 33 }], updatedAt: 2000, origin: 'aaa' }]);
  assert.equal(res.records.find(r => r.id === 'svc-1').items[0].cost, 77);
  pass('equal timestamps break deterministically by origin');

  // Tombstone propagates and stays in the set for other clients.
  res = await sync([{ id: 'svc-1', type: 'service', vehicleId: 'veh-1', updatedAt: 3000, origin: 'android', deleted: true }]);
  const tomb = res.records.find(r => r.id === 'svc-1');
  assert.equal(tomb.deleted, true);
  assert.equal(tomb.updatedAt, 3000);
  res = await sync([]);
  assert.equal(res.records.find(r => r.id === 'svc-1').deleted, true);
  pass('tombstone delete propagates to other clients');

  // The Mac's own store reflects the merged state on disk.
  const ui = await (await fetch(`${base}/api/v1/ui-state`)).json();
  assert.equal(ui.records.length, 2);
  assert.equal(ui.records.find(r => r.id === 'svc-1').deleted, true);
  const onDisk = JSON.parse(await readFile(join(dataDir, 'data.json'), 'utf8'));
  assert.equal(onDisk.records.length, 2);
  assert.equal(onDisk.pairCode, code);
  pass('merged state is reflected in ui-state and persisted to data.json');

  // Loopback-only UI routes are not reachable... from loopback they are; ui-prefs round-trips.
  const prefs = await (await fetch(`${base}/api/v1/ui-prefs`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefs: { currency: 'R$', selectedVehicleId: 'veh-1' } })
  })).json();
  assert.equal(prefs.prefs.currency, 'R$');
  assert.equal(prefs.prefs.selectedVehicleId, 'veh-1');
  pass('ui-prefs persists currency and selected vehicle');

  // Quick pairing: phone asks, Mac sees the request, allows it, phone gets the code.
  const ask = await (await fetch(`${base}/api/v1/pair/request`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: 'android-test', deviceName: 'Pixel Test' })
  })).json();
  assert.equal(ask.ok, true);
  assert.match(ask.id, /^[0-9a-f]{16}$/);
  const pending = await (await fetch(`${base}/api/v1/ui-pair/requests`)).json();
  assert.equal(pending.requests.length, 1);
  assert.equal(pending.requests[0].deviceName, 'Pixel Test');
  let st = await (await fetch(`${base}/api/v1/pair/status?id=${ask.id}`)).json();
  assert.equal(st.status, 'pending');
  const decided = await (await fetch(`${base}/api/v1/ui-pair/decision`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: ask.id, allow: true })
  })).json();
  assert.equal(decided.ok, true);
  st = await (await fetch(`${base}/api/v1/pair/status?id=${ask.id}`)).json();
  assert.equal(st.status, 'approved');
  assert.equal(st.code, code);
  pass('pair request appears for the Mac and returns the code once allowed');

  // Denying a second request reports denied; unknown ids are expired.
  const ask2 = await (await fetch(`${base}/api/v1/pair/request`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: 'android-test-2', deviceName: 'Other phone' })
  })).json();
  await fetch(`${base}/api/v1/ui-pair/decision`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: ask2.id, allow: false })
  });
  st = await (await fetch(`${base}/api/v1/pair/status?id=${ask2.id}`)).json();
  assert.equal(st.status, 'denied');
  assert.equal(st.code, undefined);
  const gone = await (await fetch(`${base}/api/v1/pair/status?id=nope`)).json();
  assert.equal(gone.error, 'expired');
  assert.equal((await (await fetch(`${base}/api/v1/ui-pair/requests`)).json()).requests.length, 0);
  pass('denied requests and unknown ids are reported cleanly');

  // Request queue: 3 pending max, a device replaces its own pending, decisions apply once.
  const askFor = async (deviceId, deviceName) => {
    const r = await fetch(`${base}/api/v1/pair/request`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, deviceName })
    });
    return { status: r.status, body: await r.json() };
  };
  const q1 = await askFor('dev-a', 'Phone A');
  const q2 = await askFor('dev-b', 'Phone B');
  const q3 = await askFor('dev-c', 'Phone C');
  assert.equal(q1.status, 200);
  assert.equal(q3.status, 200);
  assert.equal((await askFor('dev-d', 'Phone D')).status, 429);
  const q1b = await askFor('dev-a', 'Phone A');
  assert.equal(q1b.status, 200);
  assert.notEqual(q1b.body.id, q1.body.id);
  const oldStatus = await (await fetch(`${base}/api/v1/pair/status?id=${q1.body.id}`)).json();
  assert.equal(oldStatus.error, 'expired');
  const list = await (await fetch(`${base}/api/v1/ui-pair/requests`)).json();
  assert.equal(list.requests.length, 3);
  assert.equal(list.requests.filter(q => q.deviceId === 'dev-a').length, 1);
  assert.equal(list.requests.find(q => q.deviceId === 'dev-a').id, q1b.body.id);
  pass('pair queue caps at 3 pending and a device replaces its own request');

  const decide = (id, allow) => fetch(`${base}/api/v1/ui-pair/decision`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, allow })
  });
  assert.equal((await decide(q2.body.id, true)).status, 200);
  assert.equal((await decide(q2.body.id, false)).status, 404);
  assert.equal((await decide('missing', true)).status, 404);
  pass('pair decisions apply once and unknown ids return 404');

  // Pair requests are capped per minute per address; before the cap, a device
  // replacing its own pending request still succeeds.
  let spamOk = 0;
  let spamLimited = null;
  for (let i = 0; i < 30; i++) {
    const r = await askFor('spam-dev', 'Spam');
    if (r.status === 200) spamOk++;
    else { spamLimited = r; break; }
  }
  assert.equal(spamOk, 13);
  assert.equal(spamLimited && spamLimited.status, 429);
  assert.equal(spamLimited.body.error, 'busy');
  pass('pair requests are rate limited after 20 per minute from one address');

  // Unknown route and wrong method fail cleanly.
  assert.equal((await fetch(`${base}/api/v1/nope`)).status, 404);
  assert.equal((await fetch(`${base}/api/v1/sync`)).status, 405);
  pass('unknown route is 404 and wrong method is 405');

  // Repeated wrong pairing codes lock that address out briefly.
  const wrongCode = code === '000000' ? '000001' : '000000';
  for (let i = 0; i < 10; i++) {
    const r = await fetch(`${base}/api/v1/sync`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: wrongCode, records: [] })
    });
    assert.equal(r.status, 401);
  }
  const locked = await fetch(`${base}/api/v1/sync`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, records: [] })
  });
  assert.equal(locked.status, 429);
  assert.equal((await locked.json()).error, 'rate_limited');
  pass('sync rate limits after 10 wrong pairing codes');

  exitCode = 0;
  console.log(`\n${results.length} sync checks passed`);
} catch (err) {
  console.error('\nsync test failed:', err && err.message ? err.message : err);
  if (stderr.trim()) console.error('server stderr:\n' + stderr.trim());
  exitCode = 1;
} finally {
  child.kill('SIGTERM');
  await new Promise(r => setTimeout(r, 150));
  await rm(dataDir, { recursive: true, force: true });
}
process.exit(exitCode);
