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
    expect(app).toContain('برای ادامهٔ همین درخواست، دوباره وارد شوید');
  });
});
