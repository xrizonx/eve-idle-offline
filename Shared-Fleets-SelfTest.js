'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-fleet-')),file=path.join(dir,'world.sqlite');let db,e,n=0,seq=0;
function start(){db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL');}
function reopen(){require('./shared-world').open(db);e=require('./shared-economy').open(db);}
function check(name,fn){fn();n++;console.log('PASS '+name);}
try{start();db.exec(`CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER);CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER);CREATE TABLE archived_pilots(id TEXT PRIMARY KEY,name TEXT);INSERT INTO accounts VALUES('a',0),('b',0),('c',0);INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1),('r','c','Stranger',1);`);reopen();for(const id of ['p','q','r']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}
const account={p:'a',q:'b',r:'c'},act=(id,action,args={},acc=account[id])=>e.act(acc,{pilot:id,action,requestId:'fleet-request-'+String(++seq).padStart(8,'0'),...args}),v=id=>act(id,'view'),ship=id=>v(id).flight.activeShip;
let fleet,plan;
const f=(id,action,args={})=>act(id,'fleet-'+action,{fleet,...args}),consent=id=>f(id,'ready',{plan,ship:ship(id)}),makePlan=()=>{plan=f('p','plan',{system:'Perimeter'}).plan.id;};
check('create replay and foreign ownership',()=>{const args={name:'Mining Wing',requestId:'create-fleet-replay'};fleet=act('p','fleet-create',args).fleet.id;assert(act('p','fleet-create',args).replayed);assert.throws(()=>act('p','fleet-create',{...args,name:'Changed'}));assert.throws(()=>act('p','fleet-create',args,'b'));assert.throws(()=>f('r','accept'));});
check('invitation authorization and decline',()=>{f('p','invite',{target:'q'});assert.equal(v('q').fleets.incoming.length,1);assert.throws(()=>f('r','revoke',{target:'q'}));f('q','decline');assert.equal(v('q').fleets.incoming.length,0);assert.throws(()=>f('q','accept'));});
check('invitation expiry and acceptance',()=>{f('p','invite',{target:'q'});db.exec('UPDATE world_fleet_invites SET expires=1');assert.throws(()=>f('q','accept'));f('p','invite',{target:'q'});f('q','accept');assert.equal(v('p').fleets.roster.length,2);assert.throws(()=>f('q','invite',{target:'r'}));assert.throws(()=>f('q','disband'));assert.throws(()=>f('p','leave'));});
check('fleet wormholes enforce individual access, rotating deadlines and safe return',()=>{
 const clock=Date.now,period=1800000;let now=Math.floor(clock()/(period*3))*period*3+1000;
 Date.now=()=>now;
 try{
  const move=system=>{
   db.prepare("UPDATE world_flight_pilots SET system=? WHERE pilot IN ('p','q')").run(system);
   db.prepare("UPDATE world_owned_ships SET system=? WHERE pilot IN ('p','q')").run(system);
   db.prepare("UPDATE world_economy_pilots SET station=? WHERE id IN ('p','q')").run(system);
  };
  for(const id of ['p','q']){
   db.prepare("INSERT INTO world_pilot_skills VALUES(?,'Astrometrics',?)").run(id,id==='p'?5:1);
   db.prepare("INSERT INTO world_ledger_balances VALUES(?,'Core Probe Launcher I','Jita',1)").run(id);
   act(id,'fit-module',{ship:ship(id),asset:'Core Probe Launcher I'});act(id,'undock');
  }
  move('Tama');plan=f('p','plan',{system:'Offline C1'}).plan.id;consent('p');
  assert.throws(()=>consent('q'),/Astrometrics/);
  const train=n=>db.prepare("UPDATE world_pilot_skills SET level=? WHERE pilot='q' AND skill='Astrometrics'").run(n);
  train(4);consent('q');train(1);assert.throws(()=>f('p','jump',{plan}));
  assert(!v('p').flight.travel);train(4);
  const launch=system=>{
   assert.equal(f('p','jump',{plan}).jumped,2);now+=30000;
   for(const id of ['p','q']){act(id,'arrive');assert.equal(v(id).flight.system,system);}
  };
  launch('Offline C1');now+=period-32000;
  const shortcut=f('p','plan',{system:'Offline C4'}).plan;plan=shortcut.id;
  assert.equal(shortcut.expires,now+1000);consent('p');consent('q');now+=1000;
  assert.throws(()=>f('p','jump',{plan}));train(1);
  plan=f('p','plan',{system:'Tama'}).plan.id;consent('p');consent('q');launch('Tama');
  for(const id of ['p','q'])act(id,'dock');
  move('Jita');db.exec("DELETE FROM world_ship_modules WHERE asset='Core Probe Launcher I'");
 }finally{Date.now=clock;}
});
check('convoy binds cargo, consent and destination and survives disconnection',()=>{
 const args={system:'Perimeter',asset:'Veldspar',quantity:40,requestId:'haul-proposal-once-01'};
 plan=f('p','haul-plan',args).plan.id;
 assert.throws(()=>f('p','haul-plan',{...args,quantity:5}));
 consent('p');assert.throws(()=>f('p','haul',{plan}));consent('q');
 assert.throws(()=>f('p','jump',{plan}));
 db.exec("CREATE TRIGGER refuse_load BEFORE INSERT ON world_convoy_cargo WHEN NEW.owner='p' BEGIN SELECT RAISE(ABORT,'injected');END");
 assert.throws(()=>f('p','haul',{plan}),/injected/);
 db.exec('DROP TRIGGER refuse_load');
 const dispatch={plan,requestId:'convoy-dispatch-01'};
 assert.equal(f('p','haul',dispatch).total,80);assert(f('p','haul',dispatch).replayed);
 db.close();start();reopen();
 assert.equal(v('q').flight.holds.cargo.used,40);
 assert.equal(v('p').inventory.find(x=>x.asset==='Veldspar').amount,20);
 for(const id of ['p','q']){
  db.prepare('UPDATE world_flight_pilots SET arrival_at=1 WHERE pilot=?').run(id);
  act(id,'arrive');assert.equal(v(id).flight.holds.cargo.used,0);
 }
 assert.equal(v('p').inventory.find(x=>x.asset==='Veldspar').amount,80);
 assert(!v('q').inventory.some(x=>x.asset==='Veldspar'));
 for(const id of ['p','q']){
  act(id,'jump',{system:'Jita'});db.prepare('UPDATE world_flight_pilots SET arrival_at=1 WHERE pilot=?').run(id);act(id,'arrive');act(id,'dock');
 }
});
check('convoy credits each stop independently, restarts and rejects changed routes',()=>{
 db.prepare("INSERT INTO world_ledger_balances VALUES('p','Offline Fullerite Gas','Jita',2)").run();
 const args={assets:['Veldspar','Offline Fullerite Gas','Veldspar'],system:'New Caldari',stops:['Urlen','Perimeter'],asset:'Veldspar',quantity:3,quantities:[3,1,5],requestId:'route-convoy-plan-001'};
 assert.throws(()=>f('p','haul-plan',{...args,stops:['Jita']}));
 assert.throws(()=>f('p','haul-plan',{...args,stops:['Tama']}));
 for(const quantities of [[3,1],[3,1,0],[3,1,1.5],[2,1,5],[3,1,1000001]])assert.throws(()=>f('p','haul-plan',{...args,quantities}));
 const route=f('p','haul-plan',args).plan;
 assert.deepEqual(route.assets,args.assets);
 assert.throws(()=>f('p','haul-plan',{...args,assets:['Veldspar','Veldspar','Veldspar']}));
 assert.deepEqual(route.quantities,[3,1,5]);
 assert.throws(()=>f('p','haul-plan',{...args,quantities:[3,2,4]}));
 db.close();start();reopen();plan=route.id;
 assert.deepEqual(route.route,['New Caldari','Urlen','Perimeter']);
 assert.throws(()=>f('p','haul-plan',{...args,stops:['Urlen']}));
 consent('p');consent('q');assert.equal(f('p','haul',{plan}).total,18);
 for(const id of ['q','p']){
  for(const [i,system] of route.route.entries()){
   assert.equal(v(id).flight.holds.cargo.used,[18,15,5][i]);
   db.prepare('UPDATE world_flight_pilots SET arrival_at=1 WHERE pilot=?').run(id);
   const request={requestId:'convoy-leg-arrival-'+id+i};
   act(id,'arrive',request);assert.ok(act(id,'arrive',request).replayed);
   assert.equal(v(id).flight.system,system);
   if(i===0){db.close();start();reopen();}
  }
  assert.equal(v(id).flight.holds.cargo.used,0);
  act(id,'jump',{system:'Jita'});db.prepare('UPDATE world_flight_pilots SET arrival_at=1 WHERE pilot=?').run(id);act(id,'arrive');act(id,'dock');
 }
 const received=system=>db.prepare("SELECT amount FROM world_ledger_balances WHERE owner='p' AND location=? AND asset='Veldspar'").get(system).amount;
 assert.deepEqual([received('New Caldari'),received('Perimeter')],[6,90]);
 assert.equal(db.prepare("SELECT amount FROM world_ledger_balances WHERE owner='p' AND location='Urlen' AND asset='Offline Fullerite Gas'").get().amount,2);
});
check('patrol consent, shared target, withdrawal of stale turns and reward replay',()=>{
 const asset='Projectile Turret';
 const equip=id=>{
  db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,1)').run(id,'Gunnery');
  for(const k of [asset,'EMP S'])db.prepare("INSERT INTO world_ledger_balances VALUES(?,?,'Jita',30)").run(id,k);
  act(id,'fit-module',{asset,ship:ship(id)});
  const w=v(id).flight.weapons.find(x=>x.asset===asset);
  const args={ship:ship(id),weapon:asset,slot:w.slot,position:w.position,asset:'EMP S'};
  act(id,'load-ammo',{...args,source:'station',quantity:16});act(id,'undock');return args;
 };
 db.exec("INSERT INTO world_pilot_skills VALUES('q','Shield Management',2); INSERT INTO world_ledger_balances VALUES('q','Offline Remote Shield Booster I','Jita',1)");
 act('q','fit-module',{asset:'Offline Remote Shield Booster I',ship:ship('q')});
 const args={p:equip('p'),q:equip('q')};
 db.exec('UPDATE world_weapon_magazines SET ready_at=0,reload_at=0');
 plan=f('p','patrol-plan').plan.id;consent('p');assert.throws(()=>f('p','patrol',{plan}));
 consent('q');assert.throws(()=>f('p','mine',{plan}));
 const wallets=['p','q'].map(id=>v(id).wallet);
 f('p','patrol',{plan});
 const patrol=id=>v(id).flight.combat.patrol;
 assert.equal(patrol('p').hp,60);
 let req,id;
 for(let i=0;i<15&&patrol('p').status==='active';i++){
  if(i===1){
   const aid={ship:ship('q'),encounter:patrol('q').id,target:'p',layer:'shield',requestId:'support-shield-test-001'};
   assert.throws(()=>act('q','support-patrol',{...aid,target:'q'}));
   act('q','support-patrol',aid);assert(patrol('q').repaired>0);
   assert(act('q','support-patrol',aid).replayed);
   assert.throws(()=>act('q','support-patrol',{...aid,requestId:'support-shield-test-002'}));
  }
  if(i===1){
   // Substitute the transmitter in the test fixture after exercising remote repair.
   db.exec("INSERT INTO world_pilot_skills VALUES('q','Energy Storage',2);UPDATE world_group_patrols SET support_ready=0 WHERE pilot='q'");
   db.prepare("UPDATE world_ship_modules SET asset='Offline Capacitor Transmitter I' WHERE ship=? AND asset='Offline Remote Shield Booster I'").run(ship('q'));
   const aid={ship:ship('q'),encounter:patrol('q').id,target:'p',layer:'capacitor',requestId:'support-cap-test-001'};
   act('q','support-patrol',aid);assert(act('q','support-patrol',aid).replayed);
   assert.equal(patrol('p').buffer,10);assert.equal(patrol('q').support.reserve,30);
   assert.throws(()=>act('q','support-patrol',{...aid,requestId:'support-cap-test-002'}));
  }
  if(i===2){
   assert.equal(patrol('p').buffer,0);
   db.exec("UPDATE world_group_patrols SET support_ready=0 WHERE pilot='q'");
   const aid={ship:ship('q'),encounter:patrol('q').id,target:'p',layer:'energy',requestId:'support-energy-227'};
   const charge=db.prepare('INSERT OR REPLACE INTO world_ship_energy VALUES(?,?,?)');
   const stored=id=>db.prepare('SELECT charge FROM world_ship_energy WHERE ship=?').get(ship(id)).charge;
   charge.run(ship('q'),0,Date.now());charge.run(ship('p'),1,Date.now());
   assert.throws(()=>act('q','support-patrol',aid),/capacitor/);
   assert.equal(stored('p'),1);assert.equal(patrol('q').support.reserve,30);
   charge.run(ship('q'),30,Date.now());
   act('q','support-patrol',aid);
   const after=stored('p'),sender=stored('q');
   assert.ok(after>=11&&after<12);assert.ok(sender>=20&&sender<21);
   assert.equal(patrol('q').support.reserve,20);
   assert.equal(patrol('p').buffer,0);
   assert(act('q','support-patrol',aid).replayed);
   assert.equal(stored('p'),after);assert.equal(stored('q'),sender);
  }
  id='p';db.exec('UPDATE world_weapon_magazines SET ready_at=0');
  req={...args[id],encounter:patrol(id).id,requestId:'group-attack-replay-'+i};
  act(id,'fire-patrol',req);assert.equal(patrol('p').hp,patrol('q').hp);
 }
 assert(act(id,'fire-patrol',req).replayed);
 for(const [i,key] of ['p','q'].entries()){
  assert.equal(patrol(key).status,'victory');assert.equal(v(key).wallet,wallets[i]+patrol(key).bounty);
  act(key,'dock');
 }
 db.exec("UPDATE world_ledger_balances SET amount=100000 WHERE asset='ISK'");
});
check('two-wave assault requires separate consent, shares escort and carries pilot state across restart',()=>{
 const original=ship('p'),pilot=id=>v(id).flight.combat.patrol;
 db.exec("UPDATE world_ledger_balances SET amount=10000000 WHERE asset='ISK'; INSERT INTO world_pilot_skills VALUES('p','Drones',1); UPDATE world_npc_patrols SET ready_at=0; UPDATE world_weapon_magazines SET ready_at=0");
 act('p','buy-ship',{hull:'Venture'});
 const carrier=v('p').flight.ships.find(x=>x.hull==='Venture').id;
 act('p','select-ship',{ship:carrier});
 const disruptors=['Guidance Disruptor I','Tracking Disruptor I'];
 db.exec("INSERT OR REPLACE INTO world_pilot_skills VALUES('p','Electronic Warfare',2)");
 db.exec("INSERT OR REPLACE INTO world_pilot_skills VALUES('q','Electronic Warfare',2),('q','Weapon Upgrades',1)");
 for(const asset of ['Backup Sensor Array I','Tracking Enhancer I']){
  db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('q',?,'Jita',1)").run(asset);
  act('q','fit-module',{ship:ship('q'),asset});
 }
 for(const asset of [...disruptors,'Energy Neutralizer I']){
  db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('p',?,'Jita',1)").run(asset);
  act('p','fit-module',{ship:carrier,asset});
 }
 const drone={ship:carrier,asset:'Light Combat Drone I'};
 act('p','buy-drone',{...drone,quantity:1,price:6000});
 act('p','load-drone',drone);
 for(const id of ['p','q'])act(id,'undock');
 const proposal=f('p','assault-plan').plan;plan=proposal.id;
 assert(proposal.assault);assert.throws(()=>consent('p'));
 for(const id of ['p','q'])f(id,'assault-ready',{plan,ship:ship(id)});
 assert.throws(()=>f('p','patrol',{plan}));
 f('p','assault',{plan});
 const before=['p','q'].map(id=>v(id).wallet);
 const wins=['p','q'].map(id=>v(id).careers.combat||0);
 const cmd={ship:carrier,unit:v('p').flight.drones.units[0].id,encounter:pilot('p').id,target:'escort'};
 act('p','drone-strike',cmd);
 assert.equal(pilot('q').escort,pilot('p').escort);assert.ok(pilot('q').escort<10);
 const weapon=v('q').flight.weapons[0];
 const fire={ship:ship('q'),slot:weapon.slot,position:weapon.position,weapon:weapon.asset,asset:weapon.ammo,encounter:pilot('q').id,requestId:'assault-wave-1-end'};
 db.exec('UPDATE world_npc_patrols SET hp=1');
 const result=act('q','fire-patrol',fire).combatResult;
 assert.equal(result.wave,2);assert.equal(result.bounty,0);
 assert(act('q','fire-patrol',fire).replayed);
 assert.deepEqual(['p','q'].map(id=>v(id).wallet),before);
 const damage=pilot('p').contributed;
 db.close();start();reopen();
 assert.equal(pilot('p').wave,2);assert.equal(pilot('p').hp,240);
 assert.equal(pilot('q').escort,10);assert.equal(pilot('p').contributed,damage);
 assert.throws(()=>act('p','drone-strike',cmd),/changed/);
 db.exec('UPDATE world_npc_patrols SET hp=1; UPDATE world_weapon_magazines SET ready_at=0');
 db.exec('UPDATE world_npc_patrols SET hp=240; UPDATE world_group_patrols SET turns=2');
 assert(pilot('p').surge);
 assert(act('q','fire-patrol',{...fire,encounter:pilot('q').id,requestId:'assault-wave-surge'}).combatResult.shot.surge);
 assert.equal(pilot('p').turns,3);assert(!pilot('q').surge);
 for(const [i,asset] of [null,...disruptors].entries()){
  db.exec('UPDATE world_npc_patrols SET hp=240,ewar_ready=0; UPDATE world_weapon_magazines SET ready_at=0; UPDATE world_ship_damage SET shield=300,armor=300,hull=300');
  db.prepare('UPDATE world_group_patrols SET turns=?').run(i===2?2:1);
  if(asset){
   const use={asset,ship:carrier,encounter:pilot('p').id};
   assert.equal(act('p','ewar-patrol',use).combatResult.cost,5);
   db.close();start();reopen();
   assert.equal(pilot('q').disruption,i===1?'guidance':'tracking');
  }
  const {shot,dealt}=act('q','fire-patrol',{...fire,encounter:pilot('q').id,requestId:'wave-two-counter-'+i}).combatResult;
  if(i===0)assert(shot.escortRepair>0);
  else {assert.equal(shot.escortRepair,undefined);assert.equal(shot.dampened,25);}
  assert(!shot.surge);assert.equal(pilot('p').disruption,'');
  assert.equal(pilot('q').hp,240-dealt+(shot.escortRepair||0));
  assert.equal(pilot('p').hp,pilot('q').hp);
 }
 assert.equal(pilot('p').jams,2);
 assert.equal(pilot('p').interference,30);
 assert.equal(pilot('q').interference,15);
 db.exec('UPDATE world_ship_damage SET shield=300,armor=300,hull=300; UPDATE world_weapon_magazines SET ready_at=0,quantity=16');
 const impaired=act('q','fire-patrol',{...fire,encounter:pilot('q').id,requestId:'wave-two-interference'}).combatResult.shot;
 assert.equal(impaired.interference,15);assert.equal(impaired.enhancement,15);
 db.exec('UPDATE world_npc_patrols SET ewar_ready=0; UPDATE world_weapon_magazines SET ready_at=0; UPDATE world_group_patrols SET turns=3');
 const use={ship:carrier,asset:'Energy Neutralizer I',encounter:pilot('p').id};
 assert.equal(act('p','ewar-patrol',use).combatResult.cost,8);
 db.close();start();reopen();
 assert.equal(pilot('q').interference,0);
 const clear=act('q','fire-patrol',{...fire,encounter:pilot('q').id,requestId:'wave-two-cleared'}).combatResult.shot;
 assert.equal(clear.interference,0);assert.equal(clear.dampened,12);
 assert.equal(pilot('p').jams,3);
 db.exec('UPDATE world_npc_patrols SET hp=1; UPDATE world_weapon_magazines SET ready_at=0');
 const final={...fire,encounter:pilot('q').id,requestId:'assault-wave-2-end'};
 assert(act('q','fire-patrol',final).combatResult.victory);
 assert(act('q','fire-patrol',final).replayed);
 for(const [i,id] of ['p','q'].entries()){
  assert.equal(v(id).careers.combat,wins[i]+1);assert.equal(v(id).wallet,before[i]+720);act(id,'dock');
 }
 for(const m of db.prepare('SELECT asset,slot,position FROM world_ship_modules WHERE ship=?').all(carrier))act('p','unfit-module',{ship:carrier,...m});
 act('p','select-ship',{ship:original});
 db.exec("UPDATE world_ledger_balances SET amount=100000 WHERE asset='ISK'");
});
check('passive electronics can be refitted for siege defense',()=>{
 for(const m of db.prepare("SELECT asset,slot,position FROM world_ship_modules WHERE ship=? AND slot='low'").all(ship('q')))act('q','unfit-module',{ship:ship('q'),...m});
 db.exec("INSERT OR REPLACE INTO world_pilot_skills VALUES('q','Missiles',2)");
 for(const asset of ['Warp Core Stabilizer I','Missile Guidance Enhancer I']){
  db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('q',?,'Jita',1)").run(asset);
  act('q','fit-module',{ship:ship('q'),asset});
 }
});
check('support-only pilot repairs two layers independently and earns one fleet reward',()=>{
 const original=ship('p'),carrier=v('p').flight.ships.find(x=>x.hull==='Venture').id;
 db.exec("UPDATE world_ledger_balances SET amount=1000000 WHERE asset='ISK';UPDATE world_pilot_skills SET level=2 WHERE pilot='p' AND skill='Drones';UPDATE world_npc_patrols SET ready_at=0;UPDATE world_weapon_magazines SET ready_at=0");
 for(const skill of ['Shield Management','Hull Plating','Repair Drone Operation'])
  db.prepare("INSERT OR REPLACE INTO world_pilot_skills VALUES('p',?,4)").run(skill);
 act('p','select-ship',{ship:carrier});
 const cost=v('p').flight.combat.repairCost;
 if(cost)act('p','repair-ship',{ship:carrier,price:cost});
 act('p','unload-drone',{ship:carrier,asset:'Light Combat Drone I'});
 for(const layer of ['Shield','Armor']){
  const d={ship:carrier,asset:'Offline Light '+layer+' Repair Drone I'};
  act('p','buy-drone',{...d,price:18000,quantity:1});act('p','load-drone',d);
 }
 for(const id of ['p','q'])act(id,'undock');
 assert.throws(()=>act('p','start-patrol',{ship:carrier}),/loaded weapon/);
 plan=f('p','patrol-plan').plan.id;consent('p');consent('q');f('p','patrol',{plan});
 const patrol=()=>v('p').flight.combat.patrol;
 const [shield,armor]=patrol().support.drones;
 const args={ship:carrier,encounter:patrol().id,target:'q',layer:'shield',unit:shield.id,requestId:'shield-drone-233'};
 const before=v('p').wallet;
 db.prepare('INSERT OR REPLACE INTO world_ship_damage VALUES(?,10,10,30)').run(ship('q'));
 assert.throws(()=>act('p','support-patrol',{...args,unit:armor.id}));
 assert.throws(()=>act('p','drone-strike',{...args,target:'primary'}));
 assert.equal(act('p','support-patrol',args).combatResult.repaired,6);
 assert(act('p','support-patrol',args).replayed);
 assert.throws(()=>act('p','support-patrol',{...args,requestId:'shield-drone-233-again'}),/cycling/);
 act('p','support-patrol',{...args,unit:armor.id,layer:'armor',requestId:'armor-drone-233-001'});
 assert.equal(patrol().repaired,12);
 const ally=v('q').flight,w=ally.weapons[0];
 assert.equal(ally.combat.health.shield,16);assert.equal(ally.combat.health.armor,16);
 db.exec("UPDATE world_npc_patrols SET hp=1");
 act('q','fire-patrol',{ship:ship('q'),weapon:w.asset,slot:w.slot,position:w.position,asset:w.ammo,encounter:ally.combat.patrol.id});
 assert.equal(v('p').wallet,before+180);assert.equal(patrol().contributed,0);
 for(const id of ['p','q'])act(id,'dock');
 act('p','select-ship',{ship:original});
 db.exec("UPDATE world_ledger_balances SET amount=100000 WHERE asset='ISK'");
});
check('ECM wing shares one avoided retaliation and earns support credit',()=>{
 const original=ship('p'),carrier=v('p').flight.ships.find(x=>x.hull==='Venture').id;
 act('p','select-ship',{ship:carrier});
 for(const d of v('p').flight.drones.wing)act('p','unload-drone',{ship:carrier,asset:d.asset});
 db.exec("UPDATE world_pilot_skills SET level=3 WHERE pilot='p' AND skill='Drones'; INSERT OR REPLACE INTO world_pilot_skills VALUES('p','Electronic Warfare',2); UPDATE world_npc_patrols SET ready_at=0; UPDATE world_weapon_magazines SET ready_at=0");
 const d={ship:carrier,asset:'Hornet EC-300'};
 act('p','buy-drone',{...d,price:24000,quantity:1});act('p','load-drone',d);
 const before=v('p').wallet;
 act('p','undock');act('q','undock');
 plan=f('p','patrol-plan').plan.id;consent('p');consent('q');f('p','patrol',{plan});
 const pilot=id=>v(id).flight.combat.patrol;
 const jam={ship:carrier,unit:v('p').flight.drones.units[0].id,target:'jam',encounter:pilot('p').id};
 assert.throws(()=>act('p','drone-strike',{...jam,target:'primary'}));
 for(let i=1;i<=3;i++){
  db.exec('UPDATE world_combat_drones SET ready_at=0');
  const cmd={...jam,requestId:'fleet-ecm-charge-'+i};
  act('p','drone-strike',cmd);assert(act('p','drone-strike',cmd).replayed);
  assert.equal(pilot('q').signal,i);assert.throws(()=>act('p','drone-strike',jam));
 }
 const w=v('q').flight.weapons[0],fire={ship:ship('q'),weapon:w.asset,slot:w.slot,position:w.position,asset:w.ammo,encounter:pilot('q').id};
 assert(act('q','fire-patrol',fire).combatResult.jammed);
 assert.equal(pilot('p').signal,0);assert.equal(pilot('p').jams,1);
 db.exec("UPDATE world_weapon_magazines SET ready_at=0; UPDATE world_combat_drones SET ready_at=0; UPDATE world_pilot_skills SET level=5 WHERE pilot='p' AND skill='Electronic Warfare'");
 act('p','drone-strike',{...jam,target:'dampen'});
 assert.equal(pilot('q').dampen,26);
 db.exec('UPDATE world_combat_drones SET ready_at=0');
 assert.throws(()=>act('p','drone-strike',jam));
 assert.equal(act('q','fire-patrol',fire).combatResult.shot.dampened,26);
 assert.equal(pilot('p').dampen,0);assert.equal(pilot('p').jams,2);
 db.exec('UPDATE world_npc_patrols SET hp=1; UPDATE world_weapon_magazines SET ready_at=0');
 act('q','fire-patrol',fire);assert.equal(v('p').wallet,before+180);
 for(const id of ['p','q'])act(id,'dock');
 act('p','select-ship',{ship:original});
});
check('siege binds three-wave consent, persists each wave and pays contributors once',()=>{
 const original=ship('p'),carrier=v('p').flight.ships.find(x=>x.hull==='Venture').id;
 act('p','select-ship',{ship:carrier});
 db.exec('UPDATE world_npc_patrols SET ewar_ready=0');
 const jammer='Multispectral ECM I',damp='Remote Sensor Dampener I';
 for(const asset of [jammer,damp]){
  db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('p',?,'Jita',1)").run(asset);
  act('p','fit-module',{ship:carrier,asset});
 }
 db.exec("INSERT OR REPLACE INTO world_pilot_skills VALUES('q','CPU Management',2)");
 db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('q',?,'Jita',1)").run(jammer);
 act('q','fit-module',{ship:ship('q'),asset:jammer});
 const beforeSiege=v('p').wallet,pilot=id=>v(id).flight.combat.patrol;
 db.exec('UPDATE world_npc_patrols SET ready_at=0; UPDATE world_weapon_magazines SET ready_at=0; UPDATE world_combat_drones SET ready_at=0');
 for(const id of ['p','q'])act(id,'undock');
 const w=v('q').flight.weapons[0],fire={ship:ship('q'),weapon:w.asset,slot:w.slot,position:w.position,asset:w.ammo};
 const siege=f('p','siege-plan').plan;plan=siege.id;assert(siege.siege);
 assert.throws(()=>f('p','assault-ready',{plan,ship:carrier}));
 for(const id of ['p','q'])f(id,'siege-ready',{plan,ship:ship(id)});
 assert.throws(()=>f('p','assault',{plan}));
 f('p','siege',{plan});
 const wallet=v('q').wallet;
 for(let wave=1;wave<=3;wave++){
  const target=pilot('q');
  assert.equal(target.wave,wave);assert.equal(target.waves,3);assert.equal(target.signalMax,1+2*wave);
  assert.equal(target.signal,0);assert.equal(v('q').wallet,wallet);
  const pulse={ship:carrier,encounter:pilot('p').id,asset:jammer,requestId:'siege-ewar-pulse-'+wave};
  if(wave===1){
   assert.equal(pilot('p').electronic.length,2);
   assert.throws(()=>act('q','ewar-patrol',{ship:ship('q'),asset:damp,encounter:target.id}));
   db.prepare('INSERT OR REPLACE INTO world_ship_energy VALUES(?,0,?)').run(carrier,Date.now()+60000);
   assert.throws(()=>act('p','ewar-patrol',pulse),/capacitor/);
   db.prepare('DELETE FROM world_ship_energy WHERE ship=?').run(carrier);
   assert.equal(act('p','ewar-patrol',pulse).combatResult.cost,8);
   assert(act('p','ewar-patrol',pulse).replayed);
   assert.equal(pilot('q').signal,3);
  }
  if(wave===2){
   assert.throws(()=>act('p','ewar-patrol',pulse),/cycling/);
   assert.equal(pilot('p').jamCrew,0);
   assert.equal(pilot('p').electronic.find(m=>m.asset===jammer).signal,5.2);
   assert.equal(pilot('q').electronic.find(m=>m.asset===jammer).signal,4);
   const allyPulse={ship:ship('q'),asset:jammer,encounter:target.id};
   db.exec('UPDATE world_npc_patrols SET ewar_ready=0; UPDATE world_weapon_magazines SET ready_at=0');
   db.exec('UPDATE world_ship_energy SET updated=updated-10000');
   act('q','ewar-patrol',allyPulse);
   assert.equal(pilot('p').jamCrew,1);
   act('p','ewar-patrol',pulse);
   db.close();start();reopen();
   assert.equal(pilot('q').jamCrew,2);
   const jamShot={...fire,encounter:target.id,requestId:'coordinated-block-254'};
   assert.equal(act('q','fire-patrol',jamShot).combatResult.shot.escortOverload,5);
   assert(act('q','fire-patrol',jamShot).replayed);
   assert.equal(pilot('p').escort,5);assert.equal(pilot('q').escort,5);
   db.close();start();reopen();
   const log=pilot('p').events;
   assert.deepEqual(log,pilot('q').events);
   assert.equal(log.filter(e=>e.overload).length,1);assert.equal(log[0].overload,5);
   assert(log[0].jammed);assert.equal(log[0].wave,2);
   assert(log.some(e=>e.next===2));
   assert.equal(pilot('q').jamCrew,0);
   db.exec('UPDATE world_npc_patrols SET ewar_ready=0; UPDATE world_weapon_magazines SET ready_at=0');
   db.exec('UPDATE world_ship_energy SET updated=updated-10000');
   act('q','ewar-patrol',allyPulse);
   db.exec('UPDATE world_npc_patrols SET ewar_ready=0');
   db.exec('UPDATE world_ship_energy SET updated=updated-10000');
   act('q','ewar-patrol',allyPulse);
   assert.equal(pilot('p').jamCrew,1);
   assert(act('q','fire-patrol',{...fire,encounter:target.id}).combatResult.jammed);
   assert.equal(pilot('p').escort,5);
   db.exec('UPDATE world_ship_energy SET updated=updated-10000; UPDATE world_weapon_magazines SET ready_at=0; UPDATE world_npc_patrols SET ewar_ready=0; UPDATE world_ship_damage SET shield=300,armor=300,hull=300');
   act('q','ewar-patrol',allyPulse);
   const convert={ship:ship('q'),encounter:target.id,signal:4,requestId:'partial-ecm-release-260'};
   assert.equal(pilot('q').conversion,40);assert.equal(pilot('p').conversion,0);
   assert.throws(()=>act('p','convert-signal',{ship:carrier,encounter:pilot('p').id,signal:4}));
   assert.throws(()=>act('q','convert-signal',{...convert,signal:3}));
   const assists=pilot('q').jams;
   assert.equal(act('q','convert-signal',convert).combatResult.dampen,40);
   db.close();start();reopen();
   assert(act('q','convert-signal',convert).replayed);
   assert.throws(()=>act('q','convert-signal',{...convert,signal:3}));
   assert.equal(pilot('p').signal,0);assert.equal(pilot('p').dampen,40);
   assert.equal(pilot('p').events[0].action,'convert-signal');
   const reduced=act('q','fire-patrol',{...fire,encounter:target.id}).combatResult;
   assert(reduced.shot.surge);assert.equal(reduced.shot.dampened,40);
   assert.equal(pilot('p').dampen,0);assert.equal(pilot('q').jams,assists+1);
  }
  if(wave===3){
   db.exec('UPDATE world_ship_energy SET updated=updated-10000');
   assert(pilot('q').siphon);
   db.exec('UPDATE world_ship_damage SET shield=300,armor=300,hull=300; UPDATE world_weapon_magazines SET ready_at=0');
   db.prepare('UPDATE world_npc_patrols SET hp=?').run(target.maxHp/2);
   const hit=act('q','fire-patrol',{...fire,encounter:target.id}).combatResult;
   assert.equal(hit.shot.regroup,Math.ceil(target.maxHp*.1));
   assert.equal(pilot('p').regrouped,1);
   assert.equal(pilot('p').siphonLimit,8);
   assert.equal(pilot('q').missileBonus,15);assert.equal(hit.shot.enhancement,0);
   assert.equal(hit.shot.drained,4);
   db.exec('UPDATE world_npc_patrols SET ewar_ready=0');
   assert.equal(act('p','ewar-patrol',{...pulse,asset:damp}).combatResult.dampen,45);
   assert.equal(pilot('q').dampen,45);
   assert(pilot('p').surge);
   db.exec('UPDATE world_group_patrols SET turns=2; UPDATE world_weapon_magazines SET ready_at=0; UPDATE world_ship_damage SET shield=300,armor=300,hull=300');
   const blocked=act('q','fire-patrol',{...fire,encounter:target.id}).combatResult.shot;
   assert.equal(blocked.dampened,45);assert.equal(blocked.drained,undefined);
   assert.equal(pilot('p').jams,2);
   db.exec('UPDATE world_npc_patrols SET ewar_ready=0; UPDATE world_combat_drones SET ready_at=0; UPDATE world_ship_energy SET updated=updated-10000');
   const unit=v('p').flight.drones.units.find(x=>x.ecm);
   act('p','drone-strike',{ship:carrier,unit:unit.id,target:'jam',encounter:pilot('p').id});
   assert.equal(pilot('p').conversion,0);
   act('q','ewar-patrol',{ship:ship('q'),asset:jammer,encounter:target.id});
   const shared=pilot('q');
   assert.equal(shared.jamCrew,2);assert(shared.signal>=3.5&&shared.signal<7);
   for(const id of ['p','q']){
    assert.equal(pilot(id).conversion,0);
    assert.throws(()=>act(id,'convert-signal',{ship:ship(id),encounter:pilot(id).id,signal:shared.signal}),/shared/);
   }
  }
  db.exec('UPDATE world_npc_patrols SET hp=1; UPDATE world_weapon_magazines SET ready_at=0');
  const cmd={...fire,encounter:target.id,requestId:'siege-final-shot-'+wave};
  const result=act('q','fire-patrol',cmd).combatResult;
  assert.equal(result.victory,wave===3);
  db.close();start();reopen();
  assert(act('q','fire-patrol',cmd).replayed);
  if(wave===3){assert(target.bounty>0);assert.equal(v('q').wallet,wallet+target.bounty);}
 }
 assert.equal(v('p').wallet,beforeSiege+v('q').wallet-wallet);
 for(const id of ['p','q'])act(id,'dock');
 const moduleSlot=db.prepare('SELECT slot,position FROM world_ship_modules WHERE ship=? AND asset=?').get(ship('q'),jammer);
 act('q','unfit-module',{ship:ship('q'),asset:jammer,...moduleSlot});
 act('p','select-ship',{ship:original});
 db.exec("UPDATE world_ledger_balances SET amount=100000 WHERE asset='ISK'");
});
check('fleet marks and tackle survive restart and credit a support pilot only on use',()=>{
 const original=ship('p'),carrier=v('p').flight.ships.find(x=>x.hull==='Venture').id;
 act('p','select-ship',{ship:carrier});
 const pilot=id=>v(id).flight.combat.patrol;
 for(const assets of [['Target Painter I','Stasis Webifier I'],['Warp Disruptor I','Warp Scrambler I']]){
  for(const m of db.prepare('SELECT asset,slot,position FROM world_ship_modules WHERE ship=?').all(carrier))act('p','unfit-module',{ship:carrier,...m});
  for(const asset of assets){
   db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('p',?,'Jita',1)").run(asset);
   act('p','fit-module',{ship:carrier,asset});
  }
  const reset=()=>db.exec('UPDATE world_ship_damage SET shield=300,armor=300,hull=300; UPDATE world_weapon_magazines SET ready_at=0,quantity=16; UPDATE world_npc_patrols SET ready_at=0,ewar_ready=0');
  reset();
  for(const id of ['p','q'])act(id,'undock');
  plan=f('p','siege-plan').plan.id;
  for(const id of ['p','q'])f(id,'siege-ready',{plan,ship:ship(id)});
  f('p','siege',{plan});
  const w=v('q').flight.weapons[0];
  const fire=(extra={})=>act('q','fire-patrol',{ship:ship('q'),weapon:w.asset,slot:w.slot,position:w.position,asset:w.ammo,encounter:pilot('q').id,...extra}).combatResult;
  for(let i=0;i<2;i++){reset();db.exec('UPDATE world_npc_patrols SET hp=1');fire();}
  for(const [i,asset] of assets.entries()){
   reset();
   const pulse={ship:carrier,encounter:pilot('p').id,asset,requestId:'fleet-pulse-'+asset.replaceAll(' ','-')};
   const mod=act('p','ewar-patrol',pulse).combatResult;
   db.close();start();reopen();
   assert(act('p','ewar-patrol',pulse).replayed);
   assert.equal(pilot('p').jams,i);
   reset();assert.throws(()=>act('p','ewar-patrol',{...pulse,requestId:pulse.requestId+'-repeat'}),/already active/);
   if(mod.tackle)db.exec('UPDATE world_npc_patrols SET hp=270');
   const hp=pilot('p').hp,intercept={target:'escort',requestId:'fleet-interception-257'};
   if(!mod.web)assert.throws(()=>fire({target:'escort'}),/web or sensor/);
   const result=fire(mod.web?intercept:{});
   if(mod.web){
    assert.equal(result.shot.target,'escort');assert.equal(result.shot.droneDamage,0);
    assert.equal(pilot('p').hp,hp);assert.equal(pilot('p').escort,10-result.dealt);
    assert.equal(pilot('q').escort,pilot('p').escort);
    fire(intercept);assert.equal(v('q').flight.weapons[0].quantity,15);
    assert.throws(()=>fire({...intercept,target:'primary'}));
    reset();assert.throws(()=>fire({target:'escort'}),/web or sensor/);
   }
   if(mod.tackle){
    assert.equal(pilot('q').tackle,i);assert(!result.shot.surge);
    assert(!result.shot.drained&&!result.shot.regroup);
    if(i){reset();fire();assert.equal(pilot('p').tackle,0);}
   }else{
    assert(result.shot.fieldBonus>0);assert(!pilot('q').web&&!pilot('q').paint);
   }
   assert.equal(pilot('p').jams,i+1);
  }
  reset();db.exec('UPDATE world_npc_patrols SET hp=1');assert(fire().victory);
  for(const id of ['p','q'])act(id,'dock');
 }
 act('p','select-ship',{ship:original});
 db.exec("UPDATE world_ledger_balances SET amount=100000 WHERE asset='ISK'");
});
check('blockade consent, rotating attackers, painter counter and final settlement',()=>{
 const ids=['p','q'],pilot=id=>v(id).flight.combat.patrol,asset='Target Painter I';
 db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('p',?,'Jita',1)").run(asset);
 act('p','fit-module',{ship:ship('p'),asset});
 const damp='Remote Sensor Dampener I';
 db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('q',?,'Jita',1)").run(damp);
 act('q','fit-module',{ship:ship('q'),asset:damp});
 for(const m of db.prepare("SELECT asset,slot,position FROM world_ship_modules WHERE ship=? AND slot='low'").all(ship('q')))act('q','unfit-module',{ship:ship('q'),...m});
 const booster='Sensor Booster I';
 db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES('q',?,'Jita',1)").run(booster);
 act('q','fit-module',{ship:ship('q'),asset:booster});
 const reset=()=>db.exec('UPDATE world_ship_damage SET shield=500,armor=500,hull=500; UPDATE world_weapon_magazines SET ready_at=0,quantity=16; UPDATE world_npc_patrols SET ready_at=0,ewar_ready=0');
 reset();
 for(const id of ids)act(id,'undock');
 const proposal=f('p','blockade-plan').plan;plan=proposal.id;
 assert(proposal.blockade);assert.throws(()=>consent('p'));
 assert.throws(()=>f('q','siege-ready',{plan,ship:ship('q')}));
 for(const id of ids)f(id,'blockade-ready',{plan,ship:ship(id)});
 assert.throws(()=>f('p','siege',{plan}));
 f('p','blockade',{plan});
 const wallets=ids.map(id=>v(id).wallet);
 const fire=(id,extra={})=>{
  const w=v(id).flight.weapons.find(w=>w.asset==='Projectile Turret');
  return act(id,'fire-patrol',{ship:ship(id),weapon:w.asset,slot:w.slot,position:w.position,asset:w.ammo,encounter:pilot(id).id,...extra});
 };
 for(let wave=1;wave<=3;wave++){
  reset();assert.equal(pilot('q').wave,wave);assert.equal(pilot('p').waves,4);
  db.exec('UPDATE world_npc_patrols SET hp=1');
  assert.equal(fire('p').combatResult.bounty,0);
 }
 assert.deepEqual(ids.map(id=>v(id).wallet),wallets);
 assert.equal(pilot('q').signalMax,9);
 reset();const first=fire('q').combatResult;
 db.close();start();reopen();
 assert(pilot('q').adapted);assert(!pilot('p').adapted);
 reset();const repeat=fire('q').combatResult;
 assert(repeat.shot.adapted);assert(repeat.dealt<first.dealt);
 reset();assert(pilot('q').surge);
 act('q','ewar-patrol',{ship:ship('q'),asset:damp,encounter:pilot('q').id});
 const rotated=fire('p').combatResult;
 assert(!rotated.defeated);assert(!rotated.shot.adapted);
 assert(!pilot('q').adapted);assert(pilot('p').adapted);
 reset();act('p','ewar-patrol',{ship:ship('p'),asset,encounter:pilot('p').id});
 assert(!pilot('p').adapted);assert(fire('p').combatResult.shot.fieldBonus>0);
 reset();
 const aid={ship:ship('q'),encounter:pilot('q').id,layer:'sensor',target:'p'};
 assert(pilot('q').support.allies.find(a=>a.pilot==='p').adapted);
 assert.throws(()=>act('q','support-patrol',{...aid,target:'q'}));
 assert.throws(()=>act('q','support-patrol',{...aid,target:'r'}));
 const receipt={...aid,requestId:'linked-sensors-252'};
 const assists=pilot('q').jams;
 assert.equal(act('q','support-patrol',receipt).combatResult.sensor,20);
 assert.throws(()=>act('q','ewar-patrol',{ship:ship('q'),encounter:aid.encounter,asset:booster}),/cycling/);
 db.close();start();reopen();
 assert(act('q','support-patrol',receipt).replayed);
 assert(!pilot('p').adapted);assert.equal(pilot('q').jams,assists);
 reset();assert.throws(()=>act('q','support-patrol',aid));
 const helped=fire('p').combatResult;
 assert(helped.shot.sensorBonus>0);assert(!helped.shot.adapted);
 assert.equal(pilot('p').sensor,0);assert.equal(pilot('q').jams,assists+1);
 reset();db.exec('UPDATE world_ship_energy SET updated=updated-10000');
 act('q','support-patrol',aid);
 reset();db.exec('UPDATE world_ship_energy SET updated=updated-10000');
 act('q','ewar-patrol',{ship:ship('q'),asset:damp,encounter:pilot('q').id});
 const unchanged=pilot('q').hp;
 const intercepted=fire('p',{target:'escort'}).combatResult;
 assert(!intercepted.defeated);assert.equal(intercepted.dealt,6);
 assert.equal(pilot('q').hp,unchanged);assert.equal(pilot('q').escort,4);
 assert.equal(pilot('p').sensor,0);assert(pilot('p').adapted);
 reset();db.exec('UPDATE world_npc_patrols SET hp=1');
 const final={requestId:'blockade-final-250'};
 const bounty=pilot('q').bounty;
 assert.equal(bounty,2880);assert.equal(pilot('p').events.length,8);
 assert(fire('q',final).combatResult.victory);assert(fire('q',final).replayed);
 for(const [i,id] of ids.entries()){
  assert.equal(v(id).wallet,wallets[i]+bounty);act(id,'dock');
 }
 const m=db.prepare('SELECT slot,position FROM world_ship_modules WHERE ship=? AND asset=?').get(ship('p'),asset);
 act('p','unfit-module',{ship:ship('p'),asset,...m});
 const support=db.prepare('SELECT slot,position FROM world_ship_modules WHERE ship=? AND asset=?').get(ship('q'),damp);
 act('q','unfit-module',{ship:ship('q'),asset:damp,...support});
 const fitted=db.prepare('SELECT slot,position FROM world_ship_modules WHERE ship=? AND asset=?').get(ship('q'),booster);
 act('q','unfit-module',{ship:ship('q'),asset:booster,...fitted});
 db.exec("UPDATE world_ledger_balances SET amount=100000 WHERE asset='ISK'");
});
check('docked and invalid gate denied',()=>{assert.throws(()=>f('p','plan',{system:'Perimeter'}));act('p','undock');act('q','undock');assert.throws(()=>f('p','plan',{system:'invalid'}));makePlan();assert.throws(()=>f('q','ready',{plan,ship:ship('p')}));assert.throws(()=>f('r','ready',{plan,ship:ship('r')}));});
check('cooperative mining binds consent, command skill, cargo and atomic starts',()=>{
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Fleet Command',3)");
 assert.throws(()=>f('q','mine-plan'));
 const proposal=f('p','mine-plan').plan;
 assert.equal(proposal.duration,56400);plan=proposal.id;
 consent('p');assert.throws(()=>f('p','mine',{plan}));consent('q');
 assert.throws(()=>f('p','jump',{plan}));
 db.exec("CREATE TRIGGER stop_second BEFORE UPDATE OF cycle_ready ON world_economy_pilots WHEN NEW.id='q' BEGIN SELECT RAISE(ABORT,'injected');END");
 assert.throws(()=>f('p','mine',{plan}),/injected/);
 assert.equal(v('p').readyAt,0);assert.ok(v('q').fleets.roster.every(x=>x.ready));
 db.exec('DROP TRIGGER stop_second');
 const args={plan,requestId:'fleet-mining-launch-01'},r=f('p','mine',args);
 assert.equal(r.mining,2);assert(f('p','mine',args).replayed);
 assert.equal(v('q').readyAt,r.readyAt);assert.equal(v('p').readyAt,r.readyAt);
 act('p','cancel-mining');assert.equal(v('q').readyAt,r.readyAt);
 db.exec("UPDATE world_economy_pilots SET cycle_ready=1 WHERE id='q'");
 assert.equal(act('q','claim-mining').yield,100);
 assert.equal(v('q').flight.holds.cargo.used,100);assert.equal(v('p').flight.holds.cargo.used,0);
 act('q','dock');act('q','unload',{asset:'Veldspar',hold:'cargo',quantity:100});act('q','undock');
 makePlan();
});
check('specific consent, cancellation, stale plan',()=>{consent('p');assert.throws(()=>f('p','jump',{plan}));const old=plan;f('p','cancel',{plan});makePlan();assert.throws(()=>f('q','ready',{plan:old,ship:ship('q')}));consent('p');consent('q');f('q','unready',{plan});assert.throws(()=>f('p','jump',{plan}));});
check('normal flight and mining invalidate consent',()=>{consent('q');act('q','dock');assert(!v('p').fleets.roster.find(m=>m.pilot==='q').ready);act('q','undock');consent('q');act('q','start-mining');assert.throws(()=>f('p','jump',{plan}));act('q','cancel-mining');consent('q');});
check('suspension revokes consent',()=>{db.exec("UPDATE accounts SET suspended=1 WHERE id='b'");assert.throws(()=>f('p','jump',{plan}));db.exec("UPDATE accounts SET suspended=0 WHERE id='b'");assert(!v('q').fleets.roster.find(m=>m.pilot==='q').ready);consent('q');});
check('restart persists consent and plan',()=>{const before=v('p').fleets;db.close();start();reopen();assert.deepEqual(v('p').fleets,before);});
check('injected second jump failure rolls back first and keeps consent',()=>{db.exec("CREATE TRIGGER fail_fleet BEFORE UPDATE OF arrival_at ON world_flight_pilots WHEN NEW.pilot='q' AND NEW.arrival_at>0 BEGIN SELECT RAISE(ABORT,'injected');END");assert.throws(()=>f('p','jump',{plan}),/injected/);assert.equal(v('p').flight.travel,null);assert.equal(v('q').flight.travel,null);assert(v('p').fleets.roster.every(m=>m.ready));db.exec('DROP TRIGGER fail_fleet');});
check('fleet previews reflect individual navigation skills',()=>{
 db.prepare("INSERT INTO world_pilot_skills VALUES('q','Navigation',3)").run();
 assert.equal(v('p').flight.travelMs,10000);
 assert.equal(v('q').flight.travelMs,7600);
});
check('atomic group departure, replay, stale request',()=>{const args={plan,requestId:'fleet-jump-replay'};assert.equal(f('p','jump',args).jumped,2);assert(f('p','jump',args).replayed);assert.throws(()=>f('p','jump',{...args,plan:'different'}));assert.equal(v('p').flight.travel.destination,'Perimeter');assert.equal(v('q').flight.travel.destination,'Perimeter');assert.equal(v('r').flight.travel,null);assert.equal(v('p').fleets.plan,null);assert.throws(()=>act('q','arrive'));});
check('fleet launch snapshots each duration independently',()=>{
 const arrival=v('q').flight.travel.readyAt;
 assert.ok(v('p').flight.travel.readyAt-arrival>2000);
 db.prepare("UPDATE world_pilot_skills SET level=4 WHERE pilot='q' AND skill='Navigation'").run();
 assert.equal(v('q').flight.travel.readyAt,arrival);
 assert.equal(v('q').flight.travelMs,6800);
});
check('arrival and parked ship custody',()=>{db.exec('UPDATE world_flight_pilots SET arrival_at=1 WHERE arrival_at>0');act('p','arrive');act('q','arrive');assert.equal(v('p').flight.system,'Perimeter');assert.equal(v('q').flight.system,'Perimeter');assert.equal(v('r').flight.system,'Jita');assert.equal(v('p').wallet,100000);});
check('risk patrol needs distinct consent and settles losses and surviving contributors independently',()=>{
 db.exec('UPDATE world_npc_patrols SET ready_at=0;UPDATE world_weapon_magazines SET ready_at=0,reload_at=0;UPDATE world_ship_damage SET shield=50,armor=30,hull=20');
 plan=f('p','risk-plan').plan.id;
 assert.throws(()=>consent('q'),/risk/);
 const accept=id=>f(id,'risk-ready',{plan,ship:ship(id)});
 accept('p');assert.throws(()=>f('p','risk-patrol',{plan}));accept('q');
 assert.throws(()=>f('p','patrol',{plan}));
 f('p','risk-patrol',{plan});
 const fire=id=>{
  const state=v(id).flight,w=state.weapons[0];
  return act(id,'fire-patrol',{ship:state.activeShip,slot:w.slot,position:w.position,weapon:w.asset,asset:'EMP S',encounter:state.combat.patrol.id,requestId:'risk-team-turn-0000'+id});
 };
 const lost=ship('p');
 db.prepare('INSERT OR REPLACE INTO world_ship_damage VALUES(?,0,0,2)').run(lost);
 fire('p');assert.notEqual(ship('p'),lost);
 assert.equal(v('p').flight.wrecks.filter(w=>w.kind==='ship').length,1);
 assert.equal(v('q').flight.combat.patrol.status,'active');
 db.exec("UPDATE world_npc_patrols SET hp=1 WHERE pilot='q'");
 fire('q');assert.ok(fire('q').replayed);
 assert.equal(v('q').flight.wrecks.filter(w=>w.kind==='npc').length,1);
 assert.equal(v('p').flight.combat.patrol,null,'Pilot p podded - no active patrol');
 assert.equal(v('q').flight.combat.patrol.events.length,2,'team log keeps podded member final shot plus kill');
 assert(v('q').flight.combat.patrol.events[0].victory);
 assert(v('q').flight.combat.patrol.events[1].defeated);
 assert.equal(v('p').wallet,100000);
 act('p','activate-clone',{station:'Perimeter'});
 assert(v('p').flight.activeShip,'podded pilot re-equipped via clone before fleet checks');
 if(v('p').flight.docked)act('p','undock');
});
check('transfer invalidates plan and former leader cannot command',()=>{plan=f('p','plan',{system:'Jita'}).plan.id;consent('p');consent('q');f('p','transfer',{target:'q'});assert.equal(v('q').fleets.fleet.leader,'q');assert.equal(v('q').fleets.plan,null);assert.throws(()=>f('p','plan',{system:'Jita'}));});
check('archive revokes consent, leader may remove unavailable member',()=>{plan=f('q','plan',{system:'Jita'}).plan.id;consent('p');consent('q');db.exec("DELETE FROM pilots WHERE id='p'");assert.throws(()=>f('q','jump',{plan}));assert(!v('q').fleets.roster.find(m=>m.pilot==='p').active);f('q','kick',{target:'p'});assert.equal(v('q').fleets.roster.length,1);});
check('disband and foreign key integrity',()=>{f('q','disband');assert.equal(v('q').fleets.fleet,null);assert.equal(db.prepare('SELECT count(*) n FROM world_fleet_ready').get().n,0);assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');});
console.log('TOTAL '+n);
}finally{db?.close();fs.rmSync(dir,{recursive:true,force:true});}
