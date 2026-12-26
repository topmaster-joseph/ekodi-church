import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const shell=readFileSync(new URL('../church-shell.js',import.meta.url),'utf8');
test('copying the home menu keeps the page language control in the same task',()=>{
  const keep=shell.indexOf("const language = nav.querySelector('[data-ekodi-language-control]')");
  const swap=shell.indexOf('nav.innerHTML = homeNav.innerHTML');
  const back=shell.indexOf('nav.append(language)');
  assert.ok(keep>0&&keep<swap&&swap<back);
  assert.doesNotMatch(shell.slice(keep,back),/await|setTimeout|requestAnimationFrame/);
});
