import assert from 'node:assert/strict';
import { createServer as reservePort } from 'node:net';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const require=createRequire(new URL('../observability/server/package.json',import.meta.url));
const {chromium}=require('playwright');
const {createServer}=await import('../observability/server/node_modules/vite/dist/node/index.js');
const reservation=reservePort();
await new Promise(resolve=>reservation.listen(0,'127.0.0.1',resolve));
const {port}=reservation.address();
await new Promise(resolve=>reservation.close(resolve));
const root=fileURLToPath(new URL('../apps/web/',import.meta.url));
const web=await createServer({root,cacheDir:join(root,'node_modules','.vite-workflow-ux'),
  define:{'import.meta.env.VITE_API_URL':JSON.stringify('/api/v1')},server:{host:'127.0.0.1',port,strictPort:true}});
const origin=`http://127.0.0.1:${port}`;
let browser;
try {
  await web.listen();
  browser=await chromium.launch({channel:process.env.JUPITER_TEST_BROWSER_CHANNEL??'msedge',headless:true});
  const page=await browser.newPage({viewport:{width:375,height:900}});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error'&&message.text().includes('same key'))errors.push(message.text());});
  const notices=[
    {id:'n1',event_type:'ticket.assigned',ticket_id:'ticket-1',read_at:null,occurred_at:'2026-01-01'},
    {id:'n2',event_type:'ORGANIZATION_SETUP_GO_LIVE',ticket_id:null,read_at:'2026-01-01',occurred_at:'2026-01-01'},
  ];
  await page.addInitScript(()=>{
    const user=new URLSearchParams(location.search).get('role')==='requester'?'requester':'owner';
    const memberships=['reports-test','setup-test'].map(slug=>({organization_id:slug,organization_name:slug==='setup-test'?'سازمان راه‌اندازی آزمایشی':'سازمان گزارش آزمایشی',
      organization_slug:slug,organization_status:slug==='setup-test'?'setup':'active',workspace_type:'ORGANIZATION',
      role_codes:user==='owner'?['ORG_ADMIN','ORG_OWNER']:['REQUESTER']}));
    sessionStorage.setItem('jupiter.session',JSON.stringify({accessToken:'workflow-fixture',user:{id:user,displayName:'کاربر آزمایشی',memberships}}));
  });
  let releaseReport,releaseSearch;
  const oldReport=new Promise(resolve=>{releaseReport=resolve;});
  const oldSearch=new Promise(resolve=>{releaseSearch=resolve;});
  let setupReads=0,setupUnavailable=true,downloadRange;
  await page.route('**/api/v1/**',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname.replace('/api/v1','');
    const json=(data,status=200)=>route.fulfill({status,json:data});
    if(path==='/reports/summary'||path==='/reports/breakdown'){
      const from=url.searchParams.get('from');
      if(from==='2026-04-01')await oldReport;
      if(path.endsWith('/summary'))return json({total_tickets:from==='2026-04-01'?12:from==='2026-05-01'?5:0,active_tickets:0,completed_tickets:0,average_satisfaction:null,sla_breaches:0});
      return json({status:[],priority:[],tags:[{label:'شبکه',kind:'DOMAIN',count:1}],trend:[{day:from,created:0,completed:0}],tickets:[]});
    }
    if(path==='/reports/export'){
      downloadRange=url.search;
      return route.fulfill({contentType:'text/plain; charset=utf-8',body:'ticket_number,title\n12,synthetic'});
    }
    if(path==='/tickets/search'){
      const query=url.searchParams.get('q');
      if(query==='قدیمی'){await oldSearch;return json([{id:'old',ticket_number:44,title:'نتیجهٔ قدیمی'}]);}
      if(query==='خطا')return json({},503);
      return json(query==='خالی'?[]:[{id:'one',ticket_number:9,title:'نتیجهٔ تازه'}]);
    }
    if(path==='/notifications')return json(notices);
    if(path==='/notifications/n1/read'){
      notices[0].read_at='2026-02-01';return json({id:'n1',read_at:notices[0].read_at});
    }
    if(path==='/notifications/events')return json({},503);
    if(path==='/sla/preferences')return json({in_app_enabled:true});
    if(path==='/admin/setup-wizard'){
      setupReads++;
      if(setupUnavailable)return json({},503);
      return json({progress:{version:1,step_states:{PROFILE:'COMPLETE',TICKET_CONFIGURATION:'BLOCKED'}},
        organization:{name:'سازمان راه‌اندازی آزمایشی',timezone:'Asia/Tehran',contactPhone:null},
        readiness:{ready:false,blockers:['حداقل یک دسته‌بندی تیکت معتبر بسازید.'],warnings:['SLA فعال تعریف نشده است.']}});
    }
    if(path.startsWith('/appearance'))return json({},404);
    return json([]);
  });
  await page.goto(origin+'/o/reports-test/reports');
  await page.getByText('بازهٔ نمایش و CSV:',{exact:false}).waitFor();
  const from=page.getByLabel('از تاریخ',{exact:true}),to=page.getByLabel('تا تاریخ',{exact:true});
  const apply=page.getByRole('button',{name:'اعمال بازه'});
  await from.fill('');await apply.click();
  await page.getByText('هر دو تاریخ را کامل و معتبر وارد کنید.').waitFor();
  await from.fill('2026-04-01');await to.fill('2026-04-10');
  const slow=page.waitForRequest(request=>request.url().includes('/reports/summary?from=2026-04-01'));
  await apply.click();await slow;
  await from.fill('2026-05-01');await to.fill('2026-05-10');await apply.click();
  await page.locator('.metric-card strong').first().getByText('۵',{exact:true}).waitFor();
  const late=page.waitForResponse(response=>response.url().includes('/reports/summary?from=2026-04-01'));
  releaseReport();await late;
  await from.fill('2026-06-01');
  await page.getByText('بازهٔ ویرایش‌شده هنوز اعمال نشده است.').waitFor();
  const started=page.waitForEvent('download');
  await page.getByRole('button',{name:'دریافت CSV بازهٔ نمایش‌داده‌شده'}).click();
  const download=await started;
  assert.equal(downloadRange,'?from=2026-05-01&to=2026-05-10');
  assert.equal(download.suggestedFilename(),'jupiter-report-2026-05-01-to-2026-05-10.csv');
  assert.equal(await readFile(await download.path(),'utf8'),'ticket_number,title\n12,synthetic');
  assert.equal(await page.locator('.metric-card strong').first().textContent(),'۵');
  assert.equal(await page.locator('.trend-bars i').first().evaluate(element=>element.style.height),'0%');
  await page.getByText('#شبکه',{exact:true}).waitFor();
  for(const width of [320,375,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    const layout=await page.evaluate(()=>{
      if(document.documentElement.scrollWidth<=innerWidth)return null;
      return [...document.querySelectorAll('body *')].map(element=>({tag:element.tagName,cls:element.getAttribute('class'),rect:element.getBoundingClientRect()}))
        .filter(({rect})=>rect.width>0&&(rect.left < -1||rect.right>innerWidth+1)).slice(0,12)
        .map(({tag,cls,rect})=>[tag,cls,Math.round(rect.left),Math.round(rect.right)]);
    });
    assert.equal(layout,null,`report overflow at ${width}: ${JSON.stringify(layout)}`);
  }
  await page.getByLabel('جست‌وجوی سراسری',{exact:true}).click();
  const search=page.getByRole('searchbox',{name:'عبارت جست‌وجو'});
  const send=page.getByRole('button',{name:'جست‌وجو',exact:true});
  await search.fill('قدیمی');
  const submitted=page.waitForRequest(request=>request.url().includes('/tickets/search'));
  await send.click();await submitted;await page.getByText('در حال جست‌وجو…').waitFor();
  await search.fill('خالی');await send.click();await page.getByText('تیکتی مطابق جست‌وجو پیدا نشد.').waitFor();
  const oldResponse=page.waitForResponse(response=>new URL(response.url()).searchParams.get('q')==='قدیمی');releaseSearch();await oldResponse;
  await search.fill('خطا');await send.click();await page.getByText('جست‌وجو انجام نشد؛ دوباره تلاش کنید.').waitFor();
  assert.equal(await page.getByText('نتیجهٔ قدیمی').count(),0);
  await page.keyboard.press('Escape');
  await page.getByLabel('اعلان‌ها، ۱ خوانده‌نشده',{exact:true}).click();
  await page.getByRole('link',{name:'مسئول تیکت تعیین شد'}).waitFor();
  await page.getByRole('button',{name:'خوانده شد',exact:true}).click();
  await page.getByLabel('اعلان‌ها',{exact:true}).waitFor();
  await page.reload();await page.getByLabel('اعلان‌ها',{exact:true}).waitFor();
  await page.getByLabel('اعلان‌ها',{exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'خوانده شد',exact:true}).count(),0);
  await page.getByLabel('جست‌وجوی سراسری',{exact:true}).click();
  await page.getByRole('searchbox',{name:'عبارت جست‌وجو'}).fill('تازه');
  await page.getByRole('button',{name:'جست‌وجو',exact:true}).click();
  await page.getByRole('link',{name:/نتیجهٔ تازه/}).waitFor();
  await page.evaluate(()=>{
    const key='jupiter.session',previous=JSON.parse(sessionStorage.getItem(key));
    sessionStorage.setItem(key,JSON.stringify({...previous,accessToken:'synthetic-next-account',user:{...previous.user,id:'different-user'}}));
    window.dispatchEvent(new Event('jupiter:session-refreshed'));
  });
  await page.getByLabel('جست‌وجوی سراسری',{exact:true}).click();
  assert.equal(await page.getByRole('searchbox',{name:'عبارت جست‌وجو'}).inputValue(),'');
  assert.equal(await page.getByRole('link',{name:/نتیجهٔ تازه/}).count(),0);
  await page.goto(origin+'/o/setup-test');
  await page.getByText('دریافت وضعیت راه‌اندازی ناموفق بود.').waitFor();
  assert.equal(await page.getByRole('button',{name:'راه‌اندازی سازمان',exact:true}).count(),0);
  setupUnavailable=false;
  await page.getByRole('button',{name:'تلاش مجدد',exact:true}).click();
  await page.getByRole('link',{name:'باز کردن کاتالوگ خدمات'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'راه‌اندازی سازمان',exact:true}).isDisabled(),true);
  const operatorReads=setupReads;
  await page.goto(origin+'/o/setup-test?role=requester');
  await page.getByRole('button',{name:'بررسی دوبارهٔ وضعیت'}).waitFor();
  assert.equal(await page.getByRole('button',{name:'راه‌اندازی سازمان',exact:true}).count(),0);
  assert.equal(setupReads,operatorReads);
  await page.goto(origin+'/o/reports-test/reports?role=requester');
  await page.getByRole('heading',{name:'به این بخش دسترسی ندارید'}).waitFor();
  await page.goto(origin+'/o/reports-test/nonexistent');
  await page.getByRole('heading',{name:'صفحه پیدا نشد'}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: live local UI with synthetic API; report date/CSV consistency, late responses, real download, announcement read persistence, setup and route guidance.');
}finally{await browser?.close();await web.close();}
