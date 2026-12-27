// 주일모임 진행자 3단 화면(2026-12-25 소유자 지시, 성탄축하예배 진행 화면처럼).
// ?view=operator 에서만: 왼쪽 예배순서 · 가운데 지금/다음 화면+넘기기 · 오른쪽 설교 원고/방송실/진행 안내.
// 슬라이드 이동은 각 주간 화면이 가진 「슬라이드 선택」(#slide-picker)을 그대로 쓰므로 발표 창 연동도 그대로다.
(() => {
  'use strict';
  if (new URLSearchParams(location.search).get('view') !== 'operator' || window.EkodiPresenter3) return;
  window.EkodiPresenter3 = true;
  // 2026-12-27 소유자 지시: 마이페이지 사이트관리 › 진행화면 안(embed=mypage)에서는 왼쪽 원고 · 가운데 PPT · 오른쪽 방송화면.
  const MYPAGE = new URLSearchParams(location.search).get('embed') === 'mypage';
  const STUDIO = '/live/church/?mode=studio&activity=sunday&embed=church-mypage';
  function build() {
    const main = document.querySelector('main');
    const stage = document.getElementById('presentation');
    const picker = document.getElementById('slide-picker');
    const progress = document.getElementById('progress');
    const operator = document.getElementById('operator');
    const deck = window.EkodiWorshipSlides && window.EkodiWorshipSlides.slides;
    if (!main || !stage || !picker || !Array.isArray(deck) || !deck.length) return false;
    document.body.classList.add('p3');
    const label = s => String((s.kicker && !/^[A-Z\s?!,.'&-]+$/.test(s.kicker) ? s.kicker : s.title) || '').replace(/\s+/g, ' ').trim();

    const order = document.createElement('nav');
    order.className = 'p3-order'; order.setAttribute('aria-label', '예배순서');
    order.innerHTML = '<h2>예배순서</h2><ol></ol>';
    const list = order.querySelector('ol');
    deck.forEach((s, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.index = String(i);
      b.innerHTML = '<span class="p3-n"></span><span class="p3-t"></span>';
      b.querySelector('.p3-n').textContent = String(i + 1);
      b.querySelector('.p3-t').textContent = label(s) || '슬라이드 ' + (i + 1);
      b.addEventListener('click', () => { picker.value = String(i); picker.dispatchEvent(new Event('change')); });
      li.append(b); list.append(li);
    });

    const center = document.createElement('div');
    center.className = 'p3-center';
    stage.before(center); center.append(stage);
    const next = document.createElement('section');
    next.className = 'p3-next'; next.setAttribute('aria-label', '다음 화면');
    next.innerHTML = '<h3>다음 화면</h3><div class="p3-next-body"></div>';
    center.append(next);

    const side = document.createElement('aside');
    side.className = 'p3-side';
    side.innerHTML = '<div class="p3-tabs" role="tablist"><button type="button" role="tab" data-p3="sermon" aria-selected="true">설교 원고</button><button type="button" role="tab" data-p3="studio" aria-selected="false">방송실</button><button type="button" role="tab" data-p3="guide" aria-selected="false">진행 안내</button></div>'
      + '<div class="p3-pane" data-pane="sermon"><iframe title="설교 원고" src="./sermon/"></iframe></div>'
      + '<div class="p3-pane" data-pane="studio" hidden><iframe title="EKODI 방송실" data-src="' + STUDIO + '" allow="camera; microphone; display-capture; autoplay; fullscreen"></iframe></div>'
      + '<div class="p3-pane" data-pane="guide" hidden></div>';
    center.after(side);
    if (operator) side.querySelector('[data-pane="guide"]').append(operator);
    main.prepend(order);
    if (MYPAGE) {
      document.body.classList.add('p3m');
      const manuscript = document.createElement('aside');
      manuscript.className = 'p3-manuscript'; manuscript.setAttribute('aria-label', '원고');
      manuscript.innerHTML = '<h2>원고</h2><iframe title="설교 원고" src="./sermon/"></iframe>';
      main.prepend(manuscript);
      center.append(order);  // 예배순서는 가운데 PPT 아래 칩으로
      const broadcast = document.createElement('aside');
      broadcast.className = 'p3-broadcast'; broadcast.setAttribute('aria-label', '방송화면');
      broadcast.innerHTML = '<h2>방송화면</h2><iframe title="EKODI 방송실" src="' + STUDIO + '" allow="camera; microphone; display-capture; autoplay; fullscreen"></iframe>';
      center.after(broadcast);
      side.remove();
    }
    side.querySelectorAll('[data-p3]').forEach(tab => tab.addEventListener('click', () => {
      side.querySelectorAll('[data-p3]').forEach(t => t.setAttribute('aria-selected', String(t === tab)));
      side.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== tab.dataset.p3; });
      const f = side.querySelector(`[data-pane="${tab.dataset.p3}"] iframe[data-src]`);
      if (f && !f.getAttribute('src')) f.src = f.dataset.src;
    }));

    function sync() {
      const i = Number(picker.value) || 0;
      list.querySelectorAll('button').forEach(b => {
        const on = Number(b.dataset.index) === i;
        b.toggleAttribute('aria-current', on);
        if (on && order.matches(':hover') === false) b.scrollIntoView({ block: 'nearest' });
      });
      const n = deck[i + 1];
      const body = next.querySelector('.p3-next-body');
      body.textContent = '';
      if (!n) { body.textContent = '마지막 화면입니다.'; return; }
      if (n.image) { const img = document.createElement('img'); img.src = n.image; img.alt = ''; img.loading = 'lazy'; body.append(img); }
      const t = document.createElement('strong'); t.textContent = (i + 2) + '. ' + (label(n) || ''); body.append(t);
    }
    if (progress) new MutationObserver(sync).observe(progress, { childList: true, characterData: true, subtree: true });
    picker.addEventListener('change', sync);
    sync();
    return true;
  }
  const start = () => { if (!build()) setTimeout(() => build(), 400); };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });

  const css = document.createElement('style');
  css.textContent = 'body.p3 main{display:grid!important;grid-template-columns:220px minmax(0,1fr) minmax(320px,30vw)!important;gap:14px!important;max-width:none!important;padding:14px!important;align-items:start}'
    + 'body.p3 .p3-order{position:sticky;top:90px;max-height:calc(100dvh - 110px);overflow:auto;border:1px solid #d9e1d9;border-radius:12px;background:#fff;padding:8px}'
    + 'body.p3 .p3-order h2,body.p3 .p3-next h3{margin:2px 4px 8px;font-size:14px;color:#183c33}'
    + 'body.p3 .p3-order ol{list-style:none;margin:0;padding:0;display:grid;gap:3px}'
    + 'body.p3 .p3-order button{display:flex;gap:8px;width:100%;align-items:center;padding:7px 8px;border:0;border-radius:8px;background:transparent;text-align:left;font:inherit;font-size:13.5px;color:#183c33;cursor:pointer}'
    + 'body.p3 .p3-order button:hover{background:#eef4ef}body.p3 .p3-order button[aria-current]{background:#1d4836;color:#fff;font-weight:800}'
    + 'body.p3 .p3-n{flex:0 0 22px;font-size:12px;opacity:.7;text-align:right}body.p3 .p3-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + 'body.p3 .p3-center{display:grid;gap:10px;min-width:0}body.p3 .presentation{position:relative!important;top:auto!important}'
    + 'body.p3 .p3-next{border:1px dashed #b9cbbf;border-radius:12px;background:#fbfdfb;padding:8px}body.p3 .p3-next-body{display:flex;gap:10px;align-items:center}'
    + 'body.p3 .p3-next-body img{width:160px;aspect-ratio:16/9;object-fit:cover;border-radius:6px;border:1px solid #d9e1d9}'
    + 'body.p3 .p3-side{position:sticky;top:90px;display:grid;grid-template-rows:auto 1fr;height:calc(100dvh - 110px);border:1px solid #d9e1d9;border-radius:12px;background:#fff;overflow:hidden}'
    + 'body.p3 .p3-tabs{display:flex;gap:4px;padding:6px;border-bottom:1px solid #d9e1d9}body.p3 .p3-tabs button{flex:1;min-height:38px;border:1px solid #d9e1d9;border-radius:9px;background:#f6faf6;font:inherit;font-weight:800;color:#183c33;cursor:pointer}'
    + 'body.p3 .p3-tabs button[aria-selected=true]{background:#1d4836;color:#fff;border-color:#1d4836}'
    + 'body.p3 .p3-pane{min-height:0;overflow:auto}body.p3 .p3-pane[hidden]{display:none}body.p3 .p3-pane iframe{display:block;width:100%;height:100%;border:0}'
    + 'body.p3 .p3-pane .operator{display:block!important;margin:0;border:0;box-shadow:none}'
    + '@media(max-width:1100px){body.p3 main{grid-template-columns:1fr!important}body.p3 .p3-order,body.p3 .p3-side{position:static;max-height:none}'
    + 'body.p3 .p3-order ol{display:flex;flex-wrap:wrap;gap:4px}body.p3 .p3-order button{width:auto;border:1px solid #d9e1d9;border-radius:999px;padding:5px 10px}body.p3 .p3-n{display:none}'
    + 'body.p3 .p3-side{height:75dvh}}';
  if (MYPAGE) css.textContent += 'body.p3m .topbar,body.p3m .mode-nav,body.p3m .wsh-header,body.p3m .wsh-footer,body.p3m footer{display:none!important}'
    + 'body.p3m main{grid-template-columns:minmax(260px,26%) minmax(0,1fr) minmax(300px,30%)!important;padding:8px!important;gap:10px!important}'
    + 'body.p3m .p3-manuscript,body.p3m .p3-broadcast{display:grid;grid-template-rows:auto 1fr;height:calc(100dvh - 16px);border:1px solid #d9e1d9;border-radius:12px;background:#fff;overflow:hidden}'
    + 'body.p3m .p3-manuscript h2,body.p3m .p3-broadcast h2{margin:0;padding:8px 12px;font-size:14px;color:#183c33;border-bottom:1px solid #d9e1d9}'
    + 'body.p3m .p3-manuscript iframe,body.p3m .p3-broadcast iframe{display:block;width:100%;height:100%;border:0}'
    + 'body.p3m .p3-order{position:static;max-height:none}body.p3m .p3-order ol{display:flex;flex-wrap:wrap;gap:4px}body.p3m .p3-order button{width:auto;border:1px solid #d9e1d9;border-radius:999px;padding:5px 10px}body.p3m .p3-n{display:none}'
    + '@media(max-width:1100px){body.p3m main{grid-template-columns:1fr!important}body.p3m .p3-manuscript,body.p3m .p3-broadcast{height:70dvh}}';
  document.head.appendChild(css);
})();
