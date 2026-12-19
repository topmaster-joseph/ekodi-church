import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const core=await readFile(new URL('../church-i18n.js',import.meta.url),'utf8');
const extended=await readFile(new URL('../church-i18n-extended.js',import.meta.url),'utf8');
const shell=await readFile(new URL('../church-shell-i18n.js',import.meta.url),'utf8');

// CHURCH-LANG-KO-EN-001 (2026-12-19 소유자 지시): 모든 화면의 언어 전환은 KO·EN 두 버튼, 다른 언어는 생략.
test('church language control is a KO·EN two-button toggle',()=>{
  assert.match(shell,/const LANGUAGES=Object\.freeze\(\[\['ko-KR','KO','한국어'\],\['en','EN','English'\]\]\);/);
  assert.match(shell,/document\.querySelector\('\[data-ekodi-language-control\]'\)/);
  assert.match(shell,/control\.dataset\.ekodiLanguageControl='ko-en'/);
  assert.match(shell,/control\.setAttribute\('role','group'\)/);
  assert.match(shell,/nav\.insertBefore\(control,my\|\|null\)/);
  assert.doesNotMatch(shell,/createElement\('select'\)/);
  assert.match(shell,/if\(control&&!control\.matches\('\.ekodi-lang-toggle'\)\)\{control\.remove\(\);control=null;\}/,'예전 선택 상자는 바꾼다');
});

test('language toggle preserves a visible, reload-safe locale change path',()=>{
  assert.match(shell,/new URLSearchParams\(location\.search\)\.get\('lang'\)/);
  assert.match(shell,/url\.searchParams\.set\('lang',next\)/);
  assert.match(shell,/location\.assign\(url\.toString\(\)\)/);
  assert.match(shell,/const current=LANGUAGE_VALUES\.has\(locale\(\)\)\?locale\(\):'ko-KR';/);
  assert.match(extended,/window\.EKODIUserLanguage\?\.getLocale/);
  assert.match(extended,/new MutationObserver\(schedule\)/);
});

test('core and extended locale layers eliminate late residual Korean copy', () => {
  assert.match(core, /'마이페이지':\{en:'My Page'/);
  assert.match(core, /'협력소식':\{en:'Partner news'/);
  assert.match(core, /'함께 걷는 이들의 소식':\{en:'News from those walking with us'/);
  assert.match(core, /'공개된 협력 소식이 준비되면 이곳에 안내합니다\.'/);
  assert.match(core, /translate:\(source,targetLocale,vars\)=>translateForLocale/);
  assert.match(extended, /EKODIChurchI18n\?\.translate\?\.\(source,'en'\)/);
});
