'use strict';
const {createHash}=require('node:crypto');
const actions=['chat-send','recruit-post','recruit-close','recruit-apply','recruit-decline','base-upgrade','base-power','set-craft','set-equip','chain-start','chain-stop'];
const sets={
 Prospector:{items:['Mining Laser I','Mining Drone I'],effect:'+8% ore laser yield'},
 Architect:{items:['Cargo Expander','Salvager I'],effect:'8% faster manufacturing'},
 Guardian:{items:['Salvager I','Mining Drone I'],effect:'+8% shields and +5 live strike damage'}
};
const roles=['Mining','Combat','Hauling','Exploration','Training'];
const day=86400000;
function open(db,flight,commerce,careers){
 db.exec(`
 CREATE TABLE IF NOT EXISTS pilot_sets(pilot TEXT,name TEXT,part TEXT,PRIMARY KEY(pilot,name,part));
 CREATE TABLE IF NOT EXISTS active_sets(pilot TEXT PRIMARY KEY,name TEXT);
 CREATE TABLE IF NOT EXISTS base_levels(pilot TEXT,station TEXT,level INTEGER,ready INTEGER,paid INTEGER,PRIMARY KEY(pilot,station));
 CREATE TABLE IF NOT EXISTS corp_messages(seq INTEGER PRIMARY KEY,corp TEXT REFERENCES world_corps(id) ON DELETE CASCADE,pilot TEXT,body TEXT,posted INTEGER);
 CREATE INDEX IF NOT EXISTS by_channel ON corp_messages(corp,seq);
 CREATE TABLE IF NOT EXISTS recruitment(fleet TEXT PRIMARY KEY REFERENCES world_fleets(id) ON DELETE CASCADE,leader TEXT,role TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS applicants(fleet TEXT REFERENCES recruitment(fleet) ON DELETE CASCADE,pilot TEXT,PRIMARY KEY(fleet,pilot));
 CREATE TABLE IF NOT EXISTS production_chains(pilot TEXT PRIMARY KEY,station TEXT,plan TEXT,job TEXT,due INTEGER,spent INTEGER,status TEXT);`);
 const membership=db.prepare('SELECT corp_id FROM world_members WHERE pilot_id=?');
 const captain=db.prepare('SELECT id FROM world_fleets WHERE leader=?');
 const current=db.prepare('SELECT fleet FROM world_fleet_members WHERE pilot=?');
 const station=db.prepare('SELECT system,docked,arrival_at FROM world_flight_pilots WHERE pilot=?');
 const gear=db.prepare('SELECT name FROM active_sets WHERE pilot=?');
 const level=db.prepare('SELECT * FROM base_levels WHERE pilot=? AND station=?');
 const chain=db.prepare('SELECT * FROM production_chains WHERE pilot=?');
 const take=db.prepare('UPDATE world_ledger_balances SET amount=amount-? WHERE owner=? AND asset=? AND location=? AND amount>=?');
 let _flows=Object.create(null);function recordFlow(field,n){if(!Number.isSafeInteger(n)||n<=0)return;if(!_flows[field])_flows[field]=db.prepare(`INSERT INTO world_economic_flows(day,${field}) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET ${field}=${field}+excluded.${field}`);_flows[field].run(Math.floor(Date.now()/86400000),n);}
 function spend(pilot,asset,s,n){
  if(!take.run(n,pilot,asset,s,n).changes)throw Error('Insufficient '+asset);
  if(asset==='ISK')recordFlow('construction_isk',n);
 }
 function installation(id,s,now=Date.now()){
  const r=level.get(id,s)||{level:1,paid:0,ready:0};
  if(r.ready&&r.ready<=now){r.level++;r.ready=0;}
  return {...r,powered:r.paid>now};
 }
 function perks(id){
  const active=gear.get(id)?.name,s=station.get(id),b=installation(id,s.system);
  return {laser:active==='Prospector'?8:0,barrier:active==='Guardian'?8:0,forge:(active==='Architect'?8:0)+(b.powered?(b.level-1)*5:0)};
 }
 function social(id){
  const corp=membership.get(id)?.corp_id,leader=captain.get(id)?.id,now=Date.now();
  const messages=corp?db.prepare('SELECT m.seq,p.name,m.body,m.posted FROM corp_messages m JOIN pilots p ON p.id=m.pilot WHERE m.corp=? ORDER BY seq DESC LIMIT 40').all(corp).reverse():[];
  const posts=db.prepare(`SELECT r.fleet,r.role,r.expires,f.name,p.name captain,s.system,COUNT(m.pilot) members,
   EXISTS(SELECT 1 FROM applicants WHERE fleet=r.fleet AND pilot=?) applied
   FROM recruitment r JOIN world_fleets f ON f.id=r.fleet AND f.leader=r.leader JOIN pilots p ON p.id=r.leader
   JOIN accounts a ON a.id=p.account_id JOIN world_flight_pilots s ON s.pilot=p.id JOIN world_fleet_members m ON m.fleet=r.fleet
   WHERE r.expires>? AND a.suspended=0 GROUP BY r.fleet ORDER BY r.expires DESC LIMIT 100`).all(id,now);
  const requests=leader?db.prepare(`SELECT p.name,p.id FROM applicants x JOIN pilots p ON p.id=x.pilot
   JOIN accounts a ON a.id=p.account_id JOIN recruitment r ON r.fleet=x.fleet
   WHERE x.fleet=? AND r.leader=? AND r.expires>? AND a.suspended=0 AND NOT EXISTS(SELECT 1 FROM world_fleet_members WHERE pilot=x.pilot)
   AND NOT EXISTS(SELECT 1 FROM world_fleet_invites WHERE pilot=x.pilot AND fleet=x.fleet AND expires>?) LIMIT 20`).all(leader,id,now,now):[];
  return {corp,leader,joined:!!current.get(id),roles,posts,requests,messages};
 }
 function networking(id,a){
  const now=Date.now();
  if(a.action==='chat-send'){
   const corp=membership.get(id)?.corp_id;
   if(!corp||corp!==a.corporation)throw Error('Current corporation required');
   const body=typeof a.message==='string'?a.message.trim():'';
   if(!body||body.length>300||/[\x00-\x1f\x7f]/.test(body))throw Error('Use 1–300 characters on one line');
   if(db.prepare('SELECT 1 FROM corp_messages WHERE corp=? AND pilot=? AND posted>?').get(corp,id,now-2000))throw Error('Wait two seconds between messages');
   db.prepare('INSERT INTO corp_messages(corp,pilot,body,posted) VALUES(?,?,?,?)').run(corp,id,body,now);
   db.prepare('DELETE FROM corp_messages WHERE corp=? AND seq NOT IN (SELECT seq FROM corp_messages WHERE corp=? ORDER BY seq DESC LIMIT 100)').run(corp,corp);
   return {sent:true};
  }
  db.prepare('DELETE FROM recruitment WHERE expires<=? OR NOT EXISTS(SELECT 1 FROM world_fleets f WHERE f.id=recruitment.fleet AND f.leader=recruitment.leader)').run(now);
  if(a.action==='recruit-apply'){
   if(current.get(id)||!db.prepare('SELECT 1 FROM recruitment WHERE fleet=?').get(a.fleet))throw Error('Listing unavailable or already in a fleet');
   if(db.prepare('SELECT COUNT(*) n FROM applicants WHERE fleet=?').get(a.fleet).n>=20)throw Error('Recruitment inbox full');
   db.prepare('INSERT OR IGNORE INTO applicants VALUES(?,?)').run(a.fleet,id);
   return {applied:true};
  }
  if(!a.fleet||captain.get(id)?.id!==a.fleet)throw Error('Only the current fleet leader can manage recruitment');
  if(a.action==='recruit-post'){
   if(!roles.includes(a.kind))throw Error('Choose a fleet activity');
   db.prepare('INSERT INTO recruitment VALUES(?,?,?,?) ON CONFLICT(fleet) DO UPDATE SET role=excluded.role,expires=excluded.expires').run(a.fleet,id,a.kind,now+3600000);
  }else if(a.action==='recruit-close')db.prepare('DELETE FROM recruitment WHERE fleet=?').run(a.fleet);
  else db.prepare('DELETE FROM applicants WHERE fleet=? AND pilot=?').run(a.fleet,a.target);
  return {updated:true};
 }
 function state(id,s){
  const row=chain.get(id);
  return {sets,active:gear.get(id)?.name,parts:db.prepare('SELECT name,part FROM pilot_sets WHERE pilot=?').all(id),
   base:installation(id,s),chain:row?{...row,plan:JSON.parse(row.plan)}:null};
 }
 function install(p,step){
  const q=flight.industryQuote(p.id,step.asset,step.quantity);
  if(!q.available)throw Error('Check materials, blueprints, training and free slots for '+step.asset);
  return flight.act(p,{action:'install-job',asset:step.asset,quantity:step.quantity,quote:q.quote}).industryResult;
 }
 function launch(p,a,rid){
  if(chain.get(p.id)?.status==='active'||db.prepare("SELECT 1 FROM frontier_queue WHERE pilot=? AND kind='factory' AND status='active'").get(p.id))throw Error('Stop existing production automation first');
  if(!Number.isSafeInteger(a.budget)||a.budget<0||a.budget>1000000000)throw Error('Invalid procurement cap');
  const q=flight.industryQuote(p.id,a.asset,a.quantity);
  if(!q.owned||!q.trained||q.plan.components.some(c=>!c.owned))throw Error('All originals and final skills required');
  if(q.plan.components.reduce((n,c)=>n+c.jobs,1)>20)throw Error('Limit 20 jobs per chain');
  const steps=[];
  for(const c of q.plan.components){
   for(let left=c.quantity;left>0;left-=100)steps.push({asset:c.asset,quantity:Math.min(100,left)});
  }
  steps.push({asset:q.asset,quantity:q.runs});
  let spent=0,i=0;
  for(const [asset,n] of Object.entries(q.plan.sources)){
   let remaining=n;
   while(remaining){
    const offer=commerce.npc(p,asset);
    if(!offer?.availableToBuy)throw Error('Not enough local NPC supply for '+asset);
    const quantity=Math.min(remaining,offer.availableToBuy);
    spent+=quantity*offer.buyPrice;
    if(spent>a.budget)throw Error('Procurement cap exceeded. Refresh the plan.');
    const key=createHash('sha256').update(rid+'-input-'+i++).digest('hex');
    commerce.act(p,{action:'npc-buy',asset,quantity,quote:offer.quote},key);
    remaining-=quantity;
   }
  }
  const job=install(p,steps[0]);
  db.prepare("INSERT OR REPLACE INTO production_chains VALUES(?,?,?,?,?,?,'active')").run(p.id,p.station,JSON.stringify(steps),job.id,job.readyAt,spent);
  return {spent,jobs:steps.length};
 }
 function act(p,a,rid){
  const id=p.id,s=station.get(id),now=Date.now();
  if(a.action==='chat-send'||a.action.startsWith('recruit-'))return networking(id,a);
  if(a.action==='chain-stop'){
   if(!db.prepare("UPDATE production_chains SET status='Stopped' WHERE pilot=? AND job=? AND status='active'").run(id,a.target).changes)throw Error('Refresh chain status');
   return {stopped:true};
  }
  if(!s.docked||s.arrival_at||s.system!==a.station||p.station!==s.system)throw Error('Dock at the selected station');
  if(a.action==='chain-start')return launch(p,a,rid);
  if(!db.prepare('SELECT 1 FROM frontier_bases WHERE pilot=? AND station=?').get(id,p.station))throw Error('Build a personal outpost first');
  if(a.action==='base-upgrade'||a.action==='base-power'){
   const b=installation(id,p.station,now);
   if(b.ready||b.level!==a.grade)throw Error('Check construction status');
   if(a.action==='base-upgrade'){
    if(b.level>=3)throw Error('Maximum level');
    spend(id,'ISK','global',25000*b.level);b.ready=now+600000*b.level;
   }else{
    if(b.level<2||b.paid>now)throw Error('Upgrade first or wait for existing service to end');
    spend(id,'ISK','global',2000);b.paid=now+day;
   }
   db.prepare('INSERT OR REPLACE INTO base_levels VALUES(?,?,?,?,?)').run(id,p.station,b.level,b.ready,b.paid);
   return b;
  }
  if(typeof a.kind!=='string'||!Object.hasOwn(sets,a.kind))throw Error('Unknown set');
  const parts=sets[a.kind].items;
  if(a.action==='set-craft'){
   if(!parts.includes(a.asset)||!db.prepare("SELECT 1 FROM station_services WHERE pilot=? AND station=? AND kind='workshop'").get(id,p.station))throw Error('Choose a workshop and required component');
   db.prepare('INSERT INTO pilot_sets VALUES(?,?,?)').run(id,a.kind,a.asset);
   spend(id,a.asset,p.station,1);
   if(!db.prepare('UPDATE world_crystals SET cores=cores-2 WHERE pilot=? AND cores>=2').run(id))throw Error('Two salvage cores required');
  }else{
   if(db.prepare('SELECT COUNT(*) n FROM pilot_sets WHERE pilot=? AND name=?').get(id,a.kind).n!==parts.length)throw Error('Complete the set first');
   db.prepare('INSERT OR REPLACE INTO active_sets VALUES(?,?)').run(id,a.kind);
  }
  return {updated:true};
 }
 function sweep(){
  const due=db.prepare("SELECT c.* FROM production_chains c JOIN pilots p ON p.id=c.pilot JOIN accounts a ON a.id=p.account_id WHERE c.status='active' AND c.due<=? AND a.suspended=0").all(Date.now());
  for(const row of due){
   const id=row.pilot,plan=JSON.parse(row.plan),p={id,station:row.station};
   db.exec('BEGIN IMMEDIATE');
   try{
    const f=station.get(id);
    if(!f.docked||f.system!==row.station)throw Error('Left station');
    const result=flight.act(p,{action:'deliver-job',job:row.job});
    careers.credit(id,'deliver-job',result);
    plan.shift();
    const next=plan.length?install(p,plan[0]):null;
    db.prepare('UPDATE production_chains SET plan=?,job=?,due=?,status=? WHERE pilot=?').run(JSON.stringify(plan),next?.id||null,next?.readyAt||0,next?'active':'Complete',id);
    db.exec('COMMIT');
   }catch(error){
    db.exec('ROLLBACK');
    db.prepare('UPDATE production_chains SET status=? WHERE pilot=?').run('Stopped · '+error.message,id);
   }
  }
 }
 return {state,perks,act,social,sweep};
}
module.exports={open,actions};
