// 2026-12-12: 에코디교회 방송은 EKODI Live 방송모듈(/live/church/) 하나로 통일한다.
// 예전 구형 방송실 주소로 들어와도 같은 질의(mode·activity·date)를 유지한 채 바로 옮긴다.
// 로그인 토큰이 담길 수 있는 주소의 # 부분은 넘기지 않는다.
(() => {
  'use strict';
  if (/^\/live\/church\//.test(location.pathname)) return;
  location.replace('/live/church/' + location.search);
})();
