// 송구영신모임 순서지: 고정 탭. 누르면 해당 내용만 보인다. 스크립트가 없으면 전체가 이어서 보인다.
(() => {
  const main = document.querySelector('.ng-main'), nav = document.querySelector('.ng-jump');
  const tabs = [...nav.querySelectorAll('[role=tab]')], ids = tabs.map(t => t.hash.slice(1));
  const header = document.querySelector('.site-header');
  const place = () => {
    const fixed = header && /fixed|sticky/.test(getComputedStyle(header).position);
    main.style.setProperty('--ng-top', (fixed ? Math.round(header.getBoundingClientRect().height) : 0) + 'px');
  };
  function show(id, move) {
    if (!ids.includes(id)) id = ids[0];
    for (const t of tabs) {
      const on = t.hash === '#' + id;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.hash.slice(1)).classList.toggle('is-on', on);
    }
    if (!move) return;
    // 메뉴가 고정된 상태에서 새 내용의 첫 줄부터 보이게 한다.
    const panel = document.getElementById(id), top = parseFloat(main.style.getPropertyValue('--ng-top')) || 0;
    const y = panel.getBoundingClientRect().top + scrollY - top - nav.offsetHeight - 16;
    if (scrollY > y) scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  }
  main.classList.add('ng-tabs'); place();
  if (header && 'ResizeObserver' in window) new ResizeObserver(place).observe(header);
  addEventListener('resize', place);
  main.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !ids.includes(a.hash.slice(1))) return;
    e.preventDefault(); history.replaceState(null, '', a.hash); show(a.hash.slice(1), true);
  });
  nav.addEventListener('keydown', e => {
    const i = tabs.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (i < 0 || !d) return;
    e.preventDefault(); const t = tabs[(i + d + tabs.length) % tabs.length]; t.focus(); t.click();
  });
  addEventListener('hashchange', () => show(location.hash.slice(1), true));
  document.getElementById('ng-print').addEventListener('click', () => print());
  show(location.hash.slice(1), false);
})();
