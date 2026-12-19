// 마이페이지 「매일묵상」 탭(2026-12-19): 누르면 오늘의 묵상(본문·묵상시·기도·질문·실천)을 이 탭 안에서 바로 보여 준다.
// 공용 매일묵상 모듈(/bible/devotion.js)을 처음 열 때 한 번만 불러온다. 날짜 이동 주소는 ?date=YYYY-MM-DD로
// 마이페이지에 머물며, 그 주소로 다시 열면 매일묵상 탭이 열린다(tabbed-home.js).
(() => {
  'use strict';
  const panel = document.getElementById('panel-devotion');
  const slot = document.getElementById('inlineDevotion');
  if (!panel || !slot) return;
  let loaded = false;
  function load() {
    if (loaded || panel.hidden) return;
    loaded = true;
    for (const href of ['/bible/devotion.css', '/ekodichurch/devotion/devotion.css']) {
      if (document.querySelector(`link[href^="${href}"]`)) continue;
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = href;
      document.head.append(css);
    }
    const mount = document.createElement('div');
    mount.dataset.ekodiDevotion = '';
    mount.dataset.base = '/ekodichurch/my/';
    mount.dataset.dateMode = 'query';
    mount.dataset.siteLabel = '에코디교회';
    mount.dataset.siteKey = 'church';
    slot.replaceChildren(mount);
    const script = document.createElement('script');
    script.type = 'module';
    script.src = '/bible/devotion.js';
    script.onerror = () => {
      slot.innerHTML = '<p class="member-note">오늘의 묵상을 불러오지 못했습니다. <a href="/ekodichurch/devotion/">매일묵상 페이지에서 보기 →</a></p>';
    };
    document.body.append(script);
  }
  new MutationObserver(load).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  load();
})();
