import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { SubscriptionLifecycleService } from './commercial/subscription-lifecycle.service.js';
import { CommercialService } from './commercial/commercial.service.js';
import { DatabaseService } from './database/database.service.js';
import { DirectoryConnectorService } from './directory/directory-connector.service.js';
import { HubBindingService } from './observability/hub-binding.service.js';
import { InvestigationService } from './platform-integration/investigation.service.js';
import { createPeerClient } from './platform-integration/peer-client.js';
import { deliverInvestigation } from './platform-integration/investigation-delivery.js';
import { runLifecycleWorkerCycle } from './lifecycle-worker.js';

async function bootstrap() {
  const app=await NestFactory.createApplicationContext(AppModule);
  const lifecycle=app.get(SubscriptionLifecycleService);
  const commercial=app.get(CommercialService);
  const database=app.get(DatabaseService);
  const directory=app.get(DirectoryConnectorService);
  const observation=app.get(HubBindingService);
  const run=()=>runLifecycleWorkerCycle({lifecycle,commercial,database,directory,observation});
  if(process.env.PLATFORM_INTEGRATION_ENABLED==='true'){
    const reviews=app.get(InvestigationService);
    const peer=createPeerClient();
    let busy=false;
    const cycle=async()=>{
      if(busy) return;
      busy=true;
      try{await deliverInvestigation(reviews,peer);}
      catch{console.warn('Platform review delivery deferred.');}
      finally{busy=false;}
    };
    setInterval(()=>void cycle(),2000).unref();
    void cycle();
  }
  await run();
  setInterval(()=>void run(),60_000).unref();
}

void bootstrap();
