// 찬양 담당자 전용 입력 화면 (EKODI-PRAISE-COLLAB-001, 2026-12-14)
// 모임준비실이 발급한 링크(#t=토큰)로만 열립니다. 계정이 필요 없고, 저장은 데이터베이스 함수
// worship_praise_submit 이 토큰·기한·형식을 검사합니다. 공개는 목사님이 모임준비실에서 합니다.
(function(){
'use strict';
const SUPABASE_URL='https://renzehysxirjilvdxacv.supabase.co';
const KEY='sb_publishable_0QjB0WzZbjrd-FJ5D5cR7A_xUkXyOY_';
const BUCKET='worship-praise';
const MAX_SONGS=20;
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
const token=readToken();
let meeting=null;

async function rpc(name,args){
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:KEY,'content-type':'application/json',accept:'application/json'},body:JSON.stringify(args),cache:'no-store'});
  const text=await r.text();let data=null;try{data=text?JSON.parse(text):null}catch{}
  if(!r.ok)throw new Error(friendly(data?.message||('요청 실패 '+r.status)));
  return data;
}
function friendly(code){
  return ({
    invalid_or_expired:'링크가 만료되었거나 새 링크로 바뀌었습니다. 목사님께 새 링크를 받아 주세요.',
    too_many_items:'찬양은 최대 '+MAX_SONGS+'곡까지 저장할 수 있습니다.',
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

function addSong(item={}){
  const list=$('songs');
  if(list.children.length>=MAX_SONGS){setState('찬양은 최대 '+MAX_SONGS+'곡까지 넣을 수 있습니다.');return null}
  const li=$('songTpl').content.firstElementChild.cloneNode(true);
  li.querySelector('.sec').value=item.section||'';
  li.querySelector('.title').value=item.title||'';
  li.querySelector('.note').value=item.note||'';
  li.dataset.image=item.image_path||'';
  // 저장된 이미지는 보안상 이 링크로 다시 볼 수 없습니다(목사님만 열람). 있다는 표시만 합니다.
  if(item.image_path){li.querySelector('.saved-image').hidden=false;li.querySelector('.clear-image').hidden=false}
  list.append(li);updateCount();return li;
}
function showThumb(li,url){const img=li.querySelector('.thumb');img.src=url;img.hidden=false;li.querySelector('.clear-image').hidden=false}
function clearThumb(li){li.querySelector('.saved-image').hidden=true;const img=li.querySelector('.thumb');if(img.src.startsWith('blob:'))URL.revokeObjectURL(img.src);img.removeAttribute('src');img.hidden=true;li.querySelector('.clear-image').hidden=true;li.dataset.image='';li._file=null;li.querySelector('.file-input').value=''}
function updateCount(){const n=$('songs').children.length;$('count').textContent=n?n+'곡':'';$('addSong').disabled=n>=MAX_SONGS}
function setState(text,ok=false){const el=$('saveState');el.textContent=text;el.classList.toggle('ok',ok)}

$('addSong').addEventListener('click',()=>{const li=addSong();li?.querySelector('.title').focus()});
$('songs').addEventListener('click',e=>{
  const li=e.target.closest('.song');if(!li)return;
  if(e.target.closest('.remove')){if(li.dataset.image||li.querySelector('.title').value){if(!confirm('이 곡을 목록에서 뺄까요?'))return}clearThumb(li);li.remove();updateCount()}
  else if(e.target.closest('.up')&&li.previousElementSibling)li.previousElementSibling.before(li);
  else if(e.target.closest('.down')&&li.nextElementSibling)li.nextElementSibling.after(li);
  else if(e.target.closest('.clear-image'))clearThumb(li);
});
$('songs').addEventListener('change',e=>{
  const input=e.target.closest('.file-input');if(!input)return;
  const li=input.closest('.song');const file=input.files?.[0];if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)){setState('JPG·PNG·WEBP 이미지만 올릴 수 있습니다.');input.value='';return}
  li._file=file;li.dataset.image='';li.querySelector('.saved-image').hidden=true;showThumb(li,URL.createObjectURL(file));
  if(!li.querySelector('.title').value)li.querySelector('.title').value=file.name.replace(/\.[^.]+$/,'').slice(0,120);
});

$('praiseForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const slides=$('slidesUrl').value.trim();
  if(slides&&!/^https:\/\/(docs|drive)\.google\.com\//.test(slides)){setState(friendly('slides_url_must_be_google'));$('slidesUrl').focus();return}
  const rows=[...$('songs').children];
  const btn=$('save');btn.disabled=true;
  try{
    const items=[];
    for(const [i,li] of rows.entries()){
      if(li._file){setState(`이미지 올리는 중… (${i+1}/${rows.length})`);li.dataset.image=await upload(await toJpeg(li._file));li._file=null}
      const item={section:li.querySelector('.sec').value.trim(),title:li.querySelector('.title').value.trim(),note:li.querySelector('.note').value.trim(),image_path:li.dataset.image||null};
      if(item.title||item.image_path)items.push(item);
    }
    setState('저장하는 중…');
    const res=await rpc('worship_praise_submit',{p_token:token,p_items:items,p_slides_url:slides,p_contributor:$('contributor').value.trim()});
    setState(res.songs_applied?`저장했습니다 (${res.items}곡). 순서지 초안에 찬양 순서가 반영되었습니다. 링크 기한 안에는 언제든 고칠 수 있습니다.`:`저장했습니다 (${res.items}곡). 이미 공개된 순서지이거나 초안이 아직 없어, 목사님이 확인 후 반영합니다.`,true);
    renderSlidesLink(slides);
  }catch(err){setState('저장하지 못했습니다: '+err.message)}
  finally{btn.disabled=false}
});

function renderSlidesLink(url){const p=$('slidesOpen');const ok=/^https:\/\/(docs|drive)\.google\.com\//.test(url||'');p.hidden=!ok;if(ok)p.querySelector('a').href=url}
function kDate(d){const t=new Date(d+'T00:00:00');return `${t.getFullYear()}년 ${t.getMonth()+1}월 ${t.getDate()}일(${'일월화수목금토'[t.getDay()]})`}

async function init(){
  if(!token){$('state').innerHTML='<h1>링크를 확인할 수 없습니다</h1><p>목사님께 받은 찬양 입력 링크 전체를 다시 열어 주세요.</p>';return}
  try{meeting=await rpc('worship_praise_get',{p_token:token})}catch(err){$('state').innerHTML='<h1>잠시 연결할 수 없습니다</h1><p>'+esc(err.message)+'</p>';return}
  if(!meeting?.ok){$('state').innerHTML='<h1>사용할 수 없는 링크입니다</h1><p>'+esc(friendly('invalid_or_expired'))+'</p>';return}
  const mission=meeting.site==='mission';
  const org=mission?'에코디선교회':'에코디교회';
  $('siteName').textContent=org;
  document.title=`찬양 순서 입력 · ${org} ${mission?'토요모임':'주일모임'}`;
  $('meetingTitle').textContent=`${kDate(meeting.service_date)} ${mission?'토요모임':'주일모임'} 찬양`;
  $('meetingMeta').textContent=[meeting.title&&('말씀 「'+meeting.title+'」'),meeting.scripture,meeting.published?'이미 공개된 순서지입니다(저장은 되지만 목사님 확인 후 반영)':''].filter(Boolean).join(' · ');
  $('contributor').value=meeting.contributor_name||'';
  $('slidesUrl').value=meeting.slides_url||'';renderSlidesLink(meeting.slides_url);
  const items=Array.isArray(meeting.items)?meeting.items:[];
  if(items.length)items.forEach(addSong);else ['경배찬양','경배찬양','헌신찬양'].forEach(s=>addSong({section:s}));
  if(meeting.submitted_at)setState('마지막 저장: '+new Date(meeting.submitted_at).toLocaleString('ko-KR'),true);
  $('state').hidden=true;$('praiseForm').hidden=false;
}
void init();
})();
