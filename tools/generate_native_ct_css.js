/* Generate Desk-only CSS with native Frappe child tables excluded.
 * Originals remain unchanged for rollback and other surfaces.
 * No third-party parser or build-time @import bundling is required. */
const ISLAND='.grid-field,[data-fieldtype="Table"],.form-grid-container,.form-in-grid';
const GUARD=':not(:where('+ISLAND.split(',').map(x=>x+','+x+' *').join(',')+'))';
function tokenEnd(s,i){
 const c=s[i];
 if(c==='/'&&s[i+1]==='*'){const n=s.indexOf('*/',i+2);if(n<0)throw Error('Unclosed comment');return n+2;}
 if(c==='"'||c==="'"){for(let j=i+1;j<s.length;j++){if(s[j]==='\\')j++;else if(s[j]===c)return j+1;}throw Error('Unclosed string');}
 if(c==='\\')return Math.min(i+2,s.length);
 return i;
}
function scan(s,start,stops){
 let p=0,b=0;
 for(let i=start;i<s.length;){
  const j=tokenEnd(s,i);if(j>i){i=j;continue;}
  const c=s[i];
  if(!p&&!b&&stops.includes(c))return i;
  if(c==='(')p++;else if(c===')')p--;else if(c==='[')b++;else if(c===']')b--;
  if(p<0||b<0)throw Error('Unbalanced CSS token at '+i);
  i++;
 }
 if(p||b)throw Error('Unbalanced CSS expression');
 return s.length;
}
function closeBlock(s,open){
 let i=open+1,depth=1;
 while(i<s.length){
  const j=scan(s,i,'{}');
  if(j===s.length)break;
  if(s[j]==='{')depth++;else if(--depth===0)return j;
  i=j+1;
 }
 throw Error('Unclosed CSS block');
}
function trivia(s,i){
 for(;i<s.length;){if(/\s/.test(s[i]))i++;else if(s[i]==='/'&&s[i+1]==='*')i=tokenEnd(s,i);else break;}
 return i;
}
function selectorGuard(s){
 let out='',i=0;
 while(i<s.length){
  const end=scan(s,i,',');
  const part=s.slice(i,end);
  // Preserve whitespace and append to the subject compound before its pseudo-element.
  // CSS comments at the end of a selector are kept before the guard.
  const trailing=part.match(/\s*$/)[0];
  const sel=part.slice(0,part.length-trailing.length);
  if(!sel.trim())throw Error('Empty selector');
  let pos=sel.length, cursor=0;
  while(cursor<sel.length){
   const j=scan(sel,cursor,':');
   if(j===sel.length)break;
   if(sel[j+1]===':'||/^:(?:before|after|first-line|first-letter)(?![\w-])/i.test(sel.slice(j))){pos=j;break;}
   cursor=j+1;
  }
  out+=sel.slice(0,pos)+GUARD+sel.slice(pos)+trailing+(end<s.length?',':'');
  i=end+1;
 }
 return out;
}
function transform(css){
 let count=0;
 function rules(s){
  let out='',i=0;
  while(i<s.length){
   const k=trivia(s,i);out+=s.slice(i,k);i=k;if(i===s.length)break;
   const j=scan(s,i,'{;}');
   if(j===s.length){if(s.slice(i).trim())throw Error('Unexpected CSS tail: '+s.slice(i,i+80));out+=s.slice(i);break;}
   const header=s.slice(i,j);
   if(s[j]==='}'){throw Error('Unexpected closing brace');}
   if(s[j]===';'){
    if(!/^@(?:import|charset|namespace|layer)\b/i.test(header))throw Error('Unexpected top-level statement: '+header.slice(0,100));
    // Imports are only allowed for remote font sheets; never import unguarded theme CSS.
    if(/^@import\b/i.test(header)&&!/^@import\s+url\(\s*['"]?https:\/\/fonts\.googleapis\.com\//i.test(header))throw Error('Unexpected import: '+header.slice(0,120));
    out+=header+';';i=j+1;continue;
   }
   const end=closeBlock(s,j),body=s.slice(j+1,end);
   if(/^@(?:media|supports|layer|container|document|starting-style)\b/i.test(header)){
    out+=header+'{'+rules(body)+'}';
   }else if(/^@(?:-webkit-keyframes|keyframes|font-face|page|property|counter-style|font-feature-values)\b/i.test(header)){
    out+=header+'{'+body+'}';
   }else if(header.trimStart().startsWith('@')){
    throw Error('Unsupported grouping rule: '+header.slice(0,120));
   }else{
    if(scan(body,0,'{}')!==body.length)throw Error('Unexpected nested style: '+header.slice(0,120));
    out+=selectorGuard(header)+'{'+body+'}';count++;
   }
   i=end+1;
  }
  return out;
 }
 const content=rules(css);
 return {content,count};
}
if(typeof module!=="undefined")module.exports={transform,GUARD};


// Run from any directory: node tools/generate_native_ct_css.js [--check]
// Keep generated files synchronized whenever an original Desk CSS changes.
if(typeof require!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path"),root=path.resolve(__dirname,"..");
 const hooks=fs.readFileSync(path.join(root,"abenext_theme/hooks.py"),"utf8");
 const list=hooks.split("app_include_css = [")[1].split("]\n")[0];
 const paths=[...list.matchAll(/"\/assets\/abenext_theme\/([^"\n]+)-native-ct-v1\.css"/g)].map(m=>m[1]+".css");
 if(!paths.length)throw Error("No generated Desk CSS hooks found");
 for(const name of paths){
  const source=path.join(root,"abenext_theme/public",name);
  const dest=source.replace(/\.css$/,"-native-ct-v1.css");
  const expected="/* Generated from "+name+"; native Child Table CSS is excluded. */\n"+transform(fs.readFileSync(source,"utf8")).content;
  if(process.argv.includes("--check")){
   if(!fs.existsSync(dest)||fs.readFileSync(dest,"utf8")!==expected)throw Error("Out of date: "+name);
  }else fs.writeFileSync(dest,expected);
 }
 console.log("Native Child Table CSS: "+paths.length+" styles "+(process.argv.includes("--check")?"verified":"generated"));
}
