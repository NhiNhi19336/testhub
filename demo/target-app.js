// A tiny demo "app under test" so TestHub has something real to drive locally.
import http from 'node:http';
const PORT = process.env.DEMO_PORT || 4399;
const page = `<!doctype html><meta charset=utf-8><title>Demo Shop</title>
<body style="font:16px system-ui;max-width:420px;margin:40px auto">
<h1>Demo Shop</h1>
<div id=login>
  <input id=user placeholder=user><br><br>
  <input id=pass placeholder=pass type=password><br><br>
  <button id=submit>Đăng nhập</button>
</div>
<div id=dashboard style="display:none"><h2 id=welcome></h2><p>Bảng điều khiển demo.</p></div>
<script>
submit.onclick=()=>{ if(user.value&&pass.value){ login.style.display='none';
  dashboard.style.display='block'; welcome.textContent='Welcome '+user.value; } };
</script>`;
http.createServer((req, res) => {
  if (req.url === '/api/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ status: 'ok', uptime: process.uptime() })); }
  if (req.url === '/api/products') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ count: 3, items: [{ id: 1, name: 'Áo' }, { id: 2, name: 'Quần' }, { id: 3, name: 'Giày' }] })); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(page);
}).listen(PORT, () => console.log('demo app on http://localhost:' + PORT));
