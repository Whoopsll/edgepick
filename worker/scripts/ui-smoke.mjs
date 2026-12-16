import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try {
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:8787/setting');
 await page.locator('#password').fill('local-test-password');await page.locator('#loginForm button').click();
 await page.locator('#app').waitFor({state:'visible'});
 assert.equal(await page.locator('#fields input').count(),3);
 assert.deepEqual(await page.locator('#fields input').evaluateAll(inputs=>inputs.map(e=>e.id)),['perCountry','minSpeedMbps','maxLatencyMs']);
 for(const id of ['speedURL','healthURL','healthMode','timezone','replacementBatchSize','downloadDurationSeconds','failureRetries','probeConcurrency','maxDownloadMB'])assert.equal(await page.locator('#'+id).count(),0);
 page.on('dialog',d=>d.accept());
 // A refresh task may be pending because no real agent is attached.
 await page.waitForTimeout(300);
 if(await page.locator('#cancel').isEnabled()) await page.locator('#cancel').click();
 await page.locator('#refresh').click();await page.waitForTimeout(300);
 await page.locator('#historyRefresh').click();await page.waitForTimeout(300);
 assert.ok((await page.locator('#history').textContent()).length>0);
 await mkdir('../../.tools/screenshots',{recursive:true});
 await page.screenshot({path:'../../.tools/screenshots/desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'../../.tools/screenshots/mobile.png',fullPage:true});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'page overflows mobile viewport');
 assert.deepEqual(errors,[]);
 console.log('UI smoke passed: login, status, history and mobile viewport; screenshots in .tools/screenshots');
} finally {await browser.close();}
