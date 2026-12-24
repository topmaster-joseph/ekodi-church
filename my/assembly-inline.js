// 마이페이지 「공동의회」 탭: 처음 열 때만 공동의회 화면의 스타일과 스크립트를 불러와 이 자리에 회원용으로 그린다.
// 자료 원본·그리는 방식은 /ekodichurch/assembly/2026/ 과 하나다(따로 복사하지 않는다).
(() => {
  'use strict';
  const BASE = '/ekodichurch/assembly/2026/';
  const V = '20261224a';
  const panel = document.getElementById('panel-assembly');
  if (!panel) return;
  let loaded = false;
  function open() {
    if (loaded || panel.hidden) return;
    loaded = true;
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = BASE + 'assembly.css?v=' + V;
    const script = document.createElement('script');
    script.src = BASE + 'assembly.js?v=' + V;
    script.dataset.view = 'member';
    script.addEventListener('error', () => {
      loaded = false; script.remove(); css.remove();
      document.getElementById('assembly-meta').textContent = '회의 자료를 불러오지 못했습니다. 아래 전체 화면에서 확인해 주세요.';
    });
    document.head.append(css);
    document.body.append(script);
  }
  // 탭 클릭·주소(?tab=assembly)·뒤로 가기 어느 쪽으로 열려도 같은 방식으로 불러온다.
  new MutationObserver(open).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  open();
})();
