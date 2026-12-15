'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-combat-')),file=path.join(dir,'world.sqlite');let db,e,n=0,seq=0;
function start(){db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL');}
function check(name,fn){fn();n++;console.log('PASS '+name);}
try{start();db.exec(`CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER);CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER);INSERT INTO accounts VALUES('a',0),('b',0);INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);`);e=open(db);for(const id of ['p','q']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}const act=(action,args={},id='p',acc='a')=>e.act(acc,{pilot:id,action,requestId:'weapons-request-'+String(++seq).padStart(8,'0'),...args});const v=()=>act('view'),ship=v().flight.activeShip;
 const seed=(asset,amount)=>db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount').run('p',asset,'Jita',amount);const stock=asset=>v().inventory.find(x=>x.asset===asset)?.amount||0;
 db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?)').run('p','Gunnery',1);for(const [asset,amount] of [['Projectile Turret',1],['Energy Turret',1],['EMP S',30],['Multifrequency S',1],['Lead Charge S',10]])seed(asset,amount);
 act('fit-module',{ship,asset:'Projectile Turret'});act('fit-module',{ship,asset:'Energy Turret'});const w=(name='Projectile Turret')=>v().flight.weapons.find(x=>x.asset===name),args=(name='Projectile Turret')=>({ship,slot:w(name).slot,position:w(name).position,weapon:name});const load=(asset,quantity,extra={})=>act('load-ammo',{...args(),asset,quantity,source:'station',...extra});const ready=()=>db.prepare('UPDATE world_weapon_magazines SET reload_at=0,ready_at=0 WHERE ship=?').run(ship);
 const combat=()=>v().flight.combat,patrol=()=>combat().patrol,fire=(extra={})=>act('fire-patrol',{...args(),asset:'EMP S',encounter:patrol().id,...extra});
 check('defensive skills and fitting match offline health without resetting stored damage',()=>{
  const g=require('./game'),offline=g.fresh(),levels={Engineering:3,'Shield Management':4,'Hull Plating':2,'Shield Operation':1};
  const insert=db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?)');
  for(const [k,n] of Object.entries(levels))insert.run('p',k,n);
  seed('Shield Extender',1);
  const preview=act('fit-preview',{ship,asset:'Shield Extender'});
  act('fit-module',{ship,asset:'Shield Extender'});
  const row=v().flight.fitting.modules.find(m=>m.asset==='Shield Extender');
  Object.assign(offline.skills,levels);
  offline.ship='Corvette';offline.modules=['Shield Extender'];
  const {shield,armor,hull}=g.limits(offline);
  assert.deepEqual(combat().maxHealth,{shield,armor,hull});
  assert.deepEqual(preview.maxHealth,combat().maxHealth);
  db.prepare('INSERT INTO world_ship_damage VALUES(?,?,?,?)').run(ship,10,20,15);
  act('unfit-module',{ship,slot:row.slot,position:row.position,asset:row.asset});
  assert.deepEqual(combat().health,{shield:10,armor:20,hull:15});
  db.prepare('DELETE FROM world_ship_damage WHERE ship=?').run(ship);
  for(const k of Object.keys(levels))db.prepare('DELETE FROM world_pilot_skills WHERE pilot=? AND skill=?').run('p',k);
 });
 check('patrol retaliation matches offline resistance and respects hull loss rules',()=>{
  const g=require('./game'),D=require('./defense'),s=g.fresh();
  s.ship='Corvette';s.modules=['Shield Hardener'];s.skills['Resistance Training']=4;
  const profile=[0,.2,.8,0],initial={shield:40,armor:30,hull:30};
  const hit=(d,amount,risk=false)=>D.patrolHit(d,s.ship,g.SHIPS[s.ship],s.skills,s.modules,g.MODULES,amount,profile,risk);
  const d={...initial},expected={...initial},limits=g.limits(s);
  profile.forEach((part,i)=>D.damage(expected,limits,part*86,D.TYPES[i]));
  const loss=hit(d,86);
  for(const k of D.LAYERS)assert.equal(d[k],Math.round(expected[k]),k);
  assert.equal(loss,D.sum(initial)-D.sum(d));
  assert.ok(loss<D.patrolHit({...initial},s.ship,g.SHIPS[s.ship],{},[],g.MODULES,86,profile,false));
  assert.equal(hit({...initial},500),99);assert.equal(hit({...initial},500,true),100);
 });
 check('start requires undocked loaded weapon',()=>{assert.throws(()=>act('start-patrol',{ship}));act('undock');assert.throws(()=>act('start-patrol',{ship}));act('dock');load('EMP S',16);ready();act('undock');
 const clock=Date.now;
 try{
  const window=Math.ceil(clock()/32400000)*3;
  Date.now=()=>window*10800000+2000;
  const before=v().flight.combat.maxHealth.shield;

  act('start-invasion',{ship,period:window});
  assert.match(patrol().name,/Invasion/);assert.equal(patrol().bounty,360);
  db.exec("DELETE FROM world_npc_patrols WHERE pilot='p'");
  Date.now=()=>(window+2)*10800000+2000;
  assert.throws(()=>act('start-invasion',{ship,period:window}));

  act('recover-discovery',{ship,period:window+2});
  assert.throws(()=>act('recover-discovery',{ship,period:window+2}));
  assert.equal(act('universe-map').systems.find(x=>x.name==='Jita').remaining,19);

  assert.equal(v().flight.combat.maxHealth.shield,before);
 }finally{Date.now=clock;}
 act('start-patrol',{ship});assert.equal(patrol().status,'active');assert.equal(patrol().hp,30);});
 check('foreign pilot, stale encounter, practice and travel blocked',()=>{assert.throws(()=>act('fire-patrol',{...args(),asset:'EMP S',encounter:patrol().id},'p','b'));assert.throws(()=>fire({encounter:'wrong'}));assert.throws(()=>act('practice-fire',{...args(),asset:'EMP S'}));assert.throws(()=>act('dock'));assert.throws(()=>act('jump',{system:'Perimeter'}));assert.throws(()=>act('start-mining'));assert.equal(w().quantity,16);});
 check('first shot damage and retaliation atomically consume ammo',()=>{const initial=combat().health.shield,r=fire().combatResult;assert.ok(r.dealt>0&&r.incoming>0);assert.equal(initial-combat().health.shield,r.incoming);assert.equal(w().quantity,15);assert.ok(patrol().hp<30);assert.ok(combat().health.shield<combat().maxHealth.shield);assert.throws(()=>fire());});
 check('restart preserves health patrol and cooldown',()=>{const c=combat();db.close();start();e=open(db);assert.deepEqual(combat(),c);assert.throws(()=>fire());});
 check('injected health write failure rolls back shot',()=>{ready();const before=patrol().hp,q=w().quantity;db.exec("CREATE TRIGGER fail_damage BEFORE UPDATE ON world_ship_damage BEGIN SELECT RAISE(ABORT,'injected'); END"); // force nonlethal target HP for this shot
 db.prepare('UPDATE world_npc_patrols SET hp=30 WHERE pilot=?').run('p');assert.throws(()=>fire(),/injected/);assert.equal(w().quantity,q);assert.equal(patrol().hp,30);db.exec('DROP TRIGGER fail_damage');db.prepare('UPDATE world_npc_patrols SET hp=? WHERE pilot=?').run(before,'p');});
 check('victory pays bounty once, persists encounter history and records the faucet',()=>{db.prepare('INSERT OR REPLACE INTO world_crystals(pilot,dry) VALUES(?,9)').run(v().pilot);const before=v().wallet;let r;const id='combat-victory-request-001';for(let i=0;i<8;i++){ready();r=fire({requestId:i===0?id:'combat-victory-request-00'+(i+1)});if(r.combatResult.victory){const rid=i===0?id:'combat-victory-request-00'+(i+1);assert.equal(fire({requestId:rid}).replayed,true);assert.throws(()=>fire({requestId:rid,encounter:'stale'}));break;}}assert.equal(patrol().status,'victory');assert.equal(v().wallet,before+180);assert.equal(v().careers.combat,1);assert.equal(v().community.gear.cores,1);const entry=combat().history[0];assert.equal(entry.result,'victory');assert.equal(entry.bounty,180);assert.equal(entry.system,'Jita');assert(entry.finished_at>=entry.started_at);assert.equal(db.prepare('SELECT patrol_bounties FROM world_economic_flows WHERE day=?').get(Math.floor(Date.now()/86400000)).patrol_bounties,180);assert.throws(()=>fire());assert.throws(()=>act('start-patrol',{ship}));});
 check('dock and quoted repair restore persistent damage',()=>{act('dock');const cost=combat().repairCost,before=v().wallet;assert.ok(cost>0);assert.throws(()=>act('repair-ship',{ship,price:cost+1}));act('repair-ship',{ship,price:cost});assert.equal(v().wallet,before-cost);assert.deepEqual(combat().health,combat().maxHealth);});
 check('crystal consumes one guaranteed core once and boosts compatible lasers',()=>{
 const upgrade={grade:0,requestId:'crystal-upgrade-replay-01'};
 assert.equal(act('upgrade-crystal',upgrade).grade,1);assert(act('upgrade-crystal',upgrade).replayed);
 assert.equal(v().community.gear.cores,0);assert.equal(v().miningPlan.extra,2);
 assert.throws(()=>act('upgrade-crystal',{grade:1}));
});
 check('grade upgrades bind to the pilot and scale shield capacity',()=>{
 const prior=combat().maxHealth.shield;
 db.prepare('UPDATE world_crystals SET cores=4 WHERE pilot=?').run(v().pilot);
 for(const kind of ['weapons','shields','drones','industry']){
  act('upgrade-grade',{kind,grade:0});
  assert.throws(()=>act('upgrade-grade',{kind,grade:0}));
 }
 assert.equal(v().community.gear.cores,0);
 assert.equal(combat().maxHealth.shield,Math.ceil(prior*1.05));
 db.prepare('DELETE FROM world_grades WHERE pilot=?').run(v().pilot);
});
 check('retreat persists cooldown and separate history without bounty',()=>{db.prepare('UPDATE world_npc_patrols SET ready_at=0 WHERE pilot=?').run('p');ready();act('undock');act('start-patrol',{ship});const before=v().wallet;act('retreat-patrol',{ship,encounter:patrol().id});assert.equal(patrol().status,'retreated');assert.equal(v().wallet,before);assert.equal(combat().history[0].result,'retreated');assert.equal(combat().history[0].bounty,0);assert.throws(()=>act('start-patrol',{ship}));});
 check('defeat retains one hull HP, no bounty',()=>{db.prepare('UPDATE world_npc_patrols SET ready_at=0 WHERE pilot=?').run('p');ready();act('start-patrol',{ship});db.prepare('UPDATE world_ship_damage SET shield=0,armor=0,hull=2 WHERE ship=?').run(ship);const before=v().wallet;assert.equal(fire().combatResult.defeated,true);assert.equal(combat().health.hull,1);assert.equal(patrol().status,'defeated');assert.equal(v().wallet,before);act('dock');});
 check('mixed bay separates mining payloads and patrol volleys, with cooldown and replay protection',()=>{
  seed('Projectile Turret',1);seed('EMP S',30);
  db.exec("INSERT INTO world_pilot_skills VALUES('p','Drones',2),('p','Mining',1)");
  act('buy-ship',{hull:'Venture'});
  const id=v().flight.ships.find(x=>x.hull==='Venture').id;
  act('select-ship',{ship:id});
  const drone={ship:id,asset:'Light Combat Drone I'},miner={ship:id,asset:'Mining Drone I'};
  for(const a of [drone,miner]){
   act('buy-drone',{...a,price:a===drone?6000:4000,quantity:1});
   act('load-drone',a);
  }
  assert.equal(v().flight.drones.yield,6);
  act('fit-module',{ship:id,asset:'Projectile Turret'});
  const shot={ship:id,slot:'high',position:0,weapon:'Projectile Turret',asset:'EMP S'};
  act('load-ammo',{...shot,quantity:12,source:'station'});
  db.exec("UPDATE world_npc_patrols SET ready_at=0; UPDATE world_weapon_magazines SET reload_at=0");
  act('undock');act('start-patrol',{ship:id});
  shot.encounter=patrol().id;
  assert.throws(()=>act('recall-drone',miner));
  act('recall-drone',drone);
  assert.equal(act('fire-patrol',shot).combatResult.shot.droneDamage,0);
  act('deploy-drone',drone);
  db.exec('UPDATE world_weapon_magazines SET ready_at=0; UPDATE world_npc_patrols SET hp=100');
  const request={...shot,requestId:'combat-drone-shot-226'};
  const hit=act('fire-patrol',request).combatResult;
  assert.ok(hit.shot.droneDamage>0);
  assert(act('fire-patrol',request).replayed);
  assert.equal(patrol().hp,100-hit.dealt);
  db.exec('UPDATE world_weapon_magazines SET ready_at=0');
  assert.equal(act('fire-patrol',shot).combatResult.shot.droneDamage,0);
  act('retreat-patrol',{ship:id,encounter:shot.encounter});
  act('dock');
  const damaged=v().flight.drones.units[0];
  assert.ok(damaged.hp<damaged.maxHp);
  db.close();start();e=open(db);
  assert.deepEqual(v().flight.drones.units[0],damaged);
  assert.throws(()=>act('unload-drone',drone),/Repair drones/);
  act('repair-ship',{ship:id,price:combat().repairCost});
  assert.equal(combat().droneRepairCost,0);
  act('unload-drone',drone);
  assert.equal(stock(drone.asset),1);
 });
 check('individual combat drones survive standard defeat and are lost once in risk patrols',()=>{
  const ship=v().flight.activeShip,drone={ship,asset:'Light Combat Drone I'};
  act('unload-drone',{ship,asset:'Mining Drone I'});
  act('buy-drone',{...drone,price:6000,quantity:1});
  act('load-drone',drone);act('load-drone',drone);
  const units=()=>v().flight.drones.units;
  const [a,b]=units();
  act('recall-drone',{...drone,unit:a.id});
  assert.throws(()=>act('recall-drone',{...drone,unit:a.id}));
  const shoot=()=>{
   db.exec('UPDATE world_weapon_magazines SET ready_at=0; UPDATE world_npc_patrols SET hp=100');
   return {ship,slot:'high',position:0,weapon:'Projectile Turret',asset:'EMP S',encounter:patrol().id};
  };
  act('undock');db.exec('UPDATE world_npc_patrols SET ready_at=0; UPDATE world_weapon_magazines SET ready_at=0');
  act('start-patrol',{ship});
  db.prepare('UPDATE world_combat_drones SET hp=2 WHERE id=?').run(b.id);
  act('fire-patrol',shoot());
  assert.equal(units()[1].hp,1);assert.equal(units()[1].deployed,0);
  assert.equal(units()[0].hp,a.hp);
  assert.throws(()=>act('deploy-drone',{...drone,unit:b.id}),/Repair/);
  act('retreat-patrol',{ship,encounter:patrol().id});
  act('deploy-drone',{...drone,unit:a.id});
  db.exec('UPDATE world_npc_patrols SET ready_at=0; UPDATE world_weapon_magazines SET ready_at=0');
  db.prepare('UPDATE world_combat_drones SET hp=2 WHERE id=?').run(a.id);
  act('start-risk-patrol',{ship});
  const req={...shoot(),requestId:'wing-risk-loss-228'};
  assert.equal(act('fire-patrol',req).combatResult.shot.droneHit.destroyed,true);
  assert(act('fire-patrol',req).replayed);
  assert.equal(units().length,1);assert.equal(units()[0].id,b.id);
  assert.equal(v().flight.drones.count,1);
  act('retreat-patrol',{ship,encounter:patrol().id});
  act('dock');
 });
 check('two drones target independently with no ammunition, no duplicate turn and a persistent escort',()=>{
  const ship=v().flight.activeShip;
  act('repair-ship',{ship,price:combat().repairCost});
  const drone={ship,asset:'Light Combat Drone I'};
  act('deploy-drone',drone);
  act('buy-drone',{...drone,quantity:1,price:6000});act('load-drone',drone);
  const [first,second]=v().flight.drones.units;
  db.exec('UPDATE world_npc_patrols SET ready_at=0; UPDATE world_weapon_magazines SET ready_at=0');
  const w=v().flight.weapons[0];
  act('unload-ammo',{ship,slot:w.slot,position:w.position,weapon:w.asset,asset:w.ammo});
  act('undock');act('start-patrol',{ship});
  const encounter=patrol().id,req={ship,encounter,unit:first.id,target:'escort',requestId:'drone-target-229-001'};
  const hp=patrol().hp;
  assert.throws(()=>act('drone-strike',{...req,unit:'foreign'}));
  const hit=act('drone-strike',req).combatResult;
  assert.ok(hit.dealt>0);assert.equal(patrol().hp,hp);assert.equal(patrol().escort,10-hit.dealt);
  assert(act('drone-strike',req).replayed);
  assert.throws(()=>act('drone-strike',{...req,target:'primary'}));
  assert.throws(()=>act('drone-strike',{...req,requestId:'drone-target-229-002'}),/cycling/);
  act('drone-strike',{ship,encounter,unit:second.id,target:'primary'});
  assert.ok(patrol().hp<hp);
  const before=patrol().hp;
  db.close();start();e=open(db);assert.equal(patrol().escort,10-hit.dealt);
  db.exec('UPDATE world_combat_drones SET ready_at=0');
  act('drone-strike',{ship,encounter,unit:first.id,target:'escort'});
  assert.equal(patrol().escort,0);assert.equal(patrol().hp,before);
  assert.throws(()=>act('drone-strike',{ship,encounter,unit:second.id,target:'escort'}),/destroyed/);
  db.exec("UPDATE world_npc_patrols SET hp=1 WHERE pilot='p'");
  assert(act('drone-strike',{ship,encounter,unit:second.id,target:'primary'}).combatResult.victory);
 });
 check('capacitor charges, Nosferatu and sensor boost persist and settle once',()=>{
  const ship=v().flight.activeShip;
  act('dock');
  db.exec("INSERT OR REPLACE INTO world_pilot_skills VALUES('p','Electronic Warfare',2),('p','Energy Storage',2); UPDATE world_npc_patrols SET ready_at=0; UPDATE world_combat_drones SET ready_at=0");
  const assets=['Small Energy Nosferatu I','Sensor Booster I','Small Capacitor Booster I'];
  for(const asset of assets){seed(asset,1);act('fit-module',{ship,asset});}
  seed('Cap Booster 50',1);act('load',{asset:'Cap Booster 50',quantity:1});
  act('undock');act('start-patrol',{ship});
  const encounter=patrol().id,use=i=>act('ewar-patrol',{ship,encounter,asset:assets[i]});
  const reset=()=>db.exec('UPDATE world_npc_patrols SET ewar_ready=0');
  const empty=()=>db.prepare('INSERT OR REPLACE INTO world_ship_energy VALUES(?,0,?)').run(ship,Date.now()+30000);
  empty();assert.equal(use(0).combatResult.recovered,10);
  reset();assert.throws(()=>use(0),/drained/);
  empty();const charge={ship,encounter,asset:assets[2],requestId:'charge-consumption-245'};
  assert(act('ewar-patrol',charge).combatResult.recovered>0);
  db.close();start();e=open(db);
  assert(act('ewar-patrol',charge).replayed);
  reset();assert.throws(()=>use(2),/Cap Booster/);
  assert.equal(use(1).combatResult.sensor,40);
  const unit=v().flight.drones.units[0].id;
  const hit=act('drone-strike',{ship,encounter,unit,target:'primary'}).combatResult;
  assert(hit.shot.sensorBonus>0);assert.equal(patrol().sensor,0);
 });
 check('other pilot has independent patrol and integrity',()=>{assert.equal(act('view',{},'q','b').flight.combat.patrol,null);assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');});
 console.log('TOTAL '+n);
}finally{db?.close();fs.rmSync(dir,{recursive:true,force:true});}
