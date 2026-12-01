#!/usr/bin/env node
// TestHub-Server — bấm đúp là chạy (Windows: TestHub-Server.bat · Mac: TestHub-Server.command · Linux: TestHub-Server.sh)
// Lần đầu tự cài thư viện + trình duyệt test + cloudflared. Mỗi lần: bật engine, mở đường hầm HTTPS,
// in link + mật khẩu + mã QR để điện thoại vào. Đóng cửa sổ = tắt server.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import readline from 'node:readline/promises';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const WIN = process.platform === 'win32';
const PORT = Number(process.env.PORT || 4300);
const say = (m) => console.log(m);
let stopping = false;
const children = [];
const die = (m) => { console.error(`\n✗ ${m}\n`); stop(1); };
function stop(code = 0) { stopping = true; for (const c of children) try { c.kill(); } catch {} process.exit(code); }
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
const run = (cmd, args) => spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', shell: WIN });
const waitPort = (port, ms) => new Promise((ok) => {
  const end = Date.now() + ms;
  const t = () => { const s = net.connect(port, '127.0.0.1'); s.once('connect', () => { s.destroy(); ok(true); }); s.once('error', () => { s.destroy(); Date.now() > end ? ok(false) : setTimeout(t, 200); }); };
  t();
});

say('\n  TestHub-Server\n');

// 0) Node
if (+process.versions.node.split('.')[0] < 20) die(`Cần Node.js 22 trở lên (máy đang có ${process.versions.node}). Tải tại https://nodejs.org`);

// 1) thư viện
if (!fs.existsSync(path.join(ROOT, 'node_modules/js-yaml'))) {
  say('• Lần đầu: cài thư viện (1–3 phút)…');
  if (run('npm', ['install', '--omit=dev', '--no-audit', '--no-fund']).status !== 0) die('Cài thư viện lỗi. Kiểm tra mạng rồi chạy lại.');
}

// 2) trình duyệt test (bỏ qua nếu đã trỏ TH_CHROME)
const { chromium } = await import('playwright');
if (!process.env.TH_CHROME && !fs.existsSync(chromium.executablePath())) {
  say('• Lần đầu: tải trình duyệt test Chromium (~150MB)…');
  if (run('npx', ['playwright', 'install', 'chromium']).status !== 0) die('Tải Chromium lỗi. Chạy lại khi mạng ổn.');
  if (process.platform === 'linux') say('  (Linux: nếu test web báo thiếu thư viện hệ thống, chạy 1 lần: sudo npx playwright install-deps chromium)');
}

// 3) mật khẩu: tạo 1 lần, lưu cạnh app, lần sau dùng lại
const PF = path.join(ROOT, 'mat-khau.txt');
let pass = process.env.TESTHUB_TOKEN || (fs.existsSync(PF) ? fs.readFileSync(PF, 'utf8').trim() : '');
if (!pass) { pass = crypto.randomBytes(9).toString('base64url'); fs.writeFileSync(PF, pass + '\n'); }

// 3b) adb (Android platform-tools của Google) — cho tab 📱 App. Hỏi 1 lần.
const ADB = path.join(ROOT, 'bin', 'platform-tools', 'adb' + (WIN ? '.exe' : ''));
const NO_ADB = path.join(ROOT, '.khong-tai-adb');
const hasAdb = fs.existsSync(ADB) || spawnSync('adb', ['version'], { stdio: 'ignore', shell: WIN }).status === 0;
if (!hasAdb && !fs.existsSync(NO_ADB) && process.stdin.isTTY) {
  say('\n• Test app trên điện thoại (tab 📱 App) cần adb — công cụ chính thức của Google (~10MB).');
  say('  Điều khoản: https://developer.android.com/tools/releases/platform-tools');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ans = await rl.question('  Tải và đồng ý điều khoản? [Enter = Có · n = Không]: ');
  rl.close();
  if (/^\s*n/i.test(ans)) { fs.writeFileSync(NO_ADB, 'đã chọn không tải adb — xoá file này để được hỏi lại\n'); }
  else {
    try {
      const os = WIN ? 'windows' : process.platform === 'darwin' ? 'darwin' : 'linux';
      const r = await fetch(`https://dl.google.com/android/repository/platform-tools-latest-${os}.zip`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const zip = path.join(ROOT, 'bin', 'platform-tools.zip');
      fs.mkdirSync(path.dirname(zip), { recursive: true });
      fs.writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
      const dest = path.join(ROOT, 'bin');
      const tries = WIN ? [['powershell', ['-NoProfile', '-Command', `Expand-Archive -Force -LiteralPath '${zip}' -DestinationPath '${dest}'`]], ['tar', ['-xf', zip, '-C', dest]]]
        : [['unzip', ['-qo', zip, '-d', dest]], ['python3', ['-m', 'zipfile', '-e', zip, dest]], ['tar', ['-xf', zip, '-C', dest]]];
      if (!tries.some(([c, a]) => { try { return spawnSync(c, a, { stdio: 'ignore' }).status === 0 && fs.existsSync(ADB); } catch { return false; } })) throw new Error('không giải nén được');
      fs.rmSync(zip, { force: true });
      if (!WIN) fs.chmodSync(ADB, 0o755);
      say('  ✓ đã có adb');
    } catch (e) { say(`  ✗ tải adb lỗi (${e.message}) — tab App chưa dùng được, bấm lại TestHub-Server để thử lại.`); }
  }
}

// 4) engine — chỉ nghe localhost; ra ngoài qua đường hầm HTTPS
const engine = spawn(process.execPath, ['src/server.js'], {
  cwd: ROOT, stdio: ['ignore', 'inherit', 'inherit'],
  env: { ...process.env, TESTHUB_TOKEN: pass, PORT: String(PORT), HOST: '127.0.0.1', NODE_NO_WARNINGS: '1' },
});
children.push(engine);
engine.on('exit', (c) => { if (!stopping) die(`Engine dừng (mã ${c}). Cổng ${PORT} có thể đang bị app khác dùng — đặt PORT=4400 rồi chạy lại.`); });
if (!(await waitPort(PORT, 20000))) die('Engine không khởi động được.');

// Chỉ dùng trên máy này (không mở ra Internet): TH_NO_TUNNEL=1
if (process.env.TH_NO_TUNNEL) {
  say(`\n  TestHub đang chạy ✓ (chỉ trên máy này)\n  Mở: http://localhost:${PORT}/#k=${encodeURIComponent(pass)}\n  Mật khẩu: ${pass}\n  Đóng cửa sổ này là tắt server.\n`);
  await new Promise(() => {});
}

// 5) cloudflared (đường hầm HTTPS miễn phí, không cần tài khoản)
async function cloudflared() {
  if (spawnSync('cloudflared', ['--version'], { stdio: 'ignore', shell: WIN }).status === 0) return 'cloudflared';
  const bin = path.join(ROOT, 'bin', 'cloudflared' + (WIN ? '.exe' : ''));
  if (fs.existsSync(bin)) return bin;
  const arch = { x64: 'amd64', arm64: 'arm64', ia32: '386', arm: 'arm' }[process.arch] || 'amd64';
  const name = WIN ? `cloudflared-windows-${arch === 'arm64' ? 'amd64' : arch}.exe`
    : process.platform === 'darwin' ? `cloudflared-darwin-${arch}.tgz` : `cloudflared-linux-${arch}`;
  say('• Lần đầu: tải cloudflared…');
  const r = await fetch(`https://github.com/cloudflare/cloudflared/releases/latest/download/${name}`);
  if (!r.ok) throw new Error(`tải cloudflared lỗi HTTP ${r.status}`);
  fs.mkdirSync(path.dirname(bin), { recursive: true });
  const buf = Buffer.from(await r.arrayBuffer());
  if (name.endsWith('.tgz')) { const t = bin + '.tgz'; fs.writeFileSync(t, buf); execFileSync('tar', ['xzf', t, '-C', path.dirname(bin)]); fs.rmSync(t); }
  else fs.writeFileSync(bin, buf);
  fs.chmodSync(bin, 0o755);
  return bin;
}
let CF;
try { CF = await cloudflared(); } catch (e) { die(`Không lấy được cloudflared (${e.message}). Cài tay: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/`); }

const qrcode = (await import('qrcode-terminal')).default;
const tunnel = spawn(CF, ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${PORT}`], { stdio: ['ignore', 'pipe', 'pipe'] });
children.push(tunnel);
let url = '';
const show = () => {
  const link = `${url}/#k=${encodeURIComponent(pass)}`;
  fs.writeFileSync(path.join(ROOT, 'ket-noi.txt'), `Link:     ${url}\nMật khẩu: ${pass}\nLink nhanh (tự đăng nhập): ${link}\n`);
  say(`
  ┌──────────────────────────────────────────────────────────────
  │  TestHub đang chạy ✓
  │
  │  Link      ${url}
  │  Mật khẩu  ${pass}
  │
  │  Điện thoại: mở app TestHub → nhập Link + Mật khẩu
  │              (hoặc dán nguyên "link nhanh" vào ô server)
  │  Quét QR bên dưới bằng camera → vào thẳng bản web
  │  Trên máy này: http://localhost:${PORT}/#k=${encodeURIComponent(pass)}
  │
  │  Link đổi mỗi lần bật lại. Giữ cửa sổ này mở — đóng là tắt server.
  └──────────────────────────────────────────────────────────────
  Link nhanh: ${link}
`);
  qrcode.generate(link, { small: true }, (q) => say(q));
};
const scan = (d) => { const m = String(d).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (m && !url) { url = m[0]; show(); } };
tunnel.stdout.on('data', scan);
tunnel.stderr.on('data', scan);
tunnel.on('exit', (c) => { if (!stopping) die(`Đường hầm HTTPS dừng (mã ${c}). Kiểm tra mạng rồi bấm chạy lại.`); });
say('• Đang mở đường hầm HTTPS…');
setTimeout(() => { if (!url) say('  …chưa có link sau 60 giây — kiểm tra mạng/tường lửa (cloudflared cần ra Internet).'); }, 60000);
