'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-abyssal-')),file=path.join(dir,'test.sqlite');let db=new DatabaseSync(file),e,n=0,seq=0;
function pass(label,fn){fn();n++;console.log('PASS '+label);}
function action(action,opts={},pilot='p'){return e.act('a',{pilot,action,requestId:'dev140-abyssal-'+String(++seq).padStart(8,'0'),...opts});}
const view=(p='p')=>action('view',{},p);
const isk=()=>db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=\'ISK\' AND location=\'global\'').get('p').amount||0;
const day=Math.floor(Date.now()/86400000);
const resetRuns=()=>db.prepare('DELETE FROM world_abyssal_runs').run();
try{
 db.exec("PRAGMA foreign_keys=ON; CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER); INSERT INTO accounts VALUES('a',0),('b',0); INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);");
 e=open(db);for(const p of ['p','q']){db.exec('BEGIN');e.init(p);db.exec('COMMIT');}

 pass('abyssal entry gates and abandon',()=>{
   resetRuns();
   assert.throws(()=>action('abyssal-enter',{tier:1}),/Undock/);
   action('undock');
   const r=action('abyssal-enter',{tier:1});
   console.log('DEBUG enter result keys:',Object.keys(r),'run:',r.run);
   assert.equal(r.run.tier,1);
   assert.equal(r.run.wave,1);
   assert.equal(r.run.wave_hp,80);
   assert.equal(r.run.status,'active');
   assert(r.run.expires>Date.now());
   assert.throws(()=>action('abyssal-enter',{tier:2}),/already active/);
   assert.equal(view().abyssal.run.status,'active');
   action('abyssal-abandon');
   assert.equal(view().abyssal.run.status,'failed');
   assert.equal(view().abyssal.cooldown>0,true);
 });

 pass('abyssal expiry fails the run and blocks re-entry during cooldown',()=>{
   resetRuns();
   action('abyssal-enter',{tier:1});
   db.prepare('UPDATE world_abyssal_runs SET expires=1 WHERE pilot=?').run('p');
   const expired=action('abyssal-turn');
   assert.equal(expired.expired,true);
   assert.equal(view().abyssal.run.status,'failed');
   assert.throws(()=>action('abyssal-enter',{tier:1}),/cooldown/);
 });

 pass('abyssal turn ladder completes with ISK and crystal rewards',()=>{
   resetRuns();
   action('abyssal-enter',{tier:1});
   const base=isk();
   let run=action('abyssal-turn').run;
   while(run.status==='active'){
     db.prepare('UPDATE world_abyssal_runs SET next_turn=1 WHERE pilot=?').run('p');
     run=action('abyssal-turn').run;
   }
   assert.equal(run.status,'completed');
   assert.equal(run.wave,4);
   assert.equal(run.reward_isk,150000);
   assert.equal(isk(),base+150000);
   assert.equal(db.prepare('SELECT cores FROM world_crystals WHERE pilot=?').get('p').cores,2);
   const flow=db.prepare('SELECT abyssal_isk FROM world_economic_flows WHERE day=?').get(day);
   assert.equal(flow.abyssal_isk,150000);
   const pulse=action('economy-pulse');
   assert.equal(pulse.flows.abyssal_isk,150000);
   assert.equal(view().abyssal.run.status,'completed');
   assert.throws(()=>action('abyssal-enter',{tier:1}),/cooldown/);
 });

 pass('abyssal cooldown expiry allows a new run',()=>{
   resetRuns();
   action('abyssal-enter',{tier:2});
   let run=action('abyssal-turn').run;
   while(run.status==='active'){
     db.prepare('UPDATE world_abyssal_runs SET next_turn=1 WHERE pilot=?').run('p');
     run=action('abyssal-turn').run;
   }
   assert.equal(run.status,'completed');
   assert.equal(run.reward_isk,400000);
   assert.throws(()=>action('abyssal-enter',{tier:3}),/cooldown/);
   db.prepare('UPDATE world_abyssal_runs SET ended=? WHERE pilot=?').run(Date.now()-7200000,'p');
   db.prepare('DELETE FROM world_abyssal_runs WHERE pilot=?').run('p');
   const r2=action('abyssal-enter',{tier:3});
   assert.equal(r2.run.tier,3);
   assert.equal(r2.run.status,'active');
   action('abyssal-abandon');
   assert.equal(view().abyssal.run.status,'failed');
 });

 console.log('TOTAL '+n);
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
