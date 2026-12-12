// 담당 업무 (SITE-MY-DEDICATED-MENU-001, 2026-12-12 소유자 지시)
// 교회 관리자 화면의 전용메뉴는 마이페이지에서 로그인 계정의 권한에 맞게 보인다.
// 메뉴 목록은 에코디 공통 모듈(/shell/site-member-menu.js)이 서버 권한 확인 결과로 그리고,
// 이 파일은 그 결과에 맞춰 「담당 업무」 탭을 보이거나 숨길 뿐이다(권한을 주지 않는다).
(() => {
  'use strict';
  const tab = document.getElementById('tab-work');
  const panel = document.getElementById('panel-work');
  if (!tab || !panel) return;
  const params = new URLSearchParams(location.search);
  const wanted = params.get('tab') === 'work' || location.hash === '#site-member-menu';
  let settled = false;
  function show(on) {
    settled = true;
    tab.hidden = !on;
    if (!on) {
      // 권한이 없는데 ?tab=work 로 들어오면 빈 화면 대신 기본 탭을 연다.
      if (tab.getAttribute('aria-selected') === 'true') document.getElementById('tab-worship')?.click();
      return;
    }
    if (wanted && tab.getAttribute('aria-selected') !== 'true') tab.click();
  }
  window.addEventListener('ekodi:site-member-menu', event => {
    const detail = event.detail || {};
    if (detail.subject && detail.subject !== 'ekodi-church') return;
    show(Number(detail.count || 0) > 0 || Number(detail.tools || 0) > 0);
  });
  // 공통 모듈이 응답하지 않으면 빈 탭을 남기지 않는다.
  setTimeout(() => { if (!settled) show(false); }, 12000);
})();
