// 에코디교회 2026년 제3회 공동의회 — 교인 공개용 한눈에 보는 예결산·사역계획 화면.
// 원본 데이터: 교회 게시판 관리자 전용 공식 카테고리 'assembly'(서버가 권한 검증) → 없으면 저장소 assembly.json.
// 수정·공지 올리기는 교회 마이페이지 「사이트관리 › 공동의회 수정」 안에서만 열린다(2026-12-23 소유자 지시). 교인 화면·전체 화면은 보기만 한다.
// 저장하면 열려 있는 다른 화면(마이페이지 탭·전체 화면)도 새로고침 없이 새 내용으로 바뀐다.
(() => {
  'use strict';
  const BOARD = '/ekodichurch/board/api';
  const STATIC = '/ekodichurch/assembly/2026/assembly.json';
  const AUTH_KEY = 'sb-renzehysxirjilvdxacv-auth-token';
  const ASSEMBLY_ID = '2026-3';
  const POST_TITLE = '2026년 제3회 공동의회 자료 (웹 공개본)';
  const MAX_BODY = 19000; // 서버 본문 한도 20,000자 안쪽
  const PAGE_URL = 'https://ekodi.kr/ekodichurch/assembly/2026/';
  const MANAGER_ROLES = ['owner', 'admin', 'moderator'];

  // 마이페이지 「공동의회」 탭(my/assembly-inline.js)에서는 보기만 한다: 수정 도구·인쇄·문서 제목 변경 없음.
  const VIEW_ONLY = document.currentScript?.dataset.view === 'member';
  // 사이트관리 안(같은 사이트 프레임)에서 열렸을 때만 수정 화면이다. 표시용 조건이며, 저장 권한은 서버가 다시 확인한다.
  const EDIT_MODE = !VIEW_ONLY && (() => {
    const q = new URLSearchParams(location.search);
    if (window.top === window || q.get('embed') !== 'my' || q.get('edit') !== '1') return false;
    try { return window.parent.location.origin === location.origin && window.parent.location.pathname.startsWith('/ekodichurch/my'); } catch { return false; }
  })();
  if (EDIT_MODE) document.documentElement.dataset.assemblyEmbed = 'edit';
  const LIVE_MS = 120000;
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('ekodi-church-assembly') : null;

  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const won = n => typeof n === 'number' ? n.toLocaleString('ko-KR') : '확인필요';
  const man = n => typeof n === 'number' ? (n / 10000).toLocaleString('ko-KR') + '만원' : '확인필요';
  const sum = (rows, k) => rows.reduce((t, r) => t + (typeof r[k] === 'number' ? r[k] : 0), 0);
  const allNum = (rows, k) => rows.every(r => typeof r[k] === 'number');
  const clone = v => JSON.parse(JSON.stringify(v));

  let model = null, source = 'static', post = null, editing = false, token = '', serverReady = false, dirty = false;

  // ---------- 편집 가능한 조각 ----------
  // data-k="경로" 는 편집 모드에서 그 자리에서 고칠 수 있는 값이다.
  const T = (path, value, tag = 'span', cls = '') => '<' + tag + ' data-k="' + path + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(value) + '</' + tag + '>';
  const N = (path, value) => '<span data-k="' + path + '" data-num class="num-v">' + won(value) + '</span>';
  const ROW = (arr, i) => editing ? '<button type="button" class="as-del" data-del="' + arr + '" data-i="' + i + '" aria-label="이 줄 삭제">×</button>' : '';
  const ADD = (arr, label) => editing ? '<button type="button" class="as-add" data-add="' + arr + '">+ ' + label + '</button>' : '';
  const TEMPLATES = {
    'agenda': {kind: '의결', title: '새 안건', detail: ''},
    'members': {label: '항목', value: '', note: ''},
    'progress': {period: '시기', title: '활동', detail: ''},
    'budget2026.income': {item: '새 수입', budget: 0, actual: null, note: ''},
    'budget2026.expense': {item: '새 지출', budget: 0, actual: null, note: ''},
    'budget2026.notes': '새 메모',
    'plan2027.targets': {label: '목표', value: ''},
    'plan2027.principles': '새 원칙',
    'budget2027.income': {item: '새 수입', prev: 0, amount: 0, basis: ''},
    'budget2027.expense': {item: '새 지출', prev: 0, amount: 0, basis: ''},
    'budget2027.notes': '새 메모',
    'meeting.basis': '새 근거'
  };

  // ---------- 화면 ----------
  function glance(d) {
    const b6 = d.budget2026, b7 = d.budget2027, m = d.meeting;
    const votes = d.agenda.filter(a => a.kind === '의결').length;
    const in7 = sum(b7.income, 'amount'), ex7 = sum(b7.expense, 'amount'), in6 = sum(b6.income, 'budget');
    const card = (label, value, sub, href) => '<a class="as-card" data-sec="' + href + '" href="#' + href + '"><span>' + label + '</span><b>' + value + '</b><small>' + sub + '</small></a>';
    return '<section class="as-sec as-glance" id="glance" aria-labelledby="glance-h"><h2 id="glance-h">한눈에 보기</h2><div class="as-cards">'
      + card('일시', esc(m.date.slice(5).replace('-', '.')) + ' (주일) ' + esc(m.time || ''), m.dateConfirmed ? '확정' : '안 · 확인필요', 'overview')
      + card('의결 안건', votes + '건', '사역계획·예산·감사·결산일정', 'agenda')
      + card('2026 예산', man(in6), '실적은 통장 대조 후 보고', 'finance')
      + card('2027 예산(안)', man(in7), (in7 - in6 >= 0 ? '+' : '−') + man(Math.abs(in7 - in6)) + ' · 수입=지출 ' + (in7 === ex7 ? '균형' : '불균형'), 'budget')
      + card('공동의회 회원', esc((d.members[0] || {}).value || ''), '세례교인(입교인)', 'report')
      + '</div><p class="as-motto">2027년 표어 「' + T('plan2027.motto', d.plan2027.motto) + '」</p></section>';
  }

  function overview(d) {
    const m = d.meeting;
    const rows = [['회의명', T('title', d.title)], ['일시', T('meeting.dateLabel', m.dateLabel) + (editing ? ' <label class="as-check"><input type="checkbox" data-bool="meeting.dateConfirmed"' + (m.dateConfirmed ? ' checked' : '') + '> 확정</label>' : (m.dateConfirmed ? '' : ' <span class="as-need">확인필요</span>'))],
      ...(editing ? [['홈페이지 일정', T('meeting.date', m.date) + ' ' + T('meeting.time', m.time || '') + ' <small>(YYYY-MM-DD HH:MM · 홈페이지 주요일정 등록용)</small>']] : []),
      ['광고', T('meeting.announceBy', m.announceBy)], ['장소', T('meeting.venue', m.venue)], ['회원', T('meeting.members', m.members)],
      ['회장', T('meeting.chair', m.chair)], ['개회', T('meeting.quorum', m.quorum)], ['의결', T('meeting.vote', m.vote)]];
    return sec('overview', '개요', '', '<dl class="as-plan">' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>'
      + '<ul class="as-basis">' + m.basis.map((b, i) => '<li>' + T('meeting.basis.' + i, b) + ROW('meeting.basis', i) + '</li>').join('') + '</ul>' + ADD('meeting.basis', '근거 추가'));
  }

  function agenda(d) {
    return sec('agenda', '회의순서', '의안은 출석 회원 과반수 찬성으로 의결합니다.', '<ol class="as-agenda">' + d.agenda.map((a, i) => '<li><span class="as-kind k-' + esc(a.kind) + '">' + T('agenda.' + i + '.kind', a.kind) + '</span><div><strong>' + T('agenda.' + i + '.title', a.title) + '</strong>'
      + (a.detail || editing ? '<p>' + T('agenda.' + i + '.detail', a.detail) + '</p>' : '') + '</div>' + ROW('agenda', i) + '</li>').join('') + '</ol>' + ADD('agenda', '순서 추가'));
  }

  function report(d) {
    return sec('report', '2026년 사역보고', '주보·교회 문서에 기록된 내용입니다.',
      '<div class="as-stats">' + d.members.map((x, i) => '<div class="as-stat"><b>' + T('members.' + i + '.value', x.value) + '</b>' + T('members.' + i + '.label', x.label) + '<small>' + T('members.' + i + '.note', x.note) + '</small>' + ROW('members', i) + '</div>').join('') + '</div>' + ADD('members', '현황 추가')
      + '<ol class="as-progress">' + d.progress.map((x, i) => '<li><span class="period">' + T('progress.' + i + '.period', x.period) + '</span><div><strong>' + T('progress.' + i + '.title', x.title) + '</strong><p>' + T('progress.' + i + '.detail', x.detail) + '</p></div>' + ROW('progress', i) + '</li>').join('') + '</ol>' + ADD('progress', '활동 추가'));
  }

  function bar(value, max, cls) {
    const w = typeof value === 'number' && max > 0 ? Math.max(0, Math.min(100, value / max * 100)) : 0;
    return '<span class="as-bar ' + cls + '" style="width:' + w.toFixed(1) + '%"></span>';
  }

  function finance(d) {
    const b = d.budget2026, max = Math.max(1, ...b.income.concat(b.expense).map(r => Math.max(r.budget || 0, r.actual || 0)));
    const rows = (arr, key) => b[key].map((r, i) => '<tr><th scope="row">' + T('budget2026.' + key + '.' + i + '.item', r.item) + ROW('budget2026.' + key, i) + '</th><td class="num">' + N('budget2026.' + key + '.' + i + '.budget', r.budget) + '</td><td class="num">' + N('budget2026.' + key + '.' + i + '.actual', r.actual)
      + '</td><td class="as-bars">' + bar(r.budget, max, 'plan') + bar(r.actual, max, 'actual') + '</td><td>' + T('budget2026.' + key + '.' + i + '.note', r.note) + '</td></tr>').join('');
    const tot = key => '<tr class="as-total"><th scope="row">' + (key === 'income' ? '수입' : '지출') + ' 합계</th><td class="num">' + won(sum(b[key], 'budget')) + '</td><td class="num">' + (allNum(b[key], 'actual') ? won(sum(b[key], 'actual')) : '확인필요') + '</td><td></td><td></td></tr>';
    const inA = allNum(b.income, 'actual') ? sum(b.income, 'actual') : null, exA = allNum(b.expense, 'actual') ? sum(b.expense, 'actual') : null;
    return sec('finance', '2026년 재정 가결산', '', '<p class="as-hint">' + T('budget2026.approvalNote', b.approvalNote) + ' (단위: 원 · <i class="lg plan"></i>예산 <i class="lg actual"></i>실적)</p>'
      + '<div class="as-table-wrap"><table class="as-table"><thead><tr><th scope="col">항목</th><th scope="col" class="num">예산</th><th scope="col" class="num">실적</th><th scope="col">비교</th><th scope="col">비고</th></tr></thead><tbody>'
      + '<tr class="sec"><th colspan="5">수입 ' + ADD('budget2026.income', '수입 항목') + '</th></tr>' + rows(b, 'income') + tot('income')
      + '<tr class="sec"><th colspan="5">지출 ' + ADD('budget2026.expense', '지출 항목') + '</th></tr>' + rows(b, 'expense') + tot('expense')
      + '</tbody><tfoot><tr><th scope="row">차액(수입−지출)</th><td class="num">' + won(sum(b.income, 'budget') - sum(b.expense, 'budget')) + '</td><td class="num">' + (inA !== null && exA !== null ? won(inA - exA) : '확인필요') + '</td><td></td><td>다음 해로 이월</td></tr></tfoot></table></div>'
      + '<ul class="as-notes">' + b.notes.map((n, i) => '<li>' + T('budget2026.notes.' + i, n) + ROW('budget2026.notes', i) + '</li>').join('') + '</ul>' + ADD('budget2026.notes', '메모 추가'));
  }

  function plan(d) {
    const p = d.plan2027;
    return sec('plan', '제1호 의안 · 2027년 사역계획(안)', '',
      '<p class="as-hint">에코디의 정신: ' + T('plan2027.spirit', p.spirit) + '</p>'
      + '<div class="as-values">' + p.values.map((v, i) => '<article class="as-value"><h3>' + T('plan2027.values.' + i + '.name', v.name) + ' <small>' + T('plan2027.values.' + i + '.meaning', v.meaning) + '</small></h3><p class="sub">' + T('plan2027.values.' + i + '.goal', v.goal) + '</p><p>' + T('plan2027.values.' + i + '.how', v.how) + '</p></article>').join('') + '</div>'
      + '<h3>2027년 목표</h3><div class="as-stats">' + p.targets.map((t, i) => '<div class="as-stat"><b>' + T('plan2027.targets.' + i + '.value', t.value) + '</b>' + T('plan2027.targets.' + i + '.label', t.label) + ROW('plan2027.targets', i) + '</div>').join('') + '</div>' + ADD('plan2027.targets', '목표 추가')
      + '<h3>월별 계획</h3><div class="as-months">' + p.monthly.map((m, i) => '<div class="as-month"><b>' + T('plan2027.monthly.' + i + '.month', m.month) + '</b><span class="as-tag">' + T('plan2027.monthly.' + i + '.value', m.value) + '</span><p>' + T('plan2027.monthly.' + i + '.plan', m.plan) + '</p></div>').join('') + '</div>'
      + '<h3>운영 원칙</h3><ul class="as-notes">' + p.principles.map((x, i) => '<li>' + T('plan2027.principles.' + i, x) + ROW('plan2027.principles', i) + '</li>').join('') + '</ul>' + ADD('plan2027.principles', '원칙 추가'));
  }

  function budget(d) {
    const b = d.budget2027, max = Math.max(1, ...b.income.concat(b.expense).map(r => Math.max(r.prev || 0, r.amount || 0)));
    const diff = (a, c) => { const v = c - a; return v ? '<span class="' + (v > 0 ? 'up' : 'down') + '">' + (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString('ko-KR') + '</span>' : '—'; };
    const rows = key => b[key].map((r, i) => '<tr><th scope="row">' + T('budget2027.' + key + '.' + i + '.item', r.item) + ROW('budget2027.' + key, i) + '</th><td class="num">' + N('budget2027.' + key + '.' + i + '.prev', r.prev) + '</td><td class="num"><strong>' + N('budget2027.' + key + '.' + i + '.amount', r.amount) + '</strong></td><td class="num">' + diff(r.prev || 0, r.amount || 0)
      + '</td><td class="as-bars">' + bar(r.prev, max, 'prev') + bar(r.amount, max, 'plan') + '</td><td>' + T('budget2027.' + key + '.' + i + '.basis', r.basis) + '</td></tr>').join('');
    const tot = key => '<tr class="as-total"><th scope="row">' + (key === 'income' ? '수입' : '지출') + ' 합계</th><td class="num">' + won(sum(b[key], 'prev')) + '</td><td class="num"><strong>' + won(sum(b[key], 'amount')) + '</strong></td><td class="num">' + diff(sum(b[key], 'prev'), sum(b[key], 'amount')) + '</td><td></td><td></td></tr>';
    const balance = sum(b.income, 'amount') - sum(b.expense, 'amount');
    return sec('budget', '제2호 의안 · 2027년 예산(안)', '', '<p class="as-hint">' + T('budget2027.basis', b.basis) + ' (단위: 원 · <i class="lg prev"></i>2026 <i class="lg plan"></i>2027안)</p>'
      + '<div class="as-table-wrap"><table class="as-table"><thead><tr><th scope="col">항목</th><th scope="col" class="num">2026 예산</th><th scope="col" class="num">2027 예산(안)</th><th scope="col" class="num">증감</th><th scope="col">비교</th><th scope="col">산출 근거</th></tr></thead><tbody>'
      + '<tr class="sec"><th colspan="6">수입 ' + ADD('budget2027.income', '수입 항목') + '</th></tr>' + rows('income') + tot('income')
      + '<tr class="sec"><th colspan="6">지출 ' + ADD('budget2027.expense', '지출 항목') + '</th></tr>' + rows('expense') + tot('expense')
      + '</tbody><tfoot><tr><th scope="row">차액</th><td></td><td class="num' + (balance ? ' as-warn' : '') + '">' + won(balance) + '</td><td></td><td></td><td>' + (balance ? '수입과 지출이 맞지 않습니다' : '수입과 지출 균형') + '</td></tr></tfoot></table></div>'
      + '<ul class="as-notes">' + b.notes.map((n, i) => '<li>' + T('budget2027.notes.' + i, n) + ROW('budget2027.notes', i) + '</li>').join('') + '</ul>' + ADD('budget2027.notes', '메모 추가'));
  }

  function attend(d) {
    return sec('attend', '참석안내', '', '<dl class="as-plan"><div><dt>의결권</dt><dd>세례교인(입교인)이 의결에 참여합니다. 다른 교인과 이웃도 참관하며 함께 기도할 수 있습니다.</dd></div>'
      + '<div><dt>미리 읽기</dt><dd>이 화면을 미리 읽고 오시면 회의가 짧아집니다. 「인쇄」 버튼으로 종이 자료를 만들 수 있습니다.</dd></div>'
      + '<div><dt>질문</dt><dd>담임목사 <a href="tel:010-3501-8542">010-3501-8542</a> · <a href="mailto:ekodichurch@gmail.com">ekodichurch@gmail.com</a></dd></div></dl>');
  }

  function sec(id, title, hint, body) {
    return '<section class="as-sec" id="' + id + '" aria-labelledby="' + id + '-h"><h2 id="' + id + '-h">' + title + '</h2>' + (hint ? '<p class="as-hint">' + hint + '</p>' : '') + body + '</section>';
  }

  // 세부 탭: 누르면 그 내용만 바로 아래에 보인다(2026-12-24 소유자 지시). 인쇄에는 전체가 나온다.
  let current = 'glance';
  function showSection(id, move) {
    if (!NAV.some(([k]) => k === id)) return false;
    current = id;
    const content = $('assembly-content');
    for (const s of content.querySelectorAll('.as-sec')) s.hidden = s.id !== id;
    for (const a of $('assembly-nav').children) {
      const on = a.dataset.sec === id;
      a.setAttribute('aria-selected', String(on));
      a.tabIndex = on ? 0 : -1;
    }
    if (move) {
      const top = content.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.7) $('assembly-nav').scrollIntoView({block: 'start'});
    }
    return true;
  }
  // 탭과 「한눈에」 카드가 같은 방식으로 내용을 연다.
  function onSection(e) {
    const link = e.target.closest('a[data-sec]');
    if (!link) return;
    e.preventDefault();
    showSection(link.dataset.sec, true);
    if (!VIEW_ONLY && !EDIT_MODE) history.replaceState(history.state, '', '#' + link.dataset.sec);
  }
  function onSectionKey(e) {
    const step = {ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (!step && e.key !== ' ') return;
    e.preventDefault();
    const at = NAV.findIndex(([k]) => k === current);
    showSection(NAV[(at + (step || 0) + NAV.length) % NAV.length][0], true);
    $('assembly-nav').querySelector('[aria-selected="true"]').focus();
  }

  const NAV = [['glance', '한눈에'], ['overview', '개요'], ['agenda', '회의순서'], ['report', '2026 사역'], ['finance', '2026 재정'], ['plan', '2027 계획'], ['budget', '2027 예산'], ['attend', '참석']];

  function render() {
    const d = model;
    $('assembly-title').textContent = d.title;
    $('assembly-lead').textContent = d.subtitle;
    $('assembly-meta').textContent = d.meeting.dateLabel + (d.meeting.dateConfirmed ? '' : ' (안)') + ' · 에코디교회 예배실';
    if (!VIEW_ONLY) document.title = d.title + ' | 에코디교회';
    const draft = $('assembly-draft');
    draft.hidden = d.status === 'final';
    draft.innerHTML = '<strong>' + (d.status === 'final' ? '' : '의결 전 회의 자료') + '</strong> · 빨간 「확인필요」는 통장 거래내역·회의록 서명본으로 확인한 뒤 채웁니다.'
      + ' <span class="as-src">' + (source === 'board' ? '교회 사역자 최종 저장: ' + esc(String(post?.updatedAt || '').slice(0, 16).replace('T', ' ')) : '기본 자료') + '</span>';
    $('assembly-nav').innerHTML = NAV.map(([k, l]) => '<a role="tab" data-sec="' + k + '" aria-controls="' + k + '" href="#' + k + '">' + l + '</a>').join('');
    $('assembly-content').innerHTML = glance(d) + overview(d) + agenda(d) + report(d) + finance(d) + plan(d) + budget(d) + attend(d);
    const content = $('assembly-content');
    content.classList.toggle('is-editing', editing);
    content.querySelectorAll('[data-k]').forEach(el => {
      if (editing) { el.contentEditable = 'plaintext-only'; if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true'; el.spellcheck = false; }
      else if (/확인필요/.test(el.textContent)) {
        if (el.hasAttribute('data-num')) el.classList.add('as-need-cell');
        else el.innerHTML = esc(el.textContent).replace(/확인필요/g, '<span class="as-need">확인필요</span>');
      }
    });
    showSection(current);
    toolbar();
  }

  // ---------- 편집 ----------
  function setPath(obj, path, value) {
    const keys = path.split('.');
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
    o[keys[keys.length - 1]] = value;
  }
  function getPath(obj, path) { return path.split('.').reduce((o, k) => o?.[k], obj); }
  function collect() {
    if (!editing) return;
    const next = clone(model);
    $('assembly-content').querySelectorAll('[data-k]').forEach(el => {
      const raw = el.textContent.replace(/\s+/g, ' ').trim();
      if (el.hasAttribute('data-num')) {
        const digits = raw.replace(/[^\d-]/g, '');
        setPath(next, el.dataset.k, /\d/.test(digits) ? Math.max(0, Number(digits)) : null);
      } else setPath(next, el.dataset.k, raw);
    });
    $('assembly-content').querySelectorAll('[data-bool]').forEach(el => setPath(next, el.dataset.bool, el.checked));
    model = next;
  }
  function onEditClick(e) {
    const add = e.target.closest('[data-add]'), del = e.target.closest('[data-del]');
    if (!add && !del) return;
    collect(); dirty = true;
    if (add) getPath(model, add.dataset.add).push(clone(TEMPLATES[add.dataset.add] ?? ''));
    if (del) getPath(model, del.dataset.del).splice(Number(del.dataset.i), 1);
    render();
  }

  // ---------- 서버(교회 게시판 공식 카테고리) ----------
  function findToken() {
    try {
      const raw = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
      if (!raw) return '';
      const data = JSON.parse(raw);
      return data?.currentSession?.access_token || data?.session?.access_token || data?.access_token || '';
    } catch { return ''; }
  }
  async function getJson(url, headers = {}) {
    const r = await fetch(url, {cache: 'no-store', credentials: 'same-origin', headers});
    if (!r.ok) throw new Error('http_' + r.status);
    return r.json();
  }
  function valid(d) {
    return d && d.assemblyId === ASSEMBLY_ID && d.meeting && Array.isArray(d.agenda) && d.budget2026 && d.budget2027 && d.plan2027 && Array.isArray(d.progress) && Array.isArray(d.members);
  }
  async function loadBoard() {
    const list = await getJson(BOARD + '/posts?category=assembly');
    // 서버가 'assembly'를 관리자 전용 공식 카테고리로 지원할 때만 그 값을 믿는다.
    serverReady = list?.categoryId === 'assembly';
    if (!serverReady) return null;
    for (const item of list.items || []) {
      if (item.categoryId !== 'assembly') continue;
      try { const d = JSON.parse(item.body); if (valid(d)) return {item, d}; } catch { /* 다음 글 */ }
    }
    return null;
  }
  // 개회예배 「본문 확인필요」는 회의 당일의 에코디 공통본문(주일 예배자료 devotion)으로 채운다. 직접 적은 본문은 그대로 둔다.
  const NEED_SCRIPTURE = '본문 확인필요';
  let scripture = null;
  async function fillScripture(d) {
    const rows = d.agenda.filter(a => a.kind === '예배' && String(a.detail || '').includes(NEED_SCRIPTURE));
    if (!rows.length || !/^\d{4}-\d{2}-\d{2}$/.test(d.meeting.date || '')) return d;
    try {
      if (!scripture) {
        const m = await getJson('/ekodichurch/worship/' + d.meeting.date + '/materials.json');
        const key = Number(d.meeting.date.slice(5, 7)) + '/' + Number(d.meeting.date.slice(8));
        const found = m?.date === d.meeting.date && (m.devotion || []).find(x => x[0] === key)?.[1];
        if (found && !found.includes('확인필요')) scripture = found;
      }
      if (scripture) for (const a of rows) a.detail = a.detail.replace(NEED_SCRIPTURE, '에코디 공통본문 ' + scripture);
    } catch { /* 공통본문을 못 읽으면 확인필요를 그대로 보여 준다 */ }
    return d;
  }
  async function load() {
    let fromBoard = null;
    try { fromBoard = await loadBoard(); } catch { serverReady = false; }
    if (fromBoard) { model = await fillScripture(fromBoard.d); post = fromBoard.item; source = 'board'; return; }
    const d = await getJson(STATIC);
    if (!valid(d)) throw new Error('invalid');
    model = await fillScripture(d); source = 'static';
  }
  // 저장된 최신 내용 따라가기(보기 화면): 같은 브라우저는 저장 즉시, 다른 기기는 화면을 다시 볼 때와 2분마다.
  let refreshing = false;
  async function refresh() {
    if (EDIT_MODE || editing || refreshing || document.hidden || $('assembly-content')?.closest('[hidden]')) return;
    refreshing = true;
    try {
      const next = await loadBoard();
      if (next && (source !== 'board' || next.item.id !== post?.id || next.item.updatedAt !== post?.updatedAt)) {
        model = await fillScripture(next.d); post = next.item; source = 'board'; render();
      }
    } catch { /* 연결이 끊겨도 보던 내용을 그대로 둔다 */ }
    finally { refreshing = false; }
  }
  function followLive() {
    channel?.addEventListener('message', refresh);
    document.addEventListener('visibilitychange', refresh);
    setInterval(refresh, LIVE_MS);
    const panel = $('assembly-content')?.closest('[role="tabpanel"]');
    if (panel) new MutationObserver(refresh).observe(panel, {attributes: true, attributeFilter: ['hidden']});
  }
  async function mutation(url, method, data) {
    const r = await fetch(BOARD + url, {method, credentials: 'same-origin', cache: 'no-store', headers: {authorization: 'Bearer ' + token, 'content-type': 'application/json'}, body: JSON.stringify(data)});
    const payload = await r.json().catch(() => ({}));
    if (r.status === 401 || r.status === 403) { token = ''; editing = false; render(); throw new Error('사역자 권한을 확인하지 못했습니다. 다시 로그인해 주세요.'); }
    if (!r.ok || !payload.ok) throw new Error('저장하지 못했습니다. (' + (payload.error || r.status) + ')');
    return payload;
  }
  async function checkManager() {
    const t = findToken();
    if (!t) { token = ''; toolbar(); return; }
    try {
      const me = await getJson(BOARD + '/me', {authorization: 'Bearer ' + t});
      token = me?.authenticated === true && me.manage === true && MANAGER_ROLES.includes(me.role) ? t : '';
    } catch { token = ''; }
    toolbar();
  }
  function status(text) { const s = $('assembly-edit-status'); if (s) s.textContent = text; }

  async function save() {
    collect();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(model.meeting.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(model.meeting.time || '')) { status('홈페이지 일정 칸의 날짜(YYYY-MM-DD)·시간(HH:MM) 형식을 확인해 주세요.'); return; }
    const data = {...model, version: new Date().toISOString().slice(0, 10) + '-web', updatedBy: 'church-manager'};
    const body = JSON.stringify(data);
    if (body.length > MAX_BODY) { status('내용이 너무 깁니다(' + body.length + '자). 일부 문장을 줄여 주세요.'); return; }
    status('저장 중…');
    try {
      if (post) {
        const latest = await getJson(BOARD + '/posts/' + post.id).catch(() => null);
        if (latest && latest.updatedAt && post.updatedAt && latest.updatedAt !== post.updatedAt && !confirm('다른 사역자가 먼저 저장했습니다. 내 수정으로 덮어쓸까요?')) { status('저장을 취소했습니다.'); return; }
        await mutation('/posts/' + post.id, 'PATCH', {title: POST_TITLE, body, categoryId: 'assembly'});
      } else {
        await mutation('/posts', 'POST', {title: POST_TITLE, body, categoryId: 'assembly'});
      }
      editing = false; dirty = false;
      await load(); render();
      channel?.postMessage('saved');
      status('저장해 공개했습니다. 교인 화면에도 바로 반영됩니다.');
    } catch (err) { status(err.message); }
  }

  function noticeText(d) {
    const b7 = d.budget2027;
    return [
      d.title + '를 아래와 같이 엽니다.', '',
      '· 일시: ' + d.meeting.dateLabel + (d.meeting.dateConfirmed ? '' : ' (안)'),
      '· 장소: ' + d.meeting.venue,
      '· 회원: ' + d.meeting.members,
      '· 보고: 2026년 사역보고, 2026년 재정 가결산',
      '· 의안: ' + d.agenda.filter(a => a.kind === '의결').map(a => a.title.replace(/^제\d+호 의안:\s*/, '')).join(' / '),
      '· 2027년 예산(안): 수입·지출 각 ' + won(sum(b7.income, 'amount')) + '원', '',
      '회의 자료(예결산·사역계획): ' + PAGE_URL
    ].join('\n');
  }
  async function publishAnnouncements() {
    collect();
    const d = model;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.meeting.date) || !/^\d{2}:\d{2}$/.test(d.meeting.time || '')) { status('회의 날짜·시간 형식을 확인해 주세요.'); return; }
    if (!confirm('교회 홈페이지 공지사항과 주요일정에 공동의회 안내를 올릴까요?')) return;
    status('공지·일정 확인 중…');
    try {
      const posts = (await getJson(BOARD + '/posts')).items || [];
      const noticeTitle = d.title + ' 안내';
      const notice = posts.find(p => p.categoryId === 'notice' && p.title === noticeTitle);
      const schedule = posts.find(p => p.categoryId === 'schedule' && p.title === d.title);
      const scheduleBody = JSON.stringify({date: d.meeting.date, time: d.meeting.time, venue: '에코디교회 예배실', description: '2026 결산 보고 · 2027 사역계획·예산(안) 심의 · 자료: ' + PAGE_URL});
      await mutation('/posts' + (notice ? '/' + notice.id : ''), notice ? 'PATCH' : 'POST', {title: noticeTitle, body: noticeText(d), categoryId: 'notice'});
      await mutation('/posts' + (schedule ? '/' + schedule.id : ''), schedule ? 'PATCH' : 'POST', {title: d.title, body: scheduleBody, categoryId: 'schedule'});
      status('홈페이지 공지사항·주요일정에 ' + (notice || schedule ? '최신 내용으로 고쳐' : '새로') + ' 올렸습니다.');
    } catch (err) { status(err.message); }
  }

  function toolbar() {
    const bar = $('assembly-editbar');
    if (!bar) return;
    if (!EDIT_MODE) { bar.hidden = true; bar.innerHTML = ''; return; }
    if (!token) { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    if (!serverReady) {
      bar.innerHTML = '<p>사역자 계정입니다. 이 화면 바로 수정은 교회 게시판의 「공동의회」 저장 기능이 운영 서버에 반영되면 열립니다.</p><div class="as-edit-actions"><button type="button" data-act="announce">홈페이지 공지·일정 올리기</button></div><p id="assembly-edit-status" role="status"></p>';
    } else if (editing) {
      bar.innerHTML = '<p><strong>수정 중</strong> · 점선 칸을 눌러 바로 고치세요. 금액은 숫자만, 모르면 비우면 「확인필요」로 표시됩니다.</p><div class="as-edit-actions">'
        + '<label class="as-check"><input type="checkbox" data-act="final"' + (model.status === 'final' ? ' checked' : '') + '> 의결 확정본</label>'
        + '<button type="button" class="primary" data-act="save">저장·공개</button><button type="button" data-act="cancel">취소</button></div><p id="assembly-edit-status" role="status"></p>';
    } else {
      bar.innerHTML = '<p>사이트관리 · 고친 뒤 「저장·공개」를 누르면 교인 화면에 바로 반영됩니다.</p><div class="as-edit-actions"><button type="button" class="primary" data-act="edit">자료 수정</button><button type="button" data-act="announce">홈페이지 공지·일정 올리기</button></div><p id="assembly-edit-status" role="status"></p>';
    }
  }
  function onToolbar(e) {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    if (act === 'edit') { editing = true; render(); }
    else if (act === 'cancel') { if (!dirty || confirm('저장하지 않은 수정을 버릴까요?')) { editing = false; dirty = false; load().then(render); } }
    else if (act === 'save') save();
    else if (act === 'final') { collect(); model.status = e.target.checked ? 'final' : 'draft'; dirty = true; }
    else if (act === 'announce') publishAnnouncements();
  }

  async function start() {
    try { await load(); }
    catch {
      $('assembly-meta').textContent = '회의 자료를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
      $('assembly-content').innerHTML = '<p class="as-sec">자료 연결을 확인할 수 없습니다. 담임목사(010-3501-8542)에게 종이 자료를 요청해 주세요.</p>';
      return;
    }
    render();
    $('assembly-nav').addEventListener('click', onSection);
    $('assembly-nav').addEventListener('keydown', onSectionKey);
    $('assembly-content').addEventListener('click', onSection);
    if (!EDIT_MODE) followLive();
    showSection(location.hash.slice(1), true);
    if (VIEW_ONLY) return;
    window.addEventListener('hashchange', () => showSection(location.hash.slice(1), true));
    $('assembly-print').addEventListener('click', () => window.print());
    if (!EDIT_MODE) return;
    $('assembly-content').addEventListener('click', onEditClick);
    $('assembly-content').addEventListener('input', () => { dirty = true; });
    $('assembly-editbar').addEventListener('click', onToolbar);
    $('assembly-editbar').addEventListener('change', onToolbar);
    window.addEventListener('beforeunload', e => { if (editing && dirty) { e.preventDefault(); e.returnValue = ''; } });
    window.addEventListener('ekodi:auth-state', checkManager);
    window.addEventListener('ekodi:auth-logout', () => { token = ''; editing = false; render(); });
    window.addEventListener('storage', e => { if (e.key === AUTH_KEY) checkManager(); });
    checkManager();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
