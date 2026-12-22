// 마이페이지 교회 등록: 내 권한 단계 표시 → 등록 신청(홈페이지 회원) → 사역자 승인·해제.
// 권한은 교회 게시판 서버(/ekodichurch/board/api)가 판정하며 이 화면은 결과만 보여 준다.
(() => {
  'use strict';
  const BOARD = '/ekodichurch/board/api';
  const KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const root = document.getElementById('churchMembership');
  if (!root) return;
  const TIER = new Set(['visitor', 'user', 'member', 'minister']); // 방문자 · 홈페이지 회원 · 교회 등록회원 · 사역자
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = String(text); return n; };
  async function token() {
    if (typeof window.ekodiChurchToken === 'function') { try { return String(await window.ekodiChurchToken() || ''); } catch {} }
    try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); return String((raw?.currentSession || raw?.session || raw)?.access_token || ''); } catch { return ''; }
  }
  async function call(path, method = 'GET', body) {
    const t = await token();
    const r = await fetch(BOARD + path, {method, cache: 'no-store', credentials: 'same-origin', headers: {...(t ? {authorization: 'Bearer ' + t} : {}), ...(body ? {'content-type': 'application/json'} : {})}, body: body ? JSON.stringify(body) : undefined});
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(data.error || String(r.status)); e.status = r.status; throw e; }
    return data;
  }
  const status = text => { let s = root.querySelector('.cm-status'); if (!s) { s = el('p', 'cm-status'); s.setAttribute('role', 'status'); root.append(s); } s.textContent = text; };

  function requestForm(me, openForm) {
    const box = el('details', 'cm-box cm-request');
    box.append(el('summary', '', '교회 등록 신청'));
    box.open = openForm;
    if (me.membershipRequest?.status === 'pending') {
      box.open = true;
      box.append(el('p', '', '신청이 접수되었습니다. 사역자 확인을 기다리고 있습니다.'));
      return box;
    }
    if (me.membershipRequest?.status === 'rejected') box.append(el('p', 'cm-note', '이전 신청이 승인되지 않았습니다. 궁금한 점은 담임목사에게 문의해 주세요.'));
    const form = el('form', 'cm-form');
    form.innerHTML = '<label>이름<input name="displayName" maxlength="40" required autocomplete="name"></label><label>남길 말(선택)<input name="note" maxlength="300" placeholder="예: 주일모임에 출석하고 있습니다"></label><button type="submit">교회 등록 신청</button>';
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(form);
      try { status('신청 중…'); await call('/membership-requests', 'POST', {displayName: String(f.get('displayName') || '').trim(), note: String(f.get('note') || '').trim()}); load('신청했습니다. 사역자가 확인하면 등록회원이 됩니다.'); }
      catch (err) { status(err.status === 409 ? '이미 교회 등록회원입니다.' : '신청하지 못했습니다. 다시 시도해 주세요.'); }
    });
    box.append(el('p', '', '사역자가 확인하면 교인 게시판에 글을 쓸 수 있습니다.'), form);
    return box;
  }

  async function ministerPanel() {
    const box = el('div', 'cm-box cm-admin');
    box.append(el('h3', '', '교회 등록 관리'));
    let data;
    try { data = await call('/membership-requests'); } catch { box.append(el('p', 'cm-note', '신청 목록을 불러오지 못했습니다.')); return box; }
    const pending = el('ul', 'cm-list');
    if (!data.pending.length) pending.append(el('li', 'cm-empty', '대기 중인 신청이 없습니다.'));
    for (const p of data.pending) {
      const li = el('li');
      li.append(el('strong', '', p.displayName), el('span', 'cm-meta', [p.email, String(p.requestedAt || '').slice(0, 10)].filter(Boolean).join(' · ')));
      if (p.note) li.append(el('span', 'cm-note', p.note));
      const actions = el('span', 'cm-actions');
      for (const [decision, label] of [['approve', '승인'], ['reject', '거절']]) {
        const b = el('button', decision === 'approve' ? 'primary' : '', label); b.type = 'button';
        b.addEventListener('click', async () => {
          if (decision === 'reject' && !confirm(p.displayName + '님의 신청을 거절할까요?')) return;
          try { await call('/membership-requests/decision', 'POST', {personId: p.personId, decision}); load(p.displayName + '님 신청을 ' + label + '했습니다.'); }
          catch { status('처리하지 못했습니다.'); }
        });
        actions.append(b);
      }
      li.append(actions); pending.append(li);
    }
    box.append(el('h4', '', '등록 신청 ' + data.pending.length + '건'), pending);
    const members = el('ul', 'cm-list');
    const roleName = r => ({owner: '사역자(대표)', admin: '사역자', moderator: '사역자', member: '등록회원'})[r] || r;
    for (const m of data.members) {
      const li = el('li');
      li.append(el('strong', '', m.displayName || m.email || '이름 미등록 계정'), el('span', 'cm-meta', roleName(m.role) + (m.since ? ' · ' + String(m.since).slice(0, 10) : '')));
      if (m.role === 'member') {
        const b = el('button', '', '등록 해제'); b.type = 'button';
        b.addEventListener('click', async () => {
          if (!confirm((m.displayName || '이 회원') + '의 교회 등록을 해제할까요? 글쓰기 권한이 없어집니다.')) return;
          try { await call('/memberships', 'DELETE', {personId: m.personId}); load('등록을 해제했습니다.'); } catch { status('해제하지 못했습니다.'); }
        });
        const act = el('span', 'cm-actions'); act.append(b); li.append(act);
      }
      members.append(li);
    }
    box.append(el('h4', '', '등록회원·사역자 ' + data.members.length + '명'), members);
    return box;
  }

  async function load(message) {
    const openForm = Boolean(root.querySelector('details[open]'));
    let me;
    try { me = await call('/me'); } catch { root.replaceChildren(); root.hidden = true; return; }
    const tier = TIER.has(me.tier) ? me.tier : (me.authenticated ? 'user' : 'visitor');
    // 등급 안내·게시판 링크는 머리글과 탭에 이미 있어 싣지 않는다. 신청할 것·관리할 것이 있을 때만 보인다.
    const nodes = [];
    root.dataset.tier = tier;
    if (tier === 'user') nodes.push(requestForm(me, openForm));
    if (tier === 'minister') nodes.push(await ministerPanel());
    root.replaceChildren(...nodes);
    root.hidden = nodes.length === 0;
    if (typeof message === 'string') status(message);
  }
  window.addEventListener('ekodi:auth-state', () => load());
  window.addEventListener('ekodi:auth-logout', () => load());
  load();
})();
