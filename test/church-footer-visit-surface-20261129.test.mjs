import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Production audit 2026-11-29: /ekodichurch/ rendered its footer without visit
// statistics because <html> lacked the public surface marker the shared footer
// and beacon require.
test('Church shell declares the public surface before the shared footer summary', async () => {
  const shell = await readFile('church-shell.js', 'utf8');
  const body = shell.slice(shell.indexOf('function mountNativeVisitSummary'), shell.indexOf('mountNativeVisitSummary();'));
  assert.match(body, /html\.dataset\.ekodiShellSurface = 'public'/);
  assert.ok(body.indexOf("dataset.ekodiShellSurface = 'public'") < body.indexOf('__EKODI_USER_UI_FOOTER_BOOTED'));
  assert.match(body, /EKODIUserUIFooter\?\.refresh\?\.\(\)/);
  assert.match(body, /\/ekodichurch\\\/admin\(\?:/, 'admin pages stay excluded');
  // SITE-CHROME-UNIFY-002: 마이페이지는 통계를 보여 주기만 하고 방문은 기록하지 않는다.
  const run = path => {
    const added = [], el = () => ({dataset: {}});
    new Function('document', 'location', 'window', body + ';mountNativeVisitSummary();')({documentElement: {dataset: {}}, createElement: el, head: {append: (...n) => added.push(...n.map(x => x.src.split('/').pop()))}, querySelector: q => q.startsWith('footer') ? {} : null}, {pathname: path}, {});
    return added;
  };
  assert.deepEqual(run('/ekodichurch/'), ['native-visit-beacon.js', 'user-ui-footer.js']);
  assert.deepEqual(run('/ekodichurch/my/'), ['user-ui-footer.js']);
  assert.deepEqual(run('/ekodichurch/my/giving/'), ['user-ui-footer.js']);
  assert.deepEqual(run('/ekodichurch/admin/'), []);
});
