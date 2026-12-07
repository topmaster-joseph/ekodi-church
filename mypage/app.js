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
    await initOriginalWorkbench();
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
}

// The Google source inventory is read only after the existing tenant_admin
// session/RLS gate. Never publish Drive file IDs in a public static JSON file.
const ORIGINAL_TYPES=Object.freeze({
  sermon:{column:'sermon_url',suffix:'설교',path:'document'},
  bulletin:{column:'bulletin_url',suffix:'주보',path:'document'},
  slides:{column:'slides_url',suffix:'PPT',path:'presentation'}
});
let originalWeeks=[];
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
async function loadOriginals(){
  const box=$('originalWorkbench'),pick=$('originalDate');
  if(!box||box.hidden||!accessReady||!sb.ready)return;
  const date=pick?.value;
  if(!originalWeeks.includes(date))return;
  $('originalStatus').textContent=date+' 원본 연결을 확인하고 있습니다.';
  for(const kind of Object.keys(ORIGINAL_TYPES)){
    const card=box.querySelector('[data-original-kind="'+kind+'"]');
    card.querySelector('[data-original-filename]').textContent=originalName(date,kind);
    const link=card.querySelector('[data-original-edit]');
    link.hidden=true;link.removeAttribute('href');
    const empty=card.querySelector('[data-original-empty]');
    empty.hidden=false;empty.textContent='Google 원본 확인 중';
  }
  try{
    const r=await rest('church_worship_sources?select=service_date,bulletin_url,sermon_url,slides_url&service_type=eq.sunday&service_date=eq.'+encodeURIComponent(date)+'&limit=1');
    if(!accessReady||!sb.ready||pick.value!==date)return;
    const source=r?.[0]||{};
    let ready=0;
    for(const [kind,meta] of Object.entries(ORIGINAL_TYPES)){
      const card=box.querySelector('[data-original-kind="'+kind+'"]');
      const link=card.querySelector('[data-original-edit]');
      const empty=card.querySelector('[data-original-empty]');
      const url=originalGoogleUrl(source[meta.column],kind);
      if(url){link.href=url;link.hidden=false;empty.hidden=true;ready++}
      else{link.hidden=true;link.removeAttribute('href');empty.hidden=false;empty.textContent='연결된 Google 원본이 없습니다. 링크를 등록해 주세요.'}
    }
    $('originalStatus').textContent=ready+'/3개 원본 연결 · 원본을 고치면 1분 안에 웹에 반영됩니다(공개는 승인 후).';
  }catch(error){
    $('originalStatus').textContent='원본 조회 실패 · 교회 운영 권한 또는 네트워크를 확인해 주세요.';
    console.warn('[church worship original links]',String(error?.message||'unavailable'));
  }
}
async function initOriginalWorkbench(){
  const box=$('originalWorkbench'),pick=$('originalDate');
  if(!box||!accessReady||!sb.ready||SITE!=='church')return;
  try{
    const response=await fetch('/ekodichurch/worship/weekly.json',{cache:'no-store'});
    if(!response.ok)throw new Error('weekly_index_unavailable');
    const index=await response.json();
    if(index?.schema!=='ekodi.church.worship.index.v1'||!Array.isArray(index.services))throw new Error('invalid_index');
    const dates=index.services.filter(row=>row&&/^20\d{2}-\d{2}-\d{2}$/.test(row.date)&&
      row.page==='/ekodichurch/worship/'+row.date+'/').map(row=>row.date);
    originalWeeks=[...new Set(dates)].sort().reverse();
    if(!originalWeeks.length)throw new Error('no_worship_dates');
    pick.replaceChildren(...originalWeeks.map(date=>{
      const option=document.createElement('option');
      option.value=date;option.textContent=date+' 주일예배';return option;
    }));
    box.hidden=false;pick.value=originalWeeks[0];
    await loadOriginals();
  }catch{
    box.hidden=true;
    // A failed roster or authorization never exposes private URLs in the HTML.
  }
}
$('originalDate')?.addEventListener('change',()=>void loadOriginals());
$('originalLinkManage')?.addEventListener('click',async()=>{
  if(!accessReady||!sb.ready||$('originalWorkbench').hidden)return;
  const date=$('originalDate').value;if(!originalWeeks.includes(date))return;
  try{
    const rows=await rest('church_worship_sources?select=service_date,bulletin_url,sermon_url,slides_url&service_type=eq.sunday&service_date=eq.'+encodeURIComponent(date)+'&limit=1');
    const existing=rows?.[0]||{};
    const data={service_type:'sunday',service_date:date,updated_at:new Date().toISOString()};
    for(const [kind,meta] of Object.entries(ORIGINAL_TYPES)){
      const old=originalGoogleUrl(existing[meta.column],kind);
      const proposed=window.prompt(originalName(date,kind)+' Google 원본 편집 주소\n(빈 칸은 연결 해제)',old);
      if(proposed===null)return;
      const trimmed=proposed.trim();
      if(trimmed&&!originalGoogleUrl(trimmed,kind)){
        alert('해당 형식의 Google Docs 또는 Google Slides /edit 주소만 등록할 수 있습니다.');return;
      }
      data[meta.column]=trimmed?originalGoogleUrl(trimmed,kind):null;
    }
    const disappearing=Object.entries(ORIGINAL_TYPES).some(([kind,meta])=>existing[meta.column]&&!data[meta.column]);
    if(disappearing&&!window.confirm('일부 원본 연결을 해제합니다. Google 파일 자체는 삭제되지 않습니다. 계속할까요?'))return;
    await rest('church_worship_sources?on_conflict=service_type,service_date',{
      method:'POST',body:data,prefer:'resolution=merge-duplicates,return=minimal'});
    await loadOriginals();
    await loadReviews();
  }catch(error){$('originalStatus').textContent='원본 연결 저장 실패: '+String(error?.message||'확인 필요')}
});

// EKODI 공통본문 레지스트리: 승인된 날짜는 본문을 자동으로 채우고 잠급니다(관리자 화면과 같은 규칙).
async function commonScripture(date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date||'')))return {};
  try{
    const r=await fetch('/api/public/scripture/common?date='+encodeURIComponent(date),{cache:'no-store'});
    if(r.status===404)return {};
    if(!r.ok)return {error:'공통본문 레지스트리를 확인할 수 없어 저장하지 않았습니다.'};
    const c=await r.json();
    return c.found&&c.status==='approved'&&c.passage?{passage:c.passage}:{};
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
    if(packet){add('주보 확인',path);add('PPT 16:9',path+'?view=stage');add('방송 진행자',path+'?view=operator')}
    if(request.youtube)add('교회 YouTube Studio','https://studio.youtube.com/');
    status.textContent=request.date+' · '+($('scripture').value?'공통본문 확인':'공통본문 미승인(초안만 가능)')+' · '+(packet?'기존 '+DOC_NAME+'·발표자료 연결':'자료 파일 생성 대기')+' · '+(request.youtube?'YouTube 예약은 직접 확인 필요':'YouTube 명령 없음')+' · 공개는 아래 최종 검토에서 승인하세요.';
  }catch(error){status.textContent='자동 준비 중단: '+error.message}
}
document.addEventListener('click',event=>{const b=event.target.closest('[data-load-date]');if(b)void openServiceDate(b.dataset.loadDate)});
document.addEventListener('submit',event=>{if(event.target?.id==='aiCommand')void runAiCommand(event)});
async function loadReviews(){
  const card=$('reviewCard'),list=$('reviewList');
  if(!card||!accessReady||!sb.ready)return;
  card.hidden=false;
  try{
    // 주일 목록: 공개 자료 목록(weekly.json)과 저장된 주일 기록을 합쳐 최근 8주를 한 곳에서 관리합니다.
    // (예전 관리자 화면 '예배 · 말씀'의 일자별 목록이 여기로 합쳐졌습니다.)
    const weekly=SITE!=='church'?{services:[]}:await fetch('/ekodichurch/worship/weekly.json',{cache:'no-store'}).then(r=>r.ok?r.json():{services:[]}).catch(()=>({services:[]}));
    let recent=[];try{recent=await rest(TABLE+'?select=service_date&service_type=eq.'+SITE_SERVICE+'&order=service_date.desc&limit=8')||[]}catch{}
    const pages=Object.fromEntries((weekly.services||[]).filter(v=>/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&v.page).map(v=>[v.date,v.page]));
    const dates=[...new Set([...Object.keys(pages),...recent.map(r=>r.service_date)])].filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d))).sort((a,b)=>b.localeCompare(a)).slice(0,8);
    const items=dates.map(date=>({date,page:pages[date]||''}));
    const data=items.length?await rest(TABLE+'?select=service_date,title,is_published&service_type=eq.'+SITE_SERVICE+'&service_date=in.('+items.map(v=>v.date).join(',')+')'):[];
    const rows=Object.fromEntries((data||[]).map(r=>[r.service_date,r]));
    // Google Drive originals (managers only; the table is closed to the public).
    let src={};try{const s=SITE==='church'&&items.length?await rest('church_worship_sources?select=service_date,bulletin_url,sermon_url,slides_url&service_type=eq.sunday&service_date=in.('+items.map(v=>v.date).join(',')+')'):[];src=Object.fromEntries((s||[]).map(r=>[r.service_date,r]))}catch{}
    const google=u=>/^https:\/\/(docs|drive)\.google\.com\//.test(u||'')?u:'';
    const originals=d=>{if(SITE!=='church')return '';const o=src[d]||{};const links=[['bulletin_url','원본 주보'],['sermon_url','설교원고'],['slides_url','예배 PPT']].map(([k,t])=>google(o[k])?`<a class="source" href="${esc(o[k])}" target="_blank" rel="noopener">${t} ↗</a>`:'').join('');return `<div class="review-sources"><span>구글 원본</span>${links||'<span>아직 연결 안 됨</span>'}<button type="button" class="source-edit" data-sources="${esc(d)}">${links?'링크 바꾸기':'링크 넣기'}</button></div>`};
    list.innerHTML=items.map(v=>{const r=rows[v.date]||{};const pub=r.is_published===true;return `<div class="review-row" data-date="${esc(v.date)}"><div><strong>${esc(v.date)} ${SITE_INFO.meeting}</strong> <span class="review-badge ${pub?'public':''}">${pub?'공개됨':'검토 중 · 비공개'}</span><small>${esc(r.title||'제목 확인 중')}</small>${originals(v.date)}</div><div class="review-actions"><button type="button" data-load-date="${esc(v.date)}">불러와 편집</button>${v.page?`<a href="${esc(v.page)}">검토 화면</a><a href="${esc(v.page)}?view=stage">PPT 16:9</a><a href="${esc(v.page)}sermon/">말씀나눔</a>`:''}${pub?'<button type="button" data-review="hide">비공개로 되돌리기</button>':'<button type="button" class="primary" data-review="publish">최종 검토 완료 · 공개</button>'}</div></div>`}).join('')||'<p>등록된 예배자료가 없습니다.</p>';
  }catch(error){list.innerHTML=`<p>목록을 불러오지 못했습니다: ${esc(error.message)}</p>`}
}
document.addEventListener('click',async event=>{
  const edit=event.target.closest('[data-sources]');if(!edit||!sb.ready)return;
  const date=edit.dataset.sources;const ok=v=>!v||/^https:\/\/(docs|drive)\.google\.com\//.test(v);
  const ask=t=>{const v=prompt(`${date} ${t} 구글 링크를 붙여 넣으세요 (없으면 비워 두기)`,'');return v===null?null:v.trim()};
  const bulletin=ask('원본 주보');if(bulletin===null)return;const sermon=ask('설교원고');if(sermon===null)return;const slides=ask('예배 PPT');if(slides===null)return;
  if(![bulletin,sermon,slides].every(ok)){alert('docs.google.com 또는 drive.google.com 링크만 넣을 수 있습니다.');return}
  const row={service_type:'sunday',service_date:date,updated_at:new Date().toISOString()};
  if(bulletin)row.bulletin_url=bulletin;if(sermon)row.sermon_url=sermon;if(slides)row.slides_url=slides;
  try{await rest('church_worship_sources?on_conflict=service_type,service_date',{method:'POST',body:row,prefer:'resolution=merge-duplicates,return=minimal'});await loadReviews()}catch(e){alert('저장 실패: '+e.message)}
});
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-review]');if(!button)return;
  const date=button.closest('[data-date]')?.dataset.date;if(!date||!sb.ready)return;
  const publish=button.dataset.review==='publish';
  if(!confirm(publish?`${date} 예배자료를 최종 검토했고 일반에 공개합니다.`:`${date} 예배자료를 다시 비공개로 돌립니다.`))return;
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
  b=b||{};beImages=Array.isArray(b.images)?b.images:[];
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
  $('beStatus').textContent=b.week?'불러왔습니다. 고친 뒤 [주보 저장]을 누르세요.':'이 날짜의 예배 페이지가 아직 없습니다. 내용을 입력해 저장할 수 있습니다.';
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
  const box=$('bePhotoEdit');edit.img=null;box.hidden=true;if(!file)return;
  // createImageBitmap decodes the file directly; a blob: image URL is blocked by the site CSP (img-src).
  let img;
  try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}
  catch{try{img=await createImageBitmap(file)}catch{$('beStatus').textContent='이 사진은 열 수 없습니다. 휴대폰 사진(HEIC)이면 JPG로 바꾸거나 구글 드라이브 링크를 써 주세요.';return}}
  edit.img=img;box.hidden=false;resetEdit();$('beStatus').textContent='사진을 불러왔습니다. 모양을 맞춘 뒤 [주보 저장]을 누르세요.';
  const mode=document.querySelector('input[name=bePhotoMode][value=photo]');if(mode)mode.checked=true;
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
    const file=edit.img?$('bePhoto').files?.[0]:null;
    const drive=driveThumb($('beDriveLink').value);
    if($('beDriveLink').value.trim()&&!drive)throw new Error('구글 드라이브 파일 링크를 확인해 주세요.');
    if(file)patch.photo_url=await uploadPhoto(date);else if(drive)patch.photo_url=drive;else if(bulletin.photoMode==='photo'&&!$('bulletinEditor').dataset.photo&&$('bulletinEditor').dataset.inherit)patch.photo_url=$('bulletinEditor').dataset.inherit;
    if(bulletin.photoMode==='photo'&&!patch.photo_url&&!$('bulletinEditor').dataset.photo)bulletin.photoMode='blank';
    let saved=await rest(TABLE+'?service_type=eq.sunday&service_date=eq.'+date,{method:'PATCH',body:patch,prefer:'return=representation'});
    if(!saved?.length){const p=payload();await rest(TABLE+'?on_conflict=service_type,service_date',{method:'POST',body:{...record(p,false),...patch},prefer:'resolution=merge-duplicates,return=minimal'})}
    $('bePhoto').value='';edit.img=null;$('bePhotoEdit').hidden=true;$('beDriveLink').value='';if(patch.photo_url){$('bulletinEditor').dataset.photo=patch.photo_url;$('bulletinEditor').dataset.inherit='';showPhotoPreview()}$('beStatus').textContent='저장했습니다. [주보 화면 열기]로 확인하세요.';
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
  await rest(TABLE+'?on_conflict=service_type,service_date',{method:'POST',body:record(p,published),prefer:'resolution=merge-duplicates,return=minimal'});
  return p;
}
async function saveDraft(){try{await persist(false);setStatus('webStatus','초안 저장됨')}catch(error){alert(`저장 실패: ${error.message}`)}}
function bulletinHtml(p){return`<!doctype html><html lang="ko"><meta charset="utf-8"><title>${esc(p.serviceName)} ${p.service==='saturday'?'순서지':'주보'}</title><style>body{font-family:serif;max-width:760px;margin:40px auto;padding:24px;color:#222}h1{text-align:center;margin-bottom:6px}.meta{text-align:center;color:#555;margin-bottom:30px}.row{padding:12px 0;border-bottom:1px solid #ddd}.row b{display:inline-block;width:110px}.notice{white-space:pre-wrap}@media print{button{display:none}}</style><h1>에코디교회 ${esc(p.serviceName)} ${p.service==='saturday'?'순서지':'주보'}</h1><div class="meta">${esc(p.date)} · ${esc(p.time)}</div><div class="row"><b>본문</b>${esc(p.scripture)}</div><div class="row"><b>말씀</b>${esc(p.title)}</div><div class="row"><b>설교</b>${esc(p.preacher)}</div><div class="row"><b>찬양</b><span style="white-space:pre-wrap">${esc(p.songs)}</span></div><div class="row"><b>대표기도</b>${esc(p.prayer)}</div><div class="row"><b>식사준비</b>${esc(p.meal)}</div><div class="row"><b>공지</b><span class="notice">${esc(p.notice)}</span></div><p style="margin-top:36px;text-align:center">말씀대로 살아내고 살려내는 공동체 · EKODI CHURCH</p><button onclick="print()">인쇄 / PDF 저장</button></html>`}
function openBulletin(){saveLocal();const w=window.open('','_blank');w.document.write(bulletinHtml(payload()));w.document.close();setStatus('bulletinStatus')}
function pptHtml(p){const slides=[['에코디교회 '+p.serviceName,`${p.date} · ${p.time}`],[p.scripture||'오늘의 말씀',p.title||'말씀으로 삶을 읽습니다'],['찬양',p.songs||'찬양 순서'],['말씀',`${p.title||''}\n${p.scripture||''}\n${p.preacher||''}`],['공동체 소식',p.notice||'함께 나눌 소식'],['보냄','들은 말씀을 오늘의 삶으로 살아냅니다.']];return`<html><head><meta charset="utf-8"><style>@page{size:13.333in 7.5in;margin:0}body{margin:0;font-family:Arial,sans-serif}.slide{page-break-after:always;width:13.333in;height:7.5in;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:1in;box-sizing:border-box}.slide h1{font-size:34pt}.slide p{font-size:22pt;white-space:pre-wrap;line-height:1.5}</style></head><body>${slides.map(s=>`<section class="slide"><h1>${esc(s[0])}</h1><p>${esc(s[1])}</p></section>`).join('')}</body></html>`}
function downloadPpt(){saveLocal();const p=payload();const blob=new Blob([pptHtml(p)],{type:'application/vnd.ms-powerpoint'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${p.date||'service'}-${p.serviceName}-EKODI.ppt`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);setStatus('pptStatus')}
async function publishWebsite(){try{await persist(true);setStatus('webStatus','홈페이지 게시됨');return true}catch(error){alert(`게시 실패: ${error.message}`);return false}}
function openLive(){saveLocal();const p=payload();const q=new URLSearchParams({mode:'studio',service:p.serviceName,date:p.date,title:p.title,scripture:p.scripture,preacher:p.preacher,notice:p.notice});setStatus('liveStatus','스튜디오 연결');window.open(`../live/?${q.toString()}`,'_blank')}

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
$('prepareAll').addEventListener('click',async()=>{saveLocal();setStatus('bulletinStatus','생성 가능');setStatus('pptStatus','생성 가능');const published=await publishWebsite();if(published)setStatus('liveStatus','설정값 준비됨')});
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
  const rh=document.querySelector('#reviewCard h2');if(rh)rh.innerHTML='토요모임 목록 · 최종 검토 · 공개 <small>최근 8주</small>';
  const scripture=$('scripture');if(scripture)scripture.placeholder='예: 고린도전서 15:1-11';
}
applySiteMode();
loadLocal();
void ensureAuth();
