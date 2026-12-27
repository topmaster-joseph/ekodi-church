// 발표 화면 위 카메라 영상(2026-12-27 소유자 지시: PPT 오른쪽 아래에 카메라를 자연스럽게 넣고 옮길 수 있게).
// 진행화면(view=operator)에서 카메라를 켜면 같은 컴퓨터에서 연 스크린(16:9)·9:16 창에도 같은 자리에 나온다.
// 영상은 창끼리 바로 주고받고(RTCPeerConnection) 서버로 보내거나 저장하지 않는다. 링크로 받은 다른 기기에는 나오지 않는다.
// x·y 는 남는 공간의 비율(0~1)이라 화면 크기가 달라도 같은 자리에 놓이고 밖으로 나가지 않는다.
(() => {
  'use strict';
  const view = new URLSearchParams(location.search).get('view');
  const HOST = view === 'operator';
  if (!(HOST || view === 'stage' || view === 'vertical') || window.EkodiCameraOverlay || typeof BroadcastChannel !== 'function') return;
  window.EkodiCameraOverlay = true;
  const date = (location.pathname.match(/\/(\d{4}-\d{2}-\d{2})\//) || [])[1] || '';
  const KEY = 'ekodi:church:worship:camera';
  const DEFAULTS = { x: 1, y: 1, w: 0.24, shape: 'round' };
  const me = Math.random().toString(36).slice(2);
  const channel = new BroadcastChannel('ekodi-church-worship-camera-' + date);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d);
  const clean = p => ({ x: num(p.x, 0, 1, 1), y: num(p.y, 0, 1, 1), w: num(p.w, 0.1, 0.7, 0.24), shape: ['round', 'circle', 'soft'].includes(p.shape) ? p.shape : 'round' });
  let place = { ...DEFAULTS };

  const box = document.createElement('div');
  box.className = 'cam-box'; box.hidden = true; box.title = '끌어서 옮기고, 모서리를 끌어 크기를 바꿉니다.';
  const video = document.createElement('video');
  video.muted = true; video.autoplay = true; video.playsInline = true; video.setAttribute('aria-label', '카메라 영상');
  const grip = document.createElement('i'); grip.setAttribute('aria-hidden', 'true');
  box.append(video, grip);

  let slide = null, drag = null, moved = () => {};
  function size() {
    const W = slide.clientWidth, H = slide.clientHeight;
    const ratio = place.shape === 'circle' ? 1 : (video.videoWidth / video.videoHeight || 16 / 9);
    // 세로 영상·원형은 같은 넓이만큼 좁게, 9:16 화면에서는 조금 크게.
    const k = Math.min(1, Math.sqrt(ratio * 9 / 16)) * (H > W ? 1.7 : 1);
    const m = Math.min(W, H) * 0.025;
    const w = Math.min(W * place.w * k, W - 2 * m, (H - 2 * m) * ratio);
    return { W, k, m, w, h: w / ratio, fx: Math.max(1, W - w - 2 * m), fy: Math.max(1, H - w / ratio - 2 * m) };
  }
  function put() {
    if (!slide || box.hidden || !slide.clientWidth) return;
    const z = size();
    Object.assign(box.style, { width: z.w + 'px', height: z.h + 'px', left: z.m + place.x * z.fx + 'px', top: z.m + place.y * z.fy + 'px' });
    box.dataset.shape = place.shape;
    if (!drag) box.dataset.grip = (place.y > 0.5 ? 't' : 'b') + (place.x > 0.5 ? 'l' : 'r');
  }
  box.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault(); e.stopPropagation(); box.setPointerCapture(e.pointerId);
    const z = size();
    drag = { px: e.clientX, py: e.clientY, x: place.x * z.fx, y: place.y * z.fy, w: place.w, resize: e.target === grip, left: box.dataset.grip[1] === 'l' };
    box.classList.add('cam-drag');
  });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const z = size(), dx = e.clientX - drag.px, dy = e.clientY - drag.py;
    if (drag.resize) place.w = clamp(drag.w + (drag.left ? -dx : dx) / z.W / z.k, 0.1, 0.7);
    else { place.x = clamp((drag.x + dx) / z.fx, 0, 1); place.y = clamp((drag.y + dy) / z.fy, 0, 1); }
    put(); moved();
  });
  const drop = () => { drag = null; box.classList.remove('cam-drag'); put(); };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  box.addEventListener('click', e => e.stopPropagation());
  box.addEventListener('wheel', e => { e.preventDefault(); place.w = clamp(place.w * (e.deltaY < 0 ? 1.06 : 0.94), 0.1, 0.7); put(); moved(); }, { passive: false });
  video.addEventListener('loadedmetadata', put); video.addEventListener('resize', put);

  const gathered = pc => pc.iceGatheringState === 'complete' ? Promise.resolve() : new Promise(ok => {
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') ok(); });
    setTimeout(ok, 2000);
  });
  const show = stream => {
    if (video.srcObject !== stream) video.srcObject = stream;
    box.hidden = !stream; if (stream) { put(); video.play().catch(() => {}); }
  };

  // ── 스크린·9:16 창: 진행화면이 켠 카메라를 받아 보여 준다. ──
  function audience() {
    let src = '', id = 0, pc = null, since = 0;
    const cut = () => { if (pc) pc.close(); pc = null; show(null); };
    const want = () => {
      if (!src || (pc && (pc.connectionState === 'connected' || Date.now() - since < 6000))) return;
      since = Date.now(); channel.postMessage({ want: me, to: src });
    };
    async function answer(sdp) {
      cut(); since = Date.now();
      const p = pc = new RTCPeerConnection();
      p.ontrack = e => { if (p === pc) show(new MediaStream([e.track])); };
      p.onconnectionstatechange = () => { if (p === pc && /failed|disconnected|closed/.test(p.connectionState)) { cut(); want(); } };
      await p.setRemoteDescription({ type: 'offer', sdp }); await p.setLocalDescription(); await gathered(p);
      if (p === pc) channel.postMessage({ answer: me, to: src, sdp: p.localDescription.sdp });
    }
    moved = () => { if (src) channel.postMessage({ move: { x: place.x, y: place.y, w: place.w }, to: src }); };
    channel.onmessage = ({ data: d }) => {
      if (!d) return;
      if (d.cam) {
        // 진행화면을 두 개 열어도, 카메라를 켠 쪽만 따른다.
        if (d.cam.on) {
          if (d.from !== src || d.cam.id !== id) { cut(); src = d.from; id = d.cam.id; since = 0; }
          if (!drag) { place = clean(d.cam); put(); }
          want();
        } else if (d.from === src) { src = ''; cut(); }
      }
      if (d.offer === me && d.from === src) answer(d.sdp).catch(cut);
    };
    channel.postMessage({ ready: me });
    setInterval(want, 2000);
  }

  // ── 진행화면: 카메라를 켜고 고르고, 열린 창에 보낸다. ──
  function host() {
    let on = false, id = 0, from = '', stream = null, turn = 0;
    const peers = new Map();
    try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); place = clean(s); from = typeof s.from === 'string' ? s.from : ''; } catch { /* 저장 불가 */ }
    const bar = document.createElement('div');
    bar.className = 'pz-bar cam-bar';
    bar.innerHTML = '<button type="button" data-cam="toggle" aria-pressed="false">카메라 보이기</button>'
      + '<select data-cam="from" aria-label="카메라 선택" hidden></select>'
      + '<select data-cam="shape" aria-label="카메라 모양" hidden><option value="round">둥근 네모</option><option value="circle">원형</option><option value="soft">가장자리 흐리게</option></select>'
      + '<button type="button" data-cam="home" hidden>오른쪽 아래로</button>';
    (document.querySelector('.pz-prog') || document.querySelector('.pz-preview')).after(bar);
    const $ = n => bar.querySelector('[data-cam="' + n + '"]');
    const say = t => { const s = document.querySelector('.pz-status'); if (s) s.textContent = t; };
    const keep = () => {
      try { localStorage.setItem(KEY, JSON.stringify({ ...place, from })); sessionStorage.setItem(KEY, on ? '1' : ''); } catch { /* 저장 불가 */ }
    };
    const tell = () => channel.postMessage({ from: me, cam: { on: on && !!stream, id, ...place } });
    moved = () => { keep(); tell(); };

    function cut() {
      for (const p of peers.values()) p.close();
      peers.clear();
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null; id++; show(null);
    }
    async function list() {
      let found = [];
      try { found = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId); } catch { /* 목록 없음 */ }
      const now = stream && stream.getVideoTracks()[0].getSettings().deviceId;
      $('from').replaceChildren(...found.map((d, i) => new Option(d.label || '카메라 ' + (i + 1), d.deviceId)));
      if (now) $('from').value = now;
      $('from').hidden = !on || found.length < 2;
    }
    function paint() {
      $('toggle').textContent = on ? '카메라 숨기기' : '카메라 보이기';
      $('toggle').setAttribute('aria-pressed', String(on));
      $('shape').hidden = $('home').hidden = !on; $('shape').value = place.shape;
      if (!on) $('from').hidden = true;
    }
    async function start() {
      const mine = ++turn;
      cut(); on = true; paint(); say('카메라를 여는 중입니다.');
      const base = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
      try {
        if (!navigator.mediaDevices) throw new Error('unsupported');
        let next;
        try { next = await navigator.mediaDevices.getUserMedia({ video: from ? { ...base, deviceId: { exact: from } } : base }); }
        catch (e) { if (!from || e.name === 'NotAllowedError') throw e; from = ''; next = await navigator.mediaDevices.getUserMedia({ video: base }); }
        if (mine !== turn) { next.getTracks().forEach(t => t.stop()); return; }
        stream = next; show(next); keep(); tell();
        next.getVideoTracks()[0].addEventListener('ended', () => { if (stream === next) { stop(); say('카메라 연결이 끊겼습니다. 「카메라 보이기」를 다시 눌러 주세요.'); } });
        await list();
        say('카메라가 화면에 나옵니다. 영상을 끌어서 옮기고, 모서리를 끌어 크기를 바꾸세요.');
      } catch (e) {
        if (mine !== turn) return;
        stop();
        say(e.name === 'NotAllowedError' ? '카메라 권한을 허용해 주세요(주소창 왼쪽 아이콘 → 카메라).' : e.name === 'NotFoundError' ? '연결된 카메라를 찾지 못했습니다.' : '카메라를 열지 못했습니다. 다른 프로그램이 쓰고 있지 않은지 확인해 주세요.');
      }
    }
    function stop() { turn++; on = false; cut(); paint(); keep(); tell(); }

    $('toggle').addEventListener('click', () => { if (on) { stop(); say('카메라를 숨겼습니다.'); } else start(); });
    $('from').addEventListener('change', () => { from = $('from').value; start(); });
    $('shape').addEventListener('change', () => { place.shape = $('shape').value; put(); moved(); });
    $('home').addEventListener('click', () => { Object.assign(place, { x: 1, y: 1 }); put(); moved(); });

    async function offer(to) {
      if (!on || !stream) return;
      const old = peers.get(to); if (old) old.close();
      const p = new RTCPeerConnection(); peers.set(to, p);
      p.onconnectionstatechange = () => { if (/failed|closed/.test(p.connectionState) && peers.get(to) === p) { p.close(); peers.delete(to); } };
      const sender = p.addTrack(stream.getVideoTracks()[0], stream);
      await p.setLocalDescription();
      // 같은 컴퓨터 안이라 회선 걱정이 없다. 큰 스크린에서 흐려지지 않게 원래 해상도를 지킨다.
      try { const q = sender.getParameters(); q.degradationPreference = 'maintain-resolution'; q.encodings[0].maxBitrate = 6e6; await sender.setParameters(q); } catch { /* 기본값 사용 */ }
      await gathered(p);
      if (peers.get(to) === p) channel.postMessage({ from: me, offer: to, sdp: p.localDescription.sdp });
    }
    channel.onmessage = ({ data: d }) => {
      if (!d) return;
      if (d.ready && on) tell();
      if (d.to !== me) return;
      if (d.want) offer(d.want).catch(() => {});
      if (d.answer && peers.has(d.answer)) peers.get(d.answer).setRemoteDescription({ type: 'answer', sdp: d.sdp }).catch(() => {});
      if (d.move) { place = clean({ ...place, ...d.move }); put(); keep(); tell(); }
    };
    window.addEventListener('pagehide', () => { if (on) channel.postMessage({ from: me, cam: { on: false } }); });
    let again = false; try { again = sessionStorage.getItem(KEY) === '1'; } catch { /* 저장 불가 */ }
    paint();
    if (again) start(); // 새로고침해도 켜 둔 카메라를 이어서 보인다.
  }

  function begin() {
    slide = document.getElementById('slide');
    if (!slide || (HOST && !document.querySelector('.pz-preview'))) return false;
    slide.append(box);
    if (window.ResizeObserver) new ResizeObserver(put).observe(slide); else window.addEventListener('resize', put);
    if (HOST) host(); else audience();
    return true;
  }
  let tries = 0;
  const wait = () => { if (!begin() && tries++ < 60) setTimeout(wait, 250); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wait, { once: true }); else wait();

  const css = document.createElement('style');
  css.textContent = ''
    + '.cam-box{position:absolute;z-index:6;cursor:move;touch-action:none;user-select:none}.cam-box[hidden],.slide[data-blackout=true] .cam-box{display:none}'
    + '.cam-box video{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;border-radius:clamp(6px,1.4cqw,26px);box-shadow:0 .4cqw 1.8cqw #0005}'
    + '.cam-box[data-shape=circle] video{border-radius:50%}'
    + '.cam-box[data-shape=soft] video{border-radius:0;box-shadow:none;-webkit-mask:linear-gradient(90deg,#0000,#000 14%,#000 86%,#0000),linear-gradient(#0000,#000 14%,#000 86%,#0000);-webkit-mask-composite:source-in;mask-composite:intersect}'
    + '.cam-box i{position:absolute;width:26px;height:26px;border-radius:50%;background:#ffc54d;border:3px solid #fff;box-shadow:0 1px 5px #0006;opacity:0;transition:opacity .15s}'
    + '.cam-box:hover i,.cam-drag i{opacity:1}@media(hover:none){body[data-view=operator] .cam-box i{opacity:.85}}'
    + '.cam-box[data-grip=tl] i{left:-6px;top:-6px;cursor:nwse-resize}.cam-box[data-grip=br] i{right:-6px;bottom:-6px;cursor:nwse-resize}'
    + '.cam-box[data-grip=tr] i{right:-6px;top:-6px;cursor:nesw-resize}.cam-box[data-grip=bl] i{left:-6px;bottom:-6px;cursor:nesw-resize}'
    + '.pz-root .cam-bar [hidden]{display:none}.cam-bar select{min-width:0;min-height:52px;border:0;border-radius:8px;background:#ffe4a6;color:#1b2a24;font:inherit;font-size:16px;padding:0 10px;text-overflow:ellipsis}'
    + '@media(max-width:1000px){.cam-bar select{min-height:46px;font-size:15px}}'
    + '@media(max-width:560px){.pz-show>.cam-bar>[data-cam=toggle][aria-pressed=false]{grid-column:1/-1}}';
  document.head.appendChild(css);
})();
