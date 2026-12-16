'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy'),{ITEMS}=require('./game');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-progression-')),file=path.join(dir,'test.sqlite');let db=new DatabaseSync(file),e,n=0,seq=0;
function pass(name,fn){fn();console.log('PASS '+name);n++;}function a(action,opts={},id='p',account='a'){return e.act(account,{pilot:id,action,requestId:'progression-'+String(++seq).padStart(10,'0'),...opts});}const v=()=>a('view'),stock=k=>v().inventory.find(x=>x.asset===k)?.amount||0,ready=()=>db.prepare('UPDATE world_pilot_training SET ready_at=1 WHERE pilot=?').run('p');
try{db.exec(`PRAGMA foreign_keys=ON; CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER); INSERT INTO accounts VALUES('a',0),('b',0); INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);`);e=open(db);for(const id of ['p','q']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}
pass('queue requires active training',()=>assert.throws(()=>a('queue-skill',{skill:'Mining'})));
pass('queue projected prerequisites and exact schedule',()=>{a('train-skill',{skill:'Mining'});assert.throws(()=>a('queue-skill',{skill:'Mining Upgrades'}));const req={skill:'Mining',requestId:'queue-replay-request-001'};a('queue-skill',req);assert.equal(a('queue-skill',req).replayed,true);assert.throws(()=>a('queue-skill',{...req,skill:'Engineering'}));a('queue-skill',{skill:'Mining Upgrades'});const s=v().flight.skills;assert.equal(s.queue.length,2);assert.equal(s.queue[0].target,2);assert.equal(s.queue[0].readyAt-s.training.readyAt,1680000);assert.equal(s.queue[1].skill,'Mining Upgrades');});
pass('cross account queue denied',()=>assert.throws(()=>a('queue-skill',{skill:'Mining'},'p','b')));
pass('restart preserves queue',()=>{const before=v().flight.skills;db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);assert.deepEqual(v().flight.skills,before);});
pass('claim promotes original scheduled task',()=>{const next=v().flight.skills.queue[0];assert.throws(()=>a('claim-skill'));ready();a('claim-skill');assert.equal(v().flight.skills.levels.Mining,1);assert.equal(v().flight.skills.training.readyAt,next.readyAt);assert.equal(v().flight.skills.queue[0].position,1);});
pass('cancel clears dependent queue',()=>{a('cancel-skill');assert.equal(v().flight.skills.training,null);assert.deepEqual(v().flight.skills.queue,[]);assert.equal(v().flight.skills.levels.Mining,1);});
pass('queue capacity and clear keeps active',()=>{a('train-skill',{skill:'Mining'});for(const skill of ['Engineering','Industry','Trade','Navigation','Exploration','Salvaging','Gunnery','CPU Management','Power Grid Management','Mining'])a('queue-skill',{skill});assert.throws(()=>a('queue-skill',{skill:'Mining'}));a('clear-training-queue');assert.equal(v().flight.skills.queue.length,0);assert.equal(v().flight.skills.training.skill,'Mining');a('cancel-skill');});
pass('matching processing training updates offline and shared quotes and invalidates the old receipt',()=>{
 const g=require('./game'),s=g.fresh(),request={asset:'Veldspar',quantity:100};
 const old=a('refine-quote',request);
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Simple Ore Processing',4),('p','Reprocessing',1)");
 try{
  const q=a('refine-quote',request);
  assert.equal(q.processing.percent,14);assert.equal(q.outputs.Tritanium,342);
  const wrong=a('refine-quote',{asset:'Arkonor',quantity:100});
  assert.equal(wrong.processing.percent,2);
  assert.throws(()=>a('refine-ore',{...request,quote:old.quote}),/changed/);
  s.inventory.Veldspar=100;s.skills['Simple Ore Processing']=4;s.skills.Reprocessing=1;
  assert.deepEqual(g.view(s).refiningQuotes.Veldspar.outputs,q.outputs);
  const gas=require('./gas-sites');
  s.modules=[gas.MODULE];s.skills.Mining=3;
  const before=gas.cycleYield(s,g.SHIPS);
  s.skills['Gas Cloud Harvesting']=3;
  assert.equal(gas.cycleYield(s,g.SHIPS),before+3);
  const {stationQuote}=require('./industry-v03e');
  s.market={version:52,books:{}};
  const yieldFor=key=>stationQuote(s,{kind:'refine',key,qty:100},g.REFINE,()=>1).yieldRate;
  assert.equal(yieldFor('Veldspar'),yieldFor('Compressed Veldspar'));
  const ice=yieldFor('Blue Ice');
  s.skills['Ice Processing']=5;
  assert.ok(yieldFor('Blue Ice')>ice);
  assert.equal(a('refine-quote',{asset:'Blue Ice',quantity:100}).processing.skill,'Ice Processing');
 }finally{db.exec("DELETE FROM world_pilot_skills WHERE pilot='p' AND skill IN ('Simple Ore Processing','Reprocessing')");}
});
pass('refining stale quote and stock checks',()=>{const q=a('refine-quote',{asset:'Veldspar',quantity:10});assert.equal(q.outputs.Tritanium,30);assert.equal(q.fee,159);assert.throws(()=>a('refine-ore',{asset:'Veldspar',quantity:11,quote:q.quote}));assert.equal(a('refine-quote',{asset:'Blue Ice',quantity:1}).affordable,false);assert.throws(()=>a('refine-quote',{asset:'Core Scanner Probe I',quantity:1}));assert.equal(stock('Veldspar'),100);const bad=a('refine-quote',{asset:'Veldspar',quantity:101});assert.throws(()=>a('refine-ore',{asset:'Veldspar',quantity:101,quote:bad.quote}));});
pass('refining atomic debit credit and replay',()=>{const q=a('refine-quote',{asset:'Veldspar',quantity:10}),wallet=v().wallet,req={asset:'Veldspar',quantity:10,quote:q.quote,requestId:'refine-replay-request-001'};a('refine-ore',req);assert.equal(stock('Veldspar'),90);assert.equal(stock('Tritanium'),30);assert.equal(v().wallet,wallet-q.fee);assert.equal(a('refine-ore',req).replayed,true);assert.equal(stock('Tritanium'),30);});
pass('training refining skill boosts output',()=>{for(const skill of ['Industry','Refining']){a('train-skill',{skill});ready();a('claim-skill');}assert.equal(a('refine-quote',{asset:'Veldspar',quantity:10}).outputs.Tritanium,33);});
pass('hull-specific mining bonus uses active physical fit and skills',()=>{a('upgrade-venture');const ship=v().flight.activeShip,asset='Mining Laser I';a('buy-module',{ship,asset,quantity:1,price:ITEMS[asset].price});a('fit-module',{ship,asset});const plan=v().miningPlan;assert.equal(plan.hullBase,375);assert.equal(plan.equipment,.25);assert.equal(v().yield,plan.quantity);a('undock');assert.throws(()=>a('refine-quote',{asset:'Veldspar',quantity:1}));const started=a('start-mining');assert.equal(started.plannedYield,plan.quantity);assert.throws(()=>a('claim-mining'));});
pass('locked hull-specific yield persists and claim replay conserves cargo',()=>{db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);const locked=db.prepare('SELECT cycle_quantity FROM world_economy_pilots WHERE id=?').get('p').cycle_quantity;assert.equal(v().yield,locked);db.prepare('UPDATE world_economy_pilots SET cycle_ready=1 WHERE id=?').run('p');const req={requestId:'mining-bonus-replay-001'};const clock=Date.now;
 try{
  // Day 30 of a 42-day rotation aligns all three mining targets.
  const day=42*600+30,week=Math.floor((day+3)/7);
  Date.now=()=>day*86400000+1000;
  const seed=db.prepare('INSERT INTO world_objectives VALUES(?,?,?,?)');
  seed.run('Daily',day,'p',490);seed.run('Weekly',week,'p',3490);seed.run('Universe',day*4,'q',5990);
  assert.throws(()=>a('save-profile',{title:'mining:0',specialty:null}),/Earn/);
  assert.throws(()=>a('save-profile',{title:null,specialty:'mining'}),/Earn/);
  assert.equal(a('claim-mining',req).yield,locked);assert.equal(a('claim-mining',req).replayed,true);
  const life=v().life;
  assert.equal(v().miningPlan.extra,10);assert.equal(v().commerce.npc.quotaBonus,25);
  assert.equal(life.renown,95);assert.equal(life.objectives[2].pilots,2);
  assert.equal(a('view',{},'q','b').life.renown,25);
  const choice={title:'mining:0',specialty:'mining',requestId:'profile-choice-replay-01'};
  a('save-profile',choice);assert(a('save-profile',choice).replayed);
  assert.throws(()=>a('save-profile',{...choice,title:null}),/conflict/);
  assert.throws(()=>a('save-profile',choice,'p','b'));
  e=open(db);assert.equal(v().life.title,choice.title);
  Date.now=()=>(day+7)*86400000;
  assert.equal(v().miningPlan.extra,0);assert.equal(v().commerce.npc.quotaBonus,0);
  assert(v().life.objectives.every(x=>x.total===0));assert.equal(v().life.renown,95);
 }finally{Date.now=clock;}
 assert.equal(v().flight.holds.ore.used,487);assert.throws(()=>a('claim-mining'));});
pass('Venture applies Astrogeology and Mining Frigate without changing active cycles',()=>{
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Mining Frigate',2),('p','Astrogeology',2)");
 const initial=v().miningPlan.quantity;assert(initial>0);assert.equal(v().yield,initial);
 assert.equal(a('start-mining').plannedYield,initial);
 db.exec("UPDATE world_pilot_skills SET level=3 WHERE pilot='p' AND skill='Astrogeology'");
 assert.equal(v().yield,initial);
 assert.notEqual(v().miningPlan.quantity,initial);
 a('cancel-mining');
});
pass('Procurer requires equipment and scales with Mining Barge',()=>{
 const q=(action,opts)=>a(action,opts,'q','b');
 db.exec("UPDATE world_owned_ships SET hull='Procurer' WHERE pilot='q'; INSERT INTO world_pilot_skills VALUES('q','Mining Barge',3),('q','Mining Barges',1)");
 q('undock');
 assert.equal(q('view').yield,0);
 assert.throws(()=>q('start-mining'),/Strip Miner/);
 q('dock');
 const ship=q('view').flight.activeShip,asset='Strip Miner';
 db.prepare("UPDATE world_ledger_balances SET amount=? WHERE owner='q' AND asset='ISK'").run(ITEMS[asset].price);
 q('buy-module',{ship,asset,price:ITEMS[asset].price,quantity:1});
 q('fit-module',{ship,asset});
 q('undock');
 assert.equal(q('start-mining').plannedYield,q('view').miningPlan.quantity);
});
pass('career receipts survive migration, replay and restart without crossing pilots',()=>{
 assert.equal(v().careers.mining,v().flight.holds.ore.used);
 assert.deepEqual(a('view',{},'q','b').careers,{});
 db.exec('DELETE FROM world_career_totals; DELETE FROM world_career_migrations');
 e=open(db);assert.equal(v().careers.mining,v().flight.holds.ore.used);
 e=open(db);assert.equal(v().careers.mining,v().flight.holds.ore.used);
});
pass('rankings are opt-in and hide private pilot identifiers',()=>{
 const board=()=>a('career-board',{track:'mining'},'q','b');
 assert.deepEqual(board(),[]);a('profile-visibility',{publish:true});
 assert.equal(board()[0].total,v().careers.mining);assert(!('pilot' in board()[0]));
 a('profile-visibility',{publish:false});assert.deepEqual(board(),[]);
});
pass('absence report retains the last gap and distinguishes wallet delta',()=>{
 const start=v().now-360000;
 db.prepare('UPDATE world_visits SET seen=?,wallet=wallet-77 WHERE pilot=?').run(start,'p');
 const report=v().life.report;
 assert.equal(report.from,start);assert.equal(report.net,77);
 assert.equal(report.proceeds,0);assert.deepEqual(v().life.report,report);
});
pass('database integrity and foreign keys',()=>{assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);});console.log('TOTAL '+n);
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
