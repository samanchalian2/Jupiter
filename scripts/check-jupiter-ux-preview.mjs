import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const require=createRequire(new URL('../observability/server/package.json',import.meta.url));
const {chromium}=require('playwright');
const mode=process.argv[2]??'preview';
assert.ok(['preview','preview-zoom','main-public'].includes(mode),'Unsupported acceptance target');
const zoom=mode==='preview-zoom';
const origin=mode==='main-public'?'https://jupiter.arandi.io':'http://172.20.190.16:8088';
const widths=[375,768,1024,1440];
const ms=()=>Math.round(performance.now());
let browser,context;
try{
  if(zoom){
    // An empty userDataDir creates a temporary profile. Change the browser's
    // own zoom preference there, not CSS, pinch zoom or the user's profile.
    context=await chromium.launchPersistentContext('',{channel:'chrome',headless:true,viewport:null,args:['--window-size=1280,950']});
    const settings=await context.newPage();
    await settings.goto('chrome://settings/appearance');
    const result=await settings.evaluate(async()=>{
      const read=()=>new Promise(resolve=>chrome.settingsPrivate.getDefaultZoom(resolve));
      const before=await read();
      chrome.settingsPrivate.setDefaultZoom(2);
      return {before,after:await read()};
    });
    assert.deepEqual(result,{before:1,after:2});
    await settings.close();
  }else{
    browser=await chromium.launch({channel:process.env.JUPITER_TEST_BROWSER_CHANNEL??'msedge',headless:true});
    context=await browser.newContext({viewport:{width:1440,height:950}});
  }
  const page=await context.newPage();
  page.setDefaultTimeout(15000);
  const failures=[];
  const unexpectedWrites=[];
  page.on('pageerror',error=>failures.push(error.name));
  if(mode!=='main-public')await context.route(origin+'/api/v1/**',route=>{
    const request=route.request(),path=new URL(request.url()).pathname;
    if(['GET','HEAD','OPTIONS'].includes(request.method())||['/api/v1/auth/login','/api/v1/auth/refresh','/api/v1/auth/logout'].includes(path))return route.continue();
    if(!path.includes('/observability/'))unexpectedWrites.push(request.method());
    return route.abort();
  });
  const reflow=async(label,locator)=>{
    if(zoom)return;
    await page.setViewportSize({width:320,height:950});
    assert.equal(await locator.isVisible(),true,`${label}: control not visible at 320 CSS px`);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${label}: document overflow at 320 CSS px`);
  };
  const check=async(path,ready)=>{
    await page.goto(origin+path,{waitUntil:'domcontentloaded'});
    await ready().first().waitFor();
    if(zoom){
      const result=await page.evaluate(()=>({direction:getComputedStyle(document.documentElement).direction,width:document.documentElement.scrollWidth,viewport:innerWidth,scale:devicePixelRatio}));
      assert.equal(result.direction,'rtl');
      assert.ok(result.scale>=2&&result.viewport<650,`Zoom was not applied: ${JSON.stringify(result)}`);
      assert.ok(result.width<=result.viewport,`Horizontal overflow at browser zoom 200% on ${path.replace(/\/o\/[^/]+/,'/o/{slug}')}: ${result.width}`);
      console.log(JSON.stringify({route:path.replace(/\/o\/[^/]+/,'/o/{slug}'),browserZoom:200,viewport:result.viewport,rtl:true,overflow:false}));
      return;
    }
    const sizes=[];
    for(const width of widths){
      await page.setViewportSize({width,height:950});
      const state=await page.evaluate(()=>({direction:getComputedStyle(document.documentElement).direction,width:document.documentElement.scrollWidth}));
      assert.equal(state.direction,'rtl');
      assert.ok(state.width<=width,`Horizontal overflow at ${width} on ${path.replace(/\/o\/[^/]+/,'/o/{slug}')}: ${state.width}`);
      sizes.push(width);
    }
    console.log(JSON.stringify({route:path.replace(/\/o\/[^/]+/,'/o/{slug}'),widths:sizes,rtl:true,overflow:false}));
  };
  if(mode==='main-public'){
    await check('/',()=>page.getByRole('button',{name:'ورود به سامانه',exact:true}));
    await check('/platform',()=>page.getByRole('button',{name:'ورود به سامانه',exact:true}));
    await page.getByRole('button',{name:'ساخت حساب کاربری',exact:true}).click();
    await page.locator('input[type=email]').waitFor();
    assert.deepEqual(failures,[]);
    console.log(JSON.stringify({mainPublic:true,validTLS:true,registrationForm:true,authenticated:false}));
  }else{
  const store=await readFile(new URL('../securedata/secureinfo.md',import.meta.url),'utf8');
  const entry=/^Username:[ \t]*admin@jupiter\.local[ \t]*\r?\nPassword:[ \t]*([^\r\n]+)/m.exec(store);
  if(!entry)throw new Error('Protected Preview login entry unavailable');
  const password=entry[1].trim().replace(/^`|`$/g,'');
  await check('/platform',()=>page.getByRole('button',{name:'ورود به سامانه',exact:true}));
  const username=page.locator('input[autocomplete="username"]');
  const secret=page.locator('input[autocomplete="current-password"]');
  assert.equal(new URL(page.url()).origin,origin);
  await username.fill('admin@jupiter.local');
  await secret.fill(password);
  const login=page.waitForResponse(response=>new URL(response.url()).pathname==='/api/v1/auth/login');
  await page.getByRole('button',{name:'ورود به سامانه',exact:true}).click();
  const auth=await login;
  assert.ok(auth.ok(),`Preview login failed (HTTP ${auth.status()})`);
  const session=await auth.json();
  assert.equal(session.user?.platformAdmin,true);
  const summaries=(session.user.memberships??[]).map(({workspace_type,organization_status,role_codes})=>({workspace_type,organization_status,role_codes}));
  console.log(JSON.stringify({actualLocalLogin:true,platformAdmin:true,memberships:summaries}));
  try{
    await check('/platform?section=applications',()=>page.getByRole('heading',{name:'صف درخواست‌های سازمان'}));
    const startFilter=ms();
    const stateFilter=page.getByRole('combobox',{name:'وضعیت',exact:true});
    await stateFilter.selectOption('UNDER_REVIEW');
    assert.equal(new URL(page.url()).searchParams.get('applicationStatus'),'UNDER_REVIEW');
    await page.getByRole('button',{name:'پاک‌کردن فیلترها',exact:true}).click();
    assert.equal(await stateFilter.inputValue(),'ALL');
    await reflow('Applications',stateFilter);
    console.log(JSON.stringify({scriptedTask:'filter and reset applications',actions:2,elapsedMs:ms()-startFilter,reflowWidth:zoom?undefined:320}));
    await check('/platform?section=orgs',()=>page.getByRole('heading',{name:'فهرست فضاهای کاری'}));
    if(!zoom)await page.setViewportSize({width:375,height:950});
    const create=page.getByRole('button',{name:'ساخت سازمان',exact:true});
    const startCreate=ms();
    await create.focus();await page.keyboard.press('Enter');
    const modal=page.getByRole('dialog',{name:'ساخت سازمان',exact:true});
    await modal.waitFor();
    assert.equal(await modal.evaluate(element=>element.matches(':modal')&&element.contains(document.activeElement)),true);
    const cdp=await context.newCDPSession(page);
    const {nodes}=await cdp.send('Accessibility.getFullAXTree');
    assert.ok(nodes.some(node=>node.role?.value==='dialog'&&node.name?.value==='ساخت سازمان'&&!node.ignored));
    await page.keyboard.press('Tab');
    assert.equal(await modal.evaluate(element=>element.contains(document.activeElement)),true);
    await page.keyboard.press('Escape');
    assert.equal(await create.evaluate(element=>element===document.activeElement),true);
    const drawer=page.getByRole('button',{name:'بازکردن منو',exact:true});
    await drawer.focus();await page.keyboard.press('Enter');
    const bounds=await page.getByRole('dialog',{name:'منوی اصلی'}).boundingBox();
    assert.ok(bounds&&Math.abs(bounds.x+bounds.width-await page.evaluate(()=>innerWidth))<2);
    await page.keyboard.press('Escape');
    assert.equal(await drawer.evaluate(element=>element===document.activeElement),true);
    console.log(JSON.stringify({keyboard:'Enter/Tab/Escape',rightDrawer:true,adminDialogFocusRestore:true,chromiumAXNamedDialog:true,scriptedTask:'open and cancel organization creation',actions:3,elapsedMs:ms()-startCreate}));
    await check('/platform?section=users',()=>page.getByRole('heading',{name:'کاربران پلتفرم'}));
    await check('/platform?section=commercial&area=assist',()=>page.getByRole('heading',{name:'صف رسیدگی تیم ژوپیتر'}));
    await check('/platform?section=help',()=>page.getByRole('heading',{name:'راهنمای محصول'}));
    const tenant=(session.user.memberships??[]).find(m=>m.organization_slug&&m.workspace_type!=='PERSONAL'&&m.organization_status==='active'&&m.role_codes.includes('ORG_ADMIN'));
    const owner=tenant?.role_codes.includes('ORG_OWNER');
    if(tenant){
      const base='/o/'+encodeURIComponent(tenant.organization_slug);
      await check(base+'/admin/members',()=>page.getByRole('heading',{name:'اعضای سازمان'}));
      const memberSearch=page.getByRole('searchbox',{name:'جست‌وجوی اعضا'});
      const startMember=ms();
      await memberSearch.fill('ux-fixture-no-match-20261201');
      await page.getByText('عضوی مطابق فیلترها نیست.',{exact:true}).waitFor();
      await page.getByRole('button',{name:'پاک‌کردن فیلترها',exact:true}).click();
      assert.equal(await memberSearch.inputValue(),'');
      await reflow('Members',memberSearch);
      console.log(JSON.stringify({scriptedTask:'find no members and reset',actions:2,elapsedMs:ms()-startMember,reflowWidth:zoom?undefined:320}));
      await check(base+'/admin/automation',()=>page.getByRole('heading',{name:'سیاست‌های SLA'}));
      const startSla=ms();
      await page.getByRole('button',{name:'تنظیم SLA اولویت بالا',exact:true}).click();
      const slaForm=page.getByRole('form',{name:'تنظیم سیاست SLA'});
      await slaForm.waitFor();
      await slaForm.getByRole('button',{name:'انصراف',exact:true}).click();
      assert.equal(await slaForm.count(),0);
      await reflow('SLA',page.getByRole('button',{name:'تنظیم SLA اولویت بالا',exact:true}));
      console.log(JSON.stringify({scriptedTask:'open and cancel SLA policy',actions:2,elapsedMs:ms()-startSla,reflowWidth:zoom?undefined:320}));
      await check(base+'/admin/directory',()=>page.getByRole('heading',{name:'Connector Active Directory'}));
      await check(base+'/tickets',()=>page.getByRole('heading',{name:'مدیریت تیکت‌ها'}));
      await check(base+'/reports',()=>page.getByRole('heading',{name:'عملکرد خدمات'}));
      await check(base+'/knowledge',()=>page.getByRole('heading',{name:'مقاله‌های سازمان'}));
      await check(base+'/help',()=>page.getByRole('heading',{name:'راهنمای ژوپیتر'}));
      if(owner)await check(base+'/admin/commercial',()=>page.getByRole('heading',{name:'سهمیه و پشتیبانی'}));
    }
    const personal=(session.user.memberships??[]).find(m=>m.workspace_type==='PERSONAL'&&m.organization_status==='active');
    if(personal)await check('/personal/tickets',()=>page.getByRole('heading',{name:'درخواست‌های من'}));
    assert.deepEqual(failures,[]);
    assert.deepEqual(unexpectedWrites,[]);
  }finally{
    const out=await page.evaluate(async()=>{
      const response=await fetch('/api/v1/auth/logout',{method:'POST',credentials:'include'});
      sessionStorage.removeItem('jupiter.session');
      return response.ok;
    }).catch(()=>false);
    console.log(JSON.stringify({testSessionRevoked:out,customerWrites:0}));
  }
  }
}finally{await context?.close();await browser?.close();}
