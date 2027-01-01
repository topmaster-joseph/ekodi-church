// 2027-01-01 소유자 지시: 공지 글에 수정·삭제 버튼. 관리자에게만 보이고 권한은 게시판 서버가 다시 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('공지 목록과 글 화면에 수정·삭제가 나란히 있고 확인 뒤에만 지운다', () => {
  const js = read('church-public-updates.js');
  assert.match(js, /if\(managerToken&&kind==='notices'[\s\S]{0,260}line\.append\(edit,removeButton\(post\)\)/);
  assert.match(js, /if\(managerToken\)\{[\s\S]{0,420}removeButton\(post,'이 공지 삭제'\)/);
  const remove = js.slice(js.indexOf('function removeButton('), js.indexOf('function noticeRow('));
  assert.ok(remove.indexOf('window.confirm') < remove.indexOf("'DELETE'"));
  assert.doesNotMatch(remove, /innerHTML/);
});
test('마이페이지는 고치지 않고 관리자에게만 공지 화면으로 가는 링크를 보인다', () => {
  const js = read('my/notices-inline.js');
  assert.match(js, /if \(post\.canShare\) \{[\s\S]{0,240}\/ekodichurch\/notices\/\?post=/);
  assert.doesNotMatch(js, /method:\s*'(?:PATCH|DELETE|POST)'/);
});
