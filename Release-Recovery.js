'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const G=require('./game'),S=require('./save-store'),B=require('./backup-manager'),L=require('./save-lock');
if(process.argv[2]==='crash'){const db=S.open(process.argv[3]),s=S.load(db);s.isk+=123;S.persist(db,s,phase=>{if(phase==='before-commit')process.exit(73)});process.exit(99);}
function run(){const checks=[];let dir,db,unlock;const test=(name,fn)=>{try{fn();checks.push({name,passed:true});}catch(e){checks.push({name,passed:false,error:e.message});throw e;}};try{dir=fs.mkdtempSync(path.join(os.tmpdir(),'sqlite-recovery-'));const s=G.fresh(),original=s.isk;db=S.open(dir);
 test('exclusive save lock',()=>{unlock=L.acquire(dir);assert.throws(()=>L.acquire(dir),/already locked/)});
 test('three validated generations',()=>{S.persist(db,s);s.isk++;S.persist(db,s);s.isk++;S.persist(db,s);assert.equal(S.load(db).isk,original+2);assert(S.inspect(db).slice(0,3).every(x=>x.valid));});
 test('restore blocked while running',()=>assert.throws(()=>B.restore(dir,'backup'),/already locked/));unlock();unlock=null;
 test('aborted transaction preserves primary',()=>{s.isk++;assert.throws(()=>S.persist(db,s,phase=>{if(phase==='before-commit')throw Error('interrupted')}),/interrupted/);assert.equal(S.load(db).isk,original+2)});
 test('process death before commit preserves primary and backups',()=>{db.close();const c=spawnSync(process.execPath,[__filename,'crash',dir]);assert.equal(c.status,73,c.stderr.toString());db=S.open(dir);assert.equal(S.load(db).isk,original+2);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');});
 test('invalid checksum refuses overwrite',()=>{db.exec("UPDATE snapshots SET checksum='bad' WHERE slot='primary'");assert.throws(()=>S.persist(db,s),/checksum/);assert.equal(S.inspect(db)[0].valid,false);});
 test('restore retains damaged original',()=>{B.restore(dir,'backup');assert.equal(S.load(db).isk,original+1);assert.equal(db.prepare("SELECT checksum FROM snapshots WHERE slot='preRestore'").get().checksum,'bad');});
 test('reopen restored save and persist',()=>{db.close();db=S.open(dir);const r=S.load(db);r.isk+=5;S.persist(db,r);assert.equal(S.load(db).isk,original+6);assert(!fs.existsSync(path.join(dir,'pilot.json')));});
 }catch(e){if(!checks.length||checks.at(-1).passed)checks.push({name:'setup',passed:false,error:e.message});}finally{if(unlock)unlock();try{db?.close()}catch{}if(dir)fs.rmSync(dir,{recursive:true,force:true});}return {build:'0.3G-dev220',platform:process.platform,node:process.version,ok:checks.length===8&&checks.every(x=>x.passed),checks,scope:'Synthetic SQLite snapshots and process termination; not physical power-loss testing.'};}
if(require.main===module){const report=run();console.log(JSON.stringify(report,null,2));process.exitCode=report.ok?0:1;}module.exports={run};
