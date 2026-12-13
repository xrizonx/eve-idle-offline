'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy'),{ITEMS}=require('./game');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-progression-')),file=path.join(dir,'test.sqlite');let db=new DatabaseSync(file),e,n=0,seq=0;
function pass(name,fn){fn();console.log('PASS '+name);n++;}function a(action,opts={},id='p',account='a'){return e.act(account,{pilot:id,action,requestId:'progression-'+String(++seq).padStart(10,'0'),...opts});}const v=()=>a('view'),stock=k=>v().inventory.find(x=>x.asset===k)?.amount||0,ready=()=>db.prepare('UPDATE world_pilot_training SET ready_at=1 WHERE pilot=?').run('p');
try{db.exec(`PRAGMA foreign_keys=ON; CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER); INSERT INTO accounts VALUES('a',0),('b',0); INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);`);e=open(db);for(const id of ['p','q']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}

const key='Neural Calibration';
pass('reject unmet requirements and foreign pilot',()=>{
 assert.throws(()=>a('train-skill',{skill:key}));
 assert.throws(()=>a('train-skill',{skill:'Engineering'},'q','a'));
});
pass('project prerequisite and accelerated queue dates',()=>{
 a('train-skill',{skill:'Engineering'});
 a('queue-skill',{skill:'Engineering'});
 a('queue-skill',{skill:key});
 a('queue-skill',{skill:'Mining'});
 const q=v().flight.skills.queue;
 assert.equal(q[1].readyAt-q[0].readyAt,600000);
 assert.equal(q[2].readyAt-q[1].readyAt,295000);
 assert.equal(v().flight.skills.offers.find(x=>x.skill==='Mining').queueSeconds,Math.ceil(1680/1.02));
});
pass('restart and claim with replay protection',()=>{
 db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);
 for(let i=0;i<3;i++){ready();const opts={requestId:'academy-claim-restart-'+i};a('claim-skill',opts);assert(a('claim-skill',opts).replayed);}
 assert.equal(v().flight.skills.levels[key],1);
 assert.equal(v().flight.skills.training.skill,'Mining');
});
pass('failed promotion rolls back training and skill',()=>{
 ready();a('queue-skill',{skill:'Mining'});
 db.exec("CREATE TRIGGER stop_promote BEFORE INSERT ON world_pilot_training BEGIN SELECT RAISE(ABORT,'blocked'); END");
 assert.throws(()=>a('claim-skill'),/blocked/);
 db.exec('DROP TRIGGER stop_promote');
 const s=v().flight.skills;assert.equal(s.levels.Mining||0,0);assert.equal(s.training.target,1);assert.equal(s.queue.length,1);
});
pass('shared scan duration and max-level training rate',()=>{
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Relic Analysis',5)");
 assert.equal(v().flight.exploration.sites.find(x=>x.kind==='relic').duration,8000);
 assert.equal(v().flight.exploration.sites.find(x=>x.kind==='data').duration,10000);
 assert.equal(v().flight.skills.offers.find(x=>x.skill==='Relic Analysis').eligible,false);
});
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
