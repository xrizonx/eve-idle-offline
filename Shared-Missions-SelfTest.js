'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-missions-')),file=path.join(dir,'world.sqlite');let db,e,w,n=0,seq=0;
function start(){db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL');}
function reopen(){w=require('./shared-world').open(db);e=require('./shared-economy').open(db);}
function check(name,fn){fn();n++;console.log('PASS '+name);}
try{start();db.exec(`CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER);CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER);CREATE TABLE archived_pilots(id TEXT PRIMARY KEY,name TEXT);INSERT INTO accounts VALUES('a',0),('b',0);INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);`);reopen();for(const id of ['p','q']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}
const act=(action,args={},id='p',acc='a')=>e.act(acc,{pilot:id,action,requestId:'mission-request-'+String(++seq).padStart(8,'0'),...args}),v=()=>act('view'),m=()=>v().flight.missions.current,ship=v().flight.activeShip;
const req=(agent='agent-1-1',args={})=>act('request-mission',{agent,...args}),mission=(action,args={})=>act(action,{mission:m().id,...args});
const seed=(asset,amount,location='Jita')=>db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount').run('p',asset,location,amount);
const stock=asset=>v().inventory.find(x=>x.asset===asset)?.amount||0;
check('catalog agents, remote agent and unauthorized actions denied',()=>{assert(v().flight.missions.agents.some(a=>a.id==='agent-1-1'));assert.throws(()=>req('agent-2-1'));assert.throws(()=>req('agent-1-2'));assert.throws(()=>act('request-mission',{agent:'agent-1-1'},'p','b'));});
check('offer replay and immutable current offer',()=>{const a={requestId:'offer-test-request-001'};const r=req('agent-1-1',a);assert(req('agent-1-1',a).replayed);assert.equal(m().id,r.missionResult.mission);assert.throws(()=>req());assert.throws(()=>req('agent-2-1',a));});
check('accept and reject incomplete objective',()=>{mission('accept-mission');assert.equal(m().status,'active');assert.throws(()=>mission('claim-mission'));assert.throws(()=>mission('decline-mission'));assert.throws(()=>act('claim-mission',{mission:'wrong'}));});
check('legacy two-kind database upgrades with its active mission intact',()=>{
 const before=m();
 const schema=db.prepare("SELECT sql FROM sqlite_master WHERE name='world_agent_missions'").get().sql;
 db.exec("ALTER TABLE world_agent_missions RENAME TO test_mission_rows");
 db.exec(schema.replace(",'exploration','salvage','distribution'",""));
 db.exec("INSERT INTO world_agent_missions SELECT * FROM test_mission_rows; DROP TABLE test_mission_rows");
 db.close();start();reopen();
 assert.deepEqual(m(),before);
 assert.ok(db.prepare("SELECT 1 FROM sqlite_master WHERE name='world_agent_one_current'").get());
});
check('persistent mission and no cross-account progress',()=>{const before=m();db.close();start();reopen();assert.deepEqual(m(),before);assert.equal(act('view',{},'q','b').flight.missions.current,null);});
// Test synthetic equipment and elapsed cooldowns, actual combat actions.
db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?)').run('p','Gunnery',1);seed('Projectile Turret',1);seed('EMP S',100);act('fit-module',{ship,asset:'Projectile Turret'});const weapon=()=>v().flight.weapons[0],args=()=>({ship,slot:weapon().slot,position:weapon().position,weapon:weapon().asset});const ready=()=>db.prepare('UPDATE world_weapon_magazines SET ready_at=0,reload_at=0 WHERE ship=?').run(ship);act('load-ammo',{...args(),asset:'EMP S',source:'station',quantity:16});ready();act('undock');
function win(){db.prepare('UPDATE world_npc_patrols SET ready_at=0 WHERE pilot=?').run('p');ready();act('start-patrol',{ship});const encounter=v().flight.combat.patrol.id;let r;for(let i=0;i<10;i++){ready();const requestId='kill-mission-'+String(++seq).padStart(12,'0');const a={...args(),encounter,asset:'EMP S',requestId};r=act('fire-patrol',a);if(r.combatResult.victory){assert(act('fire-patrol',a).replayed);return;}}throw Error('Expected victory');}
check('retreat never advances security objective',()=>{act('start-patrol',{ship});act('retreat-patrol',{ship,encounter:v().flight.combat.patrol.id});assert.equal(m().progress,0);});
check('five real patrol victories and replay-safe progress',()=>{for(let i=0;i<5;i++){win();assert.equal(m().progress,i+1);if(i<4){act('dock');const cost=v().flight.combat.repairCost;if(cost)act('repair-ship',{ship,price:cost});ready();act('load-ammo',{...args(),asset:'EMP S',source:'station',quantity:16-weapon().quantity});ready();act('undock');}}assert.throws(()=>mission('claim-mission'));act('dock');});
check('tax and claim rollback then exactly-once LP, standing and reward',()=>{w.act('a',{slot:1,action:'create',name:'Mission Corp',ticker:'MISC'});const corp=v().treasury.id;act('corp-tax',{corporation:corp,rate:1000});const before=v().wallet,id=m().id,a={mission:id,requestId:'claim-mission-replay-001'};db.exec("CREATE TRIGGER fail_mission BEFORE INSERT ON world_agent_lp BEGIN SELECT RAISE(ABORT,'injected');END");assert.throws(()=>act('claim-mission',a),/injected/);assert.equal(v().wallet,before);assert.equal(v().treasury.balance,0);assert.equal(m().status,'active');assert.equal(db.prepare('SELECT COALESCE(SUM(mission_rewards),0) n FROM world_economic_flows').get().n,0);db.exec('DROP TRIGGER fail_mission');const r=act('claim-mission',a);assert.equal(r.missionResult.tax,500);assert(act('claim-mission',a).replayed);assert.equal(v().wallet,before+4500);assert.equal(v().treasury.balance,500);assert.equal(v().treasury.history[0].kind,'mission-tax');assert.equal(r.missionResult.bonusLP,5);assert.equal(v().flight.missions.lp[0].amount,30);assert.equal(v().flight.missions.standings[0].standing_bp,10);assert.equal(v().careers.missions,1);assert.equal(db.prepare('SELECT SUM(mission_rewards) n FROM world_economic_flows').get().n,5000);assert.equal(m(),null);assert.throws(()=>act('claim-mission',{mission:id}));assert.throws(()=>req());});
check('expiry and decline are terminal, no rewards',()=>{db.prepare('UPDATE world_agent_missions SET ended_at=0 WHERE pilot=?').run('p');req();db.prepare('UPDATE world_agent_missions SET expires=0 WHERE id=?').run(m().id);assert.throws(()=>mission('accept-mission'));mission('expire-mission');assert.equal(m(),null);db.prepare('UPDATE world_agent_missions SET ended_at=0 WHERE pilot=?').run('p');req();mission('decline-mission');assert.equal(m(),null);});
check('physical travel to procurement agent',()=>{act('undock');act('jump',{system:'Perimeter'});db.prepare('UPDATE world_flight_pilots SET arrival_at=1 WHERE pilot=?').run('p');act('arrive');act('dock');req('agent-2-1');mission('accept-mission');assert.equal(m().asset,'Scordite');assert.throws(()=>mission('claim-mission'));});
check('procurement consumes station stock and settles with tax',()=>{seed('Scordite',100,'Perimeter');db.prepare('UPDATE world_agent_missions SET bonus_until=1 WHERE id=?').run(m().id);const b=v().wallet,t=v().treasury.balance;assert.equal(mission('claim-mission').missionResult.bonusLP,0);assert.equal(stock('Scordite'),20);assert.equal(v().wallet,b+2250);assert.equal(v().treasury.balance,t+250);});
check('corporation standing, Connections and immutable negotiated offers',()=>{
 act('undock');act('jump',{system:'Jita'});db.prepare('UPDATE world_flight_pilots SET arrival_at=1 WHERE pilot=?').run('p');act('arrive');act('dock');
 const second=()=>v().flight.missions.agents.find(a=>a.id==='agent-1-2');
 assert.equal(second().eligible,false);
 db.exec("UPDATE world_agent_progress SET completed=36,standing_bp=360 WHERE pilot='p' AND agent='agent-1-1'");
 assert.equal(second().eligible,false);
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Connections',1),('p','Contract Negotiation',2),('p','Social',3)");
 assert.ok(second().eligible);
 req('agent-1-2');
 assert.equal(m().target,160);assert.equal(m().lp,50);assert.equal(m().reward,5500);
 db.exec("UPDATE world_pilot_skills SET level=3 WHERE pilot='p' AND skill='Contract Negotiation'");
 mission('accept-mission');seed('Veldspar',160);assert.equal(m().reward,5500);
 mission('claim-mission');reopen();
 assert.equal(v().flight.missions.standings.find(x=>x.agent==='agent-1-2').standing_bp,12);
 assert.equal(db.prepare("SELECT bonus FROM world_agent_social WHERE pilot='p'").get().bonus,15);
});
check('LP hull redemption debits station scrap, wallet and points atomically',()=>{
 const offer='lp-1-7',q=()=>v().flight.missions.store.find(o=>o.id===offer);
 const r={offer,price:q().price,requestId:'loyalty-redemption-test'};
 assert.throws(()=>act('redeem-loyalty',r));
 db.exec("UPDATE world_agent_lp SET amount=175 WHERE pilot='p' AND corporation='Caldari Navy'");
 seed('Scrap',5);
 const before=v().wallet;
 assert.equal(q().reason,'');
 assert.throws(()=>act('redeem-loyalty',{...r,price:1}));
 assert.throws(()=>act('redeem-loyalty',{...r,offer:'lp-2-1'}));
 db.exec("CREATE TRIGGER fail_loyalty BEFORE INSERT ON world_ledger_balances WHEN NEW.asset='Packaged Frigate' BEGIN SELECT RAISE(ABORT,'injected');END");
 assert.throws(()=>act('redeem-loyalty',r),/injected/);
 assert.equal(stock('Scrap'),5);assert.equal(v().wallet,before);assert.equal(q().reason,'');
 db.exec('DROP TRIGGER fail_loyalty');
 act('redeem-loyalty',r);reopen();assert(act('redeem-loyalty',r).replayed);
 assert.equal(stock('Packaged Frigate'),1);assert.equal(stock('Scrap'),0);assert.equal(v().wallet,before-r.price);
 assert.equal(v().flight.missions.lp.find(x=>x.corporation==='Caldari Navy').amount,0);
 assert.throws(()=>act('redeem-loyalty',{...r,offer:'lp-1-1'}));
});
check('repeat decline is agent specific, survives restart and applies once',()=>{
 const other=(action,opts={})=>act(action,opts,'q','b');
 const state=()=>other('view').flight.missions;
 const offer=()=>{other('request-mission',{agent:'agent-1-1'});return state().current;};
 const first=offer();
 assert.equal(other('decline-mission',{mission:first.id}).missionResult.penalty,0);
 db.exec("UPDATE world_agent_missions SET ended_at=ended_at-61000 WHERE pilot='q'");
 const second=offer();assert.ok(second.declineUntil>Date.now());
 const cmd={mission:second.id,requestId:'repeat-decline-232'};
 assert.equal(other('decline-mission',cmd).missionResult.penalty,.05);
 assert(other('decline-mission',cmd).replayed);
 db.close();start();reopen();
 assert.equal(state().standings.find(x=>x.agent==='agent-1-1').standing_bp,-5);
 db.exec("UPDATE world_agent_missions SET ended_at=ended_at-14401000 WHERE pilot='q'");
 const third=offer();assert.ok(third.declineUntil<=Date.now());
 assert.equal(other('decline-mission',{mission:third.id}).missionResult.penalty,0);
});
check('salvage requires an emptied NPC wreck, not partial or replayed loot',()=>{
 db.exec("UPDATE world_flight_pilots SET system='Tama' WHERE pilot='q';UPDATE world_owned_ships SET system='Tama' WHERE pilot='q';UPDATE world_economy_pilots SET station='Tama' WHERE id='q'");
 const q=(action,args)=>act(action,args,'q','b'),flight=()=>q('view').flight;
 const agent=flight().missions.agents.find(x=>x.specialization==='salvage');
 q('request-mission',{agent:agent.id});
 q('accept-mission',{mission:flight().missions.current.id});q('undock');
 db.prepare("INSERT INTO world_wrecks VALUES('test-wreck','q','Tama','test-patrol','npc',NULL,NULL,?,0)").run(Date.now()+60000);
 db.exec("INSERT INTO world_wreck_items VALUES('test-wreck','Burned Logic Circuit',2)");
 const args={ship:flight().activeShip,wreck:'test-wreck',asset:'Burned Logic Circuit',quantity:1};
 q('loot-wreck',args);assert.equal(flight().missions.current.progress,0);
 args.requestId='salvage-final-stack-01';q('loot-wreck',args);q('loot-wreck',args);
 assert.equal(flight().missions.current.progress,1);
});
check('sealed courier reserves capacity until destination handoff, then requires a return',()=>{
 const travel=system=>{
  act('undock');act('jump',{system});db.exec("UPDATE world_flight_pilots SET arrival_at=1 WHERE pilot='p'");act('arrive');act('dock');
 };
 travel('New Caldari');req('agent-3-1');
 const volume=m().route.volume,destination=m().route.destination;
 assert.equal(volume,25);
 seed('Veldspar',150,'New Caldari');act('load',{asset:'Veldspar',quantity:150});
 assert.throws(()=>mission('accept-mission'),/cargo space/);
 act('unload',{asset:'Veldspar',quantity:25,hold:'cargo'});
 mission('accept-mission');assert.equal(v().flight.holds.cargo.used,150);
 assert.throws(()=>act('load',{asset:'Veldspar',quantity:1}));
 assert.throws(()=>mission('deliver-mission'));assert.throws(()=>mission('claim-mission'));
 travel(destination);db.close();start();reopen();
 const args={requestId:'sealed-freight-delivery-01'};
 mission('deliver-mission',args);assert.ok(mission('deliver-mission',args).replayed);
 assert.equal(v().flight.holds.cargo.used,125);assert.equal(m().progress,1);
 assert.throws(()=>mission('claim-mission'));travel('New Caldari');mission('claim-mission');
 assert.equal(m(),null);
});
check('ordered campaign credits claims across upgrades and ignores unrelated work',()=>{
 const arc=()=>v().flight.missions.campaign;
 assert.equal(arc().completed,3);
 assert.equal(arc().next.system,'Urlen');
 assert.deepEqual(arc().route,['New Caldari','Urlen']);
 db.close();start();reopen();assert.equal(arc().completed,3);
 assert.equal(act('view',{},'q','b').flight.missions.campaign.completed,0);
});
check('three courier stops reserve the remaining shipment and pay only after returning',()=>{
 const travel=system=>{
  act('undock');act('jump',{system});db.exec("UPDATE world_flight_pilots SET arrival_at=1 WHERE pilot='p'");act('arrive');act('dock');
 };
 act('unload',{asset:'Veldspar',quantity:125,hold:'cargo'});
 travel('Jita');
 db.exec("UPDATE world_agent_progress SET completed=100 WHERE pilot='p' AND agent='agent-1-1'");
 req('agent-1-3');const stops=m().route.stops;
 assert.equal(new Set(stops).size,3);mission('accept-mission');
 for(let i=0;i<3;i++){
  assert.equal(m().route.destination,stops[i]);assert.equal(v().flight.holds.cargo.used,25*(3-i));
  travel(stops[i]);assert.throws(()=>mission('deliver-mission',{stop:i+1}));
  const args={stop:i,requestId:'courier-three-stop-00'+i};
  mission('deliver-mission',args);assert(mission('deliver-mission',args).replayed);
  assert.throws(()=>mission('deliver-mission',{...args,stop:i+1}));
  db.close();start();reopen();assert.equal(m().progress,i+1);
  assert.throws(()=>mission('claim-mission'));
 }
 assert.equal(v().flight.holds.cargo.used,0);
 for(const system of m().route.path.slice(1))travel(system);
 mission('claim-mission');assert.equal(m(),null);
});
check('foreign key and integrity checks',()=>{assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');});
console.log('TOTAL '+n);
}finally{db?.close();fs.rmSync(dir,{recursive:true,force:true});}
