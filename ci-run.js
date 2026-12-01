#!/usr/bin/env node
// Chạy 1 suite cho CI. Thoát mã ≠ 0 khi có case lỗi.
//   node ci-run.js projects/demo-shop/suite.yaml
import { loadSuite, runSuite } from './src/orchestrator.js';

const p = process.argv[2];
if (!p) { console.error('dùng: node ci-run.js <đường-dẫn-suite.yaml>'); process.exit(2); }

const r = await runSuite(loadSuite(p), (t, d) => {
  if (t === 'case-end') console.log(`${d.status === 'pass' ? '✓' : d.status === 'fail' ? '✗' : '•'} ${d.name} (${d.ms}ms)`);
  if (t === 'run-end') console.log(`\n${d.pass}/${d.total} đạt · ${d.fail} lỗi · report: ${d.reportDir}`);
});
process.exit(r.run.cases.some((c) => c.status === 'fail') ? 1 : 0);
