import { describe, expect, it } from 'vitest';
import { retryAt, reviewState, statusAllowed } from './ticketPolicy';

describe('ticket commands', () => {
  for (const owner of [true,false]) for (const staff of [true,false]) {
    it(`owner=${owner}, staff=${staff}`, () => {
      const states=['DRAFT','OPEN','IN_PROGRESS','WAITING_FOR_REQUESTER','RESOLVED','CLOSED'];
      const allowed=(to:string)=>states.filter(from=>statusAllowed(from,to,owner,staff));
      expect(allowed('IN_PROGRESS')).toEqual(staff&&!owner?['OPEN','WAITING_FOR_REQUESTER']:[]);
      expect(allowed('RESOLVED')).toEqual(staff&&!owner?['OPEN','IN_PROGRESS']:[]);
      expect(allowed('OPEN')).toEqual(staff||owner?['RESOLVED','CLOSED']:[]);
      expect(allowed('invalid')).toEqual([]);
    });
  }
});
it('keeps the request deadline independent of sample freshness',()=>{
  expect(reviewState('expired',false,true)).toBe('expired');
  expect(reviewState('insufficient',false,false)).toBe('insufficient');
  expect(reviewState('insufficient',false,true)).toBe('stale');
  expect(reviewState('completed',false,true)).toBe('stale');
  expect(reviewState('completed',true,true)).toBe('completed');
  expect(reviewState('revoked',false,true)).toBe('revoked');
});
it('respects relative and absolute retry delays and bounds unhinted 429s',()=>{
  const now=Date.UTC(2026,11,20);
  const retry=(retryAfter?:string,status=429)=>retryAt(Object.assign(new Error(),{status,retryAfter}),now);
  expect(retry('7')).toBe(now+7000);
  expect(retry(new Date(now+14000).toUTCString(),503)).toBe(now+14000);
  expect(retry('unknown')).toBe(now+5000);
  expect(retry()).toBe(now+5000);
  expect(retry(undefined,503)).toBe(0);
});
