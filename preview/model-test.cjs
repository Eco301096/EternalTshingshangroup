// Offline smoke test. Requires the optional, local MLX model and the preview.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base='http://127.0.0.1:8788';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']});
 try{
  const page=await browser.newPage();
  const seen=[],errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',r=>{
   const u=new URL(r.url());
   if(u.hostname!=='127.0.0.1')errors.push('unexpected network');
   if(u.pathname.startsWith('/local-ai/')&&r.method()==='POST')seen.push(r.postDataJSON());
  });
  await page.goto(base+'/#translate');
  const area=page.locator('.tr-input'),choice=label=>page.getByRole('button',{name:label,exact:true});
  await area.fill('我穿帽子。');
  await area.press('Control+Enter');
  await page.locator('#tr-tab-3').click();
  await choice('Periksa dengan model di Mac').click();
  await page.locator('.tr-fix').waitFor({timeout:95000});
  assert.match(await page.locator('.tr-fix').innerText(),/戴.*aksesori/s);
  assert.equal(await area.inputValue(),'我穿帽子。');
  await choice('Terapkan semua').click();
  assert.equal(await area.inputValue(),'我戴帽子。');
  assert.match(await page.locator('.tr-output').innerText(),/Saya memakai topi/);
  const example='今天上午，小林和同事一起去食堂吃早饭。';
  await area.fill('Rahasia '+example+' Pribadi');
  await area.evaluate((n,length)=>n.setSelectionRange(8,8+length),example.length);
  await choice('Terjemahkan pilihan').click();
  await choice('Model di Mac').click();
  await page.locator('.tr-id').waitFor({timeout:125000});
  assert.match(await page.locator('.tr-id').innerText(),/kantin/);
  assert.deepEqual(seen,[{text:'我穿帽子。'},{texts:[example],context:'',direction:'zh-id'}]);
  await choice('Tukar bahasa').click();
  await area.fill('Besok pagi saya harus pergi ke bank.');
  await area.press('Control+Enter');
  await choice('Model di Mac').click();
  await page.locator('.tr-phrase').waitFor({timeout:125000});
  await page.locator('.tr-pinyin input').uncheck();
  assert.match(await page.locator('.tr-phrase').innerText(),/明天.*银行/);
  assert.deepEqual(errors,[]);
  assert.equal(seen.length,3);
  console.log('OK · model lokal, saran, penerapan, seleksi privat dan terjemahan dua arah');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
