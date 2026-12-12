// Báo cáo dự phòng viết bằng Node: dùng khi không chạy được py/th_report.pyc
// (máy không có Python, hoặc Python khác bản đã dùng để build .pyc).
// Ra cùng 2 file như bản Python: report.html + report.junit.xml.
import fs from 'node:fs';
import path from 'node:path';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const COLOR = { pass: '#1f9d55', fail: '#d64545', skip: '#9a6700' };

export function buildReport(run, dir) {
  const cases = run.cases || [];
  const total = cases.length;
  const pass = cases.filter((c) => c.status === 'pass').length;
  const fail = cases.filter((c) => c.status === 'fail').length;
  const skip = total - pass - fail;
  const ms = cases.reduce((t, c) => t + (c.ms || 0), 0);
  const rate = total ? Math.round((pass / total) * 1000) / 10 : 0;
  const suite = run.suite || 'suite';

  const card = (c) => {
    const st = c.status === 'pass' || c.status === 'fail' ? c.status : 'skip';
    const steps = (c.steps || []).map((s) => `<li>${s.ok ? '✅' : '❌'} <b>${esc(s.name)}</b> <span style="color:#667">${esc(s.info)}</span> <span style="color:#99a">${esc(s.ms || 0)}ms</span></li>`).join('');
    return `<div style="border:1px solid #e3e3ea;border-radius:12px;padding:14px;margin:10px 0"><div style="display:flex;justify-content:space-between;align-items:center"><div><b>${esc(c.name)}</b> <span style="color:#889;font-size:12px">${esc(c.type || '')} · ${esc(c.target || '')}</span></div><div><span style="background:${COLOR[st]};color:#fff;padding:2px 8px;border-radius:6px;font-size:12px">${st.toUpperCase()}</span> <span style="color:#99a">${esc(c.ms || 0)}ms</span></div></div><ul style="margin:8px 0 0;padding-left:18px;line-height:1.7">${steps}</ul>${c.error ? `<div style="color:#d64545;margin-top:6px">${esc(c.error)}</div>` : ''}</div>`;
  };

  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TestHub · ${esc(suite)}</title>
<style>body{font:15px/1.5 system-ui,Segoe UI,Roboto,sans-serif;max-width:860px;margin:0 auto;padding:24px;color:#1b1b22;background:#fafafb}
h1{font-size:20px;margin:0 0 4px}.kpi{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}
.kpi div{flex:1;min-width:120px;border:1px solid #e3e3ea;border-radius:12px;padding:12px;text-align:center;background:#fff}
.kpi b{display:block;font-size:24px}</style></head><body>
<h1>TestHub report · ${esc(suite)}</h1>
<div style="color:#889;font-size:13px">generated ${esc(new Date().toISOString())} · started ${esc(run.startedAt)}</div>
<div class="kpi">
<div><b>${total}</b>total</div>
<div style="color:#1f9d55"><b>${pass}</b>pass</div>
<div style="color:#d64545"><b>${fail}</b>fail</div>
<div style="color:#9a6700"><b>${skip}</b>skip</div>
<div><b>${rate}%</b>rate</div>
<div><b>${ms}</b>ms</div></div>
${cases.map(card).join('')}
<div style="color:#aab;font-size:12px;margin-top:20px">TestHub · functional QA runner</div>
</body></html>
`;

  const junit = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="${esc(suite)}" tests="${total}" failures="${fail}" skipped="${skip}" time="${(ms / 1000).toFixed(3)}">
${cases.map((c) => `    <testcase classname="${esc(c.type || 'case')}" name="${esc(c.name)}" time="${((c.ms || 0) / 1000).toFixed(3)}">${c.status === 'fail' ? `<failure message="${esc(c.error)}"></failure>` : c.status === 'pass' ? '' : '<skipped/>'}</testcase>`).join('\n')}
</testsuite>
`;

  fs.mkdirSync(dir, { recursive: true });
  const htmlPath = path.join(dir, 'report.html');
  const junitPath = path.join(dir, 'report.junit.xml');
  fs.writeFileSync(htmlPath, html);
  fs.writeFileSync(junitPath, junit);
  return { suite, total, pass, fail, skip, ms, rate, html: htmlPath, junit: junitPath };
}
