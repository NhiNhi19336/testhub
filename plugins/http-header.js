// Plugin mẫu — loại test "header": gọi URL, assert header phản hồi.
// Dùng trong YAML:
//   - name: Có HSTS
//     type: header
//     request: { url: "https://app.com", method: GET }
//     assert:
//       - { name: strict-transport-security, contains: max-age }
//       - { name: content-type, contains: text/html }
export const type = 'header';

export async function run(kase, emit) {
  const steps = [];
  const push = (s) => { steps.push(s); emit('step', s); };
  const req = kase.request || { url: kase.target };
  const t0 = Date.now();
  let res;
  try {
    res = await fetch(req.url, { method: req.method || 'GET', headers: req.headers || {} });
    push({ name: `${req.method || 'GET'} ${req.url}`, ok: true, info: `HTTP ${res.status} · ${Date.now() - t0}ms`, ms: Date.now() - t0 });
  } catch (e) {
    push({ name: 'request', ok: false, info: e.message, ms: Date.now() - t0 });
    return { steps, status: 'fail', error: e.message };
  }
  for (const a of kase.assert || []) {
    const v = res.headers.get(a.name) || '';
    const ok = a.contains != null ? v.includes(a.contains) : a.equals != null ? v === a.equals : !!v;
    push({ name: 'header', ok, info: `${a.name}: ${v || '(trống)'}`, ms: 0 });
    if (!ok) return { steps, status: 'fail', error: `header ${a.name} không khớp` };
  }
  return { steps, status: 'pass' };
}
