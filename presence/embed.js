// 마이페이지 사이트관리 › 현장 출결 안에 열렸을 때(같은 사이트 프레임, ?embed=my): 교회 머리글·바닥글은 바깥 페이지가 보여 준다.
(() => {
  if (window.top === window || new URLSearchParams(location.search).get('embed') !== 'my') return;
  document.documentElement.dataset.presenceEmbed = 'my';
  const style = document.createElement('style');
  style.textContent = 'html[data-presence-embed="my"] .site-header,html[data-presence-embed="my"] .site-footer,html[data-presence-embed="my"] .church-footer{display:none!important}html[data-presence-embed="my"] body{padding-top:0!important;background:transparent}html[data-presence-embed="my"] main.wrap{padding-top:12px}';
  document.head.append(style);
  // 로그인은 프레임이 아니라 바깥 창에서 한다.
  document.addEventListener('DOMContentLoaded', () => { const a = document.getElementById('login'); if (a) a.target = '_top'; });
})();
