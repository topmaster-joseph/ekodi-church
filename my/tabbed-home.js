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
  // 예배설정·방송설정 (2026-12-20): 예전 예배·방송 탭을 둘로 나눴다. 예전 주소는 새 탭으로 연다.
  const LEGACY_TABS = { prep: 'worship', service: 'worship', live: 'broadcast', studio: 'broadcast' };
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
  function selectMain(name, { scroll = false, updateUrl = false } = {}) {
    if (LEGACY_TABS[name]) name = LEGACY_TABS[name];
    if (!kinds.has(name)) name = 'worship';
    selectGroup(tabs, name, 'memberTab', 'panel-');
    if (updateUrl) {
      const next = new URL(location.href);
      if (name === 'worship') next.searchParams.delete('tab');
      else next.searchParams.set('tab', name);
      // Preserve any existing handoff query and do not add identity to URL.
      history.replaceState(history.state, '', next.pathname + next.search + next.hash);
    }
    if (scroll) scrollTabsToTop();
    document.dispatchEvent(new CustomEvent('ekodi:member-tab', { detail: { name } }));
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
  attendance.forEach(button => {
    button.addEventListener('click', () => selectAttendance(button.dataset.attendanceTab));
    button.addEventListener('keydown', event => keyboard(event, attendance, 'attendanceTab', selectAttendance));
  });
  document.querySelectorAll('.church-mobile-nav nav a').forEach(link =>
    link.addEventListener('click', () => { const menu = link.closest('details'); if (menu) menu.open = false; }));
  // Header menu on the mypage switches tabs in place, so the header and the tab menu stay
  // the same (2026-12-12). Other pages are reached from the cards inside each tab.
  const HEADER_TABS = [
    [/\/ekodichurch\/devotion/, 'devotion'],
    [/\/live\/church\/?$|\/ekodichurch\/live/, 'broadcast'],
    [/\/ekodichurch\/(?:#worship|worship\/?$|#weekly-worship|weekly-worship)/, 'worship'],
    [/\/ekodichurch\/(?:notices|schedule|#together|together|community)|\/qtin\/church/, 'community']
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
  selectMain(new URLSearchParams(location.search).get('tab'));
  selectAttendance('service');
})();
