(() => {
  'use strict';
  const allowedViews = new Set(['bulletin','operator','stage','vertical']);
  const query = new URLSearchParams(location.search);
  const view = allowedViews.has(query.get('view')) ? query.get('view') : 'bulletin';
  document.body.dataset.view = view;
  document.querySelectorAll('[data-mode-link]').forEach(link => {
    if (link.dataset.modeLink === view) {
      link.setAttribute('aria-current','page');
      // Preparation views live in the folded "예배 준비" group; keep it open when active.
      const group = link.closest('.mode-nav-prep');
      if (group) group.open = true;
    }
  });

  // Public, fixed data derived from the 2026-12-06 worship preparation packet.
  // No viewer data, platform tokens, stream keys or unpublished member content.
  const slides = [
    {
      "title": "에코디교회",
      "kicker": "WHO IS GOD? WHO AM I? WHAT DO I DO?",
      "lines": [
        "잠시 후 예배가 시작됩니다",
        "기대하는 마음으로 미리 준비해 주세요"
      ],
      "cover": true
    },
    {
      "title": "Praise & Worship",
      "kicker": "경배찬양",
      "lines": [
        "찬양곡: 확인필요",
        "다같이"
      ]
    },
    {
      "title": "Call to Worship *",
      "kicker": "예배부름",
      "lines": [
        "무너진 자리에서 위로자를 기다리며 오실 주님을 바라는 우리를 하나님이 예배에 초대하십니다"
      ]
    },
    {
      "title": "Processional Hymn *",
      "kicker": "입례찬송",
      "lines": [
        "찬양곡: 확인필요",
        "다같이"
      ]
    },
    {
      "title": "Community Confession *",
      "kicker": "공동고백",
      "lines": [
        "무너진 마음을 일으키시는 하나님 앞에서 공동체가 고백합니다"
      ]
    },
    {
      "title": "공동체 고백",
      "kicker": "Community Confession",
      "lines": [
        "하나님은 우리를 세상에서 하나님의 구별된 백성으로 부르셨습니다.\n(갈 4:4-7, 롬 8:14-17, 벧전 2:9, 히 10:24-25)",
        "하나님은 우리를 복음으로 서로 환대하며 나누는 공동체로 세우셨습니다.\n(창 1:27, 31, 행 2:42-47, 롬 12:13)",
        "하나님은 우리를 세상에서 자기비움과 자기부정으로 자유롭고 거룩하게 하십니다.\n(행 1:8, 롬 8:28, 벧전 2:11-12, 렘 29:4-7, 빌 2:5-8, 눅 9:23)"
      ]
    },
    {
      "title": "Hymn of Repentance",
      "kicker": "회개찬송",
      "lines": [
        "찬양곡: 확인필요",
        "다같이"
      ]
    },
    {
      "title": "Congregational Prayer",
      "kicker": "대표기도",
      "lines": [
        "맡은이"
      ]
    },
    {
      "title": "Scripture Reading",
      "kicker": "말씀봉독",
      "lines": [
        "예레미야애가 1:1–9a",
        "EKODI 2026-12 공통본문"
      ]
    },
    {
      "title": "Hymn before the Sermon",
      "kicker": "말씀찬송",
      "lines": [
        "찬양곡: 확인필요",
        "다같이"
      ]
    },
    {
      "title": "홀로 앉은 성 · 위로할 자가 없도다",
      "kicker": "예레미야애가 1장 배경",
      "lines": [
        "주전 587/586년 예루살렘 함락 이후의 탄식시",
        "1–4장 알파벳 시(답관체) · 슬픔을 처음부터 끝까지 말함",
        "‘위로할 자가 없다’ — 1장의 후렴(2·9·16·17·21절)"
      ]
    },
    {
      "title": "슬프다\n이 성이여",
      "kicker": "Sermon",
      "lines": [
        "2026.12.06 · 예레미야애가 1:1–9a"
      ],
      "cover": true,
      "sermonTitle": true
    },
    {
      "title": "위로할 자가 없을 때",
      "kicker": "말씀나눔",
      "lines": [
        "무너진 예루살렘은 밤새 울지만\n곁에서 위로하는 이가 없습니다.",
        "애가는 그 슬픔을 숨기지 않고\n하나님 앞에 그대로 쏟아 놓습니다.",
        "대림절, 우리는 무너진 자리에서\n위로자로 오실 주님을 기다립니다."
      ]
    },
    {
      "title": "1 | 홀로 앉은 성, 숨기지 않는 슬픔",
      "kicker": "말씀나눔",
      "lines": [
        "사람이 가득하던 성이\n과부처럼 홀로 앉았습니다.",
        "밤새 울어도 위로할 이가 없고\n믿던 이들은 등을 돌렸습니다.",
        "애가는 슬픔을 감추지 않고\n하나님 앞에서 정직하게 웁니다."
      ]
    },
    {
      "title": "2 | 무너진 이유를 바라보다",
      "kicker": "말씀나눔",
      "lines": [
        "절기에 오는 이 없어\n시온의 길들이 슬퍼합니다.",
        "애가는 그 무너짐이\n많은 죄 때문이라고 고백합니다.",
        "정직한 회개가\n회복의 첫걸음입니다."
      ]
    },
    {
      "title": "3 | 나중을 생각하지 않은 성",
      "kicker": "말씀나눔",
      "lines": [
        "고난 중에 예루살렘은\n옛날의 귀한 것들을 떠올립니다.",
        "자기의 나중을 생각하지 않은 것이\n무너짐의 뿌리였습니다.",
        "대림절은 우리의 나중을\n오실 주님 앞에서 다시 생각하게 합니다."
      ]
    },
    {
      "title": "그리스도의 복음 | 위로하러 오신 주님",
      "kicker": "말씀나눔",
      "lines": [
        "위로할 자가 없다던 그 자리에\n하나님은 내 백성을 위로하라 하십니다(사 40:1).",
        "예수 그리스도는\n무너질 성을 보며 우신 주님이십니다(눅 19:41).",
        "그분이 위로자로 오셨고\n다시 오십니다."
      ]
    },
    {
      "title": "함께 나눌 세 가지 질문",
      "kicker": "말씀나눔",
      "lines": [
        "요즘 내가 하나님 앞에 정직하게 내놓아야 할\n슬픔이나 무너짐은 무엇입니까?",
        "나는 내 삶의 ‘나중’을\n오실 주님 앞에서 생각하며 살고 있습니까?",
        "위로할 이가 없는 이웃에게\n이번 주 내가 위로가 될 수 있는 길은 무엇입니까?"
      ]
    },
    {
      "title": "공동체의 응답",
      "kicker": "인도자 · 회중",
      "lines": [
        "무너진 자리에서도 / 하나님 앞에 정직하게 울겠습니다",
        "우리의 죄와 허물을 / 숨기지 않고 고백하겠습니다",
        "오늘을 넘어 나중을 / 오실 주님 앞에서 생각하겠습니다",
        "위로하러 오신 주님을 따라 / 이웃의 곁에 서겠습니다",
        "다함께 / 말씀대로 살아내고 살려내겠습니다"
      ]
    },
    {
      "title": "이번 주 실천 한 걸음",
      "kicker": "말씀나눔",
      "lines": [
        "이번 주 위로가 필요한 한 사람에게\n5분 동안 연락하고 그 이야기를 듣습니다.",
        "날마다 예레미야애가를 읽으며\n나의 슬픔과 죄를 정직하게 아룁니다.",
        "상대의 형편과 동의를 존중합니다."
      ]
    },
    {
      "title": "Prayer in Response to the Word",
      "kicker": "말씀기도",
      "lines": [
        "다같이"
      ]
    },
    {
      "title": "Hymn of Commitment",
      "kicker": "결단찬송",
      "lines": [
        "찬양곡: 확인필요",
        "다같이"
      ]
    },
    {
      "title": "이번 주 매일묵상 · 12/06–12/12",
      "kicker": "EKODI 공통본문",
      "lines": [
        "일 12/06 예레미야애가 1:1–9a · 월 12/07 예레미야애가 1:9b–15",
        "화 12/08 예레미야애가 1:16–22 · 수 12/09 예레미야애가 2:1–12",
        "목 12/10 예레미야애가 2:13–22 · 금 12/11 예레미야애가 3:1–18",
        "토 12/12 예레미야애가 3:19–39"
      ]
    },
    {
      "title": "Community Announce",
      "kicker": "교회소식",
      "lines": [
        "오늘은 대림절 둘째 주일입니다",
        "무너진 자리에서 위로자로 오실 주님을 기다립니다",
        "12월 매일묵상은 예레미야애가로 이어집니다",
        "온라인 예배 다국어 자막(영어·중국어·일본어·베트남어·몽골어)",
        "12/27(주일) 주일모임 후 제3회 공동의회 · 세례교인 참석"
      ]
    },
    {
      "title": "Sending Hymn *",
      "kicker": "파송찬송",
      "lines": [
        "찬양곡: 확인필요",
        "다같이"
      ]
    },
    {
      "title": "주기도문",
      "kicker": "THE LORD'S PRAYER",
      "lines": [
        "한국어 · English · 中文 · 日本語 · Tiếng Việt",
        "주기도문 5개 언어 전문 수록"
      ]
    },
    {
      "title": "주기도문 | 한국어",
      "kicker": "THE LORD'S PRAYER",
      "lines": [
        "하늘에 계신 우리 아버지,",
        "아버지의 이름을 거룩하게 하시며 아버지의 나라가 오게 하시며",
        "아버지의 뜻이 하늘에서와 같이 땅에서도 이루어지게 하소서.",
        "오늘 우리에게 일용할 양식을 주시고",
        "우리가 우리에게 잘못한 사람을 용서하여 준 것 같이",
        "우리 죄를 용서하여 주시고 우리를 시험에 빠지지 않게 하시고",
        "악에서 구하소서.",
        "나라와 권능과 영광이 영원히 아버지의 것입니다. 아멘."
      ]
    },
    {
      "title": "주기도문 | English",
      "kicker": "THE LORD'S PRAYER",
      "lines": [
        "Our Father which art in heaven,",
        "Hallowed be thy name. Thy kingdom come.",
        "Thy will be done in earth, as it is in heaven.",
        "Give us this day our daily bread.",
        "And forgive us our debts, as we forgive our debtors.",
        "And lead us not into temptation, but deliver us from evil:",
        "For thine is the kingdom, and the power, and the glory, for ever. Amen."
      ]
    },
    {
      "title": "주기도문 | 中文",
      "kicker": "THE LORD'S PRAYER",
      "lines": [
        "我们在天上的父：",
        "愿人都尊你的名为圣。愿你的国降临。",
        "愿你的旨意行在地上，如同行在天上。",
        "我们日用的饮食，今日赐给我们。",
        "免我们的债，如同我们免了人的债。",
        "不叫我们遇见试探，救我们脱离凶恶。",
        "因为国度、权柄、荣耀，全是你的，直到永远。阿们。"
      ]
    },
    {
      "title": "주기도문 | 日本語",
      "kicker": "THE LORD'S PRAYER",
      "lines": [
        "天にまします我らの父よ、",
        "願わくは御名をあがめさせたまえ。御国を来たらせたまえ。",
        "御心の天になるごとく、地にもなさせたまえ。",
        "我らの日用の糧を、今日も与えたまえ。",
        "我らに罪を犯す者を我らが赦すごとく、我らの罪をも赦したまえ。",
        "我らを試みにあわせず、悪より救い出したまえ。",
        "国と力と栄えとは、限りなく汝のものなればなり。アーメン。"
      ]
    },
    {
      "title": "주기도문 | Tiếng Việt",
      "kicker": "THE LORD'S PRAYER",
      "lines": [
        "Lạy Cha chúng con ở trên trời,",
        "danh Cha được thánh. Nước Cha được đến.",
        "Ý Cha được nên, ở đất như trời.",
        "Xin cho chúng con hôm nay đồ ăn đủ ngày.",
        "Xin tha tội lỗi cho chúng con, như chúng con cũng tha kẻ phạm tội nghịch cùng chúng con.",
        "Xin chớ để chúng con bị cám dỗ, mà cứu chúng con khỏi điều ác.",
        "Vì nước, quyền, vinh hiển đều thuộc về Cha đời đời. A-men."
      ]
    }
  ];


  // Korean is the canonical sermon title. Translation buttons only alter this
  // title on the dedicated sermon slide; no other liturgical slide is translated.
  const SERMON_TITLES=Object.freeze({
    ko:'슬프다\n이 성이여',
    en:'Alas, the City Sits Alone.',
    zh:'哀哉，这城独坐。',
    ja:'ああ、この都はひとり座す。',
    vi:'Than ôi, thành này ngồi đơn độc.'
  });
  const validTitleLanguage=value=>Object.hasOwn(SERMON_TITLES,value)?value:'ko';
  let sermonLanguage='ko';
  let sermonTitleOverride='';

  const storageKey='ekodi:church:worship:2026-12-06:slide';
  let slideIndex=0;
  let blackout=false;
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
    if(saved && Number.isInteger(saved.slide) && saved.slide>=0 && saved.slide<slides.length) slideIndex=saved.slide;
    if(saved && saved.blackout===true) blackout=true;
    if(saved) sermonLanguage=validTitleLanguage(saved.sermonLanguage);
  } catch { /* Blocked/private storage starts safely from the first slide. */ }
  const slideEl=document.querySelector('#slide');
  const kickerEl=document.querySelector('#slide-kicker');
  const titleEl=document.querySelector('#slide-title');
  const bodyEl=document.querySelector('#slide-body');
  const numberEl=document.querySelector('#slide-number');
  const progressEl=document.querySelector('#progress');
  const selectEl=document.querySelector('#slide-picker');
  const sermonLangNav=document.querySelector('#sermon-title-languages');

  function render(){
    const data=slides[slideIndex];
    // A sermon title changed in the Google 주보 original replaces every
    // language: the prepared translations would no longer match it.
    const displayedTitle=data.sermonTitle?(sermonTitleOverride||SERMON_TITLES[sermonLanguage]):data.title;
    titleEl.textContent=displayedTitle;
    kickerEl.textContent=data.kicker;
    if(sermonLangNav){
      sermonLangNav.hidden=!data.sermonTitle;
      sermonLangNav.querySelectorAll('[data-sermon-lang]').forEach(button=>{
        button.setAttribute('aria-pressed',String(data.sermonTitle&&button.dataset.sermonLang===sermonLanguage));
      });
    }
    bodyEl.replaceChildren();
    for(const line of data.lines){const p=document.createElement('p');p.textContent=line;bodyEl.append(p);}
    // Original Google Slides page rendered as an image; the text above stays
    // in the DOM for screen readers, search and the operator picker.
    let picture=slideEl.querySelector('.slide-picture');
    if(data.image){
      if(!picture){picture=document.createElement('img');picture.className='slide-picture';picture.decoding='async';slideEl.prepend(picture);}
      picture.src=data.image;picture.alt=[data.title,data.kicker,...data.lines].join(' · ');
      const next=slides[slideIndex+1];if(next&&next.image){const pre=new Image();pre.src=next.image;}
    }else if(picture){picture.remove();}
    slideEl.dataset.image=data.image?'true':'false';
    slideEl.dataset.titleSlide=data.cover?'true':'false';
    slideEl.dataset.blackout=blackout?'true':'false';
    numberEl.textContent=(slideIndex+1)+' / '+slides.length;
    progressEl.textContent=(slideIndex+1)+' / '+slides.length;
    document.querySelectorAll('#blackout,#operator-blackout').forEach(button=>button.setAttribute('aria-pressed',String(blackout)));
    if(selectEl)selectEl.value=String(slideIndex);
    document.title=displayedTitle.replaceAll('\n',' ')+' | 에코디교회';
  }
  function broadcastState(){
    const state=JSON.stringify({slide:slideIndex,blackout,sermonLanguage});
    try {localStorage.setItem(storageKey,state);}catch{/* Slide still works if storage is blocked. */}
    if(channel) try{channel.postMessage({slide:slideIndex,blackout,sermonLanguage});}catch{}
  }
  function goTo(index){
    slideIndex=Math.min(slides.length-1,Math.max(0,index));
    render();broadcastState();
  }
  function toggleBlackout(){blackout=!blackout;render();broadcastState();}
  function applyState(saved){
    if(!saved||!Number.isInteger(saved.slide)||saved.slide<0||saved.slide>=slides.length)return;
    slideIndex=saved.slide;blackout=saved.blackout===true;
    sermonLanguage=validTitleLanguage(saved.sermonLanguage);
    render();
  }
  let channel=null;
  if(typeof BroadcastChannel==='function'){
    try{channel=new BroadcastChannel('ekodi-church-worship-20261206');channel.onmessage=event=>applyState(event.data);}catch{}
  }
  window.addEventListener('storage',event=>{
    if(event.key!==storageKey||!event.newValue)return;
    try{applyState(JSON.parse(event.newValue));}catch{}
  });
  if(selectEl){
    slides.forEach((data,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=(index+1)+'. '+data.title.replaceAll('\n',' ');selectEl.append(option);});
    selectEl.addEventListener('change',()=>goTo(Number(selectEl.value)));
  }
  for(const [id,callback] of Object.entries({
    'previous':()=>goTo(slideIndex-1),'next':()=>goTo(slideIndex+1),
    'operator-prev':()=>goTo(slideIndex-1),'operator-next':()=>goTo(slideIndex+1),
    'blackout':toggleBlackout,'operator-blackout':toggleBlackout,
    'fullscreen':()=>{if(document.fullscreenElement){document.exitFullscreen?.();}else{document.querySelector('#presentation').requestFullscreen?.();}},
    'print-bulletin':()=>window.print(),
    'open-stage':()=>window.open('?view=stage','ekodi-church-stage'),
    'open-vertical':()=>window.open('?view=vertical','ekodi-church-vertical'),
    'copy-stage-url':async()=>{
      const url=new URL(location.href);url.search='?view=stage';
      try{await navigator.clipboard.writeText(url.href);}catch{window.prompt('발표 화면 주소를 복사하세요',url.href);}
    }
  })){
    document.getElementById(id)?.addEventListener('click',callback);
  }

  sermonLangNav?.querySelectorAll('[data-sermon-lang]').forEach(button=>{
    button.addEventListener('click',()=>{
      if(!slides[slideIndex]?.sermonTitle)return;
      sermonLanguage=validTitleLanguage(button.dataset.sermonLang);
      render();
      broadcastState(); // Keep presenter, stage and 9:16 view synchronized.
    });
  });

  document.addEventListener('keydown',event=>{
    const tag=event.target?.tagName;
    if(event.altKey||event.metaKey||event.ctrlKey||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(tag))return;
    if(view==='bulletin')return;
    let fn;
    if(['ArrowRight','PageDown',' '].includes(event.key))fn=()=>goTo(slideIndex+1);
    if(['ArrowLeft','PageUp'].includes(event.key))fn=()=>goTo(slideIndex-1);
    if(event.key==='Home')fn=()=>goTo(0);
    if(event.key==='End')fn=()=>goTo(slides.length-1);
    if(event.key.toLowerCase()==='b')fn=toggleBlackout;
    if(event.key.toLowerCase()==='f')fn=()=>{
      if(document.fullscreenElement)document.exitFullscreen?.();
      else document.querySelector('#presentation').requestFullscreen?.();
    };
    if(fn){event.preventDefault();fn();}
  });
  render();
  // Synced Google originals (worship/bulletin-data.js) patch song titles,
  // scripture and the sermon title on these slides, then redraw.
  window.EkodiWorshipSlides={
    slides,
    refresh:()=>render(),
    setSermonTitle:title=>{
      const clean=String(title||'').trim();
      sermonTitleOverride=clean&&clean.replace(/\s+/g,' ')!==SERMON_TITLES.ko.replace(/\s+/g,' ')?clean:'';
      render();
    }
  };

  // Bulletin sheets keep the A4-landscape layout and scale proportionally so a
  // whole page always fits one screen (window resize and browser zoom alike).
  function fitSheets(){
    const top=(document.querySelector('#topbar')?.offsetHeight||0)+24;
    document.querySelectorAll('.bp-frame').forEach(frame=>{
      const avail=frame.parentElement.clientWidth;
      const scale=Math.min(avail/1123,Math.max(.2,(window.innerHeight-top)/794));
      frame.style.setProperty('--bp-scale',String(scale));
      frame.style.width=Math.floor(1123*scale)+'px';frame.style.height=Math.floor(794*scale)+'px';frame.style.margin='0 auto';
    });
  }
  fitSheets();window.addEventListener('resize',fitSheets);
  if(window.ResizeObserver){const ro=new ResizeObserver(fitSheets);document.querySelectorAll('.bp-pages').forEach(el=>ro.observe(el));}
})();