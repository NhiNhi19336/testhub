// Thử nhân bản trên máy Android THẬT đang nối (điện thoại hoặc máy ảo): node test/clone-that.mjs com.ten.app [số bản sao]
// Tự tạo bản sao, chạy test bản chính + bản sao trên mọi máy, in từng bước, rồi xoá HẾT bản sao TestHub trên máy. Thoát mã ≠ 0 nếu có mục sai.
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [pkg, want = '2'] = process.argv.slice(2);
if (!pkg) { console.error('dùng: node test/clone-that.mjs com.ten.app [số bản sao]'); process.exit(2); }
const URL0 = 'http://127.0.0.1:4391';
const srv = spawn(process.execPath, ['src/server.js'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, PORT: '4391', HOST: '127.0.0.1', TESTHUB_TOKEN: '', NODE_NO_WARNINGS: '1' } });
process.on('exit', () => srv.kill());
let bad = 0;
const ok = (name, cond, extra = '') => { console.log(`${cond ? '✓' : '✗'} ${name}${cond ? '' : `  ${extra}`}`); if (!cond) bad++; };
const api = async (p, body) => (await fetch(URL0 + p, { headers: { connection: 'close', ...(body && { 'content-type': 'application/json' }) }, ...(body && { method: 'POST', body: JSON.stringify(body) }) })).json();
const adb = (serial, cmd) => { const r = spawnSync(process.env.TH_ADB || 'adb', ['-s', serial, 'shell', cmd], { encoding: 'utf8' }); return (r.stdout + r.stderr).trim(); };
await new Promise((r) => setTimeout(r, 2000));

const serials = (await api('/api/android/status')).devices.filter((d) => d.state === 'device').map((d) => d.serial);
ok(`thấy máy: ${serials.join(', ')}`, serials.length > 0);
const cur = Object.fromEntries(serials.map((s) => [s, adb(s, 'am get-current-user')]));
const made = await api('/api/android/clones', { action: 'add', serials, package: pkg, count: +want });
console.log(JSON.stringify(made));
ok('tạo bản sao', made.ok);
const slots = await api(`/api/android/clones?serials=${serials}`);
console.log(JSON.stringify(slots));

const { runId } = await api('/api/android/test', { serials, package: pkg, mode: process.env.TH_MODE || 'smoke', explore: true, actions: 10, clones: true, timeout: 60000 });
const events = (await (await fetch(`${URL0}/api/stream?runId=${runId}`)).text()).split('\n\n').filter(Boolean).map((x) => JSON.parse(x.slice(6)));
const time = {};
for (const e of events) {
  if (e.type === 'case-start') time[e.data.name] = [e.t];
  if (e.type !== 'case-end') continue;
  time[e.data.name].push(e.t);
  console.log(`\n[${e.data.status}] ${e.data.name}`);
  for (const s of e.data.steps || []) console.log(`   ${s.ok ? '✓' : '✗'} ${s.name}: ${s.info}`);
  ok(`${e.data.name}: đạt`, e.data.status === 'pass', e.data.error);
}
const total = serials.length + slots.reduce((n, x) => n + x.clones.length, 0);
ok(`đủ ${total} lượt (bản chính + bản sao)`, Object.keys(time).length === total);
if (serials.length > 1) {
  const spans = serials.map((s) => Object.entries(time).filter(([n]) => n.includes(s)).map(([, t]) => t)).filter((x) => x.length);
  ok('các máy chạy cùng lúc', spans.length > 1 && spans[0][0][0] < spans[1][0][1] && spans[1][0][0] < spans[0][0][1]);
}
for (const s of serials) ok(`${s}: đã về người dùng cũ`, adb(s, 'am get-current-user') === cur[s]);

if (process.env.TH_KIEM_DU_LIEU) { // cần máy ảo bản không có Play, adb root được
  const s = serials[0], [a, b] = slots.find((x) => x.serial === s).clones;
  const root = (on) => { spawnSync('adb', ['-s', s, on ? 'root' : 'unroot']); spawnSync('adb', ['-s', s, 'wait-for-device']); };
  const see = (id) => adb(s, `cat /data/user/${id}/${pkg}/files/dau 2>/dev/null`);
  const main = `adb-chinh`;
  root(true);
  for (const [id, text] of [[0, main], [a.id, 'sao-1'], [b.id, 'sao-2']]) { adb(s, `am start-user -w ${id}`); adb(s, `mkdir -p /data/user/${id}/${pkg}/files; echo ${text} > /data/user/${id}/${pkg}/files/dau`); }
  ok('mỗi bản một kho dữ liệu', see(0) === main && see(a.id) === 'sao-1' && see(b.id) === 'sao-2', [see(0), see(a.id), see(b.id)].join('|'));
  console.log(JSON.stringify(await api('/api/android/clones', { action: 'wipe', serials: [s], package: pkg, n: a.n })));
  ok('làm mới bản 1 không đụng bản khác', see(a.id) === '' && see(b.id) === 'sao-2' && see(0) === main, [see(0), see(a.id), see(b.id)].join('|'));
  root(false);
}

for (const { serial, clones } of slots) for (const c of clones) { const r = await api('/api/android/clones', { action: 'del', serials: [serial], n: c.n }); ok(`${serial}: xoá bản sao ${c.n}`, r.ok, JSON.stringify(r)); }
ok('bản chính còn nguyên', serials.every((s) => adb(s, `pm path --user ${cur[s]} ${pkg}`).startsWith('package:')));
console.log(bad ? `\n${bad} mục sai` : '\nTất cả đạt');
process.exit(bad ? 1 : 0);
