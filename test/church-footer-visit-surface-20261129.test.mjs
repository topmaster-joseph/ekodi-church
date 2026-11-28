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
  assert.match(body, /\(\?:admin\|my\)/, 'admin and personal pages stay excluded');
});
