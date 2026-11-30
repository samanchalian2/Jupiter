import assert from 'node:assert/strict';
import {createServer as reservePort} from 'node:net';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const require=createRequire(new URL('../observability/server/package.json',import.meta.url));
const {chromium}=require('playwright');
const {createServer}=await import('../observability/server/node_modules/vite/dist/node/index.js');
const baseline=process.env.JUPITER_ADMIN_LAYOUT_BASELINE==='1';
const screenshotDir=process.env.JUPITER_ADMIN_LAYOUT_ARTIFACTS;
const webRoot=fileURLToPath(new URL('../apps/web/',import.meta.url));
const oldFiles=new Set(['App.tsx','PlatformPro.tsx','OrganizationAdminConsole.tsx','PlatformAssistControls.tsx','SlaPolicyEditor.tsx','design-system.css','ui.tsx','workspaceState.ts']);
const listener=reservePort();
await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
const {port}=listener.address();
await new Promise(resolve=>listener.close(resolve));
const web=await createServer({root:webRoot,cacheDir:join(webRoot,'node_modules',baseline?'.vite-admin-before':'.vite-admin-after'),plugins:baseline?[{
  name:'ux-before-source',enforce:'pre',load(id){
    const url=id.replaceAll('\\','/');
    const filename=url.split('/').at(-1);
    if(url.includes('/apps/web/src/')&&oldFiles.has(filename)){
      return execFileSync('git',['show',`15bae2a:apps/web/src/${filename}`],{cwd:webRoot,encoding:'utf8'});
    }
  },
}]:[],
  define:{'import.meta.env.VITE_API_URL':JSON.stringify('/api/v1')},server:{host:'127.0.0.1',port,strictPort:true}});
const origin=`http://127.0.0.1:${port}`, slug='long-org-fixture';
const organizationName='شرکت آزمایشی با نام سازمان بسیار طولانی برای آزمون نمایش تلفن همراه';
const members=[{id:'m1',user_id:'u1',display_name:'عضو آزمایشی صحرا',email:'very-long-technical-name@fixture-example.test',username:'sahra-test',status:'active',roles:['REQUESTER']},
  {id:'m2',user_id:'u2',display_name:'عضو آزمایشی دوم',email:'test@fixture.invalid',status:'inactive',roles:['EXPERT']}];
const applications=[{id:'40f6e0e1-32fe-43a0-9a75-20d00d05ff18',organizationName,contactName:'متقاضی نمونه',
  applicant:{displayName:'کاربر آزمایشی',email:'applicant@fixture.invalid'},details:{description:'شرح آزمایشی'},status:'UNDER_REVIEW'}];
const organizations=[{id:'org-a',name:organizationName,slug,status:'active',workspace_type:'ORGANIZATION',has_active_owner:true,created_at:'2026-01-01'}];
let policy={id:'one',name:'اولویت بالا',priority:'HIGH',first_response_minutes:30,resolution_minutes:90,warning_minutes:15,escalation_role:'SUPERVISOR',is_active:true};
const posts=[],errors=[];
let browser;
try{
  await web.listen();
  browser=await chromium.launch({channel:process.env.JUPITER_TEST_BROWSER_CHANNEL??'msedge',headless:true});
  const page=await browser.newPage({viewport:{width:375,height:900}});
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(({slug,organizationName})=>sessionStorage.setItem('jupiter.session',JSON.stringify({
    accessToken:'synthetic-local-session',user:{id:'local-user',displayName:'مدیر آزمایشی',platformAdmin:true,memberships:[
      {organization_id:'org-a',organization_name:organizationName,organization_slug:slug,workspace_type:'ORGANIZATION',organization_status:'active',role_codes:['ORG_ADMIN','ORG_OWNER']},
    ]},
  })),{slug,organizationName});
  await page.route('**/api/v1/**',async route=>{
    const request=route.request(),path=new URL(request.url()).pathname.replace('/api/v1','');
    let data=[];
    if(request.method()==='POST'){
      const body=request.postDataJSON();posts.push({path,body});
      if(path==='/sla/policies')policy={...policy,first_response_minutes:body.firstResponseMinutes};
      if(path==='/admin/members/m1')members[0].display_name=body.displayName;
      return route.fulfill({json:{}});
    }
    if(path==='/admin/members')data=members;
    if(path==='/platform/organization-applications')data=applications;
    if(path==='/platform/organization-applications/verification-readiness')data={configured:false,reasonCode:'DELIVERY_DISABLED',recentOutcomes:[]};
    if(path==='/admin/platform/organizations')data=organizations;
    if(path==='/admin/platform/users')data=[{id:'u1',is_active:true,display_name:organizationName,email:'long-owner@example.invalid'}];
    if(path==='/sla/policies')data=[policy];
    if(path==='/sla/calendar')data={timezone:'Asia/Tehran',workdays:[1,2],start_minute:480,end_minute:1020};
    if(path==='/admin/branding')data={logo_url:null};
    if(path.startsWith('/appearance'))return route.fulfill({status:404,json:{}});
    return route.fulfill({json:data});
  });
  const open=path=>page.goto(origin+path);
  const routes=[
    ['/platform?section=applications','صف درخواست‌های سازمان','applications'],
    ['/platform?section=orgs',baseline?'سازمان‌ها و فضاهای کاری':'فهرست فضاهای کاری','organizations'],
    [`/o/${slug}/admin/members`,'اعضای سازمان','members'],
    [`/o/${slug}/admin/automation`,'سیاست‌های SLA','sla'],
  ];
  if(screenshotDir)await mkdir(screenshotDir,{recursive:true});
  for(const [path,heading,name] of routes){
    await open(path);await page.getByRole('heading',{name:heading,exact:true}).waitFor();
    if(name==='members')await page.getByText('عضو آزمایشی صحرا',{exact:true}).waitFor();
    if(name==='applications'||name==='organizations')await page.getByRole('cell',{name:organizationName,exact:false}).first().waitFor();
    for(const width of [320,375,768,1024,1440]){
      await page.setViewportSize({width,height:900});
      await page.locator('.app-shell').waitFor();
      const layout=await page.evaluate(()=>({direction:getComputedStyle(document.querySelector('.app-shell')).direction,width:document.documentElement.scrollWidth}));
      assert.equal(layout.direction,'rtl');if(!baseline)assert.ok(layout.width<=width,`${path}: ${layout.width} > ${width}`);
      if(screenshotDir&&[375,1440].includes(width)){
        await page.evaluate(()=>document.fonts.ready.then(()=>undefined));
        await page.screenshot({path:join(screenshotDir,`${baseline?'before':'after'}-${name}-${width}.png`),fullPage:true});
      }
    }
  }
  if(baseline){console.log('PASS: baseline route evidence (not functional acceptance).');process.exitCode=0;}
  else {
  await page.setViewportSize({width:375,height:900});
  await open(routes[0][0]);
  const mobile=page.getByRole('button',{name:'بازکردن منو',exact:true});
  await mobile.click();
  const drawer=page.getByRole('dialog',{name:'منوی اصلی'});
  const drawerBox=await drawer.boundingBox();
  assert.ok(Math.abs(drawerBox.x+drawerBox.width-375)<2);
  assert.equal(await page.evaluate(()=>document.querySelector('.mobile-drawer').matches(':modal')),true);
  await page.keyboard.press('Escape');
  assert.equal(await mobile.evaluate(el=>document.activeElement===el),true);
  await page.getByRole('combobox',{name:'وضعیت',exact:true}).selectOption('UNDER_REVIEW');
  await page.getByRole('button',{name:'ادامه بررسی'}).click();
  let modal=page.getByRole('dialog');
  await modal.getByRole('button',{name:'تأیید و ساخت سازمان'}).waitFor();
  assert.equal(await modal.getByRole('textbox',{name:'شناسهٔ خودکار سازمان'}).getAttribute('readonly'),'');
  assert.equal(await page.evaluate(()=>document.querySelector('dialog').matches(':modal')),true);
  assert.equal(await page.evaluate(()=>{
    document.querySelector('.platform-filter-toolbar input')?.focus();
    return document.querySelector('dialog')?.contains(document.activeElement);
  }),true);
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('button',{name:'ادامه بررسی'}).evaluate(el=>document.activeElement===el),true);

  await open(routes[1][0]);
  await page.getByRole('searchbox',{name:'جست‌وجوی سازمان'}).fill('آزمایشی');
  await page.getByRole('button',{name:'ساخت سازمان',exact:true}).click();
  modal=page.getByRole('dialog',{name:'ساخت سازمان'});
  await modal.getByRole('textbox',{name:'نام نمایشی سازمان'}).waitFor();
  assert.equal(await modal.getByText('ساخت فوری سازمان فعال بدون مالک').isVisible(),false);
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('searchbox',{name:'جست‌وجوی سازمان'}).inputValue(),'آزمایشی');
  await page.getByRole('button',{name:'مدیریت',exact:true}).click();
  await page.getByRole('complementary',{name:`مدیریت ${organizationName}`}).waitFor();
  await page.getByText('تغییر وضعیت یا بازیابی فضا',{exact:true}).click();
  const suspend=page.getByRole('button',{name:'تعلیق فضای کاری',exact:true});
  await suspend.click();
  await page.getByRole('alertdialog',{name:'تعلیق سازمان'}).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await suspend.evaluate(el=>document.activeElement===el),true);
  assert.equal(posts.length,0);

  await open(routes[2][0]);
  await page.getByRole('button',{name:'مدیریت عضو آزمایشی صحرا'}).waitFor();
  await page.getByRole('searchbox',{name:'جست‌وجوی اعضا'}).fill('SAHRA');
  assert.equal(await page.getByRole('row').count(),2);
  await page.getByRole('button',{name:'مدیریت عضو آزمایشی صحرا'}).click();
  modal=page.getByRole('dialog');
  await modal.getByRole('textbox',{name:'نام',exact:true}).fill('نام اصلاح‌شده');
  await modal.getByRole('button',{name:'ذخیره اطلاعات عضو'}).click();
  await modal.getByText('اطلاعات عضو ذخیره شد.').waitFor();
  assert.deepEqual(posts.map(item=>item.path),['/admin/members/m1']);
  await modal.getByText('تنظیم رمز موقت',{exact:true}).click();
  await modal.getByLabel('رمز موقت جدید').fill('Synthetic8!');
  await modal.getByRole('button',{name:'ثبت رمز موقت'}).click();
  await modal.getByText('رمز موقت تنظیم شد و نشست‌های فعال باطل شدند.').waitFor();
  assert.deepEqual(posts.map(item=>item.path),['/admin/members/m1','/admin/members/m1/reset-password']);
  await page.keyboard.press('Escape');

  await open(routes[3][0]);
  await page.getByRole('button',{name:'تنظیم SLA اولویت بالا'}).click();
  await page.getByLabel('پاسخ اولیه (دقیقه)',{exact:true}).fill('45');
  await page.getByRole('button',{name:'ذخیرهٔ سیاست SLA'}).click();
  await page.getByText('سیاست اولویت «بالا» ذخیره شد.').waitFor();
  assert.equal(posts.at(-1).body.firstResponseMinutes,45);
  assert.deepEqual(errors,[]);
  console.log('PASS: real local browser, synthetic API; four admin routes at 320/375/768/1024/1440, right drawer, focus restore, search, separate member writes, SLA save.');
  }
}finally{await browser?.close();await web.close();}
