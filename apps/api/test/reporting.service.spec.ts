import { describe, expect, it } from 'vitest';
import { ReportingService } from '../src/reporting/reporting.service.js';
describe('Reporting access policy',()=>{const service=new ReportingService({withOrganization:async(_o:string,work:(c:{query:()=>Promise<{rowCount:number;rows:unknown[]}>})=>unknown)=>work({query:async()=>({rowCount:0,rows:[]})})} as never);it('rejects requester workload access',async()=>await expect(service.workload({organizationId:'org',roles:['REQUESTER']})).rejects.toBeDefined());it('rejects rating before resolution',async()=>await expect(service.rate({userId:'u',organizationId:'o'},'ticket',5)).rejects.toBeDefined());it('rejects platform dashboard access for a non-platform user',async()=>{const nonPlatform=new ReportingService({query:async()=>({rows:[{is_platform_admin:false}]})} as never);await expect(nonPlatform.platformOverview('user')).rejects.toBeDefined()});it('rejects requester report export',async()=>await expect(service.exportCsv({organizationId:'org',roles:['REQUESTER']})).rejects.toBeDefined());it('rejects an invalid report date range',async()=>await expect(service.summary({organizationId:'org',roles:['SUPERVISOR']},{from:'2026-04-02',to:'2026-04-01'})).rejects.toBeDefined());it('quotes CSV fields so spreadsheet delimiters cannot alter columns',async()=>{const report=new ReportingService({withOrganization:async(_o:string,work:(c:{query:()=>Promise<{rowCount:number;rows:unknown[]}>})=>unknown)=>work({query:async()=>({rowCount:1,rows:[{ticket_number:7,title:'a,"b"',status:'OPEN',priority:'HIGH',created_at:new Date('2026-01-01T00:00:00Z')} ]})})} as never);await expect(report.exportCsv({organizationId:'org',roles:['SUPERVISOR']},{from:'2026-01-01',to:'2026-01-31'})).resolves.toContain('"a,""b"""')});});

describe('Home visibility', () => {
  it('scopes requester replies to the signed-in user and excludes technical and staff data', async () => {
    const queries: string[] = [];
    const report = new ReportingService({
      withOrganization: async (org: string, work: Function) => {
        expect(org).toBe('tenant');
        return work({ query: async (sql: string, args: string[]) => {
          queries.push(sql);
          expect(args).toContain('me');
          expect(sql).toContain('requester_user_id');
          return { rows: [] };
        } });
      }
    } as never);
    const home = await report.overview({organizationId:'tenant',userId:'me',roles:['REQUESTER']});
    expect(queries.join(' ')).toContain('ticket_messages');
    expect(queries.join(' ')).not.toMatch(/ticket_internal_notes|platform_investigations|memberships/);
    expect(home.reviewed).toBeUndefined();
    expect(home.setup).toBeUndefined();
    expect(home.unassigned).toBeUndefined();
  });
});
