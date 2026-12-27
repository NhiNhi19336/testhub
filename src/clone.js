// Nhân bản app để test: mỗi bản sao là một "người dùng" Android riêng, tên TestHub-1, TestHub-2…
// App và chữ ký giữ nguyên, chỉ dữ liệu (đăng nhập, cài đặt, bộ nhớ) tách riêng. Không sửa APK, không giả thông tin máy.
// Chỉ đụng vào người dùng do TestHub tạo, không đụng người dùng khác trên máy.
import { adb, devices, PKG_RE, SERIAL_RE } from './android.js';

const MAX = 4;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sh = async (serial, cmd, timeout = 30000) => { const r = await adb(['shell', ...cmd.split(' ')], { serial, timeout }); return `${r.out}\n${r.err}`.trim(); };
const until = async (fn, ms) => { for (const end = Date.now() + ms; ;) { if (await fn()) return true; if (Date.now() > end) return false; await wait(500); } };
const lastLine = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean).pop() || '';

async function slots(serial) {
  const out = await sh(serial, 'pm list users');
  return [...out.matchAll(/UserInfo\{(\d+):TestHub-(\d{1,2}):([0-9a-f]+)\}/g)]
    .map(([, id, n, flags]) => ({ n: +n, id: +id, profile: !!(parseInt(flags, 16) & 0x20) })) // 0x20: hồ sơ công việc
    .filter((s) => s.id > 0).sort((a, b) => a.n - b.n);
}
const appsOf = async (serial, id) => (await sh(serial, `pm list packages -3 --user ${id}`)).split('\n').map((x) => x.trim().replace(/^package:/, '')).filter((x) => PKG_RE.test(x)).sort();
const has = async (serial, id, pkg) => /^package:/m.test(await sh(serial, `pm path --user ${id} ${pkg}`));

export async function list(serial) {
  const all = await slots(serial);
  for (const s of all) s.apps = await appsOf(serial, s.id);
  return all;
}

async function add(serial, pkg, count) {
  if (!(await has(serial, 0, pkg))) return { ok: false, out: 'Máy này chưa cài app, cài trước rồi nhân bản.' };
  const have = await slots(serial);
  let done = 0, err = '';
  for (let n = 1; n <= count; n++) {
    let s = have.find((x) => x.n === n);
    if (!s) {
      let out = await sh(serial, `pm create-user TestHub-${n}`, 60000);
      // Nhiều điện thoại khoá người dùng phụ nhưng vẫn cho 1 hồ sơ công việc.
      if (!/created user id \d+/.test(out) && !have.some((x) => x.profile)) out = await sh(serial, `pm create-user --profileOf 0 --managed TestHub-${n}`, 60000);
      const id = (out.match(/created user id (\d+)/) || [])[1];
      if (!id) { err = done ? `Máy chỉ cho ${done} bản sao.` : `Máy này không cho tạo bản sao (${lastLine(out).slice(0, 120)}). Dùng máy ảo thì được.`; break; }
      s = (await slots(serial)).find((x) => x.id === +id);
      if (!s) { err = 'Tạo bản sao xong nhưng máy không liệt kê ra.'; break; }
      have.push(s);
      if (!s.profile) await sh(serial, `settings put --user ${id} secure user_setup_complete 1`); // khỏi hiện màn cài đặt lần đầu
    }
    if (!(await has(serial, s.id, pkg))) {
      const out = await sh(serial, `pm install-existing --user ${s.id} ${pkg}`, 60000);
      if (!(await has(serial, s.id, pkg))) { err = `Bản sao ${n}: cài app lỗi (${lastLine(out).slice(0, 120)})`; break; }
    }
    done++;
  }
  return { ok: done > 0, out: [done && `${done} bản sao đã sẵn`, err].filter(Boolean).join(' · ') };
}

async function remove(serial, n) {
  const s = (await slots(serial)).find((x) => x.n === n);
  if (!s) return { ok: false, out: 'Không thấy bản sao này.' };
  if (!s.profile && (await currentUser(serial)) === s.id) await switchTo(serial, 0);
  const out = await sh(serial, `pm remove-user ${s.id}`, 60000);
  return /success/i.test(out) ? { ok: true, out: `Đã xoá bản sao ${n}` } : { ok: false, out: `Xoá lỗi: ${lastLine(out).slice(0, 120)}` };
}

async function wipe(serial, n, pkg) {
  const s = (await slots(serial)).find((x) => x.n === n);
  if (!s || !(await has(serial, s.id, pkg))) return { ok: false, out: 'Không thấy bản sao này.' };
  const out = await sh(serial, `pm clear --user ${s.id} ${pkg}`);
  return /success/i.test(out) ? { ok: true, out: `Bản sao ${n} đã về như mới cài` } : { ok: false, out: `Xoá dữ liệu lỗi: ${lastLine(out).slice(0, 120)}` };
}

// API: GET ?serials=a,b · POST {action: add|del|wipe, serials, package, count, n}
let busy = false;
export async function api(method, query, body, running) {
  const b = body || {};
  const serials = [].concat(method === 'POST' ? b.serials || [] : (query.get('serials') || '').split(',')).filter(Boolean).slice(0, 20);
  if (!serials.length || !serials.every((s) => typeof s === 'string' && SERIAL_RE.test(s))) return { s: 400, b: { error: 'serial không hợp lệ' } };
  if (method !== 'POST') return { s: 200, b: await Promise.all(serials.map(async (serial) => ({ serial, clones: await list(serial) }))) };
  const n = Math.trunc(+(b.action === 'add' ? b.count : b.n));
  if (!['add', 'del', 'wipe'].includes(b.action) || !(n >= 1 && n <= (b.action === 'add' ? MAX : 99))) return { s: 400, b: { error: 'yêu cầu không hợp lệ' } };
  if (b.action !== 'del' && !PKG_RE.test(String(b.package || ''))) return { s: 400, b: { error: 'tên gói không hợp lệ' } };
  if (running || busy) return { s: 409, b: { error: 'Đang bận chạy test hoặc nhân bản, đợi xong rồi thử lại.' } };
  busy = true;
  try {
    const results = await Promise.all(serials.map(async (serial) => ({ serial, ...(await (b.action === 'add' ? add(serial, b.package, n) : b.action === 'del' ? remove(serial, n) : wipe(serial, n, b.package))) })));
    return { s: 200, b: { ok: results.every((r) => r.ok), results } };
  } finally { busy = false; }
}

// Thêm case cho từng bản sao, và tách tên khi nhiều máy trùng model (kẻo ảnh, kết quả đè nhau).
export async function plan(suite, clones) {
  const count = {};
  for (const c of suite.cases) count[c.name] = (count[c.name] || 0) + 1;
  const cases = [];
  for (const c of suite.cases) {
    const base = count[c.name] > 1 ? { ...c, name: `${c.name} (${c.serial})` } : c;
    cases.push(base);
    if (!clones || !c.serial) continue;
    for (const s of await list(c.serial)) if (s.apps.includes(c.package)) cases.push({ ...base, name: `${base.name} · bản sao ${s.n}`, clone: s.n });
  }
  return { ...suite, cases };
}

// Mỗi máy một làn chạy song song; trong một máy thì lần lượt, vì chỉ có một màn hình.
export function lanes(cases) {
  const groups = [];
  for (const c of cases) {
    const last = groups[groups.length - 1];
    if (c.type !== 'android' || !c.serial) groups.push(new Map([['', [c]]]));
    else if (!last || last.has('')) groups.push(new Map([[c.serial, [c]]]));
    else last.set(c.serial, [...(last.get(c.serial) || []), c]);
  }
  return groups.map((g) => [...g.values()]);
}

const currentUser = async (serial) => parseInt(await sh(serial, 'am get-current-user'), 10);
async function switchTo(serial, id) {
  await sh(serial, `am switch-user ${id}`, 60000);
  return until(async () => (await currentUser(serial)) === id, 60000);
}

// Chạy bộ test có sẵn bên trong bản sao: chuyển sang người dùng đó, sửa lệnh cho đúng người dùng, xong trả máy về chỗ cũ.
export async function inClone(serial, c, env, onStep, run) {
  const t0 = Date.now(), n = +c.clone, pkg = c.package;
  const step = (ok, info) => { const s = { name: 'bản sao', ok, info, ms: Date.now() - t0 }; onStep(s); return s; };
  const fail = (info) => ({ steps: [step(false, info)], status: 'fail', error: info, package: pkg });
  if (!(await devices()).some((d) => d.serial === serial && d.state === 'device')) return fail('chưa nối điện thoại');
  const s = (await slots(serial)).find((x) => x.n === n);
  if (!s || !(await has(serial, s.id, pkg))) return fail(`chưa có bản sao ${n} của app này, vào tab App bấm Nhân bản`);
  const home = await currentUser(serial);
  if (Number.isNaN(home)) return fail('không đọc được người dùng hiện tại của máy');
  try {
    await sh(serial, 'input keyevent KEYCODE_WAKEUP');
    if (s.profile) await sh(serial, `am start-user ${s.id}`, 60000);
    else if (!(await switchTo(serial, s.id))) return fail(`không chuyển được sang bản sao ${n}`);
    if (!(await until(async () => /RUNNING_UNLOCKED/.test(await sh(serial, `am get-started-user-state ${s.id}`)), 60000))) return fail(`bản sao ${n} chưa mở khoá xong`);
    await sh(serial, 'wm dismiss-keyguard');
    await sh(serial, `am force-stop ${pkg}`); // tắt app ở mọi người dùng, để chỉ đo đúng bản này
    await wait(process.env.TH_CLONE_WAIT_MS ? +process.env.TH_CLONE_WAIT_MS : 3000);
    const first = step(true, `bản ${n} · dữ liệu riêng${s.profile ? ' · hồ sơ công việc' : ''}`);
    const r = await run({ ...env, sh: (cmd, timeout) => shIn(env.sh, s, pkg, cmd.trim(), timeout) });
    return { ...r, steps: [first, ...(r.steps || [])] };
  } finally {
    await sh(serial, `am force-stop --user ${s.id} ${pkg}`);
    if (!s.profile) { if (home !== s.id) await switchTo(serial, home); await sh(serial, `am stop-user ${s.id}`, 60000); }
  }
}

async function shIn(raw, s, pkg, cmd, timeout) {
  const u = `--user ${s.id}`;
  if (cmd === `pidof ${pkg}`) { // pidof trả tiến trình của mọi người dùng, nên lọc theo chủ tiến trình (u10_a123)
    return (await raw('ps -A -o USER,PID,NAME', timeout)).split('\n').map((x) => x.trim().split(/\s+/)).filter(([o, , name]) => o.startsWith(`u${s.id}_`) && name === pkg).map((x) => x[1]).join(' ');
  }
  if (s.profile && cmd.startsWith('monkey ')) return taps(raw, Math.min(+(cmd.match(/-v (\d+)$/) || [])[1] || 50, 200)); // monkey chỉ mở được bản chính
  const out = cmd
    .replace(/^(pm path|am force-stop|am start|cmd package resolve-activity) /, `$1 ${u} `)
    .replace(/\/sdcard\//g, '/data/local/tmp/');
  return raw(s.profile ? out : out.replace(/^(settings (?:get|put)) system /, `$1 ${u} system `), timeout);
}

async function taps(raw, count) {
  const [, w, h] = ((await raw('wm size')).match(/(\d+)x(\d+)\s*$/) || [0, 1080, 1920]).map(Number);
  const r = (max) => Math.round(max * (0.1 + Math.random() * 0.8));
  for (let i = 0; i < count; i++) await raw(`input tap ${r(w)} ${r(h)}`);
  return `Events injected: ${count}`;
}
