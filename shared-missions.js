'use strict';
// Standing-gated security and procurement agents. Caller owns the flight transaction.
const {randomUUID}=require('node:crypto');
const {AGENTS,BASE,DEFAULTS,eligibility}=require('./agents');
const {SYSTEMS,ITEMS,SHIPS}=require('./game');
const offers=Object.values(require('./lp-store').offers);
const factions=require('./npc-factions');
const TTL=24*3600000, COOLDOWN=60000, MAX=1000000000000000;
const catalog=Object.values(AGENTS).filter(a=>SYSTEMS[a.system]?.station&&(['distribution','exploration'].includes(a.specialization)||(['security','salvage'].includes(a.specialization)&&factions.patrolFaction[a.system])||(a.specialization==='mining'&&SYSTEMS[a.system].ore))).map(a=>({...a,target:a.specialization==='distribution'?1:BASE[a.specialization][0]*a.level,reward:BASE[a.specialization][1]*a.level,asset:a.specialization==='mining'?SYSTEMS[a.system].ore:null,lp:25*a.level}));
const campaign=['agent-1-1','agent-2-1','agent-3-1','agent-4-1','agent-5-1'].map(id=>AGENTS[id]);
function pathTo(start,end){
 const queue=[start],prior=new Map([[start,null]]);
 for(const system of queue){
  if(system===end){
   const path=[];
   for(let at=end;at;at=prior.get(at))path.unshift(at);
   return path;
  }
  for(const next of SYSTEMS[system].links)if(SYSTEMS[next]?.station&&!prior.has(next)){
   prior.set(next,system);queue.push(next);
  }
 }
 return [];
}
function route(agent){
 // A simple walk gives a distinct delivery at every gate. Every leg is reversible.
 function visit(path){
  if(path.length===agent.level+1)return path.slice(1);
  const here=path.at(-1);
  for(const next of SYSTEMS[here].links){
   if(path.includes(next)||!SYSTEMS[next]?.station||!SYSTEMS[next].links.includes(here))continue;
   const result=visit([...path,next]);
   if(result)return result;
  }
 }
 const stops=visit([agent.system]);
 if(!stops)throw Error('No connected courier route');
 return {stops,destination:stops[0],volume:25*agent.level};
}
function open(db,treasury,fitting,room){
 db.exec('CREATE TABLE IF NOT EXISTS world_economic_flows(day INTEGER PRIMARY KEY,npc_market_issued INTEGER NOT NULL DEFAULT 0,npc_market_removed INTEGER NOT NULL DEFAULT 0,patrol_bounties INTEGER NOT NULL DEFAULT 0)');
 if(!db.prepare('PRAGMA table_info(world_economic_flows)').all().some(c=>c.name==='mission_rewards'))db.exec('ALTER TABLE world_economic_flows ADD COLUMN mission_rewards INTEGER NOT NULL DEFAULT 0 CHECK(mission_rewards>=0)');
 const missionFlow=db.prepare('INSERT INTO world_economic_flows(day,mission_rewards) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET mission_rewards=mission_rewards+excluded.mission_rewards');
 const schema='CREATE TABLE IF NOT EXISTS world_agent_missions(id TEXT PRIMARY KEY,pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),agent TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN (\'security\',\'mining\',\'exploration\',\'salvage\',\'distribution\')),system TEXT NOT NULL,asset TEXT,target INTEGER NOT NULL CHECK(target>0),progress INTEGER NOT NULL DEFAULT 0 CHECK(progress>=0 AND progress<=target),reward INTEGER NOT NULL CHECK(reward>0),lp INTEGER NOT NULL CHECK(lp>0),status TEXT NOT NULL CHECK(status IN (\'offered\',\'active\',\'claimed\',\'declined\',\'abandoned\',\'expired\')),expires INTEGER NOT NULL,ended_at INTEGER NOT NULL DEFAULT 0);';
 const prior=db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='world_agent_missions'").get();
 if(prior&&!prior.sql.includes("'distribution'")){
  db.exec('SAVEPOINT upgrade_missions');
  try{
   db.exec('ALTER TABLE world_agent_missions RENAME TO world_legacy_missions');
   db.exec(schema);
   const extras=['bonus_until','bonus_paid','penalty','courier_route'];
   const legacy=db.prepare('PRAGMA table_info(world_legacy_missions)').all();
   for(const key of extras)if(legacy.some(c=>c.name===key))
    db.exec('ALTER TABLE world_agent_missions ADD COLUMN '+key+(key==='courier_route'?' TEXT':' INTEGER NOT NULL DEFAULT 0'));
   const names=['id','pilot','agent','kind','system','asset','target','progress','reward','lp','status','expires','ended_at',...extras.filter(key=>legacy.some(c=>c.name===key))].join(',');
   db.exec('INSERT INTO world_agent_missions('+names+') SELECT '+names+' FROM world_legacy_missions');
   db.exec('DROP TABLE world_legacy_missions');
   db.exec('RELEASE upgrade_missions');
  }catch(error){db.exec('ROLLBACK TO upgrade_missions; RELEASE upgrade_missions');throw error;}
 }
 db.exec(`${schema}
 CREATE UNIQUE INDEX IF NOT EXISTS world_agent_one_current ON world_agent_missions(pilot) WHERE status IN ('offered','active');
 CREATE INDEX IF NOT EXISTS world_agent_history ON world_agent_missions(pilot,ended_at);
 CREATE TABLE IF NOT EXISTS world_agent_progress(pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),agent TEXT NOT NULL,completed INTEGER NOT NULL CHECK(completed>=0),standing_bp INTEGER NOT NULL CHECK(standing_bp BETWEEN 0 AND 1000),PRIMARY KEY(pilot,agent));
 CREATE TABLE IF NOT EXISTS world_agent_lp(pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),corporation TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 0 AND 1000000000000000),PRIMARY KEY(pilot,corporation));`);
 // Track extra thousandths from Social without rounding each mission to hundredths.
 db.exec(`CREATE TABLE IF NOT EXISTS world_agent_social(
  pilot TEXT NOT NULL,agent TEXT NOT NULL,bonus INTEGER NOT NULL CHECK(bonus>=0),
  PRIMARY KEY(pilot,agent),FOREIGN KEY(pilot,agent) REFERENCES world_agent_progress(pilot,agent))`);
 const columns=db.prepare('PRAGMA table_info(world_agent_missions)').all();
 if(!columns.some(c=>c.name==='courier_route'))db.exec('ALTER TABLE world_agent_missions ADD COLUMN courier_route TEXT');
 for(const key of ['bonus_until','bonus_paid','penalty']){
  if(!columns.some(c=>c.name===key))db.exec('ALTER TABLE world_agent_missions ADD COLUMN '+key+' INTEGER NOT NULL DEFAULT 0');
 }
 db.exec('CREATE INDEX IF NOT EXISTS world_mission_outcomes ON world_agent_missions(pilot,agent,status,ended_at)');
 const lastDecline=db.prepare("SELECT MAX(ended_at) at_ms FROM world_agent_missions WHERE pilot=? AND agent=? AND status='declined'");
 function declineUntil(pilot,agent){
  const last=lastDecline.get(pilot,agent).at_ms;
  return last==null?0:last+DEFAULTS.agentDeclineHours*3600000;
 }
 const bonusLP=r=>Math.floor(r.lp/5);
 const progress=db.prepare(`SELECT p.agent,p.completed,COALESCE(s.bonus,0) bonus,COALESCE((SELECT SUM(m.penalty) FROM world_agent_missions m WHERE m.pilot=p.pilot AND m.agent=p.agent),0) penalties
  FROM world_agent_progress p LEFT JOIN world_agent_social s USING(pilot,agent) WHERE p.pilot=?`);
 function reputation(f){
  const skills=fitting.levels(f.pilot),standings={agent:{},corporation:{},faction:{}};
  for(const row of progress.all(f.pilot)){
   const agent=AGENTS[row.agent];
   if(!agent)continue;
   const points=100*row.completed+row.bonus-row.penalties;
   for(const [scope,key,scale] of [['agent',agent.id,1],['corporation',agent.corporation,2],['faction',agent.faction,4]]){
    const values=standings[scope];
    values[key]=Math.max(-10,Math.min(10,Math.round((values[key]||0)*4000+points*4/scale)/4000));
   }
  }
  return {skills,standings};
 }
 function directory(f,rep=reputation(f)){
  const {skills,standings}=rep;
  return catalog.filter(a=>a.system===f.system).map(a=>{
   const access=eligibility({skills,settings:DEFAULTS,agentState:{standings}},a);
   const reward=Math.round(a.reward*(1+.05*(skills['Contract Negotiation']||0)));
   const shipment=a.specialization==='distribution'?route(a):null;
   return {...a,reward,target:shipment?.stops.length||a.target,route:shipment,eligible:access.eligible,required:access.required,standing:Math.max(...access.effective)};
  });
 }
 db.exec(`CREATE TABLE IF NOT EXISTS world_courier_holds(
  mission TEXT PRIMARY KEY,ship TEXT NOT NULL UNIQUE REFERENCES world_owned_ships(id) ON DELETE CASCADE,
  destination TEXT NOT NULL,volume INTEGER NOT NULL CHECK(volume>0));
 CREATE TRIGGER IF NOT EXISTS release_courier AFTER UPDATE OF status ON world_agent_missions
 WHEN NEW.status IN ('expired','abandoned','claimed') BEGIN DELETE FROM world_courier_holds WHERE mission=NEW.id; END;`);
 const cargo=db.prepare('SELECT ship,destination,volume FROM world_courier_holds WHERE mission=?');
 const aboard=db.prepare('SELECT mission,volume FROM world_courier_holds WHERE ship=?');
 function shipment(r,system){
  const load=cargo.get(r.id);
  const stops=r.courier_route?JSON.parse(r.courier_route):[load?.destination||route(AGENTS[r.agent]).destination];
  const destination=stops[r.progress]||r.system;
  return {...load,stops,destination,volume:25*(r.target-r.progress),path:pathTo(system,destination)};
 }
 function carried(ship){return aboard.get(ship)?.volume||0;}

 db.exec("CREATE INDEX IF NOT EXISTS world_campaign_claims ON world_agent_missions(pilot,agent) WHERE status='claimed'");
 const nextClaim=db.prepare("SELECT rowid AS seq FROM world_agent_missions WHERE pilot=? AND agent=? AND status='claimed' AND rowid>? ORDER BY rowid LIMIT 1");
 function itinerary(f,mission){
  // Only one open mission per pilot. The first qualifying claim after each
  // previous step counts, including completions recorded before the campaign.
  let seq=0,completed=0;
  for(const agent of campaign){
   const record=nextClaim.get(f.pilot,agent.id,seq);
   if(!record)break;
   seq=record.seq;completed++;
  }
  const next=campaign[completed],shipment=mission?.agent===next?.id&&mission?.status==='active'&&mission.kind==='distribution'&&mission.progress<mission.target;
  const destination=shipment?cargo.get(mission.id)?.destination:next?.system;
  return {completed,total:campaign.length,next,route:destination?pathTo(f.system,destination):[]};
 }
 const current=db.prepare("SELECT * FROM world_agent_missions WHERE pilot=? AND status IN ('offered','active')");
 const balance=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const status=db.prepare('UPDATE world_agent_missions SET status=?,ended_at=? WHERE id=?');
 const money=(owner,amount)=>{const n=(balance.get(owner,'ISK','global')?.amount||0)+amount;if(!Number.isSafeInteger(n)||n>MAX)throw Error('Wallet limit reached');put.run(owner,'ISK','global',n);};
 function local(f,system){if(!f.docked||f.arrival_at||f.system!==system)throw Error('Dock at the issuing agent station');}
 function store(f,rep){
  if(!f.docked||f.arrival_at)return [];
  const corporations=new Set(catalog.filter(a=>a.system===f.system).map(a=>a.corporation));
  const points=new Map(db.prepare('SELECT corporation,amount FROM world_agent_lp WHERE pilot=?').all(f.pilot).map(r=>[r.corporation,r.amount]));
  const isk=balance.get(f.pilot,'ISK','global')?.amount||0,scrap=balance.get(f.pilot,'Scrap',f.system)?.amount||0;
  const originals=new Set(db.prepare('SELECT asset FROM world_industry_blueprints WHERE pilot=? AND station=?').all(f.pilot,f.system).map(x=>x.asset));
  return offers.filter(o=>corporations.has(o.corporation)).map(o=>{
   const hull=o.kind==='hull',bp=o.kind==='blueprint',asset=hull?'Packaged '+o.item:o.item;
   const base=hull?SHIPS[o.item].price:ITEMS[o.item].price;
   const price=Math.ceil(base*o.qty*(bp?1.5:hull?.8:.65));
   const standing=require('./agents').effective(rep,rep.standings.corporation[o.corporation]||0);
   const reason=standing<o.standing?'Needs corporation standing '+o.standing:
    (points.get(o.corporation)||0)<o.lp?'Insufficient LP':isk<price?'Insufficient ISK':scrap<o.requiredScrap?'Insufficient Scrap':
    bp&&originals.has(asset)?'Original already owned here':
    hull&&!fitting.reqMet(rep.skills,SHIPS[o.item].requires)?'Missing hull skills':'';
   return {...o,asset,price,reason};
  });
 }
 function redeem(f,a){
  const o=store(f,reputation(f)).find(x=>x.id===a.offer);
  if(!o||a.price!==o.price||o.reason)throw Error(o?.reason||'Invalid station or loyalty offer');
  db.prepare('UPDATE world_agent_lp SET amount=amount-? WHERE pilot=? AND corporation=?').run(o.lp,f.pilot,o.corporation);
  money(f.pilot,-o.price);
  if(o.requiredScrap)put.run(f.pilot,'Scrap',f.system,balance.get(f.pilot,'Scrap',f.system).amount-o.requiredScrap);
  if(o.kind==='blueprint')db.prepare('INSERT INTO world_industry_blueprints VALUES(?,?,?)').run(f.pilot,f.system,o.asset);
  else{
   const n=(balance.get(f.pilot,o.asset,f.system)?.amount||0)+o.qty;
   if(n>MAX)throw Error('Station inventory limit');
   put.run(f.pilot,o.asset,f.system,n);
  }
  return {asset:o.asset,kind:o.kind,quantity:o.qty};
 }
 function state(f){const now=Date.now(),r=current.get(f.pilot),rep=reputation(f);return {campaign:itinerary(f,r),store:store(f,rep),agents:directory(f,rep),current:r?{...r,bonusLP:bonusLP(r),declineUntil:declineUntil(f.pilot,r.agent),route:r.kind==='distribution'?shipment(r,f.system):null,expired:r.expires<=now,available:r.asset?balance.get(f.pilot,r.asset,r.system)?.amount||0:0}:null,history:db.prepare("SELECT id,agent,kind,status,reward,lp,bonus_paid,penalty,ended_at FROM world_agent_missions WHERE pilot=? AND status NOT IN ('offered','active') ORDER BY ended_at DESC,rowid DESC LIMIT 20").all(f.pilot),standings:progress.all(f.pilot).map(x=>({agent:x.agent,completed:x.completed,standing_bp:Math.round(rep.standings.agent[x.agent]*100)})),lp:db.prepare('SELECT corporation,amount FROM world_agent_lp WHERE pilot=?').all(f.pilot)};}
 function victory(f,kind='security'){const r=current.get(f.pilot);if(r?.status==='active'&&r.kind===kind&&r.system===f.system&&r.expires>Date.now()&&r.progress<r.target)db.prepare('UPDATE world_agent_missions SET progress=progress+1 WHERE id=?').run(r.id);}
 function act(f,a){if(a.action==='redeem-loyalty')return redeem(f,a);const now=Date.now();let r=current.get(f.pilot);if(a.action==='request-mission'){
  const agent=directory(f).find(x=>x.id===a.agent);if(!agent)throw Error('Unsupported agent');if(!agent.eligible)throw Error('Insufficient standing');local(f,agent.system);
  if(r&&r.expires<=now){status.run('expired',now,r.id);r=null;}if(r)throw Error('Resolve current mission first');
  const last=db.prepare('SELECT MAX(ended_at) t FROM world_agent_missions WHERE pilot=? AND agent=?').get(f.pilot,agent.id).t||0;if(last+COOLDOWN>now)throw Error('Agent cooldown active');
  const id=randomUUID();db.prepare("INSERT INTO world_agent_missions(id,pilot,agent,kind,system,asset,target,reward,lp,status,expires,courier_route) VALUES(?,?,?,?,?,?,?,?,?,'offered',?,?)").run(id,f.pilot,agent.id,agent.specialization,agent.system,agent.asset,agent.target,agent.reward,agent.lp,now+TTL,agent.route?JSON.stringify(agent.route.stops):null);return {mission:id,status:'offered'};
 }
 if(!r||a.mission!==r.id)throw Error('Current mission changed');
 if(a.action==='deliver-mission'){
  const load=cargo.get(r.id);
  if(!load||load.ship!==f.ship||r.status!=='active'||r.expires<=now)throw Error('Use the ship carrying the active shipment');
  local(f,load.destination);
  if(r.target>1&&a.stop!==r.progress)throw Error('Courier stop changed');
  const progress=r.progress+1;
  db.prepare('UPDATE world_agent_missions SET progress=? WHERE id=?').run(progress,r.id);
  if(progress<r.target){
   const next=JSON.parse(r.courier_route)[progress];
   db.prepare('UPDATE world_courier_holds SET destination=?,volume=volume-25 WHERE mission=?').run(next,r.id);
   return {status:'in-transit',progress,next};
  }
  db.prepare('DELETE FROM world_courier_holds WHERE mission=?').run(r.id);

  return {status:'delivered'};
 }
 local(f,r.system);
 if(a.action==='expire-mission'){if(r.expires>now)throw Error('Mission not expired');status.run('expired',now,r.id);return {status:'expired'};}
 if(r.expires<=now)throw Error('Mission expired');
 if(a.action==='accept-mission'&&r.status==='offered'){
  if(r.kind==='distribution'){
   const {destination,volume}=shipment(r,f.system);
   if(room(f)<volume*1000)throw Error('Free cargo space for the sealed shipment');
   db.prepare('INSERT INTO world_courier_holds VALUES(?,?,?,?)').run(r.id,f.ship,destination,volume);
  }
  db.prepare("UPDATE world_agent_missions SET status='active',expires=?,bonus_until=? WHERE id=?").run(now+TTL,now+TTL/4,r.id);return {status:'active'};}
 if(a.action==='decline-mission'&&r.status==='offered'){
  const penalty=declineUntil(f.pilot,r.agent)>now?50:0;
  if(penalty)db.prepare('INSERT OR IGNORE INTO world_agent_progress VALUES(?,?,0,0)').run(f.pilot,r.agent);
  db.prepare("UPDATE world_agent_missions SET status='declined',penalty=?,ended_at=? WHERE id=?").run(penalty,now,r.id);
  return {status:'declined',penalty:penalty/1000};}
 if(a.action==='abandon-mission'&&r.status==='active'){status.run('abandoned',now,r.id);return {status:'abandoned'};}
 if(a.action!=='claim-mission'||r.status!=='active')throw Error('Invalid mission action');
 if(r.kind!=='mining'){if(r.progress!==r.target)throw Error('Mission objective incomplete');}else{const n=balance.get(f.pilot,r.asset,r.system)?.amount||0;if(n<r.target)throw Error('Insufficient procurement stock');put.run(f.pilot,r.asset,r.system,n-r.target);}
 const tax=treasury.sale(f.pilot,r.reward,'mission-tax');money(f.pilot,r.reward-(tax?.amount||0));if(tax)money(tax.to,tax.amount);missionFlow.run(Math.floor(now/86400000),r.reward);
 const bonus=now<r.bonus_until?bonusLP(r):0;
 const agent=AGENTS[r.agent];db.prepare('INSERT INTO world_agent_lp VALUES(?,?,?) ON CONFLICT(pilot,corporation) DO UPDATE SET amount=amount+excluded.amount').run(f.pilot,agent.corporation,r.lp+bonus);
 db.prepare('INSERT INTO world_agent_progress VALUES(?,?,1,10) ON CONFLICT(pilot,agent) DO UPDATE SET completed=completed+1').run(f.pilot,r.agent);
 const extra=5*(fitting.levels(f.pilot).Social||0);
 if(extra)db.prepare('INSERT INTO world_agent_social VALUES(?,?,?) ON CONFLICT(pilot,agent) DO UPDATE SET bonus=bonus+excluded.bonus').run(f.pilot,r.agent,extra);
 db.prepare(`UPDATE world_agent_progress SET standing_bp=MIN(1000,completed*10+ROUND(COALESCE(
  (SELECT bonus FROM world_agent_social WHERE pilot=? AND agent=?),0)/10.0)) WHERE pilot=? AND agent=?`).run(f.pilot,r.agent,f.pilot,r.agent);
 db.prepare("UPDATE world_agent_missions SET progress=target,status='claimed',bonus_paid=?,ended_at=? WHERE id=?").run(bonus,now,r.id);return {status:'claimed',reward:r.reward,tax:tax?.amount||0,lp:r.lp+bonus,bonusLP:bonus};
 }
 return {state,act,victory,carried};
}
module.exports={open};
