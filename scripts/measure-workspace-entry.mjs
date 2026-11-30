import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
const require=createRequire(new URL('../observability/server/package.json',import.meta.url));
const {chromium}=require('playwright');
const {preview}=await import('../observability/server/node_modules/vite/dist/node/index.js');
const socket=createServer();
await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
const {port}=socket.address();
await new Promise(resolve=>socket.close(resolve));
const root=fileURLToPath(new URL('../apps/web/',import.meta.url));
const assetDir=join(root,'dist','assets');
const files=await readdir(assetDir);
const gzip=new Map(await Promise.all(files.filter(name=>name.endsWith('.js')).map(async name=>[name,gzipSync(await readFile(join(assetDir,name))).length])));
const app=await preview({root,preview:{host:'127.0.0.1',port,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({channel:process.env.JUPITER_TEST_BROWSER_CHANNEL??'msedge',headless:true});
  const methods=[
    {name:'ticket',path:'/o/perf-test/tickets?compose=1',text:'شرح درخواست'},
    {name:'admin',path:'/platform?section=orgs',text:'ساخت سازمان'},
  ];
  for(const method of methods){
    const samples=[];
    for(let i=0;i<5;i++){
      const context=await browser.newContext({viewport:{width:1024,height:850}});
      try{
        const page=await context.newPage(),cdp=await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
        await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:100000});
        await cdp.send('Emulation.setCPUThrottlingRate',{rate:3});
        await page.addInitScript(()=>sessionStorage.setItem('jupiter.session',JSON.stringify({accessToken:'local-measurement',user:{
          id:'perf-user',displayName:'کاربر آزمایشی',platformAdmin:location.pathname==='/platform',memberships:[
            {organization_id:'perf-org',organization_slug:'perf-test',organization_name:'سازمان آزمایشی',organization_status:'active',workspace_type:'ORGANIZATION',
              role_codes:location.pathname==='/platform'?['ORG_ADMIN']:['REQUESTER']},
          ],
        }})));
        await page.route('**/api/v1/**',async route=>{
          const path=new URL(route.request().url()).pathname;
          if(path.endsWith('/notifications/events')||path.includes('/appearance'))return route.fulfill({status:404,json:{}});
          if(path.endsWith('/tickets/queue'))return route.fulfill({json:{items:[],total:0,page:1,pageSize:20}});
          return route.fulfill({json:[]});
        });
        const js=new Set();
        page.on('response',response=>{const name=new URL(response.url()).pathname.split('/').at(-1);if(gzip.has(name))js.add(name);});
        await page.goto(`http://127.0.0.1:${port}${method.path}`,{waitUntil:'commit'});
        await (method.name==='admin'?page.getByRole('button',{name:method.text,exact:true}):page.getByLabel(method.text,{exact:true})).waitFor();
        const ms=Math.round(await page.evaluate(()=>performance.now()));
        samples.push({ms,jsGzipBytes:[...js].reduce((sum,name)=>sum+gzip.get(name),0)});
      }finally{await context.close();}
    }
    console.log(JSON.stringify({route:method.name,samples,medianMs:samples.map(item=>item.ms).sort((a,b)=>a-b)[2],gzipBytes:samples[0].jsGzipBytes}));
  }
}finally{
  await browser?.close();
  await new Promise(resolve=>app.httpServer.close(resolve));
}
