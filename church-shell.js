// EKODI Church shared shell.
// 1) Sub-pages always show the same header menu and footer as the church
//    homepage: they are copied from the live homepage at load time, so a menu
//    or footer change on the homepage reaches every page without edits.
// 2) The header stays fixed at the top while scrolling on every church page.
(() => {
  'use strict';
  // SITE-MENU-UX-001 (2026-12-13 소유자 지시): 모든 사이트 공통 메뉴 규칙(햄버거 3줄 · 메뉴 밖을 누르면 닫힘).
  // 공유 셸(ekodi.kr/shell)의 같은 스크립트를 한 번만 붙인다.
  if (!document.querySelector('script[data-ekodi-site-menu-close]') && !window.__ekodiSiteMenuClose) {
    const menuScript = document.createElement('script');
    menuScript.src = '/shell/site-menu-close.js';
    menuScript.defer = true;
    menuScript.dataset.ekodiSiteMenuClose = 'v1';
    (document.head || document.documentElement).appendChild(menuScript);
  }
  const HOME = '/ekodichurch/';
  const header = document.querySelector('header.site-header');
  const isHome = location.pathname === HOME || location.pathname === '/ekodichurch' || location.pathname === '/ekodichurch/index.html';

  function pinHeader() {
    if (!header) return;
    const position = getComputedStyle(header).position;
    // sticky is unreliable here (ancestor overflow rules), so pin with fixed and
    // keep the page's layout with a spacer when the header used to take space.
    if (position !== 'absolute' && position !== 'fixed') {
      const spacer = document.createElement('div');
      spacer.className = 'church-shell-spacer';
      spacer.setAttribute('aria-hidden', 'true');
      const size = () => {
        const next = header.offsetHeight + 'px';
        if (spacer.style.height !== next) spacer.style.height = next;
      };
      header.after(spacer);
      size();
      window.addEventListener('resize', size, { passive: true });
      // The header can grow after load (shared member/language controls, fonts,
      // translated labels). Keep the spacer equal to the live header height so
      // the fixed header never covers the greeting.
      if ('ResizeObserver' in window) new ResizeObserver(size).observe(header);
      window.addEventListener('ekodi:user-header-ready', size);
      window.addEventListener('load', size, { once: true });
    }
    // Page stylesheets use !important on the header, so pin with priority too.
    for (const [key, value] of [['position', 'fixed'], ['top', '0'], ['left', '0'], ['right', '0'], ['z-index', '60']]) header.style.setProperty(key, value, 'important');
    // Pick a backdrop that keeps the header's own text readable.
    const ink = (getComputedStyle(header.querySelector('.brand strong') || header).color.match(/\d+/g) || [255, 255, 255]).slice(0, 3).map(Number);
    const lightInk = (0.2126 * ink[0] + 0.7152 * ink[1] + 0.0722 * ink[2]) / 255 > 0.5;
    header.classList.add(lightInk ? 'church-shell-ink-light' : 'church-shell-ink-dark');
    const solid = () => header.classList.toggle('church-shell-solid', window.scrollY > 24);
    solid();
    window.addEventListener('scroll', solid, { passive: true });
  }

  const style = document.createElement('style');
  style.textContent = '.site-header.church-shell-solid{backdrop-filter:saturate(140%) blur(10px);-webkit-backdrop-filter:saturate(140%) blur(10px);box-shadow:0 6px 24px #0000001f}.site-header.church-shell-solid.church-shell-ink-light{background:rgba(18,49,43,.96)!important}.site-header.church-shell-solid.church-shell-ink-dark{background:rgba(250,249,245,.97)!important}';
  document.head.appendChild(style);
  pinHeader();

  // Visit totals are site-scoped and anonymous. The shared gateway may already
  // attach these two scripts; check the actual DOM to avoid duplicate beacons.
  function mountNativeVisitSummary() {
    if (!document.querySelector('footer[data-ekodi-service-footer]')) return;
    if (/^\/ekodichurch\/admin(?:\/|$)/.test(location.pathname)) return;
    // SITE-CHROME-UNIFY-002 (2026-12-31 소유자 지시: 마이페이지 푸터도 사이트 푸터와 동일하게): 개인 화면은 공개 집계를
    // 보여 주기만 하고, 방문 기록(beacon)은 남기지 않는다.
    const personal = /^\/ekodichurch\/my(?:\/|$)/.test(location.pathname);
    // The shared footer summary and beacon only run on a declared public
    // surface; Church pages must declare it or the footer stays blank.
    const html = document.documentElement;
    if (!html.dataset.ekodiShellSurface && !html.dataset.ekodiUserSurface) html.dataset.ekodiShellSurface = 'public';
    if (window.__EKODI_USER_UI_FOOTER_BOOTED) { window.EKODIUserUIFooter?.refresh?.(); return; }
    if (document.querySelector('script[src*="/shell/user-ui-footer.js"]')) return;
    const beacon = document.createElement('script');
    beacon.src = 'https://ekodi.kr/shell/native-visit-beacon.js';
    beacon.defer = true;
    beacon.dataset.churchNativeBeacon = 'site';
    const footer = document.createElement('script');
    footer.src = 'https://ekodi.kr/shell/user-ui-footer.js';
    footer.defer = true;
    footer.dataset.churchNativeFooter = 'site';
    document.head.append(...(personal ? [footer] : [beacon, footer]));
  }
  mountNativeVisitSummary();

  // 계정·관리 버튼(로그인·「전체관리」·「사이트관리」·로그아웃)은 홈뿐 아니라 교회 모든 사용자 화면 머리글에 같게 보인다.
  // 버튼은 서버가 확인한 권한일 때만 보이며, 실제 권한은 각 관리 화면이 다시 확인한다.
  function mountAccountControls() {
    if (!header || header.querySelector('[data-church-account]')) return;
    if (/^\/ekodichurch\/admin(?:\/|$)/.test(location.pathname)) return;
    if (!document.querySelector('link[href*="church-account-header.css"]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = '/ekodichurch/church-account-header.css?v=20261227a';
      document.head.appendChild(css);
    }
    if (document.querySelector('script[src*="church-account-header.js"]')) return;
    const script = document.createElement('script');
    script.src = '/ekodichurch/church-account-header.js?v=20261227a';
    script.defer = true;
    script.dataset.churchAccountHeader = 'shell';
    document.head.appendChild(script);
  }
  mountAccountControls();
  if (isHome) return;

  const absolutize = root => root.querySelectorAll('a[href^="#"]').forEach(a => {
    const hash = a.getAttribute('href');
    a.setAttribute('href', hash === '#top' ? '#top' : HOME + hash);
  });

  async function syncFromHome() {
    const response = await fetch(HOME, { credentials: 'same-origin' });
    if (!response.ok) return;
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const homeNav = doc.querySelector('header.site-header #main-nav');
    const nav = document.querySelector('header.site-header #main-nav');
    if (homeNav && nav) {
      // 언어 선택은 이 페이지가 붙인 것이다. 메뉴를 바꾸는 같은 순간에 되돌려 놓아 잠깐도 사라지지 않게 한다.
      const language = nav.querySelector('[data-ekodi-language-control]');
      nav.innerHTML = homeNav.innerHTML;
      if (language && !nav.querySelector('[data-ekodi-language-control]')) nav.append(language);
      absolutize(nav);
      const here = location.pathname.replace(/index\.html$/, '');
      nav.querySelectorAll('a').forEach(a => {
        const path = new URL(a.href, location.href).pathname;
        if (path !== HOME && here.startsWith(path)) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }
    const homeFooter = doc.querySelector('footer[data-ekodi-service-footer]');
    const footer = document.querySelector('footer[data-ekodi-service-footer]');
    if (homeFooter && footer) {
      footer.innerHTML = homeFooter.innerHTML;
      absolutize(footer);
    }
  }
  syncFromHome().catch(() => { /* keep the page's own header/footer on failure */ });
})();
