const state=document.getElementById('memberState');
const login=document.getElementById('loginAction');

function clearAuthReturnFragment(){
  if(!location.hash.startsWith('#ekodi_'))return;
  history.replaceState(null,'',location.pathname+location.search);
}

function storedSession(){
  try{
    for(let i=0;i<localStorage.length;i++){
      const key=localStorage.key(i)||'';
      if(!/^sb-.*-auth-token$/.test(key))continue;
      const raw=localStorage.getItem(key);if(!raw)continue;
      const parsed=JSON.parse(raw);
      const session=parsed?.currentSession||parsed?.session||parsed;
      if(session?.access_token&&session?.user)return session;
    }
  }catch{}
  return null;
}

function render(){
  // 2026-12-23 소유자 지시(중복 삭제): 계정 이름·로그인 버튼은 머리글에 있으므로 여기서는 되풀이하지 않는다.
  const session=storedSession();
  state.dataset.authenticated=String(Boolean(session));
  state.textContent='';state.hidden=true;login.hidden=true;
}
clearAuthReturnFragment();
render();
window.addEventListener('storage',render);
window.addEventListener('ekodi:church-member-locale-change',render);
