'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy'),{ITEMS,SHIPS}=require('./game');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-resources-')),file=path.join(dir,'test.sqlite');let db=new DatabaseSync(file),e,n=0,seq=0;
function pass(label,fn){fn();n++;console.log('PASS '+label);}
function action(action,opts={},pilot='p',account=pilot==='p'?'a':'b'){return e.act(account,{pilot,action,requestId:'dev137-resources-'+String(++seq).padStart(8,'0'),...opts});}
const view=(p='p')=>action('view',{},p), stock=(k,p='p')=>view(p).inventory.find(i=>i.asset===k)?.amount||0;const ready=(p)=>db.prepare('UPDATE world_economy_pilots SET cycle_ready=1 WHERE id=?').run(p);
try{db.exec("PRAGMA foreign_keys=ON; CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER); INSERT INTO accounts VALUES('a',0),('b',0); INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);");e=open(db);for(const p of ['p','q']){db.exec('BEGIN');e.init(p);db.exec('COMMIT');}
pass('initial belt read does not write',()=>{assert.equal(view().flight.belt.remaining,20000);assert.equal(db.prepare('SELECT count(*) n FROM world_asteroid_belts').get().n,0);});
pass('shared mining plans honor every catalog hull base yield',()=>{const ship=view().flight.activeShip;db.exec('SAVEPOINT catalog_hull_yield');try{for(const [hull,spec] of Object.entries(SHIPS)){db.prepare('UPDATE world_owned_ships SET hull=? WHERE id=?').run(hull,ship);const plan=view().miningPlan,yield_=Number.isFinite(spec.yield)&&spec.yield>0?spec.yield:SHIPS.Corvette.yield;assert.equal(plan.hullBase,Math.round(100*yield_/SHIPS.Corvette.yield),hull);}}finally{db.exec('ROLLBACK TO catalog_hull_yield; RELEASE catalog_hull_yield');}});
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
 db.exec("SAVEPOINT drone_mastery; INSERT INTO world_pilot_skills VALUES('p','Mining Drone Specialization',5)");
 try{assert.equal(view().flight.drones.yield,8);}
 finally{db.exec('ROLLBACK TO drone_mastery; RELEASE drone_mastery');}
 assert.equal(view().flight.drones.count,2);
 action('recall-drone',cmd);
 assert.throws(()=>action('recall-drone',cmd));
 assert.equal(action('start-mining').plannedYield,view().miningPlan.quantity);
 assert.throws(()=>action('deploy-drone',cmd));
 action('cancel-mining');
 action('deploy-drone',cmd);action('deploy-drone',cmd);
 assert.throws(()=>action('deploy-drone',cmd));
 action('dock');
});
pass('separate wing timing, concurrent lasers, restart and exact-once extraction',()=>{
 const ship=view().flight.activeShip,target='rock-3',requestId='wing-launch-once-001';
 action('undock');
 const wing=action('launch-wing',{ship,target,requestId}).wing;
 assert.equal(wing.readyAt-wing.started,50000);
 assert.equal(wing.quantity,13);
 assert.throws(()=>action('launch-wing',{ship,target:'rock-1',requestId}));
 const args={ship,flight:wing.id,requestId:'wing-collect-once-001'};
 assert.throws(()=>action('collect-wing',args));
 assert.throws(()=>action('dock'));
 assert.equal(action('start-mining',{target:'rock-1'}).plannedYield,view().miningPlan.quantity);
 db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);
 assert.equal(view().flight.drones.flight.id,wing.id);
 db.prepare('UPDATE world_drone_flights SET started=1 WHERE ship=?').run(ship);
 const before=view().flight.belt.remaining;
 assert.equal(action('collect-wing',args).quantity,13);
 assert(action('collect-wing',args).replayed);
 assert.equal(view().flight.belt.remaining,before-13);
 action('cancel-mining');
 const other=action('launch-wing',{ship,target}).wing;
 assert.throws(()=>action('abort-wing',{ship,flight:wing.id}));
 action('abort-wing',{ship,flight:other.id});
 assert.equal(view().flight.belt.remaining,before-13);
 action('dock');
});
pass('drone payloads survive restart and unload independently without double extraction',()=>{
 const ship=view().flight.activeShip;action('undock');
 const w=action('launch-wing',{ship,target:'rock-2'}).wing,args={ship,flight:w.id};
 assert.deepEqual(w.payloads.map(x=>x.planned),[6,7]);
 assert.throws(()=>action('secure-wing',args));
 const before=view().flight.belt.remaining;
 db.prepare('UPDATE world_drone_flights SET started=1 WHERE ship=?').run(ship);
 assert.equal(action('secure-wing',args).quantity,13);
 assert.throws(()=>action('secure-wing',args));assert.throws(()=>action('abort-wing',args));
 const request={...args,slot:1,requestId:'payload-receipt-01'};
 assert.equal(action('collect-wing',request).quantity,6);
 db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);
 assert.equal(view().flight.drones.flight.quantity,7);
 assert(action('collect-wing',request).replayed);
 assert.throws(()=>action('collect-wing',{...request,slot:2}));
 assert.throws(()=>action('collect-wing',{...args,slot:1}));
 assert.equal(action('collect-wing',args).quantity,7);
 assert.equal(view().flight.belt.remaining,before-13);
 assert.equal(view().flight.drones.flight,null);action('dock');
});
pass('independent drone targets and early unloading preserve other flights',()=>{
 const ship=view().flight.activeShip;action('undock');
 const args={ship,targets:['rock-1','rock-3'],requestId:'split-drones-launch-01'};
 assert.throws(()=>action('launch-wing',{...args,targets:['rock-1']}));
 const w=action('launch-wing',args).wing;
 assert.throws(()=>action('launch-wing',{...args,targets:['rock-3','rock-1']}));
 assert.deepEqual(w.payloads.map(x=>x.readyAt-w.started),[20000,50000]);
 const before=view().flight.belt.asteroids.map(x=>x.remaining);
 const set=db.prepare('UPDATE world_drone_flights SET started=? WHERE ship=?');
 set.run(Date.now()-22000,ship);
 const collect=slot=>action('collect-wing',{ship,flight:w.id,slot});
 assert.throws(()=>collect(2));assert.equal(collect(1).quantity,6);
 assert.equal(view().flight.drones.flight.quantity,7);
 set.run(1,ship);assert.equal(collect(2).quantity,7);
 assert.deepEqual(view().flight.belt.asteroids.map((x,i)=>before[i]-x.remaining),[6,0,7]);
 action('dock');
});
pass('drone boosts mining and cannot be unloaded mid-cycle',()=>{const ship=view().flight.activeShip;action('undock');const planned=action('start-mining').plannedYield;assert.equal(planned,view().miningPlan.quantity);assert.throws(()=>action('unload-drone',{asset:'Mining Drone I',ship}));ready('p');assert.equal(action('claim-mining').yield,planned);action('dock');});
pass('drone wing persists restart and stays with hull',()=>{db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);const v=view(),ship=v.flight.activeShip,old=v.flight.ships.find(x=>x.id!==ship);assert.equal(v.flight.drones.count,2);action('select-ship',{ship:old.id});assert.equal(view().flight.drones.count,0);action('select-ship',{ship});action('unload-drone',{asset:'Mining Drone I',ship});assert.equal(stock('Mining Drone I'),2);assert.equal(view().flight.drones.count,1);});
pass('mining drone wear scales with distance and Drone Durability, repairs at station and can destroy a drone',()=>{
 const ship=view().flight.activeShip;db.prepare('UPDATE world_mining_drone_units SET hp=30 WHERE ship=?').run(ship);db.prepare("INSERT INTO world_pilot_skills VALUES('p','Drone Durability',5) ON CONFLICT(pilot,skill) DO UPDATE SET level=5").run();action('undock');
 const flight=action('launch-wing',{ship,targets:['rock-3']}).wing;db.prepare('UPDATE world_drone_flights SET started=1 WHERE ship=?').run(ship);action('secure-wing',{ship,flight:flight.id});
 const payload=db.prepare('SELECT drone_damage,drone_lost FROM world_drone_payloads WHERE flight=?').get(flight.id);assert.equal(payload.drone_damage,3);assert.equal(payload.drone_lost,0);assert.equal(view().flight.drones.miningUnits[0].hp,27);
 action('collect-wing',{ship,flight:flight.id});action('dock');assert.equal(view().flight.drones.miningRepairCost,3);const price=view().flight.combat.repairCost;action('repair-ship',{ship,price});assert.equal(view().flight.drones.miningUnits[0].hp,30);
 db.prepare('UPDATE world_mining_drone_units SET hp=1 WHERE ship=?').run(ship);db.prepare("DELETE FROM world_pilot_skills WHERE pilot='p' AND skill='Drone Durability'").run();action('undock');
 const fragile=action('launch-wing',{ship,targets:['rock-3']}).wing;db.prepare('UPDATE world_drone_flights SET started=1 WHERE ship=?').run(ship);action('secure-wing',{ship,flight:fragile.id});
 const lost=db.prepare('SELECT drone_damage,drone_lost FROM world_drone_payloads WHERE flight=?').get(fragile.id);assert.equal(lost.drone_damage,1);assert.equal(lost.drone_lost,1);assert.equal(view().flight.drones.miningUnits.length,0);assert.equal(view().flight.drones.wing.find(x=>x.asset==='Mining Drone I'),undefined);action('collect-wing',{ship,flight:fragile.id});action('dock');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
});
pass('autonomous multi-cycle extraction persists its timer and binds the queue to the launch receipt',()=>{
 const ship=view().flight.activeShip;action('buy-drone',{asset:'Mining Drone I',price:4000,quantity:1,ship});action('load-drone',{asset:'Mining Drone I',ship});action('undock');const request={ship,targets:['rock-1'],cycles:3,requestId:'autonomous-mining-queue-001'};
 const launched=action('launch-wing',request).wing;assert.equal(launched.cycles,3);assert.equal(launched.readyAt-launched.started,40000);assert.equal(action('launch-wing',request).replayed,true);assert.throws(()=>action('launch-wing',{...request,cycles:2}));
 db.prepare('UPDATE world_drone_flights SET started=1 WHERE ship=?').run(ship);action('secure-wing',{ship,flight:launched.id});const secured=view().flight.drones.flight;assert.equal(secured.cycles,3);assert.equal(secured.payloads[0].amount,launched.quantity);assert.equal(secured.payloads[0].drone_damage,6);assert.equal(secured.payloads[0].hp,24);
 action('collect-wing',{ship,flight:launched.id});assert.equal(view().flight.drones.flight,null);assert.equal(view().flight.drones.miningUnits[0].hp,24);action('dock');
});
const asset='Antimatter Charge S';let job;const fund=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
pass('blueprint location and purchase replay',()=>{const o=view().flight.industry.offers.find(x=>x.asset===asset),r={asset,price:o.price,requestId:'blueprint-replay-001'};assert(!o.owned);action('buy-blueprint',r);assert(action('buy-blueprint',r).replayed);assert.throws(()=>action('buy-blueprint',{asset,price:o.price}));assert(!view('q').flight.industry.offers.find(x=>x.asset===asset).owned);});
pass('ship production matches hull class and lineage, preserving material reservations',()=>{
 const {construction}=require('./skill-effects'),g=require('./game');
 for(const [name,h] of Object.entries(g.SHIPS)){
  const info=construction({},name,h);
  for(const skill of info.skills)assert.ok(g.SKILL_DATA[skill],name+' '+skill);
 }
 const asset='Packaged Paladin',quote=()=>action('industry-quote',{asset,quantity:2});
 const old=quote();
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Advanced Large Ship Construction',3),('p','Amarr Starship Engineering',2)");
 try{
  const current=quote();assert.equal(current.construction.percent,10);
  assert.equal(action('industry-quote',{asset:'Packaged Golem',quantity:2}).construction.percent,6);
  assert.deepEqual(current.reserved,old.reserved);
  assert.ok(current.duration<old.duration*.91);
  const offline=g.fresh();
  offline.blueprints.Paladin={recipe:'Paladin',runs:null,location:'Jita',me:0,te:0};
  Object.assign(offline.skills,{'Advanced Large Ship Construction':3,'Amarr Starship Engineering':2});
  const local=g.quoteJob(offline,{key:'Paladin',qty:2},false);
  assert.deepEqual(local.construction,current.construction);
  assert.equal(Math.ceil(local.duration*1000),current.duration);
  assert.throws(()=>action('install-job',{asset,quantity:2,quote:old.quote}),/changed/);
 }finally{db.exec("DELETE FROM world_pilot_skills WHERE pilot='p' AND skill IN ('Advanced Large Ship Construction','Amarr Starship Engineering')");}
});
pass('quote reports missing and rejects stale terms',()=>{const q=action('industry-quote',{asset,quantity:5});assert(!q.available);fund.run('p','Tritanium','Jita',10);assert.throws(()=>action('install-job',{asset,quantity:6,quote:q.quote}));});
pass('job installation reserves inputs exactly once',()=>{const q=action('industry-quote',{asset,quantity:5}),r={asset,quantity:5,quote:q.quote,requestId:'job-install-replay-01'};assert(q.available);job=action('install-job',r).industryResult.id;assert(action('install-job',r).replayed);assert.equal(stock('Tritanium'),5);assert.throws(()=>action('install-job',{asset,quantity:5,quote:q.quote}));assert.throws(()=>action('deliver-job',{job}));});
pass('foreign job and cancellation protection',()=>{assert.throws(()=>action('cancel-job',{job},'q'));action('cancel-job',{job});assert.equal(stock('Tritanium'),10);assert.throws(()=>action('cancel-job',{job}));});
pass('job persists across reopen and delivery conserves inputs',()=>{const q=action('industry-quote',{asset,quantity:3});job=action('install-job',{asset,quantity:3,quote:q.quote}).industryResult.id;db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);assert.equal(view().flight.industry.jobs[0].id,job);db.prepare('UPDATE world_industry_jobs SET ready_at=1 WHERE id=?').run(job);assert.throws(()=>action('cancel-job',{job}));const r={job,requestId:'job-deliver-replay-01'};action('deliver-job',r);assert(action('deliver-job',r).replayed);assert.equal(stock(asset),3);assert.equal(stock('Tritanium'),7);assert.equal(view().flight.industry.jobs.length,0);});
pass('SQLite integrity and foreign keys',()=>{assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);});console.log('TOTAL '+n);
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
