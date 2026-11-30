import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { afterAll, expect, it } from 'vitest';
import { hashPassword } from '../src/auth/password.js';
import { DatabaseService } from '../src/database/database.service.js';
import { PersonalWorkspaceService } from '../src/personal-workspaces/personal-workspace.service.js';
import { ProductHelpService } from '../src/help/help.service.js';
import { loadHelpSeeds, selectHelpSeeds } from '../src/help/help-seed.js';

const target=new URL(process.env.DATABASE_URL??'postgresql://localhost/invalid');
const allowed=['localhost','127.0.0.1','[::1]'].includes(target.hostname)&&/^\/goal070_tests_[a-f0-9]{32}$/.test(target.pathname);
const enabled=allowed&&process.env.JUPITER_UX_ROLE_BROWSER==='true';
const test=it.runIf(enabled);
let child:ChildProcess|undefined;
let db:DatabaseService|undefined;
afterAll(async()=>{
  if(child&&child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;}
  await db?.onModuleDestroy();
});
async function port(){
  const server=createServer();
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  const address=server.address();
  await new Promise<void>(resolve=>server.close(()=>resolve()));
  if(!address||typeof address==='string')throw new Error('Loopback test port not reserved');
  return address.port;
}

test('exercises the built Jupiter UI through real auth, data, and role boundaries',async()=>{
  db=new DatabaseService();
  const database=db;
  expect((await database.query('SELECT current_database() name')).rows[0].name).toBe(target.pathname.slice(1));
  const suffix=randomUUID().slice(0,8),activeSlug=`ux-active-${suffix}`,setupSlug=`ux-setup-${suffix}`,foreignSlug=`ux-other-${suffix}`;
  const org=async(slug:string,status:string)=>(await database.query<{id:string}>('INSERT INTO organizations(slug,name,status) VALUES($1,$2,$3) RETURNING id',[slug,slug,status])).rows[0].id;
  const active=await org(activeSlug,'active'),setup=await org(setupSlug,'setup'),foreign=await org(foreignSlug,'active');
  const password=randomBytes(18).toString('base64url');
  const hash=await hashPassword(password);
  const user=async(key:string,platform=false)=>{
    const email=`ux-${key}-${suffix}@fixture.test`;
    const {id}=(await database.query<{id:string}>('INSERT INTO users(email,display_name,password_hash,is_platform_admin) VALUES($1,$2,$3,$4) RETURNING id',[email,key,hash,platform])).rows[0];
    return {email,id};
  };
  const [platform,owner,supervisor,expert,requester,personal,other]=await Promise.all(
    ['platform','owner','supervisor','expert','requester','personal','other'].map(key=>user(key,key==='platform')),
  );
  const membership=async(member:{id:string},orgId:string,roles:string[])=>{
    const result=await database.query<{id:string}>('INSERT INTO memberships(organization_id,user_id) VALUES($1,$2) RETURNING id',[orgId,member.id]);
    await database.query('INSERT INTO membership_roles(membership_id,role_id) SELECT $1,id FROM roles WHERE code=ANY($2)',[result.rows[0].id,roles]);
  };
  await membership(owner,active,['ORG_ADMIN','ORG_OWNER']);
  await membership(owner,setup,['ORG_ADMIN','ORG_OWNER']);
  await membership(supervisor,active,['SUPERVISOR']);
  await membership(expert,active,['EXPERT']);
  await membership(requester,active,['REQUESTER']);
  await membership(requester,setup,['REQUESTER']);
  await membership(other,foreign,['REQUESTER']);
  await database.query('INSERT INTO assignment_rules(organization_id,assignee_user_id,is_active) VALUES($1,$2,true)',[active,expert.id]);
  await database.query("INSERT INTO authentication_identities(user_id,identity_type,identifier,password_hash,email_verified_at) VALUES($1,'EMAIL_PASSWORD',$2,$3,now())",[personal.id,personal.email,hash]);
  expect(await new PersonalWorkspaceService(database).ensureForEligibleUser(personal.id)).toMatchObject({workspace_type:'PERSONAL'});
  const [wizardGuide]=selectHelpSeeds(await loadHelpSeeds(join(process.cwd(),'../../docs/help')),['organization-setup-wizard']);
  const help=new ProductHelpService(database);
  const guide=await help.create(platform.id,wizardGuide.article);
  await help.publish(platform.id,guide.id,guide.revisionId);

  const apiPort=await port(),webPort=await port(),webOrigin=`http://127.0.0.1:${webPort}`;
  const api=`http://127.0.0.1:${apiPort}`;
  child=spawn(process.execPath,['dist/main.js'],{cwd:process.cwd(),windowsHide:true,stdio:'ignore',env:{
    ...process.env,NODE_ENV:'test',JWT_SECRET:randomBytes(48).toString('base64url'),API_HOST:'127.0.0.1',API_PORT:String(apiPort),
    WEB_ORIGIN:webOrigin,OBSERVABILITY_ENABLED:'false',JUPITER_WORKER_ENABLED:'false',AWS_EC2_METADATA_DISABLED:'true',
    PUBLIC_ACCOUNT_VERIFICATION_DELIVERY:'disabled',S3_BUCKET:'',S3_ENDPOINT:'',S3_ACCESS_KEY_ID:'',S3_SECRET_ACCESS_KEY:'',
  }});
  await expect.poll(async()=>{try{return (await fetch(api+'/api/v1/health/ready')).status;}catch{return 0;}},{timeout:20000}).toBe(200);
  const require=createRequire(join(process.cwd(),'../../observability/server/package.json'));
  const {chromium}=require('playwright');
  const {preview}=await import('../../../observability/server/node_modules/vite/dist/node/index.js');
  const web=await preview({root:join(process.cwd(),'../web'),preview:{host:'127.0.0.1',port:webPort,strictPort:true,proxy:{'/api':{target:api,changeOrigin:true}}}});
  const browser=await chromium.launch({channel:process.env.JUPITER_TEST_BROWSER_CHANNEL??'msedge',headless:true});
  const base=`/o/${activeSlug}`,setupBase=`/o/${setupSlug}`;
  const ticketTitle='درخواست دستی پذیرش آزمایشی';
  const internal='یادداشت فقط برای تیم آزمایشی';
  let ticketId='';
  async function view(user:{email:string},path:string,check:(page:any)=>Promise<void>){
    const context=await browser.newContext({viewport:{width:375,height:900}});
    const page=await context.newPage();page.setDefaultTimeout(15000);
    try {
      await page.goto(webOrigin+path);
      await page.locator('input[autocomplete="username"]').fill(user.email);
      await page.locator('input[autocomplete="current-password"]').fill(password);
      const login=page.waitForResponse((response:any)=>response.url().endsWith('/api/v1/auth/login'));
      await page.getByRole('button',{name:'ورود به سامانه',exact:true}).click();
      expect((await login).status()).toBe(201);
      await check(page);
      for(const width of [320,375,768,1024,1440]){
        await page.setViewportSize({width,height:900});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        expect(await page.evaluate(()=>getComputedStyle(document.documentElement).direction)).toBe('rtl');
      }
    } finally {
      await page.evaluate(async()=>{await fetch('/api/v1/auth/logout',{method:'POST',credentials:'include'});}).catch(()=>undefined);
      await context.close();
    }
  }
  try{
    const guest=await browser.newPage();
    await guest.goto(webOrigin+'/');
    await guest.getByRole('button',{name:'ورود به سامانه',exact:true}).waitFor();
    await guest.getByRole('button',{name:'ساخت حساب کاربری',exact:true}).click();
    await guest.locator('input[type=email]').waitFor();
    await guest.close();
    await view(requester,base+'/tickets?compose=1',async page=>{
      await page.getByRole('textbox',{name:'شرح درخواست',exact:true}).fill('شرح سناریوی کاملاً آزمایشی برای ثبت دستی.');
      await page.getByRole('button',{name:'جزئیات درخواست',exact:true}).click();
      await page.getByRole('textbox',{name:'عنوان درخواست',exact:true}).fill(ticketTitle);
      const posted=page.waitForResponse((response:any)=>response.url().endsWith('/api/v1/tickets/requests')&&response.request().method()==='POST');
      await page.getByRole('button',{name:'ثبت درخواست',exact:true}).click();
      const response=await posted;expect(response.status()).toBe(201);
      ticketId=(await response.json()).id;
      await page.getByRole('heading',{name:ticketTitle,exact:true}).waitFor();
    });
    const route=base+`/tickets/${ticketId}?tab=conversation`;
    await view(expert,route,async page=>{
      await page.getByRole('heading',{name:ticketTitle,exact:true}).waitFor();
      await page.getByRole('button',{name:'یادداشت داخلی',exact:true}).click();
      await expect.poll(()=>page.locator('.reply-composer input[type=file]').count()).toBe(0);
      await page.getByRole('textbox',{name:'متن یادداشت داخلی'}).fill(internal);
      await page.getByRole('button',{name:'ثبت یادداشت داخلی'}).click();
      await page.getByText(internal,{exact:true}).waitFor();
    });
    await view(requester,route,async page=>{
      await page.getByRole('heading',{name:ticketTitle,exact:true}).waitFor();
      expect(await page.getByText(internal,{exact:true}).count()).toBe(0);
      expect(await page.getByRole('button',{name:'یادداشت داخلی',exact:true}).count()).toBe(0);
    });
    await view(other,route,async page=>{await page.getByRole('heading',{name:'فضای کاری در دسترس نیست'}).waitFor();});
    await view(supervisor,base+'/reports',async page=>{
      await page.getByText('بازهٔ نمایش و CSV:',{exact:false}).waitFor();
      const download=page.waitForEvent('download');
      await page.getByRole('button',{name:'دریافت CSV بازهٔ نمایش‌داده‌شده'}).click();
      expect((await download).suggestedFilename()).toMatch(/^jupiter-report-/);
    });
    await view(owner,setupBase,async page=>{
      await page.getByRole('heading',{name:'برای شروع کار چه چیزی لازم است؟'}).waitFor();
      const article=page.waitForResponse((response:any)=>response.url().endsWith('/help/articles/organization-setup-wizard'));
      await page.getByRole('button',{name:'راهنمای راه‌اندازی سازمان'}).click();
      expect((await article).status()).toBe(200);
      await page.getByRole('dialog',{name:'راهنمای راه‌اندازی سازمان'}).locator('.jupiter-article-body').waitFor();
    });
    await view(requester,setupBase,async page=>{
      await page.getByRole('button',{name:'بررسی دوبارهٔ وضعیت'}).waitFor();
      expect(await page.getByRole('button',{name:'راه‌اندازی سازمان',exact:true}).count()).toBe(0);
    });
    await view(personal,'/personal/services',async page=>{
      await page.getByRole('heading',{name:'ظرفیت و بسته‌های شما'}).waitFor();
    });
    await view(platform,'/platform?section=applications',async page=>{
      await page.getByRole('heading',{name:'صف درخواست‌های سازمان'}).waitFor();
    });
  } finally{
    await browser.close();
    await new Promise<void>(resolve=>web.httpServer.close(()=>resolve()));
  }
},150000);
