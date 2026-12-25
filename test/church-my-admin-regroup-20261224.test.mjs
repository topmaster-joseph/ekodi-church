import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const js = read('my/admin-adopt.js');
const cats = new Function('return ' + js.match(/const CATS = (\[[\s\S]*?\n  \]);/)[1])();

test('사이트관리 메뉴는 「기타」 없이 모두 성격별 묶음에 한 번씩만 들어간다', () => {
  assert.deepEqual(cats.map(([n]) => n), ['예배', '출결', '교인', '사역', '재정', '소통', '행정', '설정']);
  const all = cats.flatMap(([, names]) => names);
  assert.equal(new Set(all).size, all.length, '같은 메뉴가 두 묶음에 없다');
  // 공통 사이트관리(ekodi-platform church-admin-navigation.js·site-member-menu.js)가 내려주는 이름 + 교회 전용 버튼.
  const menus = ['예배자료', '주보설정', '방송설정', '현장 출결', '예배위원', '공동의회 수정', '채널 관리', '마케팅 AI', '개인별 출결', '돌봄 · 후속', '교세통계',
    '일정', '사역 · 팀', '사역보고', '문서보관', '헌금관리', '통장 · 이체', '회계관리', '기부금영수증', '수입지출 원장', '교인명부', '소식지 관리',
    '지급 · 수령 확인', '전자문서 · 서명', '메일', '업무', '헤더 · 푸터', '사이트 디자인', '다국어', '서비스설정', '사용자 · 권한'];
  assert.deepEqual(menus.filter(m => !all.includes(m)), []);
});
test('묶음·세부 탭은 휴대폰에서 가로 스크롤 없이 줄바꿈해 모두 보인다', () => {
  const css = read('my/styles.css');
  const rules = css.match(/[^{}]*(?:church-admin-cats|ekodi-admin-hub__groups)[^{}]*\{[^}]*\}/g).join('\n');
  assert.doesNotMatch(rules, /overflow-x|nowrap/);
  assert.match(css, /\.church-admin-cats\{display:grid;grid-template-columns:repeat\([45],minmax\(0,1fr\)\)/);
});
test('출결 권한 재확인: 같은 로그인이면 숨기지 않고, 로그아웃·거부·실패면 숨긴다', () => {
  const link = read('my/presence-admin-link.js');
  assert.match(link, /if\(!token\|\|token!==verified\)hide\(\);/);
  assert.match(link, /else hide\(\);/);
  assert.match(link, /catch\{if\(revision===current\)hide\(\);\}/);
});
