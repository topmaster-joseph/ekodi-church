import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';

const root=new URL('../worship/',import.meta.url);
const weeks=readdirSync(root).filter(name=>/^\d{4}-\d{2}-\d{2}$/.test(name));

test('every weekly slide page loads the shared ☰ stage menu after its own assets',()=>{
  assert.ok(weeks.length>=8);
  for(const week of weeks){
    const html=readFileSync(new URL(week+'/index.html',root),'utf8');
    if(!html.includes('id="stage-controls"'))continue;
    assert.ok(html.indexOf('../stage-menu.css')>html.indexOf('./worship.css'),week+' css order');
    assert.ok(html.indexOf('../stage-menu.js')>html.indexOf('./worship.js'),week+' js order');
  }
});

test('stage menu: hidden until ☰ is pressed, one row when open, clear blackout label',()=>{
  const css=readFileSync(new URL('stage-menu.css',root),'utf8');
  const js=readFileSync(new URL('stage-menu.js',root),'utf8');
  assert.match(css,/:not\(\.stage-menu-open\) \.stage-controls\{display:none!important\}/);
  assert.match(css,/flex-wrap:nowrap/);
  assert.match(js,/<span><\/span><span><\/span><span><\/span>/,'three horizontal bars');
  assert.match(js,/aria-expanded/);
  assert.match(js,/화면 가리기/);
  assert.doesNotMatch(js,/innerHTML\s*=\s*[^'"]/,'no dynamic HTML injection');
});
