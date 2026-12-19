import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('방송설정 opens the single-source EKODI Live 방송 준비실 in a same-origin frame, with a new-window fallback',()=>{
  const js=read('my/studio-tab.js');
  assert.match(js,/getElementById\('tab-broadcast'\)/);
  assert.match(js,/slot\.dataset\.studioSrc/);
  assert.match(js,/camera; microphone; display-capture; fullscreen/);
  assert.match(js,/location\.pathname === '\/live\/church\/'/,'a blocked frame falls back instead of showing an error page');
  assert.match(js,/\/live\/church\/\?mode=studio&activity=sunday/);
  assert.doesNotMatch(js,/sessionStorage|fetch\(/,'the studio checks host permission itself');
});
