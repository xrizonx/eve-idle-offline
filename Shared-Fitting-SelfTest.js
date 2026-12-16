'use strict';
const assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy'),{ITEMS,validateSharedFit}=require('./game');
const db=new DatabaseSync(':memory:');db.exec(`PRAGMA foreign_keys=ON; CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER); INSERT INTO accounts VALUES('a',0),('b',0); INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);`);const e=open(db);for(const id of ['p','q']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}let n=0,seq=0;function pass(name,fn){fn();console.log('PASS '+name);n++;}function act(action,opts={},id='p',account='a'){return e.act(account,{pilot:id,action,requestId:'fitting-request-'+String(++seq).padStart(8,'0'),...opts});}const v=()=>act('view'),stock=asset=>v().inventory.find(r=>r.asset===asset)?.amount||0;const equip=(action,asset,extra={})=>act(action,{asset,ship:v().flight.activeShip,...extra});const buy=(asset,q=1,extra={})=>equip('buy-module',asset,{quantity:q,price:ITEMS[asset].price,...extra});
pass('fresh pilot skills and catalog',()=>{assert.equal(v().flight.skills.offers.length,544);assert.equal(v().flight.fitting.offers.length,202);assert.deepEqual(v().flight.fitting.modules,[]);});
pass('every published hull has a legal recommended loadout',()=>{
 const skills=Object.fromEntries(Object.keys(require('./game').SKILL_DATA).map(k=>[k,5]));
 for(const ship of v().flight.shipCatalog){assert(ship.recommendedModules.length,ship.hull+' has no preset');assert.doesNotThrow(()=>validateSharedFit(ship.hull,ship.recommendedModules,skills),ship.hull);}
});
pass('shared mastery and the fit quote use the combat multiplier',()=>{
 const asset='Dual Light Pulse Laser I';
 db.exec('SAVEPOINT mastery');
 try{
  db.exec("INSERT INTO world_pilot_skills VALUES('p','Small Energy Turret',3),('p','Small Pulse Laser Specialization',2)");
  const m=v().flight.fitting.offers.find(x=>x.asset===asset).mastery;
  assert.equal(m.percent,19);assert.equal(m.level,3);assert.equal(m.specialtyLevel,2);
  assert.equal(equip('fit-preview',asset).moduleFactor,1.19);
 }finally{db.exec('ROLLBACK TO mastery; RELEASE mastery');}
});
pass('preview validates without purchase or modification',()=>{
 const before=v(),ship=before.flight.activeShip;
 const p=equip('fit-preview','Cargo Expander');
 assert.equal(p.holds.cargo,225);
 assert.equal(p.used.low,1);
 assert.equal(p.travelMs,10000);
 assert.match(equip('fit-preview','Strip Miner').reason,/barge/);
 assert.equal(equip('fit-preview','Afterburner').eligible,false);
 assert.throws(()=>equip('fit-preview','__proto__'));
 assert.throws(()=>equip('fit-preview','Cargo Expander',{ship:'stale'}));
 assert.throws(()=>act('fit-preview',{ship,asset:'Cargo Expander'},'p','b'));
 assert.deepEqual(v().flight.fitting.modules,[]);
 assert.equal(v().wallet,before.wallet);
 assert.deepEqual(v().inventory,before.inventory);
});
pass('stale price and malformed quantity denied',()=>{assert.throws(()=>buy('Shield Booster',1,{price:1}));assert.throws(()=>buy('Shield Booster',0));assert.equal(v().wallet,100000);});
pass('cross-account and stale ship denied',()=>{const foreign=act('view',{},'q','b').flight.activeShip;assert.throws(()=>equip('fit-module','Shield Booster',{ship:foreign}));assert.throws(()=>act('buy-module',{asset:'Shield Booster',quantity:1,price:18000,ship:v().flight.activeShip},'p','b'));});
pass('purchase debits and receipt replay safe',()=>{let opts={requestId:'same-equipment-request-0001'};buy('Shield Booster',3,opts);assert.equal(v().wallet,46000);assert.equal(stock('Shield Booster'),3);assert.equal(buy('Shield Booster',3,opts).replayed,true);assert.throws(()=>buy('Shield Booster',2,opts));assert.equal(stock('Shield Booster'),3);});
pass('fit two modules and reserve station stock',()=>{equip('fit-module','Shield Booster');equip('fit-module','Shield Booster');assert.equal(stock('Shield Booster'),1);assert.equal(v().flight.fitting.used.medium,2);assert.equal(v().flight.fitting.used.cpu,36);});
pass('slot limit and failed fit conserve stock',()=>{assert.throws(()=>equip('fit-module','Shield Booster'));assert.equal(stock('Shield Booster'),1);assert.equal(v().flight.fitting.modules.length,2);});
pass('fitted modules cannot be sold as loose stock',()=>assert.throws(()=>act('place',{side:'sell',item:'Shield Booster',price:1,quantity:2})));
pass('unfit exact slot, replay and conservation',()=>{const m=v().flight.fitting.modules[0],opts={slot:m.slot,position:m.position,requestId:'unfit-repeat-request-0001'};equip('unfit-module',m.asset,opts);assert.equal(stock(m.asset),2);assert.equal(equip('unfit-module',m.asset,opts).replayed,true);assert.throws(()=>equip('unfit-module',m.asset,{...opts,requestId:'unfit-repeat-request-0002'}));assert.equal(stock(m.asset),2);});
pass('purchase and fit blocked undocked',()=>{act('undock');assert.throws(()=>buy('Mining Laser I'));assert.throws(()=>equip('fit-module','Shield Booster'));act('dock');});
pass('buy module with unmet skills but reject fit',()=>{buy('Mining Laser I');assert.equal(stock('Mining Laser I'),1);assert.throws(()=>equip('fit-module','Mining Laser I'));});
pass('prerequisite rejection',()=>assert.throws(()=>act('train-skill',{skill:'Destroyers'})));
pass('training starts with server time and blocks second training',()=>{const t=Date.now();act('train-skill',{skill:'Mining'});assert.ok(v().flight.skills.training.readyAt>=t+300000);assert.throws(()=>act('train-skill',{skill:'Engineering'}));assert.throws(()=>act('claim-skill'));});
pass('claim skill after simulated elapsed time, no duplicate',()=>{db.prepare('UPDATE world_pilot_training SET ready_at=1 WHERE pilot=?').run('p');const opts={requestId:'claim-skill-repeat-0001'};act('claim-skill',opts);assert.equal(act('claim-skill',opts).replayed,true);assert.equal(v().flight.skills.levels.Mining,1);assert.throws(()=>act('claim-skill'));});
pass('training unlocks module',()=>{equip('fit-module','Mining Laser I');assert.equal(stock('Mining Laser I'),0);assert.equal(v().flight.fitting.used.high,1);});
pass('cancel training does not award level',()=>{act('train-skill',{skill:'Engineering'});act('cancel-skill');assert.equal(v().flight.skills.levels.Engineering,undefined);assert.equal(v().flight.skills.training,null);});
pass('skills unlock hulls and increase fitting budget',()=>{assert.ok(!v().flight.shipOffers.some(x=>x.hull==='Scout Frigate'));for(const skill of ['Spaceship Command','CPU Management']){act('train-skill',{skill});db.prepare('UPDATE world_pilot_training SET ready_at=1 WHERE pilot=?').run('p');act('claim-skill');}assert.ok(v().flight.shipOffers.some(x=>x.hull==='Scout Frigate'));assert.equal(v().flight.fitting.capacity.cpu,78.75);});
pass('recommended fitting purchase is skill-gated, quote-bound and atomic',()=>{
 const hull='Venture',first=act('fit-bundle-quote',{hull});assert(first.modules.length);assert(first.quote);assert(!first.eligible);assert.throws(()=>act('buy-loadout',{hull,quote:first.quote}),/skills/);
 for(const [skill,level] of Object.entries(first.missing))db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?) ON CONFLICT(pilot,skill) DO UPDATE SET level=excluded.level').run('p',skill,level);
 db.prepare("UPDATE world_ledger_balances SET amount=100000000 WHERE owner='p' AND asset='ISK' AND location='global'").run();const q=act('fit-bundle-quote',{hull});assert(q.eligible&&q.affordable);const before=v(),rid='recommended-fit-buy-001',request={hull,quote:q.quote,requestId:rid};
 const result=act('buy-loadout',request);assert.equal(result.fittingResult.cost,q.cost);assert.deepEqual(result.fittingResult.modules,q.modules);assert.equal(act('buy-loadout',request).replayed,true);assert.equal(v().wallet,before.wallet-q.cost);for(const x of q.items)assert.equal(stock(x.asset),(before.inventory.find(i=>i.asset===x.asset)?.amount||0)+x.quantity);assert.equal(v().flight.fitting.modules.length,before.flight.fitting.modules.length);assert.throws(()=>act('buy-loadout',{...request,quote:'stale'}));
});
pass('canonical capacity rejection',()=>{assert.throws(()=>validateSharedFit('Corvette',['Shield Booster','Shield Booster','Shield Booster'],{}));assert.throws(()=>validateSharedFit('Corvette',['Strip Miner'],{}));});
pass('per-ship custody and stale action rejection',()=>{db.prepare("UPDATE world_ledger_balances SET amount=100000 WHERE owner='p' AND asset='ISK'").run();const starter=v().flight.activeShip;act('buy-ship',{hull:'Venture'});const venture=v().flight.ships.find(x=>x.hull==='Venture').id;act('select-ship',{ship:venture});assert.equal(v().flight.fitting.modules.length,0);assert.throws(()=>equip('fit-module','Shield Booster',{ship:starter}));act('select-ship',{ship:starter});assert.equal(v().flight.fitting.modules.length,2);});
pass('cargo bonuses enforce exact capacity and rollback unsafe removal',()=>{
 const q=(action,opts)=>act(action,opts,'q','b'),view=()=>q('view').flight;
 const asset='Cargo Expander',ship=view().activeShip;
 q('buy-module',{asset,ship,price:ITEMS[asset].price,quantity:1});
 q('fit-module',{asset,ship});
 assert.equal(view().holds.cargo.max,225);
 db.prepare("INSERT INTO world_pilot_skills VALUES('q','Ore Handling',2)").run();
 assert.equal(view().holds.cargo.max,240);
 db.prepare("UPDATE world_ledger_balances SET amount=241 WHERE owner='q' AND asset='Veldspar'").run();
 q('load',{asset:'Veldspar',quantity:240});
 assert.throws(()=>q('load',{asset:'Veldspar',quantity:1}),/capacity/);
 const remove=()=>q('unfit-module',{...view().fitting.modules[0],ship});
 assert.throws(remove,/Unload excess/);
 assert.equal(view().fitting.modules.length,1);
 q('unload',{asset:'Veldspar',hold:'cargo',quantity:75});
 remove();
 assert.deepEqual(view().holds.cargo,{used:165,max:165});
});
pass('racial hauler and mining hold skills',()=>{
 const {holdCapacity,SHIPS}=require('./game');
 assert.equal(holdCapacity(SHIPS.Miasmos,{'Gallente Hauler':2}).oreHold,50400);
 assert.equal(holdCapacity(SHIPS.Venture,{'Ore Handling':2}).oreHold,5500);
});
pass('travel accounts for skills, propulsion, hull traits and floor',()=>{
 const q=(action,opts)=>act(action,opts,'q','b'),view=()=>q('view').flight;
 db.exec("INSERT INTO world_pilot_skills VALUES('q','Navigation',2),('q','Warp Drive',1)");
 const asset='Afterburner',ship=view().activeShip;
 assert.equal(view().travelMs,8000);
 q('buy-module',{asset,ship,price:ITEMS[asset].price,quantity:1});
 q('fit-module',{asset,ship});
 assert.equal(view().travelMs,6000);
 const {travelFactor,SHIPS}=require('./game');
 assert.equal(travelFactor(SHIPS.Viator,{}),.65);
 assert.equal(travelFactor(SHIPS.Viator,{Navigation:5,'Warp Drive':5},.35),.2);
});
pass('integrity and foreign keys',()=>{assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);});db.close();console.log('TOTAL '+n);
