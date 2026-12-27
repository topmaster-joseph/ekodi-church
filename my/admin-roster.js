// 마이페이지 「사이트관리」 › 예배위원(CHURCH-MEMBER-LINK-001, 2026-12-20; 18:51부터 명단은 「교인명부」 원장 기준).
// · 교인명부: 검색·등록·수정·합치기(중복 정리)·삭제. 헌금·출결 기록이 있는 교적은 삭제 대신 합치기로 정리한다.
// · 예배위원 명부: 다가오는 주일마다 역할별 담당자를 교인명부에서 골라 배정한다.
// 화면은 권한 있는 교회 담당자에게만 보이며, 실제 권한은 church-pastor-api가 다시 확인한다(열람·수정은 감사기록).
(() => {
  'use strict';
  const API = 'https://renzehysxirjilvdxacv.supabase.co/functions/v1/church-pastor-api';
  const KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const host = document.getElementById('adminRoster');
  const panel = document.getElementById('panel-admin');
  if (!host || !panel) return;
  const ROLES = ['예배안내', '예배인도', '대표기도', '말씀선포', '식사준비', '경배찬양'];
  const STATUS = { active: '등록', newcomer: '새가족', inactive: '비활동', transferred: '이명(전출)', deceased: '별세' };
  const BAPTISM = { none: '없음', infant: '유아세례', catechumen: '학습', confirmed: '입교', baptized: '세례' };
  const ERR = { MEMBER_HAS_RECORDS: '헌금·출결 기록이 있는 교적은 삭제할 수 없습니다. 중복이면 「합치기」로 정리해 주세요.', MERGE_TWO_ACCOUNTS: '서로 다른 로그인 계정에 연결된 두 교적은 합칠 수 없습니다.', ROLE_NOT_ALLOWED: '이 작업 권한이 없습니다.', NAME_REQUIRED: '이름을 입력해 주세요.', INVALID_DATE: '날짜 형식을 확인해 주세요.', INVALID_EMAIL: '이메일 형식을 확인해 주세요.' };
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = String(text); return n; };
  let members = [];

  async function token() {
    if (typeof window.ekodiChurchToken === 'function') { try { const t = await window.ekodiChurchToken(); if (t) return String(t); } catch {} }
    try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); const s = raw?.currentSession || raw?.session || raw; return String(s?.access_token || ''); } catch { return ''; }
  }
  async function api(query, method = 'GET', data) {
    const t = await token(); if (!t) throw Object.assign(new Error('AUTH_REQUIRED'), { status: 401 });
    const r = await fetch(API + '?' + query, { method, cache: 'no-store', headers: { authorization: 'Bearer ' + t, ...(data ? { 'content-type': 'application/json' } : {}) }, body: data ? JSON.stringify(data) : undefined });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(out.error || out.message || String(r.status)), { status: r.status });
    return out;
  }
  const msg = err => ERR[err.message] || ('처리하지 못했습니다. (' + err.message + ')');

  // ── 교인명부 ──────────────────────────────────────────────
  const roster = el('section', 'ar-section');
  const rosterHead = el('div', 'ar-head');
  rosterHead.append(el('h3', '', '교인명부'));
  const search = el('input', 'ar-search'); search.type = 'search'; search.placeholder = '이름·연락처·직분 검색';
  const add = el('button', 'ar-primary', '새 교인 등록'); add.type = 'button';
  rosterHead.append(search, add);
  const rosterFlash = el('p', 'ar-flash'); rosterFlash.setAttribute('role', 'status');
  const rosterEditor = el('div', 'ar-editor');
  const rosterList = el('div', 'ar-list');
  roster.append(rosterHead, rosterFlash, rosterEditor, rosterList);

  async function loadMembers() {
    members = await api('table=church_registry&limit=1000');
    renderMembers();
    renderCommitteeOptions();
  }
  function renderMembers() {
    const q = search.value.trim();
    const rows = members.filter(m => !q || [m.full_name, m.phone, m.church_office, m.household_name].some(v => String(v || '').includes(q)));
    const table = el('table', 'ar-table');
    const head = el('tr'); ['이름', '휴대폰', '상태', '직분', ''].forEach(h => head.append(el('th', '', h)));
    table.append(head);
    for (const m of rows) {
      const tr = el('tr');
      tr.append(el('td', '', m.full_name), el('td', '', m.phone || '-'), el('td', '', STATUS[m.status] || m.status), el('td', '', m.church_office || '-'));
      const act = el('td', 'ar-actions');
      const edit = el('button', '', '수정'); edit.type = 'button'; edit.onclick = () => openEditor(m.id);
      const merge = el('button', '', '합치기'); merge.type = 'button'; merge.onclick = () => openMerge(m);
      const del = el('button', 'ar-danger', '삭제'); del.type = 'button'; del.onclick = () => remove(m);
      act.append(edit, merge, del); tr.append(act); table.append(tr);
    }
    rosterList.replaceChildren(rows.length ? table : el('p', 'ar-empty', '등록된 교인이 없습니다.'));
  }
  search.oninput = renderMembers;

  function input(label, name, value, type = 'text', max = 120) {
    const w = el('label', 'ar-field'); w.append(el('span', '', label));
    const i = el('input'); i.name = name; i.type = type; i.value = value || ''; if (type === 'text') i.maxLength = max; w.append(i); return w;
  }
  function choose(label, name, value, map) {
    const w = el('label', 'ar-field'); w.append(el('span', '', label));
    const s = el('select'); s.name = name;
    for (const [v, t] of Object.entries(map)) { const o = el('option', '', t); o.value = v; if (v === (value ?? '')) o.selected = true; s.append(o); }
    w.append(s); return w;
  }
  async function openEditor(id) {
    let full = {};
    try { if (id) full = (await api('table=church_registry&id=' + encodeURIComponent(id))).member || {}; }
    catch (err) { rosterFlash.textContent = msg(err); return; }
    const f = el('form', 'ar-form');
    f.append(el('h4', '', id ? full.full_name + ' 교적 수정' : '새 교인 등록'));
    f.append(input('이름', 'full_name', full.full_name, 'text', 60), input('휴대폰', 'phone', full.phone, 'text', 20), input('이메일', 'email', full.email, 'email'),
      input('생년월일', 'birth_date', full.birth_date, 'date'), choose('성별', 'gender', full.gender || '', { '': '-', male: '남', female: '여' }),
      input('주소', 'address', full.address, 'text', 300), choose('교적 상태', 'status', full.status || 'newcomer', STATUS),
      input('직분', 'church_office', full.church_office, 'text', 40), input('세대명', 'household_name', full.household_name, 'text', 60),
      choose('세례', 'baptism_status', full.baptism_status || 'none', BAPTISM), input('세례일', 'baptism_date', full.baptism_date, 'date'),
      input('등록일', 'joined_on', full.joined_on, 'date'));
    const actions = el('div', 'ar-form-actions');
    const save = el('button', 'ar-primary', '저장'); save.type = 'submit';
    const close = el('button', '', '닫기'); close.type = 'button'; close.onclick = () => rosterEditor.replaceChildren();
    actions.append(save, close); f.append(actions);
    f.onsubmit = async e => {
      e.preventDefault();
      // 교적 저장은 전체 항목을 다시 쓰므로, 이 화면에 없는 항목(비고·이전교회 등)은 기존 값을 그대로 보낸다.
      const body = { ...full, ...Object.fromEntries(new FormData(f).entries()) };
      for (const k of ['id', 'created_at', 'updated_at']) delete body[k];
      try {
        await api('table=church_registry' + (id ? '&id=' + encodeURIComponent(id) : ''), id ? 'PATCH' : 'POST', body);
        rosterFlash.textContent = '저장했습니다.'; rosterEditor.replaceChildren(); await loadMembers();
      } catch (err) { rosterFlash.textContent = msg(err); }
    };
    rosterEditor.replaceChildren(f);
    f.scrollIntoView({ block: 'nearest' });
  }
  add.onclick = () => openEditor(null);

  function openMerge(source) {
    const f = el('form', 'ar-form');
    f.append(el('h4', '', source.full_name + ' 교적을 다른 교적으로 합치기'));
    f.append(el('p', 'ar-help', '이 교적의 헌금·출결·돌봄·모임 기록을 아래 교적으로 옮기고 이 교적은 지웁니다. 대상 교적에 비어 있는 항목만 이 교적 값으로 채웁니다.'));
    const s = el('select'); s.name = 'target';
    s.append(Object.assign(el('option', '', '합칠 대상 교적 선택'), { value: '' }));
    for (const m of members) if (m.id !== source.id) s.append(Object.assign(el('option', '', m.full_name + (m.phone ? ' · ' + m.phone : '') + ' · ' + (STATUS[m.status] || m.status)), { value: m.id }));
    const go = el('button', 'ar-primary', '합치기'); go.type = 'submit';
    const close = el('button', '', '닫기'); close.type = 'button'; close.onclick = () => rosterEditor.replaceChildren();
    const actions = el('div', 'ar-form-actions'); actions.append(go, close);
    f.append(s, actions);
    f.onsubmit = async e => {
      e.preventDefault();
      const target = members.find(m => m.id === s.value); if (!target) return;
      if (!confirm(source.full_name + ' 교적을 ' + target.full_name + ' 교적으로 합칠까요? 되돌릴 수 없습니다.')) return;
      try { const out = await api('table=church_registry&action=merge', 'POST', { source: source.id, target: target.id }); rosterFlash.textContent = '합쳤습니다. 옮긴 기록 ' + (out.moved || 0) + '건' + (out.dropped_duplicates ? ' · 중복 정리 ' + out.dropped_duplicates + '건' : '') + '.'; rosterEditor.replaceChildren(); await loadMembers(); }
      catch (err) { rosterFlash.textContent = msg(err); }
    };
    rosterEditor.replaceChildren(f);
  }
  async function remove(m) {
    if (!confirm(m.full_name + ' 교적을 삭제할까요? 헌금·출결 기록이 있으면 삭제되지 않습니다.')) return;
    try { await api('table=church_registry&id=' + encodeURIComponent(m.id), 'DELETE'); rosterFlash.textContent = '삭제했습니다.'; await loadMembers(); }
    catch (err) { rosterFlash.textContent = msg(err); }
  }

  // ── 예배위원 명부 ──────────────────────────────────────────
  const committee = el('section', 'ar-section');
  committee.append(el('h3', '', '예배위원'), el('p', 'ar-help', '주일마다 역할별 담당자를 「교인명부」(구글시트 원장) 명단에서 골라 배정합니다. 고르면 바로 저장되고, 준비된 주보의 예배위원표와 예배순서도 함께 바뀝니다.'));
  const comFlash = el('p', 'ar-flash'); comFlash.setAttribute('role', 'status');
  const comGrid = el('div', 'ar-committee');
  const comCheck = el('p', 'ar-help'); comCheck.setAttribute('role', 'status');
  committee.append(comFlash, comCheck, comGrid);
  let assigned = [];
  const kst = () => new Date(Date.now() + 9 * 3600e3);
  function sundays(n) {
    const d = kst(); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); // 이번 주 주일(오늘이 주일이면 오늘)
    const out = []; for (let i = 0; i < n; i++) { const x = new Date(d); x.setUTCDate(d.getUTCDate() + i * 7); out.push(x.toISOString().slice(0, 10)); }
    return out;
  }
  // 2026-12-20 18:51 소유자 지시: 예배위원은 사이트관리 「교인명부」 버튼의 명단(구글시트 원장)을 기준으로 고른다.
  const LEDGER = '/storage/api/control/storage/google/sheet-ledger/roster/ekodichurch';
  let ledgerNames = null;
  async function loadLedger() {
    try {
      const t = await token(); if (!t) return;
      const r = await fetch(LEDGER, { cache: 'no-store', headers: { authorization: 'Bearer ' + t } });
      if (!r.ok) return;
      const d = await r.json();
      const names = (d.rows || []).filter(x => !['이명', '별세'].includes(String(x.values?.['상태'] || '').trim()))
        .map(x => String(x.values?.['이름'] || '').trim()).filter(Boolean);
      ledgerNames = [...new Set(names)];
    } catch { ledgerNames = null; }
  }
  // 같은 이름의 교적이 하나뿐이면 연결해 둔다(헌금·출결과 같은 사람으로 묶기 위해). 아니면 이름만 저장.
  function linkedMember(name) {
    const hits = members.filter(m => m.full_name === name);
    return hits.length === 1 ? hits[0] : null;
  }
  async function loadCommittee() {
    await loadLedger();
    const days = sundays(6);
    assigned = await api('table=church_worship_committee&from=' + days[0] + '&to=' + days[days.length - 1]);
    await fillDefaults(days);
    renderCommittee(days);
    await checkBulletins(days);
  }
  // 2026-12-28 소유자 지시: 사이트관리 예배위원과 주보 예배위원표를 날짜별로 맞춘다.
  const MATERIALS = API.split('/functions/')[0] + '/rest/v1/church_worship_materials';
  const PUBLIC_KEY = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const mdOf = day => day.slice(5).replace('-', '/');
  async function materials(query, init = {}) {
    const t = await token(); if (!t) throw new Error('AUTH_REQUIRED');
    const r = await fetch(MATERIALS + '?service_type=eq.sunday&' + query, { cache: 'no-store', ...init, headers: { apikey: PUBLIC_KEY, authorization: 'Bearer ' + t, 'content-type': 'application/json', Prefer: 'return=representation' } });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }
  // 표의 한 칸을 바꾼 새 표. 그 날짜 칸이 없으면 뒤에 만든다. 바뀐 것이 없으면 null.
  function withName(table, day, role, name) {
    if (!Array.isArray(table) || table.length < 2 || !Array.isArray(table[0])) return null;
    const next = table.map(r => [...r]);
    const row = next.slice(1).find(r => String(r[0] || '').replace(/\s/g, '') === role); if (!row) return null;
    let col = next[0].findIndex(h => String(h || '').trim().split('/').map(v => v.padStart(2, '0')).join('/') === mdOf(day));
    if (col < 1) { col = next[0].length; next.forEach((r, i) => { r[col] = i ? '' : mdOf(day); }); }
    if (String(row[col] || '').trim() === name) return null;
    row[col] = name;
    return next;
  }
  // 준비된 주보 가운데 이 날짜가 표에 들어가는 주(그 주일부터 4주 뒤까지)에 새 이름을 넣는다.
  async function syncBulletins(changes) {
    if (!changes.length) return 0;
    const first = kst(); first.setUTCDate(first.getUTCDate() - first.getUTCDay());
    const last = changes.map(c => c.service_date).sort().pop();
    const list = await materials('select=service_date,bulletin&service_date=gte.' + first.toISOString().slice(0, 10) + '&service_date=lte.' + last);
    let n = 0;
    for (const item of list) {
      let table = item.bulletin?.committee, changed = false;
      for (const c of changes) {
        const gap = (Date.parse(c.service_date) - Date.parse(item.service_date)) / 864e5;
        if (gap < 0 || gap > 28) continue;
        const next = withName(table, c.service_date, c.role, c.person_name || '확인필요');
        if (next) { table = next; changed = true; }
      }
      if (!changed) continue;
      const at = new Date().toISOString();
      const bulletin = { ...item.bulletin, committee: table, _pendingOriginal: { at, from: 'committee' } };
      delete bulletin._sync;
      const prayer = changes.find(c => c.service_date === item.service_date && c.role === '대표기도');
      if (prayer) bulletin.prayer = prayer.person_name || '';
      const out = await materials('service_date=eq.' + item.service_date, { method: 'PATCH', body: JSON.stringify({ bulletin, updated_at: at }) });
      if (!out.length) throw new Error('403');
      n++;
    }
    return n;
  }
  // 날짜별 대조: 주보 표에 이미 있는 칸만 비교해 다른 곳을 알려 주고, 버튼으로 사이트관리 기준에 맞춘다.
  async function checkBulletins(days) {
    try {
      const list = await materials('select=service_date,bulletin&service_date=gte.' + days[0] + '&service_date=lte.' + days[days.length - 1]);
      const diff = new Map();
      for (const item of list) for (const a of assigned) {
        const table = item.bulletin?.committee; const gap = (Date.parse(a.service_date) - Date.parse(item.service_date)) / 864e5;
        if (!a.person_name || gap < 0 || gap > 28 || !Array.isArray(table?.[0])) continue;
        const col = table[0].indexOf(mdOf(a.service_date)); const row = table.slice(1).find(r => String(r[0] || '').replace(/\s/g, '') === a.role);
        if (col > 0 && row && String(row[col] || '').trim() !== a.person_name) diff.set(a.service_date + a.role, { ...a, inBulletin: String(row[col] || '').trim() || '빈칸' });
      }
      if (!diff.size) { comCheck.textContent = '주보 예배위원표와 날짜별로 일치합니다.'; return; }
      const fix = el('button', 'ar-btn', '사이트관리 기준으로 주보 맞추기'); fix.type = 'button';
      fix.onclick = async () => { fix.disabled = true; try { await syncBulletins([...diff.values()]); await checkBulletins(days); } catch (err) { comCheck.textContent = '주보를 바꾸지 못했습니다. (' + err.message + ')'; } };
      comCheck.replaceChildren('주보와 다른 칸: ' + [...diff.values()].map(d => mdOf(d.service_date) + ' ' + d.role + ' (배정 ' + d.person_name + ' · 주보 ' + d.inBulletin + ')').join(', ') + ' ', fix);
    } catch (err) { comCheck.textContent = '주보와 비교하지 못했습니다. (' + err.message + ')'; }
  }
  // 2026-12-27 소유자 지시: 빈 칸 기본값 — 예배안내·식사준비 박은희, 예배인도·말씀선포 정찬균,
  // 대표기도는 2027년 1월 첫 주일(1/3)부터 정결 → 정진 → 정성 순서로 돌아간다. 이미 고른 칸은 바꾸지 않는다.
  const DEFAULTS = { 예배안내: '박은희', 식사준비: '박은희', 예배인도: '정찬균', 말씀선포: '정찬균', 경배찬양: '박은희' };
  const PRAYER = { start: '2027-01-03', order: ['정결', '정진', '정성'] };
  function defaultFor(day, role) {
    if (DEFAULTS[role]) return DEFAULTS[role];
    if (role === '대표기도' && day >= PRAYER.start) {
      const weeks = Math.round((Date.parse(day) - Date.parse(PRAYER.start)) / (7 * 864e5));
      return PRAYER.order[weeks % PRAYER.order.length];
    }
    return '';
  }
  async function fillDefaults(days) {
    let n = 0;
    for (const day of days) for (const role of ROLES) {
      if (assigned.some(a => a.service_date === day && a.role === role && a.person_name)) continue;
      const name = defaultFor(day, role); if (!name) continue;
      const m = linkedMember(name);
      const payload = { service_date: day, role, person_name: name, member_id: m ? m.id : null, sort_order: ROLES.indexOf(role) };
      try { await api('table=church_worship_committee', 'POST', payload); assigned = assigned.filter(a => !(a.service_date === day && a.role === role)).concat([payload]); n++; } catch { /* 권한 없으면 건너뜀 */ }
    }
    if (n) setTimeout(() => { comFlash.textContent = '기본 담당자 ' + n + '칸을 채웠습니다.'; }, 0);
  }
  function renderCommitteeOptions() { if (comGrid.dataset.days) renderCommittee(JSON.parse(comGrid.dataset.days)); }
  function renderCommittee(days) {
    comGrid.dataset.days = JSON.stringify(days);
    const table = el('table', 'ar-table');
    const head = el('tr'); head.append(el('th', '', '역할'));
    for (const d of days) head.append(el('th', '', d.slice(5).replace('-', '/')));
    table.append(head);
    const fromLedger = Array.isArray(ledgerNames);
    const pool = fromLedger ? ledgerNames : members.filter(m => ['active', 'newcomer'].includes(m.status)).map(m => m.full_name);
    comFlash.textContent = fromLedger ? '' : '교인명부(구글시트) 명단을 불러오지 못해 교적 명단으로 표시합니다.';
    for (const role of ROLES) {
      const tr = el('tr'); tr.append(el('th', '', role));
      for (const day of days) {
        const cur = assigned.find(a => a.service_date === day && a.role === role);
        const s = el('select', 'ar-pick'); s.setAttribute('aria-label', day + ' ' + role);
        s.append(Object.assign(el('option', '', '-'), { value: '' }));
        for (const name of pool) s.append(Object.assign(el('option', '', name), { value: name, selected: cur?.person_name === name }));
        if (cur && cur.person_name && !pool.includes(cur.person_name)) s.append(Object.assign(el('option', '', cur.person_name + ' (명부 외)'), { value: cur.person_name, selected: true }));
        s.onchange = async () => {
          const name = s.value; const m = name ? linkedMember(name) : null;
          const payload = { service_date: day, role, person_name: name, member_id: m ? m.id : null, sort_order: ROLES.indexOf(role) };
          try { await api('table=church_worship_committee', 'POST', payload); comFlash.textContent = day + ' ' + role + ' 저장'; assigned = assigned.filter(a => !(a.service_date === day && a.role === role)).concat(payload.person_name ? [payload] : []); }
          catch (err) { comFlash.textContent = msg(err); return; }
          try { const n = await syncBulletins([payload]); if (n) comFlash.textContent += ' · 주보 ' + n + '건에도 반영'; await checkBulletins(days); }
          catch (err) { comFlash.textContent += ' · 주보에는 반영하지 못했습니다. (' + err.message + ')'; }
        };
        const td = el('td'); td.append(s); tr.append(td);
      }
      table.append(tr);
    }
    comGrid.replaceChildren(table);
  }

  let started = false;
  async function start() {
    // 「사이트관리」 탭으로 옮겨진 뒤(admin-adopt.js)에는 그 탭이 열릴 때 시작한다.
    if (started || (panel.hidden && !host.closest('[data-ekodi-mypage-panel="site"]'))) return;
    started = true;
    try { await api('scope=staff-access'); } catch { host.hidden = true; return; }
    host.hidden = false;
    // 교인명부는 사이트관리 「교인명부」 버튼(구글시트 원장) 하나로 관리한다. 여기서는 예배위원만 보인다.
    host.replaceChildren(committee);
    try { await loadMembers(); } catch (err) { rosterFlash.textContent = msg(err); }
    try { await loadCommittee(); } catch (err) { comFlash.textContent = msg(err); }
  }
  new MutationObserver(() => void start()).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  void start();
  window.EkodiChurchAdminStart = () => void start();
})();
