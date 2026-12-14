import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
const home=fileURLToPath(new URL('.',import.meta.url));
const [target, width='1280',flag]=process.argv.slice(2);
if(!target||target==='--help'){
  console.log('node cli.mjs --test | <trusted-local.html> [width] [--fail]');
  process.exit(target?0:2);
}
if(!/^\d+$/.test(width)||+width<320||+width>4096)throw Error('Width must be 320–4096');
const testing=target==='--test';
const profile=await mkdtemp(resolve(tmpdir(),'layoutlint-'));
let context;
try {
  context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,
    args:testing?[`--disable-extensions-except=${home}`,`--load-extension=${home}`]:[]});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route(/^https?:/,r=>r.abort());
  if(testing){
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:15000});
    assert.equal(await worker.evaluate(()=>chrome.runtime.getManifest().version),'0.3.0');
    for(const w of [390,768,1280]){
      await page.setViewportSize({width:w,height:800});
      await page.goto(new URL('./tests.html',import.meta.url).href);
      const result=await page.evaluate(()=>window.testResult);
      console.log(w,result);assert.equal(result.total,32);assert.equal(result.passed,result.total);
    }
    await page.goto(new URL('./index.html',import.meta.url).href);
    const before=await page.evaluate(()=>scan());
    assert.ok(before.some(x=>x.type==='Contrast'));
    await page.locator('#toggle').click();
    assert.equal(await page.evaluate(()=>scan().length),0);
    assert.deepEqual(errors,[]);console.log('Manifest V3 worker + demo passed');
  }else{
    await page.setViewportSize({width:Number(width),height:900});
    await page.goto(pathToFileURL(resolve(target)).href);
    for(const name of ['culori.min.js','qa.js'])await page.addScriptTag({path:resolve(home,name)});
    await page.evaluate(()=>document.fonts.ready.then(()=>true));
    const findings=await page.evaluate(()=>layoutLint(document.body,{panel:false}));
    console.log(JSON.stringify({viewport:+width,findings,errors},null,2));
    if(errors.length)process.exitCode=2;
    else if(flag==='--fail'&&findings.length)process.exitCode=1;
  }
} finally {
  await context?.close();await rm(profile,{recursive:true,force:true});
}
