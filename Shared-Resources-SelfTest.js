'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy'),{ITEMS}=require('./game');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-resources-')),file=path.join(dir,'test.sqlite');let db=new DatabaseSync(file),e,n=0,seq=0;
function pass(label,fn){fn();n++;console.log('PASS '+label);}
function action(action,opts={},pilot='p',account=pilot==='p'?'a':'b'){return e.act(account,{pilot,action,requestId:'dev137-resources-'+String(++seq).padStart(8,'0'),...opts});}
const view=(p='p')=>action('view',{},p), stock=(k,p='p')=>view(p).inventory.find(i=>i.asset===k)?.amount||0;const ready=(p)=>db.prepare('UPDATE world_economy_pilots SET cycle_ready=1 WHERE id=?').run(p);
try{db.exec("PRAGMA foreign_keys=ON; CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER); INSERT INTO accounts VALUES('a',0),('b',0); INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);");e=open(db);for(const p of ['p','q']){db.exec('BEGIN');e.init(p);db.exec('COMMIT');}
pass('initial belt read does not write',()=>{assert.equal(view().flight.belt.remaining,20000);assert.equal(db.prepare('SELECT count(*) n FROM world_asteroid_belts').get().n,0);});
pass('shared finite belt and competing claims',()=>{db.prepare('INSERT INTO world_asteroid_belts VALUES(?,?,0)').run('Jita',150);for(const p of ['p','q']){action('undock',{},p);assert.equal(action('start-mining',{},p).plannedYield,100);ready(p);}assert.equal(action('claim-mining').yield,100);assert.equal(action('claim-mining',{},'q').yield,50);assert.equal(view().flight.belt.remaining,0);assert.equal(view('q').flight.holds.cargo.used,50);});
pass('empty belt blocks new cycle and shows cooldown',()=>{assert.throws(()=>action('start-mining',{},'q'));assert(view().flight.belt.respawnAt>Date.now());});
pass('lazy respawn without idle write',()=>{db.prepare('UPDATE world_asteroid_belts SET respawn_at=1').run();assert.equal(view().flight.belt.remaining,20000);assert.equal(db.prepare('SELECT remaining FROM world_asteroid_belts').get().remaining,0);});
pass('zero yield when another player drains pending cycle',()=>{action('start-mining',{},'q');db.prepare('UPDATE world_asteroid_belts SET remaining=0,respawn_at=?').run(Date.now()+60000);ready('q');const r={requestId:'zero-claim-test-00001'};assert.equal(action('claim-mining',r,'q').yield,0);assert.equal(action('claim-mining',r,'q').replayed,true);assert.equal(view('q').readyAt,0);});
pass('cancel has no depletion',()=>{db.prepare('UPDATE world_asteroid_belts SET remaining=20000,respawn_at=0').run();action('start-mining',{},'q');action('cancel-mining',{},'q');assert.equal(view('q').flight.belt.remaining,20000);});
pass('asteroid selection is bound to the receipt, survives restart and isolates stock',()=>{
 const r={target:'rock-2',requestId:'rock-selection-test-001'};
 assert.throws(()=>action('start-mining',{target:'rock-4'},'q'));
 action('start-mining',r,'q');
 assert.equal(action('start-mining',r,'q').replayed,true);
 assert.throws(()=>action('start-mining',{...r,target:'rock-1'},'q'));
 db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);
 assert.equal(view('q').miningTarget,'rock-2');
 ready('q');
 assert.equal(action('claim-mining',{},'q').yield,100);
 assert.deepEqual(view().flight.belt.asteroids.map(x=>x.remaining),[4500,6400,9000]);
 assert.equal(view().flight.belt.remaining,19900);
});
pass('drone purchase and skills/bay checks',()=>{action('dock');const ship=view().flight.activeShip;action('buy-drone',{asset:'Mining Drone I',price:4000,quantity:2,ship});assert.equal(stock('Mining Drone I'),2);assert.throws(()=>action('load-drone',{asset:'Mining Drone I',ship}));action('upgrade-venture');const venture=view().flight.activeShip;assert.throws(()=>action('load-drone',{asset:'Mining Drone I',ship:venture}));db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?)').run('p','Drones',3);assert.throws(()=>action('load-drone',{asset:'Mining Drone I',ship}));});
pass('wing custody, bandwidth and replay',()=>{const ship=view().flight.activeShip,r={asset:'Mining Drone I',ship,requestId:'load-drone-replay-001'};action('load-drone',r);assert.equal(action('load-drone',r).replayed,true);assert.equal(stock('Mining Drone I'),1);action('load-drone',{asset:'Mining Drone I',ship});assert.equal(view().flight.drones.bandwidth,10);assert.equal(view().flight.drones.count,2);action('buy-drone',{asset:'Mining Drone I',price:4000,quantity:1,ship});assert.throws(()=>action('load-drone',{asset:'Mining Drone I',ship}));assert.equal(stock('Mining Drone I'),1);});
pass('individual drone commands preserve bay inventory and bind receipts',()=>{
 const ship=view().flight.activeShip,asset='Mining Drone I',cmd={ship,asset},r={...cmd,requestId:'drone-command-replay-01'};
 action('undock');
 action('recall-drone',r);
 assert.equal(action('recall-drone',r).replayed,true);
 assert.throws(()=>action('deploy-drone',r));
 assert.throws(()=>action('recall-drone',{...cmd,ship:'other'}));
 assert.equal(view().flight.drones.yield,6);
 assert.equal(view().flight.drones.count,2);
 action('recall-drone',cmd);
 assert.throws(()=>action('recall-drone',cmd));
 assert.equal(action('start-mining').plannedYield,100);
 assert.throws(()=>action('deploy-drone',cmd));
 action('cancel-mining');
 action('deploy-drone',cmd);action('deploy-drone',cmd);
 assert.throws(()=>action('deploy-drone',cmd));
 action('dock');
});
pass('drone boosts mining and cannot be unloaded mid-cycle',()=>{const ship=view().flight.activeShip;action('undock');assert.equal(action('start-mining').plannedYield,113);assert.throws(()=>action('unload-drone',{asset:'Mining Drone I',ship}));ready('p');assert.equal(action('claim-mining').yield,113);action('dock');});
pass('drone wing persists restart and stays with hull',()=>{db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);const v=view(),ship=v.flight.activeShip,old=v.flight.ships.find(x=>x.id!==ship);assert.equal(v.flight.drones.count,2);action('select-ship',{ship:old.id});assert.equal(view().flight.drones.count,0);action('select-ship',{ship});action('unload-drone',{asset:'Mining Drone I',ship});assert.equal(stock('Mining Drone I'),2);assert.equal(view().flight.drones.count,1);});
const asset='Antimatter Charge S';let job;const fund=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
pass('blueprint location and purchase replay',()=>{const o=view().flight.industry.offers.find(x=>x.asset===asset),r={asset,price:o.price,requestId:'blueprint-replay-001'};assert(!o.owned);action('buy-blueprint',r);assert(action('buy-blueprint',r).replayed);assert.throws(()=>action('buy-blueprint',{asset,price:o.price}));assert(!view('q').flight.industry.offers.find(x=>x.asset===asset).owned);});
pass('quote reports missing and rejects stale terms',()=>{const q=action('industry-quote',{asset,quantity:5});assert(!q.available);fund.run('p','Tritanium','Jita',10);assert.throws(()=>action('install-job',{asset,quantity:6,quote:q.quote}));});
pass('job installation reserves inputs exactly once',()=>{const q=action('industry-quote',{asset,quantity:5}),r={asset,quantity:5,quote:q.quote,requestId:'job-install-replay-01'};assert(q.available);job=action('install-job',r).industryResult.id;assert(action('install-job',r).replayed);assert.equal(stock('Tritanium'),5);assert.throws(()=>action('install-job',{asset,quantity:5,quote:q.quote}));assert.throws(()=>action('deliver-job',{job}));});
pass('foreign job and cancellation protection',()=>{assert.throws(()=>action('cancel-job',{job},'q'));action('cancel-job',{job});assert.equal(stock('Tritanium'),10);assert.throws(()=>action('cancel-job',{job}));});
pass('job persists across reopen and delivery conserves inputs',()=>{const q=action('industry-quote',{asset,quantity:3});job=action('install-job',{asset,quantity:3,quote:q.quote}).industryResult.id;db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);assert.equal(view().flight.industry.jobs[0].id,job);db.prepare('UPDATE world_industry_jobs SET ready_at=1 WHERE id=?').run(job);assert.throws(()=>action('cancel-job',{job}));const r={job,requestId:'job-deliver-replay-01'};action('deliver-job',r);assert(action('deliver-job',r).replayed);assert.equal(stock(asset),3);assert.equal(stock('Tritanium'),7);assert.equal(view().flight.industry.jobs.length,0);});
pass('SQLite integrity and foreign keys',()=>{assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);});console.log('TOTAL '+n);
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
