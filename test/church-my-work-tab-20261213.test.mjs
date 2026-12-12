import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('SITE-MY-DEDICATED-MENU-001: 담당 업무 tab hosts the role-based dedicated menu on My page', () => {
  const html = read('my/index.html');
  assert.equal((html.match(/id="tab-work"/g) || []).length, 1);
  assert.match(html, /id="tab-work"[^>]*data-member-tab="work"[^>]*hidden/);
  assert.match(html, /id="panel-work"[^>]*hidden/);
  assert.equal((html.match(/data-ekodi-site-member-menu="ekodi-church"/g) || []).length, 1);
  assert.match(html, /<script src="\/shell\/site-member-menu\.js\?v=[^"]+" defer><\/script>/);
  assert.match(html, /<script src="\.\/work-tab\.js\?v=[^"]+" defer><\/script>/);
  assert.ok(html.indexOf('id="tab-work"') < html.indexOf('id="tab-admin"'), '담당 업무 comes before 교회 관리');
  const js = read('my/work-tab.js');
  assert.match(js, /ekodi:site-member-menu/);
  assert.match(js, /detail\.subject !== 'ekodi-church'/);
  assert.doesNotMatch(js, /fetch\(|innerHTML/, 'display only: no data access, no HTML injection');
});
