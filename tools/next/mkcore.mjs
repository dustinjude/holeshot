// Generates core.mjs: core.js (and optionally courses.js) unchanged, plus one export line of every top-level name.
import {readFileSync,writeFileSync} from 'node:fs';
const [,,repo,out,withCourses]=process.argv;
let src=readFileSync(repo+'/src/game/core.js','utf8');
if(withCourses) src+='\n'+readFileSync(repo+'/src/game/courses.js','utf8');
const names=new Set();
for(const m of src.matchAll(/^(?:function\s+([A-Za-z_$][\w$]*)|(?:const|let|var)\s+(.+?)(?:;|$))/gm)){
  if(m[1]){names.add(m[1]);continue;}
  let d=0,cur='',parts=[]; for(const c of m[2]){if('([{'.includes(c))d++; if(')]}'.includes(c))d--; if(c===','&&d===0){parts.push(cur);cur='';}else cur+=c;} parts.push(cur);
  for(const p of parts){const n=p.trim().match(/^([A-Za-z_$][\w$]*)\s*=/); if(n) names.add(n[1]);}
}
writeFileSync(out,src+'\nexport {'+[...names].join(',')+'};\n');
console.log(out,names.size,'exports');
