import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {ArticleBody} from './ArticleBody';

describe('readable article content',()=>{
  it('creates headings, paragraphs, ordered lists, bold and literal code from existing authoring text',()=>{
    const markup=renderToStaticMarkup(<ArticleBody heading="h5" content={'## راه‌اندازی\n\nتوضیح **مهم**\n\n۱. نخست\n۲. دوم\n\n- کد `ORG_ADMIN`'}/>);
    expect(markup).toContain('<h5>راه‌اندازی</h5>');
    expect(markup).toContain('<p>توضیح <strong>مهم</strong></p>');
    expect(markup).toContain('<ol><li>نخست</li><li>دوم</li></ol>');
    expect(markup).toContain('<ul><li>کد <code dir="auto">ORG_ADMIN</code></li></ul>');
  });
  it('keeps pasted markup and untrusted links as text and does not create active content',()=>{
    const markup=renderToStaticMarkup(<ArticleBody content={'<img src=x>\n\n[متن](https://example.test/)\n`<b>نمونه</b>`'}/>);
    expect(markup).toContain('&lt;img src=x&gt;');
    expect(markup).toContain('&lt;b&gt;نمونه&lt;/b&gt;');
    expect(markup).not.toContain('<img');
    expect(markup).not.toContain('<a ');
  });
});
