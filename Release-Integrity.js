'use strict';
// Detect accidental damage or local modification of the published package. Not a signature.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const MANIFEST='RELEASE-MANIFEST.json',BUILD='0.3G-dev288';
function verify(root=__dirname){
 const issues=[];let checked=0,expected=0;
 try{
  const base=fs.realpathSync(root),manifest=path.join(base,MANIFEST),st=fs.lstatSync(manifest);
  if(!st.isFile()||st.size>1024*1024)throw Error('Invalid manifest file');
  const m=JSON.parse(fs.readFileSync(manifest,'utf8'));
  if(m.build!==BUILD||!Array.isArray(m.files)||m.files.length<1||m.files.length>2000)throw Error('Invalid manifest build or inventory');
  expected=m.files.length;const seen=new Set();
  for(const e of m.files){
   if(!e||typeof e.path!=='string'||!e.path.split('/').every(p=>/^[A-Za-z0-9][A-Za-z0-9._ -]*$/.test(p)&&!/[. ]$/.test(p))||e.path===MANIFEST||seen.has(e.path.toLowerCase())||!Number.isSafeInteger(e.bytes)||e.bytes<0||e.bytes>64*1024*1024||!(/^[a-f0-9]{64}$/.test(e.sha256||'')))throw Error('Invalid or duplicate manifest entry');
   seen.add(e.path.toLowerCase());let file=base;
   try{const parts=e.path.split('/');for(let i=0;i<parts.length;i++){file=path.join(file,parts[i]);const stat=fs.lstatSync(file);if(stat.isSymbolicLink()||(i===parts.length-1?!stat.isFile():!stat.isDirectory()))throw Error('Not a regular packaged path');if(i===parts.length-1&&stat.size!==e.bytes)throw Error('Size mismatch');}
    if(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')!==e.sha256)throw Error('SHA-256 mismatch');checked++;
   }catch(err){issues.push({path:e.path,error:err.code==='ENOENT'?'Missing file':err.message});}
  }
  for(const required of ['server.js','game.js','public/index.html','public/app.js','release-integrity.js','release-audit.js','release-health.js','release-report.js','release-preflight.js','release-qualify.js','release-recovery.js','start-eve-idle.cmd','lan-access.js','account-profiles.js','default-config.json','account-gateway.js','account-db.js','shared-world.js','shared-ledger.js','shared-market.js','shared-economy.js','shared-flight.js','shared-flight-selftest.js','shared-fitting.js','shared-fitting-selftest.js','shared-progression-selftest.js','shared-resources.js','shared-industry.js','shared-resources-selftest.js','goal.md','shared-market-selftest.js','shared-matching-selftest.js','shared-economy.md','save-store.js','backup-manager.js','public/lobby.html','public/lobby.js','concurrent-multiplayer-load.js'])if(!seen.has(required.toLowerCase()))issues.push({path:required,error:'Required inventory entry missing'});
 }catch(e){issues.push({path:MANIFEST,error:e.code==='ENOENT'?'Missing manifest':e.message});}
 return {build:BUILD,checked,expected,ok:expected>0&&checked===expected&&!issues.length,issues,scope:'Packaged file integrity only; not a signed authenticity claim. User data, downloaded art and extra files are outside this inventory.'};
}
if(require.main===module){const result=verify();console.log(JSON.stringify(result,null,2));process.exitCode=result.ok?0:1;}
module.exports={verify};
