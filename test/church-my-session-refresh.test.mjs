import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('my page refreshes an expired login once before deciding role or showing 예배준비실',async()=>{
  const html=read('my/index.html');
  assert.ok(html.indexOf('session.js')<html.indexOf('membership.js')&&html.indexOf('session.js')<html.indexOf('prep-tab.js'));
  assert.match(read('my/prep-tab.js'),/window\.ekodiChurchToken/);
  assert.match(read('my/membership.js'),/const t = await token\(\)/);
  const store={'sb-renzehysxirjilvdxacv-auth-token':JSON.stringify({access_token:'old',refresh_token:'r1',expires_at:1,user:{id:'u'}})};
  let calls=0;
  const ctx={window:{},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},Date,JSON,Number,Math,setTimeout,
    fetch:async(url,opts)=>{calls++;assert.match(url,/grant_type=refresh_token/);assert.equal(JSON.parse(opts.body).refresh_token,'r1');return {ok:true,json:async()=>({access_token:'new',refresh_token:'r2',expires_in:3600})}}};
  runInNewContext(read('my/session.js'),ctx);
  const [a,b]=await Promise.all([ctx.window.ekodiChurchToken(),ctx.window.ekodiChurchToken()]);
  assert.equal(a,'new');assert.equal(b,'new');assert.equal(calls,1,'single refresh');
  assert.equal(JSON.parse(store['sb-renzehysxirjilvdxacv-auth-token']).refresh_token,'r2');
  assert.equal(await ctx.window.ekodiChurchToken(),'new');assert.equal(calls,1);
});

test('a refreshed login is announced in the same window so the shared my-page tabs come back',async()=>{
  const store={'sb-renzehysxirjilvdxacv-auth-token':JSON.stringify({access_token:'old',refresh_token:'r1',expires_at:1,user:{id:'u'}})};
  const seen=[];let ok=true;
  const ctx={localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},Date,JSON,Number,Math,setTimeout,
    CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail;}},
    window:{dispatchEvent:e=>{seen.push([e.type,e.detail.signedIn,JSON.parse(store['sb-renzehysxirjilvdxacv-auth-token']).access_token]);}},
    fetch:async()=>({ok,json:async()=>({access_token:'new',refresh_token:'r2',expires_in:3600})})};
  runInNewContext(read('my/session.js'),ctx);
  await Promise.all([ctx.window.ekodiChurchToken(),ctx.window.ekodiChurchToken()]);
  await ctx.window.ekodiChurchToken();
  assert.deepEqual(seen,[['ekodi:auth-state',true,'new']],'once, after the new token is stored');
  store['sb-renzehysxirjilvdxacv-auth-token']=JSON.stringify({access_token:'old',refresh_token:'r1',expires_at:1});ok=false;
  await new Promise(r=>setTimeout(r,5));
  assert.equal(await ctx.window.ekodiChurchToken(),'');
  assert.equal(seen.length,1,'a failed refresh is not announced');
  // 머리글 등 같은 창의 다른 스크립트가 먼저 갱신해 저장한 경우에도 알린다.
  ok=true;await new Promise(r=>setTimeout(r,5));
  ctx.fetch=async()=>{store['sb-renzehysxirjilvdxacv-auth-token']=JSON.stringify({access_token:'other',refresh_token:'r3',expires_at:Date.now()/1000+3000});return {ok:true,json:async()=>({access_token:'late'})};};
  assert.equal(await ctx.window.ekodiChurchToken(),'other');
  assert.deepEqual(seen[1],['ekodi:auth-state',true,'other']);
});
