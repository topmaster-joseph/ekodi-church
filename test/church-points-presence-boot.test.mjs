import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
// #6739 activity-time points: /ekodichurch pages are served by the Church Pages
// gateway, so the platform router cannot inject the presence boot. Every page
// carries it; the boot itself does nothing unless a member is signed in.
function html(dir,out=[]){for(const n of readdirSync(dir)){if(n==='node_modules'||n.startsWith('.'))continue;const p=join(dir,n);if(statSync(p).isDirectory())html(p,out);else if(n.endsWith('.html'))out.push(p);}return out;}
test('every church page loads the EKODI points presence boot once',()=>{
  const files=html(new URL('..',import.meta.url).pathname).filter(p=>readFileSync(p,'utf8').includes('</head>'));
  assert.ok(files.length>20);
  for(const f of files){const s=readFileSync(f,'utf8');
    assert.equal((s.match(/data-ekodi-points-boot=/g)||[]).length,1,f);
    assert.match(s,/<script type="module" src="\/points-presence-boot\.js" data-ekodi-points-boot="church-v1"><\/script>/,f);}
});
