// 에코디교회 2026 연말 공동의회 — 교인용 회의 자료(개요 · 회의순서 · 2026 사역보고 · 2026 재정보고 · 2027 사역계획 · 2027 예산안 · 참석안내)
// 데이터는 assembly.json 한 곳에서만 관리하고, 확인되지 않은 값은 「확인필요」로 표시한다.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const NEED = '<span class="as-need">확인필요</span>';
  const mark = v => esc(v).replace(/확인필요/g, NEED);
  const won = n => n === null || n === undefined ? NEED : Number(n).toLocaleString('ko-KR');
  const sum = (rows, key) => rows.reduce((t, r) => t + Number(r[key] || 0), 0);
  const sumOrNull = (rows, key) => rows.every(r => typeof r[key] === 'number') ? sum(rows, key) : null;

  const TABS = [
    ['overview', '개요'],
    ['agenda', '회의순서'],
    ['report', '2026 사역보고'],
    ['finance', '2026 재정보고'],
    ['plan', '2027 사역계획'],
    ['budget', '2027 예산안'],
    ['attend', '참석안내']
  ];

  function overview(d) {
    const m = d.meeting;
    const rows = [
      ['회의명', esc(d.title)],
      ['일시', esc(m.dateLabel) + (m.dateConfirmed ? '' : ' ' + NEED)],
      ['광고', esc(m.announceBy)],
      ['장소', esc(m.venue)],
      ['회원', esc(m.members)],
      ['회장', esc(m.chair)],
      ['개회', esc(m.quorum)],
      ['의결', esc(m.vote)],
      ['주요 의안', '2027년 사역계획(안) · 2027년 예산(안) · 2026년 결산 감사위원 선정']
    ];
    return '<h2>개요</h2><p class="as-hint">2027년 표어 「' + esc(d.theme) + '」</p>'
      + '<dl class="as-plan">' + rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') + '</dl>'
      + '<ul class="as-basis">' + m.basis.map(b => '<li>' + mark(b) + '</li>').join('') + '</ul>';
  }

  function agenda(d) {
    return '<h2>회의순서</h2><p class="as-hint">' + esc(d.meeting.dateLabel) + ' · 의안은 출석 회원 과반수 찬성으로 의결합니다.</p>'
      + '<ol class="as-agenda">' + d.agenda.map(a => '<li><div><span class="as-kind k-' + esc(a.kind) + '">' + esc(a.kind) + '</span><strong>' + esc(a.title) + '</strong>'
        + (a.detail ? '<p>' + mark(a.detail) + '</p>' : '') + '</div></li>').join('') + '</ol>';
  }

  function report(d) {
    return '<h2>2026년 사역보고</h2><p class="as-hint">2026년 1월 ~ 12월 · 주보·교회 문서에 기록된 내용만 적었습니다.</p>'
      + '<h3>교인 현황</h3><div class="as-stats">' + d.members.map(x => '<div class="as-stat"><b>' + esc(x.value) + '</b>' + esc(x.label) + '<br><span>' + esc(x.note) + '</span></div>').join('') + '</div>'
      + '<h3>한 해의 발자취</h3><ol class="as-progress">' + d.progress.map(x => '<li' + (/확인필요/.test(x.detail) ? ' class="todo"' : '') + '><span class="period">' + esc(x.period) + '</span><div><strong>' + esc(x.title) + '</strong><p>' + mark(x.detail) + '</p></div></li>').join('') + '</ol>';
  }

  function financeRows(rows) {
    return rows.map(r => '<tr><th scope="row">' + esc(r.item) + '</th><td class="num">' + won(r.budget) + '</td><td class="num">' + won(r.actual) + '</td><td class="num">'
      + (typeof r.actual === 'number' ? Math.round(r.actual / (r.budget || 1) * 100) + '%' : '—') + '</td><td>' + mark(r.note) + '</td></tr>').join('');
  }

  function finance(d) {
    const b = d.budget2026;
    const inB = sum(b.income, 'budget'), exB = sum(b.expense, 'budget');
    const inA = sumOrNull(b.income, 'actual'), exA = sumOrNull(b.expense, 'actual');
    const head = '<thead><tr><th scope="col">항목</th><th scope="col" class="num">2026 예산(원)</th><th scope="col" class="num">실적(원)</th><th scope="col" class="num">집행률</th><th scope="col">비고</th></tr></thead>';
    return '<h2>2026년 재정 가결산 보고</h2><p class="as-hint">' + mark(b.approvalNote) + '</p>'
      + '<div class="as-table-wrap"><table class="as-table" aria-label="2026년 수입·지출 가결산">' + head + '<tbody>'
      + '<tr class="sec"><th colspan="5" scope="rowgroup">수입</th></tr>' + financeRows(b.income)
      + '<tr><th scope="row">수입 합계</th><td class="num"><strong>' + won(inB) + '</strong></td><td class="num"><strong>' + won(inA) + '</strong></td><td class="num">—</td><td></td></tr>'
      + '<tr class="sec"><th colspan="5" scope="rowgroup">지출</th></tr>' + financeRows(b.expense)
      + '<tr><th scope="row">지출 합계</th><td class="num"><strong>' + won(exB) + '</strong></td><td class="num"><strong>' + won(exA) + '</strong></td><td class="num">—</td><td></td></tr>'
      + '</tbody><tfoot><tr><th scope="row">차액(수입−지출)</th><td class="num">' + won(inB - exB) + '</td><td class="num">' + (inA !== null && exA !== null ? won(inA - exA) : NEED) + '</td><td></td><td>다음 해로 이월</td></tr></tfoot></table></div>'
      + '<ul class="as-notes">' + b.notes.map(n => '<li>' + mark(n) + '</li>').join('') + '</ul>';
  }

  function plan(d) {
    const p = d.plan2027;
    return '<h2>제1호 의안 · 2027년 사역계획(안)</h2>'
      + '<p class="as-motto">「' + esc(p.motto) + '」</p><p class="as-hint">에코디의 정신: ' + esc(p.spirit) + '</p>'
      + '<h3>네 가지 가치와 실천</h3><div class="as-values">' + p.values.map(v => '<article class="as-value"><h3>' + esc(v.name) + '</h3><span class="sub">' + esc(v.meaning) + ' · ' + esc(v.goal) + '</span><p>' + esc(v.how) + '</p></article>').join('') + '</div>'
      + '<h3>2027년 목표</h3><div class="as-stats">' + p.targets.map(t => '<div class="as-stat"><b>' + esc(t.value) + '</b>' + esc(t.label) + '</div>').join('') + '</div>'
      + '<h3>월별 계획</h3><div class="as-table-wrap"><table class="as-table as-fit" aria-label="2027년 월별 사역계획"><thead><tr><th scope="col">월</th><th scope="col">가치</th><th scope="col">계획</th></tr></thead><tbody>'
      + p.monthly.map(m => '<tr><th scope="row">' + esc(m.month) + '</th><td><span class="as-tag">' + esc(m.value) + '</span></td><td>' + esc(m.plan) + '</td></tr>').join('') + '</tbody></table></div>'
      + '<h3>운영 원칙</h3><ul class="as-notes">' + p.principles.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  }

  function diff(prev, amount) {
    const v = amount - prev;
    if (!v) return '—';
    return '<span class="' + (v > 0 ? 'up' : 'down') + '">' + (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString('ko-KR') + '</span>';
  }

  function budgetRows(rows) {
    return rows.map(r => '<tr><th scope="row">' + esc(r.item) + '</th><td class="num">' + won(r.prev) + '</td><td class="num"><strong>' + won(r.amount) + '</strong></td><td class="num">' + diff(r.prev, r.amount) + '</td><td>' + mark(r.basis) + '</td></tr>').join('');
  }

  function budget(d) {
    const b = d.budget2027;
    const tot = (rows, k) => sum(rows, k);
    const head = '<thead><tr><th scope="col">항목</th><th scope="col" class="num">2026 예산</th><th scope="col" class="num">2027 예산(안)</th><th scope="col" class="num">증감</th><th scope="col">산출 근거</th></tr></thead>';
    return '<h2>제2호 의안 · 2027년 예산(안)</h2><p class="as-hint">' + mark(b.basis) + ' (단위: 원)</p>'
      + '<div class="as-table-wrap"><table class="as-table" aria-label="2027년 예산안">' + head + '<tbody>'
      + '<tr class="sec"><th colspan="5" scope="rowgroup">수입</th></tr>' + budgetRows(b.income)
      + '<tr><th scope="row">수입 합계</th><td class="num">' + won(tot(b.income, 'prev')) + '</td><td class="num"><strong>' + won(tot(b.income, 'amount')) + '</strong></td><td class="num">' + diff(tot(b.income, 'prev'), tot(b.income, 'amount')) + '</td><td></td></tr>'
      + '<tr class="sec"><th colspan="5" scope="rowgroup">지출</th></tr>' + budgetRows(b.expense)
      + '<tr><th scope="row">지출 합계</th><td class="num">' + won(tot(b.expense, 'prev')) + '</td><td class="num"><strong>' + won(tot(b.expense, 'amount')) + '</strong></td><td class="num">' + diff(tot(b.expense, 'prev'), tot(b.expense, 'amount')) + '</td><td></td></tr>'
      + '</tbody><tfoot><tr><th scope="row">차액</th><td class="num">' + won(tot(b.income, 'prev') - tot(b.expense, 'prev')) + '</td><td class="num">' + won(tot(b.income, 'amount') - tot(b.expense, 'amount')) + '</td><td></td><td>수입과 지출 균형</td></tr></tfoot></table></div>'
      + '<p class="as-hint">2026년 예산은 노회 동반성장 자립화교회 지원신청 서류의 「연도별 결산 및 교인현황」 2026년 예산 열을 옮긴 값입니다.</p>'
      + '<ul class="as-notes">' + b.notes.map(n => '<li>' + mark(n) + '</li>').join('') + '</ul>';
  }

  function attend(d) {
    return '<h2>참석안내</h2>'
      + '<dl class="as-plan"><div><dt>일시</dt><dd>' + esc(d.meeting.dateLabel) + (d.meeting.dateConfirmed ? '' : ' ' + NEED) + '</dd></div>'
      + '<div><dt>장소</dt><dd>' + esc(d.meeting.venue) + '</dd></div>'
      + '<div><dt>의결권</dt><dd>세례교인(입교인)이 의결에 참여합니다. 다른 교인과 이웃도 참관하며 함께 기도할 수 있습니다.</dd></div>'
      + '<div><dt>미리 읽기</dt><dd>「2026 재정보고」와 「2027 예산안」을 미리 읽고 오시면 회의 시간이 짧아집니다. 「전체 자료 인쇄」로 종이 자료를 만들 수 있습니다.</dd></div>'
      + '<div><dt>질문</dt><dd class="as-contact">회의 전에 궁금한 점은 담임목사에게 <a href="tel:010-3501-8542">010-3501-8542</a> 또는 <a href="mailto:ekodichurch@gmail.com">ekodichurch@gmail.com</a>으로 보내 주세요.</dd></div></dl>'
      + '<p class="as-hint">온라인(EKODI Live) 참여자의 의결 참여 방식은 ' + NEED + '입니다. 정해지면 이 페이지에 알려 드립니다.</p>';
  }

  const RENDER = {overview, agenda, report, finance, plan, budget, attend};

  function select(key, focus) {
    if (!RENDER[key]) key = 'overview';
    document.querySelectorAll('#assembly-tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === key)));
    document.querySelectorAll('.as-panel').forEach(p => { p.hidden = p.dataset.panel !== key; });
    if (focus) history.replaceState(null, '', '#' + key);
  }

  async function start() {
    const content = $('assembly-content');
    let d;
    try {
      const res = await fetch('/ekodichurch/assembly/2026/assembly.json', {cache: 'no-cache', credentials: 'same-origin'});
      if (!res.ok) throw new Error('http_' + res.status);
      d = await res.json();
      if (!d || !d.meeting || !Array.isArray(d.agenda)) throw new Error('invalid');
    } catch {
      $('assembly-meta').textContent = '회의 자료를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
      content.innerHTML = '<p class="as-panel">자료 연결을 확인할 수 없습니다. 담임목사(010-3501-8542)에게 종이 자료를 요청해 주세요.</p>';
      return;
    }
    $('assembly-title').textContent = d.title;
    $('assembly-lead').textContent = d.subtitle;
    $('assembly-meta').textContent = d.meeting.dateLabel + (d.meeting.dateConfirmed ? '' : ' (안)') + ' · 에코디교회 예배실';
    if (d.status !== 'final') {
      const n = $('assembly-draft');
      n.hidden = false;
      n.innerHTML = '<strong>회의 자료 초안</strong> · 공동의회 의결 전 자료입니다. 빨간 「확인필요」 표시는 통장 거래내역·회의록 서명본으로 확인한 뒤 채웁니다.';
    }
    const tabs = $('assembly-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.innerHTML = TABS.map(([k, label]) => '<button type="button" role="tab" data-tab="' + k + '" aria-controls="panel-' + k + '" aria-selected="false">' + label + '</button>').join('');
    content.innerHTML = TABS.map(([k]) => '<section class="as-panel" role="tabpanel" id="panel-' + k + '" data-panel="' + k + '" hidden>' + RENDER[k](d) + '</section>').join('');
    tabs.addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) select(b.dataset.tab, true); });
    window.addEventListener('hashchange', () => select(location.hash.slice(1), false));
    $('assembly-print').addEventListener('click', () => window.print());
    select(location.hash.slice(1), false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
