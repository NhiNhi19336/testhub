// Kiểm nhanh sau mỗi lần build: npm test
// Không cần trình duyệt, điện thoại hay mạng ngoài. Bật server ở cổng riêng với mật khẩu tạm,
// thử các luồng chính và các lỗ bảo mật đã vá. Thoát mã ≠ 0 nếu có mục sai.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import os from 'node:os';
// Chạy trên bản sao tạm để không đụng reports/ và tài khoản thật của bạn.
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'testhub-smoke-'));
for (const f of ['src', 'public', 'projects', 'py', 'bin', 'plugins', 'demo', 'ci-run.js', 'package.json']) {
  if (fs.existsSync(path.join(SRC, f))) fs.cpSync(path.join(SRC, f), path.join(ROOT, f), { recursive: true, filter: (p) => !/[\\/](platform-tools|cloudflared)/.test(p) });
}
fs.symlinkSync(path.join(SRC, 'node_modules'), path.join(ROOT, 'node_modules'), 'junction');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} });
const PORT = 4300 + 1000 + Math.floor(Math.random() * 500);
const TOK = 'smoke-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
const J = { 'content-type': 'application/json' };
const A = { 'x-th-token': TOK };
let bad = 0;
const ok = (name, cond, extra = '') => { console.log(`${cond ? '✓' : '✗'} ${name}${cond ? '' : '  ' + extra}`); if (!cond) bad++; };
const rq = async (p, o = {}) => { try { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, o); return { s: r.status, t: await r.text(), h: r.headers }; } catch (e) { return { s: -1, t: String(e.cause?.code || e.message) }; } };
const post = (p, b, h = A) => rq(p, { method: 'POST', headers: { ...J, ...h }, body: JSON.stringify(b) });
const start = (env) => {
  const p = spawn(process.execPath, ['src/server.js'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT), NODE_NO_WARNINGS: '1', HOST: '', TESTHUB_TOKEN: '', ...env } });
  let log = ''; p.stdout.on('data', (d) => (log += d)); p.stderr.on('data', (d) => (log += d));
  const exit = new Promise((r) => p.on('exit', r));
  return { p, log: () => log, exit };
};
const startsOk = async (env) => { const s = start(env); const r = await Promise.race([s.exit.then(() => false), new Promise((r) => setTimeout(() => r(true), 1500))]); s.p.kill(); return { running: r, log: s.log() }; };

// 1) cách khởi động
let r = await startsOk({ HOST: '0.0.0.0' });
ok('không mật khẩu thì không mở ra mạng', !r.running);
r = await startsOk({ HOST: '0.0.0.0', TESTHUB_TOKEN: 'doi-mat-khau-nay' });
ok('từ chối mật khẩu mẫu', !r.running);
r = await startsOk({ HOST: '0.0.0.0', TESTHUB_TOKEN: 'short1' });
ok('từ chối mật khẩu ngắn khi mở ra mạng', !r.running);
r = await startsOk({ TESTHUB_TOKEN: TOK });
ok('chỉ đặt mật khẩu vẫn chỉ nghe localhost', r.running && r.log.includes('localhost'), r.log);

// 2) server có khoá
const s = start({ TESTHUB_TOKEN: TOK });
await new Promise((r) => setTimeout(r, 1500));
try {
  ok('trang chủ mở được', (await rq('/')).s === 200);
  ok('API cần đăng nhập', (await rq('/api/history')).s === 401);
  ok('đăng nhập sai bị từ chối', (await post('/api/login', { token: 'sai' }, {})).s === 401);
  ok('JSON hỏng trả 400', (await rq('/api/login', { method: 'POST', headers: J, body: '{x' })).s === 400);
  await post('/api/users', { name: 'xem', pass: 'secret12', role: 'viewer' });
  await post('/api/notify', { telegram: { token: '123:BI-MAT', chat: '1' } });
  const vk = JSON.parse((await post('/api/login', { user: 'xem', pass: 'secret12' }, {})).t).key;
  const V = { 'x-th-token': vk };
  ok('tài khoản xem không đọc được _users.json', (await rq('/reports/_users.json', { headers: V })).s === 403);
  ok('tài khoản xem không đọc được _notify.json', (await rq('/reports/_notify.json', { headers: V })).s === 403);
  ok('chặn ../ mã hoá', (await rq('/reports/%2e%2e/src/server.js', { headers: A })).s >= 400);
  ok('tài khoản xem không chạy được test', (await post('/api/run', { path: 'projects/demo-shop/plugin.yaml' }, V)).s === 403);
  const paste = (yaml) => rq('/api/suite-text', { method: 'POST', headers: { ...J, ...A, 'x-forwarded-for': '1.2.3.4' }, body: JSON.stringify({ action: 'check', yaml }) });
  ok('dán từ xa: chặn shell', (await paste('cases:\n  - {name: a, type: shell, steps: [{cmd: {run: id}}]}')).s === 403);
  ok('dán từ xa: chặn file://', (await paste('cases:\n  - {name: a, type: web, steps: [{goto: "file:///etc/passwd"}]}')).s === 403);
  ok('dán từ xa: chặn imageFile', (await paste('cases:\n  - {name: a, type: visual, imageFile: package.json}')).s === 403);
  ok('dán từ xa: chặn db', (await paste('cases:\n  - {name: a, type: db, db: {driver: sqlite, dsn: x}}')).s === 403);
  ok('dán từ xa: api bình thường vẫn được', (await paste('cases:\n  - {name: a, type: api, request: {url: "https://example.com"}}')).s === 200);
  ok('nhiều site: bỏ link file://', (await post('/api/sites', { sites: 'file:///etc/passwd' })).s === 400);
  ok('kịch bản không tồn tại trả 404', (await rq('/api/suite?path=projects/khong/co.yaml', { headers: A })).s === 404);
  ok('danh sách kịch bản', (await rq('/api/suites', { headers: A })).s === 200);
  const big = await rq('/api/login', { method: 'POST', headers: J, body: 'x'.repeat(6 * 1024 * 1024) });
  ok('chặn body quá 5MB', big.s !== 200);
} finally { s.p.kill(); }

// 3) chạy kịch bản mẫu không cần trình duyệt
for (const f of ['projects/demo-shop/mock-backend.yaml', 'projects/android-app/mobile.yaml']) {
  const c = spawnSync(process.execPath, ['ci-run.js', f], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, NODE_NO_WARNINGS: '1' } });
  ok(`chạy ${f}`, c.status === 0, (c.stdout + c.stderr).slice(-400));
  const m = (c.stdout || '').match(/report: (.*)$/m);
  ok(`  có report.html + junit`, !!m && fs.existsSync(path.join(m[1].trim(), 'report.html')) && fs.existsSync(path.join(m[1].trim(), 'report.junit.xml')));
}

console.log(bad ? `\n${bad} mục sai` : '\nTất cả đạt');
process.exit(bad ? 1 : 0);
