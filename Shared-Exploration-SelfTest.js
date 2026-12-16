'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-exploration-')),file=path.join(dir,'world.sqlite');let db,e,n=0,seq=0;
function start(){db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL');}
function reopen(){require('./shared-world').open(db);e=require('./shared-economy').open(db);}
function check(name,fn){fn();n++;console.log('PASS '+name);}
try{start();db.exec(`CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER);CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER);CREATE TABLE archived_pilots(id TEXT PRIMARY KEY,name TEXT);INSERT INTO accounts VALUES('a',0),('b',0);INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);`);reopen();for(const id of ['p','q']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}
const act=(action,args={},id='p',acc=id==='p'?'a':'b')=>e.act(acc,{pilot:id,action,requestId:'explore-request-'+String(++seq).padStart(8,'0'),...args}),v=(id='p')=>act('view',{},id),ship=id=>v(id).flight.activeShip;
const op=(action,kind='data',id='p',args={})=>act(action,{kind,ship:ship(id),...args},id),pending=id=>v(id).flight.exploration.pending,site=(kind,id='p')=>v(id).flight.exploration.sites.find(x=>x.kind===kind),qty=(asset,id='p')=>v(id).flight.cargo.find(x=>x.asset===asset)?.amount||0;
const seed=(id,asset,n)=>db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount').run(id,asset,'Jita',n);
const skill=(id,k,l)=>db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?) ON CONFLICT(pilot,skill) DO UPDATE SET level=excluded.level').run(id,k,l);
const ready=id=>db.prepare('UPDATE world_exploration_ops SET ready_at=1,scan_ready_at=1,scan_progress=100 WHERE pilot=?').run(id);
check('missing site skills and fittings are identified',()=>{
 assert.deepEqual(site('data').training,{Astrometrics:1,Exploration:1});
 assert.ok(site('relic').missing.includes('Relic Analyzer I'));
});
check('docked and missing equipment denied',()=>{assert.throws(()=>op('start-exploration'));act('undock');assert.throws(()=>op('start-exploration'));act('dock');});
for(const id of ['p','q']){skill(id,'Astrometrics',1);skill(id,'Exploration',1);seed(id,'Core Probe Launcher I',1);seed(id,'Data Analyzer I',1);seed(id,'Core Scanner Probe I',8);act('fit-module',{ship:ship(id),asset:'Core Probe Launcher I'},id);act('fit-module',{ship:ship(id),asset:'Data Analyzer I'},id);act('load',{asset:'Core Scanner Probe I',quantity:8},id);act('undock',{},id);}
check('offline scan timing and training goals',()=>{
 assert.equal(site('data').duration,9000);
 assert.equal(site('data').training,null);
 skill('p','Astrometric Acquisition',2);
 assert.equal(site('data').duration,8100);
 assert.deepEqual(site('relic').missing,['Relic Analyzer I']);
});
check('daily signal conditions rotate by UTC day and stay shared by system',()=>{const current=v('p').flight.exploration.condition;assert.deepEqual(v('q').flight.exploration.condition,current);const now=Date.now,base=Math.floor(now()/86400000)*86400000;try{Date.now=()=>base+86400000+1000;const next=v('p').flight.exploration.condition;assert.notEqual(next.id,current.id);assert.deepEqual(v('q').flight.exploration.condition,next);}finally{Date.now=now;}});
check('multi-range convergence improves confidence and retains the tightest estimate',()=>{const args={requestId:'exploration-start-replay',formation:'pinpoint'};assert.throws(()=>op('start-exploration','relic'));op('start-exploration','data','p',args);assert(op('start-exploration','data','p',args).replayed);assert.equal(pending('p').formation,'pinpoint');assert.ok(pending('p').scan_strength>0);assert.ok(pending('p').deviation>0&&pending('p').deviation<1);assert.ok(pending('p').ready_at-Date.now()>site('data').duration);const moved=op('move-exploration-probes','data','p',{x:2.13,y:-1.13,requestId:'probe-move-replay'});assert.equal(moved.explorationResult.x,2.25);assert.equal(moved.explorationResult.y,-1.25);assert(op('move-exploration-probes','data','p',{x:2.13,y:-1.13,requestId:'probe-move-replay'}).replayed);assert.throws(()=>op('move-exploration-probes','data','p',{x:21,y:0}));assert.equal(pending('p').target_x,undefined);db.prepare('UPDATE world_exploration_ops SET scan_ready_at=1 WHERE pilot=?').run('p');const first=op('scan-probes','data','p',{requestId:'probe-scan-first'}).explorationResult;assert(first.progress>0&&first.progress<100);assert.equal(first.range,32);const weather=v("p").flight.exploration.condition,strength=pending("p").scan_strength*weather.data,expected=Math.max(1,Math.min(99,Math.round(100*strength/(strength+pending("p").deviation*30+32))));assert.equal(first.condition,weather.id);assert.equal(first.confidence,expected);assert(first.estimate.radius>0);const target=db.prepare('SELECT target_x,target_y FROM world_exploration_ops WHERE pilot=?').get('p');op('move-exploration-probes','data','p',{x:target.target_x,y:target.target_y});db.prepare('UPDATE world_exploration_ops SET scan_ready_at=1 WHERE pilot=?').run('p');const aligned=op('scan-probes','data','p',{range:1,requestId:'probe-scan-aligned'}).explorationResult;assert(aligned.progress>first.progress);assert(aligned.confidence>first.confidence);assert(aligned.estimate.radius<first.estimate.radius);assert.equal(aligned.range,1);db.prepare('UPDATE world_exploration_ops SET scan_ready_at=1 WHERE pilot=?').run('p');const broadAgain=op('scan-probes','data','p',{range:32,requestId:'probe-scan-broad-again'}).explorationResult;assert(broadAgain.progress>aligned.progress);assert.equal(broadAgain.confidence,aligned.confidence);assert.equal(broadAgain.estimate.radius,aligned.estimate.radius);assert.equal(qty('Core Scanner Probe I'),0);assert.throws(()=>op('scan-probes','data','p',{range:3}));assert.throws(()=>op('start-exploration','relic','p',args));ready('p');assert.throws(()=>op('claim-exploration'),/Recover scan probes/);const recovered=op('recover-exploration').explorationResult;assert.equal(recovered.recovered,8);assert.equal(recovered.formation,'pinpoint');assert.ok(recovered.scanStrength>0);assert.ok(recovered.deviation>0&&recovered.deviation<1);assert.equal(qty('Core Scanner Probe I'),8);assert.throws(()=>op('recover-exploration'));});
check('shared scan discovery, durable bookmarks, ownership and receipt replay',()=>{const sig=v('q').flight.exploration.signatures.find(x=>x.kind==='data');assert(sig);assert.equal(sig.system,'Jita');const args={signature:sig.signature,name:'Jita data cache',requestId:'exploration-bookmark-replay'};assert.equal(act('bookmark-exploration',{ship:ship('q'),...args},'q').explorationResult.bookmarked,true);assert(act('bookmark-exploration',{ship:ship('q'),...args},'q').replayed);assert.equal(v('q').flight.exploration.bookmarks[0].name,args.name);assert.throws(()=>act('remove-exploration-bookmark',{ship:ship('p'),bookmark:v('q').flight.exploration.bookmarks[0].id},'p'));db.close();start();reopen();assert.equal(v('q').flight.exploration.bookmarks.length,1);const bookmark=v('q').flight.exploration.bookmarks[0];act('remove-exploration-bookmark',{ship:ship('q'),bookmark:bookmark.id},'q');assert.equal(v('q').flight.exploration.bookmarks.length,0);});
check('training mid-scan preserves the pending deadline',()=>{
 const deadline=pending('p').ready_at;
 skill('p','Astrometrics',3);
 assert.equal(site('data').duration,6300);
 assert.equal(pending('p').ready_at,deadline);
});
check('active operation blocks mining, docking, travel and other account',()=>{assert.throws(()=>act('start-mining'));assert.throws(()=>act('dock'));assert.throws(()=>act('jump',{system:'Perimeter'}));assert.throws(()=>act('claim-exploration',{ship:ship('p'),kind:'data'},'p','b'));});
check('restart preserves pending scan',()=>{const before=pending('p');db.close();start();reopen();assert.deepEqual(pending('p'),before);});
function solve(id){
 if(pending(id).probes)op('recover-exploration','data',id);
 // Fixed test seed to exercise actual moves without flaky random boards.
 db.prepare("UPDATE world_site_hacks SET seed='fixture' WHERE pilot=?").run(id);
 const row=db.prepare('SELECT * FROM world_site_hacks WHERE pilot=?').get(id);
 const {board,adjacent}=require('./exploration'),nodes=board({seed:row.seed},'data',0,0,row.coherence,row.strength).nodes;
 const core=nodes.findIndex(x=>x.type==='core');
 const todo=[[0]],visited=new Set([0]);
 while(todo.length){
  const path=todo.shift(),tail=path.at(-1);
  if(tail===core){
   for(const move of path.slice(1)){
    for(let i=0;i<4;i++){
     const g=pending(id).hack;
     if(g.nodes[move].cleared)break;
     op('hack-exploration','data',id,{move,attempt:g.attempt,turn:g.turn});
    }
   }
   assert.equal(pending(id).hack.status,'won');return;
  }
  for(let i=0;i<20;i++)if(!visited.has(i)&&adjacent(i,tail)){
   visited.add(i);todo.push([...path,i]);
  }
 }
 assert.fail('No route');
}
check('grid hides unknown nodes and rejects direct claim, stale turns and replay changes',()=>{
 ready('p');const g=pending('p').hack;
 assert.equal(g.coherence,85);assert.equal(g.nodes[19].type,undefined);
 const args={attempt:g.attempt,turn:0,move:1,requestId:'grid-move-replay-01'};
 assert.throws(()=>op('claim-exploration'),/core/);
 assert.throws(()=>op('hack-exploration','data','p',{...args,move:19}));
 op('hack-exploration','data','p',args);
 assert(op('hack-exploration','data','p',args).replayed);
 assert.throws(()=>op('hack-exploration','data','p',{...args,move:5}));
 assert.throws(()=>op('hack-exploration','data','p',{...args,requestId:'stale-hack-turn-01',move:5}));
 db.close();start();reopen();assert.equal(pending('p').hack.turn,1);
});
check('independent shared signature caches and site limit',()=>{op('start-exploration','data','q');ready('p');ready('q');solve('p');solve('q');const sigs=v().flight.exploration.signatures.filter(x=>x.kind==='data');assert.equal(sigs.length,2);assert.notEqual(sigs[0].signature,sigs[1].signature);assert.equal(op('claim-exploration','data','p').explorationResult.quantity,3);assert.equal(op('claim-exploration','data','q').explorationResult.quantity,3);assert.equal(db.prepare('SELECT SUM(remaining) n FROM world_exploration_sites WHERE kind=\'data\'').get().n,0);assert.equal(site('data').remaining,1);op('start-exploration','data','p');assert.throws(()=>op('start-exploration','data','q'),/Site depleted/);op('cancel-exploration','data','p');});
check('lazy reset and expired operation cancellation',()=>{db.prepare('UPDATE world_exploration_stock SET day=day-1').run();db.prepare('UPDATE world_exploration_sites SET day=day-1').run();assert.equal(site('data').remaining,3);op('start-exploration');db.prepare('UPDATE world_exploration_ops SET day=day-1 WHERE pilot=?').run('p');assert(pending('p').expired);assert.throws(()=>op('claim-exploration'));op('cancel-exploration');assert.equal(pending('p'),null);});
check('injected cargo write failure rolls back stock and claim',()=>{op('start-exploration');ready('p');solve('p');db.exec("CREATE TRIGGER fail_explore BEFORE UPDATE ON world_ship_cargo WHEN NEW.asset='Burned Logic Circuit' BEGIN SELECT RAISE(ABORT,'injected');END");const signature=pending('p').signature;assert.throws(()=>op('claim-exploration'),/injected/);assert.equal(db.prepare('SELECT remaining FROM world_exploration_sites WHERE signature=?').get(signature).remaining,1);assert(pending('p'));assert.equal(qty('Burned Logic Circuit'),3);db.exec('DROP TRIGGER fail_explore');op('claim-exploration');assert.equal(db.prepare('SELECT remaining FROM world_exploration_sites WHERE signature=?').get(signature).remaining,0);assert.equal(qty('Burned Logic Circuit'),6);});
check('actual data cache advances the Urlen exploration agent exactly once',()=>{
 db.exec("UPDATE world_flight_pilots SET system='Urlen' WHERE pilot='q';UPDATE world_owned_ships SET system='Urlen' WHERE pilot='q';UPDATE world_economy_pilots SET station='Urlen' WHERE id='q'");
 act('dock',{},'q');
 const missions=()=>v('q').flight.missions;
 const agent=missions().agents.find(a=>a.specialization==='exploration');
 act('request-mission',{agent:agent.id},'q');act('accept-mission',{mission:missions().current.id},'q');
 act('undock',{},'q');op('start-exploration','data','q');ready('q');solve('q');
 const claim=()=>op('claim-exploration','data','q',{requestId:'mission-site-claim-01'});
 claim();claim();assert.equal(missions().current.progress,1);
});
check('ice fit, harvest, physical hold and refine',()=>{act('dock'); // Synthetic hull/skill setup; actual fitting and inventory transactions.
 db.prepare('UPDATE world_owned_ships SET hull=? WHERE id=?').run('Perseverance',ship('p'));skill('p','Ice Harvesting',1);skill('p','Mining Destroyer',2);assert.equal(site('ice').duration,55000);seed('p','Ice Mining Laser I',1);act('fit-module',{ship:ship('p'),asset:'Ice Mining Laser I'});act('undock');op('start-exploration','ice');ready('p');const r=op('claim-exploration','ice').explorationResult;assert.equal(r.quantity,1);assert.equal(r.asset,'Blue Ice');assert.equal(v().flight.cargo.find(x=>x.asset==='Blue Ice').hold,'ore');assert.equal(site('ice').remaining,119);act('dock');act('unload',{asset:'Blue Ice',quantity:1,hold:'ore'});const quote=act('refine-quote',{asset:'Blue Ice',quantity:1});act('refine-ore',{asset:'Blue Ice',quantity:1,quote:quote.quote});assert.equal(v().inventory.find(x=>x.asset==='Heavy Water').amount,25);});
check('gas runs cap output, compete for a shared cloud and persist with hull-specific custody',()=>{
 const gas=require('./gas-sites'),clock=Date.now;let now=Math.floor(clock()/gas.PERIOD)*gas.PERIOD+1000;
 Date.now=()=>now;
 try{
  assert.throws(()=>op('start-exploration','gas'));
  for(const id of ['p','q']){
   db.prepare("UPDATE world_flight_pilots SET system='Tama',docked=1 WHERE pilot=?").run(id);
   db.prepare("UPDATE world_economy_pilots SET station='Tama' WHERE id=?").run(id);
   db.prepare("UPDATE world_owned_ships SET system='Tama',hull=? WHERE pilot=?").run(id==='p'?'Prospect':'Venture',id);
   db.prepare('DELETE FROM world_ship_modules WHERE ship=?').run(ship(id));
   skill(id,'Mining',4);
   db.prepare("INSERT INTO world_ledger_balances VALUES(?,?,'Tama',1)").run(id,gas.MODULE);
   act('fit-module',{asset:gas.MODULE,ship:ship(id)},id);act('undock',{},id);
   op('start-exploration','gas',id);
  }
  assert.equal(pending('p').rate,9);assert.equal(pending('q').rate,6);
  assert.throws(()=>op('claim-exploration','gas'));assert.throws(()=>act('dock'));
  db.close();start();reopen();now+=70000;
  const args={requestId:'gas-settlement-replay'};
  assert.equal(op('claim-exploration','gas','p',args).explorationResult.quantity,54);
  assert(op('claim-exploration','gas','p',args).replayed);
  assert.equal(op('claim-exploration','gas','q').explorationResult.quantity,26);
  assert.equal(v().flight.cargo.find(x=>x.asset===gas.GAS).hold,'ore');
  assert.equal(v('q').flight.cargo.find(x=>x.asset===gas.GAS).hold,'cargo');
  assert.equal(site('gas').remaining,0);
  now+=gas.PERIOD;assert.equal(site('gas').remaining,80);
  op('start-exploration','gas');now+=gas.PERIOD;assert.throws(()=>op('claim-exploration','gas'));
  op('cancel-exploration','gas');
  assert.throws(()=>op('start-exploration','wormhole'));
  act('dock');skill('p','Astrometrics',4);skill('p','Exploration',3);skill('p','Relic Analysis',3);
  for(const asset of ['Core Probe Launcher I','Relic Analyzer I','Data Analyzer I']){
   db.prepare("INSERT INTO world_ledger_balances VALUES('p',?,'Tama',1)").run(asset);
   act('fit-module',{asset,ship:ship('p')});
  }
  act('undock');op('start-exploration','wormhole');now+=20000;
  assert.throws(()=>op('claim-exploration','gas'));
  const loot=op('claim-exploration','wormhole').explorationResult;
  assert.equal(loot.quantity,12);assert.equal(loot.asset,'Offline Sleeper Salvage');
  assert.equal(site('wormhole').remaining,24);assert.equal(site('gas').remaining,80);
  const jump=system=>{act('jump',{system});now+=30000;act('arrive');assert.equal(v().flight.system,system);};
  assert.throws(()=>act('jump',{system:'Offline C1'},'q'));
  assert.throws(()=>act('jump',{system:'Offline C6'}));
  jump('Offline C1');db.close();start();reopen();
  assert.throws(()=>act('dock'));assert.equal(qty(loot.asset),12);
  const extract=(index)=>{
   const k=gas.varieties[index];assert.equal(site('gas').asset,k);
   assert(require('./shared-commerce').stockItems.has(k));
   op('start-exploration','gas');now+=10000;op('claim-exploration','gas');
   assert.equal(qty(k),9);assert.equal(v().flight.cargo.find(x=>x.asset===k).hold,'ore');
  };
  extract(0);
  db.exec("DELETE FROM world_pilot_skills WHERE pilot='p' AND skill='Hacking'");assert.throws(()=>op('start-exploration','archive'));
  skill('p','Hacking',3);op('start-exploration','archive');
  db.close();start();reopen();now+=10000;
  assert.equal(pending('p').kind,'archive');
  assert.throws(()=>op('claim-exploration','wormhole'));
  const req={requestId:'archive-replay-test-01'};
  assert.equal(op('claim-exploration','archive','p',req).explorationResult.quantity,2);
  assert(op('claim-exploration','archive','p',req).replayed);
  assert.equal(site('archive').remaining,4);assert.equal(qty('Offline Sleeper Data'),2);
  now=Math.ceil(now/(3*gas.PERIOD))*3*gas.PERIOD;
  const shortcut=()=>v().flight.passages.find(x=>x.expires);
  assert.equal(shortcut().system,'Offline C4');
  now=shortcut().expires;assert.throws(()=>act('jump',{system:'Offline C4'}));
  now+=2*gas.PERIOD;now=shortcut().expires-1000;
  jump('Offline C4');assert(!shortcut());
  jump('Offline C3');jump('Offline C2');jump('Offline C1');
  for(let i=2;i<=4;i++)jump('Offline C'+i);
  extract(1);
  assert.throws(()=>act('jump',{system:'Offline C5'}));
  skill('p','Astrometrics',5);jump('Offline C5');jump('Offline C6');extract(2);
  skill('p','Astrometrics',1);
  for(let i=5;i>=1;i--)jump('Offline C'+i);
  jump('Tama');assert.throws(()=>op('start-exploration','archive'));assert.equal(qty(loot.asset),12);for(const k of gas.varieties)assert.equal(qty(k),9);
 }finally{Date.now=clock;}
});
check('gas refining consumes whole batches, binds skills and credits condensate once',()=>{
 act('dock');const asset='Offline Violet Fullerite',quantity=9;
 assert(v().refinable.includes(asset));act('unload',{asset,quantity,hold:'ore'});
 assert.throws(()=>act('refine-quote',{asset,quantity:8}),/whole batches/);
 skill('p','Refining',1);const get=()=>act('refine-quote',{asset,quantity}),old=get();
 skill('p','Refining',5);assert.throws(()=>act('refine-ore',{asset,quantity,quote:old.quote}),/changed/);
 const r={asset,quantity,quote:get().quote,requestId:'gas-refining-once-001'};
 act('refine-ore',r);assert(act('refine-ore',r).replayed);
 assert.equal(v().inventory.find(x=>x.asset==='Offline Fullerite Condensate').amount,4);
 assert(!v().inventory.some(x=>x.asset===asset));
});
check('foreign key and integrity checks',()=>{assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');});console.log('TOTAL '+n);
}finally{db?.close();fs.rmSync(dir,{recursive:true,force:true});}
