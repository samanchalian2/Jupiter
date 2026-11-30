import assert from 'node:assert/strict';
import {createServer as reservePort} from 'node:net';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../observability/server/package.json',import.meta.url));
const {chromium}=require('playwright');
const {createServer}=await import('../observability/server/node_modules/vite/dist/node/index.js');
const reservation=reservePort();
await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve));
const {port}=reservation.address();
await new Promise(resolve=>reservation.close(resolve));
const web=await createServer({
  root:fileURLToPath(new URL('../apps/web/',import.meta.url)),
  define:{'import.meta.env.VITE_API_URL':JSON.stringify('/api/v1')},
  server:{host:'127.0.0.1',port,strictPort:true},
  plugins:[{name:'ux-safety-fixture',configureServer(server){
    server.middlewares.use('/ux-safety-fixture',async(_req,res)=>{
      const html=await server.transformIndexHtml('/ux-safety-fixture','<!doctype html><html dir="rtl" lang="fa"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/test/ux-safety-fixture.tsx"></script></html>');
      res.setHeader('content-type','text/html; charset=utf-8');res.end(html);
    });
  }}],
});
let browser;
try {
  await web.listen();
  browser=await chromium.launch({channel:process.env.JUPITER_TEST_BROWSER_CHANNEL??'msedge',headless:true});
  const page=await browser.newPage({viewport:{width:375,height:900}});
  const origin=`http://127.0.0.1:${port}`;
  const ops=[];
  let uploadAttempts=0;
  let queueUnavailable=false;
  await page.route('**/api/v1/**',async route=>{
    const req=route.request(),path=new URL(req.url()).pathname.replace('/api/v1','');
    const reply=(json,status=200)=>route.fulfill({status,json});
    if(req.method()!=='GET')ops.push({path,body:req.postDataJSON()});
    if(path.endsWith('/upload-requests')){
      uploadAttempts++;
      return uploadAttempts===1?reply({},503):reply({attachment:{id:'file'},uploadUrl:`${origin}/fixture-blob`});
    }
    if(path.endsWith('/complete'))return reply({});
    if(path.endsWith('/accept')){queueUnavailable=true;return reply({});}
    if(path==='/platform/assist/platform/cases'){
      if(queueUnavailable)return reply({},503);
      return reply(['a','b','c'].map((id,index)=>({id,organization_name:`سازمان ${id.toUpperCase()}`,ticket_number:index+1,status:id==='c'?'QUEUED':'ACCEPTED'})));
    }
    if(path.endsWith('/a/ticket')){await holdA;return reply({title:'پرونده A',description:'A'});}
    if(path.endsWith('/b/ticket')||path.endsWith('/c/ticket'))return reply({title:`پرونده ${path.split('/').at(-2).toUpperCase()}`,description:'نمونه'});
    return reply(req.method()==='GET'?[]:{});
  });
  let releaseA;
  const holdA=new Promise(resolve=>{releaseA=resolve;});
  await page.route('**/fixture-blob',route=>route.fulfill({status:200,body:''}));
  const fixture=`${origin}/ux-safety-fixture`;
  await page.goto(fixture);
  const payload={name:'fixture.txt',mimeType:'text/plain',buffer:Buffer.from('fixture')};
  await page.locator('.reply-composer input[type=file]').setInputFiles(payload);
  await page.getByRole('textbox',{name:'متن پاسخ عمومی'}).fill('پیش‌نویس عمومی');
  await page.getByRole('button',{name:'یادداشت داخلی',exact:true}).click();
  assert.equal(await page.locator('.reply-composer input[type=file]').count(),0);
  await page.getByRole('textbox',{name:'متن یادداشت داخلی'}).fill('متن داخلی');
  await page.getByRole('button',{name:'ثبت یادداشت داخلی'}).click();
  await page.getByText('یادداشت داخلی ثبت شد.',{exact:true}).waitFor();
  assert.deepEqual(ops.map(entry=>entry.path),['/tickets/fixture/notes']);
  await page.getByRole('button',{name:'پاسخ عمومی',exact:true}).click();
  assert.equal(await page.getByRole('textbox',{name:'متن پاسخ عمومی'}).inputValue(),'پیش‌نویس عمومی');
  assert.equal(await page.locator('.reply-composer input[type=file]').inputValue(),'');
  await page.locator('.reply-composer input[type=file]').setInputFiles(payload);
  await page.getByRole('button',{name:'ارسال پاسخ عمومی'}).click();
  await page.getByRole('button',{name:'تلاش مجدد فقط برای پیوست'}).click();
  await page.getByText('پیوست افزوده شد.',{exact:true}).waitFor();
  assert.equal(ops.filter(op=>op.path==='/tickets/fixture/messages').length,1);
  assert.equal(ops.filter(op=>op.path.endsWith('/complete')).length,1);

  await page.goto(fixture+'?assist');
  const row=letter=>page.getByRole('row').filter({hasText:`سازمان ${letter}`});
  const oldRequest=page.waitForRequest('**/cases/a/ticket');
  await row('A').getByRole('button').click();
  await oldRequest;
  assert.equal(await page.getByRole('button',{name:'ارسال پاسخ',exact:true}).count(),0);
  await row('B').getByRole('button').click();
  await page.getByRole('heading',{name:'پرونده B'}).waitFor();
  const oldResponse=page.waitForResponse('**/cases/a/ticket');
  releaseA();
  await oldResponse;
  await page.getByRole('textbox',{name:'پاسخ عمومی'}).fill('پاسخ برای B');
  await page.getByRole('button',{name:'ارسال پاسخ',exact:true}).click();
  await page.getByText('پاسخ عمومی ارسال شد.',{exact:true}).waitFor();
  assert.equal(await page.getByRole('heading',{name:'پرونده A'}).count(),0);
  assert.deepEqual(ops.filter(op=>op.path.includes('/cases/')&&op.path.endsWith('/messages')).map(op=>op.path),['/platform/assist/platform/cases/b/messages']);
  await row('C').getByRole('button',{name:'پذیرش پرونده'}).click();
  await page.getByText('پرونده پذیرفته شد.',{exact:true}).waitFor();
  await page.getByText('دریافت صف ژوپیتر ناموفق بود.',{exact:true}).waitFor();
  assert.equal(await page.getByText('پذیرش انجام نشد',{exact:false}).count(),0);

  queueUnavailable=false;
  for(const url of [fixture,fixture+'?assist']){
    await page.goto(url);
    if(url.endsWith('?assist')){
      await row('B').getByRole('button').click();
      await page.getByRole('heading',{name:'پرونده B'}).waitFor();
    }else{
      await page.getByRole('heading',{name:'تیکت آزمایشی'}).waitFor();
    }
    for(const width of [375,768,1024,1440]){
      await page.setViewportSize({width,height:900});
      const layout=await page.evaluate(()=>({direction:getComputedStyle(document.documentElement).direction,width:document.documentElement.scrollWidth}));
      assert.equal(layout.direction,'rtl');
      assert.ok(layout.width<=width,`Overflow at ${width}: ${layout.width}`);
    }
  }
  console.log('PASS: local real browser; synthetic API; public/internal boundary, attachment-only retry, out-of-order Assist, partial refresh failure, RTL and 4 widths.');
} finally {
  await browser?.close();
  await web.close();
}
