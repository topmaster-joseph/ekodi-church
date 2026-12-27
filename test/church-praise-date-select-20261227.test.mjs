import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('2026-12-27: 찬양설정은 가까운 모임을 바로 열고 날짜는 선택박스로 고른다', () => {
  const pick = read('praise/pick.js'), app = read('praise/app.js'), html = read('praise/index.html');
  assert.match(pick, /date = picked\(\) \|\| dates\(SERVICE\)\[0\]/);
  assert.match(html, /<select id="dateSelect"/);
  assert.match(app, /location\.hash='d='\+e\.target\.value/);
  assert.match(app, /e\.target\.value=PICK\.date;return/); // 저장 안 한 내용이 있으면 되돌린다
  assert.doesNotMatch(html + app, /changeDate/);
  // 운영관리자의 담당자 등록은 그대로 남아 있다.
  assert.match(pick, /api\.team = api\.admin \? team\(/);
});
test('2026-12-27: 주소로 바로 연 사이트관리 화면도 탭에 선택 표시가 된다', () => {
  assert.match(read('my/admin-adopt.js'), /showCat\(currentCat, false\);\n[^\n]*\n    syncSelected\(\);/);
});
