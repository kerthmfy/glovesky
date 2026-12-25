#!/usr/bin/env node
// End-to-end sync protocol test against a live headless Mac hub.
// Starts "Glovesky" in --server-only mode on a free port with a temp data dir,
// then plays an Android client: push, pull, LWW conflict, tombstone, wrong pairing code.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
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

  // Static web assets are served on loopback.
  const index = await fetch(`${base}/`);
  assert.equal(index.status, 200);
  assert.match(await index.text(), /Glovesky/);
  pass('static web UI is served');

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

  // Unknown route and wrong method fail cleanly.
  assert.equal((await fetch(`${base}/api/v1/nope`)).status, 404);
  assert.equal((await fetch(`${base}/api/v1/sync`)).status, 405);
  pass('unknown route is 404 and wrong method is 405');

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
