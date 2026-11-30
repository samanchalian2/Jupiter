import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

describe('application input direction inventory',()=>{
  it('assigns direction to every editable text/numeric control including operations console',()=>{
    const missing:string[]=[],wrong:string[]=[];
    for(const root of [resolve('src'),resolve('../../observability/console/src')])for(const file of readdirSync(root).filter(f=>f.endsWith('.tsx')&&!f.includes('.test.'))){
      const source=readFileSync(resolve(root,file),'utf8'),ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
      function visit(node:ts.Node){
        if((ts.isJsxSelfClosingElement(node)||ts.isJsxOpeningElement(node))&&['input','textarea'].includes(node.tagName.getText(ast))){
          const get=(key:string)=>node.attributes.properties.find((p):p is ts.JsxAttribute=>ts.isJsxAttribute(p)&&p.name.getText(ast)===key)?.initializer?.getText(ast);
          const type=get('type')??'',dir=get('dir');
          if(!/^"(checkbox|radio|file|hidden|submit|button|reset|image|color|range)"$/.test(type)){
            if(!dir)missing.push(`${file}:${node.getStart(ast)}`);
            if(/^"(number|email|password|url|tel|date|time|datetime-local|month|week)"$/.test(type)&&dir!=='"ltr"')wrong.push(`${file}:${type}:${dir}`);
          }
        }ts.forEachChild(node,visit);
      }visit(ast);
    }
    expect(missing).toEqual([]);expect(wrong).toEqual([]);
  });
  it('aligns explicit LTR content left and mixed content to its detected start',()=>{
    const css=readFileSync(resolve('src/design-system.css'),'utf8');
    expect(css).toContain('input[dir="ltr"], textarea[dir="ltr"], select[dir="ltr"] { direction: ltr; text-align: left; }');
    expect(css).toContain('input[dir="auto"], textarea[dir="auto"] { text-align: start; }');
  });
});
