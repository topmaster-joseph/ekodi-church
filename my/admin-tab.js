// 사이트관리 inside 마이페이지 (SITE-ADMIN-HUB-001, 2026-12-13 소유자 지시):
// 헤더 「사이트관리」는 이 탭(/ekodichurch/my/?tab=admin)으로 온다. 교회 머리글·바닥글은 그대로 두고,
// 구체적인 사이트관리 메뉴(공통+전용)는 에코디 공통 모듈(/shell/site-admin-hub.js)이 서버 권한 확인 결과로 그리고,
// 각 관리 화면은 같은 출처 프레임(?embed=my)에서 본문만 연다. 이 파일은 탭 표시 여부만 정한다(권한을 주지 않는다).
// 교회 등록 관리(목회자 도구)도 이 탭 안으로 옮긴다.
(() => {
  'use strict';
  const tab = document.getElementById('tab-admin');
  const panel = document.getElementById('panel-admin');
  if (!tab || !panel) return;
  const wanted = new URLSearchParams(location.search).get('tab') === 'admin';
  let settled = false;
  function moveMinisterTools() {
    const box = document.getElementById('churchMembership');
    const target = document.getElementById('adminMembership');
    if (box && target && box.parentElement !== target) target.appendChild(box);
  }
  function show(on) {
    settled = true;
    tab.hidden = !on;
    if (!on) {
      panel.hidden = true;
      if (tab.getAttribute('aria-selected') === 'true') document.querySelector('#memberTabs [data-member-tab]:not([hidden])')?.click();
      return;
    }
    moveMinisterTools();
    if (wanted && tab.getAttribute('aria-selected') !== 'true') tab.click();
  }
  window.addEventListener('ekodi:site-admin-hub', event => {
    const detail = event.detail || {};
    if (detail.subject && detail.subject !== 'ekodi-church') return;
    show(Number(detail.count || 0) > 0 || detail.platformAdmin === true);
  });
  setTimeout(() => { if (!settled) show(false); }, 12000);
})();
