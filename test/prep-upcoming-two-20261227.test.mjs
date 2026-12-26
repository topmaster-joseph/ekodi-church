// 2026-12-27 소유자 지시: 준비실 모임목록은 지난 일자를 빼고 다가올 2개만.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('../mypage/app.js',import.meta.url),'utf8');
const src=app.slice(app.indexOf('function meetingWeeks(){'),app.indexOf("let reviewTab='';"));
const weeks=(service,at)=>new Function('SITE_SERVICE','Date',src+'return meetingWeeks();')(service,class extends Date{static now(){return Date.parse(at)}});
test('오늘을 포함해 다가올 두 모임만 나온다',()=>{
  assert.deepEqual(weeks('saturday','2026-12-27T01:40:00+09:00'),['2027-01-02','2027-01-09']);
  assert.deepEqual(weeks('saturday','2027-01-02T23:00:00+09:00'),['2027-01-02','2027-01-09']);
  assert.deepEqual(weeks('saturday','2027-01-03T00:01:00+09:00'),['2027-01-09','2027-01-16']);
  assert.deepEqual(weeks('sunday','2026-12-27T08:00:00+09:00'),['2026-12-27','2027-01-03']);
});
test('두 날짜 모두 초안을 만들고 처음엔 가장 가까운 모임을 연다',()=>{
  assert.match(app,/await autoDrafts\(dates\);/);assert.match(app,/reviewTab=items\[0\]\?\.date/);
});
