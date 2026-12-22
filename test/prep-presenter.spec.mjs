import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

for (const [site,date] of [['church','2026-12-27'],['mission','2026-12-26']]) {
  test(site+' projects public slides only', async ({page,context})=>{
    const requests=[];
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      requests.push(url.href);
      if(url.pathname.endsWith('/prep/')) return route.fulfill({path:'mypage/index.html'});
      if(url.pathname.endsWith('/mypage/app.js')) return route.fulfill({
        contentType:'application/javascript',
        body:readFileSync('mypage/app.js','utf8').replace('void ensureAuth();','')
      });
      if(url.pathname.endsWith('/mypage/presenter.js')) return route.fulfill({path:'mypage/presenter.js'});
      if(url.pathname.endsWith('/materials.json')) return route.fulfill({json:{
        site:'ekodichurch',date,broadcastSafe:true,schema:'ekodi.worship.materials.v1',
        slides:[{title:'첫 장'},{title:'둘째 장'}]
      }});
      return route.fulfill({status:404});
    });
    await page.goto('https://ekodi.kr/ekodi'+site+'/prep/');
    await page.evaluate(day=>{
      meetingWeeks=()=>[day];
      document.querySelector('#reviewCard').hidden=false;
      document.querySelector('#reviewList').innerHTML='<div class="review-row" data-date="'+day+'"><div class="review-actions"></div></div>';
    },date);
    await page.click('[data-present]');
    await expect(page.locator('dialog')).toHaveCount(0);
    await page.evaluate(()=>{accessReady=sb.ready=true;});
    await page.click('[data-present]');
    await page.fill('dialog #notes','PRIVATE');
    const popup=page.waitForEvent('popup');
    await page.click('dialog #air');
    const screen=await popup;
    await expect(screen.locator('main')).toContainText(site==='church'?'첫 장':'토요모임');
    expect(await screen.content()).not.toContain('PRIVATE');
    await page.click('dialog #black');
    await page.keyboard.press('PageDown');
    await expect(screen.locator('main')).toBeEmpty();
    await page.click('dialog #black');
    await expect(screen.locator('main')).toContainText(site==='church'?'둘째 장':'말씀 읽기');
    await page.click('dialog #back');
    await expect(page.locator('dialog #notes')).toHaveValue('PRIVATE');
    expect(requests.some(u=>u.endsWith('materials.json'))).toBe(site==='church');
    expect(requests.join('')).not.toContain('PRIVATE');
  });
}
