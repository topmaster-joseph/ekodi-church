// 마이페이지 「헌금/출결」 탭의 교인정보 연결(CHURCH-MEMBER-LINK-001, 2026-12-20).
// · 교인정보가 연결되지 않았으면 「교인정보 연결하기」 버튼 → (로그인 전이면 에코디 통합인증) → 기본 교인정보 입력.
//   이름·휴대폰과 로그인 계정의 인증된 이메일이 모두 있으면 즉시 연결된다. 관리자는 나중에 합치기·수정·삭제한다.
// · 연결되면 연도별 헌금·출결 현황을 보여 주고, 기본 교인정보를 언제든 수정할 수 있다.
// 교적 상태·직분·등록일은 관리자만 바꾼다. 서버(church-pastor-api ?scope=member-self)가 본인 교적만 다룬다.
(() => {
  'use strict';
  const API = 'https://renzehysxirjilvdxacv.supabase.co/functions/v1/church-pastor-api?scope=member-self';
  const KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const root = document.getElementById('memberLink');
  const body = document.getElementById('recordsBody');
  if (!root) return;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = String(text); return n; };
  const BAPTISM = [['none', '없음'], ['infant', '유아세례'], ['catechumen', '학습'], ['confirmed', '입교'], ['baptized', '세례']];
  const ERR = { name_required: '이름을 입력해 주세요.', phone_required: '휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)', invalid_date: '날짜 형식을 확인해 주세요.', too_long: '입력한 내용이 너무 깁니다.', identity_required: '이메일이 인증된 에코디 계정으로 로그인해 주세요.' };

  async function token() {
    if (typeof window.ekodiChurchToken === 'function') { try { const t = await window.ekodiChurchToken(); if (t) return String(t); } catch {} }
    try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); const s = raw?.currentSession || raw?.session || raw; return Number(s?.expires_at || 0) * 1000 > Date.now() + 15000 ? String(s?.access_token || '') : ''; } catch { return ''; }
  }
  function loginUrl() {
    const back = new URL('/ekodichurch/my/', location.origin);
    back.searchParams.set('tab', 'records');
    back.searchParams.set('link', '1');
    return 'https://ekodi.kr/auth/?site=church&return_to=' + encodeURIComponent(back.href);
  }
  async function call(method, data) {
    const t = await token();
    if (!t) { const e = new Error('AUTH_REQUIRED'); e.status = 401; throw e; }
    const r = await fetch(API, { method, cache: 'no-store', headers: { authorization: 'Bearer ' + t, ...(data ? { 'content-type': 'application/json' } : {}) }, body: data ? JSON.stringify(data) : undefined });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(out.error || String(r.status)); e.status = r.status; throw e; }
    return out;
  }
  function showRecords(on) {
    if (!body) return;
    body.hidden = !on;
    if (on) setTimeout(() => window.EkodiInlinePages?.check?.(), 0);
  }

  function field(label, name, value, attrs = {}) {
    const wrap = el('label', 'ml-field');
    wrap.append(el('span', '', label));
    const input = el('input');
    input.name = name; input.value = value || '';
    Object.assign(input, attrs);
    wrap.append(input);
    return wrap;
  }
  function select(label, name, value, options) {
    const wrap = el('label', 'ml-field');
    wrap.append(el('span', '', label));
    const s = el('select'); s.name = name;
    for (const [v, t] of options) { const o = el('option', '', t); o.value = v; if (v === (value || '')) o.selected = true; s.append(o); }
    wrap.append(s);
    return wrap;
  }

  function form(member, email, linked) {
    const f = el('form', 'ml-form');
    f.append(el('h3', '', linked ? '교인정보 수정' : '교인정보 연결하기'));
    f.append(el('p', 'ml-help', linked
      ? '기본 교인정보를 고칠 수 있습니다. 교적 상태·직분은 교회가 관리합니다.'
      : '이름·휴대폰을 입력하면 로그인한 계정의 이메일과 함께 바로 교인정보가 연결됩니다. 이미 교인명부에 같은 이메일이 있으면 그 교적과 연결됩니다.'));
    const req = el('fieldset', 'ml-group'); req.append(el('legend', '', '필수'));
    req.append(field('이름', 'full_name', member?.full_name, { required: true, maxLength: 60, autocomplete: 'name' }),
      field('휴대폰', 'phone', member?.phone, { required: true, type: 'tel', maxLength: 20, placeholder: '010-1234-5678', autocomplete: 'tel' }),
      field('이메일(로그인 계정)', 'email', member?.email || email, { readOnly: true }));
    const basic = el('fieldset', 'ml-group'); basic.append(el('legend', '', '기본정보(선택)'));
    basic.append(field('생년월일', 'birth_date', member?.birth_date, { type: 'date' }),
      select('성별', 'gender', member?.gender, [['', '선택 안 함'], ['male', '남'], ['female', '여']]),
      field('주소', 'address', member?.address, { maxLength: 300, autocomplete: 'street-address' }));
    const faith = el('fieldset', 'ml-group'); faith.append(el('legend', '', '신앙정보(선택)'));
    faith.append(select('세례', 'baptism_status', member?.baptism_status || 'none', BAPTISM),
      field('세례일', 'baptism_date', member?.baptism_date, { type: 'date' }),
      field('세례교회', 'baptism_church', member?.baptism_church, { maxLength: 120 }),
      field('이전 출석교회', 'previous_church', member?.previous_church, { maxLength: 120 }));
    const actions = el('div', 'ml-actions');
    const save = el('button', 'ml-primary', linked ? '저장' : '연결하기'); save.type = 'submit';
    actions.append(save);
    if (linked) { const cancel = el('button', 'ml-ghost', '닫기'); cancel.type = 'button'; cancel.onclick = () => load(); actions.append(cancel); }
    const status = el('p', 'ml-status'); status.setAttribute('role', 'status');
    f.append(req, basic, faith, actions, status);
    f.onsubmit = async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(f).entries()); delete data.email;
      save.disabled = true; status.textContent = '저장하고 있습니다…';
      try {
        const out = await call('POST', data);
        status.textContent = out.mode === 'created' ? '교인정보가 연결되었습니다. (새가족으로 등록)' : '교인정보가 연결되었습니다.';
        await load(out);
      } catch (err) {
        status.textContent = err.status === 401 ? '로그인이 필요합니다.' : (ERR[err.message] || '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        save.disabled = false;
      }
    };
    return f;
  }

  function summary(member) {
    const box = el('div', 'ml-summary');
    const line = el('p', 'ml-who');
    line.append(el('strong', '', member.full_name), el('span', '', ' · ' + (member.status === 'newcomer' ? '새가족' : '등록교인') + (member.church_office ? ' · ' + member.church_office : '')));
    const edit = el('button', 'ml-ghost', '교인정보 수정'); edit.type = 'button';
    edit.onclick = () => { root.replaceChildren(form(member, member.email, true)); };
    box.append(line, edit);
    return box;
  }

  async function load(prefetched) {
    const t = await token();
    if (!t) {
      showRecords(false);
      const box = el('div', 'ml-box');
      box.append(el('p', '', '헌금·출결 현황은 교인정보가 연결된 본인에게만 보입니다.'));
      const a = el('a', 'ml-primary', '교인정보 연결하기'); a.href = loginUrl();
      box.append(a, el('p', 'ml-help', '에코디 통합인증(구글·카카오·네이버·이메일)으로 로그인한 뒤 바로 연결할 수 있습니다.'));
      root.replaceChildren(box);
      return;
    }
    let state = prefetched && prefetched.linked ? prefetched : null;
    if (!state) {
      try { state = await call('GET'); }
      catch (err) { showRecords(false); root.replaceChildren(el('p', 'ml-box', '교인정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.')); return; }
    }
    if (state.linked) {
      root.replaceChildren(summary(state.member));
      showRecords(true);
      return;
    }
    showRecords(false);
    const box = el('div', 'ml-box');
    box.append(el('p', '', '아직 교인정보가 연결되지 않았습니다. 연결하면 연도별 헌금·출석 현황을 확인할 수 있습니다.'));
    const btn = el('button', 'ml-primary', '교인정보 연결하기'); btn.type = 'button';
    btn.onclick = () => root.replaceChildren(form(null, state.email, false));
    box.append(btn);
    root.replaceChildren(box);
    if (new URLSearchParams(location.search).get('link') === '1') btn.click();
  }

  let started = false;
  const panel = document.getElementById('panel-records');
  const start = () => { if (started || (panel && panel.hidden)) return; started = true; void load(); };
  if (panel) new MutationObserver(start).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  start();
})();
