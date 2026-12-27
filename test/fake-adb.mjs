#!/usr/bin/env node
// adb giả cho npm test: 2 máy ảo + 1 máy không cho tạo người dùng phụ. Trạng thái nằm trong file FAKE_ADB_STATE.
// Lệnh lạ, hoặc chạm vào người dùng không tồn tại, đều trả lỗi để test bắt được lệnh viết sai.
import fs from 'node:fs';
const S = process.env.FAKE_ADB_STATE;
const PKG = 'com.a.b', NEW = () => ({ cur: 0, next: 10, ui: 0, users: { 0: { name: 'Chu', flags: '4c13', run: 1, apps: { [PKG]: 'goc' }, set: {} } } });
const load = () => { try { return JSON.parse(fs.readFileSync(S, 'utf8')); } catch { return {}; } };
const all = process.argv.slice(2);
const serial = all[0] === '-s' ? all.splice(0, 2)[1] : '';
const put = (s) => { process.stdout.write(s); };
fs.appendFileSync(S + '.log', JSON.stringify({ t: Date.now(), serial, cmd: all.join(' ') }) + '\n');
if (all[0] === 'version') { put('Android Debug Bridge version 1.0.41\n'); process.exit(0); }
if (all[0] === 'devices') { put('List of devices attached\nemulator-5554 device product:sdk model:sdk_gphone64 device:emu\nemulator-5556 device product:sdk model:sdk_gphone64 device:emu\nR58M1 device product:a32 model:SM_A325F device:a32\n'); process.exit(0); }
const file = `${S}.${serial}`;
const st = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : NEW();
const save = () => fs.writeFileSync(file, JSON.stringify(st));
const die = (m) => { process.stderr.write(m + '\n'); process.exit(255); };
const cmd = all.slice(1).join(' ');
if (all[0] === 'exec-out') { if (cmd.startsWith('screencap')) { process.stdout.write(Buffer.concat([Buffer.from([137, 80, 78, 71]), Buffer.alloc(200)])); process.exit(0); } die('?'); }
await new Promise((r) => setTimeout(r, 5));
let m;
const U = (id) => st.users[id === 'current' ? st.cur : id] || die(`Error: user ${id} doesn't exist`);
const is = (re) => (m = cmd.match(re));
const phone = serial === 'R58M1';
if (is(/^pm list users$/)) put('Users:\n' + Object.entries(st.users).map(([i, u]) => `\tUserInfo{${i}:${u.name}:${u.flags}}${u.run ? ' running' : ''}\n`).join(''));
else if (is(/^pm create-user (--profileOf 0 --managed )?(\S+)$/)) {
  if (!m[1] && (phone || Object.values(st.users).filter((u) => u.flags !== '1030').length >= 4)) die("Error: couldn't create User.");
  if (m[1] && Object.values(st.users).some((u) => u.flags === '1030')) die("Error: couldn't create User.");
  st.users[st.next] = { name: m[2], flags: m[1] ? '1030' : '410', run: 0, apps: {}, set: {} }; put(`Success: created user id ${st.next++}\n`); save();
} else if (is(/^pm remove-user (\d+)$/)) { U(m[1]); if (+m[1] === st.cur || m[1] === '0') die("Error: couldn't remove user"); delete st.users[m[1]]; put('Success: removed user\n'); save(); }
else if (is(/^pm list packages -3(?: --user (\d+))?$/)) put(Object.keys(U(m[1] || 0).apps).map((p) => `package:${p}\n`).join(''));
else if (is(/^(?:cmd package|pm) install-existing --user (\d+) (\S+)$/)) { const u = U(m[1]); if (!st.users[0].apps[m[2]]) die('NameNotFoundException'); u.apps[m[2]] ||= `moi-${m[1]}`; put(`Package ${m[2]} installed for user: ${m[1]}\n`); save(); }
else if (is(/^pm path (?:--user (\d+) )?(\S+)$/)) { if (U(m[1] || 0).apps[m[2]]) put('package:/data/app/x/base.apk\n'); else process.exit(1); }
else if (is(/^pm clear --user (\d+) (\S+)$/)) { U(m[1]).apps[m[2]] = 'da-xoa'; put('Success\n'); save(); }
else if (is(/^am get-current-user$/)) put(`${st.cur}\n`);
else if (is(/^am switch-user (\d+)$/)) { if (U(m[1]).flags === '1030') die('Error: cannot switch to profile'); st.cur = +m[1]; st.users[m[1]].run = 1; save(); }
else if (is(/^am start-user (\d+)$/)) { U(m[1]).run = 1; put('Success: user started\n'); save(); }
else if (is(/^am stop-user (\d+)$/)) { if (+m[1] === st.cur) die("Can't stop current user"); U(m[1]).run = 0; save(); }
else if (is(/^am get-started-user-state (\d+)$/)) put(U(m[1]).run ? 'RUNNING_UNLOCKED\n' : `User is not started: ${m[1]}\n`);
else if (is(/^settings get (?:--user (\d+) )?(\S+) (\S+)$/)) put((U(m[1] || st.cur).set[m[3]] ?? 'null') + '\n');
else if (is(/^settings put (?:--user (\d+) )?(\S+) (\S+) (\S+)$/)) { U(m[1] || st.cur).set[m[3]] = m[4]; save(); }
else if (is(/^cmd package resolve-activity (?:--user (\d+) )?--brief -c \S+ (\S+)$/)) { if (U(m[1] || 0).apps[m[2]]) put(`priority=0\n${m[2]}/.Main\n`); else put('No activity found\n'); }
else if (is(/^am force-stop (?:--user (\d+) )?(\S+)$/)) { for (const [i, u] of Object.entries(st.users)) if (!m[1] || m[1] === i) delete u.pid; save(); }
else if (is(/^am start (?:--user (\d+) )?-W -n (\S+)\/\S+$/)) {
  const id = +(m[1] ?? st.cur), u = U(id);
  if (!u.run || !u.apps[m[2]] || (id !== st.cur && u.flags !== '1030')) die('Error: Activity not started');
  u.pid = 4000 + id; put('Status: ok\nLaunchState: COLD\nTotalTime: 500\nWaitTime: 510\nComplete\n'); save();
} else if (is(/^pidof (\S+)$/)) { const p = Object.values(st.users).map((u) => u.pid).filter(Boolean); if (p.length) put(p.join(' ') + '\n'); else process.exit(1); }
else if (is(/^ps -A -o USER,PID,NAME$/)) put('USER PID NAME\nroot 1 init\n' + Object.entries(st.users).filter(([, u]) => u.pid).map(([i, u]) => `u${i}_a123 ${u.pid} ${PKG}\n`).join(''));
else if (is(/^dumpsys package /)) put('versionName=1.0\nversionCode=3 minSdk=24 targetSdk=36\n');
else if (is(/^dumpsys meminfo /)) put('TOTAL PSS: 50000 TOTAL RSS: 60000\n');
else if (is(/^uiautomator dump (\S+)$/)) { st.ui++; st.uiFile = m[1]; save(); put('UI hierchary dumped\n'); }
else if (is(/^cat (\S+ui\S*\.xml)$/)) { if (m[1] !== st.uiFile) die('No such file'); put(`<?xml version='1.0'?><hierarchy rotation="0"><node index="0" text="Xin chao ${st.ui % 3}" resource-id="a" class="android.widget.Button" package="${PKG}" content-desc="" clickable="true" enabled="true" bounds="[10,100][500,700]" /></hierarchy>`); }
else if (is(/^wm size$/)) put('Physical size: 1080x2400\n');
else if (is(/^(input (tap \d+ \d+|keyevent \S+|text \S+|swipe [\d ]+)|logcat .*|stat .*|wm dismiss-keyguard|rm -f .*)$/)) put('');
else if (is(/^monkey -p (\S+) .*-v \d+$/)) { if (st.users[st.cur].apps[m[1]]) put('Events injected: 50\n'); else die('** No activities found to run, monkey aborted.'); }
else { fs.appendFileSync(S + '.la', `${cmd}\n`); die(`adb giả không hiểu: ${cmd}`); }
