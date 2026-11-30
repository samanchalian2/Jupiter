// Mechanical JSX direction audit. Emits an apply_patch patch; does not write files.
const fs=require('node:fs'),path=require('node:path'),ts=require('../apps/web/node_modules/typescript');
const roots=['apps/web/src','observability/console/src'];
const technical=new Set(['model','calendar.timezone','settings.businessTimezone','apply.addonPackageId','tenant','draft.tenant','draft.release']);
let patch='*** Begin Patch\n',changes=[];
for(const root of roots)for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.tsx')&&!f.includes('.test.'))){
  if(process.argv[2]&&process.argv[2]!=='--inventory'&&path.join(root,file).replaceAll('\\','/')!==process.argv[2])continue;
  const filename=path.join(root,file),source=fs.readFileSync(filename,'utf8'),ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),edits=[];
  function visit(n){
    if((ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n))&&['input','textarea','select'].includes(n.tagName.getText(ast))){
      const tag=n.tagName.getText(ast),attrs=n.attributes.properties;
      const get=name=>attrs.find(p=>ts.isJsxAttribute(p)&&p.name.getText(ast)===name)?.initializer;
      if(get('dir'))return;
      const type=get('type'),typeText=type?.getText(ast)??'',val=get('value'),value=val&&ts.isJsxExpression(val)?val.expression?.getText(ast):'';
      if(tag==='input'&&/^"(checkbox|radio|file|hidden|button|submit|reset|image|color|range)"$/.test(typeText))return;
      let direction;
      if(tag==='select'){
        if(['score','state.pageSize'].includes(value))direction='"ltr"';else return;
      }else if(tag==='input'&&type&&ts.isJsxExpression(type)&&type.expression?.getText(ast).includes('field.field_type')){
        direction="{field.field_type==='NUMBER'||field.field_type==='DATE'?'ltr':'auto'}";
      }else if(tag==='input'&&(/^"(number|email|password|url|tel|date|time|datetime-local|month|week)"$/.test(typeText)||/\b(password|new-password|current-password|username)\b/.test(get('autoComplete')?.getText(ast)??'')||/"(numeric|decimal|tel|email|url)"/.test(get('inputMode')?.getText(ast)??'')||technical.has(value))){direction='"ltr"';}
      else direction='"auto"';
      edits.push({at:n.tagName.end,text:' dir='+direction});changes.push({file:filename,tag,value,direction});
    }
    ts.forEachChild(n,visit);
  }visit(ast);
  if(!edits.length)continue;
  let output=source;for(const edit of edits.sort((a,b)=>b.at-a.at))output=output.slice(0,edit.at)+edit.text+output.slice(edit.at);
  const oldLines=source.split(/\r?\n/),newLines=output.split(/\r?\n/);
  patch+='*** Update File: '+filename.replaceAll('\\','/')+'\n';
  for(let i=0;i<oldLines.length;i++)if(oldLines[i]!==newLines[i])patch+='@@\n-'+oldLines[i]+'\n+'+newLines[i]+'\n';
}
patch+='*** End Patch';
process.stdout.write(JSON.stringify(process.argv[2]==='--inventory'?{files:[...new Set(changes.map(c=>c.file.replaceAll('\\','/')))],changes}:{changes,patch}));
