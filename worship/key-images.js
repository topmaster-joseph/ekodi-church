// EKODI 핵심 이미지 표시 (WORSHIP-KEY-IMAGES-001, 2027-01-01 소유자 지시)
// 나눔원고·설교원고의 정해진 단락 다음에 그 모임의 핵심 이미지를 넣는다. 등록은 worship/key-images/manifest.json.
// 원고 글(DB·Google 원본)과 따로 두므로 원고를 다시 읽거나 고쳐도 이미지가 남는다. 못 읽으면 글만 보인다.
(function(root){
'use strict';
const URL_='/ekodichurch/worship/key-images/manifest.json';
const SRC=/^\/ekodichurch\/worship\/key-images\/\d{4}-\d{2}-\d{2}-(saturday|sunday)-\d\.png$/;
const norm=v=>String(v??'').replace(/\s+/g,' ').trim();
const ref=v=>norm(v).replace(/[–—]/g,'-').replace(/\(.*?\)/g,'').trim();
let pending=null;
function load(){return pending||(pending=fetch(URL_,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('manifest_'+r.status);return r.json()}).catch(e=>{pending=null;throw e}))}
// 본문이 바뀐 모임에는 옛 본문의 그림을 붙이지 않는다.
function pick(manifest,date,service,passage){
  const m=manifest?.meetings?.[date+'-'+service];
  if(!m||(passage&&ref(passage)!==ref(m.passage)))return [];
  return (m.images||[]).filter(x=>SRC.test(x?.src||'')&&norm(x.alt));
}
// 제목이 맞는 단락이 없으면 본문 요약 단락, 그것도 없으면 첫 단락 다음.
function target(titles,after){
  let i=titles.findIndex(t=>norm(t).startsWith(norm(after)));
  if(i<0)i=titles.findIndex(t=>/^본문( 내용)? 요약/.test(norm(t)));
  return i<0?0:i;
}
function figure(doc,x){
  const f=doc.createElement('figure');f.className='ekodi-key-image';f.style.cssText='margin:16px 0 22px;padding:0;break-inside:avoid';
  const img=doc.createElement('img');img.src=x.src;img.alt=x.alt;img.width=1280;img.height=720;img.style.cssText='display:block;width:100%;height:auto;border-radius:10px';
  f.append(img);
  if(norm(x.caption)){const c=doc.createElement('figcaption');c.textContent=x.caption;c.style.cssText='margin-top:8px;text-align:center;font-size:13px;line-height:1.5;color:#5b6660;word-break:keep-all';f.append(c)}
  return f;
}
async function place(box,heading,{date,service,passage}={}){
  if(!box||!date)return 0;
  const images=pick(await load(),date,service,passage);
  box.querySelectorAll('.ekodi-key-image').forEach(n=>n.remove());
  const heads=[...box.querySelectorAll(heading)];if(!heads.length)return 0;
  const titles=heads.map(h=>h.textContent);
  for(const x of images){
    let at=heads[target(titles,x.after)];
    while(at.nextElementSibling&&!at.nextElementSibling.matches(heading))at=at.nextElementSibling;
    at.after(figure(box.ownerDocument,x));
  }
  return images.length;
}
const api={load,pick,target,place};
root.EkodiKeyImages=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
