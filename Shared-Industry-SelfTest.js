'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy'),{RECIPES,ITEMS}=require('./game'),{PRODUCTS}=require('./shared-industry');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-industry-')),file=path.join(dir,'test.sqlite');let db=new DatabaseSync(file),e,n=0,seq=0;
const pass=(label,fn)=>{fn();n++;console.log('PASS '+label);};
const act=(action,opts={},pilot='p')=>e.act(pilot==='p'?'a':'b',{pilot,action,requestId:'dev138-industry-'+String(++seq).padStart(8,'0'),...opts});
const view=(p='p')=>act('view',{},p), stock=(asset,p='p')=>view(p).inventory.find(i=>i.asset===asset)?.amount||0, offer=(asset,p='p')=>view(p).flight.industry.offers.find(o=>o.asset===asset);
const fund=(asset,amount,p='p')=>db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount').run(p,asset,asset==='ISK'?'global':'Jita',amount);
const ready=job=>db.prepare('UPDATE world_industry_jobs SET ready_at=1 WHERE id=?').run(job);
const buy=(asset,p='p')=>act('buy-blueprint',{asset,price:offer(asset,p).price},p);
const installResearch=(asset,kind,p='p')=>{const q=act('research-quote',{asset,kind},p);assert(q.available);return act('install-research',{asset,kind,quote:q.quote},p).industryResult.id;};
const install=(asset,quantity,p='p')=>{const q=act('industry-quote',{asset,quantity},p);assert(q.available);return act('install-job',{asset,quantity,quote:q.quote},p).industryResult.id;};
const reopen=()=>{db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);};
const asset='Mining Laser II',pack='Packaged Venture';let job;
try{db.exec("PRAGMA foreign_keys=ON; CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER); INSERT INTO accounts VALUES('a',0),('b',0); INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);");e=open(db);for(const p of ['p','q']){db.exec('BEGIN');e.init(p);db.exec('COMMIT');}fund('ISK',10000000);
pass('all recipes and purchasable hulls map to unique station products',()=>{assert.equal(PRODUCTS.length,Object.keys(RECIPES).length);assert.equal(PRODUCTS.filter(x=>ITEMS[x].packagedHull).length,Object.keys(require('./game').SHIPS).length-1);assert.equal(new Set(PRODUCTS).size,PRODUCTS.length);assert(!PRODUCTS.includes('Venture'));assert.deepEqual(offer(pack).materials,RECIPES.Venture);});
pass('reject forged blueprint and unsupported recipe',()=>{assert.throws(()=>act('buy-blueprint',{asset:'__proto__',price:1}));assert.throws(()=>act('industry-quote',{asset:'Venture',quantity:1}));});
pass('Metallurgy reduces only material research and stacks with Research',()=>{
 const duration=kind=>act('research-quote',{asset,kind}).duration;
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Metallurgy',5),('p','Research',2)");
 assert.equal(duration('me'),40500);assert.equal(duration('te'),54000);
 db.exec("DELETE FROM world_pilot_skills WHERE pilot='p' AND skill IN ('Metallurgy','Research')");
});
pass('ordinary module blueprint purchase and original custody',()=>{buy(asset);assert(offer(asset).owned);assert(!offer(asset,'q').owned);assert.equal(offer(asset).me,0);assert.equal(offer(asset).te,0);});
pass('research quote rejects missing blueprint and bad kind',()=>{assert(!act('research-quote',{asset:pack,kind:'me'}).available);assert.throws(()=>act('research-quote',{asset,kind:'constructor'}));});
const base=act('industry-quote',{asset,quantity:2});
pass('research install locks original and replay conflict',()=>{const q=act('research-quote',{asset,kind:'me'}),r={asset,kind:'me',quote:q.quote,requestId:'research-install-replay-1'};job=act('install-research',r).industryResult.id;assert(act('install-research',r).replayed);assert.throws(()=>act('install-research',{...r,kind:'te'}));assert(!act('industry-quote',{asset,quantity:1}).available);assert(!act('research-quote',{asset,kind:'te'}).available);assert.throws(()=>act('deliver-job',{job}));});
pass('one research fee reserved across replay',()=>{
 const q=act('research-quote',{asset,kind:'me'});
 assert.equal(view().flight.industry.jobs[0].researchFee,q.fee);
});
pass('research restart and foreign job protection',()=>{reopen();assert.equal(view().flight.industry.jobs[0].id,job);assert.throws(()=>act('cancel-job',{job},'q'));assert.throws(()=>act('deliver-job',{job},'q'));});
pass('ME delivery replay, lower inputs, no inventory output',()=>{ready(job);const r={job,requestId:'research-deliver-replay-1'};act('deliver-job',r);assert(act('deliver-job',r).replayed);assert.equal(offer(asset).me,1);assert.equal(stock(asset),0);const q=act('industry-quote',{asset,quantity:2});assert(q.reserved.Tritanium<base.reserved.Tritanium);assert.notEqual(q.quote,base.quote);});
pass('TE cancel and stale quote',()=>{const q=act('research-quote',{asset,kind:'te'});const wallet=view().wallet;
 fund('ISK',q.fee-1);assert(!act('research-quote',{asset,kind:'te'}).available);
 assert.throws(()=>act('install-research',{asset,kind:'te',quote:q.quote}));fund('ISK',wallet);
 job=installResearch(asset,'te');assert.equal(view().wallet,wallet-q.fee);
 reopen();act('cancel-job',{job});assert.equal(view().wallet,wallet);assert.equal(offer(asset).te,0);job=installResearch(asset,'te');ready(job);act('deliver-job',{job});assert.equal(offer(asset).te,1);assert.throws(()=>act('install-research',{asset,kind:'te',quote:q.quote}));assert(act('industry-quote',{asset,quantity:2}).duration<base.duration);});
pass('research max five and cannot reuse completed job',()=>{for(let i=2;i<=5;i++){job=installResearch(asset,'me');ready(job);act('deliver-job',{job});}assert.equal(offer(asset).me,5);assert(!act('research-quote',{asset,kind:'me'}).available);assert.throws(()=>act('deliver-job',{job}));});
pass('researched originals quote equivalent batches across offline and shared modes',()=>{
 const g=require('./game'),s=g.fresh(),bp=s.blueprints[asset];
 db.exec('SAVEPOINT batch_parity');
 try{
  for(const [k,n] of Object.entries({'Material Efficiency':4,'Advanced Industry':2,Industry:3,Research:4})){
   db.prepare('INSERT OR REPLACE INTO world_pilot_skills VALUES(?,?,?)').run('p',k,n);
  }
  Object.assign(s.skills,view().flight.skills.levels);
  for(const n of [1,3,5]){
   db.prepare('UPDATE world_industry_research SET me=?,te=? WHERE pilot=? AND asset=?').run(n,n,'p',asset);
   bp.me=bp.te=2*n;
   const local=g.quoteJob(s,{key:asset,qty:7},false),shared=act('industry-quote',{asset,quantity:7});
   assert.deepEqual(local.reserved,shared.reserved);
   assert.equal(Math.round(local.duration*1000),shared.duration);
  }
 }finally{db.exec('ROLLBACK TO batch_parity; RELEASE batch_parity');}
});
pass('module manufacturing applies researched inputs and delivery',()=>{const q=act('industry-quote',{asset,quantity:2});for(const [a,k] of Object.entries(q.reserved))fund(a,k);job=install(asset,2);for(const a of Object.keys(q.reserved))assert.equal(stock(a),0);ready(job);act('deliver-job',{job});assert.equal(stock(asset),2);});
pass('factory automation delivers reserved jobs once after reopen',()=>{
 const q=act('industry-quote',{asset,quantity:1});
 for(const [k,n] of Object.entries(q.reserved))fund(k,n);
 const before=stock(asset),id=install(asset,1);
 ready(id);act('factory-queue',{station:'Jita'});
 reopen();e.sweepQueues();e.sweepQueues();
 assert.equal(stock(asset),before+1);assert.equal(view().frontier.queue.length,0);
});
pass('manufacturing hull yields package, not owned ship',()=>{buy(pack);const q=act('industry-quote',{asset:pack,quantity:1});for(const [a,k] of Object.entries(q.reserved))fund(a,k);job=install(pack,1);ready(job);act('deliver-job',{job});assert.equal(stock(pack),1);assert.equal(view().flight.ships.length,1);});
pass('packaged hull trades through normal escrow',()=>{act('place',{side:'sell',item:pack,quantity:1,price:30000});assert.equal(stock(pack),0);const r=act('place',{side:'buy',item:pack,quantity:1,price:31000},'q');assert.equal(r.status,'filled');assert.equal(stock(pack,'q'),1);assert.equal(view('q').flight.ships.length,1);assert.equal(view('q').wallet,70000);});
pass('assembly consumes one package atomically and is replay safe',()=>{const r={asset:pack,requestId:'assemble-hull-replay-1'};act('assemble-ship',r,'q');assert(act('assemble-ship',r,'q').replayed);assert.equal(stock(pack,'q'),0);assert.equal(view('q').flight.ships.length,2);assert(view('q').flight.ships.some(x=>x.hull==='Venture'&&!x.active));assert.throws(()=>act('assemble-ship',{asset:pack},'q'));assert.throws(()=>act('assemble-ship',{asset:'Venture'},'q'));});
pass('assembly enforces skills and docked state without consuming package',()=>{fund('Packaged Battleship',1,'q');assert.throws(()=>act('assemble-ship',{asset:'Packaged Battleship'},'q'));assert.equal(stock('Packaged Battleship','q'),1);fund(pack,1,'q');act('undock',{},'q');assert.throws(()=>act('assemble-ship',{asset:pack},'q'));assert.equal(stock(pack,'q'),1);act('dock',{},'q');});
pass('skill slots, atomic batch delivery and replay',()=>{
 const pilot='q',slots=()=>view(pilot).flight.industry.limit;
 assert.equal(slots(),1);
 fund('ISK',100000000,pilot);
 const keys=view(pilot).flight.industry.offers.filter(o=>!o.owned).slice(0,2).map(o=>o.asset);
 for(const key of keys)buy(key,pilot);
 const first=installResearch(keys[0],'me',pilot);
 const end=view(pilot).flight.industry.jobs[0].readyAt;
 const later=act('research-quote',{asset:keys[1],kind:'te'},pilot);
 assert.equal(later.starts,end);
 const wallet=view(pilot).wallet,queued=installResearch(keys[1],'te',pilot);
 reopen();
 const scheduled=view(pilot).flight.industry.jobs.find(j=>j.id===queued);
 assert.equal(scheduled.starts,end);assert.equal(scheduled.readyAt,end+later.duration);
 assert(!act('research-quote',{asset:keys[1],kind:'me'},pilot).available);
 act('cancel-job',{job:queued},pilot);
 assert.equal(view(pilot).wallet,wallet);
 db.exec("INSERT OR REPLACE INTO world_pilot_skills VALUES('q','Research',1)");
 const copy=act('copy-quote',{asset:keys[1],quantity:2},pilot);
 assert.equal(copy.starts,end);assert(!copy.reason);
 const job=act('install-copy',{asset:keys[1],quantity:2,quote:copy.quote},pilot).industryResult.id;
 assert.equal(view(pilot).flight.industry.jobs.find(j=>j.id===job).readyAt,end+copy.duration);
 act('cancel-job',{job},pilot);assert.equal(view(pilot).wallet,wallet);
 db.exec("INSERT INTO world_pilot_skills VALUES('q','Mass Production',1)");
 assert.equal(slots(),2);
 assert.throws(()=>act('install-research',{asset:keys[1],kind:'te',quote:later.quote},pilot));
 const second=installResearch(keys[1],'te',pilot);
 ready(first);
 const batch={jobs:[first,second],requestId:'industry-ready-batch-01'};
 assert.throws(()=>act('deliver-ready-jobs',batch,pilot));
 assert.equal(offer(keys[0],pilot).me,0);
 assert.equal(view(pilot).flight.industry.jobs.length,2);
 ready(second);
 assert.throws(()=>act('deliver-ready-jobs',batch,'p'));
 const priorJobs=view(pilot).careers.industry||0;
 assert.equal(act('deliver-ready-jobs',batch,pilot).industryResult.delivered.length,2);
 assert.ok(act('deliver-ready-jobs',batch,pilot).replayed);
 assert.equal(view(pilot).careers.industry,priorJobs+2);
 assert.throws(()=>act('deliver-ready-jobs',{...batch,jobs:[first]},pilot));
 assert.equal(offer(keys[0],pilot).me,1);assert.equal(offer(keys[1],pilot).te,1);
 db.exec("INSERT INTO world_pilot_skills VALUES('q','Production Management',4),('q','Advanced Mass Production',3)");
 assert.equal(slots(),7);
});
pass('queued manufacture reserves inputs, persists dates and rejects stale starts',()=>{
 const quote=()=>act('industry-quote',{asset,quantity:1});
 for(const [key,n] of Object.entries(quote().reserved))fund(key,n*4);
 const first=install(asset,1),before=quote();
 const list=()=>view().flight.industry.jobs;
 assert.equal(before.starts,list().find(j=>j.id===first).readyAt);
 const second=install(asset,1);
 assert.throws(()=>act('install-job',{asset,quantity:1,quote:before.quote}),/quote/);
 const third=install(asset,1);reopen();
 const queued=list().find(j=>j.id===second);
 assert.equal(queued.starts,before.starts);assert.equal(queued.readyAt,queued.starts+before.duration);
 assert.equal(list().find(j=>j.id===third).starts,queued.readyAt);
 const research=act('research-quote',{asset,kind:'te'});
 assert(research.available);assert.equal(research.starts,list().find(j=>j.id===third).readyAt);
 const follow=installResearch(asset,'te');
 reopen();assert.equal(list().find(j=>j.id===follow).starts,research.starts);
 assert(!quote().available);
 act('cancel-job',{job:follow});
 assert.throws(()=>act('deliver-job',{job:second}));
 act('cancel-job',{job:second});assert.equal(list().find(j=>j.id===third).starts,queued.readyAt);
 for(const job of [third,first])act('cancel-job',{job});
 for(const [key,n] of Object.entries(before.reserved))assert.equal(stock(key),n*4);
});
pass('copy research, refunds, parallel use and last-run delivery',()=>{
 const quote=()=>act('copy-quote',{asset,quantity:2});
 assert.equal(quote().reason,'Train Research I');
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Research',2),('p','Mass Production',1)");
 fund('ISK',50000000);
 const q=quote(),make=()=>act('install-copy',{asset,quantity:2,quote:q.quote}).industryResult.id;
 assert.equal(q.duration,211680);
 assert.equal(q.fee,Math.ceil(Math.ceil(Math.max(100,require('./game').ITEMS[asset].price*.05)*2)*.9));
 assert.throws(()=>act('install-copy',{asset,quantity:3,quote:q.quote}));
 const cancel=make();assert.equal(view().wallet,50000000-q.fee);
 act('cancel-job',{job:cancel});assert.equal(view().wallet,50000000);
 const copy=make();ready(copy);act('deliver-job',{job:copy});reopen();
 const library=()=>view().flight.industry.copies;
 assert.equal(library()[0].me,5);assert.equal(library()[0].te,1);
 const spec={asset,quantity:1,copy},terms=()=>act('industry-quote',spec);
 assert.throws(()=>act('industry-quote',spec,'q'));
 assert.throws(()=>act('industry-quote',{...spec,quantity:3}));
 for(const [key,n] of Object.entries(terms().reserved))fund(key,n*4);
 const original=install(asset,1);
 assert.equal(terms().starts,0);
 const use=()=>act('install-job',{...spec,quote:terms().quote}).industryResult.id;
 const first=use();assert.throws(terms);
 act('cancel-job',{job:first});assert.equal(library()[0].runs,2);
 const next=use();ready(next);act('deliver-job',{job:next});assert.equal(library()[0].runs,1);
 const last=use();ready(last);const args={job:last,requestId:'last-copy-delivery-01'};
 act('deliver-job',args);assert(act('deliver-job',args).replayed);assert.equal(library().length,0);
 assert.throws(terms);act('cancel-job',{job:original});
});
pass('invention locks a copy, refunds cancellation and settles one private roll after restart',()=>{
 const spec={copy:'test-invention',decryptor:true};
 db.exec("INSERT INTO world_blueprint_copies VALUES('test-invention','p','Jita','Mining Upgrade',2,3,2)");
 const quote=()=>act('invention-quote',spec);
 assert.throws(quote,/skills/);assert.throws(()=>act('invention-quote',spec,'q'));
 for(const skill of ['Mechanical Engineering','Laser Physics','Gallente Encryption Methods','Industry'])
  db.prepare("INSERT OR REPLACE INTO world_pilot_skills VALUES('p',?,5)").run(skill);
 const terms=quote();assert.equal(terms.outRuns,11);
 db.exec("UPDATE world_blueprint_copies SET me=0,te=0 WHERE id='test-invention'");
 const base=quote();
 assert.equal(terms.chance,Math.min(1,base.chance+.02));
 assert.equal(terms.duration,Math.ceil(base.duration*.94));
 db.exec("UPDATE world_blueprint_copies SET me=2,te=3 WHERE id='test-invention'");
 for(const key of Object.keys(terms.reserved))fund(key,10);
 const attempt=()=>act('install-invention',{...spec,quote:quote().quote}).industryResult.id;
 const start=Date.now()+600000,limit=view().flight.industry.limit;
 for(let i=0;i<limit;i++)db.prepare("INSERT INTO world_industry_jobs VALUES(?,'p','Jita',?,1,?)").run('occupied-'+i,asset,start);
 const queued=quote();assert.equal(queued.starts,start);
 const scheduled=attempt();reopen();
 const pending=view().flight.industry.jobs.find(j=>j.id===scheduled);
 assert.equal(pending.starts,start);assert.equal(pending.readyAt,start+queued.duration);
 assert.throws(()=>act('deliver-job',{job:scheduled}));
 act('cancel-job',{job:scheduled});assert.equal(stock('Accelerant Decryptor'),10);
 db.exec("DELETE FROM world_industry_jobs WHERE id LIKE 'occupied-%'");
 assert.throws(()=>act('install-invention',{...spec,quote:queued.quote}));
 const before=view().wallet,job=attempt();assert.throws(quote);
 assert.equal(stock('Accelerant Decryptor'),9);act('cancel-job',{job});
 assert.equal(view().wallet,before);assert.equal(stock('Accelerant Decryptor'),10);
 for(const outcome of [0,1]){
  const job=attempt();
  db.prepare('UPDATE world_inventions SET success=? WHERE job=?').run(outcome,job);
  ready(job);reopen();
  const args={job,requestId:'invention-delivery-0'+outcome};
  assert.equal(act('deliver-job',args).industryResult.success,!!outcome);
  assert(act('deliver-job',args).replayed);
 }
 const copies=view().flight.industry.copies;
 assert(!copies.some(c=>c.id===spec.copy));
 const product=copies.find(c=>c.asset==='Mining Laser Upgrade II');
 assert.equal(product.runs,11);assert.equal(product.me,4);
 const make={asset:product.asset,copy:product.id,quantity:1};
 const build=()=>act('industry-quote',make);
 for(const [key,n] of Object.entries(build().reserved))fund(key,n);
 const built=act('install-job',{...make,quote:build().quote}).industryResult.id;
 ready(built);act('deliver-job',{job:built});assert.equal(stock(product.asset),1);
});
pass('new drone and ship equipment paths have stocked datacores and buildable products',()=>{
 const paths=view().flight.industry.paths;
 const products=Object.values(paths).map(p=>p.product);
 assert.equal(products.length,73);
 assert.deepEqual([...new Set(products)].sort(),PRODUCTS.filter(k=>k.endsWith(' II')).sort());
 const vendors=require('./shared-commerce').stockItems;
 for(const [name,path] of Object.entries(paths)){
  assert(PRODUCTS.includes(name)&&PRODUCTS.includes(path.product));
  for(const science of path.science)assert(vendors.has('Datacore - '+science));
 }
 for(const name of Object.keys(paths).filter(k=>k.endsWith(' I')||k==='Energy Turret')){
  const copy='test-'+name;
  db.prepare("INSERT INTO world_blueprint_copies VALUES(?,'p','Jita',?,0,0,2)").run(copy,name);
  for(const k of [...paths[name].science,paths[name].encryption])
   db.prepare("INSERT OR IGNORE INTO world_pilot_skills VALUES('p',?,2)").run(k);
  const terms=act('invention-quote',{copy});
  assert.equal(terms.product,paths[name].product);
  for(const k of paths[name].science)assert(terms.reserved['Datacore - '+k]>0);
 }
 const id='drone-recipe-copy';
 db.prepare("INSERT INTO world_blueprint_copies VALUES(?,'p','Jita','Mining Drone I',0,0,2)").run(id);
 db.exec("INSERT OR REPLACE INTO world_pilot_skills VALUES('p','Nanite Engineering',2)");
 const args={copy:id,decryptor:'Symmetry Decryptor'},terms=act('invention-quote',args);
 assert.equal(terms.product,'Mining Drone II');assert.equal(terms.outRuns,12);
 for(const key of Object.keys(terms.reserved))fund(key,10);
 const job=act('install-invention',{...args,quote:terms.quote}).industryResult.id;
 db.prepare('UPDATE world_inventions SET success=1 WHERE job=?').run(job);
 assert.throws(()=>act('transfer-copy',{copy:id,target:'q'}),/idle local/);
 ready(job);act('deliver-job',{job});
 const copy=view().flight.industry.copies.find(c=>c.id===job);
 assert.equal(copy.invented,1);assert.equal(copy.runs,12);assert.equal(copy.te,6);
 assert.equal(offer('Mining Drone II').invented,false);
});
pass('local gift preserves invented runs and research exactly once',()=>{
 const job=view().flight.industry.copies.find(c=>c.invented&&c.asset==='Mining Drone II').id;
 const r={copy:job,target:'q',requestId:'copy-transfer-replay-01'};
 assert.throws(()=>act('transfer-copy',{...r,target:'p'}));
 db.prepare("UPDATE world_flight_pilots SET docked=0 WHERE pilot='q'").run();
 assert.throws(()=>act('transfer-copy',r));
 db.prepare("UPDATE world_flight_pilots SET docked=1 WHERE pilot='q'").run();
 act('transfer-copy',r);reopen();assert(act('transfer-copy',r).replayed);
 assert.throws(()=>act('transfer-copy',{...r,target:'p'}));
 assert.throws(()=>act('transfer-copy',{copy:job,target:'q'}));
 const c=view('q').flight.industry.copies.find(x=>x.id===job);
 assert.deepEqual([c.invented,c.runs,c.te],[1,12,6]);
});
pass('reopen preserves researched originals, manufactured hull and integrity',()=>{reopen();assert.equal(offer(asset).me,5);assert.equal(offer(asset).te,1);assert.equal(view('q').flight.ships.length,2);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);});
pass('original gift moves all research and rejects stale or busy originals',()=>{
 const r={asset,me:5,te:1,target:'q',requestId:'gift-original-test-001'};
 assert.throws(()=>act('transfer-original',{...r,te:0}),/changed/);
 const j=installResearch(asset,'te');
 assert.throws(()=>act('transfer-original',r),/in use/);act('cancel-job',{job:j});
 act('transfer-original',r);reopen();assert(act('transfer-original',r).replayed);
 assert(!offer(asset).owned);const o=offer(asset,'q');assert(o.owned);assert.deepEqual([o.me,o.te],[5,1]);
 buy(asset);assert.throws(()=>act('transfer-original',{asset,me:0,te:0,target:'q'}),/already owns/);
 assert.equal(offer(asset).me,0);
});
pass('wormhole inputs manufacture both decryptors in the shared station',()=>{
 fund('ISK',10000000);
 for(const k of ['Accelerant Decryptor','Symmetry Decryptor']){
  const initial=stock(k);buy(k);
  for(const [key,n] of Object.entries(offer(k).materials))fund(key,n);
  const j=install(k,1);assert.equal(stock('Offline Sleeper Data'),0);assert.equal(stock('Offline Fullerite Condensate'),0);
  ready(j);act('deliver-job',{job:j});assert.equal(stock(k),initial+1);
 }
});
pass('production preview expands only missing condensate without moving inventory',()=>{
 fund('Offline Fullerite Condensate',1);fund('Water',1);fund('Offline Fullerite Gas',3);
 const q=act('industry-quote',{asset:'Symmetry Decryptor',quantity:2});
 assert.equal(q.plan.components.find(c=>c.asset==='Offline Fullerite Condensate').quantity,3);
 const part=act('industry-quote',{asset:'Offline Fullerite Condensate',quantity:3});
 assert.equal(q.plan.serialDuration,q.duration+part.duration);
 const water=q.plan.sourcing.find(x=>x.asset==='Water');
 assert.equal(water.units,5);assert(water.cost>0);assert.equal(water.short,0);
 assert.equal(q.plan.sources.Water,5);assert.equal(q.plan.sources['Offline Fullerite Gas'],9);
 assert.equal(stock('Water'),1);assert.equal(stock('Offline Fullerite Condensate'),1);
});
pass('automatic chain buys bounded inputs and settles components once',()=>{
 const part='Offline Fullerite Condensate',asset='Symmetry Decryptor';
 if(!offer(part).owned)buy(part);
 fund('Offline Sleeper Data',2);fund('Conductive Polymer',4);
 const q=act('industry-quote',{asset,quantity:2}),budget=q.plan.sourcing.reduce((n,r)=>n+r.cost,0);
 const args={station:'Jita',asset,quantity:2,budget,requestId:'auto-chain-replay-001'};
 const wallet=view().wallet,initial=stock(asset);
 assert.throws(()=>act('chain-start',{...args,budget:budget-1}),/cap/);
 assert.equal(view().wallet,wallet);assert.equal(stock('Water'),1);
 const result=act('chain-start',args);assert.equal(result.jobs,2);assert.equal(result.spent,budget);
 assert(act('chain-start',args).replayed);assert.equal(view().wallet,wallet-budget);
 reopen();
 for(const product of [part,asset]){
  const current=view().development.chain;
  assert.equal(current.plan[0].asset,product);
  ready(current.job);db.exec("UPDATE production_chains SET due=1");
  e.sweepQueues();
 }
 e.sweepQueues();assert.equal(view().development.chain.status,'Complete');
 assert.equal(stock(asset),initial+2);
});
console.log('TOTAL '+n);
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
