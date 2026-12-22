// A local, accessible tab interface: never fetches private Person data or broadens server roles.
(() => {
  'use strict';
  const root = document.getElementById('memberTabs');
  const header = document.querySelector('header.site-header');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[data-member-tab]')];
  const kinds = new Set(tabs.map(node => node.dataset.memberTab));
  const attendance = [...document.querySelectorAll('[data-attendance-tab]')];
  const attendanceKinds = new Set(attendance.map(node => node.dataset.attendanceTab));
  // 예배·방송: 메뉴는 바로가기 탭 버튼이고, 예배준비실(관리자)만 이 자리에서 펼쳐진다.
  const worship = [...document.querySelectorAll('[data-worship-tab]')];
  const worshipKinds = new Set(worship.map(node => node.dataset.worshipTab));
  const worshipPanel = name => name === 'prep' ? 'panel-prep' : 'worship-panel-' + name;

  function selectGroup(buttons, name, dataKey, panelPrefix) {
    if (!buttons.some(item => item.dataset[dataKey] === name)) return false;
    for (const button of buttons) {
      const selected = button.dataset[dataKey] === name;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(panelPrefix + button.dataset[dataKey]);
      if (panel) panel.hidden = !selected;
    }
    return true;
  }
  function scrollTabsToTop() {
    const offset = header?.getBoundingClientRect().height || 0;
    const top = root.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  }
  function selectWorship(name) {
    if (!worshipKinds.has(name)) name = 'service';
    for (const button of worship) {
      const selected = button.dataset.worshipTab === name;
      button.setAttribute('aria-selected', String(selected));
      button.setAttribute('aria-pressed', String(selected));
      const panel = document.getElementById(worshipPanel(button.dataset.worshipTab));
      if (panel) panel.hidden = !selected;
    }
    return name;
  }
  function selectMain(name, { scroll = false, updateUrl = false } = {}) {
    // 나의 헌금·나의 출결은 「헌금/출결」 한 탭으로 합쳤다(2026-12-20). 예전 주소도 그 탭으로 연다.
    if (name === 'giving' || name === 'attendance') name = 'records';
    // 예전 주소(?tab=live, ?tab=prep)는 예배·방송 탭의 해당 세부 탭으로 연다.
    let sub = '';
    if (worshipKinds.has(name) && name !== 'service') { sub = name; name = 'worship'; }
    // 2026-12-20 소유자 지시: 마이페이지에는 교인용 메뉴만. 머리글과 겹치던 「예배·방송」 탭은 없앴다. 첫 탭은 공지사항(2026-12-23).
    if (!kinds.has(name)) name = tabs[0]?.dataset.memberTab || 'notices';
    selectGroup(tabs, name, 'memberTab', 'panel-');
    if (name === 'worship') sub = selectWorship(sub || currentWorship());
    if (updateUrl) {
      const next = new URL(location.href);
      const key = name === 'worship' ? (sub === 'service' ? '' : sub) : name === tabs[0]?.dataset.memberTab ? '' : name;
      if (name !== 'devotion') next.searchParams.delete('date');
      next.searchParams.delete('link');
      if (!key) next.searchParams.delete('tab');
      else next.searchParams.set('tab', key);
      // Preserve any existing handoff query and do not add identity to URL.
      history.replaceState(history.state, '', next.pathname + next.search + next.hash);
    }
    if (scroll) scrollTabsToTop();
  }
  function currentWorship() {
    return worship.find(button => button.getAttribute('aria-selected') === 'true')?.dataset.worshipTab || 'service';
  }
  function selectAttendance(name) {
    if (attendanceKinds.has(name)) selectGroup(attendance, name, 'attendanceTab', 'attendance-panel-');
  }
  function keyboard(event, buttons, key, activate) {
    const index = buttons.indexOf(event.currentTarget);
    if (index < 0) return;
    const next = event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? (index + 1) % buttons.length
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? (index + buttons.length - 1) % buttons.length
        : event.key === 'Home' ? 0
          : event.key === 'End' ? buttons.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    buttons[next].focus();
    activate(buttons[next].dataset[key]);
  }
  tabs.forEach(button => {
    button.addEventListener('click', () => selectMain(button.dataset.memberTab, { scroll: true, updateUrl: true }));
    button.addEventListener('keydown', event => keyboard(event, tabs, 'memberTab', name =>
      selectMain(name, { scroll: true, updateUrl: true })));
  });
  worship.forEach(button => {
    // 다시 누르면 접는다.
    button.addEventListener('click', () => {
      const name = currentWorship() === button.dataset.worshipTab ? 'service' : button.dataset.worshipTab;
      selectWorship(name); selectMain('worship', { updateUrl: true });
    });
  });
  attendance.forEach(button => {
    button.addEventListener('click', () => selectAttendance(button.dataset.attendanceTab));
    button.addEventListener('keydown', event => keyboard(event, attendance, 'attendanceTab', selectAttendance));
  });
  document.querySelectorAll('.church-mobile-nav nav a').forEach(link =>
    link.addEventListener('click', () => { const menu = link.closest('details'); if (menu) menu.open = false; }));
  // Header menu on the mypage switches tabs in place, so the header and the tab menu stay
  // the same (2026-12-12). Other pages are reached from the cards inside each tab.
  const HEADER_TABS = [
    [/\/ekodichurch\/notices/, 'notices'],
    [/\/ekodichurch\/devotion/, 'devotion'],
    [/\/ekodichurch\/(?:#worship|worship\/?$|weekly-worship|live)|\/live\/church/, 'worship'],
    [/\/ekodichurch\/(?:schedule|#together|together|community)|\/qtin\/church/, 'community']
  ];
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    const shell = link?.closest('header');
    if (!link || !shell || link.closest('.brand') || link.closest('[data-ekodi-header-actions]')) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    let url; try { url = new URL(link.href, location.href); } catch { return; }
    if (url.origin !== location.origin) return;
    const hit = HEADER_TABS.find(([pattern]) => pattern.test(url.pathname + url.hash));
    if (!hit || !kinds.has(hit[1])) return;
    event.preventDefault();
    const menu = link.closest('details'); if (menu) menu.open = false;
    const toggle = document.querySelector('.menu-button[aria-expanded="true"]');
    if (toggle) toggle.click();
    selectMain(hit[1], { scroll: true, updateUrl: true });
  }, true);
  window.addEventListener('popstate', () => {
    const next = new URLSearchParams(location.search).get('tab');
    selectMain(next);
  });
  const initial = new URLSearchParams(location.search);
  // 매일묵상 날짜 이동(?date=YYYY-MM-DD)은 매일묵상 탭으로 연다(devotion-inline.js).
  selectMain(initial.get('tab') || (/^\d{4}-\d{2}-\d{2}$/.test(initial.get('date') || '') ? 'devotion' : null));
  selectAttendance('service');
})();
