import assert from 'node:assert/strict';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require=createRequire(new URL('../observability/server/package.json',import.meta.url));
const {chromium}=require('playwright');
const {preview}=await import('../observability/server/node_modules/vite/dist/node/index.js');
const socket=createServer();
await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
const {port}=socket.address();
await new Promise(resolve=>socket.close(resolve));
const root=fileURLToPath(new URL('../apps/web/',import.meta.url));
const server=await preview({root,preview:{host:'127.0.0.1',port,strictPort:true}});
const origin=`http://127.0.0.1:${port}`;
let browser;
try{
  browser=await chromium.launch({channel:process.env.JUPITER_TEST_BROWSER_CHANNEL??'msedge',headless:true});
  const page=await browser.newPage({viewport:{width:375,height:900}});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const body='## قدم اول\n\n- بخش نخست\n- بخش دوم\n\n<img src=x>\n\n`'+('VeryLongIdentifier'.repeat(12))+'`';
  const intro={slug:'getting-started',title:'شروع کار',summary:'شروع با ژوپیتر',category:'شروع',tags:[],version:1,publishedAt:'2026-01-01',content:body};
  const quota={...intro,slug:'commercial-allowances',title:'سهمیهٔ اقدامات هوشمند',category:'تجاری'};
  const wizard={...intro,slug:'organization-setup-wizard',title:'راهنمای راه‌اندازی آزمایشی'};
  const published={id:'published-fixture',title:'مقالهٔ منتشرشده نمونه',body,status:'PUBLISHED',published_at:'2026-01-01'};
  let draft={id:'draft-fixture',title:'پیشنهاد نمونه',body:'پیش‌نویس آزمایشی',status:'DRAFT'};
  let unavailable=true,contextRequests=0,editCalls=0,workspaceCalls=0;
  await page.addInitScript(()=>{
    const role=new URLSearchParams(location.search).get('role')==='owner'?'ORG_OWNER':'REQUESTER';
    const member={organization_id:'help-org',organization_slug:'help-test',organization_name:'سازمان آزمایشی',organization_status:'active',workspace_type:'ORGANIZATION',role_codes:role==='ORG_OWNER'?[role,'ORG_ADMIN']:[role]};
    const setup={...member,organization_id:'setup-org',organization_slug:'setup-test',organization_status:'setup'};
    sessionStorage.setItem('jupiter.session',JSON.stringify({accessToken:'local-fixture',user:{id:role,displayName:'کاربر آزمایشی',memberships:[member,setup]}}));
  });
  await page.route('**/api/v1/**',async route=>{
    const req=route.request(),url=new URL(req.url()),path=url.pathname.replace('/api/v1','');
    const json=(data,status=200)=>route.fulfill({status,json:data});
    if(path==='/help/articles'){
      const feature=url.searchParams.get('relatedFeature');
      if(feature==='ORGANIZATION_SETUP_WIZARD'){
        contextRequests++;
        return unavailable?json({},503):json([wizard]);
      }
      return json(url.searchParams.get('q')==='سهمیه'?[quota]:[intro,quota]);
    }
    if(path.startsWith('/help/articles/')){
      const article=[wizard,intro,quota].find(item=>path.endsWith('/'+item.slug));
      return article?json(article):json({},404);
    }
    if(path==='/knowledge/workspace'){workspaceCalls++;return json([draft]);}
    if(path==='/knowledge/draft-fixture'&&req.method()==='POST'){
      editCalls++;draft={...draft,...req.postDataJSON()};return json(draft);
    }
    if(path.endsWith('/revisions'))return json([{version:2,created_at:'2026-01-02'}]);
    if(path==='/knowledge')return json(url.searchParams.get('q')==='خالی'?[]:[published]);
    if(path.startsWith('/appearance')||path.endsWith('/notifications/events'))return json({},404);
    return json([]);
  });
  const assertLayout=async()=>{
    for(const width of [320,375,768,1024,1440]){
      await page.setViewportSize({width,height:900});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`help overflow at ${width}`);
      assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).direction),'rtl');
    }
  };
  await page.goto(origin+'/o/help-test/help');
  await page.getByRole('button',{name:'شروع',exact:true}).click();
  await page.getByRole('searchbox',{name:'جست‌وجوی راهنما'}).fill('سهمیه');
  await page.getByRole('button',{name:'جست‌وجو',exact:true}).click();
  await page.getByRole('button',{name:/سهمیهٔ اقدامات هوشمند/}).click();
  const heading=page.getByRole('heading',{name:quota.title,exact:true});
  await heading.waitFor();
  assert.equal(await heading.evaluate(item=>item===document.activeElement),true);
  assert.ok(page.url().includes('article=commercial-allowances'));
  await page.getByRole('heading',{name:'قدم اول'}).waitFor();
  assert.equal(await page.locator('.jupiter-article-body img').count(),0);
  assert.equal(await page.locator('.jupiter-article-body li').count(),2);
  await assertLayout();
  await page.reload();await heading.waitFor();

  await page.goto(origin+'/o/setup-test');
  const helpButton=page.getByRole('button',{name:'راهنمای راه‌اندازی سازمان'});
  await helpButton.click();
  const dialog=page.getByRole('dialog',{name:'راهنمای راه‌اندازی سازمان'});
  await dialog.getByRole('alert').waitFor();
  unavailable=false;await dialog.getByRole('button',{name:'تلاش مجدد',exact:true}).click();
  await dialog.getByRole('heading',{name:wizard.title}).waitFor();
  assert.ok(contextRequests>=2);
  await assertLayout();
  await page.keyboard.press('Escape');
  assert.equal(await helpButton.evaluate(item=>item===document.activeElement),true);

  await page.goto(origin+'/o/help-test/knowledge');
  await page.getByRole('button',{name:/مقالهٔ منتشرشده نمونه/}).click();
  await page.getByRole('heading',{name:published.title}).waitFor();
  assert.equal(workspaceCalls,0);
  await assertLayout();
  await page.getByRole('searchbox',{name:'جست‌وجوی دانش‌نامه'}).fill('خالی');
  await page.getByRole('button',{name:'جست‌وجو',exact:true}).click();
  await page.getByText('مقالهٔ منتشرشده‌ای مطابق جست‌وجو نیست.').waitFor();
  assert.equal(await page.getByRole('heading',{name:published.title}).count(),0);

  await page.goto(origin+'/o/help-test/knowledge?role=owner');
  await page.getByRole('button',{name:/پیشنهاد نمونه/}).click();
  await page.getByRole('button',{name:'ویرایش و مدیریت مقاله'}).click();
  await page.getByText('تاریخچهٔ نسخه‌ها',{exact:true}).click();
  await page.getByText(/نسخه ۲/).waitFor();
  await page.getByLabel('عنوان',{exact:true}).fill('پیشنهاد اصلاح‌شده');
  assert.equal(await page.getByRole('button',{name:'ارسال برای بازبینی'}).isDisabled(),true);
  await page.getByRole('button',{name:'ذخیره پیش‌نویس'}).click();
  await page.getByRole('heading',{name:'پیشنهاد اصلاح‌شده'}).waitFor();
  assert.equal(editCalls,1);
  assert.deepEqual(errors,[]);
  console.log('PASS: production build; Help search/deep link, safe structured reading, contextual Help retry/focus, knowledge role/list/draft, RTL/no overflow at five widths.');
}finally{
  await browser?.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
}
