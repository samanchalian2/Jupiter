import { canReplay,destination,expired } from './continuity';
import type { Session } from './App';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const app=readFileSync(new URL('./App.tsx',import.meta.url),'utf8');
const css=readFileSync(new URL('./design-system.css',import.meta.url),'utf8');
describe('login presentation',()=>{
  it('uses LTR credential values for both hidden and revealed password without changing Persian labels',()=>{
    expect(app).toContain('dir="ltr" className="login-credential" autoCapitalize="none" spellCheck={false} value={identifier}');
    expect(app).toContain('dir="ltr" className="login-credential" spellCheck={false} value={password}');
    expect(css).toContain('.login-card .login-credential { direction: ltr; text-align: left; }');
  });
  it('keeps secondary login actions on a soft surface during hover/focus/active',()=>{
    for(const selector of ['.login-card .login-register-link:hover:not(:disabled)','.login-card .icon-button:hover:not(:disabled)']){
      const block=css.slice(css.indexOf(selector),css.indexOf('}',css.indexOf(selector)));
      expect(block).toContain('background: var(--color-brand-soft)');
      expect(block).toContain('color: var(--color-text-primary)');
    }
    expect(css).toContain('.login-card .icon-button:is(:hover, :focus-visible, :active):not(:disabled) > svg');
  });
  it('records the internal destination and explains why a session must be renewed',()=>{
    expect(app).toContain("jupiter.auth.returnTo");
    expect(app).toContain("jupiter.auth.notice");
    expect(expired).toContain('برای ادامهٔ همین درخواست، دوباره وارد شوید');
    const session={user:{memberships:[{organization_slug:'lab'}]}} as Session;
    for(const raw of ['//example.com','/\\evil','https://evil','/o/lab/../admin','/o/%2f','/o/other/tickets','/platform'])
      expect(destination(raw,session)).toBe('/');
    expect(destination('/o/lab/tickets?compose=1&token=dummy#secret',session)).toBe('/o/lab/tickets?compose=1');
    expect(destination('/organization-applications?next=//evil')).toBe('/organization-applications');
    expect(canReplay()).toBe(true);
    for(const method of ['POST','PUT','PATCH','DELETE'])expect(canReplay(method)).toBe(false);
  });
});
