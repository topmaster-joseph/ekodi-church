(()=>{
'use strict';
if(window.__EKODI_CHURCH_SHELL_I18N_BOOTED)return;
window.__EKODI_CHURCH_SHELL_I18N_BOOTED=true;

const MAP=Object.freeze({
  '♫ MR 재생':{en:'♫ Play MR','zh-CN':'♫ 播放 MR',ja:'♫ MR 再生'},
  'MR 재생':{en:'Play MR','zh-CN':'播放 MR',ja:'MR 再生'},
  '♫ MR 일시정지':{en:'♫ Pause MR','zh-CN':'♫ 暂停 MR',ja:'♫ MR 一時停止'},
  'MR 일시정지':{en:'Pause MR','zh-CN':'暂停 MR',ja:'MR 一時停止'},
  '♫ MR 정지':{en:'♫ Stop MR','zh-CN':'♫ 停止 MR',ja:'♫ MR 停止'},
  'MR 정지':{en:'Stop MR','zh-CN':'停止 MR',ja:'MR 停止'},
  'MR 끄기':{en:'Turn off MR','zh-CN':'关闭 MR',ja:'MR をオフ'},
  'MR 켜기':{en:'Turn on MR','zh-CN':'开启 MR',ja:'MR をオン'}
});
// CHURCH-LANG-KO-EN-001 (2026-12-19 소유자 지시): 언어 전환은 KO·EN 두 버튼만, 다른 언어는 생략한다.
const LANGUAGES=Object.freeze([['ko-KR','KO','한국어'],['en','EN','English']]);
const LANGUAGE_VALUES=new Set(LANGUAGES.map(([value])=>value));
const states=new WeakMap();
let scheduled=false;

function normalizeLocale(value){
  const raw=String(value||'').trim();
  if(raw==='ko'||raw.startsWith('ko-'))return'ko-KR';
  if(raw==='en'||raw.startsWith('en-'))return'en';
  if(raw==='zh'||raw.startsWith('zh-'))return'zh-CN';
  if(raw==='ja'||raw.startsWith('ja-'))return'ja';
  if(raw==='my'||raw.startsWith('my-'))return'my';
  if(raw==='kac'||raw.startsWith('kac-'))return'kac';
  if(raw==='vi'||raw.startsWith('vi-'))return'vi';
  if(raw==='mn'||raw.startsWith('mn-'))return'mn';
  if(raw==='id'||raw.startsWith('id-'))return'id';
  return'ko-KR';
}
function locale(){
  const query=new URLSearchParams(location.search).get('lang');
  return normalizeLocale(query||window.EKODIUserLanguage?.getLocale?.()||window.EKODIChurchI18n?.getLocale?.()||document.documentElement.dataset.ekodiLocale||document.documentElement.lang||'ko-KR');
}
function translated(source){
  const lang=locale();
  if(lang==='ko-KR')return source;
  return MAP[source]?.[lang]||source;
}
// The single KO·EN switch lives in the church account header (church-account-header.js, CHURCH-HEADER-SIMPLIFY-001).
// This shell only retires the old multi-language select so no other language is offered.
function ensureLanguageControl(){
  // No select is created any more: other languages are not offered (KO·EN buttons are in the account header).
}
function stateFor(node,value){
  let state=states.get(node);
  if(!state){state={source:value,last:value};states.set(node,state);}
  else if(value!==state.last){state.source=value;state.last=value;}
  return state;
}
function translateText(node){
  if(!node?.parentElement)return;
  const current=String(node.nodeValue||'');
  const state=stateFor(node,current);
  const trimmed=state.source.trim();
  if(!MAP[trimmed])return;
  const lead=state.source.match(/^\s*/)?.[0]||'';
  const tail=state.source.match(/\s*$/)?.[0]||'';
  const next=`${lead}${translated(trimmed)}${tail}`;
  if(node.nodeValue!==next)node.nodeValue=next;
  state.last=next;
}
function run(){
  scheduled=false;
  ensureLanguageControl();
  const root=document.body||document.documentElement;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode()))translateText(node);
  root.querySelectorAll?.('[aria-label],[title]').forEach(node=>{
    const aria=node.getAttribute('aria-label');
    const title=node.getAttribute('title');
    if(aria&&MAP[aria.trim()])node.setAttribute('aria-label',translated(aria.trim()));
    if(title&&MAP[title.trim()])node.setAttribute('title',translated(title.trim()));
  });
}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(run);}
function loadExtensions(){
  // Public Church is mounted at /ekodichurch on the EKODI canonical domain and also
  // answers on the short path /church (2026-11-29). Both serve their assets from
  // /ekodichurch/ (the page's <base href>); root-relative requests returned 404.
  const scoped=/^\/(?:ekodichurch|church)(?:\/|$)/.test(location.pathname);
  const assetRoot=scoped?'/ekodichurch/':'/';
  if(!document.querySelector('link[data-ekodi-church-header-tune]')){
    const link=document.createElement('link');
    link.rel='stylesheet';
    link.href=assetRoot+'church-header-tune.css';
    link.dataset.ekodiChurchHeaderTune='v1';
    document.head.append(link);
  }
  for(const name of ['church-i18n-extended.js','church-i18n-payment-patch.js','church-header-controls.js','church-footer-number-i18n.js']){
    const src=assetRoot+name;
    // Relative entries in the Church HTML must not be loaded a second time.
    if([...document.scripts].some(node=>node.src&&new URL(node.src,location.href).pathname===src))continue;
    const script=document.createElement('script');
    script.src=src;
    script.defer=true;
    script.dataset.ekodiChurchExtension='v1';
    document.head.append(script);
  }
}

ensureLanguageControl();
window.addEventListener('ekodi:locale-change',schedule);
window.addEventListener('ekodi:church-i18n-applied',schedule);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',schedule,{once:true});else schedule();
new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
loadExtensions();
})();