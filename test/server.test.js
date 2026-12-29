'use strict';
// Runs the real server against a stand-in for GitHub.
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { spawn } = require('child_process');

function zip(files) { // a plain uncompressed zip
  const parts = [], dir = []; let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), d = Buffer.from(text), crc = zlib.crc32(d);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt32LE(crc, 14); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(d.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt32LE(crc, 16); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(l, n, d); dir.push(c, n); at += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(dir), e = Buffer.alloc(22), count = Object.keys(files).length;
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(count, 8); e.writeUInt16LE(count, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, cd, e]);
}
const sha = (b) => `sha256:${crypto.createHash('sha256').update(b).digest('hex')}`;
const site = (v) => zip({ 'index.html': `<html><head><title>${v}</title></head><body><script type="module" src="app.js"></script></body></html>`, 'app.js': `console.log('${v}')`, [`only-${v}.js`]: '1' });

const releases = [];               // newest first
const downloads = {};              // tag -> number of downloads
let slow = 0;
const release = (tag, { digest } = {}) => { const body = site(tag); releases.unshift({ tag, body, digest: digest === undefined ? sha(body) : digest }); };

let github, hub, base, dataDir, out = '';
const wait = async (fn, what) => {
  for (let i = 0; i < 100; i++) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 50)); }
  throw new Error(`Timed out waiting for ${what}\n${out}`);
};
const admin = async (method, p, body) => {
  const r = await fetch(base + p, { method, headers: { Authorization: 'Bearer test-admin-token' }, body: body && JSON.stringify(body) });
  return { status: r.status, data: await r.json() };
};
const app = async (id = 'demo') => (await admin('GET', '/api/admin/apps')).data.apps.find((a) => a.id === id);
const idle = (id) => wait(async () => { const a = await app(id); return a && !a.installing && a.checkedAt && a; }, 'the app to finish');
const get = async (p) => { const r = await fetch(base + p); return { status: r.status, text: await r.text(), url: r.url }; };

test.before(async () => {
  github = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url);
    if (/^\/repos\/[^/]+\/[^/]+\/releases\?/.test(u)) {
      const gh = `http://127.0.0.1:${github.address().port}`;
      return setTimeout(() => res.end(JSON.stringify(releases.map((r) => ({ tag_name: r.tag, assets: [{ name: `demo-web-${r.tag}.zip`, browser_download_url: `${gh}/dl/${r.tag}`, digest: r.digest }] })))), slow);
    }
    const r = releases.find((x) => u === `/dl/${x.tag}`);
    if (r) { downloads[r.tag] = (downloads[r.tag] || 0) + 1; return res.end(r.body); }
    res.statusCode = 404; res.end('{}');
  });
  await new Promise((r) => github.listen(0, '127.0.0.1', r));
  const gh = `http://127.0.0.1:${github.address().port}`;
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-test-'));
  fs.writeFileSync(path.join(dataDir, 'apps.json'), '[]');
  fs.writeFileSync(path.join(dataDir, 'defaults-seen.json'), JSON.stringify(require('../default-apps.json').map((d) => d.id)));
  const port = await new Promise((r) => { const s = http.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); });
  hub = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: port, DATA_DIR: dataDir, ADMIN_TOKEN: 'test-admin-token', GITHUB_API: gh, GITHUB_RAW: gh, GITHUB_TOKEN: '', STORE_URL: '', UPDATE_INTERVAL_HOURS: '0', KEEP_VERSIONS: '1', HUB_VERSION: '1.2.3', HUB_BUILD_REASON: 'weekly', NO_PROXY: '*', no_proxy: '*' } });
  hub.stdout.on('data', (d) => { out += d; }); hub.stderr.on('data', (d) => { out += d; });
  base = `http://127.0.0.1:${port}`;
  await wait(() => fetch(`${base}/healthz`).then((r) => r.ok, () => false), 'the hub to start');
});
test.after(() => { hub?.kill(); github?.closeAllConnections(); github?.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

test('says which version of the hub it is, and why it was built', async () => {
  const { hub: h } = JSON.parse((await get('/api/apps')).text);
  assert.equal(h.version, '1.2.3'); assert.equal(h.reason, 'weekly');
});

test('admin pages need the token', async () => {
  assert.equal((await fetch(`${base}/api/admin/backup`)).status, 401);
});

test('installs an app and serves it', async () => {
  release('v1');
  assert.equal((await admin('POST', '/api/admin/apps', { id: 'demo', repo: 'o/demo', category: 'Tools' })).status, 202);
  const a = await idle();
  assert.equal(a.error, null); assert.equal(a.version, 'v1'); assert.equal(a.build, 'v1');
  assert.match((await get('/apps/demo/')).text, /<title>v1</);
  assert.match((await get('/apps/demo/@v1/')).text, /<title>v1</);
});

test('an open tab keeps its version when the app is updated', async () => {
  release('v2');
  await admin('POST', '/api/admin/apps/demo/update');
  assert.equal((await idle()).version, 'v2');
  assert.match((await get('/apps/demo/')).text, /<title>v2</);
  assert.match((await get('/apps/demo/@v1/app.js')).text, /v1/);
  assert.equal((await get('/apps/demo/@v1/only-v1.js')).status, 200);
  assert.equal((await get('/apps/demo/@v2/only-v1.js')).status, 404);
});

test('a version that is gone leads to the current one, and paths cannot escape', async () => {
  const r = await get('/apps/demo/@v0/');
  assert.match(r.text, /<title>v2</); assert.ok(r.url.endsWith('/apps/demo/'));
  assert.equal((await get('/apps/demo/@v0/app.js')).status, 404);
  for (const p of ['/apps/demo/@..%2f..%2f/state.json', '/apps/demo/@v1/..%2f..%2f..%2f..%2fstate.json', '/apps/demo/@%2e%2e/state.json']) assert.notEqual((await get(p)).status, 200, p);
});

test('versions held for open tabs are limited', async () => {
  for (const v of ['v3', 'v4', 'v5', 'v6']) { release(v); await admin('POST', '/api/admin/apps/demo/update'); assert.equal((await idle()).version, v); }
  assert.deepEqual(fs.readdirSync(path.join(dataDir, 'apps/demo/versions')).sort(), ['v3', 'v4', 'v5', 'v6']);
});

test('reinstalling the same version leaves the open copy alone', async () => {
  await admin('POST', '/api/admin/apps', { id: 'demo', repo: 'o/demo', category: 'Tools', assetPattern: 'demo-web' });
  const a = await idle();
  assert.equal(a.version, 'v6'); assert.match(a.build, /^v6~/);
  assert.equal((await get('/apps/demo/@v6/')).status, 200);
  assert.equal((await get(`/apps/demo/@${a.build}/`)).status, 200);
});

test('a download that does not match its checksum is not installed', async () => {
  release('v7', { digest: `sha256:${'0'.repeat(64)}` });
  await admin('POST', '/api/admin/apps/demo/update');
  const a = await idle();
  assert.equal(a.version, 'v6'); assert.match(a.error, /checksum/); assert.equal(downloads.v7, 2);
  assert.deepEqual(a.badTags, []);           // it is tried again next time
  releases.shift(); release('v8', { digest: null });       // no checksum listed: still installs
  await admin('POST', '/api/admin/apps/demo/update');
  assert.equal((await idle()).version, 'v8');
});

test('a pin set while the app is busy is applied straight afterwards', async () => {
  slow = 300;
  await admin('POST', '/api/admin/apps/demo/update');
  await new Promise((r) => setTimeout(r, 100));
  slow = 0;
  assert.equal((await app()).installing, true);
  await admin('POST', '/api/admin/apps/demo/settings', { pin: 'v5' });
  await wait(async () => { const a = await app(); return a.version === 'v5' && !a.installing; }, 'the pin');
});

test('removing an app while it is busy leaves nothing behind', async () => {
  slow = 200;
  await admin('POST', '/api/admin/apps', { id: 'gone', repo: 'o/gone' });
  await admin('DELETE', '/api/admin/apps/gone');
  await new Promise((r) => setTimeout(r, 900)); slow = 0;
  assert.equal(await app('gone'), undefined);
  assert.equal(fs.existsSync(path.join(dataDir, 'apps/gone')), false);
});

test('backup and restore', async () => {
  await admin('PUT', '/api/admin/categories', { name: 'Tools', color: '#112233' });
  await admin('PUT', '/api/admin/settings', { contactEnabled: true, contact: 'me@example.com' });
  const { data: backup } = await admin('GET', '/api/admin/backup');
  assert.ok(!JSON.stringify(backup).includes('test-admin-token'));
  await admin('DELETE', '/api/admin/apps/demo');
  await admin('PUT', '/api/admin/settings', { contactEnabled: false, contact: '' });
  await admin('POST', '/api/admin/apps', { id: 'extra', repo: 'o/extra' }); await idle('extra');

  const bad = structuredClone(backup); bad.apps.push({ id: 'x', repo: 'nope' });
  const refused = await admin('POST', '/api/admin/restore', { backup: bad, removeOthers: true });
  assert.equal(refused.status, 400); assert.match(refused.data.error, /Nothing was restored/);
  assert.ok(await app('extra'));
  assert.equal((await admin('POST', '/api/admin/restore', { backup: { hello: 1 } })).status, 400);

  assert.equal((await admin('POST', '/api/admin/restore', { backup })).status, 202);
  const a = await idle();
  assert.equal(a.pin, 'v5'); assert.equal(a.version, 'v5'); assert.ok(await app('extra'));
  const after = (await admin('GET', '/api/admin/apps')).data;
  assert.equal(after.categories.Tools, '#112233'); assert.equal(after.settings.contact, 'me@example.com');
  await admin('POST', '/api/admin/restore', { backup, removeOthers: true });
  assert.equal(await app('extra'), undefined);
});
