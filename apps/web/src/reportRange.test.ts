import {describe,expect,it} from 'vitest';
import {formatReportDate,recentReportRange,reportQuery,reportRangeError} from './reportRange';

describe('report date boundaries',()=>{
  it('handles missing and impossible dates without trying to format them',()=>{
    for(const day of ['', '2026-02-29','2026-02-30','today','2026-13-01']){
      expect(reportRangeError({from:day,to:'2026-12-01'})).not.toBe('');
      expect(formatReportDate(day)).toBe('—');
    }
  });
  it('uses inclusive endpoints, accepts a leap day and rejects long or descending ranges',()=>{
    expect(reportRangeError({from:'2024-02-29',to:'2024-02-29'})).toBe('');
    expect(reportRangeError({from:'2024-01-01',to:'2024-12-31'})).toBe('');
    expect(reportRangeError({from:'2024-01-01',to:'2025-01-01'})).toContain('۳۶۶');
    expect(reportRangeError({from:'2026-12-01',to:'2026-11-30'})).not.toBe('');
  });
  it('serializes the dates independently of the displayed Jalali equivalent and local time zone',()=>{
    const range=recentReportRange(7,Date.parse('2026-12-01T23:30:00Z'));
    expect(range).toEqual({from:'2026-11-25',to:'2026-12-01'});
    expect(reportQuery(range)).toBe('from=2026-11-25&to=2026-12-01');
    expect(formatReportDate(range.to)).toBe(formatReportDate(range.to+'T23:59:59Z'));
  });
});
