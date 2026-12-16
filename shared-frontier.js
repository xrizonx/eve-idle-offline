'use strict';
const {SYSTEMS}=require('./game');
const {randomInt}=require('node:crypto');
const DAY=86400000,week=t=>Math.floor((t/DAY+3)/7);
const region=system=>SYSTEMS[system]?.reference?.region||'Frontier';
const materials=['Tritanium','Pyerite','Mexallon'];
const prices={outpost:50000,relay:20000,extractor:30000};
const bosses=['The Hollow Crown','Ashen Leviathan','The Rift Shepherd'];
const life=30;
const actions=['construct','attune','enlist','mine-queue','factory-queue','dispatch','stop-queue'];

function open(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS frontier_bases(pilot TEXT,station TEXT,relay INTEGER DEFAULT 0,extractor INTEGER DEFAULT 0,PRIMARY KEY(pilot,station));
 CREATE INDEX IF NOT EXISTS frontier_station ON frontier_bases(station);
 CREATE TABLE IF NOT EXISTS frontier_influence(period INTEGER,region TEXT,corp TEXT REFERENCES world_corps(id) ON DELETE CASCADE,points INTEGER,PRIMARY KEY(period,region,corp));
 CREATE TABLE IF NOT EXISTS frontier_raids(period INTEGER,pilot TEXT,damage INTEGER DEFAULT 0,PRIMARY KEY(period,pilot));
 CREATE TABLE IF NOT EXISTS frontier_relics(pilot TEXT PRIMARY KEY,laser INTEGER DEFAULT 0,forge INTEGER DEFAULT 0,barrier INTEGER DEFAULT 0,chosen TEXT,dry INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS frontier_queue(id TEXT PRIMARY KEY,pilot TEXT,kind TEXT,station TEXT,due INTEGER,payload TEXT,remaining INTEGER,status TEXT);
 CREATE INDEX IF NOT EXISTS frontier_due ON frontier_queue(status,due);
 CREATE INDEX IF NOT EXISTS frontier_owner ON frontier_queue(pilot,status);`);
 const base=db.prepare('SELECT * FROM frontier_bases WHERE pilot=? AND station=?');
 const location=db.prepare('SELECT f.system,f.docked,f.arrival_at,f.active_ship,m.corp_id FROM world_flight_pilots f LEFT JOIN world_members m ON m.pilot_id=f.pilot WHERE f.pilot=?');
 const leaders=db.prepare(`WITH scores AS (
  SELECT COALESCE(t.sender,c.id) corp,SUM(i.points) points
  FROM frontier_influence i JOIN world_corps c ON c.id=i.corp
  LEFT JOIN corp_treaties t ON t.status='allied' AND c.id IN(t.sender,t.recipient)
  WHERE i.period=? AND i.region=? GROUP BY COALESCE(t.sender,c.id))
  SELECT s.corp,s.points,c.ticker||COALESCE(' + '||partner.ticker,'') ticker,t.recipient ally
  FROM scores s JOIN world_corps c ON c.id=s.corp
  LEFT JOIN corp_treaties t ON t.sender=s.corp AND t.status='allied'
  LEFT JOIN world_corps partner ON partner.id=t.recipient
  ORDER BY points DESC,s.corp LIMIT 2`);
 const relic=db.prepare('SELECT * FROM frontier_relics WHERE pilot=?');
 const raid=db.prepare('SELECT COALESCE(SUM(damage),0) total,COUNT(*) pilots,MAX(CASE WHEN pilot=? THEN damage END) mine FROM frontier_raids WHERE period=?');
 const queue=db.prepare("SELECT * FROM frontier_queue WHERE pilot=? AND status='active' ORDER BY due");
 const debit=db.prepare('UPDATE world_ledger_balances SET amount=amount-? WHERE owner=? AND asset=? AND location=? AND amount>=?');
 const credit=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=amount+excluded.amount');
 function spend(id,asset,station,n){
  if(!debit.run(n,id,asset,station,n).changes)throw Error('Insufficient '+asset);
 }
 function territory(system,now){
  const list=leaders.all(week(now),region(system));
  return {region:region(system),list,holder:list[0]?.points>=10&&list[0].points!==(list[1]?.points||0)?list[0].corp:null};
 }
 function perks(id){
  const f=location.get(id),r=relic.get(id);
  const bonus=r?.chosen?r[r.chosen]:0;
  const zone=f.corp_id&&territory(f.system,Date.now());
  const holds=zone?.holder&&[zone.holder,zone.list[0].ally].includes(f.corp_id);
  return {laser:(base.get(id,f.system)?.extractor?5:0)+(holds?3:0)+(r?.chosen==='laser'?bonus:0),
   forge:r?.chosen==='forge'?bonus:0,barrier:r?.chosen==='barrier'?bonus:0};
 }
 function progress(id,track){
  if(!['combat','mining','industry'].includes(track))return;
  const f=location.get(id),now=Date.now(),day=Math.floor(now/DAY);
  if(f.corp_id)db.prepare('INSERT INTO frontier_influence VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET points=points+excluded.points')
   .run(week(now),region(f.system),f.corp_id,track==='combat'?3:1);
  if(track!=='combat')return;
  const r=raid.get(id,day);
  if(r.mine!==null&&r.total<life){
   const damage=Math.min(life-r.total,2+Math.min(3,r.pilots-1));
   db.prepare('UPDATE frontier_raids SET damage=damage+? WHERE pilot=? AND period=?').run(damage,id,day);
   if(r.total+damage===life){
    db.prepare('INSERT INTO world_crystals(pilot,cores) SELECT pilot,2 FROM frontier_raids WHERE period=? AND damage>0 ON CONFLICT(pilot) DO UPDATE SET cores=cores+2').run(day);
    db.prepare('INSERT INTO world_profiles(pilot,points) SELECT pilot,50 FROM frontier_raids WHERE period=? AND damage>0 ON CONFLICT(pilot) DO UPDATE SET points=points+50').run(day);
   }
  }
  db.prepare('INSERT OR IGNORE INTO frontier_relics(pilot) VALUES(?)').run(id);
  const roll=randomInt(100);
  if(roll<20||relic.get(id).dry>=7){
   const key=['laser','forge','barrier'][randomInt(3)],tier=roll<2?6:roll<7?4:2;
   db.prepare('UPDATE frontier_relics SET '+key+'=max('+key+',?),dry=0 WHERE pilot=?').run(tier,id);
  }else db.prepare('UPDATE frontier_relics SET dry=dry+1 WHERE pilot=?').run(id);
 }
 function state(id,now){
  const day=Math.floor(now/DAY),f=location.get(id);
  return {bases:db.prepare('SELECT * FROM frontier_bases WHERE pilot=? ORDER BY station').all(id),prices,materials,
   influence:territory(f.system,now),relic:relic.get(id)||{},boss:{...raid.get(id,day),day,life,name:bosses[day%bosses.length],ends:(day+1)*DAY},
   queue:queue.all(id).map(x=>({...x,payload:JSON.parse(x.payload)})),
   recent:db.prepare("SELECT kind,status,station FROM frontier_queue WHERE pilot=? AND status!='active' ORDER BY due DESC LIMIT 3").all(id)};
 }
 function act(p,a,rid,flight){
  const id=p.id,f=location.get(id),now=Date.now(),station=f.system;
  const local=base.get(id,station);
  if(a.action==='enlist'){
   const day=Math.floor(now/DAY);
   if(a.period!==day||raid.get(id,day).total>=life)throw Error('Raid closed');
   db.prepare('INSERT INTO frontier_raids(period,pilot) VALUES(?,?)').run(day,id);
   return {joined:true};
  }
  if(a.action==='stop-queue'){
   const q=queue.all(id).find(x=>x.id===a.target);
   if(!q)throw Error('Queue already finished');
   if(q.kind==='freight'){
    const data=JSON.parse(q.payload);
    credit.run(id,data.asset,q.station,data.units);
   }
   db.prepare("UPDATE frontier_queue SET status='Cancelled',due=? WHERE id=?").run(now,q.id);
   return {cancelled:true};
  }
  if(a.action==='mine-queue'){
   if(!p.cycle_ready||a.period!==p.cycle_ready||!Number.isInteger(a.quantity)||a.quantity<1||a.quantity>20||queue.all(id).some(x=>x.kind==='mining'))throw Error('Start one mining cycle first and select up to 20 collections');
   enqueue('mining',p.cycle_ready,{ship:f.active_ship},a.quantity);return {queued:true};
  }
  if(!f.docked||f.arrival_at||station!==a.station||!SYSTEMS[station]?.station)throw Error('Dock at the selected station');
  if(a.action==='construct'){
   const k=a.kind;
   if(!['outpost','relay','extractor'].includes(k)||(k==='outpost'?local:!local||local[k]))throw Error('Check station and installed infrastructure');
   spend(id,'ISK','global',prices[k]);
   if(k==='outpost')db.prepare('INSERT INTO frontier_bases(pilot,station) VALUES(?,?)').run(id,station);
   else db.prepare('UPDATE frontier_bases SET '+k+'=1 WHERE pilot=? AND station=?').run(id,station);
   return {installed:k};
  }
  if(a.action==='attune'){
   if(!['forge','laser','barrier'].includes(a.kind)||!relic.get(id)?.[a.kind])throw Error('Recover that modifier first');
   db.prepare('UPDATE frontier_relics SET chosen=? WHERE pilot=?').run(a.kind,id);return {chosen:a.kind};
  }
  if(a.action==='factory-queue'){
   if(queue.all(id).some(x=>x.kind==='factory'))throw Error('Factory queue already active');
   const jobs=flight.state(id).industry.jobs.filter(j=>j.station===station&&j.kind==='manufacture').sort((a,b)=>a.readyAt-b.readyAt);
   if(!jobs.length)throw Error('Install manufacturing jobs first');
   enqueue('factory',jobs[0].readyAt,{jobs:jobs.map(j=>({id:j.id,due:j.readyAt}))},jobs.length);
   return {queued:jobs.length};
  }
  if(a.action!=='dispatch'||!local?.relay||!materials.includes(a.asset)||!Number.isInteger(a.quantity)||a.quantity<1||a.quantity>10000||
   !SYSTEMS[station].links.includes(a.destination)||!SYSTEMS[a.destination]?.station)throw Error('Choose an adjacent station, mineral and 1–10,000 units');
  const loads=queue.all(id).filter(x=>x.kind==='freight');
  if(loads.length>=5)throw Error('Five shipments already queued');
  spend(id,a.asset,station,a.quantity);spend(id,'ISK','global',500);
  enqueue('freight',Math.max(now,...loads.map(x=>x.due))+300000,{asset:a.asset,units:a.quantity,to:a.destination},1);
  return {queued:true};
  function enqueue(kind,due,data,n){
   db.prepare("INSERT INTO frontier_queue VALUES(?,?,?,?,?,?,?,'active')").run(rid,id,kind,station,due,JSON.stringify(data),n);
  }
 }
 function sweep(flight,careers,invalidate,catchUp=false){
  const now=Date.now();
  const due=db.prepare("SELECT q.* FROM frontier_queue q JOIN pilots p ON p.id=q.pilot JOIN accounts a ON a.id=p.account_id WHERE q.status='active' AND q.due<=? AND a.suspended=0 ORDER BY q.due,q.id LIMIT 100").all(now);
  for(const q of due){
   const id=q.pilot,data=JSON.parse(q.payload);
   db.exec('BEGIN IMMEDIATE');
   try{
    const p=db.prepare('SELECT * FROM world_economy_pilots WHERE id=?').get(id),f=location.get(id);
    let next=0;
    if(q.kind==='freight')credit.run(id,data.asset,data.to,data.units);
    if(q.kind==='factory'){
     if(!f.docked||f.system!==q.station)throw Error('Left the factory station');
     const job=data.jobs.shift();
     const result=flight.act(p,{action:'deliver-job',job:job.id});
     careers.credit(id,'deliver-job',result);next=data.jobs[0]?.due||0;
    }
    if(q.kind==='mining'){
     if(p.cycle_ready!==q.due||f.active_ship!==data.ship)throw Error('Mining cycle changed');
     invalidate(id);
     const amount=flight.mine(p,p.cycle_quantity).quantity;
     careers.credit(id,'claim-mining',{yield:amount});
     db.prepare('UPDATE world_economy_pilots SET cycle_ready=0,cycle_target=NULL WHERE id=?').run(id);
     if(q.remaining>1){
      try{
       const plan=flight.planCycle(p,flight.miningPlan(id).quantity,p.cycle_target);
       next=(catchUp?q.due:now)+60000;
       db.prepare('UPDATE world_economy_pilots SET cycle_ready=?,cycle_target=?,cycle_quantity=? WHERE id=?').run(next,plan.target,plan.planned,id);
      }catch(error){q.reason=error.message;}
     }
    }
    db.prepare('UPDATE frontier_queue SET remaining=remaining-1,payload=?,due=?,status=? WHERE id=?').run(JSON.stringify(data),next||now,next?'active':q.reason||'Complete',q.id);
    db.exec('COMMIT');
   }catch(error){
    db.exec('ROLLBACK');
    if(q.kind==='freight')db.prepare('UPDATE frontier_queue SET due=? WHERE id=?').run(now+60000,q.id);
    else db.prepare("UPDATE frontier_queue SET status=?,due=? WHERE id=?").run('Stopped · '+error.message,now,q.id);
   }
  }
  return due.length;
 }
 return {state,progress,perks,act,sweep,territory};
}
module.exports={open,actions};
