const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{
const p=await browser.newPage();p.setDefaultTimeout(4000);let errors=[];p.on('pageerror',e=>errors.push(e.message))
for(const width of [1440,390]){
await p.setViewportSize({width,height:900})
for(let n=101;n<=110;n++){
await p.goto('file://'+process.cwd()+'/reports/'+n+'.html')
if(n===101)await p.waitForTimeout(1300);if(n===101&&width===1440&&process.env.UPDATE_PREVIEW)await p.screenshot({path:'Preview.png'})
for(const tab of ['Overview','Investigation','Timeline','Evidence','Review']){
await p.locator('nav [data-tab="'+tab+'"]').click({timeout:2000})
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab+width)
if(tab==='Evidence'){await p.locator('#panel .view:not([hidden]) .ref').first().click();await p.locator('#close').click()}
if(tab==='Review')assert.equal(await p.locator('[data-action=Approve]').isEnabled(),[101,102,105,106,107].includes(n))
}}
}
await p.setViewportSize({width:1280,height:860});
await p.goto('file://'+process.cwd()+'/reports/101.html');
await p.locator('#play').click();
await p.waitForFunction(()=>document.querySelector('#playback').textContent.includes('2 / 3'));
await p.locator('#play').click();
assert.equal(await p.locator('.stage.current').count(),0);
await p.locator('.marker').first().focus();
assert.equal(await p.locator('#lag').innerText(),'2');
await p.keyboard.press('Enter');
assert.equal(await p.locator('#drawerTitle').innerText(),'metrics:0');
await p.keyboard.press('Escape');
const tab=t=>p.locator('nav [data-tab="'+t+'"]').click();
await tab('Review');
await p.locator('#comment').fill('Review field mapping');
await tab('Evidence');
await p.locator('#filter').fill('scan_id');
await p.waitForTimeout(100);
assert(await p.locator('.view:not([hidden]) .line:visible').count()>0);
await tab('Review');
assert.equal(await p.locator('#comment').inputValue(),'Review field mapping');
for(const action of ['Approve','Return','Reject']){
const download=p.waitForEvent('download');
await p.locator('[data-action="'+action+'"]').click();
let receipt=JSON.parse(fs.readFileSync(await (await download).path()));
assert.equal(receipt.executed,false);assert.equal(receipt.decision,action)
}
await p.locator('#motion').click();
assert(await p.locator('body.quiet').count());
await p.locator('#motion').click();
await p.emulateMedia({reducedMotion:'reduce'});
await tab('Overview');
assert.equal(await p.evaluate(()=>document.getAnimations().length),0);
assert.deepEqual(errors,[]);console.log('100 screens, replay, chart, review and motion checks passed')
}finally{await browser.close()}})()
