// 에코디선교회 토요모임 자동셋팅·검토 (MISSION-SATURDAY-AUTOSETUP-001, 2026-12-26 소유자 지시)
// - 자동셋팅: 비공개 초안의 빈 칸만 채웁니다. 본문·제목은 승인된 공통본문만 쓰고, 사람이 쓴 내용은 덮어쓰지 않습니다.
// - 검토: 항목마다 완료 / 확인필요 / 없음. 「확인」을 누른 뒤 내용이 바뀌면 다시 확인필요가 됩니다.
// - 이 화면은 공개하지 않습니다. 준비실의 '검토 완료 · 공개'로 미리 열거나, 당일 시작 1시간 전에 데이터베이스 예약이 엽니다(MISSION-SATURDAY-AUTO-PUBLISH-001).
// 화면·저장은 app.js가 맡고, 이 파일은 계산만 합니다(검토 기록은 기존 bulletin 칸의 _setup).
(function(root){
'use strict';
const KEYS=[['scripture','본문'],['title','말씀 제목'],['preacher','말씀나눔'],['service_time','모임 시간'],['songs','찬양'],['sermon','나눔원고'],['prayer','마침기도'],['notice','안내']];
const SLOTS=['여는찬양','결단찬양'];
const text=v=>String(v??'').trim();
const NEEDS=/확인\s*필요/;
// 자동으로 만든 안내문만 새로 씁니다. 사람이 고친 안내문은 이 문구가 없어 그대로 남습니다.
const AUTO_NOTICE=/순서지 초안입니다/;
const hasSermon=s=>Array.isArray(s?.sections)&&s.sections.some(x=>text(x?.title)||(x?.paras||[]).some(text));
const valueText=(row,key)=>key==='sermon'?(hasSermon(row?.sermon)?JSON.stringify(row.sermon.sections.map(x=>[text(x?.title),(x?.paras||[]).map(text)])):''):text(row?.[key]);
function fingerprint(value){let h=5381;const s=String(value);for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return s.length.toString(36)+'-'+h.toString(36)}
function dayLabel(date){const [,m,d]=String(date).split('-').map(Number);return m+'월 '+d+'일(토)'}
function timeLabel(value){const v=text(value);const m=v.match(/^(\d{1,2}):(\d{2})/);if(!m)return v.replace(/^토요일\s*/,'')||'오전 11시';const h=Number(m[1]);return (h<12?'오전 ':'오후 ')+(h%12||12)+'시'+(m[2]==='00'?'':' '+Number(m[2])+'분')}
function noticeFor(date,row){
  const verse=row.scripture?`이번 주 공통본문: ${row.scripture}${row.title?' 「'+row.title+'」':''}.`:'이번 주 공통본문: 확인필요.';
  return `${dayLabel(date)} ${timeLabel(row.service_time)} 에코디선교회 토요모임. ${verse} 본문 읽기 → 핵심 문장 → 하브루타 나눔 → 이번 주 한 가지 실천으로 함께합니다.`;
}
// 공통본문별 나눔 자료(2026-12-28 소유자 지시: 빈칸을 자동으로 채운다). 본문 요약은 원문 인용이 아니다.
const NOTES={
 "열왕기상 1:11-21": {
  "summary": [
   "아도니야가 스스로 왕이 되려고 잔치를 벌였지만, 늙은 다윗은 그 일을 모르고 있었습니다. 선지자 나단은 밧세바를 찾아가 그 사실을 알리고, 다윗이 솔로몬을 두고 한 맹세를 왕에게 다시 말하도록 권합니다.",
   "밧세바는 왕 앞에 나아가 하나님 여호와의 이름으로 한 맹세를 일깨웁니다. 온 이스라엘이 왕의 말을 기다리고 있으며, 이대로 두면 자신과 아들의 목숨이 위태롭다고 숨김없이 아룁니다."
  ],
  "key": "상황이 약속과 다르게 흘러갈 때, 침묵하지 않고 이미 주신 약속의 말씀을 붙들고 왕이신 하나님 앞에 나아갑니다."
 },
 "열왕기상 2:28-35": {
  "summary": [
   "아도니야를 따랐던 요압은 소문을 듣고 여호와의 장막으로 도망하여 제단 뿔을 잡습니다. 그러나 솔로몬은 요압이 까닭 없이 아브넬과 아마사의 피를 흘린 죄를 물어 그를 처형하게 합니다.",
   "오래 묻혀 있던 죄가 드러나고, 브나야가 요압을 대신하여 군대장관이 되며 사독이 아비아달을 대신합니다. 본문은 거룩한 자리를 붙잡는 일이 죄의 책임을 없애 주지는 않는다는 것을 무겁게 보여 줍니다."
  ],
  "key": "거룩한 자리를 붙잡는 것만으로 죄가 가려지지 않습니다. 숨기지 않고 하나님 앞에 죄를 인정하며, 우리 죄를 대신 지신 예수 그리스도께 나아갑니다."
 },
 "열왕기상 5:1-6": {
  "summary": [
   "다윗을 사랑했던 두로 왕 히람이 솔로몬에게 신하들을 보냅니다. 솔로몬은 아버지 다윗이 전쟁 때문에 성전을 짓지 못했으나, 이제 하나님이 사방에 태평을 주셨다고 전합니다.",
   "솔로몬은 하나님이 다윗에게 하신 말씀대로 여호와의 이름을 위한 성전을 건축하려 한다고 밝히고, 레바논의 백향목과 벌목에 뛰어난 시돈 사람들의 도움을 청합니다."
  ],
  "key": "하나님이 주신 평안은 쉬어 가는 끝이 아니라, 맡기신 일을 이웃과 함께 시작하라는 부르심입니다."
 },
 "열왕기상 7:27-39": {
  "summary": [
   "성전에서 쓸 놋 받침 열 개와 물두멍 열 개를 만드는 장면입니다. 받침마다 바퀴를 달고 사자와 소와 그룹을 새겼으며, 열 개를 모두 같은 법과 크기와 모양으로 만들었습니다.",
   "물두멍은 받침 위에 하나씩 놓여 성전 오른쪽과 왼쪽에 다섯씩 자리합니다. 역대하 4장 6절은 이 물두멍이 번제에 쓰는 것을 씻기 위한 것이었다고 알려 줍니다."
  ],
  "key": "하나님은 예배의 자리 곁에 씻음의 자리를 마련하게 하셨습니다. 우리도 날마다 깨끗하게 하시는 은혜를 힘입어 하나님께 나아갑니다."
 },
 "열왕기상 8:54-61": {
  "summary": [
   "솔로몬은 무릎 꿇고 드리던 기도를 마치고 일어나 온 회중을 축복합니다. 하나님이 모세를 통해 약속하신 선한 말씀이 하나도 이루어지지 않은 것이 없다고 찬송합니다.",
   "이어 하나님이 우리와 함께 계시고 우리 마음을 하나님께로 향하게 하셔서 그 길로 행하게 해 주시기를 구합니다. 그 목적은 세상 만민이 여호와만이 하나님이심을 아는 것입니다."
  ],
  "key": "약속을 하나도 빠짐없이 이루신 하나님을 기억하며, 우리 마음을 그분께로 향하게 해 달라고 구합니다."
 }
};
// 준비된 자료가 없는 본문은 지어내지 않고, 그대로 공개되어도 모임을 진행할 수 있는 안내로 채운다.
const noteFor=passage=>NOTES[text(passage)]||{summary:['본문을 한 절씩 돌아가며 천천히 읽습니다. 읽은 뒤 누가 무엇을 했고 하나님이 무엇을 하셨는지 각자 한 문장으로 말해 봅니다.'],key:'오늘 본문에서 함께 붙들 한 문장을 골라 다 같이 소리 내어 읽습니다.'};
function sermonFor(date,row){
  const note=noteFor(row.scripture);
  const [y,m,d]=String(date).split('-').map(Number);
  return {sub:`${y}년 ${m}월 ${d}일(토) · 에코디선교회 토요모임 · 하브루타 나눔원고 초안`,
    meta:['공통본문: '+row.scripture,'말씀 제목: '+(row.title||'확인필요'),'말씀나눔: '+(row.preacher||'확인필요')],
    sections:[
      {title:'본문 요약(원문 인용 아님)',paras:[...note.summary]},
      {title:'핵심 문장',paras:[note.key]},
      {title:'하브루타 질문',paras:['본문에서 가장 마음에 머무는 단어나 장면은 무엇인가요? 짝과 한 가지씩 나눠 봅시다.','이 본문은 하나님이 어떤 분이심을 보여 주나요? 본문 어디에서 그것을 볼 수 있나요?',`${row.title?'「'+row.title+'」라는 제목이':'오늘 말씀이'} 지금 나의 삶과 관계에 던지는 질문은 무엇인가요?`,'이번 주에 말씀대로 해 볼 수 있는 가장 작은 한 걸음은 무엇인가요?']},
      {title:'이번 주 한 가지 실천',paras:['나눔에서 정한 한 걸음을 짝에게 말하고, 다음 모임에서 어떻게 되었는지 서로 묻습니다.']}
    ]};
}
function prayerFor(row){return `하나님 아버지, 오늘 ${row.title?'「'+row.title+'」 ':''}말씀을 함께 읽고 나누게 하시니 감사합니다. 들은 말씀을 마음에만 두지 않고 이번 주 삶으로 살아내게 하소서. 예수 그리스도의 이름으로 기도합니다. 아멘.`}
// 빈 칸만 채운 변경분. 바뀔 것이 없으면 null.
function plan(row,{date,common={},preacher='',praiseText=''}={}){
  if(!row||row.is_published===true)return null;
  const next={...row},patch={};
  const put=(key,value)=>{if(value&&!valueText(next,key)){next[key]=value;patch[key]=value}};
  const free=!text(row.scripture)||text(row.scripture)===common.passage;
  put('scripture',common.passage);
  if(free)put('title',common.title); // 본문을 따로 정한 모임에는 공통본문 제목을 붙이지 않습니다.
  put('preacher',preacher);
  put('service_time','토요일 오전 11시');
  put('songs',text(praiseText));
  if(text(next.scripture)){put('sermon',sermonFor(date,next));put('prayer',prayerFor(next))}
  if(!text(row.notice)||AUTO_NOTICE.test(row.notice)||(/이번 주 공통본문: 확인필요\./.test(row.notice)&&text(next.scripture))){
    const notice=noticeFor(date,next);if(notice!==text(row.notice))patch.notice=next.notice=notice;
  }
  return Object.keys(patch).length?patch:null;
}
function setupOf(row){const s=row?.bulletin?._setup;return s&&typeof s==='object'?s:{}}
function withSetup(row,change){const b=row?.bulletin&&typeof row.bulletin==='object'?row.bulletin:{};return {...b,_setup:{...setupOf(row),...change}}}
// 화면을 열 때 한 번만 저절로 채웁니다. 나중에 공통본문이 승인되면 한 번 더 채웁니다.
function shouldAuto(row,common={}){return Boolean(row)&&row.is_published!==true&&(!setupOf(row).at||(!text(row.scripture)&&Boolean(common.passage)))}
function review(row,common={}){
  const seen=setupOf(row).reviewed||{};
  return KEYS.map(([key,label])=>{
    const value=valueText(row,key);
    const item=(state,note='')=>({key,label,state,note,value:key==='sermon'?(value?row.sermon.sections.length+'개 단락':''):value});
    if(!value)return item('none');
    if(NEEDS.test(value))return item('check','「확인필요」 문구가 남아 있습니다');
    if(seen[key]===fingerprint(value))return item('done');
    if(key==='songs'){const lack=SLOTS.filter(s=>!new RegExp('^\\s*'+s+'\\s*[:：]\\s*\\S','m').test(value));if(lack.length)return item('check',lack.join('·')+' 곡이 없습니다')}
    if(key==='notice'&&/초안입니다/.test(value))return item('check','초안 문구가 남아 있습니다');
    if(row.is_published===true)return item('done');
    if(key==='scripture')return common.passage===value?item('done','승인 공통본문'):item('check',common.passage?'공통본문('+common.passage+')과 다릅니다':'승인된 공통본문이 없습니다');
    if(key==='title')return common.title&&common.title===value&&common.passage===text(row.scripture)?item('done','승인 공통본문 제목'):item('check','제목을 확인해 주세요');
    if(key==='preacher'||key==='service_time')return item('done');
    return item('check','내용을 읽고 확인해 주세요');
  });
}
function markReviewed(row,key){const value=valueText(row,key);if(!value||NEEDS.test(value))return null;return withSetup(row,{reviewed:{...(setupOf(row).reviewed||{}),[key]:fingerprint(value)}})}
// 당일 시작 1시간 전 자동 공개 시각(한국시간 분). 데이터베이스의 church_worship_start_minutes와 같은 규칙입니다.
function autoOpenMinutes(value){
  const t=text(value),m=t.match(/(\d{1,2})\s*(?::|시)\s*(\d{1,2})?/);let at=660;
  if(m&&Number(m[1])<24&&Number(m[2]||0)<60){let h=Number(m[1]);if(/오후/.test(t)&&h<12)h+=12;if(/오전/.test(t)&&h===12)h=0;at=h*60+Number(m[2]||0)}
  return Math.max(0,at-60);
}
// 그 시각이 지났거나 이미 공개되었으면 빈 문자열.
function autoOpenNote(row,date,now=Date.now()){
  if(!row||row.is_published===true)return '';
  const at=autoOpenMinutes(row.service_time);
  if(now>=Date.parse(date+'T00:00:00+09:00')+at*60000)return '';
  const [,m,d]=String(date).split('-').map(Number),h=Math.floor(at/60);
  return `공개하지 않아도 ${m}/${d}(토) ${h<12?'오전':'오후'} ${(h+11)%12+1}:${String(at%60).padStart(2,'0')}에 자동으로 공개됩니다. 그 전에 언제든 미리 공개할 수 있습니다.`;
}
// 나눔원고 편집: '# 제목' 줄 아래에 한 줄에 한 문단.
function sermonToText(sermon){return (sermon?.sections||[]).map(x=>['# '+text(x?.title),...(x?.paras||[]).map(text).filter(Boolean)].join('\n')).join('\n\n')}
function textToSermon(value,base){
  const sections=[];
  for(const raw of String(value||'').split(/\r?\n/)){const line=raw.trim();if(!line)continue;
    const h=line.match(/^#+\s*(.*)$/);if(h){sections.push({title:h[1].trim(),paras:[]});continue}
    if(!sections.length)sections.push({title:'나눔',paras:[]});sections[sections.length-1].paras.push(line)}
  return sections.length?{...(base&&typeof base==='object'?base:{}),sections}:null;
}
const api={KEYS,plan,review,shouldAuto,withSetup,markReviewed,sermonToText,textToSermon,fingerprint,noticeFor,autoOpenNote};
root.EkodiSaturdaySetup=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
