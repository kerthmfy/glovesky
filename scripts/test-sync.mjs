#!/usr/bin/env node
// End-to-end sync protocol test against a live headless Mac hub.
// Starts "Glovesky" in --server-only mode on a free port with a temp data dir,
// then plays an Android client: pairing, signed sync, pull, LWW conflict,
// tombstone, code rotation, device revocation and rate limits.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { request as httpRequest } from 'node:http';
import { createHash, createHmac, randomBytes } from 'node:crypto';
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

const sha256Hex = (data) => createHash('sha256').update(data).digest('hex');
const hmacHex = (key, data) => createHmac('sha256', key).update(data).digest('hex');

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
  assert.equal(ping.protocol, 2);
  assert.equal(ping.needsCode, true);
  pass('GET /api/v1/ping identifies the protocol 2 hub');

  // Loopback UI routes expose the pairing code the Mac shows in Garage.
  const state0 = await (await fetch(`${base}/api/v1/ui-state`)).json();
  assert.equal(state0.ok, true);
  const code = state0.meta.pairCode;
  assert.match(code, /^\d{6}$/);
  assert.equal(state0.records.length, 0);
  assert.deepEqual(state0.meta.devices, []);
  pass('GET /api/v1/ui-state exposes a 6-digit pairing code and empty device list');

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

  // Code-only sync is gone: sync must be signed with a paired device token.
  const unsigned = await fetch(`${base}/api/v1/sync`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, records: [] })
  });
  assert.equal(unsigned.status, 401);
  assert.equal((await unsigned.json()).error, 'signed_request_required');
  pass('unsigned code-based sync is rejected');

  const wrongCode = code === '000000' ? '000001' : '000000';
  const redeem = (pairCode, deviceName = 'Phone Test') => fetch(`${base}/api/v1/pair/redeem`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: pairCode, deviceName })
  });

  // A wrong pairing code is rejected on redeem and creates no device.
  const bad = await redeem(wrongCode, 'Evil');
  assert.equal(bad.status, 401);
  assert.equal((await bad.json()).error, 'wrong_pair_code');
  assert.equal((await (await fetch(`${base}/api/v1/ui-state`)).json()).meta.devices.length, 0);
  pass('wrong pairing code is rejected on redeem and stores no device');

  // Quick pairing: phone asks, Mac sees the request, allows it, phone gets its key.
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
  assert.match(st.deviceId, /^dev-[0-9a-f]{16}$/);
  assert.match(st.token, /^[0-9a-f]{64}$/);
  // Repeated polling during the brief pairing window returns the same key.
  const stAgain = await (await fetch(`${base}/api/v1/pair/status?id=${ask.id}`)).json();
  assert.equal(stAgain.token, st.token);
  const phone = { id: st.deviceId, token: st.token };
  const metaDevices = (await (await fetch(`${base}/api/v1/ui-state`)).json()).meta.devices;
  assert.equal(metaDevices.length, 1);
  assert.equal(metaDevices[0].name, 'Pixel Test');
  assert.equal(metaDevices[0].id, phone.id);
  assert.equal('token' in metaDevices[0], false);
  pass('pair request appears for the Mac and returns a device id + token once allowed');

  const signedPost = async (deviceId, token, records, overrides = {}) => {
    const body = JSON.stringify({ records });
    const ts = overrides.ts != null ? String(overrides.ts) : String(Date.now());
    const nonce = overrides.nonce || randomBytes(16).toString('hex');
    const sig = overrides.sig || hmacHex(token, `v1\nPOST\n/api/v1/sync\n${ts}\n${nonce}\n${sha256Hex(body)}`);
    const headers = {
      'Content-Type': 'application/json',
      'x-glovesky-device': deviceId,
      'x-glovesky-ts': ts,
      'x-glovesky-nonce': nonce,
      'x-glovesky-sig': sig
    };
    const r = await fetch(`${base}/api/v1/sync`, { method: 'POST', headers, body });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: r.status, headers: r.headers, text, json };
  };

  const sync = async (records) => {
    const r = await signedPost(phone.id, phone.token, records);
    assert.equal(r.status, 200);
    const body = r.json;
    assert.equal(body.ok, true);
    assert.equal(body.protocol, 2);
    assert.equal(
      (r.headers.get('x-glovesky-sig') || '').toLowerCase(),
      hmacHex(phone.token, `res\n${sha256Hex(r.text)}`)
    );
    return body;
  };

  const vehicle = { id: 'veh-1', type: 'vehicle', name: 'Civic', distanceUnit: 'km', initialOdometer: 52051, updatedAt: 1000, origin: 'android' };
  const service = { id: 'svc-1', type: 'service', vehicleId: 'veh-1', date: '2026-12-20', odometer: 52800, items: [{ name: 'Oil change', cost: 45 }], updatedAt: 1000, origin: 'android' };

  // Push from the phone, first signed sync.
  let res = await sync([vehicle, service]);
  assert.equal(res.records.length, 2);
  assert.equal(res.serverTime > 0, true);
  assert.match(res.deviceId, /^mac-/);
  pass('signed POST /api/v1/sync accepts a push, returns the merged set and signs the reply');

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

  // The Mac's own store reflects the merged state on disk, including last sync time.
  const ui = await (await fetch(`${base}/api/v1/ui-state`)).json();
  assert.equal(ui.records.length, 2);
  assert.equal(ui.records.find(r => r.id === 'svc-1').deleted, true);
  const devRow = ui.meta.devices.find(d => d.id === phone.id);
  assert.equal(devRow.lastSyncAt > 0, true);
  const onDisk = JSON.parse(await readFile(join(dataDir, 'data.json'), 'utf8'));
  assert.equal(onDisk.records.length, 2);
  assert.equal(onDisk.pairCode, code);
  assert.equal(Array.isArray(onDisk.devices), true);
  pass('merged state and device sync time are reflected in ui-state and data.json');

  // HMAC checks: bad signature, tampered body, stale timestamp, replay, unknown device.
  const badSig = await signedPost(phone.id, phone.token, [], { sig: '00'.repeat(32) });
  assert.equal(badSig.status, 401);
  assert.equal(badSig.json.error, 'bad_signature');
  const stale = await signedPost(phone.id, phone.token, [], { ts: Date.now() - 10 * 60 * 1000 });
  assert.equal(stale.status, 401);
  assert.equal(stale.json.error, 'stale_request');
  const unknown = await signedPost('dev-0000000000000000', phone.token, []);
  assert.equal(unknown.status, 401);
  assert.equal(unknown.json.error, 'unknown_device');
  const replayTs = String(Date.now());
  const replayNonce = randomBytes(16).toString('hex');
  const first = await signedPost(phone.id, phone.token, [], { ts: replayTs, nonce: replayNonce });
  assert.equal(first.status, 200);
  const replayed = await signedPost(phone.id, phone.token, [], { ts: replayTs, nonce: replayNonce });
  assert.equal(replayed.status, 401);
  assert.equal(replayed.json.error, 'replayed');
  pass('sync rejects bad signatures, stale timestamps, replays and unknown devices');

  // Loopback-only UI routes: ui-prefs round-trips.
  const prefs = await (await fetch(`${base}/api/v1/ui-prefs`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefs: { currency: 'R$', selectedVehicleId: 'veh-1' } })
  })).json();
  assert.equal(prefs.prefs.currency, 'R$');
  assert.equal(prefs.prefs.selectedVehicleId, 'veh-1');
  pass('ui-prefs persists currency and selected vehicle');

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
  assert.equal(st.token, undefined);
  const gone = await (await fetch(`${base}/api/v1/pair/status?id=nope`)).json();
  assert.equal(gone.error, 'expired');
  assert.equal((await (await fetch(`${base}/api/v1/ui-pair/requests`)).json()).requests.length, 0);
  pass('denied requests and unknown ids are reported cleanly');

  const askFor = async (deviceId, deviceName) => {
    const r = await fetch(`${base}/api/v1/pair/request`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, deviceName })
    });
    return { status: r.status, body: await r.json() };
  };

  // QR / manual flow: the pairing code buys a second device its own key.
  const red = await redeem(code, 'Phone Two');
  assert.equal(red.status, 200);
  const redBody = await red.json();
  assert.equal(redBody.ok, true);
  assert.match(redBody.deviceId, /^dev-[0-9a-f]{16}$/);
  assert.match(redBody.token, /^[0-9a-f]{64}$/);
  assert.notEqual(redBody.token, phone.token);
  const phone2 = { id: redBody.deviceId, token: redBody.token };
  const sync2 = await signedPost(phone2.id, phone2.token, []);
  assert.equal(sync2.status, 200);
  assert.equal((await (await fetch(`${base}/api/v1/ui-state`)).json()).meta.devices.length, 2);
  pass('pair/redeem trades the code for a separate device token that syncs on its own');

  // Rotating the code invalidates only future pairings, not existing phones.
  const rotatedRes = await fetch(`${base}/api/v1/ui-pair/rotate`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
  });
  assert.equal(rotatedRes.status, 200);
  const rotated = await rotatedRes.json();
  assert.equal(rotated.ok, true);
  assert.match(rotated.pairCode, /^\d{6}$/);
  assert.notEqual(rotated.pairCode, code);
  assert.equal((await (await fetch(`${base}/api/v1/ui-state`)).json()).meta.pairCode, rotated.pairCode);
  assert.equal((await redeem(code, 'Old QR')).status, 401);
  const syncAfterRotate = await signedPost(phone.id, phone.token, []);
  assert.equal(syncAfterRotate.status, 200);
  const redNew = await redeem(rotated.pairCode, 'New QR');
  assert.equal(redNew.status, 200);
  const phone3 = await redNew.json();
  pass('rotating the pairing code invalidates the old code but existing phones keep syncing');

  // Forgetting a phone revokes its key; other devices still sync.
  const forget = await (await fetch(`${base}/api/v1/ui-devices/forget`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: phone2.id })
  })).json();
  assert.equal(forget.ok, true);
  assert.equal(forget.removed, true);
  assert.equal(forget.devices.some(d => d.id === phone2.id), false);
  assert.equal(forget.devices.some(d => d.id === phone.id), true);
  const revoked = await signedPost(phone2.id, phone2.token, []);
  assert.equal(revoked.status, 401);
  assert.equal(revoked.json.error, 'unknown_device');
  assert.equal((await signedPost(phone.id, phone.token, [])).status, 200);
  assert.equal((await signedPost(phone3.deviceId, phone3.token, [])).status, 200);
  pass('forgetting a phone revokes its token while other phones keep syncing');

  // Request queue: 3 pending max, a device replaces its own pending, decisions apply once.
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

  // Repeated wrong pairing codes lock redeem out briefly.
  const finalCode = rotated.pairCode;
  const finalWrong = finalCode === '000000' ? '000001' : '000000';
  for (let i = 0; i < 10; i++) {
    const r = await redeem(finalWrong, 'Guesser');
    assert.equal(r.status, 401);
  }
  const locked = await redeem(finalCode, 'Locked Out');
  assert.equal(locked.status, 429);
  assert.equal((await locked.json()).error, 'rate_limited');
  pass('pair/redeem rate limits after 10 wrong pairing codes');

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
