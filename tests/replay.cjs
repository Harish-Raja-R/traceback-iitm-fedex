const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {pathToFileURL}=require('url');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage({reducedMotion:'reduce'}),errors=[],external=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 p.setDefaultTimeout(4000);
 const open=f=>p.goto(pathToFileURL(path.resolve(f)).href);
 await open('replay.html');
 for(const w of [1440,390,320]){
  await p.setViewportSize({width:w,height:960});
  for(let n=101;n<=110;n++){
   await p.selectOption('#incident',String(n));
   assert.equal(await p.locator('.service').count(),6);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+w);
   if(n===109||n===104)assert.match(await p.innerText('#counts'),/6 OK/i);
   if(w===1440&&n===101&&process.env.UPDATE_PREVIEW){
    await p.waitForTimeout(300);await p.screenshot({path:'Replay.png'})
   }
  }
 }
 await p.selectOption('#incident','101');
 await p.click('#prev');await p.click('#compare');
 assert.match(await p.innerText('#contrast'),/09:40.*audit/);
 await p.click('#prev');await p.click('#compare');
 assert.match(await p.innerText('#contrast'),/All execution states match/);
 await p.click('#play');await p.click('#play');
 await p.setInputFiles('#file','reports/101.json');
 await p.waitForSelector('#compare',{state:'hidden'});
 assert.match(await p.innerText('#counts'),/UNKNOWN/i);
 const upload=async data=>p.setInputFiles('#file',{name:'custom.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 await upload({});await p.waitForFunction(()=>document.querySelector('#error').textContent.length>0);
 const dirty='<img src=x onerror=alert(1)>';
 const file={signal:{entity:dirty,minute:20},dependencies:{[dirty]:[]},evidence:{'runs:1':{record:{entity:dirty,minute:20,state:'ok'}}}};
 await upload(file);await p.waitForFunction(()=>document.querySelector('#entity').textContent.startsWith('<img'));
 assert.equal(await p.locator('#nodes img').count(),0);
 file.dependencies[dirty]=[dirty];await upload(file);
 await p.waitForFunction(()=>document.querySelector('#error').textContent.includes('cycle'));
 await open('lab.html');await p.locator('label').filter({hasText:'fields'}).click();
 await p.reload();assert.match(await p.innerText('#result'),/needs evidence/);
 await p.click('#reset');assert.equal(await p.locator('input:checked').count(),3);
 await open('reports/101.html');
 await p.keyboard.press('Control+k');await p.fill('.jump input','replay');
 await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');
 await p.waitForURL('**/replay.html?case=101');
 await p.click('.jump-launch');await p.keyboard.press('Escape');assert.equal(await p.locator('.jump[open]').count(),0);
 const result=await p.evaluate(()=>{let times=[];for(let i=0;i<100;i++){
  let t=performance.now();render(i%3);void document.body.offsetHeight;times.push(performance.now()-t)
 }times.sort((a,b)=>a-b);return {median:times[50],p95:times[94]}});
 console.log('100 six-service sample updates, milliseconds excluding paint and deferred connectors',result);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('Replay, 30 layouts, comparisons, local reports, lab links and navigation passed')
}finally{await b.close()}
})()
