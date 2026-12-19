import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const runtime=await readFile(new URL('../my/language.js',import.meta.url),'utf8');
const css=await readFile(new URL('../my/styles.css',import.meta.url),'utf8');

// CHURCH-LANG-KO-EN-001 (2026-12-19 소유자 지시): 언어 전환은 KO·EN 두 버튼만.
test('member page language control is two KO·EN buttons only',()=>{
  assert.match(runtime,/querySelector\('\[data-ekodi-header-actions\]'\)/);
  assert.match(runtime,/dataset\.ekodiLanguageControl='member-ko-en'/);
  assert.match(runtime,/const LANGUAGES=Object\.freeze\(\[\['ko-KR','KO','한국어'\],\['en','EN','English'\]\]\);/);
  assert.doesNotMatch(runtime,/createElement\('select'\)/);
  assert.match(runtime,/if\(button\.getAttribute\('aria-pressed'\)!==pressed\)button\.setAttribute\('aria-pressed',pressed\);/,'변화가 있을 때만 — 관찰자 반복 방지');
  assert.doesNotMatch(runtime,/My EKODI|https:\/\/ekodi\.kr\/my/);
  assert.match(css,/border-radius:999px/);
  assert.doesNotMatch(runtime,/ekodi-user-language__icon|ekodi-user-language__label/);
});

test('member language control offers KO·EN only (other locales fall back to Korean) and translates auth copy',()=>{
  assert.match(runtime,/function supported\(value\)\{const locale=normalize\(value\);return VALUES\.has\(locale\)\?locale:'ko-KR';\}/);
  assert.match(runtime,/'\{email\} 계정으로 연결되어 있습니다\.'/);
  assert.match(runtime,/ekodi:church-member-locale-change/);
});
