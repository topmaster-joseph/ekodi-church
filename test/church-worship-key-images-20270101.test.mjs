// WORSHIP-KEY-IMAGES-001: 나눔원고·설교원고 핵심 이미지
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const box={exports:{}};new Function('module','window',read('worship/key-images.js'))(box,undefined);
const K=box.exports,manifest=JSON.parse(read('worship/key-images/manifest.json'));

test('등록된 모임마다 개수·파일·설명이 맞다',()=>{
  for(const [id,m] of Object.entries(manifest.meetings)){
    const sat=id.endsWith('saturday');
    assert.ok(m.passage,id);assert.ok(m.images.length>=(sat?1:2)&&m.images.length<=(sat?2:4),id);
    for(const x of m.images){
      assert.match(x.src,/^\/ekodichurch\/worship\/key-images\/[\w-]+\.png$/);
      const file=new URL(x.src.replace('/ekodichurch/',''),root);assert.ok(existsSync(file),x.src);
      assert.equal(readFileSync(file).subarray(1,4).toString(),'PNG');
      assert.ok(x.alt.length>10&&x.caption&&x.after);
    }
    assert.equal(K.pick(manifest,id.slice(0,10),id.slice(11),m.passage).length,m.images.length);
  }
});
test('본문이 바뀐 모임·없는 날짜·외부 주소에는 그림을 붙이지 않는다',()=>{
  assert.equal(K.pick(manifest,'2027-01-02','saturday','요한복음 1:1-5').length,0);
  assert.equal(K.pick(manifest,'2027-01-03','sunday','열왕기상 1:22–31(개역개정)').length,3);
  assert.equal(K.pick(manifest,'2030-01-01','sunday').length,0);
  assert.equal(K.pick({meetings:{'2027-01-02-saturday':{passage:'a',images:[{src:'https://evil.test/a.png',alt:'x'}]}}},'2027-01-02','saturday').length,0);
});
test('자리: 지정 단락 → 본문 요약 → 첫 단락',()=>{
  const t=['설교 한 문장','성경본문 열왕기상','본문 내용 요약','둘째 | 환난에서'];
  assert.equal(K.target(t,'둘째'),3);assert.equal(K.target(t,'없는 단락'),2);assert.equal(K.target(['가','나'],'다'),0);
  assert.equal(K.target(['본문 요약(원문 인용 아님)','핵심 문장'],'본문 요약'),0);
});
test('주일 원고는 원본을 다시 읽은 뒤에도, 토요모임은 나눔원고 안에 넣는다',()=>{
  assert.match(read('worship/sermon-data.js'),/\}\)\.then\(keyImages\);/);
  assert.match(read('mypage/app.js'),/EkodiKeyImages\?\.place\(box\.querySelector\('\.sheet-doc'\),'h4'/);
  assert.match(read('mypage/index.html'),/worship\/key-images\.js\?v=/);
});
test('예배자료 바닥글은 여백을 포함해 화면 너비 안에 들어온다',()=>{
  assert.match(read('worship/site-frame.js'),/\.wsh-footer\{box-sizing:border-box;max-width:100%\}/);
});
