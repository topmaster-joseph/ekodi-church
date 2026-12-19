import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const js = read('worship/bulletin-data.js');

test('EKODI-PRESENCE-WORSHIP-QR-001: the 주보 QR carries this bulletin\'s Sunday', () => {
  assert.match(js, /'https:\/\/ekodi\.kr\/checkin\?site=church&w=' \+ date/);
  assert.match(js, /new window\.QRCode\(box, \{ text: target/);
  assert.match(js, /new URL\('vendor\/qrcode\.min\.js', base\)/, 'self-hosted QR library (script-src self)');
  assert.match(js, /checkin-qr\.png/, 'generic site QR stays as the fallback');
  assert.ok(fs.existsSync(new URL('../worship/vendor/qrcode.min.js', import.meta.url)));
  assert.match(read('worship/vendor/qrcode.min.js'), /MIT License/);
});

test('bulletin masthead: address, phone·homepage, church name and 창립·발행 are bold in a balanced hierarchy', () => {
  assert.match(js, /\.bp-head \.bp-addr\{font-weight:600/);
  assert.match(js, /\.bp-head \.bp-addr strong\{font-weight:800/);
  assert.match(js, /\.bp-head \.bp-name\{font-weight:800/);
  assert.match(js, /\.bp-head \.bp-brand small\{font-weight:700/);
});
