import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PublicRegistration } from './PublicOnboarding';
describe('registration credential direction',()=>{
  it('renders email, password and confirmation LTR while keeping the real name RTL',()=>{
    const html=renderToStaticMarkup(<PublicRegistration onSession={()=>{}} onBack={()=>{}}/>);
    const inputs=html.match(/<input\b[^>]*>/g)??[];
    expect(inputs).toHaveLength(4);
    expect(inputs[0]).not.toContain('dir="ltr"');
    for(const field of inputs.slice(1)){expect(field).toContain('dir="ltr"');expect(field).toContain('class="credential-input"');}
    expect(html).toContain('dir="rtl"');
  });
  it('left-aligns public credential fields including username controls without changing name labels',()=>{
    const css=readFileSync(new URL('./design-system.css',import.meta.url),'utf8');
    expect(css).toContain('.public-form :is(.credential-input, input[type="email"], input[type="password"], input[autocomplete="username"]) { direction: ltr; text-align: left; }');
  });
});
