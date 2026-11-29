/* EKODI worship slides: ☰ menu for the projection controls (all weekly pages).
   - The control bar stays hidden until the ☰ button is pressed, then shows as one row.
   - "암전" is relabelled "화면 가리기" (blacks out the slide, keyboard B).
   - The ☰ button fades after 3 s without input so it does not sit on the projection. */
(()=>{
  const controls=document.getElementById('stage-controls');
  if(!controls||document.getElementById('stage-menu-toggle'))return;
  const body=document.body;

  const blackout=document.getElementById('blackout');
  if(blackout){
    blackout.textContent='화면 가리기';
    blackout.title='암전: 슬라이드를 잠시 검은 화면으로 가립니다 (다시 누르면 복귀, 키보드 B)';
    blackout.setAttribute('aria-label','화면 가리기(암전) — 슬라이드를 검은 화면으로 가리기/복귀');
  }
  const fullscreen=document.getElementById('fullscreen');
  if(fullscreen){fullscreen.textContent='전체화면';fullscreen.title='전체화면 켜기/끄기 (키보드 F)';}

  const toggle=document.createElement('button');
  toggle.type='button';
  toggle.id='stage-menu-toggle';
  toggle.className='stage-menu-toggle';
  toggle.setAttribute('aria-label','슬라이드 메뉴');
  toggle.setAttribute('aria-controls','stage-controls');
  toggle.setAttribute('aria-expanded','false');
  toggle.innerHTML='<span></span><span></span><span></span>';
  controls.insertAdjacentElement('afterend',toggle);

  const setOpen=open=>{
    body.classList.toggle('stage-menu-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'슬라이드 메뉴 닫기':'슬라이드 메뉴');
  };
  toggle.addEventListener('click',event=>{event.stopPropagation();setOpen(!body.classList.contains('stage-menu-open'));});
  document.addEventListener('click',event=>{
    if(!body.classList.contains('stage-menu-open'))return;
    if(controls.contains(event.target)||toggle.contains(event.target))return;
    setOpen(false);
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape')setOpen(false);});

  let idleTimer=0;
  const wake=()=>{
    body.classList.remove('stage-idle');
    clearTimeout(idleTimer);
    idleTimer=setTimeout(()=>body.classList.add('stage-idle'),3000);
  };
  ['pointermove','pointerdown','keydown','touchstart'].forEach(type=>document.addEventListener(type,wake,{passive:true}));
  wake();
})();
