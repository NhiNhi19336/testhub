// Khung "Nhân bản app" ở tab App. Chọn app và máy ở khung có sẵn, khung này chỉ thêm, xoá bản sao và bật test cả bản sao.
(() => {
  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const picked = () => ({ pkg: $('#a-grid .tile.on')?.dataset.pkg || '', serials: [...document.querySelectorAll('input[name=adev]:checked')].map((i) => i.value) });
  const rawFetch = window.fetch.bind(window);
  const call = async (url, body) => {
    const r = await rawFetch(url, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
    return d;
  };
  let seen = '', busy = false;

  // Nút Test có sẵn gửi thêm "clones" khi ô "Test luôn các bản sao" đang tick.
  window.fetch = (url, opt) => {
    if (opt?.method === 'POST' && String(url).endsWith('/api/android/test') && $('#c-run').checked) opt = { ...opt, body: JSON.stringify({ ...JSON.parse(opt.body), clones: true }) };
    return rawFetch(url, opt);
  };

  async function refresh() {
    const { pkg, serials } = picked(), key = `${pkg}|${serials}`;
    seen = key;
    $('#c-add').disabled = busy || !pkg || !serials.length;
    if (!pkg || !serials.length) return $('#c-list').replaceChildren(el('p', { className: 'hint', textContent: 'Chọn máy và app trước.' }));
    let data;
    try { data = await call(`/api/android/clones?serials=${encodeURIComponent(serials)}`); } catch (e) { $('#c-msg').textContent = e.message; return; }
    if (seen !== key) return;
    const rows = data.flatMap(({ serial, clones }) => clones.map((c) => {
      const mine = c.apps.includes(pkg), others = c.apps.filter((a) => a !== pkg);
      const btn = (text, action, ask) => el('button', { type: 'button', className: 'lghost sm', textContent: text, disabled: busy, onclick: () => confirm(ask) && act({ action, serials: [serial], package: pkg, n: c.n }) });
      return el('div', { className: 'citem' },
        el('span', { className: 'nm' }, `Bản sao ${c.n}`, el('span', { className: 'tg', textContent: `${serial}${mine ? '' : ' · chưa có app này'}${c.profile ? ' · hồ sơ công việc' : ''}` })),
        ...(mine ? [btn('Làm mới', 'wipe', `Xoá dữ liệu của app trong bản sao ${c.n}? App về như mới cài, bản chính không đổi.`)] : []),
        btn('Xoá', 'del', `Xoá hẳn bản sao ${c.n} trên ${serial}?${others.length ? ` Trong đó còn: ${others.join(', ')}.` : ''} Bản chính không đổi.`));
    }));
    $('#c-list').replaceChildren(...(rows.length ? rows : [el('p', { className: 'hint', textContent: 'Chưa có bản sao nào.' })]));
  }

  async function act(body) {
    busy = true; $('#c-add').disabled = true; $('#c-msg').textContent = 'Đang làm…';
    try { $('#c-msg').textContent = (await call('/api/android/clones', body)).results.map((r) => `${r.serial}: ${r.out}`).join(' · '); } catch (e) { $('#c-msg').textContent = e.message; }
    busy = false; await refresh();
  }

  $('#c-add').onclick = () => { const { pkg, serials } = picked(); act({ action: 'add', serials, package: pkg, count: +$('#c-n').value }); };
  const check = () => { const { pkg, serials } = picked(); if (!busy && !$('#p-app').hidden && `${pkg}|${serials}` !== seen) refresh(); };
  for (const id of ['#a-dev', '#a-grid', '#p-app']) new MutationObserver(check).observe($(id), { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  $('#a-dev').addEventListener('change', check);
})();
