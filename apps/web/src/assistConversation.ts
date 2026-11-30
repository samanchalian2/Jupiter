import type { createLatestResultGuard } from './workspaceState';

export async function readAssistConversation<T,M>(
  guard: ReturnType<typeof createLatestResultGuard>,
  id: string,
  ticket: (id:string)=>Promise<T>,
  messages: (id:string)=>Promise<M>,
  receive: (result:{id:string;ticket:T;messages:M})=>void,
  fail: ()=>void,
  finish: ()=>void,
) {
  const current=guard.begin();
  try {
    const [item,conversation]=await Promise.all([ticket(id),messages(id)]);
    if(current())receive({id,ticket:item,messages:conversation});
  } catch {if(current())fail();}
  finally {if(current())finish();}
}
