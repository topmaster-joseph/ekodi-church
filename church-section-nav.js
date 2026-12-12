// EKODI Church single-content navigation. Only the selected subject is visible.
// Preserve the original deep links, tenant boundaries, and locally saved private records.
(() => {
  'use strict';
  const main=document.querySelector('body > main');
  if(!main) return;
  const sections=[...main.children].filter(node=>node.matches('section'));
  const strip=document.createElement('nav');
  strip.className='church-section-subnav';
  strip.setAttribute('aria-label','선택한 메뉴의 세부 항목');
  strip.hidden=true;
  main.prepend(strip);

  const categories={
    // 2026-12-12 owner: 주보·PPT를 주보와 PPT로 나누고, 유튜브 채널을 따로 바로 보인다.
    worship:[
      ['예배안내','#worship'],
      ['주보','#bulletin'],
      ['PPT','#slides'],
      ['온라인 방송','#online'],
      ['유튜브 채널','#youtube']
    ],
    together:[
      ['교회소개','#about'],
      ['공동체','#community'],
      ['협력소식','#partner-news'],
      ['오시는 길','#location'],
      ['참여·후원','/ekodichurch/together/'],
      ['큐티인 신청','/qtin/church']
    ]
  };
  const match={
    worship:'worship','weekly-worship':'worship',bulletin:'worship',slides:'worship',online:'worship',youtube:'worship',
    together:'together',about:'together',community:'together',
    'partner-news':'together',location:'together'
  };
  const targetSections={
    home:['hero','church-public-panels'],
    worship:['worship'],
    'weekly-worship':['weekly-worship'],
    bulletin:['bulletin'],
    slides:['slides'],
    online:['online'],
    youtube:['online'],
    together:['community'],
    about:['about'],
    community:['community'],
    'partner-news':['partner-news'],
    location:['location'],
    message:['message'],
    'church-schedules':['church-public-panels'],
    notices:['church-public-panels'],
    schedule:['church-public-panels']
  };
  const name=node=>node.id||(['hero','church-public-panels'].find(v=>node.classList.contains(v))||'');
  const current=()=>{
    let key='home';
    try{key=decodeURIComponent(location.hash.slice(1)||'home')}catch{return 'home'}
    if(Object.hasOwn(targetSections,key))return key;
    const target=document.getElementById(key);
    const section=target&&sections.find(item=>item.contains(target));
    return section?name(section):'home';
  };

  function show(){
    const key=Object.hasOwn(targetSections,current())?current():'home';
    const showing=new Set(targetSections[key]);
    sections.forEach(section=>section.classList.toggle('church-section-active',showing.has(name(section))));
    main.classList.add('church-section-filtered');
    document.body.dataset.churchSelectedSection=key;
    const group=match[key];
    strip.replaceChildren();
    if(group){
      const choices=categories[group];
      for(const [label,url] of choices){
        const link=document.createElement('a');
        link.href=url;
        link.textContent=label;
        const active=url==='#'+key||(key==='together'&&url==='#community');
        if(active)link.setAttribute('aria-current','page');
        strip.append(link);
      }
      strip.hidden=false;
    }else strip.hidden=true;
    document.querySelectorAll('.site-header #main-nav a').forEach(link=>{
      if(!link.hash || !['#worship','#together'].includes(link.hash))return;
      if(group&&link.hash==='#'+group)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    window.EKODIChurchI18n?.refresh?.();
    // URL back/forward navigation also restores the selected content.
    if(key!=='home'){
      // Only the selected content is shown, so the page top is the subnav itself.
      // Scrolling the subnav into view hid it under the sticky header (2026-12-12).
      if(location.hash){
        if(strip.hidden){
          const focus=sections.find(node=>showing.has(name(node)));
          if(focus)requestAnimationFrame(()=>focus.scrollIntoView({block:'start',behavior:'auto'}));
        }else requestAnimationFrame(()=>window.scrollTo?.({top:0,behavior:'auto'}));
      }
    }
  }
  window.addEventListener('hashchange',show);
  show();
  // On a direct visit (e.g. /ekodichurch/#worship) the browser jumps to the anchor
  // after this script runs, hiding the subnav under the sticky header. Re-apply once loaded.
  const settle=()=>{if(location.hash&&!strip.hidden)window.scrollTo?.({top:0,behavior:'auto'})};
  if(document.readyState==='complete')setTimeout(settle,60);
  else window.addEventListener?.('load',()=>{settle();setTimeout(settle,250)},{once:true});
})();
