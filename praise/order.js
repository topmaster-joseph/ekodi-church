// 예배 순서와 찬양 자리 (EKODI-PRAISE-ORDER-002, 2026-12-15)
// 준비실과 찬양 담당자 화면이 같은 순서를 씁니다.
// - 주일모임: 그 주일의 worship/<날짜>/materials.json order 가 있으면 그것을, 없으면 기본 순서.
// - 토요모임: 정해진 순서가 아직 등록되지 않아 기본 순서를 씁니다(확인필요 · 바꾸려면 DEFAULT_ORDER.saturday).
// 찬양 자리 = 이름에 '찬양' 또는 '찬송'이 들어간 순서. 저장되는 찬양 칸 텍스트는 '자리: 곡, 곡' 줄입니다.
(function(root){
'use strict';
const DEFAULT_ORDER={
  sunday:[['경배찬양','다같이'],['예배부름','인도자'],['입례찬송','다같이'],['공동고백','다같이'],['회개찬송','다같이'],['대표기도','맡은이'],['말씀봉독','다같이'],['말씀찬송','다같이'],['말씀선포','설교자'],['말씀기도','다같이'],['결단찬송','다같이'],['교회소식','인도자'],['파송찬송','다같이'],['주기도문','다같이']],
  saturday:[['여는찬양','다같이'],['말씀 읽기','다같이'],['하브루타 나눔','다같이'],['결단찬양','다같이'],['마침기도','인도자']]
};
// 주일모임에서 매주 같은 곡(2026-12-27 소유자 지시). 비어 있는 자리에만 넣고, 그 주에 적은 곡은 바꾸지 않는다.
// 저장되는 자료는 데이터베이스가 같은 곡으로 채운다(ekodi-platform: church_worship_fixed_songs). 곡을 바꾸면 두 곳을 함께 고친다.
const FIXED_SONGS={sunday:{'입례찬송':'예수 우리 왕이여','회개찬송':'나 주님의 기쁨되기 원하네','결단찬송':'나의 갈 길 다 가도록'}};
function withFixed(items,serviceType){
  const out=(items||[]).filter(i=>!/확인\s*필요/.test(i.title||''));
  for(const [section,title] of Object.entries(FIXED_SONGS[serviceType]||{}))
    if(!out.some(i=>[section,section.replace(/찬송$/,'찬양')].includes(i.section)&&(String(i.title||'').trim()||i.image_path)))out.push({section,title});
  return out;
}
const isSong=name=>/찬양|찬송/.test(name);
// '예배부름 *' → '예배부름', '말씀봉독 — 요한일서 2:12–17' → name '말씀봉독', detail '요한일서 2:12–17'
function normalize(rows){
  return (rows||[]).map(r=>{
    const raw=String(Array.isArray(r)?r[0]:r?.name||'').replace(/\s*\*\s*$/,'').trim();
    const [name,...rest]=raw.split(/\s+[—–-]\s+/);
    return {name:name.trim(),detail:rest.join(' — ').trim(),who:String(Array.isArray(r)?r[1]||'':r?.who||'').trim(),song:isSong(name)};
  }).filter(r=>r.name);
}
async function worshipOrder(serviceType,date,fetcher=root.fetch?.bind(root)){
  if(serviceType==='sunday'&&/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))&&fetcher){
    try{
      const r=await fetcher('/ekodichurch/worship/'+date+'/materials.json',{cache:'no-store'});
      if(r.ok&&/json/.test(r.headers?.get?.('content-type')||'json')){
        const m=await r.json();
        if(m?.date===date&&Array.isArray(m.order)&&m.order.length)return {source:'materials',rows:normalize(m.order)};
      }
    }catch{}
  }
  return {source:'default',rows:normalize(DEFAULT_ORDER[serviceType]||DEFAULT_ORDER.sunday)};
}
// '경배찬양: 시선, 행군나팔소리에' 줄 → [{section,title}]
function parseSongs(text){
  const out=[];
  for(const line of String(text||'').split(/\r?\n/)){
    const s=line.trim();if(!s)continue;
    const m=s.match(/^([^:：]{1,20})[:：]\s*(.*)$/);
    if(m&&isSong(m[1])){for(const t of m[2].split(/\s*,\s*/))if(t.trim())out.push({section:m[1].trim(),title:t.trim()})}
    else out.push({section:'',title:s});
  }
  return out;
}
// 순서에 맞춰 같은 자리끼리 한 줄로 모읍니다(순서에 없는 자리는 뒤에, 자리 없는 곡은 맨 뒤).
function songsText(items,orderRows){
  const slots=(orderRows||[]).filter(r=>r.song).map(r=>r.name);
  const groups=new Map();
  for(const it of items||[]){const t=String(it.title||'').trim();if(!t)continue;const sec=String(it.section||'').trim();if(!groups.has(sec))groups.set(sec,[]);groups.get(sec).push(t)}
  const keys=[...slots.filter(s=>groups.has(s)),...[...groups.keys()].filter(k=>k&&!slots.includes(k)),...(groups.has('')?['']:[])];
  return keys.flatMap(k=>k?[k+': '+groups.get(k).join(', ')]:groups.get(k)).join('\n');
}
const api={DEFAULT_ORDER,FIXED_SONGS,withFixed,normalize,worshipOrder,parseSongs,songsText,isSong};
root.EkodiWorshipOrder=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
