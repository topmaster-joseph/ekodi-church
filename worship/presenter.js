// 주일모임 진행화면(2026-12-27 소유자 지시: 성탄축하예배 진행 화면 구조로 개편).
// ?view=operator 에서만. 위 한 줄: 제목 + 방송·화면 버튼(라이브방송·스크린·9:16·링크 보내기) + 바로가기(원고·주보·출석)
// / 그 아래 한 줄: 지금·다음 제목 / 왼쪽 원고 칸과 오른쪽 발표 화면은 늘 같은 크기(16:9)로 나란히(2026-12-27 소유자 지시)
// / 왼쪽 아래: 글자 크기·주보 바로 편집 / 오른쪽 아래: 화면 가리기·전체화면·인쇄
// / 맨 아래(늘 보이게 고정): 이전 · 번호 · 순서 고르기 · 다음 + 안내 문구(2026-12-27 소유자 지시).
// 슬라이드 이동은 주간 화면의 #slide-picker·#previous·#next 를 그대로 눌러 발표 창(BroadcastChannel) 연동을 유지한다.
// embed=mypage(마이페이지 사이트관리 › 진행화면 안)에서는 페이지 머리·바닥과 「마이페이지」 버튼을 숨긴다.
(() => {
  'use strict';
  const qs = new URLSearchParams(location.search);
  if (qs.get('view') !== 'operator' || window.EkodiPresenter3) return;
  window.EkodiPresenter3 = true;
  const MYPAGE = qs.get('embed') === 'mypage';
  const STUDIO = '/live/church/?mode=studio&activity=sunday&embed=church-mypage';
  const date = (location.pathname.match(/\/(\d{4}-\d{2}-\d{2})\//) || [])[1] || '';

  function build() {
    const main = document.querySelector('main');
    const stage = document.getElementById('presentation');
    const picker = document.getElementById('slide-picker');
    const deck = window.EkodiWorshipSlides && window.EkodiWorshipSlides.slides;
    if (!main || !stage || !picker || !Array.isArray(deck) || !deck.length) return false;
    document.body.classList.add('pz');
    if (MYPAGE) document.body.classList.add('pz-embed');
    const click = id => { const b = document.getElementById(id); if (b) b.click(); };
    const title = s => String((s && (s.kicker && !/^[A-Z\s?!,.'&-]+$/.test(s.kicker) ? s.kicker : s.title)) || '').replace(/\s+/g, ' ').trim();
    const [, mm, dd] = date.split('-');

    const root = document.createElement('div');
    root.className = 'pz-root';
    root.innerHTML = ''
      + '<header class="pz-top"><h1><strong>주일모임 진행</strong> <span>' + (mm ? Number(mm) + '.' + dd + ' 11:00' : '') + '</span></h1>'
      + '<div class="pz-tools" role="group" aria-label="방송과 화면"><button type="button" data-pz="live" class="pz-strong">라이브방송 열기</button><button type="button" data-pz="stage">스크린 열기</button><button type="button" data-pz="vertical">9:16 열기</button><button type="button" data-pz="share">링크 보내기</button></div>'
      + '<nav class="pz-links" aria-label="바로가기"><a href="./sermon/" target="_blank" rel="noopener">말씀나눔 원고</a><a href="./?view=bulletin" target="_blank" rel="noopener">주보</a>'
      + '<a href="/ekodichurch/my/?tab=site" target="_top">출석 확인</a>' + (MYPAGE ? '' : '<a href="/ekodichurch/my/">마이페이지</a>') + '</nav></header>'
      + '<div class="pz-head"><h2 class="pz-now"></h2></div>'
      + '<section class="pz-talk" aria-label="원고"><div class="pz-script" aria-live="polite"></div>'
      + '<div class="pz-bar"><button type="button" data-pz="smaller" aria-label="글자 작게">가 −</button><button type="button" data-pz="bigger" aria-label="글자 크게">가 +</button><a class="pz-strong" href="./?view=bulletin&edit=1" target="_blank" rel="noopener">주보 바로 편집</a></div><button type="button" class="pz-upnext" data-pz="next" aria-label="다음 화면으로"><img alt="" hidden><span class="pz-next"></span></button></section>'
      + '<section class="pz-show" aria-label="성도 화면과 방송"><div class="pz-preview"></div><div class="pz-prog" aria-hidden="true"><i></i></div><div class="pz-studio" hidden></div>'
      + '<div class="pz-bar"><button type="button" data-pz="blackout">화면 가리기</button><button type="button" data-pz="fullscreen">전체화면</button><a href="./sermon/" target="_blank" rel="noopener">원고 인쇄</a><a href="./?view=bulletin" target="_blank" rel="noopener">주보 인쇄</a></div>'
      + '</section>'
      + '<section class="pz-foot" aria-label="순서 넘기기"><div class="pz-bar pz-nav"><button type="button" data-pz="prev" class="pz-dim">이전</button><span class="pz-count"></span><button type="button" data-pz="next">다음</button></div><p class="pz-status" role="status"></p></section>';
    main.prepend(root);
    const $ = s => root.querySelector(s);
    $('.pz-nav [data-pz="next"]').before(picker);
    $('.pz-preview').append(stage);

    let size = 22;
    try { size = Number(localStorage.getItem('ekodi-presenter-size')) || 22; } catch { /* 저장 불가 */ }
    const applySize = () => { $('.pz-script').style.fontSize = size + 'px'; try { localStorage.setItem('ekodi-presenter-size', String(size)); } catch { /* 무시 */ } };
    applySize();
    const say = t => { $('.pz-status').textContent = t; };

    root.addEventListener('click', async e => {
      const b = e.target.closest('[data-pz]'); if (!b) return;
      const act = b.dataset.pz;
      if (act === 'prev') click('previous');
      else if (act === 'next') click('next');
      else if (act === 'smaller') { size = Math.max(14, size - 2); applySize(); }
      else if (act === 'bigger') { size = Math.min(44, size + 2); applySize(); }
      else if (act === 'stage') { click('open-stage'); say('스크린(16:9 발표 창)을 열었습니다. 프로젝터 화면으로 옮겨 전체화면(F)으로 쓰세요.'); }
      else if (act === 'vertical') click('open-vertical');
      else if (act === 'blackout') click('blackout');
      else if (act === 'fullscreen') click('fullscreen');
      else if (act === 'share') {
        const url = new URL(location.href); url.search = '?view=stage';
        try { if (navigator.share) { await navigator.share({ title: '주일모임 발표 화면', url: url.href }); return; } } catch { return; }
        try { await navigator.clipboard.writeText(url.href); say('발표 화면 주소를 복사했습니다.'); } catch { window.prompt('발표 화면 주소', url.href); }
      } else if (act === 'live') {
        const box = $('.pz-studio');
        if (box.hidden) {
          if (!box.firstChild) box.innerHTML = '<iframe title="EKODI 방송실" src="' + STUDIO + '" allow="camera; microphone; display-capture; autoplay; fullscreen"></iframe>';
          box.hidden = false; b.textContent = '라이브방송 닫기';
        } else { box.hidden = true; b.textContent = '라이브방송 열기'; }
      }
    });

    function sync() {
      const i = Number(picker.value) || 0;
      const s = deck[i] || {}, n = deck[i + 1];
      $('.pz-count').textContent = (i + 1) + ' / ' + deck.length;
      $('[data-pz="prev"]').classList.toggle('pz-dim', i === 0);
      $('.pz-now').textContent = title(s) || '슬라이드 ' + (i + 1);
      $('.pz-next').textContent = n ? '다음 화면 · ' + title(n) : '마지막 화면입니다.';
      const thumb = $('.pz-upnext img');
      thumb.hidden = !(n && n.image); if (n && n.image && thumb.getAttribute('src') !== n.image) thumb.src = n.image;
      $('.pz-prog i').style.width = ((i + 1) / deck.length * 100) + '%';
      const box = $('.pz-script'); box.textContent = '';
      const lines = (Array.isArray(s.lines) ? s.lines : []).map(x => String(x || '').trim()).filter(Boolean);
      const notes = [s.notes, s.note, s.script].map(x => String(x || '').trim()).filter(Boolean);
      const add = (t, cls) => { const p = document.createElement('p'); if (cls) p.className = cls; p.textContent = t; box.append(p); };
      if (i === 0 && !lines.length) { add('예배 시작 전 화면입니다.'); add('시작할 때 「다음」을 누르세요.'); }
      if (s.title && title(s) !== String(s.title).replace(/\s+/g, ' ').trim()) add(String(s.title).replace(/\s+/g, ' '), 'pz-sub');
      lines.forEach(t => add(t));
      notes.forEach(t => add(t, 'pz-note'));
      const blk = document.getElementById('blackout');
      $('[data-pz="blackout"]').textContent = blk && blk.getAttribute('aria-pressed') === 'true' ? '화면 보이기' : '화면 가리기';
    }
    const progress = document.getElementById('progress');
    if (progress) new MutationObserver(sync).observe(progress, { childList: true, characterData: true, subtree: true });
    const blk = document.getElementById('blackout');
    if (blk) new MutationObserver(sync).observe(blk, { attributes: true, attributeFilter: ['aria-pressed'] });
    picker.addEventListener('change', sync);
    sync();
    // 발표 화면 미리보기: 새 그림이 다 읽힌 뒤 부드럽게 바꾼다(스크린·9:16 창의 넘김은 그대로).
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) stage.addEventListener('load', e => {
      if (e.target.classList && e.target.classList.contains('slide-picture')) e.target.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    }, true);
    if (MYPAGE) fitFrame(main, $('.pz-studio'));
    return true;
  }
  // 마이페이지 안에서는 내용 높이만큼만 차지한다(바탕이 아래로 길어지지 않게, 2026-12-27 소유자 지시).
  // 내용이 창보다 길거나 방송 화면을 열면 창 높이까지만 쓰고 안에서 움직여, 맨 아래 넘기기 줄이 늘 보이게 한다.
  function fitFrame(main, studio) {
    let frame = null;
    try { frame = window.frameElement; } catch { /* 다른 사이트 안 */ }
    if (!frame) return;
    const host = frame.ownerDocument.defaultView;
    const fit = () => {
      const h = main.offsetHeight;
      if (!h) return;
      const max = Math.max(480, host.innerHeight - 120);
      const want = Math.ceil(studio.hidden ? Math.min(h, max) : max) + 'px';
      if (frame.style.height !== want) { frame.style.minHeight = '0'; frame.style.height = want; }
    };
    new ResizeObserver(fit).observe(main);
    new MutationObserver(fit).observe(studio, { attributes: true, attributeFilter: ['hidden'] });
    host.addEventListener('resize', fit);
    fit();
  }
  const start = () => { if (!build()) setTimeout(() => build(), 400); };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });

  const css = document.createElement('style');
  css.textContent = ''
    + 'body.pz{background:#f4f7f3!important}body.pz main{background:#0b2723}.pz-root{color:#f6efe0}'
    + 'body.pz main>*:not(.pz-root){display:none!important}body.pz main{max-width:none!important;padding:14px 18px!important;display:block!important}'
    + 'body.pz .topbar .identity{display:none}'
    + '.pz-root{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"top top" "head head" "talk show" "foot foot";gap:14px 18px}'
    + '.pz-top{grid-area:top;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}'
    + '.pz-top h1{margin:0;font-size:20px;color:#fff;font-weight:500}.pz-top h1 strong{font-weight:800;margin-right:10px}'
    + '.pz-top h1{flex:1 1 auto}.pz-tools,.pz-links{display:flex;flex-wrap:wrap;gap:8px}.pz-links{padding-left:12px;border-left:1px solid #3d5f57}'
    + '.pz-root button:where(:not(.slide-link)),.pz-root .pz-links a,.pz-root .pz-bar a{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:6px 16px;border:0;border-radius:8px;background:#ffe4a6;color:#1b2a24;font:inherit;font-size:17px;text-decoration:none;cursor:pointer}'
    + '.pz-root .pz-tools button:where(:not(.slide-link)),.pz-root .pz-links a{min-height:44px;padding:4px 13px;font-size:16px;white-space:nowrap}.pz-root .pz-links a{background:#0000;border:1px solid #ffe4a6;color:#ffe4a6}'
    // 맨 아래 넘기기 줄: 화면이 길어도 늘 보인다. 안내 줄 왼쪽은 포인트 표시(왼쪽 아래 고정)가 놓이는 자리라 비워 둔다.
    + '.pz-foot{grid-area:foot;position:sticky;bottom:0;z-index:20;margin:0 -18px -14px;padding:10px 18px 0;background:#0b2723;border-top:1px solid #2f4f48}'
    + '.pz-root .pz-strong{background:#ffc54d;font-weight:800}.pz-root .pz-dim{background:#6c7564;color:#1b2a24}'
    + '.pz-talk,.pz-show{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-content:start;min-width:0}.pz-talk{grid-area:talk}.pz-show{grid-area:show}'
    + '.pz-bar{display:flex;gap:10px;align-items:center;min-width:0}'
    + '.pz-root button:where(:not(.slide-link)),.pz-root .pz-bar a{min-width:0;text-align:center;line-height:1.25;word-break:keep-all}.pz-bar>*{flex:1}.pz-nav>button{flex:0 0 22%;font-size:22px;font-weight:800}'
    + '.pz-count{flex:0 0 auto!important;font-size:18px;color:#fff}'
    + '.pz-nav select{flex:1 1 0;width:0;min-width:0;max-width:100%;text-overflow:ellipsis;min-height:52px;border:0;border-radius:8px;background:#ffe4a6;font:inherit;font-size:17px;padding:0 12px}'
    + '.pz-head{grid-area:head;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px}.pz-script{box-sizing:border-box;width:100%;aspect-ratio:16/9;overflow:auto;background:#fff8ea;color:#1d1d1d;border-radius:10px;padding:22px 26px;line-height:1.75}'
    + '.pz-script p{margin:0 0 .5em}.pz-script .pz-sub{font-weight:800}.pz-script .pz-note{color:#7a4d00}'
    + '.pz-now{margin:0;font-size:24px;color:#fff}'
    + '.pz-preview{aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 0 0 2px #ffc54d,0 10px 28px #0007}'
    + '.pz-prog{height:4px;margin:-7px 0 -9px;border-radius:4px;background:#2f4f48;overflow:hidden}.pz-prog i{display:block;height:100%;border-radius:4px;background:#ffc54d;transition:width .25s}'
    + '.pz-root .pz-upnext{justify-content:flex-start;gap:14px;height:52px;padding:0 14px 0 0;overflow:hidden;background:#17403a;color:#fff8ea}.pz-upnext img{height:52px;aspect-ratio:16/9;object-fit:cover;background:#fff}.pz-upnext img[hidden]{display:none}.pz-upnext img[hidden]+span{padding-left:16px}.pz-upnext span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'
    + '.pz-preview .presentation{position:relative!important;top:auto!important;margin:0!important;min-height:0!important}'
    + 'body.pz .pz-preview .slide{width:100%;border:0}'
    + 'body.pz .pz-preview #stage-controls,body.pz .pz-preview .stage-controls,body.pz .pz-preview .sermon-title-languages{display:none!important}'
    + '.pz-studio iframe{display:block;width:100%;height:70vh;border:0;border-radius:10px;background:#fff}.pz-studio[hidden]{display:none}'
    + '.pz-status{min-height:44px;margin:0;padding:8px 0 8px 250px;text-align:right;line-height:1.3;color:#ffe4a6}'
    + 'body.pz-embed .topbar,body.pz-embed .mode-nav,body.pz-embed .wsh-header,body.pz-embed .wsh-footer,body.pz-embed footer{display:none!important}'
    + '@media(max-width:1000px),(pointer:coarse) and (orientation:portrait){.pz-root{grid-template-columns:minmax(0,1fr);grid-template-areas:"top" "head" "talk" "show" "foot"}.pz-top h1{flex-basis:100%}.pz-links{padding-left:0;border-left:0}.pz-root button:where(:not(.slide-link)),.pz-root .pz-links a,.pz-root .pz-bar a{min-height:46px;padding:4px 8px;font-size:15px}.pz-top h1{font-size:18px}.pz-studio iframe{height:96vh}}'
    // 휴대폰: 넘기기는 한 줄(이전 · 번호 · 다음), 순서 고르기는 그 위, 버튼은 두 칸씩 — 글자가 꺾이지 않게(2026-12-27 소유자 지시).
    + '@media(max-width:560px){body.pz main{padding:10px 8px!important}.pz-root{gap:12px}'
    + '.pz-tools,.pz-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%;gap:6px}.pz-links{grid-template-columns:repeat(3,minmax(0,1fr))}.pz-foot{margin:0 -8px -10px;padding:8px 8px 0}.pz-status{min-height:42px;padding-left:0}.pz-status:not(:empty){padding-bottom:42px}.pz-root .pz-links a{font-size:14px;white-space:nowrap;padding:4px 2px}'
    + '.pz-bar{gap:8px}.pz-nav{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)}.pz-nav>button{font-size:20px}.pz-nav select{grid-column:1/-1;order:-1;width:100%;min-height:46px;font-size:16px}'
    + '.pz-show>.pz-bar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.pz-script{padding:14px 16px;line-height:1.6}.pz-now{font-size:20px}}'
    // 「데스크톱 사이트」 폭으로 연 세로 휴대폰: 글자와 버튼을 키운다.
    + '@media(min-width:900px) and (pointer:coarse) and (orientation:portrait){.pz-top,.pz-head,.pz-foot,.pz-talk>:not(.pz-script),.pz-show>:not(.pz-studio):not(.pz-preview){zoom:1.6}}';
  document.head.appendChild(css);
})();
