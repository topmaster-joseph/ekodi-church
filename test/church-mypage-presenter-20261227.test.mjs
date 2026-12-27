import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
test('2026-12-27: 주일모임 진행화면은 성탄축하예배 진행 화면 구조(왼쪽 원고·넘기기, 오른쪽 방송·발표 화면)', () => {
  const p = readFileSync('worship/presenter.js', 'utf8');
  assert.match(p, /get\('view'\) !== 'operator'/);
  assert.match(p, /get\('embed'\) === 'mypage'/);
  for (const t of ['라이브방송 열기', '스크린 열기', '링크 보내기', '가 −', '가 +', '화면 가리기', '원고 인쇄', '주보 바로 편집']) assert.ok(p.includes(t), t);
  assert.match(p, /grid-template-areas:"top top" "head head" "talk show" "foot foot"/);
  assert.match(p, /class="pz-foot"[^\n]*data-pz="prev"[^\n]*data-pz="next"/); // 넘기기는 맨 아래
  assert.match(p, /\.pz-script\{[^}]*aspect-ratio:16\/9/); // 원고 칸 = 발표 화면 크기
  assert.match(p, /\.pz-preview\{aspect-ratio:16\/9/);
  assert.match(p, /fitFrame\(main/); // 바탕은 내용 높이까지만
  assert.match(p, /button:where\(:not\(\.slide-link\)\)/); // 언어 이동 영역에 버튼 색을 입히지 않는다
  assert.ok(p.includes(`$('.pz-nav [data-pz="next"]').before(picker)`)); // 선택박스는 맨 아래 줄
  assert.match(p, /click\('open-stage'\)/);
  assert.match(p, /EkodiBroadcastDock\.toggle\(\)/);
  assert.match(readFileSync('worship/broadcast-dock.js', 'utf8'), /\/live\/church\/\?mode=studio&activity=sunday&embed=church-mypage/);
  assert.match(readFileSync('worship/review-gate.js', 'utf8'), /presenter\.js\?v=2026122805/);
  const a = readFileSync('my/admin-adopt.js', 'utf8');
  assert.match(a, /view=operator&embed=mypage/);
  assert.match(a, /church-presenter-inline/);
});
