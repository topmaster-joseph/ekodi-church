const SUPABASE_URL='https://renzehysxirjilvdxacv.supabase.co';
const PUBLISHABLE_KEY='sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
const $=(id)=>document.getElementById(id);
let service='sunday';
let activeSession=null;
let accessReady=false;
const names={sunday:'주일모임',saturday:'토요모임'};
// 한 화면, 두 소속(2026-12-07): 경로가 사이트를 정합니다.
// 교회 예배준비실은 주일모임만, 에코디선교회 모임준비실(/ekodimission/prep/)은 토요모임만 다룹니다.
// 저장 권한은 데이터베이스 규칙(church=주일, mission=토요)이 그대로 지킵니다.
const SITE=/^\/(?:ekodimission|mission)\//i.test(location.pathname)?'mission':'church';
const SITE_SERVICE=SITE==='mission'?'saturday':'sunday';
const SITE_INFO=SITE==='mission'
  ?{org:'에코디선교회',room:'모임준비실',meeting:'토요모임',home:'/ekodimission/',self:'https://ekodi.kr/ekodimission/prep/',other:{label:'교회 주일모임은 에코디교회 예배준비실에서 →',href:'/ekodichurch/my/?tab=prep'}}
  :{org:'에코디교회',room:'예배준비실',meeting:'주일모임',home:'/ekodichurch/',self:'https://ekodi.kr/ekodichurch/mypage/',other:{label:'토요모임은 에코디선교회 모임준비실에서 →',href:'/ekodimission/prep/'}};
service=SITE_SERVICE;
const DOC_NAME=SITE==='mission'?'순서지':'주보';
const defaultTimes={sunday:'일요일 오전 11시',saturday:'토요일 오전 11시'};

function esc(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}
function todayFor(type){
  const d=new Date();const target=type==='sunday'?0:6;let diff=(target-d.getDay()+7)%7;
  if(diff===0&&d.getHours()>=12)diff=7;d.setDate(d.getDate()+diff);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
}
function payload(){return{service,serviceName:names[service],time:defaultTimes[service],date:$('serviceDate').value,scripture:$('scripture').value.trim(),title:$('title').value.trim(),preacher:$('preacher').value.trim(),songs:$('songs').value.trim(),prayer:$('prayer').value.trim(),notice:$('notice').value.trim(),meal:$('meal').value.trim(),updatedAt:new Date().toISOString()}}
function render(){const p=payload();$('serviceLabel').textContent=p.serviceName;$('summary').innerHTML=`<dl><dt>일시</dt><dd>${esc(p.date)} · ${esc(p.time)}</dd><dt>본문</dt><dd>${esc(p.scripture||'미입력')}</dd><dt>제목</dt><dd>${esc(p.title||'미입력')}</dd><dt>설교</dt><dd>${esc(p.preacher||'미입력')}</dd><dt>찬양</dt><dd>${esc(p.songs||'미입력')}</dd><dt>대표기도</dt><dd>${esc(p.prayer||'미입력')}</dd><dt>공지</dt><dd>${esc(p.notice||'없음')}</dd><dt>식사준비</dt><dd>${esc(p.meal||'미정')}</dd></dl>`}
function setStatus(id,text='준비됨'){$(id).textContent=text;$(id).classList.add('ready')}
function saveLocal(){localStorage.setItem(`ekodi:church:worship:${service}`,JSON.stringify(payload()));render()}
function fill(p){$('serviceDate').value=p.date||p.service_date||todayFor(service);snapDate();$('scripture').value=p.scripture||'';$('title').value=p.title||'';$('preacher').value=p.preacher||'정찬균 목사';$('songs').value=p.songs||'';$('prayer').value=p.prayer||'';$('notice').value=p.notice||'';$('meal').value=p.meal||'';render()}
function loadLocal(){const raw=localStorage.getItem(`ekodi:church:worship:${service}`);if(raw){try{fill(JSON.parse(raw));return}catch{}}fill({date:todayFor(service),preacher:'정찬균 목사'})}
function record(p,published=false){return{service_type:p.service,service_date:p.date,service_name:p.serviceName,service_time:p.time,scripture:p.scripture,title:p.title,preacher:p.preacher,songs:p.songs,prayer:p.prayer,notice:p.notice,meal:p.meal,is_published:published,created_by:activeSession?.user?.id||null,updated_at:new Date().toISOString()}}
function loginUrl(){return `https://ekodi.kr/auth/?site=${SITE}&return_to=${encodeURIComponent(SITE_INFO.self)}`}
// The site's Content-Security-Policy allows only same-origin scripts, so the
// console talks to Supabase Auth/REST with fetch instead of a CDN client.
const SESSION_KEY='sb-renzehysxirjilvdxacv-auth-token';
const sb={ready:false};
function readSession(){
  // Only the church project's session is valid here; another EKODI project's
  // token would be rejected by this database, so fall back to the handoff.
  try{
    const parsed=JSON.parse(localStorage.getItem(SESSION_KEY)||'null');
    const s=parsed?.currentSession||parsed?.session||parsed;
    if(s?.access_token)return s;
  }catch{}
  return null;
}
function storeSession(s){
  const expires_at=s.expires_at||Math.floor(Date.now()/1000)+Number(s.expires_in||3600);
  const session={...s,expires_at};
  try{localStorage.setItem(SESSION_KEY,JSON.stringify(session))}catch{}
  return session;
}
async function authCall(path,body){
  const r=await fetch(SUPABASE_URL+'/auth/v1/'+path,{method:'POST',headers:{apikey:PUBLISHABLE_KEY,'content-type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
  const data=await r.json().catch(()=>({}));
  if(!r.ok||!data.access_token)throw new Error(data.msg||data.error_description||('auth_'+r.status));
  return storeSession(data);
}
async function currentSession(){
  const hash=new URLSearchParams(location.hash.replace(/^#/,''));
  const handoff=hash.get('ekodi_token');
  if(handoff){
    const s=await authCall('verify',{type:hash.get('ekodi_type')||'email',token_hash:handoff});
    history.replaceState(null,'',location.pathname+location.search);
    return s;
  }
  let s=readSession();
  if(s&&Number(s.expires_at||0)<Math.floor(Date.now()/1000)+30){
    s=s.refresh_token?await authCall('token?grant_type=refresh_token',{refresh_token:s.refresh_token}).catch(()=>null):null;
  }
  return s;
}
async function rest(path,{method='GET',body,prefer}={}){
  const headers={apikey:PUBLISHABLE_KEY,authorization:'Bearer '+activeSession.access_token,accept:'application/json'};
  if(body!==undefined)headers['content-type']='application/json';
  if(prefer)headers.Prefer=prefer;
  const r=await fetch(SUPABASE_URL+'/rest/v1/'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
  const text=await r.text();const data=text?JSON.parse(text):null;
  if(!r.ok)throw new Error(data?.message||('요청 실패 '+r.status));
  return data;
}
const TABLE='church_worship_materials';
async function ensureAuth(){
  try{
    activeSession=await currentSession();
    if(!activeSession){location.replace(loginUrl());return false}
    sessionStorage.setItem('ekodi-auth-token',activeSession.access_token);
    // 예배준비실 now lives inside 마이페이지; the old address forwards after login.
    if(location.pathname.startsWith('/ekodichurch/mypage')&&!new URLSearchParams(location.search).has('standalone')){location.replace('/ekodichurch/my/?tab=prep');return false}
    let access;
    try{access=await rest('rpc/current_site_access',{method:'POST',body:{p_site_key:SITE}})}
    catch(error){
      if(!sessionStorage.getItem('ekodi-church-mypage-relogin')){sessionStorage.setItem('ekodi-church-mypage-relogin','1');try{localStorage.removeItem(SESSION_KEY)}catch{}location.replace(loginUrl());return false}
      throw error;
    }
    sessionStorage.removeItem('ekodi-church-mypage-relogin');
    const status=String(access?.status||'');const role=String(access?.role||'');
    if(status!=='active'||role!=='tenant_admin'){
      document.body.innerHTML='<main style="max-width:720px;margin:80px auto;padding:24px;font-family:sans-serif"><h1>'+SITE_INFO.room+' 권한이 필요합니다.</h1><p>'+SITE_INFO.org+' 운영관리자 권한이 확인된 계정만 이 화면을 사용할 수 있습니다.</p><p><a href="https://ekodi.kr/my/">My EKODI로 돌아가기</a></p></main>';
      return false;
    }
    sb.ready=true;accessReady=true;
    const status2=document.querySelector('.status-card small');if(status2)status2.textContent=(activeSession.user?.email||'운영자')+' 계정으로 연결되었습니다.';
    await loadRemote();
    await loadReviews();
    await loadBulletinEditor();
    return true;
  }catch(error){
    console.error('[EKODI Church worship auth]',error);
    const status=document.querySelector('.status-card small');if(status)status.innerHTML='중앙 로그인 확인에 실패했습니다. <a href="'+loginUrl()+'">다시 로그인</a>';
    return false;
  }
}
async function loadRemote(){
  if(!accessReady||!sb.ready)return;
  const date=$('serviceDate').value||todayFor(service);
  let data=null;
  try{const rows=await rest(TABLE+'?select=*&service_type=eq.'+service+'&service_date=eq.'+date+'&limit=1');data=rows?.[0]||null}catch(error){console.warn('[worship load]',error.message);return}
  if(data){fill(data);localStorage.setItem(`ekodi:church:worship:${service}`,JSON.stringify({...data,service,serviceName:data.service_name,time:data.service_time,date:data.service_date}))}
  // 전주 기준 자동 입력(2026-12-20): 이번 주에 비어 있는 설교자·대표기도·식사준비는 바로 앞 모임 값으로 채운다(저장 전까지 수정 가능).
  try{
    const prev=(await rest(TABLE+'?select=service_date,preacher,prayer,meal&service_type=eq.'+service+'&service_date=lt.'+date+'&order=service_date.desc&limit=1'))?.[0];
    if(prev){
      const filled=[];
      for(const [id,key] of [['preacher','preacher'],['prayer','prayer'],['meal','meal']]){
        if(SITE==='mission'&&key==='prayer')continue; // 토요모임 마침기도는 그 주 말씀에 맞춘 글이라 지난주 것을 가져오지 않습니다.
        const el=$(id);if(el&&!el.value.trim()&&prev[key]){el.value=prev[key];filled.push(id)}
      }
      if(filled.length){render();const note=$('commonNote');if(note)note.dataset.prevFilled=prev.service_date;}
    }
  }catch(error){console.warn('[worship prev]',error.message)}
}

// The Google source inventory is read only after the existing tenant_admin
// session/RLS gate. Never publish Drive file IDs in a public static JSON file.
const ORIGINAL_TYPES=Object.freeze({
  sermon:{column:'sermon_url',suffix:'설교',path:'document'},
  bulletin:{column:'bulletin_url',suffix:'주보',path:'document'},
  slides:{column:'slides_url',suffix:'PPT',path:'presentation'}
});
function originalName(date,kind){
  const normalized=String(date||'');
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(normalized)||!ORIGINAL_TYPES[kind])return '';
  return normalized.slice(2,4)+normalized.slice(5,7)+normalized.slice(8,10)+'에코디'+ORIGINAL_TYPES[kind].suffix;
}
function originalGoogleUrl(value,kind){
  const raw=String(value||'').trim();
  if(!ORIGINAL_TYPES[kind]||!raw)return '';
  try{
    const u=new URL(raw);
    // Native Google Docs/Slides editing only. No public sharing, embeds or
    // arbitrary external redirects; Google itself checks edit permission.
    if(u.protocol!=='https:'||u.hostname!=='docs.google.com'||u.username||u.password||u.port)return '';
    const match=/^\/(document|presentation)\/d\/([A-Za-z0-9_-]{20,})(?:\/(?:edit|view))?\/?$/.exec(u.pathname);
    if(!match||match[1]!==ORIGINAL_TYPES[kind].path)return '';
    return 'https://docs.google.com/'+match[1]+'/d/'+match[2]+'/edit';
  }catch{return ''}
}
// 원본 바로 편집 카드는 아래 '모임 목록'의 날짜별 설교·주보·PPT 버튼과 겹쳐 없앴습니다(2026-12-08).

// EKODI 공통본문 레지스트리: 승인된 날짜는 본문을 자동으로 채우고 잠급니다(관리자 화면과 같은 규칙).
async function commonScripture(date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date||'')))return {};
  try{
    const r=await fetch('/api/public/scripture/common?date='+encodeURIComponent(date),{cache:'no-store'});
    if(r.status===404)return {};
    if(!r.ok)return {error:'공통본문 레지스트리를 확인할 수 없어 저장하지 않았습니다.'};
    const c=await r.json();
    return c.found&&c.status==='approved'&&c.passage?{passage:c.passage,title:c.title||''}:{};
  }catch{return {error:'공통본문 레지스트리를 확인할 수 없어 저장하지 않았습니다.'}}
}
async function applyCommonScripture(){
  const field=$('scripture');if(!field)return;
  if(service!=='sunday'){field.readOnly=false;return}
  const common=await commonScripture($('serviceDate').value);
  field.readOnly=Boolean(common.passage);
  if(common.passage){field.value=common.passage;render()}
  const note=$('commonNote');if(note)note.textContent=common.passage?'EKODI 공통본문 레지스트리: '+common.passage:(common.error||'');
}
// 에코디AI 한 문장 준비: 예전 관리자 화면의 '날짜 분석 · 초안 준비'를 예배준비실로 옮겼습니다.
function worshipDateFromCommand(command){
  const source=String(command||'').normalize('NFKC').trim();
  const wantDay=SITE_SERVICE==='saturday'?6:0;
  if(source.length<8||source.length>1600||!(SITE_SERVICE==='saturday'?/토요|모임/:/주일|예배/).test(source))throw new Error(SITE_INFO.meeting+' 준비 명령을 입력해 주세요.');
  const m=source.match(/(20\d{2})[-.년\/ ]+(\d{1,2})[-.월\/ ]+(\d{1,2})/)||source.match(/(\d{1,2})월\s*(\d{1,2})일/);
  let date='';
  if(m?.length===4)date=m[1]+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[3]).padStart(2,'0');
  else if(m?.length===3)date=new Date(Date.now()+9*3600e3).toISOString().slice(0,4)+'-'+String(m[1]).padStart(2,'0')+'-'+String(m[2]).padStart(2,'0');
  else throw new Error('모임 날짜를 입력해 주세요. 예: '+(SITE_SERVICE==='saturday'?'2026년 12월 12일 토요모임 준비':'2026년 12월 13일 주일모임 예배 및 유튜브 셋팅'));
  const check=new Date(date+'T00:00:00Z');
  if(!Number.isFinite(check.getTime())||check.toISOString().slice(0,10)!==date||check.getUTCDay()!==wantDay)throw new Error(SITE_SERVICE==='saturday'?'토요일 날짜만 자동 준비할 수 있습니다.':'주일(일요일) 날짜만 자동 준비할 수 있습니다.');
  return {date,youtube:/유튜브|youtube|방송/i.test(source)};
}
async function openServiceDate(date){
  document.querySelectorAll('.service-tab').forEach(b=>b.classList.toggle('active',b.dataset.service===SITE_SERVICE));service=SITE_SERVICE;
  $('serviceDate').value=date;render();
  await loadRemote();await applyCommonScripture();await loadBulletinEditor();
  const btn=document.querySelector('.panel-tabs [data-panel="panelService"]');
  if(btn&&btn.getAttribute('aria-expanded')!=='true')btn.click();
  $('panelService')?.scrollIntoView({behavior:'smooth',block:'nearest'});
}
async function runAiCommand(event){
  event.preventDefault();
  const status=$('aiCommandStatus'),links=$('aiCommandLinks');if(!status||!links)return;
  links.replaceChildren();
  try{
    const request=worshipDateFromCommand($('aiCommandText').value);
    status.textContent=request.date+' · 승인된 공통본문과 기존 자료 확인 중';
    await openServiceDate(request.date);
    const path='/ekodichurch/worship/'+request.date+'/';
    let packet=null;
    try{const r=await fetch(path+'materials.json',{cache:'no-store'});if(r.ok){const b=await r.json();if(b.date===request.date)packet=b}}catch{}
    if(packet&&!$('title').value){$('title').value=packet.title||'';$('preacher').value=packet.preacher||'정찬균 목사';render()}
    const add=(label,href)=>{const a=document.createElement('a');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;links.append(a)};
    if(packet){add(DOC_NAME+' 확인',path);add('PPT 16:9',path+'?view=stage');add('방송 진행자',path+'?view=operator')}
    if(request.youtube)add('교회 YouTube Studio','https://studio.youtube.com/');
    status.textContent=request.date+' · '+($('scripture').value?'공통본문 확인':'공통본문 미승인(초안만 가능)')+' · '+(packet?'기존 '+DOC_NAME+'·발표자료 연결':'자료 파일 생성 대기')+' · '+(request.youtube?'YouTube 예약은 직접 확인 필요':'YouTube 명령 없음')+' · 공개는 아래 최종 검토에서 승인하세요.';
  }catch(error){status.textContent='자동 준비 중단: '+error.message}
}
document.addEventListener('click',event=>{const t=event.target.closest('[data-review-tab]');if(!t)return;reviewTab=t.dataset.reviewTab;
  document.querySelectorAll('[data-review-tab]').forEach(b=>{const on=b===t;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on))});
  document.querySelectorAll('#reviewList .review-row').forEach(r=>{r.hidden=r.dataset.date!==reviewTab});
  void renderSheet(reviewTab,{row:sheetCtx.rows?.[reviewTab],page:sheetCtx.pages?.[reviewTab]||'',src:sheetCtx.src?.[reviewTab]})});
document.addEventListener('click',event=>{const b=event.target.closest('[data-load-date]');if(b)void openServiceDate(b.dataset.loadDate)});
document.addEventListener('submit',event=>{if(event.target?.id==='aiCommand')void runAiCommand(event)});
function meetingWeeks(){
  // KST 기준 '이번주' = 다가오는 모임일(당일 포함). 교회=주일, 선교회=토요일.
  const now=new Date(Date.now()+9*3600e3),target=SITE_SERVICE==='saturday'?6:0;
  const base=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+((target-now.getUTCDay()+7)%7));
  // 지난 모임은 목록에 두지 않는다. 다가올 2개만(2026-12-27 소유자 지시). 지난 자료 자체는 그대로 보관된다.
  return [0,7].map(o=>new Date(base+o*864e5).toISOString().slice(0,10));
}
let reviewTab='';
async function loadReviews(){
  const card=$('reviewCard'),list=$('reviewList');
  if(!card||!accessReady||!sb.ready)return;
  card.hidden=false;
  try{
    // 목록: 오늘을 포함해 다가올 모임 두 일자만 탭으로 보여 줍니다(2026-12-27).
    const weekly=SITE!=='church'?{services:[]}:await fetch('/ekodichurch/worship/weekly.json',{cache:'no-store'}).then(r=>r.ok?r.json():{services:[]}).catch(()=>({services:[]}));
    const pages=Object.fromEntries((weekly.services||[]).filter(v=>/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&v.page).map(v=>[v.date,v.page]));
    const dates=meetingWeeks();
    const items=dates.map(date=>({date,page:pages[date]||''}));
    // 초안 명령 없이: 이번·다음 모임 초안이 없으면 공통본문으로 자동 생성합니다(비공개).
    await autoDrafts(dates);
    const data=items.length?await rest(TABLE+'?select=service_date,title,scripture,preacher,songs,prayer,notice,service_time,is_published'+(SITE==='mission'?',sermon':'')+(SITE==='mission'?',bulletin,updated_at':'')+'&service_type=eq.'+SITE_SERVICE+'&service_date=in.('+items.map(v=>v.date).join(',')+')'):[];
    const rows=Object.fromEntries((data||[]).map(r=>[r.service_date,r]));
    if(SITE==='mission')await missionAutoSetup(rows,dates);
    // Google Drive originals (managers only; the table is closed to the public).
    let src={};try{const s=SITE==='church'&&items.length?await rest('church_worship_sources?select=service_date,bulletin_url,sermon_url,slides_url&service_type=eq.sunday&service_date=in.('+items.map(v=>v.date).join(',')+')'):[];src=Object.fromEntries((s||[]).map(r=>[r.service_date,r]))}catch{}
    const google=u=>/^https:\/\/(docs|drive)\.google\.com\//.test(u||'')?u:'';
    // 날짜 바로 옆 설교·주보·PPT: Google 원본 편집(교회만). 연결 전이면 '원본 연결' 하나만.
    const originals=d=>{if(SITE!=='church')return '';const o=src[d]||{};const links=[['sermon','설교'],['bulletin','주보'],['slides','PPT']].map(([kind,t])=>{const u=originalGoogleUrl(o[ORIGINAL_TYPES[kind].column],kind);return u?`<a class="source" href="${esc(u)}" target="_blank" rel="noopener noreferrer" title="${esc(originalName(d,kind))}">${t} ↗</a>`:''}).join('');return `<span class="review-sources">${links}<button type="button" class="source-edit" data-sources="${esc(d)}" title="Google 원본 링크 등록·변경">${links?'원본 변경':'원본 연결'}</button></span>`};
    // 일자 탭 2개(이번·다음 모임)만 나열하고, 누른 일자의 내용만 보여 줍니다. 처음엔 이번 모임.
    if(!items.some(v=>v.date===reviewTab))reviewTab=items[0]?.date||'';
    // 예배준비실(교회)은 다가올 주일 하나만 보여 준다(소유자 2026-12-20): 원본 링크 + 그 아래 같은 화면의 웹문서(바로 수정).
    const shown=SITE==='church'?items.slice(0,1):items;
    if(SITE==='church')reviewTab=shown[0]?.date||reviewTab;
    const active=reviewTab;
    const tabs=shown.length<2?'':`<div class="review-tabs" role="tablist">${shown.map(v=>`<button type="button" role="tab" data-review-tab="${esc(v.date)}" aria-selected="${v.date===active}" class="${v.date===active?'active':''}">${esc(Number(v.date.slice(5,7)))}/${esc(Number(v.date.slice(8,10)))}</button>`).join('')}</div>`;
    // 2027-01-02 소유자 지시(중복 정리): 선교회는 아래 검토 줄의 「고치기」와 위 메뉴 「찬양설정」이 같은 일을 하므로 이 두 버튼을 두지 않는다.
    list.innerHTML=tabs+shown.map(v=>{const r=rows[v.date]||{};const pub=r.is_published===true;return `<div class="review-row" data-date="${esc(v.date)}" role="tabpanel" ${v.date===active?'':'hidden'}><div class="review-line"><strong>${esc(v.date.slice(5).replace('-','/'))} ${SITE_INFO.meeting}</strong>${originals(v.date)}<span class="review-badge ${pub?'public':''}">${r.service_date?(pub?'공개됨':'비공개'):'자료 없음'}</span></div><small>${esc(r.title||'')}</small><div class="review-actions">${SITE==='mission'&&r.service_date?'':`<button type="button" data-load-date="${esc(v.date)}">편집</button><button type="button" data-praise-link="${esc(v.date)}">찬양 링크</button>`}${v.page?`<a href="${esc(v.page)}">검토 화면</a>`:''}${r.service_date?(pub?'<button type="button" data-review="hide">비공개로</button>':'<button type="button" class="primary" data-review="publish">검토 완료 · 공개</button>'):''}</div>${SITE==='mission'?missionSetupHtml(v.date,rows[v.date]):''}<div class="date-sheet" data-sheet="${esc(v.date)}"></div>${SITE==='church'?`<div class="review-web"><p class="review-web-note">↓ 같은 화면의 웹문서입니다. 여기서 바로 고치면 저장되고 Google 원본에도 함께 반영됩니다(원본은 위 링크에서 동시에 편집).</p><iframe class="review-web-frame" src="${esc(v.page||('/ekodichurch/worship/'+v.date+'/'))}" title="${esc(v.date)} 웹문서" loading="lazy"></iframe></div>`:''}</div>`}).join('');
    void renderSheet(active,{row:rows[active],page:pages[active]||'',src:src[active]});
    sheetCtx={rows,pages,src};
  }catch(error){list.innerHTML=`<p>목록을 불러오지 못했습니다: ${esc(error.message)}</p>`}
}
document.addEventListener('click',async event=>{
  const edit=event.target.closest('[data-sources]');if(!edit||!sb.ready)return;
  const date=edit.dataset.sources;const ok=v=>!v||/^https:\/\/(docs|drive)\.google\.com\//.test(v);
  const ask=t=>{const v=prompt(`${date} ${t} 구글 링크를 붙여 넣으세요 (없으면 비워 두기)`,'');return v===null?null:v.trim()};
  const bulletin=ask('원본 주보');if(bulletin===null)return;const sermon=ask('설교원고');if(sermon===null)return;const slides=ask('예배 PPT');if(slides===null)return;
  if((bulletin&&!originalGoogleUrl(bulletin,'bulletin'))||(sermon&&!originalGoogleUrl(sermon,'sermon'))||(slides&&!originalGoogleUrl(slides,'slides'))){alert('원본 연결 저장 실패: 해당 형식의 Google Docs 또는 Google Slides /edit 주소만 등록할 수 있습니다.');return}
  const row={service_type:'sunday',service_date:date,updated_at:new Date().toISOString()};
  if(bulletin)row.bulletin_url=bulletin;if(sermon)row.sermon_url=sermon;if(slides)row.slides_url=slides;
  try{await rest('church_worship_sources?on_conflict=service_type,service_date',{method:'POST',body:row,prefer:'resolution=merge-duplicates,return=minimal'});await loadReviews()}catch(e){alert('저장 실패: '+e.message)}
});
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-review]');if(!button)return;
  const date=button.closest('[data-date]')?.dataset.date;if(!date||!sb.ready)return;
  const publish=button.dataset.review==='publish';
  const open=publish&&SITE==='mission'?missionOpenItems(date):'';
  if(!confirm(publish?`${open}${date} ${SITE==='mission'?'에코디선교회 토요모임 순서지·나눔원고':'예배자료'}를 최종 검토했고 일반에 공개합니다.`:`${date} ${SITE==='mission'?'토요모임 자료':'예배자료'}를 다시 비공개로 돌립니다.`))return;
  button.disabled=true;
  let data=null,error=null;
  try{data=await rest(TABLE+'?service_type=eq.'+SITE_SERVICE+'&service_date=eq.'+date,{method:'PATCH',body:{is_published:publish,updated_at:new Date().toISOString()},prefer:'return=representation'})}catch(e){error=e}
  if(error||!data?.length){alert(`처리 실패: ${error?.message||'예배 기록이 없습니다. 위 입력란에서 먼저 저장해 주세요.'}`);button.disabled=false;return}
  await loadReviews();
});
// ---- Bulletin editor (photo + content), Sunday only ----
const BE=['Week','Announce','Serve','Stats','Committee','Sponsors','Questions'];
const lines=v=>String(v||'').split('\n').map(x=>x.trim()).filter(Boolean);
const cells=v=>lines(v).map(l=>l.split('|').map(c=>c.trim()));
// Images added in the in-page bulletin editor live in bulletin.images; keep them on save.
let beImages=[];
const toText=rows=>(rows||[]).map(r=>Array.isArray(r)?r.join(' | '):String(r)).join('\n');
function fromPage(doc){
  const b={};const q=n=>doc.querySelector(`[data-b="${n}"]`);
  const trs=el=>el?[...el.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>c.textContent.trim())):[];
  const wk=trs(q('week'));if(wk.length===2)b.week=wk[0].map((h,i)=>[h,wk[1][i]||'']);
  b.announce=[...(q('announce')?.querySelectorAll('li')||[])].map(li=>li.textContent.trim());
  const sv=trs(q('serve')).slice(1);b.serve=sv.flatMap(r=>[[r[0],r[1]],[r[2],r[3]]]).filter(r=>r[0]||r[1]);
  const st=trs(q('stats')).slice(1);b.stats=st.flatMap(r=>[r.slice(0,4),r.slice(4,8)]).filter(r=>r.some(Boolean));
  b.committee=trs(q('committee'));
  b.sponsors=[...(q('sponsors')?.querySelectorAll('li')||[])].map(li=>li.textContent.trim());
  b.questions=[...(q('questions')?.querySelectorAll('li')||[])].map(li=>li.textContent.trim());
  return b;
}
async function loadBulletinEditor(){
  const box=$('bulletinEditor');if(!box)return;
  const isSunday=service==='sunday';
  $('bulletinCardTitle').textContent=isSunday?'주보':'순서지';$('bulletinStatusLabel').textContent=isSunday?'주보':'순서지';
  box.hidden=!(accessReady&&sb.ready&&isSunday);const locked=$('bulletinLocked');if(locked)locked.hidden=!box.hidden;if(box.hidden)return;
  const date=$('serviceDate').value;$('bulletinEditDate').textContent=date+' 주일모임';
  $('beOpen').href=`/ekodichurch/worship/${date}/`;$('beStatus').textContent='불러오는 중…';
  let b=null;
  try{const r=await rest(TABLE+'?select=bulletin,photo_url&service_type=eq.sunday&service_date=eq.'+date+'&limit=1');b=r?.[0]?.bulletin||null;box.dataset.photo=r?.[0]?.photo_url||''}catch{}
  if(!b){
    try{const html=await fetch(`/ekodichurch/worship/${date}/`,{cache:'no-store'}).then(r=>r.ok?r.text():'');if(html.includes('data-bulletin-date'))b=fromPage(new DOMParser().parseFromString(html,'text/html'))}catch{}
  }
  b=b||{};
  // 전주 기준 자동 입력(2026-12-20): 이번 주 저장본이 없으면 매주 이어지는 항목(섬기는 이·통계·예배위원·협력기관)은
  // 바로 앞 주일 저장본으로 채운다. 묵상본문·공지·적용질문은 이번 주 페이지 값을 쓴다. [주보 저장]을 눌러야 저장된다.
  let prevFrom='';
  if(!b.savedFromThisWeek){
    try{
      const own=await rest(TABLE+'?select=bulletin&service_type=eq.sunday&service_date=eq.'+date+'&limit=1');
      if(!own?.[0]?.bulletin){
        const prev=(await rest(TABLE+'?select=service_date,bulletin&service_type=eq.sunday&service_date=lt.'+date+'&bulletin=not.is.null&order=service_date.desc&limit=1'))?.[0];
        if(prev?.bulletin){prevFrom=prev.service_date;for(const k of ['serve','stats','committee','sponsors'])if(Array.isArray(prev.bulletin[k])&&prev.bulletin[k].length)b[k]=prev.bulletin[k];}
      }
    }catch{}
  }
  beImages=Array.isArray(b.images)?b.images:[];
  $('beWeek').value=toText(b.week);$('beAnnounce').value=(b.announce||[]).join('\n');$('beServe').value=toText(b.serve);$('beStats').value=toText(b.stats);
  $('beCommittee').value=toText(b.committee);$('beSponsors').value=(b.sponsors||[]).join('\n');$('beQuestions').value=(b.questions||[]).join('\n');
  $('bePhotoCaption').value=b.photoCaption||'';$('bePhotoText').value=b.photoText||'';$('beDriveLink').value='';
  const mode=b.photoMode||(box.dataset.photo?'photo':'photo');document.querySelectorAll('input[name=bePhotoMode]').forEach(r=>r.checked=r.value===mode);
  // No photo for this week yet: start from the most recent earlier week's photo
  // (it is saved for this week only when [주보 저장] is pressed).
  box.dataset.inherit='';
  if(!box.dataset.photo&&(!b.photoMode||b.photoMode==='photo')){
    try{const prev=await rest(TABLE+'?select=service_date,photo_url,bulletin&service_type=eq.sunday&service_date=lt.'+date+'&photo_url=not.is.null&order=service_date.desc&limit=1');const r=prev?.[0];
      if(r?.photo_url){box.dataset.inherit=r.photo_url;box.dataset.inheritDate=r.service_date;if(!$('bePhotoCaption').value)$('bePhotoCaption').value=r.bulletin?.photoCaption||''}}catch{}
  }
  showPhotoPreview();
  // Group photos shared in the month before this Sunday, ready to pick.
  window.EkodiPhotoSuggest?.mount($('bePhotoSuggest'),date,pickSuggested).catch(()=>{});
  $('beStatus').textContent=(b.week?'불러왔습니다. 고친 뒤 [주보 저장]을 누르세요.':'이 날짜의 예배 페이지가 아직 없습니다. 내용을 입력해 저장할 수 있습니다.')+(prevFrom?' 섬기는 이·통계·예배위원·협력기관은 전주('+prevFrom.slice(5).replace('-','/')+') 기준으로 채웠습니다.':'');
}
function showPhotoPreview(){
  const box=$('bulletinEditor'),pv=$('bePhotoPreview'),note=$('bePhotoNote');const url=box.dataset.photo||box.dataset.inherit||'';
  if(!url){pv.hidden=true;return}
  pv.querySelector('img').src=url;pv.hidden=false;
  if(note)note.textContent=box.dataset.photo?'이번 주 주보에 들어갈 사진입니다. 새 사진을 고르면 바뀝니다.':`지난주(${box.dataset.inheritDate||''}) 사진을 기본으로 넣었습니다. 그대로 [주보 저장]을 누르면 이번 주에도 쓰이고, 새 사진을 고르면 바뀝니다.`;
}
// Simple photo editor: rotate, shape, zoom, position and brightness on a canvas.
// The saved photo is always re-encoded as a right-sized JPEG, so a large phone
// photo never hits the storage size limit.
const edit={img:null,rot:0};
function editState(){return{ratio:Number($('beRatio').value),zoom:Number($('beZoom').value),x:Number($('beX').value)/100,y:Number($('beY').value)/100,bright:Number($('beBright').value)}}
function drawEdit(canvas,maxSide){
  const img=edit.img;if(!img)return false;
  const st=editState();const turned=edit.rot%180!==0;
  const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  const sw=turned?ih:iw,sh=turned?iw:ih;
  const ratio=st.ratio||sw/sh;
  let cw=sw,ch=sw/ratio;if(ch>sh){ch=sh;cw=sh*ratio}
  cw/=st.zoom;ch/=st.zoom;
  const cx=(sw-cw)*st.x,cy=(sh-ch)*st.y;
  const scale=Math.min(1,maxSide/Math.max(cw,ch));
  canvas.width=Math.round(cw*scale);canvas.height=Math.round(ch*scale);
  const g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);
  g.filter=`brightness(${st.bright}%)`;
  g.save();g.scale(scale,scale);g.translate(-cx,-cy);
  g.translate(sw/2,sh/2);g.rotate(edit.rot*Math.PI/180);
  g.drawImage(img,-iw/2,-ih/2);g.restore();
  return true;
}
function previewEdit(){if(drawEdit($('beCanvas'),900))$('beEditInfo').textContent='보이는 모습 그대로 저장됩니다. 크기는 주보에 맞게 자동으로 줄어듭니다.'}
function resetEdit(){edit.rot=0;$('beRatio').value='1.3333';$('beZoom').value='1';$('beX').value='50';$('beY').value='50';$('beBright').value='100';previewEdit()}
async function openEditor(file){
  const box=$('bePhotoEdit');edit.img=null;edit.picked=null;box.hidden=true;if(!file)return;
  // createImageBitmap decodes the file directly; a blob: image URL is blocked by the site CSP (img-src).
  let img;
  try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch{try{img=await createImageBitmap(file)}catch{$('beStatus').textContent='이 사진은 열 수 없습니다. 휴대폰 사진(HEIC)이면 JPG로 바꾸거나 구글 드라이브 링크를 써 주세요.';return}}
  edit.img=img;box.hidden=false;resetEdit();$('beStatus').textContent='사진을 불러왔습니다. 모양을 맞춘 뒤 [주보 저장]을 누르세요.';
  const mode=document.querySelector('input[name=bePhotoMode][value=photo]');if(mode)mode.checked=true;
}
async function pickSuggested(item){
  try{
    $('beStatus').textContent='추천 사진을 여는 중…';
    const blob=await window.EkodiPhotoSuggest.blob(item.src);
    await openEditor(blob);if(!edit.img)return;
    edit.picked=blob;$('beRatio').value='0';previewEdit();
    $('bePhotoCaption').value=window.EkodiPhotoSuggest.caption(item);
    $('beStatus').textContent='추천 사진을 열었습니다. 모양을 맞춘 뒤 [주보 저장]을 누르면 주보에 들어갑니다.';
  }catch(error){$('beStatus').textContent='추천 사진을 열지 못했습니다: '+error.message}
}
async function editedBlob(){
  const c=document.createElement('canvas');
  for(const [side,q] of [[1800,.86],[1600,.8],[1400,.75],[1200,.7],[1000,.65]]){
    drawEdit(c,side);
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));
    if(blob&&blob.size<=4.5*1024*1024)return blob;
  }
  throw new Error('사진을 줄이지 못했습니다. 다른 사진을 골라 주세요.');
}
async function uploadPhoto(date){
  const blob=await editedBlob();
  const path=`sunday/${date}/photo-${Date.now()}.jpg`;
  const r=await fetch(`${SUPABASE_URL}/storage/v1/object/church-bulletin/${path}`,{method:'POST',headers:{apikey:PUBLISHABLE_KEY,authorization:'Bearer '+activeSession.access_token,'content-type':'image/jpeg','x-upsert':'true'},body:blob});
  if(!r.ok)throw new Error('사진 올리기 실패 '+r.status);
  return `${SUPABASE_URL}/storage/v1/object/public/church-bulletin/${path}`;
}
function driveThumb(link){
  const v=String(link||'').trim();if(!v)return '';
  const m=v.match(/\/d\/([\w-]{20,})/)||v.match(/[?&]id=([\w-]{20,})/);
  return m?`https://drive.google.com/thumbnail?id=${m[1]}&sz=w1600`:'';
}
async function saveBulletin(){
  const date=$('serviceDate').value;const btn=$('beSave');btn.disabled=true;$('beStatus').textContent='저장 중…';
  try{
    const bulletin={week:cells($('beWeek').value),announce:lines($('beAnnounce').value),serve:cells($('beServe').value),stats:cells($('beStats').value),committee:cells($('beCommittee').value),sponsors:lines($('beSponsors').value),questions:lines($('beQuestions').value),photoCaption:$('bePhotoCaption').value.trim()};
    const patch={bulletin,updated_at:new Date().toISOString()};
    bulletin.photoMode=document.querySelector('input[name=bePhotoMode]:checked')?.value||'photo';
    bulletin.photoText=$('bePhotoText').value.trim();
    bulletin.images=beImages;
    // The Google 주보 original takes the same edit (Apps Script write-back).
    bulletin._pendingOriginal={at:patch.updated_at,from:'mypage-form'};
    const file=edit.img?($('bePhoto').files?.[0]||edit.picked||null):null;
    const drive=driveThumb($('beDriveLink').value);
    if($('beDriveLink').value.trim()&&!drive)throw new Error('구글 드라이브 파일 링크를 확인해 주세요.');
    if(file)patch.photo_url=await uploadPhoto(date);else if(drive)patch.photo_url=drive;else if(bulletin.photoMode==='photo'&&!$('bulletinEditor').dataset.photo&&$('bulletinEditor').dataset.inherit)patch.photo_url=$('bulletinEditor').dataset.inherit;
    if(bulletin.photoMode==='photo'&&!patch.photo_url&&!$('bulletinEditor').dataset.photo)bulletin.photoMode='blank';
    let saved=await rest(TABLE+'?service_type=eq.sunday&service_date=eq.'+date,{method:'PATCH',body:patch,prefer:'return=representation'});
    if(!saved?.length){const p=payload();await rest(TABLE+'?on_conflict=service_type,service_date',{method:'POST',body:{...record(p,false),...patch},prefer:'resolution=merge-duplicates,return=minimal'})}
    $('bePhoto').value='';edit.img=null;edit.picked=null;$('bePhotoEdit').hidden=true;$('beDriveLink').value='';if(patch.photo_url){$('bulletinEditor').dataset.photo=patch.photo_url;$('bulletinEditor').dataset.inherit='';showPhotoPreview()}$('beStatus').textContent='저장했습니다. [주보 화면 열기]로 확인하세요.';
  }catch(error){$('beStatus').textContent='저장 실패: '+error.message}
  finally{btn.disabled=false}
}
async function persist(published=false){
  saveLocal();
  if(!accessReady||!sb.ready)throw new Error('login_required');
  const p=payload();
  if(!p.date)throw new Error('날짜를 입력해 주세요.');
  if(p.service==='sunday'){
    const common=await commonScripture(p.date);
    if(common.error)throw new Error(common.error);
    if(common.passage&&common.passage!==p.scripture)throw new Error('날짜별 승인 공통본문('+common.passage+')과 일치해야 저장할 수 있습니다.');
    if(published&&(!p.scripture||!p.title))throw new Error('공통본문과 말씀 제목 확인 후 공개할 수 있습니다.');
  }
  if(SITE==='mission')p.time=sheetCtx.rows?.[p.date]?.service_time||p.time; // 따로 정한 모임 시간은 저장해도 그대로 둡니다.
  await rest(TABLE+'?on_conflict=service_type,service_date',{method:'POST',body:record(p,published),prefer:'resolution=merge-duplicates,return=minimal'});
  return p;
}
async function saveDraft(){
  if(SITE==='mission'&&sheetCtx.rows?.[$('serviceDate').value]?.is_published&&!confirm('이미 공개된 토요모임입니다. 저장하면 비공개 초안으로 돌아가며, 다시 「검토 완료 · 공개」를 눌러야 공개됩니다.'))return;
  try{await persist(false);setStatus('webStatus','초안 저장됨');if(SITE==='mission')await loadReviews()}catch(error){alert(`저장 실패: ${error.message}`)}}
// MISSION-SATURDAY-SHEET-001 (2026-12-23 소유자 지시): 토요모임은 에코디교회가 아니라 「에코디선교회 토요모임」입니다.
// 순서지·PPT·방송 제목의 소속은 모임 종류로 정하고, 토요모임은 기본 순서(여는찬양·말씀 읽기·하브루타 나눔·결단찬양·마침기도)대로
// 순서 · 내용 · 담당 3칸 순서지, 하브루타 나눔원고, 방송 설정을 함께 보여 줍니다. 공개는 여전히 '검토 완료 · 공개'로만 합니다.
function orgFor(p){return (p?.service||p?.service_type)==='saturday'?'에코디선교회':'에코디교회'}
function songsFor(text,slot){const out=[];for(const line of String(text||'').split(/\r?\n/)){const m=line.trim().match(/^([^:：]{1,20})[:：]\s*(.*)$/);if(m&&m[1].trim()===slot)out.push(m[2].trim())}return out.join(', ')}
function sharingSections(sermon){const secs=Array.isArray(sermon?.sections)?sermon.sections:[];return secs.map(x=>({title:String(x?.title||'').trim(),paras:(Array.isArray(x?.paras)?x.paras:[]).map(v=>String(v||'').trim()).filter(Boolean)})).filter(x=>x.title||x.paras.length)}
function sharingQuestions(sermon){const q=sharingSections(sermon).find(x=>/질문/.test(x.title));return q?q.paras:[]}
function yymmdd(date){return String(date||'').replace(/-/g,'').slice(2)}
function broadcastInfo(p){const label=orgFor(p)+' '+(p.service==='saturday'?'토요모임':'주일모임');const home=p.service==='saturday'?'https://ekodi.kr/ekodimission/':'https://ekodi.kr/ekodichurch/';
  return {title:[p.title,label,yymmdd(p.date)].filter(Boolean).join(' | '),description:[p.title,p.scripture?'말씀: '+p.scripture:'',p.preacher?'말씀나눔: '+p.preacher:'',label+' 라이브',home].filter(Boolean).join('\n'),
    studio:(p.service==='saturday'?'/ekodimission/live':'../live/')+'?'+new URLSearchParams({mode:'studio',service:label,date:p.date||'',title:p.title||'',scripture:p.scripture||'',preacher:p.preacher||'',notice:p.notice||''}).toString()}}
function bulletinHtml(p){return`<!doctype html><html lang="ko"><meta charset="utf-8"><title>${esc(p.serviceName)} ${p.service==='saturday'?'순서지':'주보'}</title><style>body{font-family:serif;max-width:760px;margin:40px auto;padding:24px;color:#222}h1{text-align:center;margin-bottom:6px}.meta{text-align:center;color:#555;margin-bottom:30px}.row{padding:12px 0;border-bottom:1px solid #ddd}.row b{display:inline-block;width:110px}.notice{white-space:pre-wrap}@media print{button{display:none}}</style><h1>${esc(orgFor(p))} ${esc(p.serviceName)} ${p.service==='saturday'?'순서지':'주보'}</h1><div class="meta">${esc(p.date)} · ${esc(p.time)}</div><div class="row"><b>본문</b>${esc(p.scripture)}</div><div class="row"><b>말씀</b>${esc(p.title)}</div><div class="row"><b>${p.service==='saturday'?'말씀나눔':'설교'}</b>${esc(p.preacher)}</div><div class="row"><b>찬양</b><span style="white-space:pre-wrap">${esc(p.songs)}</span></div><div class="row"><b>${p.service==='saturday'?'마침기도':'대표기도'}</b>${esc(p.prayer)}</div><div class="row"><b>식사준비</b>${esc(p.meal)}</div><div class="row"><b>공지</b><span class="notice">${esc(p.notice)}</span></div><p style="margin-top:36px;text-align:center">말씀대로 살아내고 살려내는 공동체 · ${p.service==='saturday'?'EKODI MISSION':'EKODI CHURCH'}</p><button onclick="print()">인쇄 / PDF 저장</button></html>`}
function openBulletin(){saveLocal();const w=window.open('','_blank');w.document.write(bulletinHtml(payload()));w.document.close();setStatus('bulletinStatus')}
function pptHtml(p,songImages=[]){const sat=p.service==='saturday';const qs=sat?(p.questions||[]):[];const slides=sat?[[orgFor(p)+' '+p.serviceName,`${p.date} · ${p.time}`],['여는찬양',songsFor(p.songs,'여는찬양')||'곡 미정'],['말씀 읽기',`${p.scripture||'공통본문 확인필요'}\n${p.title||''}`],['하브루타 나눔',`${p.title||''}\n${p.preacher||''}`],...qs.map((q,i)=>['나눔 질문 '+(i+1),q]),['결단찬양',songsFor(p.songs,'결단찬양')||'곡 미정'],['마침기도',p.prayer||'인도자'],['모임 소식',p.notice||'함께 나눌 소식'],['보냄','들은 말씀을 오늘의 삶으로 살아냅니다.']]:[[orgFor(p)+' '+p.serviceName,`${p.date} · ${p.time}`],[p.scripture||'오늘의 말씀',p.title||'말씀으로 삶을 읽습니다'],['찬양',p.songs||'찬양 순서'],['말씀',`${p.title||''}\n${p.scripture||''}\n${p.preacher||''}`],['공동체 소식',p.notice||'함께 나눌 소식'],['보냄','들은 말씀을 오늘의 삶으로 살아냅니다.']];const imgAt=sat?1:2;const imageSlides=songImages.map(s=>`<section class="slide img"><img src="${s.src}" alt="${esc(s.title)}"></section>`).join('');return`<html><head><meta charset="utf-8"><style>@page{size:13.333in 7.5in;margin:0}.slide.img{padding:0}.slide.img img{max-width:100%;max-height:100%;object-fit:contain}body{margin:0;font-family:Arial,sans-serif}.slide{page-break-after:always;width:13.333in;height:7.5in;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:1in;box-sizing:border-box}.slide h1{font-size:34pt}.slide p{font-size:22pt;white-space:pre-wrap;line-height:1.5}</style></head><body>${slides.map((s,i)=>`<section class="slide"><h1>${esc(s[0])}</h1><p>${esc(s[1])}</p></section>`+(i===imgAt?imageSlides:'')).join('')}</body></html>`}
async function downloadPpt(){saveLocal();const p=payload();let songImages=[];try{songImages=await praiseImagesForPpt()}catch(e){console.warn('[praise images]',e.message)}const blob=new Blob([pptHtml(p,songImages)],{type:'application/vnd.ms-powerpoint'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${p.date||'service'}-${p.serviceName}-EKODI.ppt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);setStatus('pptStatus')}
async function publishWebsite(){if(SITE==='mission'){alert('토요모임 공개는 목록의 「검토 완료 · 공개」에서 합니다.');return false}try{await persist(true);setStatus('webStatus','홈페이지 게시됨');return true}catch(error){alert(`게시 실패: ${error.message}`);return false}}
function openLive(){saveLocal();const p=payload();const q=new URLSearchParams({mode:'studio',service:p.serviceName,date:p.date,title:p.title,scripture:p.scripture,preacher:p.preacher,notice:p.notice});setStatus('liveStatus','스튜디오 연결');window.open(SITE==='mission'?broadcastInfo({...p,service:'saturday'}).studio:`../live/?${q.toString()}`,'_blank')}

document.querySelectorAll('.service-tab').forEach(btn=>btn.addEventListener('click',async()=>{document.querySelectorAll('.service-tab').forEach(b=>b.classList.remove('active'));btn.classList.add('active');service=btn.dataset.service;loadLocal();await loadRemote();await applyCommonScripture();await loadBulletinEditor()}));
['serviceDate','scripture','title','preacher','songs','prayer','notice','meal'].forEach(id=>$(id).addEventListener('input',render));
function snapDate(){
  const el=$('serviceDate');if(!el.value)return;
  const target=service==='sunday'?0:6;const d=new Date(el.value+'T00:00:00');
  const diff=(target-d.getDay()+7)%7;if(!diff)return;
  d.setDate(d.getDate()+diff);el.value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
$('serviceDate').addEventListener('change',()=>{snapDate();render();void loadRemote().then(applyCommonScripture).then(loadBulletinEditor)});
$('beSave')?.addEventListener('click',()=>void saveBulletin());
// Compact console: each editor opens below its button, one at a time.
document.querySelectorAll('.panel-tabs [data-panel]').forEach(btn=>btn.addEventListener('click',()=>{
  const open=btn.getAttribute('aria-expanded')!=='true';
  document.querySelectorAll('.panel-tabs [data-panel]').forEach(b=>{b.setAttribute('aria-expanded','false');$(b.dataset.panel).hidden=true});
  if(open){btn.setAttribute('aria-expanded','true');$(btn.dataset.panel).hidden=false;
    // 탭을 누르면 탭줄을 화면 맨 위로 올려, 열린 내용이 탭 바로 아래에서 한눈에 보이게 합니다.
    requestAnimationFrame(()=>btn.closest('.panel-tabs')?.scrollIntoView({behavior:'smooth',block:'start'}))}
}));
$('bePhoto')?.addEventListener('change',e=>void openEditor(e.target.files?.[0]));
document.querySelectorAll('#bePhotoEdit [data-rot]').forEach(b=>b.addEventListener('click',()=>{edit.rot=(edit.rot+Number(b.dataset.rot)+360)%360;previewEdit()}));
['beRatio','beZoom','beX','beY','beBright'].forEach(id=>$(id)?.addEventListener('input',previewEdit));
$('beReset')?.addEventListener('click',resetEdit);
$('saveDraft').addEventListener('click',()=>void saveDraft());
$('openBulletin').addEventListener('click',openBulletin);
$('downloadPpt').addEventListener('click',downloadPpt);
$('prepareWeb').addEventListener('click',()=>void publishWebsite());
$('openLive').addEventListener('click',openLive);
$('prepareAll').addEventListener('click',async()=>{if(SITE==='mission'){const date=$('serviceDate').value;if(sheetCtx.rows?.[date])await runMissionSetup(date);else alert('목록에 있는 모임 날짜만 자동셋팅할 수 있습니다.');return}saveLocal();setStatus('bulletinStatus','생성 가능');setStatus('pptStatus','생성 가능');const published=await publishWebsite();if(published)setStatus('liveStatus','설정값 준비됨')});
function applySiteMode(){
  document.querySelectorAll('.service-tab').forEach(b=>{const own=b.dataset.service===SITE_SERVICE;b.hidden=!own;b.classList.toggle('active',own)});
  const tabs=document.querySelector('.service-tabs');
  // 두 준비실을 서로 오가는 바로가기: 화면 맨 위(에코디AI 카드 앞)에 항상 보이게 둡니다.
  const anchor=document.getElementById('aiCommandCard');
  if(anchor&&!document.getElementById('prepRoomSwitch')){
    const nav=document.createElement('nav');nav.id='prepRoomSwitch';nav.className='prep-room-switch';nav.setAttribute('aria-label','준비실 바로가기');
    [['church','에코디교회 예배준비실','주일모임','/ekodichurch/my/?tab=prep'],['mission','에코디선교회 모임준비실','토요모임','/ekodimission/prep/']].forEach(([key,label,meeting,href])=>{
      const a=document.createElement('a');a.href=href;a.dataset.room=key;
      a.innerHTML='<strong></strong><small></small>';a.querySelector('strong').textContent=label;a.querySelector('small').textContent=meeting;
      if(key===SITE){a.className='current';a.setAttribute('aria-current','page')}
      nav.append(a);
    });
    anchor.before(nav);
  }
  if(SITE==='church')return;
  // 선교회 토요모임은 '주보'가 아니라 '순서지'입니다. 주일 전용 주보 편집 탭은 숨깁니다.
  ['panelSheet','panelBulletin'].forEach(id=>{const b=document.querySelector('.panel-tabs [data-panel="'+id+'"]');if(b)b.hidden=true;const panel=$(id);if(panel)panel.hidden=true});
  const root=document.querySelector('main')||document.body;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const texts=[];while(walker.nextNode())texts.push(walker.currentNode);
  texts.forEach(node=>{if(node.nodeValue.includes('주보'))node.nodeValue=node.nodeValue.replaceAll('주보','순서지')});
  document.querySelectorAll('[placeholder*="주보"],[aria-label*="주보"],[title*="주보"]').forEach(el=>['placeholder','aria-label','title'].forEach(a=>{const v=el.getAttribute(a);if(v)el.setAttribute(a,v.replaceAll('주보','순서지'))}));
  document.title=SITE_INFO.org+' '+SITE_INFO.room+' · 토요모임 순서지·PPT';
  const top=document.querySelector('.topbar');
  if(top){const st=top.querySelector('strong'),sp=top.querySelector('span'),home=top.querySelector('a');if(st)st.textContent=SITE_INFO.org;if(sp)sp.textContent=SITE_INFO.room;if(home){home.href=SITE_INFO.home;home.textContent='선교회 홈페이지'}}
  const head=document.querySelector('.console-head');
  if(head){const h=head.querySelector('h1'),sp=head.querySelector('span');if(h)h.textContent=SITE_INFO.org+' '+SITE_INFO.room;if(sp)sp.textContent='토요모임 순서지·PPT를 준비하고, 웹 게시 전 최종 검토합니다.'}
  const ai=$('aiCommandText');if(ai)ai.placeholder='2026년 12월 12일 토요모임 준비';
  const rh=document.querySelector('#reviewCard h2');if(rh)rh.textContent='목록';
  const scripture=$('scripture');if(scripture)scripture.placeholder='예: 고린도전서 15:1-11';
}
applySiteMode();
// ── 날짜별 순서지 보기 · 찬양 담당자 링크 (EKODI-PRAISE-COLLAB-001 → ORDER-002, 2026-12-15) ──
// 날짜를 고르면 그 모임의 순서(praise/order.js)대로 찬양 곡·이미지·PPT를 한 화면에서 봅니다.
// 이번·다음 모임 초안은 공통본문으로 자동 생성되고(비공개), 공개는 여전히 '검토 완료 · 공개'로만 합니다.
// 찬양 링크(토큰)는 이 사이트 운영관리자만 데이터베이스 함수로 발급·교체·중지합니다.
const PRAISE_PAGE=SITE==='mission'?'https://ekodi.kr/mission/praise':'https://ekodi.kr/church/praise';
const WO=window.EkodiWorshipOrder;
let sheetCtx={};
function kstToday(){return new Date(Date.now()+9*3600e3).toISOString().slice(0,10)}
async function praiseSign(path){const r=await fetch(`${SUPABASE_URL}/storage/v1/object/sign/worship-praise/${path}`,{method:'POST',headers:{apikey:PUBLISHABLE_KEY,authorization:'Bearer '+activeSession.access_token,'content-type':'application/json'},body:JSON.stringify({expiresIn:3600})});if(!r.ok)return'';const d=await r.json().catch(()=>({}));return d.signedURL?SUPABASE_URL+'/storage/v1'+d.signedURL:''}
function praiseError(e){const m=String(e?.message||e);return /forbidden|42501/.test(m)?'이 모임의 운영관리자 권한이 필요합니다.':/date_weekday_mismatch/.test(m)?'모임 요일(주일/토요일) 날짜만 됩니다.':/meeting_in_past/.test(m)?'지난 모임에는 새 링크를 만들 수 없습니다.':/Could not find the function|schema cache|404/.test(m)?'찬양 링크 기능이 아직 데이터베이스에 적용되지 않았습니다.':m}

// 초안 자동 생성: 없는 날짜만, 공통본문(승인분) 본문·제목으로. 있으면 건드리지 않습니다.
async function autoDrafts(dates){
  if(!sb.ready)return;
  const want=(dates||[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>=kstToday());
  if(!want.length)return;
  let have=[];try{have=(await rest(TABLE+'?select=service_date&service_type=eq.'+SITE_SERVICE+'&service_date=in.('+want.join(',')+')')||[]).map(r=>r.service_date)}catch{return}
  const missing=want.filter(d=>!have.includes(d));if(!missing.length)return;
  let latest=null;try{latest=(await rest(TABLE+'?select=service_name,service_time,preacher,prayer,meal&service_type=eq.'+SITE_SERVICE+'&order=service_date.desc&limit=1'))?.[0]||null}catch{}
  for(const date of missing){
    const common=await commonScripture(date);
    const [,m,d]=date.split('-').map(Number);
    const verse=common.passage?`이번 주 공통본문: ${common.passage}${common.title?' 「'+common.title+'」':''}.`:'공통본문 확인필요.';
    const row={service_type:SITE_SERVICE,service_date:date,service_name:latest?.service_name||(SITE_SERVICE==='saturday'?'에코디 토요모임':'주일모임'),service_time:latest?.service_time||defaultTimes[SITE_SERVICE],
      scripture:common.passage||'',title:common.title||'',preacher:latest?.preacher||'정찬균 목사',songs:'',prayer:latest?.prayer||'',meal:latest?.meal||'',
      notice:`${m}월 ${d}일 ${SITE_INFO.meeting} ${DOC_NAME} 초안입니다(자동 생성). ${verse} ${SITE_INFO.room}에서 검토 후 공개합니다.`,
      is_published:false,created_by:activeSession?.user?.id||null,updated_at:new Date().toISOString()};
    if(SITE==='mission')row.prayer=''; // 지난주 기도문 대신 그 주 말씀에 맞춘 초안을 자동셋팅이 채웁니다.
    try{await rest(TABLE+'?on_conflict=service_type,service_date',{method:'POST',body:row,prefer:'resolution=ignore-duplicates,return=minimal'})}catch(e){console.warn('[auto draft]',date,e.message)}
  }
}

async function praiseRow(date){
  try{return (await rest(`church_worship_praise?select=items,slides_url,contributor_name,submitted_at,expires_at&service_type=eq.${SITE_SERVICE}&service_date=eq.${date}&limit=1`))?.[0]||null}catch{return null}
}
// 토요모임 3칸 순서지(순서 · 내용 · 담당)와 나눔원고 · 마침기도 · 방송 설정 (MISSION-SATURDAY-SHEET-001)
function missionOrderHtml(rows,row,bySlot,songHtml){
  const detail={'말씀 읽기':row?.scripture||'공통본문 확인필요','하브루타 나눔':row?.title?'「'+row.title+'」':'제목 확인필요','마침기도':row?.prayer?'아래 기도문':'기도문 미정'};
  const who={'하브루타 나눔':row?.preacher||'인도자'};
  return `<ol class="sheet-order sheet-order--3col">${rows.map(r=>`<li class="${r.song?'is-song':''}"><span class="sheet-name">${esc(r.name)}</span>${r.song?`<span class="sheet-songs">${songHtml(bySlot.get(r.name))}</span>`:`<span class="sheet-detail">${esc(detail[r.name]||r.detail||'')}</span>`}<span class="sheet-who-col">${esc(who[r.name]||r.who||'')}</span></li>`).join('')}</ol>`;
}
function missionDocsHtml(row,date){
  if(!row)return '';
  const secs=sharingSections(row.sermon);
  const p={service:'saturday',date,title:row.title||'',scripture:row.scripture||'',preacher:row.preacher||'',notice:row.notice||''};const b=broadcastInfo(p);
  const manuscript=secs.length?secs.map(x=>`<h4>${esc(x.title)}</h4>${/질문/.test(x.title)?`<ol>${x.paras.map(v=>`<li>${esc(v)}</li>`).join('')}</ol>`:x.paras.map(v=>`<p>${esc(v)}</p>`).join('')}`).join(''):'<p class="sheet-empty">나눔원고 초안이 아직 없습니다.</p>';
  return `<div class="sheet-docs">
    <details class="sheet-doc" open><summary>하브루타 나눔원고</summary>${manuscript}</details>
    <details class="sheet-doc"><summary>마침기도</summary><p>${esc(row.prayer||'기도문 미정')}</p></details>
    <details class="sheet-doc"><summary>방송 설정</summary><dl><dt>방송 제목</dt><dd>${esc(b.title)}</dd><dt>방송 설명</dt><dd class="pre">${esc(b.description)}</dd></dl><p class="sheet-note">방송 예약·송출은 자동으로 시작하지 않습니다. 스튜디오에서 직접 확인해 주세요.</p><a class="source" href="${esc(b.studio)}" target="_blank" rel="noopener">라이브 스튜디오 열기 ↗</a></details>
  </div>`;
}
async function renderSheet(date,{row,page,src}={}){
  const box=document.querySelector(`[data-sheet="${CSS.escape(date||'')}"]`);if(!box||!WO)return;
  box.innerHTML='<p class="sheet-loading">순서지를 불러오는 중…</p>';
  const [order,praise]=await Promise.all([WO.worshipOrder(SITE_SERVICE,date),praiseRow(date)]);
  const items=praise?.submitted_at?(praise.items||[]):WO.parseSongs(row?.songs);
  const bySlot=new Map();for(const it of items){const k=it.section||'기타';if(!bySlot.has(k))bySlot.set(k,[]);bySlot.get(k).push(it)}
  const extra=[...bySlot.keys()].filter(k=>!order.rows.some(r=>r.name===k));
  const rows=[...order.rows,...extra.map(k=>({name:k,detail:'',who:'',song:true}))];
  const songHtml=list=>list?.length?list.map(it=>`<span class="sheet-song">${it.image_path?`<a class="sheet-img" data-img="${esc(it.image_path)}" target="_blank" rel="noopener"><img alt="${esc(it.title||'곡 이미지')}"></a>`:''}<span>${esc(it.title||'(제목 없음)')}${it.note?` <small>${esc(it.note)}</small>`:''}</span></span>`).join(''):'<span class="sheet-empty">곡 미정</span>';
  const slides=/^https:\/\/(docs|drive)\.google\.com\//.test(praise?.slides_url||'')?praise.slides_url:'';
  const original=SITE==='church'?originalGoogleUrl(src?.[ORIGINAL_TYPES.slides.column],'slides'):'';
  const ppt=[slides&&`<a class="source" href="${esc(slides)}" target="_blank" rel="noopener noreferrer">찬양팀 구글 슬라이드 ↗</a>`,original&&`<a class="source" href="${esc(original)}" target="_blank" rel="noopener noreferrer">원본 PPT ↗</a>`,page&&`<a class="source" href="${esc(page)}?view=stage" target="_blank" rel="noopener">PPT 16:9 보기</a>`,`<button type="button" data-ppt-date="${esc(date)}">PPT 내려받기</button>`].filter(Boolean).join('');
  const who=praise?.submitted_at?`찬양 담당 <b>${esc(praise.contributor_name||'이름 없음')}</b> · ${esc(new Date(praise.submitted_at).toLocaleString('ko-KR'))} 저장`:(praise?'찬양 링크를 보냈고 아직 저장 전입니다.':'아직 찬양 링크를 만들지 않았습니다.');
  const text=praise?.submitted_at?WO.songsText(praise.items,order.rows):'';
  const canApply=Boolean(text&&row&&!row.is_published&&text!==(row.songs||''));
  box.innerHTML=`<div class="sheet">
    <div class="sheet-head"><b>${esc(row?.title||'제목 미정')}</b><span>${esc([row?.scripture,row?.preacher].filter(Boolean).join(' · ')||'본문 확인필요')}</span></div>
    ${SITE==='mission'?missionOrderHtml(rows,row,bySlot,songHtml):`<ol class="sheet-order">${rows.map(r=>r.song?`<li class="is-song"><span class="sheet-name">${esc(r.name)}</span><span class="sheet-songs">${songHtml(bySlot.get(r.name))}</span></li>`:`<li><span class="sheet-name">${esc(r.name)}</span><span class="sheet-detail">${esc(r.detail||r.who)}</span></li>`).join('')}</ol>`}${SITE==='mission'?missionDocsHtml(row,date):''}
    ${order.source==='default'?`<p class="sheet-note">${SITE_SERVICE==='saturday'?'에코디선교회 토요모임 기본 순서입니다. 내용·찬양은 초안이며 목사님 확인 후 공개합니다.':'이 주일 자료가 아직 없어 기본 순서로 보여 줍니다.'}</p>`:''}
    <div class="sheet-ppt">${ppt}</div>
    <p class="sheet-who">${who}</p>
    <div class="sheet-actions">${canApply?`<button type="button" data-praise-apply="${esc(date)}">받은 찬양을 ${DOC_NAME}에 반영</button>`:''}${praise?`<button type="button" data-praise-rotate="${esc(date)}">새 링크로 바꾸기</button><button type="button" data-praise-revoke="${esc(date)}">링크 끄기</button>`:''}</div>
  </div>`;
  box.querySelectorAll('[data-img]').forEach(a=>void praiseSign(a.dataset.img).then(u=>{if(u){a.href=u;a.querySelector('img').src=u}}));
  // 나눔원고 본문 요약 다음에 핵심 이미지(worship/key-images.js). 못 읽으면 글만 보인다.
  if(SITE==='mission')void window.EkodiKeyImages?.place(box.querySelector('.sheet-doc'),'h4',{date,service:'saturday',passage:row?.scripture}).catch(()=>{});
  box._apply={text,date};
}
function refreshSheet(date){return renderSheet(date,{row:sheetCtx.rows?.[date],page:sheetCtx.pages?.[date]||'',src:sheetCtx.src?.[date]})}

async function praiseLink(date,rotate){
  if(!sb.ready||!date)return;
  if(rotate&&!confirm(`${date} ${SITE_INFO.meeting} 찬양 링크를 새로 만듭니다. 이전에 보낸 링크는 더 이상 열리지 않습니다.`))return;
  try{
    const res=await rest('rpc/worship_praise_issue_link',{method:'POST',body:{p_service_type:SITE_SERVICE,p_service_date:date,p_rotate:!!rotate}});
    const url=PRAISE_PAGE+'#t='+res.token;
    let copied=false;try{await navigator.clipboard.writeText(url);copied=true}catch{}
    if(copied)alert(`찬양 링크를 복사했습니다. 찬양 담당자에게 보내 주세요.\n(${new Date(res.expires_at).toLocaleDateString('ko-KR')}까지 열립니다)`);
    else prompt('아래 링크를 복사해 찬양 담당자에게 보내 주세요.',url);
    await refreshSheet(date);
  }catch(e){alert('링크를 만들지 못했습니다: '+praiseError(e))}
}
document.addEventListener('click',async e=>{
  const t=e.target;
  const link=t.closest('[data-praise-link]');if(link)return void praiseLink(link.dataset.praiseLink,false);
  const rot=t.closest('[data-praise-rotate]');if(rot)return void praiseLink(rot.dataset.praiseRotate,true);
  const off=t.closest('[data-praise-revoke]');
  if(off){const date=off.dataset.praiseRevoke;if(!confirm(`${date} ${SITE_INFO.meeting} 찬양 링크를 끕니다. 보낸 링크로는 더 이상 입력할 수 없습니다.`))return;
    try{const r=await rest('rpc/worship_praise_revoke_link',{method:'POST',body:{p_service_type:SITE_SERVICE,p_service_date:date}});alert(r.revoked?'링크를 껐습니다.':'켜진 링크가 없습니다.')}catch(err){alert('링크를 끄지 못했습니다: '+praiseError(err))}
    return;}
  const ap=t.closest('[data-praise-apply]');
  if(ap){const date=ap.dataset.praiseApply;const box=ap.closest('[data-sheet]');const text=box?._apply?.text||'';if(!text)return;
    if(!confirm(`${date} ${DOC_NAME} 초안의 찬양 칸을 받은 찬양 순서로 바꿉니다.\n\n${text}`))return;
    try{await rest(TABLE+'?service_type=eq.'+SITE_SERVICE+'&service_date=eq.'+date+'&is_published=eq.false',{method:'PATCH',body:{songs:text,updated_at:new Date().toISOString()},prefer:'return=minimal'});if(sheetCtx.rows?.[date])sheetCtx.rows[date].songs=text;await refreshSheet(date);if($('serviceDate').value===date){$('songs').value=text;render()}}catch(err){alert('반영하지 못했습니다: '+err.message)}
    return;}
  const pp=t.closest('[data-ppt-date]');if(pp)return void downloadPptFor(pp.dataset.pptDate);
});
async function praiseImagesForPpt(date=$('serviceDate').value){
  if(!sb.ready)return[];
  const praise=await praiseRow(date);
  const items=(praise?.items||[]).filter(it=>it.image_path);
  const out=[];
  for(const it of items){
    const url=await praiseSign(it.image_path);if(!url)continue;
    const blob=await fetch(url).then(r=>r.ok?r.blob():null).catch(()=>null);if(!blob)continue;
    const src=await new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>res('');fr.readAsDataURL(blob)});
    if(src)out.push({title:it.title||'',src});
  }
  return out;
}
async function downloadPptFor(date){
  const r=sheetCtx.rows?.[date]||{};
  const p={service:SITE_SERVICE,serviceName:names[SITE_SERVICE],time:r.service_time||defaultTimes[SITE_SERVICE],date,scripture:r.scripture||'',title:r.title||'',preacher:r.preacher||'',songs:r.songs||'',prayer:r.prayer||'',notice:r.notice||'',questions:sharingQuestions(r.sermon)};
  let imgs=[];try{imgs=await praiseImagesForPpt(date)}catch{}
  const blob=new Blob([pptHtml(p,imgs)],{type:'application/vnd.ms-powerpoint'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${date}-${p.serviceName}-EKODI.ppt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

// ── 토요모임 자동셋팅·검토 (MISSION-SATURDAY-AUTOSETUP-001, 2026-12-26) ── 계산은 saturday-setup.js, 여기서는 저장과 화면만.
const SS=window.EkodiSaturdaySetup;
const setupCommon={};
// 읽은 뒤 다른 곳에서 바뀐 행은 덮어쓰지 않습니다(updated_at 일치 확인).
async function missionPatch(row,body,{draftOnly=false}={}){
  const saved=await rest(TABLE+'?service_type=eq.saturday&service_date=eq.'+row.service_date+'&updated_at=eq.'+encodeURIComponent(row.updated_at)+(draftOnly?'&is_published=eq.false':''),{method:'PATCH',body:{...body,updated_at:new Date().toISOString()},prefer:'return=representation'});
  if(!saved?.length)throw new Error('다른 화면에서 먼저 바뀌었습니다. 목록을 다시 불러왔으니 확인 후 다시 눌러 주세요.');
  Object.assign(row,saved[0]);
}
async function missionFill(row,common){
  const praise=await praiseRow(row.service_date);
  const praiseText=praise?.submitted_at&&WO?WO.songsText(praise.items,WO.normalize(WO.DEFAULT_ORDER.saturday)):'';
  const patch=SS.plan(row,{date:row.service_date,common,preacher:'정찬균 목사',praiseText});
  await missionPatch(row,{...(patch||{}),bulletin:SS.withSetup(row,{at:new Date().toISOString()})},{draftOnly:true});
  return Object.keys(patch||{});
}
async function missionAutoSetup(rows,dates){
  if(!SS)return;
  await Promise.all(dates.map(async date=>{setupCommon[date]=await commonScripture(date)}));
  for(const date of dates){
    const row=rows[date],common=setupCommon[date];
    if(date<kstToday()||common.error||!SS.shouldAuto(row,common))continue;
    try{await missionFill(row,common)}catch(e){console.warn('[saturday setup]',date,e.message)}
  }
}
const SETUP_STATE={done:'완료',check:'확인필요',none:'없음'};
function missionOpenItems(date){
  const open=SS?SS.review(sheetCtx.rows?.[date],setupCommon[date]).filter(i=>i.state!=='done'):[];
  return open.length?`아직 확인이 끝나지 않은 항목이 있습니다.\n${open.map(i=>`- ${i.label}: ${SETUP_STATE[i.state]}`).join('\n')}\n\n그래도 공개하려면 확인을 누르세요.\n\n`:'';
}
function missionSetupHtml(date,row){
  if(!SS||!row)return '';
  const common=setupCommon[date]||{},items=SS.review(row,common),done=items.filter(i=>i.state==='done').length;
  const past=date<kstToday();
  const act=i=>{const confirmable=i.state==='check'&&!row.is_published&&!/확인\s*필요/.test(i.key==='sermon'?JSON.stringify(row.sermon):i.value);
    return `<span class="setup-act"><button type="button" data-setup-edit="${i.key}">${i.state==='none'?'입력':'고치기'}</button>${confirmable?`<button type="button" class="setup-ok" data-setup-ok="${i.key}">확인</button>`:''}</span>`};
  return `<section class="setup" data-setup="${esc(date)}" aria-label="자동셋팅 검토"><div class="setup-head"><b>자동셋팅 검토</b><span>${done}/${items.length} 완료</span>${row.is_published||past?'':'<button type="button" data-setup-run>빈 칸 자동셋팅</button>'}</div>
    ${common.error?'<p class="setup-note">공통본문을 확인하지 못했습니다. 잠시 후 다시 열어 주세요.</p>':''}
    ${(n=>n?`<p class="setup-note">${esc(n)}</p>`:'')(SS.autoOpenNote(row,date))}
    <ul class="setup-list">${items.map(i=>`<li data-state="${i.state}"><span class="setup-state">${SETUP_STATE[i.state]}</span><span class="setup-main"><b>${esc(i.label)}</b><span class="setup-value">${esc(i.value)}</span>${i.note?`<small>${esc(i.note)}</small>`:''}</span>${act(i)}</li>`).join('')}</ul>
    <div class="setup-sermon" hidden><label>나눔원고<textarea rows="14" aria-label="나눔원고 편집"></textarea></label><small># 으로 시작하는 줄은 단락 제목, 나머지는 한 줄이 한 문단입니다. 제목에 「질문」이 있는 단락은 PPT 나눔 질문이 됩니다.</small><div class="setup-act"><button type="button" data-setup-sermon-save>나눔원고 저장</button><button type="button" data-setup-sermon-close>닫기</button></div></div>
    <p class="setup-note" role="status" aria-live="polite">${esc(setupMessage[date]||'')}</p></section>`;
}
const setupMessage={};
async function setupAct(date,work){
  try{setupMessage[date]=await work()||''}catch(e){setupMessage[date]='처리하지 못했습니다: '+e.message}
  await loadReviews();
}
function runMissionSetup(date){
  return setupAct(date,async()=>{
    const row=sheetCtx.rows?.[date];if(!row||!SS)throw new Error('모임 자료가 없습니다.');
    if(row.is_published)throw new Error('공개된 자료는 자동으로 바꾸지 않습니다.');
    const common=await commonScripture(date);if(common.error)throw new Error('공통본문을 확인할 수 없습니다.');
    const filled=await missionFill(row,common);
    const names=SS.KEYS.filter(([k])=>filled.includes(k)).map(([,l])=>l);
    return (names.length?'채운 항목: '+names.join(', ')+'.':'새로 채울 빈 칸이 없습니다.')+(row.scripture?'':' 이 날짜의 공통본문이 아직 승인·등록되지 않았습니다.');
  });
}
document.addEventListener('click',event=>{
  const t=event.target,box=t.closest?.('[data-setup]');if(!box||!sb.ready||!SS)return;
  const date=box.dataset.setup,row=sheetCtx.rows?.[date];if(!row)return;
  const run=t.closest('[data-setup-run]');if(run){run.disabled=true;return void runMissionSetup(date)}
  const ok=t.closest('[data-setup-ok]');
  if(ok){ok.disabled=true;return void setupAct(date,async()=>{const bulletin=SS.markReviewed(row,ok.dataset.setupOk);if(!bulletin)throw new Error('「확인필요」 문구를 먼저 고쳐 주세요.');await missionPatch(row,{bulletin},{draftOnly:true})})}
  const pane=box.querySelector('.setup-sermon');
  if(t.closest('[data-setup-sermon-close]')){pane.hidden=true;return}
  const save=t.closest('[data-setup-sermon-save]');
  if(save){
    const sermon=SS.textToSermon(pane.querySelector('textarea').value,row.sermon);
    if(row.is_published&&!confirm('이미 공개된 나눔원고입니다. 저장하면 공개 화면에 바로 반영됩니다.'))return;
    save.disabled=true;
    // 저장에 실패하면 적은 내용이 사라지지 않도록 편집창을 그대로 둡니다.
    return void missionPatch(row,{sermon}).then(()=>setupAct(date,async()=>'나눔원고를 저장했습니다.'),e=>{save.disabled=false;alert('저장 실패: '+e.message)});
  }
  const edit=t.closest('[data-setup-edit]');if(!edit)return;
  const key=edit.dataset.setupEdit;
  if(key==='sermon'){pane.querySelector('textarea').value=SS.sermonToText(row.sermon);pane.hidden=false;pane.querySelector('textarea').focus();return}
  if(key==='service_time'){
    const time=prompt('모임 시간을 적어 주세요. 예: 토요일 오전 11시',row.service_time||'')?.trim();if(!time||time===row.service_time)return;
    if(row.is_published&&!confirm('이미 공개된 모임입니다. 바꾸면 공개 화면에 바로 반영됩니다.'))return;
    return void setupAct(date,async()=>{await missionPatch(row,{service_time:time});return '모임 시간을 바꿨습니다. 안내 문구의 시간도 확인해 주세요.'});
  }
  void openServiceDate(date).then(()=>$(key)?.focus());
});

loadLocal();
void ensureAuth();
