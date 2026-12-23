import { chromium } from 'playwright-core';
const b=await chromium.connectOverCDP('http://127.0.0.1:9333'); const c=b.contexts()[0]; const p=c.pages().find(x=>x.url().includes('/index.html'));
await p.evaluate(()=>{location.hash='#/review';}); await new Promise(r=>setTimeout(r,1200));
console.log('REVIEW warning count', await p.locator('.review-sync-warning').count());
console.log('REVIEW first row:', (await p.locator('.review-quiz-row').first().innerText()).replace(/\n/g,' | ').slice(0,400));
console.log('REVIEW rows:', await p.locator('.review-quiz-row').count());
await p.evaluate(()=>{location.hash='#/grades';}); await new Promise(r=>setTimeout(r,1100));
const sel=p.locator('#grade-course-select'); console.log('GRADES total records:', await p.locator('.grade-record').count(), 'options:', await sel.locator('option').count());
await sel.selectOption('30429'); await new Promise(r=>setTimeout(r,600));
console.log('CNXHKH records:', await p.locator('.grade-record').count());
console.log('CNXHKH rows:', (await p.locator('.grade-records').innerText()).replace(/\n/g,' | ').slice(0,700));
console.log('tabs:', (await p.locator('.filter-tabs').innerText()).replace(/\n/g,' '));
await sel.selectOption('31545'); await new Promise(r=>setTimeout(r,600));
console.log('AI records:', await p.locator('.grade-record').count(), 'first:', (await p.locator('.grade-record').first().innerText()).replace(/\n/g,' | ').slice(0,260));
await p.evaluate(()=>{location.hash='#/review';}); await new Promise(r=>setTimeout(r,1000));
try{await p.screenshot({path:process.env.TEMP+'/dudu-live-real2-review.png', timeout:60000}); console.log('screenshot review ok');}catch(e){console.log('shot err', String(e).slice(0,120));}
await p.evaluate(()=>{location.hash='#/grades';}); await new Promise(r=>setTimeout(r,900)); await p.locator('#grade-course-select').selectOption('30429'); await new Promise(r=>setTimeout(r,600));
try{await p.screenshot({path:process.env.TEMP+'/dudu-live-real2-grades-cnxhkh.png', timeout:60000}); console.log('screenshot grades ok');}catch(e){console.log('shot err2', String(e).slice(0,120));}
await b.close();
