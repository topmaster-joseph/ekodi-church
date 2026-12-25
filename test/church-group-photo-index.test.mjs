import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildIndex,serialize} from '../scripts/build-photo-index.mjs';

test('events/index.json is current (run node scripts/build-photo-index.mjs after adding event photos)',()=>{
  assert.equal(readFileSync(new URL('../events/index.json',import.meta.url),'utf8'),serialize(buildIndex()));
  for(const p of buildIndex().photos){assert.match(p.src,/^\/(?:ekodichurch\/events\/[\w-]+|mission\/assets)\/[\w-]+\.(webp|jpe?g|png)$/);assert.ok(['church','mission'].includes(p.org));}
});
