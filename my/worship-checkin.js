// 주보 출석 QR → 마이페이지 「헌금/출결」 (EKODI-PRESENCE-WORSHIP-QR-002, 2026-12-20, owner request).
// The bulletin QR (/checkin?site=church…) now lands here as
//   /ekodichurch/my/?tab=records&checkin=worship&w=YYYY-MM-DD
// Signed-in members are checked in to that Sunday's worship right on this tab (EKODI Presence
// worship_check_in — the server decides membership, the date window and duplicates), and their
// attendance list below refreshes. Signed-out visitors sign in and come back to the same address.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  let date = params.get('w') || '';
  if (params.get('checkin') !== 'worship' || !/^20\d{2}-\d{2}-\d{2}$/.test(date)) return;
  // 2026-12-27: 지난 주보(예: 12/20)의 QR이나 저장된 옛 주소로 들어와도 이번 주일(오늘이 주일이면 오늘) 출석으로 맞춘다.
  {
    const now = new Date(Date.now() + 9 * 3600e3);
    const sunday = new Date(now); sunday.setUTCDate(now.getUTCDate() - now.getUTCDay());
    const current = sunday.toISOString().slice(0, 10);
    if (date < current) {
      date = current; params.set('w', date);
      try { history.replaceState(null, '', location.pathname + '?' + params.toString() + location.hash); } catch { /* 주소 표시만 못 바꿈 */ }
    }
  }
  const panel = document.getElementById('panel-records');
  if (!panel) return;

  const API = '/checkin/api?tenant=ekodi-church';
  const PK = 'sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const [, month, day] = date.split('-').map(Number);
  const label = month + '월 ' + day + '일 주일예배';
  const MESSAGES = {
    worship_not_today: ['이 QR은 ' + label + ' 전용입니다', '출석 체크는 그 주일 00시 01분부터 23시 59분까지 가능합니다.'],
    worship_date_invalid: ['QR 정보를 읽을 수 없습니다', '이번 주 주보의 출석 QR을 다시 찍어 주세요.'],
    qr_session_not_open: ['출석이 마감되었습니다', label + ' 출석 접수가 끝났습니다. 담당자에게 말씀해 주세요.'],
    identity_required: ['이메일 인증이 필요합니다', '이메일이 확인된 계정으로 로그인해 주세요.']
  };

  const card = document.createElement('section');
  card.className = 'worship-checkin';
  card.id = 'worshipCheckin';
  card.setAttribute('aria-live', 'polite');
  card.innerHTML = '<p class="worship-checkin-kicker">주보 QR 출석</p><h3></h3><p class="worship-checkin-text"></p><div class="worship-checkin-actions"></div>';
  const heading = panel.querySelector('.member-panel-heading');
  (heading ? heading.after(card) : panel.prepend(card));
  const h = card.querySelector('h3');
  const text = card.querySelector('.worship-checkin-text');
  const actions = card.querySelector('.worship-checkin-actions');

  function show(title, body, tone, buttons = []) {
    card.dataset.tone = tone || 'info';
    h.textContent = title;
    text.textContent = body;
    actions.replaceChildren(...buttons);
  }
  function link(textValue, href, primary) {
    const a = document.createElement('a');
    a.href = href; a.textContent = textValue;
    a.className = primary ? 'worship-checkin-btn primary' : 'worship-checkin-btn';
    return a;
  }
  function button(textValue, onClick) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'worship-checkin-btn primary'; b.textContent = textValue;
    b.addEventListener('click', onClick);
    return b;
  }
  function loginHref() {
    return 'https://ekodi.kr/auth/?site=church&direct=1&return_to=' + encodeURIComponent(location.href.split('#')[0]);
  }
  // The page's own sign-in button also comes back to this check-in address.
  const pageLogin = document.getElementById('loginAction');
  if (pageLogin) pageLogin.href = loginHref();
  function settle() {
    // Done: drop the one-time check-in marker so a reload only shows the records.
    const next = new URL(location.href);
    next.searchParams.delete('checkin'); next.searchParams.delete('w'); next.searchParams.set('tab', 'records');
    history.replaceState(history.state, '', next.pathname + next.search);
  }
  function refreshList() {
    const slot = document.getElementById('inlineAttendance');
    if (slot && slot.dataset.loaded === 'yes') { slot.dataset.loaded = ''; }
    window.EkodiInlinePages?.check?.();
  }

  async function token() {
    for (let i = 0; i < 20 && typeof window.ekodiChurchToken !== 'function'; i++) await new Promise(r => setTimeout(r, 100));
    try { return typeof window.ekodiChurchToken === 'function' ? await window.ekodiChurchToken() : ''; } catch { return ''; }
  }

  async function run() {
    show(label + ' 출석을 확인하고 있습니다', '에코디 계정으로 에코디교회 교인 여부를 확인합니다…', 'info');
    const t = await token();
    if (!t) {
      show(label + ' 출석', '에코디 계정(구글·카카오·네이버·이메일)으로 로그인하면 교인은 이 화면에서 바로 출석됩니다. 처음 오신 분은 교회 소개와 등록 안내를 받습니다.', 'info',
        [link('로그인하고 출석하기', loginHref(), true)]);
      return;
    }
    let response = null; let data = {};
    try {
      response = await fetch(API, {
        method: 'POST', cache: 'no-store',
        headers: { apikey: PK, authorization: 'Bearer ' + t, 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'worship_check_in', data: { date } })
      });
      data = await response.json().catch(() => ({}));
    } catch { response = null; }
    if (!response) { show('지금은 출석을 처리하지 못했습니다', '인터넷 연결을 확인하고 다시 시도해 주세요.', 'bad', [button('다시 시도', run)]); return; }
    if (response.status === 401) {
      show('다시 로그인해 주세요', '로그인이 만료되었습니다. 다시 로그인하면 이 화면에서 바로 출석됩니다.', 'bad', [link('다시 로그인하기', loginHref(), true)]);
      return;
    }
    if (response.status === 200 && data.result === 'not_member') {
      show('에코디교회에 오신 것을 환영합니다', (data.name ? data.name + '님, ' : '') + '아직 에코디교회 교인정보가 연결되지 않았습니다. 교회 소개를 보시고 교인 등록·연결을 해 주세요.', 'wait',
        [link('교회 소개 보기', '/ekodichurch/', false), link('교인 등록·연결하기', '/ekodichurch/my/?tab=records&link=1', true)]);
      settle();
      return;
    }
    if (response.status === 200 && data.result === 'checked_in') {
      show((data.name || '') + '님, 출석되었습니다', '✔ ' + label + (data.status === 'late' ? ' · 지각' : '') + ' — 아래 출결 현황에 바로 반영되었습니다.', 'ok');
      settle(); refreshList();
      return;
    }
    if (response.status === 200 && data.result === 'already') {
      show('이미 출석으로 기록되어 있습니다', '✔ ' + (data.name ? data.name + ' · ' : '') + label, 'ok');
      settle(); refreshList();
      return;
    }
    const m = MESSAGES[data.error];
    if (m) { show(m[0], m[1], 'bad'); settle(); return; }
    show('지금은 출석을 처리하지 못했습니다', '잠시 후 다시 시도해 주세요. 계속되면 담당자에게 말씀해 주세요. (코드 ' + (data.error || response.status) + ')', 'bad', [button('다시 시도', run)]);
  }
  run();
})();
