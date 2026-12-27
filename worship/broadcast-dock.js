// 진행화면 「라이브방송 열기」(2026-12-27 소유자 지시): 슬라이드 화면은 그대로 두고, 바로 아래에 방송 설정을 펼쳐
// 방송을 시작할지 정하게 한다. 방송에는 지금 보이는 슬라이드와 그 위 카메라가 그대로 나간다.
// 방송 준비·송출·권한 확인은 EKODI Live 방송실(/live/church/)이 그대로 맡는다. 여기서는 방송실의 화면 원본(#cameraSource)에
// 슬라이드 영상을 연결하고, 미리보기는 위 슬라이드가 대신하므로 방송실 미리보기 칸만 감춘다. 「방송 시작」은 사람이 누른다.
(() => {
  'use strict';
  if (new URLSearchParams(location.search).get('view') !== 'operator' || window.EkodiBroadcastDock) return;
  const STUDIO = '/live/church/?mode=studio&activity=sunday&embed=church-mypage&studioTab=delivery';
  const W = 1280, H = 720;
  const $ = s => document.querySelector(s);
  const say = t => { const s = $('.pz-status'); if (s) s.textContent = t; };
  let frame = null, canvas = null, soft = null, feed = null, drawTimer = 0, watchTimer = 0, sizer = null, wasLive = false;

  // ── 슬라이드 + 카메라를 한 화면으로 그린다(보이는 자리·크기·모양 그대로). ──
  function drawCamera(ctx, slide) {
    const box = slide.querySelector('.cam-box'), video = box && box.querySelector('video');
    if (!box || box.hidden || !video.videoWidth || !slide.clientWidth) return;
    const k = W / slide.clientWidth;
    const x = box.offsetLeft * k, y = box.offsetTop * k, w = box.offsetWidth * k, h = box.offsetHeight * k;
    const s = Math.max(w / video.videoWidth, h / video.videoHeight), sw = w / s, sh = h / s;
    const crop = [video, (video.videoWidth - sw) / 2, (video.videoHeight - sh) / 2, sw, sh];
    if (box.dataset.shape === 'soft') {
      soft = soft || document.createElement('canvas');
      soft.width = Math.max(1, Math.round(w)); soft.height = Math.max(1, Math.round(h));
      const c = soft.getContext('2d');
      c.drawImage(...crop, 0, 0, soft.width, soft.height);
      c.globalCompositeOperation = 'destination-in';
      for (const g of [c.createLinearGradient(0, 0, soft.width, 0), c.createLinearGradient(0, 0, 0, soft.height)]) {
        g.addColorStop(0, '#0000'); g.addColorStop(0.14, '#000'); g.addColorStop(0.86, '#000'); g.addColorStop(1, '#0000');
        c.fillStyle = g; c.fillRect(0, 0, soft.width, soft.height);
      }
      ctx.drawImage(soft, x, y, w, h);
      return;
    }
    const shape = new Path2D();
    if (box.dataset.shape === 'circle') shape.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    else shape.roundRect(x, y, w, h, 18);
    ctx.save(); ctx.shadowColor = '#0006'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 5; ctx.fillStyle = '#000'; ctx.fill(shape); ctx.restore();
    ctx.save(); ctx.clip(shape); ctx.drawImage(...crop, x, y, w, h); ctx.restore();
  }
  function draw() {
    const slide = document.getElementById('slide'), ctx = canvas && canvas.getContext('2d');
    if (!slide || !ctx) return;
    const black = slide.dataset.blackout === 'true';
    ctx.fillStyle = black ? '#000' : '#fff'; ctx.fillRect(0, 0, W, H);
    if (black) return;
    const img = slide.querySelector('.slide-picture');
    if (img && img.naturalWidth) {
      const s = Math.min(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    } else {
      // 그림이 없는 장은 제목과 본문 글자를 가운데에 그린다.
      const lines = [document.getElementById('slide-title'), ...slide.querySelectorAll('#slide-body p')].filter(Boolean).flatMap(e => e.textContent.split('\n')).filter(Boolean);
      const size = Math.min(56, 560 / Math.max(1, lines.length) / 1.4);
      ctx.fillStyle = '#183c33'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      lines.forEach((t, i) => { ctx.font = (i ? '500 ' : '800 ') + size + 'px "Malgun Gothic",sans-serif'; ctx.fillText(t, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.4, W - 120); });
    }
    drawCamera(ctx, slide);
  }

  const studioDoc = () => { try { return frame && frame.contentWindow.location.pathname === '/live/church/' ? frame.contentDocument : null; } catch { return null; } };
  const live = () => { const d = studioDoc(), b = d && d.getElementById('goLiveButton'); return Boolean(b && b.textContent.trim() === '방송 중'); };
  function badge() {
    let b = $('.pz-air');
    if (!b) { b = document.createElement('span'); b.className = 'pz-air'; b.setAttribute('role', 'status'); $('.pz-head').append(b); }
    const on = live(), text = !frame ? '' : on ? '● 방송 중' : '방송 전';
    if (b.textContent !== text) b.textContent = text;
    b.classList.toggle('on', on);
    if (on !== wasLive) { wasLive = on; say(on ? '방송 중입니다. 지금 보이는 슬라이드와 카메라가 그대로 나갑니다. 방송이 끝날 때까지 이 화면을 열어 두세요.' : '방송이 종료되었습니다.'); }
  }
  // 방송실이 카메라를 준비하면(방송을 끝내고 다시 준비할 때도) 화면 원본을 슬라이드로 바꾼다. 소리는 방송실 마이크를 그대로 쓴다.
  function watch() {
    const d = studioDoc(); badge();
    const source = d && d.getElementById('cameraSource');
    if (!source || !source.srcObject) return;
    if (source.srcObject !== feed) { d.documentElement.classList.remove('slides-on'); source.srcObject = feed; source.play().catch(() => {}); }
    if (source.videoWidth === W && !d.documentElement.classList.contains('slides-on')) d.documentElement.classList.add('slides-on');
  }
  const CSS = [
    '.church-live-site-header,.church-live-site-footer,.site-header,.site-footer{display:none!important}',
    'body{background:#fff!important}',
    '.live-shell{width:100%!important;margin:0!important;padding:0!important}',
    '#studioView.studio:not(.hidden){display:block!important;max-width:none!important;min-height:0!important}',
    // 미리보기는 위 슬라이드가 대신한다. 영상 처리는 계속되어야 하므로 없애지 않고 보이지 않게만 둔다.
    '#programStage.stage{position:absolute!important;left:0!important;top:0!important;width:320px!important;height:180px!important;min-height:0!important;opacity:0!important;pointer-events:none!important;z-index:-1!important}',
    '.compact-panel{display:flex!important;flex-direction:column!important;gap:8px!important;width:100%!important;max-height:none!important;overflow:visible!important;padding:10px!important;border:0!important;border-radius:0!important;box-shadow:none!important;zoom:1!important}',
    '.compact-panel>*{margin:0!important;order:0!important}',
    '.compact-panel .studio-title,#churchHostGuide,.studio-tab[data-worship],#cameraButton,#cameraControlState{display:none!important}',
    // 순서: 방송 시작/종료 → 상태 → 시청 링크 → 마이크·화면공유·QR카메라 → 설정 탭 → 비공개 테스트
    '.compact-panel .studio-status-strip{order:1!important;justify-content:center!important}.compact-panel .studio-status-strip span{font-size:13px!important}',
    '.compact-panel .compact-controls{order:2!important;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important}.compact-panel .compact-controls button{min-height:44px!important;font-size:14px!important}',
    '.compact-panel .studio-tabs{order:3!important;display:flex!important}.compact-panel .studio-tab{flex:1 1 0!important;font-size:14px!important;min-height:38px!important}',
    '.compact-panel .studio-tab-body{order:4!important;overflow:visible!important;min-height:0!important}',
    '.compact-panel #connectionCheck{order:5!important}.compact-panel .church-rehearsal{order:6!important;padding:10px!important}.compact-panel .church-rehearsal>p:not(#localRehearsalStatus){display:none!important}',
    '.compact-panel #hostAccessStatus,.compact-panel #hostAccessLogin{order:-1!important}.compact-panel #statusLog{order:-2!important;text-align:center!important;font-size:14px!important}',
    '.compact-panel .broadcast-actions{order:-3!important;display:flex!important;gap:8px!important;position:static!important;padding:0!important;background:none!important;box-shadow:none!important}',
    '.compact-panel .broadcast-actions button{flex:1 1 0!important;min-height:52px!important;font-size:18px!important;font-weight:700!important}',
    // 슬라이드가 연결되기 전에는 방송을 시작할 수 없게 한다(진행자 얼굴 카메라가 먼저 나가지 않게).
    'html:not(.slides-on) .compact-panel #goLiveButton{opacity:.45!important;pointer-events:none!important}',
    '.compact-panel #liveShare,.compact-panel #roomLinks{order:-1!important}',
  ].map(rule => rule.replace(/(^|\})([^{}]+)\{/g, (_, end, sel) => end + sel.split(',').map(x => /^(html|body)/.test(x) ? x : 'html body ' + x).join(',') + '{')).join('');
  function dress() {
    const d = studioDoc();
    if (!d) { say('방송 설정을 열지 못했습니다. 로그인을 확인한 뒤 다시 눌러 주세요.'); return; }
    const css = d.createElement('style'); css.textContent = CSS; d.head.append(css);
    // 「예배」 탭은 순서 조작이라 이 화면의 넘기기와 겹친다. 탭이 만들어진 뒤 감춘다.
    const tidy = n => {
      const tabs = [...d.querySelectorAll('.studio-tab')], w = tabs.find(t => t.textContent.trim() === '예배');
      if (!w) { if (n) setTimeout(tidy, 400, n - 1); return; }
      w.dataset.worship = '1'; if (w.classList.contains('active')) { const o = tabs.find(t => t !== w); if (o) o.click(); }
    };
    tidy(20);
    // 이 칸 안에서 다른 화면으로 넘어가면 방송 준비가 닫힌다. 링크는 새 탭으로 연다.
    d.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && a.id !== 'hostAccessLogin' && !a.getAttribute('href').startsWith('#')) { a.target = '_blank'; a.rel = 'noopener'; } }, true);
    const panel = d.querySelector('.compact-panel');
    const fit = () => { if (frame && panel) frame.style.height = Math.max(200, Math.ceil(panel.getBoundingClientRect().bottom + d.defaultView.scrollY)) + 'px'; };
    if (sizer) sizer.disconnect();
    sizer = new ResizeObserver(fit); if (panel) sizer.observe(panel);
    fit(); watch();
  }

  function open() {
    const box = $('.pz-studio'); if (!box || frame) return;
    canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; draw();
    feed = canvas.captureStream(25);
    drawTimer = setInterval(draw, 40); watchTimer = setInterval(watch, 500);
    frame = document.createElement('iframe'); frame.title = '방송 설정'; frame.allow = 'camera; microphone; display-capture; autoplay; fullscreen; clipboard-write';
    frame.addEventListener('load', dress); frame.src = STUDIO;
    const head = document.createElement('p'); head.className = 'pz-dock-title';
    head.innerHTML = '<strong>방송 설정</strong> 위 슬라이드와 카메라가 그대로 방송됩니다. 「방송 시작」을 누르기 전에는 나가지 않습니다.';
    box.replaceChildren(head, frame); box.hidden = false;
    $('[data-pz="live"]').textContent = '방송 설정 닫기'; badge();
    if (!live()) say('송출할 채널과 마이크를 확인한 뒤, 방송하시려면 「방송 시작」을 누르세요.');
    if (matchMedia('(max-width:1000px)').matches) box.scrollIntoView({ block: 'center' });
  }
  function close() {
    if (live()) { say('방송 중입니다. 먼저 「방송 종료」를 눌러 주세요.'); return; }
    const box = $('.pz-studio');
    clearInterval(drawTimer); clearInterval(watchTimer); if (sizer) sizer.disconnect();
    if (feed) feed.getTracks().forEach(t => t.stop());
    frame = canvas = soft = feed = sizer = null;
    box.replaceChildren(); box.hidden = true;
    $('[data-pz="live"]').textContent = '라이브방송 열기'; badge(); say('');
  }
  window.EkodiBroadcastDock = { toggle: () => (frame ? close() : open()) };

  const css = document.createElement('style');
  css.textContent = '.pz-studio:not([hidden]){border-radius:10px;overflow:hidden;background:#fff}.pz-dock-title{margin:0;padding:10px 14px;background:#17403a;color:#fff8ea;font-size:14px;line-height:1.5;word-break:keep-all}.pz-dock-title strong{margin-right:8px;font-size:16px}'
    + '.pz-root .pz-studio iframe{height:360px;border-radius:0}.pz-air{margin-left:auto;padding:4px 12px;border-radius:99px;background:#17403a;color:#fff8ea;font-size:15px}.pz-air:empty{display:none}.pz-air.on{background:#c8321f;color:#fff;font-weight:800}';
  document.head.appendChild(css);
})();
