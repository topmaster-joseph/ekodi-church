import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const js = readFileSync(new URL('../assembly/2026/assembly.js', import.meta.url), 'utf8');
const src = js.slice(js.indexOf("  const NEED_SCRIPTURE"), js.indexOf('  async function load() {'));
const make = getJson => new Function('getJson', src + '; return fillScripture;')(getJson);
const materials = JSON.parse(readFileSync(new URL('../worship/2026-12-27/materials.json', import.meta.url), 'utf8'));
const doc = detail => ({meeting: {date: '2026-12-27'}, agenda: [{kind: '예배', detail}, {kind: '보고', detail: '회의록 (서명본 확인필요)'}]});

test('opening worship uses the common scripture of the meeting date', async () => {
  const d = await make(async () => materials)(doc('찬송 · 기도 · 말씀 (본문 확인필요)'));
  assert.equal(d.agenda[0].detail, '찬송 · 기도 · 말씀 (에코디 공통본문 요한일서 5:1–5)');
  assert.equal(d.agenda[1].detail, '회의록 (서명본 확인필요)');
});
test('a hand-written scripture is kept, and failures or other dates never guess', async () => {
  const no = () => { throw new Error('must not fetch'); };
  assert.equal((await make(no)(doc('말씀 (시편 1편)'))).agenda[0].detail, '말씀 (시편 1편)');
  for (const g of [async () => { throw new Error('http_404'); }, async () => ({...materials, date: '2026-12-20'}), async () => ({date: '2026-12-27', devotion: [['12/27', '확인필요']]})])
    assert.equal((await make(g)(doc('말씀 (본문 확인필요)'))).agenda[0].detail, '말씀 (본문 확인필요)');
});
