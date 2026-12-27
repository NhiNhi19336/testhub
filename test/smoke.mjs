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

// 4) nhân bản app, chạy với adb giả (test/fake-adb.mjs): 2 máy ảo + 1 điện thoại chỉ cho hồ sơ công việc
if (process.platform !== 'win32') {
  const FA = path.join(ROOT, 'fake.json'), PKG = 'com.a.b', EMU = ['emulator-5554', 'emulator-5556'];
  const state = (d) => JSON.parse(fs.readFileSync(`${FA}.${d}`, 'utf8'));
  const log = () => fs.readFileSync(`${FA}.log`, 'utf8').trim().split('\n').map((x) => JSON.parse(x));
  const c4 = start({ TESTHUB_TOKEN: TOK, FAKE_ADB_STATE: FA, TH_ADB: path.join(SRC, 'test/fake-adb.mjs'), TH_CLONE_WAIT_MS: '20' });
  await new Promise((r) => setTimeout(r, 1500));
  try {
    const url = '/api/android/clones', act = async (b, h) => { const x = await post(url, { serials: EMU, package: PKG, ...b }, h); return { s: x.s, d: JSON.parse(x.t) }; };
    await post('/api/users', { name: 'xem', pass: 'secret12', role: 'viewer' });
    const vk = JSON.parse((await post('/api/login', { user: 'xem', pass: 'secret12' }, {})).t).key;
    ok('nhân bản: cần đăng nhập', (await rq(`${url}?serials=${EMU[0]}`)).s === 401);
    ok('nhân bản: tài khoản xem bị chặn', (await act({ action: 'add', count: 1 }, { 'x-th-token': vk })).s === 403);
    ok('nhân bản: chặn chèn lệnh', (await act({ action: 'add', count: 1, package: 'com.a.b;reboot' })).s === 400 && (await act({ action: 'add', count: 1, serials: ['x; reboot'] })).s === 400 && (await act({ action: 'del', n: '1; reboot' })).s === 400);
    ok('nhân bản: chặn số lượng lạ', (await act({ action: 'add', count: 99 })).s === 400 && (await act({ action: 'add', count: 0 })).s === 400);
    let a = await act({ action: 'add', count: 2 });
    ok('tạo 2 bản sao trên 2 máy ảo', a.d.ok && EMU.every((d) => Object.keys(state(d).users).length === 3), JSON.stringify(a.d));
    a = await act({ action: 'add', count: 2 });
    ok('bấm lại không tạo thừa', a.d.ok && Object.keys(state(EMU[0]).users).length === 3);
    a = await act({ action: 'add', count: 2, serials: ['R58M1'] });
    ok('máy khoá người dùng phụ: còn 1 bản, báo rõ', a.d.ok && /chỉ cho 1/.test(a.d.results[0].out), JSON.stringify(a.d));
    ok('app chưa cài thì báo lỗi', (await act({ action: 'add', count: 1, package: 'com.khong.co' })).d.ok === false);
    fs.writeFileSync(`${FA}.${EMU[0]}`, JSON.stringify((() => { const s = state(EMU[0]); s.users[50] = { name: 'BanBe', flags: '410', run: 0, apps: {}, set: {} }; return s; })()));

    const before = log().length;
    const { runId } = JSON.parse((await post('/api/android/test', { serials: 'all', package: PKG, mode: 'smoke', clones: true, explore: true }, A)).t);
    ok('đang test thì không cho nhân bản', (await act({ action: 'add', count: 1 })).s === 409);
    const ev = (await rq(`/api/stream?runId=${runId}`, { headers: A })).t.split('\n\n').filter(Boolean).map((x) => JSON.parse(x.slice(6)));
    const ends = ev.filter((e) => e.type === 'case-end').map((e) => e.data);
    ok('test bản chính + bản sao: 8 case đạt', ends.length === 8 && ends.every((e) => e.status === 'pass') && new Set(ends.map((e) => e.name)).size === 8, JSON.stringify(ends.map((e) => [e.name, e.status, e.error])));
    const run = log().slice(before), span = (d) => { const t = run.filter((x) => x.serial === d && /force-stop|am start/.test(x.cmd)).map((x) => x.t); return [Math.min(...t), Math.max(...t)]; };
    const [p, q] = EMU.map(span);
    ok('các máy chạy song song', p[0] < q[1] && q[0] < p[1]);
    ok('mở đúng từng bản', ['--user 10', '--user 11'].every((u) => run.some((x) => x.serial === EMU[0] && x.cmd.includes(`am start ${u} `))));
    ok('xong trả máy về người dùng chính', EMU.every((d) => state(d).cur === 0 && [10, 11].every((i) => !state(d).users[i].run)));
    ok('không gửi lệnh lạ cho adb', !fs.existsSync(`${FA}.la`), fs.existsSync(`${FA}.la`) && fs.readFileSync(`${FA}.la`, 'utf8'));

    a = await act({ action: 'wipe', n: 1 });
    let u = state(EMU[0]).users;
    ok('làm mới 1 bản không đụng bản khác', a.d.ok && u[10].apps[PKG] === 'da-xoa' && u[11].apps[PKG] === 'moi-11' && u[0].apps[PKG] === 'goc');
    a = await act({ action: 'del', n: 1 });
    u = state(EMU[0]).users;
    ok('xoá bản sao chỉ xoá đúng bản đó', a.d.ok && !u[10] && !!u[11] && !!u[0] && !!u[50], JSON.stringify(a.d));
    ok('không xoá được người dùng khác', (await act({ action: 'del', n: 50, serials: [EMU[0]] })).d.ok === false && !!state(EMU[0]).users[50]);
  } finally { c4.p.kill(); }
}

console.log(bad ? `\n${bad} mục sai` : '\nTất cả đạt');
process.exit(bad ? 1 : 0);
