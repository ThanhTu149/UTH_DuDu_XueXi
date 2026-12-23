import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright-core';
const LOG=path.join(process.env.TEMP,'dudu-live-quizsync.log'); fs.writeFileSync(LOG,''); const log=(...a)=>{const l=`[${new Date().toISOString()}] ${a.join(' ')}`; console.log(l); fs.appendFileSync(LOG,l+'\n');};
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const b=await chromium.connectOverCDP('http://127.0.0.1:9333'); const c=b.contexts()[0]; const p=c.pages().find(x=>x.url().includes('/index.html'));
await p.evaluate(()=>{window.__prog=[]; window.dudu.learning.onProgress(x=>window.__prog.push(x)); location.hash='#/sync';}); await sleep(900);
const state=async()=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dudu.snapshot.v1')||'null'); const l=s?.library; return {running:!!document.querySelector('.sync-hero-running'), prog:(window.__prog||[]).slice(-1)[0]||null, toast:document.querySelector('.app-toast')?.innerText?.replace(/\s+/g,' ').slice(0,250)||'', materials:l?.materials?.length, quizzes:l?.quizzes?.length, files:l?.sync?.downloadedFiles, total:l?.sync?.files, partial:l?.sync?.partial, sources:l?.sync?.sources, errors:l?.sync?.errors?.slice(0,4)};});
log('before', JSON.stringify(await state()), 'url=' + p.url());
const clicked = await p.evaluate(() => {
  if (!location.hash.includes('/sync')) location.hash = '#/sync';
  const btn = document.querySelector('.sync-heading-actions .btn-primary');
  if (btn) btn.click();
  return !!btn;
});
log('clicked', clicked); let saw=false, last=''; const t=Date.now();
while(Date.now()-t<240000){ const s=await state(); if(s.running) saw=true; const msg=s.prog?.message||''; if(msg&&msg!==last){ last=msg; log('progress', s.prog?.stage, s.prog?.done, s.prog?.total, msg); } if(!s.running && saw){ await sleep(1200); break; } await sleep(1200); }
const fin=await state(); log('final', JSON.stringify(fin));
const out=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('dudu.snapshot.v1')); const qs=s.library.quizzes.filter(q=>q.courseId==='30429'); const g=s.courses.find(c=>c.id==='30429'); return {quiz:qs[0], grades:g?.assessments, recordsWeight:g?.assessments?.map(a=>({n:a.name,w:a.weight,s:a.score,k:a.kind,st:a.status}))};});
log('QUIZ_RESULT '+JSON.stringify(out).slice(0,1800));
fs.writeFileSync(path.join(process.env.TEMP,'dudu-live-quizsync-result.json'),JSON.stringify({fin,out},null,2));
await sleep(700); await p.evaluate(()=>{location.hash='#/review';}); await sleep(1100); await p.screenshot({path:path.join(process.env.TEMP,'dudu-live-real2-review.png')}); log('review h1', await p.locator('h1').first().innerText().catch(()=>''));
await p.evaluate(()=>{location.hash='#/grades';}); await sleep(1000); await p.locator('#grade-course-select').selectOption('30429'); await sleep(700); await p.screenshot({path:path.join(process.env.TEMP,'dudu-live-real2-grades-cnxhkh.png')}); log('grades filtered count', await p.locator('.grade-record').count(), 'text has 10:', (await p.locator('.grade-records').innerText()).includes('10.0'));
await p.locator('#grade-course-select').selectOption('all'); await sleep(500); await p.screenshot({path:path.join(process.env.TEMP,'dudu-live-real2-grades-all.png')});
await b.close();
