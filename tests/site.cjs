const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage();
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.setDefaultTimeout(4000);
  const open=name=>p.goto(pathToFileURL(path.resolve(name+'.html')).href);
  await open('index');
  await p.locator('#skip').click();
  await p.locator('#replay').click();
  await p.keyboard.press('Escape');
  await p.locator('nav a[href="lab.html"]').click();
  await p.locator('label').filter({hasText:'theme'}).click();
  assert.match(await p.innerText('#result'),/Verdict unchanged/);
  await p.locator('label').filter({hasText:'fields'}).click();
  assert.match(await p.innerText('#result'),/needs evidence/);
  await p.locator('label').filter({hasText:'missing field'}).click();
  assert.match(await p.innerText('#result'),/unresolved/);
  await p.locator('#reset').click();
  assert.match(await p.innerText('#result'),/high confidence/i);
  const download=p.waitForEvent('download');
  await p.locator('#save').click();
  assert.equal((await download).suggestedFilename(),'experiment-101.json');
  await open('incidents');
  await p.fill('#search','INC-104');
  assert.equal(await p.locator('.item').count(),1);
  await p.selectOption('#right','101');
  assert(!((await p.innerText('#delta')).includes('carrier')));
  await open('challenge');
  for(let i=0;i<5;i++){
   const solution=await p.evaluate(()=>{
    const base=c.results[0];
    const best=c.results.filter(r=>r.state===base.state&&r.cause===base.cause&&r.confidence===base.confidence).at(-1);
    return {answer:c.domain,indices:records.map(([key],i)=>best.withheld.includes(key)?-1:i).filter(x=>x>=0)}
   });
   for(const idx of solution.indices) await p.click('[data-index="'+idx+'"]');
   await p.check('[value="'+solution.answer+'"]');
   await p.click('#guess button');
   assert.match(await p.innerText('#feedback'),/Minimum evidence found/);
   await p.click('#next')
  }
  await p.emulateMedia({reducedMotion:'reduce'});
  for(const width of [1440,390,320]){
   await p.setViewportSize({width,height:870});
   for(const page of ['index','lab','incidents','challenge']){
    await open(page);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page+' '+width);
    if(page==='index')assert(await p.isHidden('#intro'));
    const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('a')).filter(a=>a.href.includes('undefined')).length);
    assert.equal(bad,0)
   }
  }
  assert.deepEqual(errors,[]); console.log('Intro, lab, exports, comparisons, five challenge rounds and twelve layouts passed')
 }finally{await browser.close()}
})()
