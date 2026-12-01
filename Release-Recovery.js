'use strict';
// Isolated native filesystem self-test. Never reads configured or real pilot directories.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const G=require('./game'),S=require('./save-store'),B=require('./backup-manager'),L=require('./save-lock');
function run(){
 const checks=[];let dir,unlock;const test=(name,fn)=>{try{fn();checks.push({name,passed:true});}catch(e){checks.push({name,passed:false,error:String(e.code||e.name)});throw e;}};
 try{
  dir=fs.mkdtempSync(path.join(__dirname,'.release-recovery-'));const file=path.join(dir,'pilot.json'),s=G.fresh();const original=s.isk;
  test('exclusive save lock',()=>{unlock=L.acquire(dir);assert.throws(()=>L.acquire(dir),/already locked/);});
  test('three validated save generations',()=>{S.persist(file,s);s.isk+=1;S.persist(file,s);s.isk+=1;S.persist(file,s);const slots=B.inspect(dir);for(const k of ['primary','backup','previous'])assert(slots.find(x=>x.slot===k).valid);assert.equal(S.decode(fs.readFileSync(file,'utf8')).isk,original+2);});
  test('restore refused while locked',()=>{assert.throws(()=>B.restore(dir,'backup'),/already locked/);});
  unlock();unlock=null;
  test('interrupted temporary write retains primary',()=>{const before=fs.readFileSync(file);s.isk+=1;assert.throws(()=>S.persist(file,s,phase=>{if(phase==='partial-temp')throw Error('synthetic interruption');}),/synthetic interruption/);assert.deepEqual(fs.readFileSync(file),before);});
  test('corruption detected without overwrite',()=>{fs.writeFileSync(file,'invalid');assert.equal(B.inspect(dir).find(x=>x.slot==='primary').valid,false);assert.throws(()=>S.persist(file,s));assert.equal(fs.readFileSync(file,'utf8'),'invalid');});
  test('backup restore preserves damaged original',()=>{B.restore(dir,'backup');assert.equal(G.migrate(S.decode(fs.readFileSync(file,'utf8'))).isk,original+1);assert.equal(fs.readFileSync(file+'.pre-restore','utf8'),'invalid');});
  test('reopened restored save can persist',()=>{const restored=G.migrate(S.decode(fs.readFileSync(file,'utf8')));restored.isk+=5;S.persist(file,restored);assert.equal(G.migrate(S.decode(fs.readFileSync(file,'utf8'))).isk,original+6);});
 }catch(e){if(!checks.length||checks.at(-1).passed)checks.push({name:'isolated setup',passed:false,error:String(e.code||e.name)});}
 finally{try{if(unlock)unlock();if(dir)fs.rmSync(dir,{recursive:true,force:true});}catch(e){checks.push({name:'isolated cleanup',passed:false,error:String(e.code||e.name)});}}
 return {build:'0.3G-dev118',platform:process.platform,node:process.version,ok:checks.length===7&&checks.every(x=>x.passed),checks,scope:'Synthetic pilot in a newly created temporary directory beside the application. Does not test live-server shutdown, power loss, or actual pilot data.'};
}
if(require.main===module){const report=run();console.log(JSON.stringify(report,null,2));process.exitCode=report.ok?0:1;}
module.exports={run};
