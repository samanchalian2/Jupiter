import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const origin='http://172.20.190.16:8088';
const checks={
  REQUESTER:[['/tickets','درخواست‌های من']],
  EXPERT:[['/tickets','مدیریت تیکت‌ها']],
  SUPERVISOR:[['/tickets','مدیریت تیکت‌ها'],['/reports','عملکرد خدمات']],
  ORG_OWNER:[['/admin/members','اعضای سازمان'],['/admin/automation','سیاست‌های SLA'],['/admin/commercial','سهمیه و پشتیبانی']],
  PERSONAL:[['/tickets','درخواست‌های من'],['/services','ظرفیت و بسته‌های شما']],
};

export function validateManifest(data,organizationOnly=false){
  if(!Array.isArray(data)||data.length!==(organizationOnly?4:5))throw new Error(organizationOnly?'Exactly four dedicated organization fixtures are required.':'Exactly five dedicated role fixtures are required.');
  const roles=new Set(),users=new Set();
  for(const entry of data){
    if(!entry||!Object.hasOwn(checks,entry.role)||(organizationOnly&&entry.role==='PERSONAL')||roles.has(entry.role)||
      typeof entry.identifier!=='string'||!/^[a-z0-9._-]+@(?:[a-z0-9-]+\.)*(?:test|invalid)$/i.test(entry.identifier)||users.has(entry.identifier.toLowerCase())||
      typeof entry.password!=='string'||entry.password.length<8||
      (entry.role!=='PERSONAL'&&(typeof entry.slug!=='string'||!/^ux-acceptance-[a-z0-9-]{3,48}$/.test(entry.slug))))throw new Error('Role fixture manifest contains an invalid entry.');
    roles.add(entry.role);users.add(entry.identifier.toLowerCase());
  }
  return data;
}

async function main(){
  const organizationOnly=process.argv.includes('--organization-only');
  const candidateCss=process.argv.includes('--candidate-css');
  const dist=new URL('../apps/web/dist/',import.meta.url);
  const index=candidateCss?await readFile(new URL('index.html',dist),'utf8'):'';
  const cssPath=index.match(/href="\/(assets\/index-[a-zA-Z0-9_-]+\.css)"/)?.[1];
  if(candidateCss&&!cssPath)throw new Error('Production candidate stylesheet not found.');
  const stylesheet=cssPath?await readFile(new URL(cssPath,dist),'utf8'):null;
  const filename=organizationOnly?'ux-preview-org-roles.json':'ux-preview-roles.json';
  const manifestUrl=new URL('../.local/'+filename,import.meta.url);
  let manifest;
  try{manifest=validateManifest(JSON.parse(await readFile(manifestUrl,'utf8')),organizationOnly);}
  catch(error){
    console.error(error?.code==='ENOENT'?`Dedicated Preview fixture manifest not present: .local/${filename}`:'Dedicated Preview fixture manifest is malformed.');
    process.exitCode=2;return;
  }
  const require=createRequire(new URL('../observability/server/package.json',import.meta.url));
  const {chromium}=require('playwright');
  const browser=await chromium.launch({channel:process.env.JUPITER_TEST_BROWSER_CHANNEL??'msedge',headless:true});
  let failures=0;
  try{
    for(const entry of manifest){
      const context=await browser.newContext({viewport:{width:1440,height:950}});
      const unexpectedWrites=[];
      let loggedIn=false,phase='login',page;
      try{
        await context.route(origin+'/api/v1/**',route=>{
          const request=route.request(),path=new URL(request.url()).pathname;
          if(['GET','HEAD','OPTIONS'].includes(request.method())||['/api/v1/auth/login','/api/v1/auth/refresh','/api/v1/auth/logout'].includes(path))return route.continue();
          if(!path.includes('/observability/'))unexpectedWrites.push(request.method());
          return route.abort();
        });
        page=await context.newPage();
        page.setDefaultTimeout(15000);
        const base=entry.role==='PERSONAL'?'/personal':'/o/'+entry.slug;
        await page.goto(origin+base+checks[entry.role][0][0]);
        assert.equal(new URL(page.url()).origin,origin);
        await page.locator('input[autocomplete="username"]').fill(entry.identifier);
        await page.locator('input[autocomplete="current-password"]').fill(entry.password);
        const response=page.waitForResponse(item=>item.url()===origin+'/api/v1/auth/login');
        await page.getByRole('button',{name:'ورود به سامانه',exact:true}).click();
        const auth=await response;
        assert.ok(auth.ok());
        loggedIn=true;
        const value=await auth.json();
        phase='membership';
        assert.equal(Boolean(value.user?.platformAdmin),false);
        const members=value.user?.memberships??[];
        const selected=members.find(member=>entry.role==='PERSONAL'?member.workspace_type==='PERSONAL':member.workspace_type==='ORGANIZATION'&&member.organization_slug===entry.slug);
        assert.equal(members.length,1);
        assert.equal(selected?.organization_status,'active');
        const expectedRoles=entry.role==='PERSONAL'?['REQUESTER']:entry.role==='ORG_OWNER'?['ORG_ADMIN','ORG_OWNER']:[entry.role];
        assert.deepEqual([...selected.role_codes].sort(),expectedRoles);
        for(const [path,title] of checks[entry.role]){
          phase=path;
          await page.goto(origin+base+path);
          await page.getByRole('heading',{name:title,exact:true}).first().waitFor();
          if(path==='/admin/commercial'){
            await page.getByRole('heading',{name:'ظرفیت و ترتیب مصرف',exact:true}).waitFor();
            if(stylesheet)await page.addStyleTag({content:stylesheet});
          }
          for(const width of [375,768,1024,1440]){
            phase=`${path} at ${width}px`;
            await page.setViewportSize({width,height:950});
            await page.waitForFunction(()=>getComputedStyle(document.documentElement).direction==='rtl'
              && document.documentElement.scrollWidth<=innerWidth,undefined,{timeout:2500});
          }
        }
        if(['REQUESTER','EXPERT'].includes(entry.role)){
          phase='denied-report';
          await page.goto(origin+base+'/reports');
          await page.getByRole('heading',{name:'به این بخش دسترسی ندارید'}).waitFor();
        }
        await page.goto(origin+base+checks[entry.role][0][0]);
        const cleanup=await page.evaluate(async()=>{
          const response=await fetch('/api/v1/auth/logout',{method:'POST',credentials:'include'});
          sessionStorage.removeItem('jupiter.session');
          return response.ok;
        });
        loggedIn=!cleanup;
        assert.equal(cleanup,true);
        assert.deepEqual(unexpectedWrites,[]);
        console.log(JSON.stringify({role:entry.role,paths:checks[entry.role].length,widths:[375,768,1024,1440],sessionRevoked:true,candidateCss:entry.role==='ORG_OWNER'&&candidateCss}));
      }catch{
        // Never emit Playwright errors: fill failures can include credentials.
        failures++;
        console.error(`Dedicated Preview fixture failed at ${entry.role} / ${phase}`);
        if(phase.includes('px')&&page)console.error(await page.evaluate(()=>{
          const viewport=innerWidth;
          const offenders=[...document.querySelectorAll('body *')].flatMap(element=>{
            const rect=element.getBoundingClientRect();
            if(rect.width<=0||(rect.left>=-1&&rect.right<=viewport+1))return [];
            const clipped=Boolean(element.closest('.table-wrap'));
            return [{tag:element.tagName,classes:[...element.classList].filter(x=>/^[a-z-]+$/.test(x)).slice(0,4),left:Math.round(rect.left),right:Math.round(rect.right),clipped}];
          }).sort((a,b)=>Number(a.clipped)-Number(b.clipped)).slice(0,12);
          return JSON.stringify({viewport,documentWidth:document.documentElement.scrollWidth,offenders});
        }).catch(()=> 'Viewport metrics unavailable'));
      }finally{
        if(loggedIn)await context.request.post(origin+'/api/v1/auth/logout',{timeout:5000}).catch(()=>undefined);
        await context.close();
      }
    }
  }finally{await browser.close();}
  if(failures)process.exitCode=1;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main();
