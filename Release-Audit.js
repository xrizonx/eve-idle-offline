'use strict';
// Read-only release inventory audit. No runtime hooks, file writes or deletion.
const fs=require('node:fs'),path=require('node:path');
const {verify}=require('./Release-Integrity');
const manifest='RELEASE-MANIFEST.json';
function audit(root=__dirname){
 const integrity=verify(root), extras=[],protectedPaths=[],errors=[];
 if(!integrity.ok)return {integrity,extras,protectedPaths,errors,complete:false,clean:false};
 const base=fs.realpathSync(root),m=JSON.parse(fs.readFileSync(path.join(base,manifest),'utf8'));
 const expected=new Set([manifest,...m.files.map(x=>x.path)]),dirs=new Set();
 for(const p of expected){const parts=p.split('/');while(parts.length>1){parts.pop();dirs.add(parts.join('/'));}}
 function protectedName(p){
  const s=p.toLowerCase();
  return /^(data|node_modules|reference-data|\.git|\.github)(\/|$)/.test(s)||
   /^(release-evidence|quick-test|quick-dev|art-diagnostics-)/.test(s)||
   /^public\/official-art(\/|$)/.test(s)||
   /^public\/(ship|module|skill|market)-art\/.*\.(png|jpe?g|webp|gif|json)$/.test(s)||
   /(^|\/)(\.env(?:\..*)?|pilot\.json(?:\..*)?|.*\.sqlite(?:-wal|-shm|-journal)?|config\.json|.*\.jsonl|.*\.log|.*\.zip(?:\.sha256)?)$/.test(s)||
   /^(art-coverage|.*-art-coverage|preflight-dev.*)\.json$/.test(s);
 }
 function walk(dir,rel=''){
  let entries;try{entries=fs.readdirSync(dir,{withFileTypes:true});}catch(e){errors.push({path:rel||'.',error:e.code||e.message});return;}
  for(const e of entries){const p=rel?rel+'/'+e.name:e.name;
   if(expected.has(p))continue;
   if(e.isSymbolicLink()){protectedPaths.push({path:p,reason:'link not followed'});continue;}
   if(protectedName(p)){protectedPaths.push({path:p,reason:'local data, cache, evidence or repository metadata'});continue;}
   if(e.isDirectory()&&dirs.has(p)){walk(path.join(dir,e.name),p);continue;}
   extras.push({path:p,kind:e.isDirectory()?'directory':e.isFile()?'file':'other',reason:'not in release manifest; manual review only'});
  }
 }
 walk(base);const sort=(a,b)=>a.path.localeCompare(b.path,'en');extras.sort(sort);protectedPaths.sort(sort);errors.sort(sort);
 return {integrity,extras,protectedPaths,errors,complete:!errors.length,clean:!errors.length&&!extras.length};
}
if(require.main===module){try{const result=audit();console.log(JSON.stringify(result,null,2));process.exitCode=result.clean?0:1;}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={audit};
