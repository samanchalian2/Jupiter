import { describe, expect, it, vi } from 'vitest';
import { createLatestResultGuard } from './workspaceState';
import { readAssistConversation } from './assistConversation';

describe('Assist conversation requests',()=>{
  it('never pairs a slower prior ticket or message with the newer selection',async()=>{
    const guard=createLatestResultGuard(),receive=vi.fn(),fail=vi.fn(),finish=vi.fn();
    let resolveOld!:(value:string)=>void;
    const oldTicket=new Promise<string>(resolve=>{resolveOld=resolve;});
    const old=readAssistConversation(guard,'A',()=>oldTicket,async()=>['message A'],receive,fail,finish);
    await readAssistConversation(guard,'B',async id=>`ticket ${id}`,async id=>[`message ${id}`],receive,fail,finish);
    resolveOld('ticket A');
    await old;
    expect(receive).toHaveBeenCalledExactlyOnceWith({id:'B',ticket:'ticket B',messages:['message B']});
    expect(finish).toHaveBeenCalledTimes(1);
    expect(fail).not.toHaveBeenCalled();
  });
  it('ignores a pending failure after leaving the workspace',async()=>{
    const guard=createLatestResultGuard(),receive=vi.fn(),fail=vi.fn(),finish=vi.fn();
    let reject!:(reason:Error)=>void;
    const request=new Promise<string>((_,rejection)=>{reject=rejection;});
    const pending=readAssistConversation(guard,'A',()=>request,async()=>[],receive,fail,finish);
    guard.invalidate();
    reject(new Error('closed'));
    await pending;
    expect(receive).not.toHaveBeenCalled();
    expect(fail).not.toHaveBeenCalled();
    expect(finish).not.toHaveBeenCalled();
  });
});
