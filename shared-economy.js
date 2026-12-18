'use strict';
// Fresh shared pilots only. No JSON save, no import or conversion path.
const crypto=require('node:crypto');
const MARKET=require('./shared-market');
const START_ISK=100000, STATION='Jita', ORE='Veldspar', YIELD=100, CYCLE=60000;
// Fixed UTC windows. All counters use actual settled quantities, never client totals.
const DAY_MS=86400000;
const disciplines={
 mining:[[100,5000,50000,500000,5000000],500,'Belt rush'],
 combat:[[1,10,50,250,1000],2,'Pirate suppression'],
 industry:[[1,10,50,250,1000],1,'Shipyard mobilisation'],
 exploration:[[1,10,75,300,1500],2,'Survey expedition'],
 trade:[[1000,50000,500000,5000000,50000000],5000,'Station supply drive'],
 missions:[[1,5,25,100,500],1,'Agent relief effort']
};
function windows(now){
 const day=Math.floor(now/DAY_MS),week=Math.floor((day+3)/7),shift=Math.floor(now/(DAY_MS/4));
 const keys=Object.keys(disciplines);
 return [['Daily',day,day+1,day,1,10],['Weekly',week,week*7+4,week+2,7,40],['Universe',shift,(shift+1)/4,shift+Math.floor(shift/4),12,25]].map(([kind,period,end,index,factor,points])=>{
  const track=keys[index%keys.length],[,base,name]=disciplines[track];
  return {kind,period,ends:end*DAY_MS,track,target:base*factor,points,name:kind==='Universe'?name:kind+' objective'};
 });
}
function openRegions(db){
 let _flows=Object.create(null);function recordFlow(field,n){if(!Number.isSafeInteger(n)||n<=0)return;if(!_flows[field])_flows[field]=db.prepare(`INSERT INTO world_economic_flows(day,${field}) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET ${field}=${field}+excluded.${field}`);_flows[field].run(Math.floor(Date.now()/86400000),n);}
 const {SYSTEMS}=require('./game'),factions=require('./npc-factions').patrolFaction;
 const stations=Object.keys(SYSTEMS).filter(k=>SYSTEMS[k].station);
 const regions=['The Forge','The Citadel','Lonetrek'];
 db.exec('CREATE TABLE IF NOT EXISTS world_discoveries(period INTEGER,system TEXT,pilot TEXT,PRIMARY KEY(period,system,pilot))');
 const claims=db.prepare('SELECT COUNT(*) n,MAX(pilot=?) mine FROM world_discoveries WHERE period=? AND system=?');
 function local(id,system,now=Date.now()){
  const period=Math.floor(now/10800000),region=SYSTEMS[system].reference?.region||'Frontier';
  const invasion=regions[period%3]===region&&!!factions[system];
  const discovery=regions[(period+1)%3]===region;
  const r=discovery?claims.get(id,period,system):null;
  return {period,region,invasion,discovery,ends:(period+1)*10800000,remaining:r?20-r.n:0,claimed:!!r?.mine};
 }
 function recover(f,period){
  const event=local(f.pilot,f.system);
  if(f.docked||!event.discovery||event.period!==period||event.claimed||!event.remaining)throw Error('Undock at an available discovery and refresh');
  db.prepare('INSERT INTO world_discoveries VALUES(?,?,?)').run(period,f.system,f.pilot);
  recordFlow('event_ore',10);
  return {asset:SYSTEMS[f.system].ore,quantity:10};
 }
 function map(id){
  const now=Date.now(),counts=db.prepare(`SELECT f.system,COUNT(*) pilots,SUM(CASE WHEN b.status='active' THEN 1 ELSE 0 END) fights
   FROM world_flight_pilots f JOIN world_visits v ON v.pilot=f.pilot JOIN pilots p ON p.id=f.pilot JOIN accounts a ON a.id=p.account_id
   LEFT JOIN world_npc_patrols b ON b.pilot=f.pilot WHERE v.seen>=? AND a.suspended=0 GROUP BY f.system`).all(now-300000);
  const orders=db.prepare("SELECT location,COUNT(*) n FROM world_market_orders WHERE status='open' GROUP BY location").all();
  return {now,systems:stations.map(name=>{
   const s=SYSTEMS[name],activity=counts.find(r=>r.system===name);
   return {name,links:s.links.filter(k=>stations.includes(k)),ore:s.ore,sec:s.sec,...local(id,name,now),
    pilots:activity?.pilots||0,fights:activity?.fights||0,orders:orders.find(r=>r.location===name)?.n||0};
  })};
 }
 return {local,map,recover};
}
function openCommunity(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS world_grades(pilot TEXT,kind TEXT,grade INTEGER,PRIMARY KEY(pilot,kind));
 CREATE TABLE IF NOT EXISTS world_facilities(corp TEXT REFERENCES world_corps(id) ON DELETE CASCADE,kind TEXT,asset TEXT,units INTEGER,PRIMARY KEY(corp,kind,asset));
 CREATE TABLE IF NOT EXISTS world_public_pilots(pilot TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS world_crystals(pilot TEXT PRIMARY KEY,cores INTEGER DEFAULT 0,grade INTEGER DEFAULT 0,dry INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS world_arrays(corp TEXT REFERENCES world_corps(id) ON DELETE CASCADE,asset TEXT,units INTEGER NOT NULL,PRIMARY KEY(corp,asset));
 CREATE INDEX IF NOT EXISTS world_rankings ON world_career_totals(track,total DESC,pilot);
 `);
 const recipe={Tritanium:10000,Pyerite:2500,Mexallon:500};
 const facilities={shipyard:{Tritanium:20000,Pyerite:5000,Mexallon:2000},laboratory:{Tritanium:5000,Pyerite:3000,Mexallon:3000},warehouse:{Tritanium:5000,Pyerite:1500,Mexallon:250}};
 const kinds=['weapons','shields','drones','industry'];
 const grades=db.prepare('SELECT kind,grade FROM world_grades WHERE pilot=?');
 const facility=db.prepare('SELECT asset,units FROM world_facilities WHERE corp=? AND kind=?');
 const totals=db.prepare('SELECT asset,units FROM world_arrays WHERE corp=?');
 const member=db.prepare('SELECT corp_id FROM world_members WHERE pilot_id=?');
 const gear=db.prepare('SELECT cores,grade,dry FROM world_crystals WHERE pilot=?');
 const published=db.prepare('SELECT 1 FROM world_public_pilots WHERE pilot=?');
 function project(pilot,kind='array'){
  const needs=kind==='array'?recipe:facilities[kind];
  const corp=member.get(pilot)?.corp_id;if(!corp)return null;
  const stock=Object.fromEntries((kind==='array'?totals.all(corp):facility.all(corp,kind)).map(x=>[x.asset,x.units]));
  const complete=Object.keys(needs).every(k=>stock[k]===needs[k]);
  return {corp,kind,recipe:needs,stock,complete};
 }
 function loot(pilot){
  const drop=(gear.get(pilot)?.dry||0)>=9||crypto.randomInt(10)===0;
  db.prepare('INSERT INTO world_crystals(pilot,cores,dry) VALUES(?,?,?) ON CONFLICT(pilot) DO UPDATE SET cores=cores+excluded.cores,dry=CASE WHEN excluded.cores=1 THEN 0 ELSE dry+1 END').run(pilot,+drop,+!drop);
 }
 function bonus(pilot){
  return (project(pilot)?.complete?5:0)+(gear.get(pilot)?.grade||0)*2;
 }
 function state(pilot){
  return {grades:Object.fromEntries(grades.all(pilot).map(r=>[r.kind,r.grade])),facilities:Object.keys(facilities).map(k=>project(pilot,k)).filter(Boolean),published:!!published.get(pilot),project:project(pilot),gear:gear.get(pilot)||{cores:0,grade:0,dry:0}};
 }
 function leaders(track){
  if(typeof track!=='string'||!Object.hasOwn(disciplines,track))throw Error('Unknown career');
  return db.prepare(`SELECT p.name,c.total,r.title,r.specialty,
    (SELECT json_group_object(track,total) FROM world_career_totals WHERE pilot=c.pilot) AS stats
    FROM world_career_totals c
   JOIN world_public_pilots u ON u.pilot=c.pilot JOIN pilots p ON p.id=c.pilot
   JOIN accounts a ON a.id=p.account_id LEFT JOIN world_profiles r ON r.pilot=p.id
   WHERE c.track=? AND a.suspended=0 AND c.total>0 ORDER BY c.total DESC,c.pilot LIMIT 25`).all(track).map(x=>({...x,stats:JSON.parse(x.stats)}));
 }
 function act(p,a){
  if(a.action==='profile-visibility'){
   if(typeof a.publish!=='boolean')throw Error('Choose visibility');
   db.prepare(a.publish?'INSERT OR IGNORE INTO world_public_pilots VALUES(?)':'DELETE FROM world_public_pilots WHERE pilot=?').run(p.id);
   return {published:a.publish};
  }
  if(!db.prepare('SELECT 1 FROM world_flight_pilots WHERE pilot=? AND docked=1 AND arrival_at=0 AND system=?').get(p.id,p.station))throw Error('Dock at the station first');
  if(a.action==='upgrade-grade'){
   const grade=grades.all(p.id).find(x=>x.kind===a.kind)?.grade||0;
   if(!kinds.includes(a.kind)||a.grade!==grade||grade>=3||!db.prepare('UPDATE world_crystals SET cores=cores-? WHERE pilot=? AND cores>=?').run(2**grade,p.id,2**grade).changes)throw Error('Check grade and salvage cores');
   db.prepare('INSERT INTO world_grades VALUES(?,?,?) ON CONFLICT DO UPDATE SET grade=excluded.grade').run(p.id,a.kind,grade+1);
   return {grade:grade+1};
  }
  if(a.action==='upgrade-crystal'){
   const g=gear.get(p.id);
   if(!g||g.grade!==a.grade||g.grade>=3||g.cores<2**g.grade)throw Error('Check crystal grade and core count');
   db.prepare('UPDATE world_crystals SET grade=grade+1,cores=cores-? WHERE pilot=?').run(2**g.grade,p.id);
   return {grade:g.grade+1};
  }
  const kind=a.kind??'array';
  if(kind!=='array'&&(typeof kind!=='string'||!Object.hasOwn(facilities,kind)))throw Error('Unknown structure');
  const x=project(p.id,kind);
  if(!x||x.corp!==a.corporation||p.station!=='Jita'||typeof a.asset!=='string'||!Object.hasOwn(x.recipe,a.asset))throw Error('Check corporation and Jita project');
  if(!Number.isSafeInteger(a.quantity)||a.quantity<1||a.quantity>x.recipe[a.asset]-(x.stock[a.asset]||0))throw Error('Check construction requirements');
  if(!db.prepare('UPDATE world_ledger_balances SET amount=amount-? WHERE owner=? AND asset=? AND location=? AND amount>=?').run(a.quantity,p.id,a.asset,p.station,a.quantity).changes)throw Error('Insufficient station stock');
  if(kind!=='array')db.prepare('INSERT INTO world_facilities VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET units=units+excluded.units').run(x.corp,kind,a.asset,a.quantity);
  else db.prepare('INSERT INTO world_arrays VALUES(?,?,?) ON CONFLICT DO UPDATE SET units=units+excluded.units').run(x.corp,a.asset,a.quantity);
  return project(p.id,kind);
 }
 function perks(id){
  const g=Object.fromEntries(grades.all(id).map(x=>[x.kind,x.grade]));
  return {weapons:g.weapons||0,shields:g.shields||0,drones:g.drones||0,industry:g.industry||0,
   shipyard:!!project(id,'shipyard')?.complete,laboratory:!!project(id,'laboratory')?.complete};
 }
 return {loot,state,act,leaders,bonus,perks,project};
}
function openPilotLife(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS world_profiles(pilot TEXT PRIMARY KEY,title TEXT,specialty TEXT,points INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS world_objectives(kind TEXT,period INTEGER,pilot TEXT,progress INTEGER NOT NULL,PRIMARY KEY(kind,period,pilot));
 CREATE TABLE IF NOT EXISTS world_visits(pilot TEXT PRIMARY KEY,seen INTEGER,wallet INTEGER,report TEXT);
 CREATE INDEX IF NOT EXISTS world_recent_visits ON world_visits(seen,pilot);
 `);
 const profile=db.prepare('SELECT * FROM world_profiles WHERE pilot=?');
 const advance=db.prepare('INSERT INTO world_objectives VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET progress=progress+excluded.progress RETURNING progress');
 const current=db.prepare('SELECT progress FROM world_objectives WHERE kind=? AND period=? AND pilot=?');
 const community=db.prepare('SELECT COALESCE(SUM(progress),0) AS total,COUNT(*) AS pilots FROM world_objectives WHERE kind=? AND period=?');
 const reward=db.prepare('INSERT INTO world_profiles(pilot,points) VALUES(?,?) ON CONFLICT(pilot) DO UPDATE SET points=points+excluded.points');
 function progress(pilot,track,amount){
  const active=windows(Date.now());
  if(profile.get(pilot)?.specialty===track){
   const first=db.prepare("INSERT OR IGNORE INTO world_objectives VALUES('Practice',?,?,1)").run(active[0].period,pilot);
   if(first.changes)reward.run(pilot,5);
  }
  for(const w of active){
   if(w.track!==track)continue;
   const {kind,period,target,points}=w;
   const n=advance.get(kind,period,pilot,amount).progress;
   if(kind==='Universe'){
    const total=community.get(kind,period).total;
    // Pay every contributor at the threshold, and later newcomers once.
    if(total>=target&&total-amount<target){
     db.prepare('INSERT INTO world_profiles(pilot,points) SELECT pilot,? FROM world_objectives WHERE kind=? AND period=? ON CONFLICT(pilot) DO UPDATE SET points=points+excluded.points').run(points,kind,period);
    }else if(total>=target&&n===amount)reward.run(pilot,points);
   }else if(n>=target&&n-amount<target)reward.run(pilot,points);
  }
 }
 function ranks(totals){
  return Object.entries(disciplines).flatMap(([track,[goals]])=>goals.flatMap((goal,i)=>totals[track]>=goal?[track+':'+i]:[]));
 }
 function save(pilot,a,totals){
  const earned=ranks(totals);
  if(a.title!==null&&!earned.includes(a.title))throw Error('Earn this title first');
  if(a.specialty!==null&&(typeof a.specialty!=='string'||!earned.includes(a.specialty+':0')))throw Error('Earn the first career rank to specialise');
  db.prepare('INSERT INTO world_profiles(pilot,title,specialty) VALUES(?,?,?) ON CONFLICT(pilot) DO UPDATE SET title=excluded.title,specialty=excluded.specialty').run(pilot,a.title,a.specialty);
  return {saved:true};
 }
 function state(pilot,totals,now){
  const p=profile.get(pilot),earned=ranks(totals);
  const objectives=windows(now).map(w=>{
   const personal=current.get(w.kind,w.period,pilot)?.progress||0;
   const group=w.kind==='Universe'?community.get(w.kind,w.period):{total:personal};
   return {...w,...group,personal};
  });
  const renown=earned.length*20+(p?.points||0);
  return {practised:!!current.get("Practice",objectives[0].period,pilot),title:p?.title||null,specialty:p?.specialty||null,earned,renown,objectives};
 }
 function visit(v){
  const prior=db.prepare('SELECT * FROM world_visits WHERE pilot=?').get(v.pilot);
  let report=prior?.report?JSON.parse(prior.report):null;
  if(prior&&v.now-prior.seen>=300000){
   const fills=db.prepare("SELECT COUNT(*) fills,COALESCE(SUM(CASE WHEN side='sell' THEN quantity*price-tax ELSE 0 END),0) proceeds FROM world_npc_fills WHERE owner=? AND filled_at>? AND filled_at<=?").get(v.pilot,prior.seen,v.now);
   const finished=x=>x&&x.readyAt>prior.seen&&x.readyAt<=v.now;
   report={from:prior.seen,to:v.now,net:v.wallet-prior.wallet,...fills,
    jobs:v.flight.industry.jobs.filter(finished).length,
    skills:[v.flight.skills.training,...v.flight.skills.queue].filter(finished).length};
  }
  db.prepare('INSERT OR REPLACE INTO world_visits VALUES(?,?,?,?)').run(v.pilot,v.now,v.wallet,report?JSON.stringify(report):null);
  return report;
 }
 function surge(now=Date.now()){
  const w=windows(now)[2];
  return community.get(w.kind,w.period).total>=w.target;
 }
 return {progress,save,state,visit,surge};
}
// Credit settled outcomes inside the same transaction as their receipts.
function openCareers(db,recordProgress){
 db.exec('CREATE TABLE IF NOT EXISTS world_career_totals(pilot TEXT NOT NULL,track TEXT NOT NULL,total INTEGER NOT NULL,PRIMARY KEY(pilot,track))');
 const life=openPilotLife(db),community=openCommunity(db);let importing=true;
 const insert=db.prepare('INSERT INTO world_career_totals VALUES(?,?,?) ON CONFLICT(pilot,track) DO UPDATE SET total=total+excluded.total');
 const add={run(pilot,track,n){
  insert.run(pilot,track,n);
  if(!importing){life.progress(pilot,track,n);recordProgress(pilot,track);}
 }};
 const rows=db.prepare('SELECT track,total FROM world_career_totals WHERE pilot=?');
 function credit(pilot,action,result){
  switch(action){
   case 'claim-mining': if(result.yield>0)add.run(pilot,'mining',result.yield);break;
   case 'npc-sell': if(result.value>0)add.run(pilot,'trade',result.value);break;
   case 'deliver-job': if(result.industryResult)add.run(pilot,'industry',1);break;
   case 'deliver-ready-jobs': {
    const count=result.industryResult?.delivered?.length;
    if(count)add.run(pilot,'industry',count);
    break;
   }
   case 'claim-exploration': if(result.explorationResult?.quantity>0)add.run(pilot,'exploration',1);break;
   case 'claim-mission': if(result.missionResult?.status==='claimed')add.run(pilot,'missions',1);break;
  }
 }
 function victory(pilot){add.run(pilot,'combat',1);if(!importing)community.loot(pilot);}
 function backfill(){
  db.exec('SAVEPOINT career_history');
  try{
   db.exec('CREATE TABLE IF NOT EXISTS world_career_migrations(version INTEGER PRIMARY KEY)');
   if(db.prepare('INSERT OR IGNORE INTO world_career_migrations VALUES(1)').run().changes){
    for(const row of db.prepare("SELECT pilot,result FROM world_economy_mining_receipts WHERE action='claim-mining'").iterate())
     credit(row.pilot,'claim-mining',JSON.parse(row.result));
    // Legacy group receipts identify the finishing pilot only.
    const history=db.prepare("SELECT pilot,json_extract(request,'$[0]') AS kind,result FROM world_flight_receipts WHERE json_extract(request,'$[0]') IN ('npc-sell','claim-mission','claim-exploration','deliver-job','deliver-ready-jobs','fire-patrol','drone-strike')");
    for(const row of history.iterate()){
     const result=JSON.parse(row.result);
     if(result.combatResult?.victory)victory(row.pilot);
     else credit(row.pilot,row.kind,result);
    }
   }
   db.exec('RELEASE career_history');importing=false;
  }catch(error){db.exec('ROLLBACK TO career_history; RELEASE career_history');throw error;}
 }
 return {community,life,credit,victory,backfill,state:pilot=>Object.fromEntries(rows.all(pilot).map(r=>[r.track,r.total]))};
}
function open(db){
 const active=db.prepare('SELECT 1 FROM pilots p JOIN accounts a ON a.id=p.account_id WHERE p.id=? AND a.suspended=0');
 // Ensure social schema exists in standalone economy self-tests as well as the gateway.
 if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='world_corps'").get())require('./shared-world').open(db);
 const treasury=require('./shared-treasury').open(db);
 const market=MARKET.open(db,{eligible:id=>!!active.get(id),saleTax:treasury.sale});
 db.exec(`CREATE TABLE IF NOT EXISTS world_economy_pilots(id TEXT PRIMARY KEY REFERENCES world_ledger_accounts(id),station TEXT NOT NULL,cycle_ready INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS world_economy_mining_receipts(id TEXT PRIMARY KEY,pilot TEXT NOT NULL,action TEXT NOT NULL,result TEXT NOT NULL);`);
 if(!db.prepare('PRAGMA table_info(world_economy_pilots)').all().some(c=>c.name==='cycle_quantity'))db.exec('ALTER TABLE world_economy_pilots ADD COLUMN cycle_quantity INTEGER NOT NULL DEFAULT 100 CHECK(cycle_quantity BETWEEN 1 AND 10000)');
 const expansion=require('./shared-frontier');
 const bonus=id=>{
  const a=frontier.perks(id),b=development.perks(id);
  return {laser:a.laser+b.laser,barrier:a.barrier+b.barrier,forge:a.forge+b.forge};
 };
 const careers=openCareers(db,(id,track)=>frontier.progress(id,track)),regions=openRegions(db);
 const flight=require('./shared-flight').open(db,careers.victory,id=>careers.community.bonus(id)+bonus(id).laser+(careers.life.surge()?10:0),id=>({...careers.community.perks(id),...bonus(id)}),regions);
 const services=require('./shared-settlements'),settlements=services.open(db);
 const frontier=expansion.open(db);
 careers.backfill();
 const commerce=require('./shared-commerce').open(db,{saleTax:treasury.sale,surge:careers.life.surge,deliveryRoom:flight.deliveryRoom});

 if(!db.prepare('PRAGMA table_info(world_economy_pilots)').all().some(c=>c.name==='cycle_target'))
  db.exec('ALTER TABLE world_economy_pilots ADD COLUMN cycle_target TEXT');
 const fleets=require('./shared-fleets').open(db,flight,CYCLE);
 const extension=require('./shared-development'),development=extension.open(db,flight,commerce,careers);
 const abyssal=require('./shared-abyssal').open(db);
 const isShared=id=>!!db.prepare('SELECT 1 FROM world_economy_pilots WHERE id=?').get(id);
 function init(id){ // invoked inside account creation transaction
  db.prepare("INSERT INTO world_ledger_accounts VALUES(?,'pilot')").run(id);
  db.prepare('INSERT INTO world_economy_pilots(id,station) VALUES(?,?)').run(id,STATION);
  db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?)').run(id,'ISK','global',START_ISK);
  db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?)').run(id,ORE,STATION,YIELD);
  flight.init(id,STATION);
 }
 function owned(account,a){const p=db.prepare('SELECT p.id,p.name,p.slot,e.station,e.cycle_ready,e.cycle_quantity,e.cycle_target FROM pilots p JOIN accounts u ON u.id=p.account_id JOIN world_economy_pilots e ON e.id=p.id WHERE p.account_id=? AND p.id=? AND u.suspended=0').get(account,typeof a.pilot==='string'?a.pilot:'');if(!p)throw Error('Active shared-world pilot required');return p;}
 function pilots(account){return db.prepare('SELECT p.id,p.name,p.slot,e.station FROM pilots p JOIN world_economy_pilots e ON e.id=p.id WHERE p.account_id=? ORDER BY p.slot').all(account);}
 function request(p,a){if(typeof a.requestId!=='string'||!/^[A-Za-z0-9_-]{16,64}$/.test(a.requestId))throw Error('Invalid request ID');return crypto.createHash('sha256').update(p.id+':'+a.requestId).digest('hex');}
 function view(p,a){const item=typeof a.item==='string'&&Object.hasOwn(require('./game').MARKET_DIRECTORY,a.item)?a.item:ORE;
 const orders=db.prepare(`SELECT o.id,o.side,o.asset,o.price,o.remaining,p.name,o.owner=? AS mine FROM world_market_orders o JOIN pilots p ON p.id=o.owner JOIN accounts u ON u.id=p.account_id WHERE o.location=? AND o.asset=? AND o.status='open' AND u.suspended=0 ORDER BY o.side,CASE WHEN o.side='buy' THEN -o.price ELSE o.price END,o.priority LIMIT 48`).all(p.id,p.station,item);
 const mine=db.prepare("SELECT id,side,asset,price,remaining,location,EXISTS(SELECT 1 FROM world_npc_routes WHERE player_order=world_market_orders.id) AS standingNpc FROM world_market_orders WHERE owner=? AND status='open' ORDER BY id LIMIT 16").all(p.id);
 const plan=flight.miningPlan(p.id);
 const snapshot={pilot:p.id,careers:careers.state(p.id),name:p.name,station:p.station,item,wallet:market.balance(p.id,'ISK','global'),inventory:db.prepare("SELECT asset,amount FROM world_ledger_balances WHERE owner=? AND location=? AND amount>0 ORDER BY asset").all(p.id,p.station),orders,mine,npcFills:db.prepare('SELECT * FROM world_npc_fills WHERE owner=? ORDER BY filled_at DESC LIMIT 10').all(p.id),commerce:commerce.state(p,item),fleets:fleets.state(p.id),treasury:treasury.state(p.id),flight:flight.state(p.id),readyAt:p.cycle_ready,miningTarget:p.cycle_target,now:Date.now(),cycleMs:CYCLE,yield:p.cycle_ready?p.cycle_quantity:plan.quantity,miningPlan:plan,gasBatches:require('./gas-sites').batches,refinable:Object.keys(require('./game').REFINE).filter(k=>require('./game').MARKET_DIRECTORY[k]?.path?.[1]&&['Ore','Ice'].includes(require('./game').MARKET_DIRECTORY[k]?.path?.[1])).concat(Object.keys(require('./gas-sites').batches))};
 snapshot.life=careers.life.state(p.id,snapshot.careers,snapshot.now);
 snapshot.region=regions.local(p.id,snapshot.flight.system,snapshot.now);
 snapshot.development=development.state(p.id,snapshot.flight.system);
 snapshot.settlements=settlements.state(p.id);
 snapshot.frontier=frontier.state(p.id,snapshot.now);
 snapshot.abyssal=abyssal.state(p.id);
 snapshot.community=careers.community.state(p.id);
 snapshot.life.report=careers.life.visit(snapshot);
 return snapshot;
 }

 db.exec("CREATE INDEX IF NOT EXISTS world_open_owner ON world_market_orders(owner,id) WHERE status='open'");
 const priceWindow=db.prepare(`SELECT asset,station,npc,
  SUM(CASE WHEN day>=?1 AND day<?2 THEN value ELSE 0 END) pv,
  SUM(CASE WHEN day>=?1 AND day<?2 THEN volume ELSE 0 END) pq,
  SUM(CASE WHEN day>=?3 AND day<?4 THEN value ELSE 0 END) cv,
  SUM(CASE WHEN day>=?3 AND day<?4 THEN volume ELSE 0 END) cq
  FROM world_market_history WHERE asset IN ('Veldspar','Scordite','Tritanium','Pyerite','Mexallon')
  AND day>=?5 AND day<?6 GROUP BY asset,station,npc`);
 const supplyHistory=db.prepare('SELECT s.day,s.isk,COALESCE(f.npc_market_issued,0) npc_market_issued,COALESCE(f.npc_market_removed,0) npc_market_removed,COALESCE(f.patrol_bounties,0) patrol_bounties,COALESCE(f.mission_rewards,0) mission_rewards,COALESCE(f.boss_cores,0) boss_cores,COALESCE(f.event_ore,0) event_ore,COALESCE(f.construction_isk,0) construction_isk,COALESCE(f.insurance_premiums,0) insurance_premiums,COALESCE(f.insurance_payouts,0) insurance_payouts,COALESCE(f.clone_isk,0) clone_isk,COALESCE(f.repair_isk,0) repair_isk,COALESCE(f.abyssal_isk,0) abyssal_isk FROM world_economic_supply s LEFT JOIN world_economic_flows f USING(day) WHERE s.day>=? ORDER BY s.day');
 const flows=db.prepare('SELECT COALESCE(SUM(npc_market_issued),0) npc_market_issued,COALESCE(SUM(npc_market_removed),0) npc_market_removed,COALESCE(SUM(patrol_bounties),0) patrol_bounties,COALESCE(SUM(mission_rewards),0) mission_rewards,COALESCE(SUM(boss_cores),0) boss_cores,COALESCE(SUM(event_ore),0) event_ore,COALESCE(SUM(construction_isk),0) construction_isk,COALESCE(SUM(insurance_premiums),0) insurance_premiums,COALESCE(SUM(insurance_payouts),0) insurance_payouts,COALESCE(SUM(clone_isk),0) clone_isk,COALESCE(SUM(repair_isk),0) repair_isk,COALESCE(SUM(abyssal_isk),0) abyssal_isk FROM world_economic_flows WHERE day BETWEEN ? AND ?');
 let pulse;
 function economyPulse(){
  const now=Date.now(),day=Math.floor(now/86400000);
  if(pulse?.day===day)return pulse;
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  const trend=days=>{
   const groups=[new Map(),new Map()];
   for(const r of priceWindow.all(day-2*days,day-days,day-days,day,day-2*days,day)){
    if(!(r.pq>0&&r.cq>0&&r.pv>0&&r.cv>0))continue;
    const group=groups[r.npc],values=group.get(r.asset)||[];
    values.push(Math.log((r.cv/r.cq)/(r.pv/r.pq)));
    group.set(r.asset,values);
   }
   return groups.map(group=>{
    const changes=[...group.values()].map(mean);
    return {materials:changes.length,percent:changes.length>=3?Math.round(Math.expm1(mean(changes))*1000)/10:null};
   });
  };
  const current=commerce.metrics(now);
  const baseline=days=>db.prepare('SELECT day,isk FROM world_economic_supply WHERE day<=? ORDER BY day DESC LIMIT 1').get(day-days);
  const compare=days=>{const old=baseline(days);return old?.isk>0?{days:day-old.day,percent:Math.round((current.isk/old.isk-1)*1000)/10}:null;};
  const dailyFlows=flows.get(day-29,day),history=supplyHistory.all(day-89);
  return pulse={day,series:trend(7),longSeries:[trend(30),trend(90)],supply:{isk:current.isk,change30:compare(30),change90:compare(90),samples:history.length,history},flows:dailyFlows};
 }
 function act(account,a){const p=owned(account,a);if(a.action==='economy-pulse')return economyPulse();if(a.action==='view')return view(p,a);if(a.action==='social-hub')return development.social(p.id);if(a.action==='live-boss')return settlements.battle(p.id,Date.now(),a.tier);if(a.action==='universe-map'){
  const data=regions.map(p.id),areas=new Map();
  for(const system of data.systems){
   if(!areas.has(system.region))areas.set(system.region,frontier.territory(system.name,data.now));
   const area=areas.get(system.region);
   system.controller=area.holder?area.list[0].ticker:null;
  }
  return data;
 }if(a.action==='career-board')return careers.community.leaders(a.track);if(a.action==='regional-book')return commerce.regional(p,a.item,a.region);if(a.action==='npc-board')return commerce.board(p);if(a.action==='fit-preview')return flight.fitPreview(p.id,a.ship,a.asset);if(a.action==='fit-bundle-quote')return flight.fitBundleQuote(p.id,a.hull);if(a.action==='refine-quote')return flight.refineQuote(p.id,a.asset,a.quantity);if(a.action==='invention-quote')return flight.inventQuote(p.id,a);if(a.action==='copy-quote')return flight.copyQuote(p.id,a.asset,a.quantity);if(a.action==='industry-quote'){
   const q=flight.industryQuote(p.id,a.asset,a.quantity,a.copy);
   q.plan.sourcing=commerce.sourceCosts(p,q.plan.sources);
   return q;
  }if(a.action==='research-quote')return flight.researchQuote(p.id,a.asset,a.kind);if(a.action==='yield-compare')return flight.yieldCompare(p.id);const rid=request(p,a);
  if(require('./shared-fleets').actions.includes(a.action)){
   db.exec('BEGIN IMMEDIATE');try{const req=JSON.stringify([a.action,a.fleet??null,a.name??null,a.target??null,a.plan??null,a.ship??null,a.system??null,...(a.action==='fleet-haul-plan'?[a.asset,a.quantity,...(a.stops?.length?[a.stops]:[]),...(a.assets===undefined?[]:[{assets:a.assets}]),...(a.quantities===undefined?[]:[{quantities:a.quantities}])]:[])]);const old=db.prepare('SELECT request,result FROM world_flight_receipts WHERE id=?').get(rid);if(old){if(old.request!==req)throw Error('Receipt conflict');db.exec('COMMIT');return {...JSON.parse(old.result),replayed:true};}if(db.prepare('SELECT 1 FROM world_market_receipts WHERE id=?').get(rid)||db.prepare('SELECT 1 FROM world_economy_mining_receipts WHERE id=?').get(rid))throw Error('Receipt conflict');const result=fleets.act(p,a);db.prepare('INSERT INTO world_flight_receipts VALUES(?,?,?,?)').run(rid,p.id,req,JSON.stringify(result));db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}
  }
  const extraAction=extension.actions.includes(a.action);
  const serviceAction=services.actions.includes(a.action);
  const frontierAction=expansion.actions.includes(a.action);
 const abyssalAction=abyssal.actions.includes(a.action);
  const communityAction=['profile-visibility','upgrade-crystal','upgrade-grade','build-array'].includes(a.action);
  if(abyssalAction||extraAction||serviceAction||frontierAction||communityAction||['corp-store','corp-retrieve','post-contract','deliver-contract','fill-contract','cancel-contract','save-profile','npc-buy','npc-sell','trade-offer','trade-accept','trade-cancel','trade-decline','ship-transfer-offer','ship-transfer-accept','ship-transfer-cancel','ship-transfer-decline','corp-deposit','corp-withdraw','corp-tax'].includes(a.action)){
   db.exec('BEGIN IMMEDIATE');try{const req=JSON.stringify([a.action,a.asset??null,a.quantity??null,a.quote??null,a.target??null,a.giveAsset??null,a.giveQty??null,a.wantAsset??null,a.wantQty??null,a.trade??null,...(extraAction?[a.kind,a.station,a.fleet,a.corporation,a.grade,a.budget,typeof a.message==='string'?crypto.createHash('sha256').update(a.message).digest('hex'):null]:[]),...(a.action==='raid-turn'&&a.tier?[a.tier]:[]),...(serviceAction?[a.kind,a.station,a.period,a.ship,a.corporation,a.grade]:[]),...(frontierAction?[a.kind,a.station,a.period,a.destination]:[]),...(a.action==='post-contract'&&a.kind!=null?[a.kind,a.destination??null]:[]),...(communityAction?[a.publish,a.grade,a.corporation,a.kind??null]:[]),...(a.action==='save-profile'?[a.title,a.specialty]:[]),...(a.action.startsWith('corp-')?[a.corporation??null,a.rate??null]:[]),...(abyssalAction?[a.tier??null]:[])]);
    const old=db.prepare('SELECT request,result FROM world_flight_receipts WHERE id=?').get(rid);if(old){if(old.request!==req)throw Error('Receipt conflict');db.exec('COMMIT');return {...JSON.parse(old.result),replayed:true};}
    if(db.prepare('SELECT 1 FROM world_market_receipts WHERE id=?').get(rid)||db.prepare('SELECT 1 FROM world_economy_mining_receipts WHERE id=?').get(rid))throw Error('Receipt conflict');
    if(['corp-store','corp-retrieve'].includes(a.action)&&!careers.community.project(p.id,'warehouse')?.complete)throw Error('Build a warehouse first');
    if(a.action==='factory-queue'&&development.state(p.id,p.station).chain?.status==='active')throw Error('Stop the active production chain first');
    const result=abyssalAction?abyssal.act(p,a,rid):extraAction?development.act(p,a,rid):serviceAction?settlements.act(p,a):frontierAction?frontier.act(p,a,rid,flight):communityAction?careers.community.act(p,a):a.action==='save-profile'?careers.life.save(p.id,a,careers.state(p.id)):a.action.startsWith('corp-')?treasury.act(p,a,rid):commerce.act(p,a,rid);careers.credit(p.id,a.action,result);db.prepare('INSERT INTO world_flight_receipts VALUES(?,?,?,?)').run(rid,p.id,req,JSON.stringify(result));db.exec('COMMIT');return result;
   }catch(e){db.exec('ROLLBACK');throw e;}
  }
  const flightActions=['start-invasion','recover-discovery','undock','dock','jump','upgrade-venture','buy-ship','assemble-ship','repackage-ship','select-ship','insure-ship','set-autopilot','cancel-autopilot','activate-clone','renew-insurance','pvp-challenge','pvp-accept','pvp-decline','pvp-fire','exploration-combat-warp','exploration-combat-enter','exploration-combat-cancel','arrive','load','unload','buy-module','buy-loadout','fit-module','unfit-module','train-skill','claim-skill','claim-ready-skills','cancel-skill','queue-skill','clear-training-queue','refine-ore','buy-drone','load-drone','unload-drone','recall-drone','deploy-drone','launch-wing','secure-wing','collect-wing','abort-wing','queue-wing','cancel-queued-wing','buy-blueprint','install-job','transfer-original','transfer-copy','install-copy','install-invention','install-research','deliver-job','deliver-ready-jobs','cancel-job','load-ammo','unload-ammo','practice-fire','set-auto-reload','start-patrol','start-risk-patrol','support-patrol','ewar-patrol','convert-signal','fire-patrol','drone-strike','retreat-patrol','repair-ship','loot-wreck','redeem-loyalty','deliver-mission','request-mission','accept-mission','decline-mission','abandon-mission','claim-mission','expire-mission','hack-exploration','start-exploration','recover-exploration','claim-exploration','cancel-exploration','bookmark-exploration','remove-exploration-bookmark','move-exploration-probes','scan-probes'];
  if(flightActions.includes(a.action)){
   db.exec('BEGIN IMMEDIATE');try{const fields=[a.action,a.system??null,a.asset??null,a.quantity??null,a.hold??null];if(['start-invasion','recover-discovery'].includes(a.action))fields.push(a.ship,a.period);if(['buy-ship','select-ship','repackage-ship','insure-ship'].includes(a.action))fields.push(a.hull??null,a.ship??null);if(['set-autopilot'].includes(a.action))fields.push(a.destination??null,a.avoid??null);if(['activate-clone'].includes(a.action))fields.push(a.station??null);if(['renew-insurance'].includes(a.action))fields.push(a.ship??null);if(['pvp-challenge','pvp-accept','pvp-decline','pvp-fire'].includes(a.action))fields.push(a.target??null,a.ship??null);if(['exploration-combat-warp','exploration-combat-enter','exploration-combat-cancel'].includes(a.action))fields.push(a.target??null,a.ship??null);if(['buy-module','buy-loadout','fit-module','unfit-module','train-skill','claim-skill','claim-ready-skills','cancel-skill','queue-skill','clear-training-queue'].includes(a.action))fields.push(a.price??null,a.slot??null,a.position??null,a.skill??null,a.ship??null);if(a.action==='buy-loadout')fields.push(a.hull??null,a.quote??null);if(a.action==='claim-ready-skills')fields.push(a.readyAt??null);if(a.action==='refine-ore')fields.push(a.quote??null);if(['buy-drone','load-drone','unload-drone','recall-drone','deploy-drone'].includes(a.action))fields.push(a.price??null,a.ship??null);if(['buy-blueprint','install-job','transfer-original','transfer-copy','install-copy','install-invention','install-research','deliver-job','deliver-ready-jobs','cancel-job'].includes(a.action))fields.push(a.price??null,a.quote??null,a.job??null);if(a.action.endsWith('-wing'))fields.push(a.ship,a.target,a.flight);if(a.action==='launch-wing'&&a.targets!=null)fields.push(a.targets);if(a.action==='launch-wing')fields.push(a.cycles??1);if(a.action==='queue-wing')fields.push(a.cycles??1);if(a.action==='cancel-queued-wing')fields.push(a.id??null);if(a.action==='collect-wing'&&a.slot!=null)fields.push(a.slot);if(a.unit!=null&&['recall-drone','deploy-drone'].includes(a.action))fields.push(a.unit);if(a.action==='fire-patrol'&&a.target!==undefined)fields.push(a.target);if(a.action==='convert-signal')fields.push(a.signal);if(a.action==='drone-strike')fields.push(a.unit,a.target);if(a.action==='support-patrol'){fields.push(a.target,a.layer);if(a.unit!=null)fields.push(a.unit);}if(a.action==='transfer-original')fields.push(a.target,a.me,a.te);if(a.action==='transfer-copy')fields.push(a.copy,a.target);if(a.action==='install-invention')fields.push(a.copy,a.decryptor??false);if(a.action==='install-job'&&a.copy!=null)fields.push(a.copy);if(a.action==='deliver-ready-jobs')fields.push(a.jobs);if(a.action==='install-research')fields.push(a.kind??null);if(['load-ammo','unload-ammo','practice-fire'].includes(a.action))fields.push(a.ship??null,a.slot??null,a.position??null,a.weapon??null,a.source??null);if(a.action==='set-auto-reload')fields.push(a.ship??null,a.slot??null,a.position??null,a.weapon??null,a.enabled??null);if(['start-patrol','start-risk-patrol','support-patrol','ewar-patrol','convert-signal','fire-patrol','drone-strike','retreat-patrol','repair-ship'].includes(a.action))fields.push(a.ship??null,a.slot??null,a.position??null,a.weapon??null,a.encounter??null,a.price??null);if(a.action==='loot-wreck')fields.push(a.ship??null,a.wreck??null);if(a.action==='hack-exploration')fields.push(a.attempt,a.turn,a.move);if(a.action.endsWith('-exploration'))fields.push(a.ship??null,a.kind??null,a.signature??null,a.name??null,a.bookmark??null,a.formation??'spread');if(a.action==='remove-exploration-bookmark')fields.push(a.ship??null,a.bookmark??null);if(a.action==='move-exploration-probes')fields.push(a.ship??null,a.x??null,a.y??null);if(a.action==='scan-probes')fields.push(a.ship??null,a.range??null);if(a.action==='redeem-loyalty')fields.push(a.offer,a.price);if(a.action.endsWith('-mission'))fields.push(a.agent??null,a.mission??null);if(a.action==='deliver-mission'&&a.stop!=null)fields.push(a.stop);const req=JSON.stringify(fields);const old=db.prepare('SELECT request,result FROM world_flight_receipts WHERE id=?').get(rid);if(old){if(old.request!==req)throw Error('Receipt conflict');db.exec('COMMIT');return {...JSON.parse(old.result),replayed:true};}
   if(db.prepare('SELECT 1 FROM world_market_receipts WHERE id=?').get(rid)||db.prepare('SELECT 1 FROM world_economy_mining_receipts WHERE id=?').get(rid))throw Error('Receipt conflict');
   fleets.invalidate(p.id);const result=flight.act(p,a);careers.credit(p.id,a.action,result);db.prepare('INSERT INTO world_flight_receipts VALUES(?,?,?,?)').run(rid,p.id,req,JSON.stringify(result));db.exec('COMMIT');return result;
   }catch(e){db.exec('ROLLBACK');throw e;}
  }
  if(db.prepare('SELECT 1 FROM world_flight_receipts WHERE id=?').get(rid))throw Error('Receipt conflict');
  if(a.action==='start-mining'||a.action==='claim-mining'||a.action==='cancel-mining'){
   if(a.target!=null&&(a.action!=='start-mining'||typeof a.target!=='string'))throw Error('Invalid mining target');
   db.exec('BEGIN IMMEDIATE');try{const old=db.prepare('SELECT action,result FROM world_economy_mining_receipts WHERE id=?').get(rid);if(old){if(old.action!==a.action||(JSON.parse(old.result).requestedTarget??null)!==(a.target??null))throw Error('Receipt conflict');db.exec('COMMIT');return {...JSON.parse(old.result),replayed:true};}
    if(db.prepare('SELECT 1 FROM world_market_receipts WHERE id=?').get(rid))throw Error('Receipt conflict');
    fleets.invalidate(p.id);const now=Date.now();let readyAt=p.cycle_ready,quantity=p.cycle_quantity,target=p.cycle_target;if(a.action==='start-mining'){if(readyAt)throw Error('Mining cycle already pending');const plan=flight.planCycle(p,flight.miningPlan(p.id).quantity,a.target);quantity=plan.planned;target=plan.target;readyAt=now+CYCLE;}else if(a.action==='cancel-mining'){if(!readyAt)throw Error('No pending mining cycle');readyAt=0;}else{if(!readyAt||now<readyAt)throw Error('Mining cycle not ready');quantity=flight.mine(p,quantity).quantity;readyAt=0;}
    db.prepare('UPDATE world_economy_pilots SET cycle_ready=?,cycle_quantity=?,cycle_target=? WHERE id=?').run(readyAt,Math.max(1,quantity),readyAt?target:null,p.id);const result={readyAt,target,requestedTarget:a.target??null,yield:a.action==='claim-mining'?quantity:0,plannedYield:readyAt?quantity:0};careers.credit(p.id,a.action,result);db.prepare('INSERT INTO world_economy_mining_receipts VALUES(?,?,?,?)').run(rid,p.id,a.action,JSON.stringify(result));db.exec('COMMIT');return result;
   }catch(e){db.exec('ROLLBACK');throw e;}
  }
  if(db.prepare('SELECT 1 FROM world_economy_mining_receipts WHERE id=?').get(rid))throw Error('Receipt conflict');
  if(['place','take'].includes(a.action)&&!flight.state(p.id,false).docked)throw Error('Dock to trade at a station');
  if(a.action==='place'){
   if(typeof a.item!=='string'||!Object.hasOwn(require('./game').MARKET_DIRECTORY,a.item)||!Number.isSafeInteger(a.quantity)||a.quantity<1||a.quantity>1000000||!Number.isSafeInteger(a.price)||a.price<1||a.price>1000000000)throw Error('Invalid catalog item, quantity or whole ISK price');
   if(!db.prepare('SELECT 1 FROM world_market_receipts WHERE id=?').get(rid)&&(db.prepare("SELECT count(*) n FROM world_market_orders WHERE owner=? AND status='open'").get(p.id).n>=16||db.prepare("SELECT count(*) n FROM world_market_orders WHERE status='open'").get().n>=1024))throw Error('Open order limit reached');
   return market.place(rid,p.id,rid,a.side,a.item,p.station,a.quantity,a.price,a.includeNpc===true||a.standingNpc===true?commerce:null,a.standingNpc===true);
  }
  if(a.action==='take'){
   const o=db.prepare('SELECT o.location FROM world_market_orders o JOIN pilots p ON p.id=o.owner JOIN accounts u ON u.id=p.account_id WHERE o.id=? AND u.suspended=0').get(typeof a.order==='string'?a.order:'');if(!o||o.location!==p.station)throw Error('Order unavailable at this station');return market.take(rid,p.id,a.order,a.quantity,a.price);
  }
  if(a.action==='cancel')return market.cancel(rid,p.id,a.order);
  throw Error('Unknown shared economy action');
 }
 function sweepQueues(catchUp=false){
  settlements.sweep();development.sweep();abyssal.sweep(Date.now());
  const limit=catchUp?20:1;
  for(let i=0;i<limit;i++)if(!frontier.sweep(flight,careers,id=>fleets.invalidate(id),catchUp))break;
 }
 return {isShared,init,pilots,act,sweepQueues,sweepNpc:()=>market.sweep(commerce)};
}
module.exports={open};
