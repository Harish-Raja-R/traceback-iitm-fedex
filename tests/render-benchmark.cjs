// This measures synchronous tab work plus forced layout, excluding paint and animations.
const {chromium} = require('playwright');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage();
    await page.goto('file://' + process.cwd() + '/reports/101.html');
    console.log(await page.evaluate(() => {
      const durations = [];
      for (let i=0; i<55; i++) {
        const start = performance.now();
        show(Object.keys(pages)[i%5]);
        void document.body.offsetHeight;
        if (i>=5) durations.push(performance.now()-start);
      }
      durations.sort((a,b)=>a-b);
      return {medianMs:durations[25],p95Ms:durations[47]};
    }));
  } finally { await browser.close(); }
})();
