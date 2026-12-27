// 찬양 담당자 전용 입력 화면 (EKODI-PRAISE-COLLAB-001 → EKODI-PRAISE-ORDER-002, 2026-12-15)
// 모임준비실이 발급한 링크(#t=토큰)로만 열립니다. 계정이 필요 없고, 저장은 데이터베이스 함수
// worship_praise_submit 이 토큰·기한·형식을 검사합니다. 공개는 목사님이 준비실에서 합니다.
// 예배 순서(order.js)대로 탭을 보여 줍니다: [구글 슬라이드] [전체 순서] [찬양 자리…].
(function(){
'use strict';
const SUPABASE_URL='https://renzehysxirjilvdxacv.supabase.co';
const KEY='sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
const BUCKET='worship-praise';
const MAX_SONGS=20;
const ORDER=window.EkodiWorshipOrder;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));

function readToken(){
  const fromHash=new URLSearchParams(location.hash.replace(/^#/,'')).get('t');
  const fromQuery=new URLSearchParams(location.search).get('t');
  const token=(fromHash||fromQuery||'').trim().toLowerCase();
  // 토큰이 주소창·방문기록·리퍼러에 남지 않도록 query 형식은 hash 로 옮깁니다.
  if(fromQuery&&!fromHash)history.replaceState(null,'',location.pathname+'#t='+token);
  return /^[a-f0-9]{40}$/.test(token)?token:'';
}
let token=readToken();
const PICK=window.EkodiPraisePick; // 고정 주소(토큰 없이 로그인 후 날짜 선택) — pick.js
let dirty=false;
let meeting=null,orderRows=[],slots=[],active='';
// 자리별 곡: {title,note,image_path,file,preview}
const bySlot=new Map();

async function rpc(name,args){
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:KEY,'content-type':'application/json',accept:'application/json'},body:JSON.stringify(args),cache:'no-store'});
  const text=await r.text();let data=null;try{data=text?JSON.parse(text):null}catch{}
  if(!r.ok)throw new Error(friendly(data?.message||('요청 실패 '+r.status)));
  return data;
}
function friendly(code){
  return ({
    invalid_or_expired:'링크가 만료되었거나 새 링크로 바뀌었습니다. 목사님께 새 링크를 받아 주세요.',
    too_many_items:'찬양은 모두 합쳐 최대 '+MAX_SONGS+'곡까지 저장할 수 있습니다.',
    slides_url_must_be_google:'진행순서 링크는 docs.google.com 또는 drive.google.com 주소만 넣을 수 있습니다.',
    image_not_found:'올린 이미지를 찾지 못했습니다. 이미지를 다시 올려 주세요.',
    too_many_submissions:'저장 횟수가 너무 많습니다. 목사님께 새 링크를 받아 주세요.'
  })[code]||code;
}
// 큰 사진은 긴 변 1920px JPEG 로 줄여 올립니다(위치정보 등 EXIF 도 함께 사라짐).
async function toJpeg(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error('JPG·PNG·WEBP 이미지만 올릴 수 있습니다.');
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(res=>canvas.toBlob(res,'image/jpeg',0.88));
  if(!blob)throw new Error('이미지를 처리하지 못했습니다.');
  if(blob.size>5*1024*1024)throw new Error('이미지가 너무 큽니다(5MB 이하).');
  return blob;
}
function randomName(){const a=new Uint8Array(12);crypto.getRandomValues(a);return Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')}
async function upload(blob){
  const path=token+'/'+randomName()+'.jpg';
  const r=await fetch(SUPABASE_URL+'/storage/v1/object/'+BUCKET+'/'+path,{method:'POST',headers:{apikey:KEY,'content-type':'image/jpeg','x-upsert':'false'},body:blob});
  if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(r.status===400||r.status===403?'이미지를 올리지 못했습니다. 링크가 만료되었거나 이미지가 너무 많습니다(링크당 40장).':(d.message||'이미지 업로드 실패 '+r.status))}
  return path;
}

function total(){let n=0;for(const list of bySlot.values())n+=list.filter(s=>s.title||s.image_path||s.file).length;return n}
function setState(text,ok=false){const el=$('saveState');el.textContent=text;el.classList.toggle('ok',ok)}
function slotList(name){if(!bySlot.has(name))bySlot.set(name,[]);return bySlot.get(name)}

// ── 탭 ─────────────────────────────────────────────
function renderTabs(){
  const tabs=[['@slides','구글 슬라이드'],['@order','전체 순서'],...slots.map(s=>[s,s])];
  $('tabs').innerHTML=tabs.map(([id,label])=>{
    const n=id.startsWith('@')?0:slotList(id).filter(s=>s.title||s.image_path||s.file).length;
    const mark=id==='@slides'&&$('slidesUrl').value.trim()?' ✓':n?` <b>${n}</b>`:'';
    return `<button type="button" role="tab" data-tab="${esc(id)}" aria-selected="${id===active}" class="${id===active?'active':''}">${esc(label)}${mark}</button>`;
  }).join('');
}
function show(id){
  saveSlotFromDom();
  active=id;renderTabs();
  // 찬양 자리는 따로 화면을 바꾸지 않고 전체 순서의 그 줄 바로 아래에 펼친다(2026-12-27 소유자 지시).
  $('panelSlides').hidden=id!=='@slides';$('panelOrder').hidden=id==='@slides';
  renderOrder();
  if(!id.startsWith('@')){renderSlot();$('panelSlot').scrollIntoView({block:'nearest'})}
  document.querySelector(`[data-tab="${CSS.escape(id)}"]`)?.scrollIntoView({block:'nearest',inline:'center'});
}
// 펼쳐진 찬양 자리를 다시 누르면 접는다.
function toggle(id,where){
  show(id===active&&!id.startsWith('@')?'@order':id);
  $(where).querySelector(`[data-tab="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)toggle(b.dataset.tab,'tabs')});

// ── 전체 순서 ──────────────────────────────────────
function renderOrder(){
  // 입력칸(panelSlot)은 하나뿐이라, 목록을 다시 그리기 전에 밖으로 빼 두었다가 펼친 줄 아래에 넣는다.
  const panel=$('panelSlot');panel.hidden=true;$('panelOrder').append(panel);
  const extra=slots.filter(k=>!orderRows.some(r=>r.song&&r.name===k)).map(name=>({name,song:true}));
  $('orderList').innerHTML=[...orderRows,...extra].map(r=>{
    if(!r.song)return `<li class="plain"><span>${esc(r.name)}${r.detail?` <small>${esc(r.detail)}</small>`:''}</span><em>${esc(r.who)}</em></li>`;
    const list=slotList(r.name).filter(s=>s.title||s.image_path||s.file);
    const songs=list.length?list.map(s=>`<span class="chip">${esc(s.title||'(제목 없음)')}${s.image_path||s.file?' <i>이미지</i>':''}</span>`).join(''):'<span class="empty">곡 미정</span>';
    const open=r.name===active;
    return `<li class="song-row${open?' open':''}"><button type="button" data-tab="${esc(r.name)}" aria-expanded="${open}" aria-controls="panelSlot"><span><b>${esc(r.name)}</b>${open?'':`<span class="chips">${songs}</span>`}</span><em>${open?'접기 ▴':'펼치기 ▾'}</em></button></li>`;
  }).join('');
  const row=$('orderList').querySelector('.song-row.open');
  if(row){row.append(panel);panel.hidden=false}
}
$('orderList').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)toggle(b.dataset.tab,'orderList')});

// ── 찬양 자리 ──────────────────────────────────────
function renderSlot(){
  $('panelSlot').setAttribute('aria-label',active+' 곡 입력');
  const list=$('songs');list.replaceChildren();
  const items=slotList(active);
  if(!items.length)items.push({title:'',note:'',image_path:null});
  for(const it of items)list.append(songEl(it));
  updateCount();
}
function songEl(it){
  const li=$('songTpl').content.firstElementChild.cloneNode(true);
  li.querySelector('.title').value=it.title||'';li.querySelector('.note').value=it.note||'';
  li.dataset.image=it.image_path||'';li._file=it.file||null;
  if(it.file&&it.preview)showThumb(li,it.preview);
  // 저장된 이미지는 보안상 이 링크로 다시 볼 수 없습니다(목사님만 열람). 있다는 표시만 합니다.
  else if(it.image_path){li.querySelector('.saved-image').hidden=false;li.querySelector('.clear-image').hidden=false}
  return li;
}
function saveSlotFromDom(){
  if(!active||active.startsWith('@'))return;
  bySlot.set(active,[...$('songs').children].map(li=>({title:li.querySelector('.title').value.trim(),note:li.querySelector('.note').value.trim(),image_path:li.dataset.image||null,file:li._file||null,preview:li.querySelector('.thumb').hidden?'':li.querySelector('.thumb').src})));
}
function showThumb(li,url){const img=li.querySelector('.thumb');img.src=url;img.hidden=false;li.querySelector('.clear-image').hidden=false;li.querySelector('.saved-image').hidden=true}
function clearThumb(li){li.querySelector('.saved-image').hidden=true;const img=li.querySelector('.thumb');if(img.src.startsWith('blob:'))URL.revokeObjectURL(img.src);img.removeAttribute('src');img.hidden=true;li.querySelector('.clear-image').hidden=true;li.dataset.image='';li._file=null;li.querySelector('.file-input').value=''}
function updateCount(){saveSlotFromDom();$('addSong').disabled=total()>=MAX_SONGS;renderTabs()}

$('addSong').addEventListener('click',()=>{
  saveSlotFromDom();if(total()>=MAX_SONGS){setState('찬양은 모두 합쳐 최대 '+MAX_SONGS+'곡까지 넣을 수 있습니다.');return}
  const li=songEl({title:'',note:''});$('songs').append(li);updateCount();li.querySelector('.title').focus();
});
$('songs').addEventListener('click',e=>{
  const li=e.target.closest('.song');if(!li)return;
  if(e.target.closest('.remove')){if((li.dataset.image||li.querySelector('.title').value)&&!confirm('이 곡을 목록에서 뺄까요?'))return;clearThumb(li);li.remove();updateCount()}
  else if(e.target.closest('.up')&&li.previousElementSibling){li.previousElementSibling.before(li);saveSlotFromDom()}
  else if(e.target.closest('.down')&&li.nextElementSibling){li.nextElementSibling.after(li);saveSlotFromDom()}
  else if(e.target.closest('.clear-image')){clearThumb(li);updateCount()}
});
$('songs').addEventListener('input',()=>{saveSlotFromDom();renderTabs()});
$('songs').addEventListener('change',e=>{
  const input=e.target.closest('.file-input');if(!input)return;
  const li=input.closest('.song');const file=input.files?.[0];if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)){setState('JPG·PNG·WEBP 이미지만 올릴 수 있습니다.');input.value='';return}
  li._file=file;li.dataset.image='';showThumb(li,URL.createObjectURL(file));
  if(!li.querySelector('.title').value)li.querySelector('.title').value=file.name.replace(/\.[^.]+$/,'').slice(0,120);
  updateCount();
});
$('slidesUrl').addEventListener('input',renderTabs);
$('praiseForm').addEventListener('input',e=>{if(e.target.id!=='dateSelect')dirty=true});
$('songs').addEventListener('click',e=>{if(e.target.closest('.remove,.up,.down,.clear-image'))dirty=true});
// 날짜를 고르면 바로 그 날짜의 순서를 연다(pick.js가 # 뒤 날짜로 다시 불러온다).
$('dateSelect').addEventListener('change',e=>{
  if(dirty&&!confirm('저장하지 않은 내용이 있습니다. 다른 날짜로 갈까요?')){e.target.value=PICK.date;return}
  location.hash='d='+e.target.value;
});

// ── 저장 ───────────────────────────────────────────
$('praiseForm').addEventListener('submit',async e=>{
  e.preventDefault();saveSlotFromDom();
  const slides=$('slidesUrl').value.trim();
  if(slides&&!/^https:\/\/(docs|drive)\.google\.com\//.test(slides)){setState(friendly('slides_url_must_be_google'));show('@slides');$('slidesUrl').focus();return}
  const btn=$('save');btn.disabled=true;
  try{
    // 예배 순서대로 보냅니다(같은 자리 곡이 이어져 '자리: 곡, 곡' 한 줄이 됩니다).
    const order=[...slots,...[...bySlot.keys()].filter(k=>!slots.includes(k))];
    const pending=order.flatMap(k=>slotList(k).filter(s=>s.file));let done=0;
    const items=[];
    for(const k of order){
      for(const s of slotList(k)){
        if(s.file){setState(`이미지 올리는 중… (${++done}/${pending.length})`);s.image_path=await upload(await toJpeg(s.file));s.file=null;s.preview='';}
        if(s.title||s.image_path)items.push({section:k==='기타'?'':k,title:s.title,note:s.note,image_path:s.image_path||null});
      }
    }
    if(!active.startsWith('@'))renderSlot();
    setState('저장하는 중…');
    const res=await rpc('worship_praise_submit',{p_token:token,p_items:items,p_slides_url:slides,p_contributor:$('contributor').value.trim()});
    if(PICK?.direct){
      const done=await PICK.apply(res.songs||'');
      setState(`저장했습니다 (${res.items}곡). ${meeting.site==='mission'?'순서지':'주보와 PPT 화면'}에 반영되었습니다.${done.published?'':' 아직 비공개 자료입니다.'}`,true);
    }else setState(res.songs_applied?`저장했습니다 (${res.items}곡). ${meeting.site==='mission'?'순서지':'주보'} 초안의 찬양 칸에 반영되었습니다. 링크 기한 안에는 언제든 고칠 수 있습니다.`:`저장했습니다 (${res.items}곡). 이미 공개된 자료이거나 초안이 아직 없어, 목사님이 확인 후 반영합니다.`,true);
    const lack=emptyNotice();if(lack){$('saveState').textContent+=lack;$('saveState').classList.remove('ok')}
    dirty=false;renderSlidesLink(slides);renderTabs();
  }catch(err){setState('저장하지 못했습니다: '+err.message)}
  finally{btn.disabled=false}
});

// 곡명 없이 슬라이드 링크만 넣으면 주보에 곡이 나오지 않는다. 비어 있는 자리를 저장 결과에 알려 준다.
function emptySlots(){return slots.filter(k=>k!=='기타'&&!slotList(k).some(s=>s.title))}
function emptyNotice(){const e=emptySlots();return e.length?` 아직 곡명이 없는 순서: ${e.join(', ')}. 곡명을 적어야 ${meeting.site==='mission'?'순서지':'주보'}에 나옵니다.`:''}
function renderSlidesLink(url){const p=$('slidesOpen');const ok=/^https:\/\/(docs|drive)\.google\.com\//.test(url||'');p.hidden=!ok;if(ok)p.querySelector('a').href=url}
function kDate(d){const t=new Date(d+'T00:00:00');return `${t.getFullYear()}년 ${t.getMonth()+1}월 ${t.getDate()}일(${'일월화수목금토'[t.getDay()]})`}

async function init(){
  if(!token&&PICK){token=await PICK.open();if(!token)return}
  if(!token){$('state').innerHTML='<h1>링크를 확인할 수 없습니다</h1><p>목사님께 받은 찬양 입력 링크 전체를 다시 열어 주세요.</p>';return}
  try{meeting=await rpc('worship_praise_get',{p_token:token})}catch(err){$('state').innerHTML='<h1>잠시 연결할 수 없습니다</h1><p>'+esc(err.message)+'</p>';return}
  if(!meeting?.ok){$('state').innerHTML='<h1>사용할 수 없는 링크입니다</h1><p>'+esc(friendly('invalid_or_expired'))+'</p>';return}
  const mission=meeting.site==='mission';
  const org=mission?'에코디선교회':'에코디교회',kind=mission?'토요모임':'주일모임';
  if($('siteName'))$('siteName').textContent=org;
  document.title=`찬양 순서 입력 · ${org} ${kind}`;
  $('meetingTitle').textContent=`${kDate(meeting.service_date)} ${kind} 찬양`;
  $('meetingMeta').textContent=[meeting.title&&('말씀 「'+meeting.title+'」'),meeting.scripture,meeting.published&&!PICK?.direct?'이미 공개된 자료입니다(저장은 되지만 목사님 확인 후 반영)':''].filter(Boolean).join(' · ');
  $('contributor').value=PICK?.name||meeting.contributor_name||'';
  $('slidesUrl').value=meeting.slides_url||'';renderSlidesLink(meeting.slides_url);
  const order=await ORDER.worshipOrder(meeting.service_type,meeting.service_date);
  orderRows=order.rows;slots=orderRows.filter(r=>r.song).map(r=>r.name);
  // 이미 받은 찬양이 있으면 그것을, 없으면 순서지 초안의 찬양 칸(고정 찬송 등)을 그대로 불러옵니다.
  const items=ORDER.withFixed(PICK?.direct?PICK.items(meeting):Array.isArray(meeting.items)&&meeting.items.length?meeting.items:ORDER.parseSongs(meeting.songs),meeting.service_type);
  for(const it of items){const sec=slots.includes(it.section)?it.section:(it.section||'기타');slotList(sec).push({title:it.title||'',note:it.note||'',image_path:it.image_path||null})}
  for(const k of bySlot.keys())if(!slots.includes(k))slots.push(k);
  if(meeting.submitted_at)setState('마지막 저장: '+new Date(meeting.submitted_at).toLocaleString('ko-KR'),true);
  $('state').hidden=true;$('praiseForm').hidden=false;
  if(PICK?.direct){
    // 날짜는 선택박스에 있으므로 제목에는 되풀이하지 않는다.
    $('meetingTitle').textContent=kind+' 찬양';
    $('dateSelect').replaceChildren(...PICK.choices.map(c=>new Option(c.label,c.date,false,c.date===PICK.date)));
    $('dateSelect').hidden=false;$('praiseForm').classList.add('is-direct');
    if(PICK.team){$('teamCard').append(PICK.team);$('teamCard').hidden=false}
  }
  // 고정 주소에서는 바로 반영되므로 '확인 뒤 공개' 안내를, 관리자와 이름이 등록된 담당자에게는 이름 칸도 숨긴다.
  if(PICK?.direct)document.querySelectorAll(PICK.admin||PICK.name?'.intro .hint,.intro label':'.intro .hint').forEach(n=>{n.hidden=true});
  show(PICK?.direct?'@order':slots[0]||'@slides');
}
void init();
})();
