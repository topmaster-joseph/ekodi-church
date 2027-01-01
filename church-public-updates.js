// Church public notices + key dates; existing tenant-scoped EKODI Board is the sole CRUD owner.
// Never treat a generic community post as an official church notice or dated event.
(() => {
  'use strict';
  const BASE='/ekodichurch/board/api';
  const KEY='sb-renzehysxirjilvdxacv-auth-token';
  const DB='https://renzehysxirjilvdxacv.supabase.co/rest/v1/church_worship_materials';
  const PUBLISHABLE='sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
  const notices=[...document.querySelectorAll('[data-church-notices]')];
  const schedules=[...document.querySelectorAll('[data-church-schedule]')];
  if (!notices.length&&!schedules.length) return;
  const detail=Boolean(document.querySelector('[data-church-public-page]'));
  let kind=document.body.dataset.churchPublicPage||'';
  const manageRoot=document.querySelector('[data-church-public-manage]');
  const roleHint=document.querySelector('[data-church-role-diagnostic]');
  let managerToken='',allPosts=[],currentRows=[],authEpoch=0;
  // A contextual read-only status, never a privilege grant or claim about a person.
  function explainRole(kind=''){
    if(!roleHint)return;
    const korean=(document.documentElement.lang||'ko-KR').startsWith('ko');
    const messages=korean?{
      unauthorized:'이 계정에는 교회 공지·일정 관리 권한이 없습니다. 게시판 운영자 승인이 필요합니다.',
      session:'교회 게시판에서 로그인 권한을 확인하지 못했습니다. 로그인 상태를 확인해 주세요.',
      error:'게시판 관리 권한 확인이 지연되고 있습니다. 다시 접속하면 재확인합니다.'
    }:{
      unauthorized:'This account does not have Church notice or schedule management permission. Board-owner approval is required.',
      session:'The Church board could not verify this sign-in. Check your account session.',
      error:'Church board permission verification is unavailable. Please retry.'
    };
    roleHint.textContent=messages[kind]||'';
    roleHint.hidden=!kind;
  }

  const el=(tag,className,text)=>{
    const result=document.createElement(tag);
    if(className)result.className=className;
    if(text!==undefined)result.textContent=String(text);
    return result;
  };
  const localDay=()=>{
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
    const value=type=>parts.find(x=>x.type===type)?.value||'';
    return [value('year'),value('month'),value('day')].join('-');
  };
  const dateText=date=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date)))return '';
    return new Date(date+'T12:00:00+09:00').toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Seoul'});
  };
  async function getJson(url,options={}){
    const response=await fetch(url,{cache:'no-store',credentials:'same-origin',...options});
    if(!response.ok)throw new Error('서버 응답 '+response.status);
    return response.json();
  }
  // Member-authored posts (title, date, body, venue) are shown as written: 원문 표시.
  const markOriginal=node=>{
    node.setAttribute('data-ekodi-user-content','');
    node.setAttribute('lang','ko');
    node.setAttribute('translate','no');
    return node;
  };
  // Access tiers are decided by the board server: a signed-out reader receives titles
  // only (locked=true), so this page shows a sign-in link instead of guessing content.
  const churchLoginUrl=()=>{
    const url=new URL('/auth/','https://ekodi.kr');
    url.searchParams.set('site','church');
    url.searchParams.set('return_to',location.origin+location.pathname+location.search);
    return url.href;
  };
  function loginPrompt(text){
    const box=el('p','church-public-locked',text+' ');
    const link=el('a','church-public-login','로그인');
    link.href=churchLoginUrl();
    box.append(link);
    return box;
  }
  const readHeaders=()=>{const token=findToken();return token?{authorization:'Bearer '+token}:{};};
  const failure=(root,message)=>{
    root.replaceChildren(el('p','church-public-empty',message));
  };
  // Official bulletin issue date belongs to the title; the batch registration timestamp
  // is not the Sunday publication date (e.g. several September/November issues imported together).
  function noticePublishedDay(post){
    const created=String(post?.createdAt||'').slice(0,10);
    const title=String(post?.title||'');
    const issue=title.match(/^(?:(\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일\s+교회소식(?:\s|$)/);
    if(!issue)return created;
    const year=Number(issue[1]||created.slice(0,4));
    const mm=Number(issue[2]),dd=Number(issue[3]);
    if(!Number.isInteger(year)||year<2000||year>2100||mm<1||mm>12||dd<1||dd>31)return created;
    const valid=new Date(Date.UTC(year,mm-1,dd));
    if(valid.getUTCFullYear()!==year||valid.getUTCMonth()!==mm-1||valid.getUTCDate()!==dd)return created;
    return [year,String(mm).padStart(2,'0'),String(dd).padStart(2,'0')].join('-');
  }
  // 글 옆에서 바로 지운다(2027-01-01 소유자 지시). 편집 양식을 먼저 열지 않아도 된다. 권한은 게시판 서버가 다시 확인한다.
  function removeButton(post,label='삭제'){
    const button=el('button','church-public-edit church-public-delete',label);
    button.type='button';
    button.setAttribute('aria-label',post.title+' 삭제');
    button.addEventListener('click',async()=>{
      if(!managerToken||!window.confirm('「'+post.title+'」 글을 삭제하시겠습니까?'))return;
      button.disabled=true;
      try{
        await mutation('/posts/'+post.id,'DELETE',{});
        if(currentEdit?.id===post.id)form?.querySelector('.church-public-reset')?.click();
        if(detail&&new URLSearchParams(location.search).has('post'))history.replaceState(null,'','/ekodichurch/notices/');
        if(status)status.textContent='삭제했습니다.';
        document.dispatchEvent(new Event('church:public-content-updated'));
      }catch(error){button.disabled=false;window.alert('삭제하지 못했습니다. 로그인과 게시판 관리 권한을 확인해 주세요.');}
    });
    return button;
  }
  function noticeRow(post){
    const row=el('article','church-public-item church-public-notice');
    const line=el('div','church-public-notice-line');
    const anchor=el('a','church-public-link',post.title);
    anchor.href='/ekodichurch/notices/?post='+encodeURIComponent(post.id);
    line.append(anchor);
    if(managerToken&&kind==='notices'&&(detail||!manageRoot?.hidden)){
      const edit=el('button','church-public-edit','수정');
      edit.type='button';edit.addEventListener('click',()=>editRecord(post));
      line.append(edit,removeButton(post));
    }
    const time=el('time','',dateText(noticePublishedDay(post)));
    line.append(time);
    row.append(markOriginal(line));
    return row;
  }
  function renderNotices(){
    const posts=allPosts.filter(post=>post.categoryId==='notice').sort((a,b)=>noticePublishedDay(b).localeCompare(noticePublishedDay(a))||String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
    const selectedId=new URLSearchParams(location.search).get('post');
    for(const root of notices){
      const limit=Math.max(1,Math.min(100,Number(root.dataset.limit)||3));
      root.replaceChildren();
      if(!posts.length){failure(root,'등록된 공지가 없습니다.');continue;}
      if(detail&&selectedId){
        const post=posts.find(x=>String(x.id)===selectedId);
        if(post){
          const back=el('a','church-public-back','공지 목록으로');back.href='/ekodichurch/notices/';
          root.append(back);
          const item=el('article','church-public-notice-detail');
          item.append(el('h2','',post.title),el('time','',dateText(noticePublishedDay(post))));
          const body=el('p','church-public-body',post.body);
          // A signed-out reader receives locked=true and no body: show the sign-in link instead.
          item.append(post.locked?loginPrompt('공지 내용은 로그인한 뒤 볼 수 있습니다.'):body);
          if(managerToken){
            const edit=el('button','church-public-edit','이 공지 수정');
            edit.type='button';
            edit.addEventListener('click',()=>editRecord(post));
            const actions=el('div','church-public-actions');
            actions.append(edit,removeButton(post,'이 공지 삭제'));
            item.append(actions);
          }
          root.append(item);
          continue;
        }
        failure(root,'해당 공지를 찾을 수 없습니다.');continue;
      }
      for(const post of posts.slice(0,limit))root.append(noticeRow(post));
    }
    const managementList=manageRoot?.querySelector('[data-church-manage-notices]');
    if(managementList){
      managementList.replaceChildren();
      if(!posts.length)failure(managementList,'등록된 공지가 없습니다.');
      else for(const post of posts.slice(0,100))managementList.append(noticeRow(post));
    }
  }
  function parseSchedulePost(post){
    if(post?.categoryId!=='schedule')return null;
    try{
      const data=JSON.parse(post.body);
      if(!/^\d{4}-\d{2}-\d{2}$/.test(data.date)||!/^\d{2}:\d{2}$/.test(data.time)||!data.venue)return null;
      return {id:'board-'+post.id,postId:post.id,date:data.date,time:data.time,venue:String(data.venue).slice(0,120),description:String(data.description||'').slice(0,1200),title:post.title,href:'/ekodichurch/schedule/',source:'board',locked:post.locked===true};
    }catch{return null;}
  }
  const sunday=()=>{
    const today=localDay();
    const date=new Date(today+'T00:00:00Z');
    date.setUTCDate(date.getUTCDate()+(7-date.getUTCDay())%7);
    return date.toISOString().slice(0,10);
  };
  async function getWorship(){
    const qs=new URLSearchParams({select:'service_type,service_date,service_name,service_time,title,scripture,is_published',is_published:'eq.true',service_date:'gte.'+localDay(),order:'service_date.asc',limit:'20'});
    try{
      const rows=await getJson(DB+'?'+qs,{headers:{apikey:PUBLISHABLE,accept:'application/json'}});
      return (Array.isArray(rows)?rows:[]).filter(row=>/^\d{4}-\d{2}-\d{2}$/.test(row.service_date)).map(row=>({
        id:'worship-'+row.service_date+'-'+String(row.service_type||''),date:row.service_date,
        time:/^\d{2}:\d{2}/.test(row.service_time||'')?row.service_time.slice(0,5):'11:00',
        title:String(row.service_name||'주일모임'),venue:'에코디교회',
        description:String(row.title||row.scripture||''),href:'/ekodichurch/#weekly-worship',source:'worship'
      }));
    }catch{return [];}
  }
  // Reuse the existing read-only Church/Mission public schedule federation.
  // Only safe first-party Church/Mission links are rendered.
  async function getFederatedSchedules(){
    const data=await getJson(BASE+'/shared-schedules',{signal:AbortSignal.timeout(9000)});
    if(data?.ok!==true||data.mode!=='published-read-only'||!Array.isArray(data.items))
      throw new Error('federated_schedule_unavailable');
    const allowedUrl=url=>/^\/(?:(?:ekodichurch|ekodimission)(?:\/|\?|$)|live\/church\/(?:\?|$))/.test(String(url||''));
    return data.items.filter(item=>item&&['ekodichurch','ekodimission'].includes(item.source)&&
      /^\d{4}-\d{2}-\d{2}$/.test(item.date)&&(item.time===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time))&&
      item.date>=localDay()&&allowedUrl(item.url)).map(item=>{
        const postId=item.source==='ekodichurch'?Number(String(item.url).match(/^\/ekodichurch\/board\/post\/(\d+)/)?.[1]||0):0;
        return {id:'shared-'+item.source+'-'+String(item.id||item.date),
          postId,date:item.date,time:item.time,title:String(item.label||item.title||'일정'),
          venue:String(item.venue||'에코디교회'),
          description:[item.sourceLabel,item.description].filter(Boolean).join(' · '),kind:String(item.kind||''),href:item.url,
          source:postId?'board':item.source};
      });
  }
  async function getSaturday(){
    try{
      const response=await getJson('/ekodimission/board/api/saturday');
      const m=response?.meeting;
      if(!m||m.status!=='scheduled'||!/^\d{4}-\d{2}-\d{2}$/.test(m.date)||m.date<localDay())return null;
      return {id:'mission-sat-'+m.date,date:m.date,time:/^\d{2}:\d{2}$/.test(m.time||'')?m.time:'11:00',title:'에코디선교회 토요모임',venue:String(m.venue||'에코디교회'),description:String(m.title||''),href:'/ekodimission/',source:'mission'};
    }catch{return null;}
  }
  function scheduleRow(item,compact){
    const row=el('article','church-public-item church-public-schedule');
    const date=el('div','church-public-date');
    date.append(el('strong','',dateText(item.date)),el('span','',item.time));
    const copy=el('div','church-public-item-body');
    const link=el('a','church-public-link',item.title);
    link.href=item.href;
    copy.append(link,el('p','',item.venue));
    if(!compact&&item.description)copy.append(el('small','',item.description));
    else if(!compact&&item.locked)copy.append(loginPrompt('일정 상세 안내는 로그인한 뒤 볼 수 있습니다.'));
    row.append(markOriginal(date),markOriginal(copy));
    if(managerToken&&kind==='schedule'&&(detail||!manageRoot?.hidden)&&item.source==='board'){
      const button=el('button','church-public-edit','수정');
      button.type='button';
      button.addEventListener('click',()=>editRecord(allPosts.find(p=>p.id===item.postId)));
      row.append(button);
    }
    return row;
  }
  function renderSchedules(){
    for(const root of schedules){
      root.replaceChildren();
      const managingHome=Boolean(root.closest('[data-church-home-manage]'));
      const items=managingHome?allPosts.map(parseSchedulePost).filter(Boolean).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)):currentRows;
      if(!items.length){failure(root,managingHome?'교회가 등록한 일정이 없습니다.':'공개된 주요 일정이 없습니다.');continue;}
      const limit=Math.max(1,Math.min(100,Number(root.dataset.limit)||3));
      for(const item of items.slice(0,limit))root.append(scheduleRow(item,!(detail||managingHome)));
    }
  }
  async function loadData(){
    const [postsResult,worshipResult,saturdayResult,federatedResult]=await Promise.allSettled([
      getJson(BASE+'/posts',{headers:readHeaders()}),getWorship(),getSaturday(),getFederatedSchedules()
    ]);
    if(postsResult.status==='fulfilled'&&Array.isArray(postsResult.value?.items)){
      allPosts=postsResult.value.items;
    }else{
      for(const root of notices)failure(root,'공지를 불러오지 못했습니다. 다시 시도해 주세요.');
    }
    if(postsResult.status==='fulfilled')renderNotices();
    const today=localDay();
    const churchEvents=allPosts.map(parseSchedulePost).filter(Boolean).filter(x=>x.date>=today);
    const published=worshipResult.status==='fulfilled'?worshipResult.value:[];
    const Saturday=saturdayResult.status==='fulfilled'?saturdayResult.value:null;
    const regularSunday={id:'regular-sunday',date:sunday(),time:'11:00',title:'주일모임',venue:'에코디교회',description:'매주 일요일 정기 예배',href:'/ekodichurch/#worship',source:'regular'};
    const shared=federatedResult.status==='fulfilled'?federatedResult.value:null;
    // 공유 일정에 이미 있는 정기모임(같은 날 주일모임·토요모임)은 공개 예배자료에서 다시 넣지 않는다(2026-12-30 소유자 지시).
    const regular=item=>/sunday$/.test(item.id)?/주일|연합예배/:/토요/;
    const extra=Array.isArray(shared)?published.filter(item=>!shared.some(x=>x.date===item.date&&
      (x.kind===(/sunday$/.test(item.id)?'recurring-worship':'recurring-meeting')||(x.time===item.time&&regular(item).test(x.title))))):published;
    const upcoming=[...(Array.isArray(shared)?shared:churchEvents),...extra,
      ...(Array.isArray(shared)?[]:(Saturday?[Saturday]:[]))];
    if(!upcoming.some(item=>item.date===regularSunday.date&&item.title.includes('주일')))upcoming.push(regularSunday);
    const unique=new Map();
    upcoming.sort((a,b)=>(a.date+'T'+a.time).localeCompare(b.date+'T'+b.time)).forEach(item=>{
      const key=[item.date,item.time,item.title].join('|');
      if(!unique.has(key))unique.set(key,item);
    });
    currentRows=[...unique.values()].slice(0,100);
    renderSchedules();
  }
  function findToken(){
    try{
      const raw=localStorage.getItem(KEY)||sessionStorage.getItem(KEY);
      if(!raw)return '';
      const data=JSON.parse(raw);
      return data?.currentSession?.access_token||data?.session?.access_token||data?.access_token||'';
    }catch{return '';}
  }
  const authHeaders=()=>({'authorization':'Bearer '+managerToken,'content-type':'application/json'});
  async function mutation(url,method,data){
    const response=await fetch(BASE+url,{method,credentials:'same-origin',cache:'no-store',headers:authHeaders(),body:JSON.stringify(data)});
    const payload=await response.json().catch(()=>({}));
    if(response.status===401||response.status===403)revokeEditor();
    if(!response.ok||!payload.ok)throw new Error(payload.error||'게시하지 못했습니다.');
    return payload;
  }
  let currentEdit=null,form=null,status=null;
  function editRecord(post){
    if(!post||!form)return;
    if(kind==='schedule'&&!parseSchedulePost(post))return;
    currentEdit=post;
    form.querySelector('[name="title"]').value=post.title||'';
    const value=form.querySelector('[name="body"]');
    if(kind==='notices')value.value=post.body||'';
    else{
      const parsed=parseSchedulePost(post);
      if(!parsed)return;
      form.querySelector('[name="date"]').value=parsed.date;
      form.querySelector('[name="time"]').value=parsed.time;
      form.querySelector('[name="venue"]').value=parsed.venue;
      value.value=parsed.description;
    }
    form.querySelector('button[type="submit"]').textContent='수정 저장';
    const remove=form.querySelector('.church-public-delete');
    if(remove)remove.hidden=false;
    manageRoot.scrollIntoView({behavior:'smooth',block:'center'});
  }
  async function ensureCategory(){
    const categories=await getJson(BASE+'/categories');
    if(categories.items?.some(x=>x.category_id=== (kind==='notices'?'notice':'schedule')))return;
    await mutation('/categories','PUT',{categoryId:kind==='notices'?'notice':'schedule',name:kind==='notices'?'공지사항':'주요일정',sortOrder:kind==='notices'?10:20});
  }
  function enableEditor(){
    if(!manageRoot||!['notices','schedule'].includes(kind))return;
    manageRoot.hidden=false;
    // Public schedule uses the shared calendar, but authorized Church managers
    // retain a separate, source-local list for editing original Church posts.
    if(kind==='schedule'){
      document.querySelector('[data-church-schedule]')?.removeAttribute('hidden');
    }
    const heading=el('h2','',kind==='notices'?'공지 관리':'일정 관리');
    const tip=el('p','','에코디교회 게시판 관리자에게만 편집 권한이 있습니다.');
    form=el('form','church-public-form');
    const field=(tag,name,label,attrs={})=>{
      const wrap=el('label','church-public-field');
      wrap.append(el('span','',label));
      const input=el(tag);input.name=name;input.required=true;
      for(const [key,value] of Object.entries(attrs))input.setAttribute(key,value);
      wrap.append(input);form.append(wrap);return input;
    };
    field('input','title','제목',{maxlength:'200'});
    if(kind==='schedule'){
      field('input','date','날짜',{type:'date'});
      field('input','time','시간',{type:'time'});
      field('input','venue','장소',{maxlength:'120'});
    }
    const body=field('textarea','body',kind==='notices'?'공지 내용':'일정 상세 내용',{maxlength:'12000',rows:'5'});
    if(kind==='schedule')body.required=false;
    const actions=el('div','church-public-form-actions');
    const save=el('button','church-public-save','등록하기');save.type='submit';
    const reset=el('button','church-public-reset','새 글 작성');reset.type='button';
    reset.addEventListener('click',()=>{currentEdit=null;form.reset();save.textContent='등록하기';remove.hidden=true;status.textContent='';});
    const remove=el('button','church-public-delete','삭제');remove.type='button';remove.hidden=true;
    remove.addEventListener('click',async()=>{
      if(!currentEdit||!window.confirm('선택한 글을 삭제하시겠습니까?'))return;
      try{status.textContent='삭제 중...';await mutation('/posts/'+currentEdit.id,'DELETE',{});currentEdit=null;form.reset();save.textContent='등록하기';remove.hidden=true;status.textContent='삭제했습니다.';document.dispatchEvent(new Event('church:public-content-updated'));}
      catch(error){status.textContent=error.message;}
    });
    actions.append(save,reset,remove);form.append(actions);
    status=el('p','church-public-status');status.setAttribute('role','status');
    form.addEventListener('submit',async ev=>{
      ev.preventDefault();
      const values=new FormData(form);
      const title=String(values.get('title')||'').trim();
      const content=String(values.get('body')||'').trim();
      let text=content;
      if(kind==='schedule'){
        const date=String(values.get('date')||''),time=String(values.get('time')||''),venue=String(values.get('venue')||'').trim();
        if(!currentEdit&&date<localDay()){status.textContent='지난 날짜를 새 주요 일정으로 등록할 수 없습니다.';return;}
        text=JSON.stringify({date,time,venue,description:content});
      }
      try{
        status.textContent='저장 중...';await ensureCategory();
        const payload={title,body:text,categoryId:kind==='notices'?'notice':'schedule'};
        await mutation('/posts'+(currentEdit?'/'+currentEdit.id:''),currentEdit?'PATCH':'POST',payload);
        currentEdit=null;form.reset();save.textContent='등록하기';remove.hidden=true;status.textContent='게시했습니다.';document.dispatchEvent(new Event('church:public-content-updated'));
      }catch(error){status.textContent=error.message;}
    });
    if(manageRoot.hasAttribute('data-church-home-manage'))manageRoot.prepend(heading,tip);
    else manageRoot.append(heading,tip);
    manageRoot.append(form,status);
  }
  function revokeEditor(){
    managerToken='';
    currentEdit=null;
    if(form){form.reset();form.querySelector('button[type="submit"]').textContent='등록하기';}
    if(manageRoot)manageRoot.hidden=true;
    if(!detail){
      kind='';
      document.querySelectorAll('[data-church-inline-manage]').forEach(button=>{
        button.hidden=true;
        button.setAttribute('aria-expanded','false');
      });
    }
    renderNotices();renderSchedules();
  }
  function homeManagerControls(){
    for(const button of document.querySelectorAll('[data-church-inline-manage]')){
      button.hidden=false;
      if(button.dataset.churchManagementBound)continue;
      button.dataset.churchManagementBound='true';
      button.setAttribute('aria-expanded','false');
      button.addEventListener('click',()=>{
        if(!managerToken)return;
        const target=button.dataset.churchInlineManage;
        const same=kind===target&&!manageRoot.hidden;
        if(same){
          manageRoot.hidden=true;kind='';
        }else{
          const scheduleList=manageRoot.querySelector('[data-church-schedule]');
          manageRoot.replaceChildren();
          if(scheduleList){
            scheduleList.hidden=target!=='schedule';
            manageRoot.append(scheduleList);
          }
          if(target==='notices'){
            const list=el('div','church-public-manage-notices');
            list.dataset.churchManageNotices='';
            manageRoot.append(list);
          }
          currentEdit=null;form=null;status=null;
          kind=target;
          enableEditor();
          manageRoot.scrollIntoView({behavior:'smooth',block:'nearest'});
        }
        document.querySelectorAll('[data-church-inline-manage]').forEach(item=>{
          item.setAttribute('aria-expanded',String(!same&&item===button));
        });
        renderNotices();renderSchedules();
      });
    }
  }
  async function checkManager(){
    if(!manageRoot)return;
    const epoch=++authEpoch,token=findToken();
    if(!token){revokeEditor();explainRole();return;}
    try{
      const result=await getJson(BASE+'/me',{headers:{authorization:'Bearer '+token}});
      if(epoch!==authEpoch||token!==findToken())return;
      if(result.authenticated!==true){
        revokeEditor();explainRole('session');return;
      }
      if(result.manage!==true||!['owner','admin','moderator'].includes(result.role)){
        revokeEditor();explainRole('unauthorized');return;
      }
      explainRole();
      managerToken=token;
      if(detail){
        if(!form)enableEditor();
        else manageRoot.hidden=false;
      }else homeManagerControls();
      renderNotices();renderSchedules();
    }catch{if(epoch===authEpoch){revokeEditor();explainRole('error');}}
  }
  document.addEventListener('church:public-content-updated',()=>{void loadData();});
  window.addEventListener('storage',e=>{if(e.key===KEY)void checkManager();});
  window.addEventListener('ekodi:auth-state',()=>{void loadData().then(checkManager);});
  window.addEventListener('ekodi:auth-logout',()=>{++authEpoch;revokeEditor();explainRole();void loadData();});
  window.addEventListener('pageshow',()=>void checkManager());
  window.addEventListener('focus',()=>void checkManager());
  loadData().then(checkManager);
})();
