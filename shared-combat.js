'use strict';
const {bonus:skillBonus}=require('./skill-effects');
// Initial opt-in, per-pilot NPC patrols. All writes use the caller's flight transaction.
const {randomUUID}=require('node:crypto');
const {SHIPS,SYSTEMS,MODULES,damageTraining}=require('./game');
const factions=require('./npc-factions');
const {ammo}=require('./weapon-runtime');
const COOLDOWN=120000, MAX=1000000000000000;
function open(db,weapons,onVictory=()=>{},wrecks,resources,perks=()=>({})){
 db.exec(`CREATE TABLE IF NOT EXISTS world_ship_damage(ship TEXT PRIMARY KEY REFERENCES world_owned_ships(id),shield INTEGER NOT NULL CHECK(shield>=0),armor INTEGER NOT NULL CHECK(armor>=0),hull INTEGER NOT NULL CHECK(hull>=1));
 CREATE TABLE IF NOT EXISTS world_npc_patrols(pilot TEXT PRIMARY KEY REFERENCES world_flight_pilots(pilot),id TEXT NOT NULL UNIQUE,ship TEXT NOT NULL REFERENCES world_owned_ships(id),system TEXT NOT NULL,faction TEXT NOT NULL,hp INTEGER NOT NULL CHECK(hp>=0),status TEXT NOT NULL CHECK(status IN ('active','victory','retreated','defeated')),ready_at INTEGER NOT NULL CHECK(ready_at>=0));
 CREATE TABLE IF NOT EXISTS world_combat_history(id TEXT NOT NULL,pilot TEXT NOT NULL REFERENCES pilots(id) ON DELETE CASCADE,ship TEXT NOT NULL,system TEXT NOT NULL,faction TEXT NOT NULL,risk INTEGER NOT NULL CHECK(risk IN(0,1)),result TEXT NOT NULL CHECK(result IN('active','victory','retreated','defeated')),bounty INTEGER NOT NULL DEFAULT 0,waves INTEGER NOT NULL DEFAULT 1,damage INTEGER NOT NULL DEFAULT 0,repaired INTEGER NOT NULL DEFAULT 0,jams INTEGER NOT NULL DEFAULT 0,sent INTEGER NOT NULL DEFAULT 0,started_at INTEGER NOT NULL,finished_at INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(pilot,id));
 CREATE INDEX IF NOT EXISTS world_combat_history_recent ON world_combat_history(pilot,finished_at DESC);
 CREATE TABLE IF NOT EXISTS world_economic_flows(day INTEGER PRIMARY KEY,npc_market_issued INTEGER NOT NULL DEFAULT 0,npc_market_removed INTEGER NOT NULL DEFAULT 0,patrol_bounties INTEGER NOT NULL DEFAULT 0);`);
 if(!db.prepare('PRAGMA table_info(world_economic_flows)').all().some(c=>c.name==='mission_rewards'))db.exec('ALTER TABLE world_economic_flows ADD COLUMN mission_rewards INTEGER NOT NULL DEFAULT 0 CHECK(mission_rewards>=0)');
 if(!db.prepare('PRAGMA table_info(world_npc_patrols)').all().some(c=>c.name==='history_id'))db.exec('ALTER TABLE world_npc_patrols ADD COLUMN history_id TEXT');
 const recentHistory=db.prepare("SELECT id,ship,system,faction,risk,result,bounty,waves,damage,repaired,jams,sent,started_at,finished_at FROM world_combat_history WHERE pilot=? AND result<>'active' ORDER BY finished_at DESC LIMIT 12");
 const bountyFlow=db.prepare(`INSERT INTO world_economic_flows(day,npc_market_issued,npc_market_removed,patrol_bounties) VALUES(?,0,0,?) ON CONFLICT(day) DO UPDATE SET patrol_bounties=patrol_bounties+excluded.patrol_bounties`);
 if(!db.prepare('PRAGMA table_info(world_npc_patrols)').all().some(c=>c.name==='risk'))db.exec('ALTER TABLE world_npc_patrols ADD COLUMN risk INTEGER NOT NULL DEFAULT 0 CHECK(risk IN(0,1))');
 let _flows=Object.create(null);function recordFlow(field,n){if(!Number.isSafeInteger(n)||n<=0)return;if(!_flows[field])_flows[field]=db.prepare(`INSERT INTO world_economic_flows(day,${field}) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET ${field}=${field}+excluded.${field}`);_flows[field].run(Math.floor(Date.now()/86400000),n);}
 db.exec(`CREATE TABLE IF NOT EXISTS world_group_patrols(
  pilot TEXT PRIMARY KEY REFERENCES world_npc_patrols(pilot) ON DELETE CASCADE,
  encounter TEXT NOT NULL,team TEXT NOT NULL,size INTEGER NOT NULL CHECK(size BETWEEN 2 AND 8),
  contributed INTEGER NOT NULL DEFAULT 0);
 CREATE INDEX IF NOT EXISTS world_group_team ON world_group_patrols(team)`);
 for(const column of ['repaired','support_ready','sent','buffer','jams','pending_jam','pending_field','last_primary','turns']){
  if(!db.prepare('PRAGMA table_info(world_group_patrols)').all().some(c=>c.name===column))
   db.exec('ALTER TABLE world_group_patrols ADD COLUMN '+column+' INTEGER NOT NULL DEFAULT 0');
 }
 if(!db.prepare('PRAGMA table_info(world_npc_patrols)').all().some(c=>c.name==='escort'))
  db.exec('ALTER TABLE world_npc_patrols ADD COLUMN escort INTEGER NOT NULL DEFAULT 10');
 for(const key of ['wave','waves']){
  if(!db.prepare('PRAGMA table_info(world_group_patrols)').all().some(c=>c.name===key))
   db.exec('ALTER TABLE world_group_patrols ADD COLUMN '+key+' INTEGER NOT NULL DEFAULT 1');
 }
 if(!db.prepare('PRAGMA table_info(world_npc_patrols)').all().some(c=>c.name==='signal'))
  db.exec('ALTER TABLE world_npc_patrols ADD COLUMN signal REAL NOT NULL DEFAULT 0');
 if(!db.prepare('PRAGMA table_info(world_npc_patrols)').all().some(c=>c.name==='dampen'))
  db.exec('ALTER TABLE world_npc_patrols ADD COLUMN dampen INTEGER NOT NULL DEFAULT 0');
 if(!db.prepare('PRAGMA table_info(world_npc_patrols)').all().some(c=>c.name==='ewar_ready'))
  db.exec('ALTER TABLE world_npc_patrols ADD COLUMN ewar_ready INTEGER NOT NULL DEFAULT 0');
 if(!db.prepare('PRAGMA table_info(world_npc_patrols)').all().some(c=>c.name==='disruption'))
  db.exec("ALTER TABLE world_npc_patrols ADD COLUMN disruption TEXT NOT NULL DEFAULT ''");
 for(const key of ['sensor','nos_used','paint','web','tackle','regrouped']){
  if(!db.prepare('PRAGMA table_info(world_npc_patrols)').all().some(c=>c.name===key))
   db.exec('ALTER TABLE world_npc_patrols ADD COLUMN '+key+' INTEGER NOT NULL DEFAULT 0');
 }
 const charges=db.prepare("SELECT amount FROM world_ship_cargo WHERE ship=? AND hold='cargo' AND asset='Cap Booster 50'");
 if(!db.prepare('PRAGMA table_info(world_group_patrols)').all().some(c=>c.name==='sensor_source'))
  db.exec('ALTER TABLE world_group_patrols ADD COLUMN sensor_source TEXT');
 const ewarDefs={...require('./advanced-ewar').modules,
  'Energy Neutralizer I':{type:'neutralize',strength:.12,cost:8},
  'Target Painter I':{type:'paint',strength:.30,cost:4},
  'Stasis Webifier I':{type:'web',strength:.20,cost:4}};
 function field(r,g,paint,web,tackle,regrouped=r.regrouped){
  const sql='UPDATE world_npc_patrols SET paint=?,web=?,tackle=?,regrouped=? ';
  if(g)db.prepare(sql+"WHERE status='active' AND id IN (SELECT encounter FROM world_group_patrols WHERE team=?)").run(paint,web,tackle,regrouped,g.team);
  else db.prepare(sql+'WHERE id=?').run(paint,web,tackle,regrouped,r.id);
 }
 const signalFactor=skills=>1+.1*Math.max(0,(skills['Electronic Warfare']||0)-2);
 const contributors=db.prepare("SELECT COUNT(*) n FROM world_group_patrols g JOIN world_npc_patrols p ON p.id=g.encounter AND p.pilot=g.pilot WHERE g.team=? AND g.pending_jam=1 AND p.status='active'");
 function jamCrew(group,r){
  return group&&r.signal>0?contributors.get(group.team).n:0;
 }
 function electronic(f,skills){
  const hull={ship:f.hull,skills};
  return [...new Set(fitted.all(f.ship).map(m=>m.asset))].flatMap(asset=>{
   const def=ewarDefs[asset];
   if(!def)return [];
   const bonus=require('./expansion-v03g44').modifiers(hull,def.type);
   const cost=def.cost?Math.max(1,Math.ceil(def.cost*bonus.cost)):0;
   const strength=def.strength*bonus.strength;
   if(['disrupt','scram'].includes(def.type))return [{asset,cost,tackle:Math.round(strength)}];
   if(['web','paint'].includes(def.type))return [{asset,cost,[def.type]:Math.round(strength*100)}];
   if(def.type==='booster')return [{asset,cost,recover:strength,charges:charges.get(f.ship)?.amount||0}];
   if(def.type==='nos')return [{asset,cost,recover:Math.round(strength),nos:true}];
   if(def.type==='sensor')return [{asset,cost,sensor:Math.round(strength*100)}];
   return [{asset,cost,signal:def.type==='ecm'?Math.round(strength*signalFactor(skills)*100)/100:0,
    disruption:['tracking','guidance','neutralize'].includes(def.type)?def.type:'',
    dampen:def.type!=='ecm'?Math.min(50,Math.round(100*strength)):0}];
  });
 }
 const suppressed=r=>r.tackle>0||r.disruption==='neutralize';
 function defenses(r,g,mods){
  const pulse=g?.wave===2&&g.turns%3===0&&r.escort&&!suppressed(r)&&r.signal<jamCap(g)&&!r.sensor;
  // One matching passive per effect, regardless of duplicate fittings.
  const passive=name=>mods.includes(name)?MODULES[name][5]:0;
  return {
   interference:pulse?30*(1-passive('Backup Sensor Array I')):0,
   siphonLimit:passive('Warp Core Stabilizer I')?4:8,
   turretBonus:100*passive('Tracking Enhancer I'),
   missileBonus:100*passive('Missile Guidance Enhancer I')
  };
 }
 const adapted=(g,r)=>g?.wave===4&&!!g.last_primary&&!r.sensor&&r.escort>0&&!suppressed(r)&&!r.paint&&r.signal<jamCap(g);
 const repairTurn=(g,r)=>g?.wave===2&&r.escort>0&&g.turns%3===1;
 const siphon=(g,r)=>g?.wave===3&&r.escort>0&&!surge(g,r);
 const jamCap=g=>1+2*(g?.wave||1);
 function conversion(g,r){
  const cap=jamCap(g);
  if(!g?.pending_jam||g.wave<2||r.status!=='active'||r.dampen||r.signal>=cap||r.signal*2<cap||jamCrew(g,r)!==1)return 0;
  return Math.floor(50*r.signal/cap);
 }
 const surge=(g,r)=>g?.wave>=2&&r.escort>0&&(g.turns+1)%(g.wave===3?2:3)===0;
 function setSignal(r,g,value,dampen=0,disruption=''){
  if(g)db.prepare("UPDATE world_npc_patrols SET signal=?,dampen=?,disruption=? WHERE status='active' AND id IN (SELECT encounter FROM world_group_patrols WHERE team=?)").run(value,dampen,disruption,g.team);
  else db.prepare('UPDATE world_npc_patrols SET signal=?,dampen=?,disruption=? WHERE id=?').run(value,dampen,disruption,r.id);
 }
 function support(f,g){
  const power={};
  for(const {asset} of db.prepare('SELECT asset FROM world_ship_modules WHERE ship=?').all(f.ship)){
   const m=MODULES[asset];
   if(m?.[4]!=='fleetSupport')continue;
   if(asset.includes('Capacitor')){
    power.capacitor=(power.capacitor||0)+m[5];
    continue;
   }
   const layer=asset.includes('Shield')?'shield':'armor';
   const level=db.prepare('SELECT * FROM world_pilot_skills WHERE pilot=? AND skill=?').get(f.pilot,layer==='shield'?'Shield Management':'Hull Plating')?.level||0;
   power[layer]=(power[layer]||0)+Math.round(m[5]*(1+level*.05));
  }
  const allies=db.prepare("SELECT g.last_primary,p.sensor,g.buffer,g.contributed,g.repaired,g.jams,g.sent,p.pilot,p.ship,s.hull,u.name FROM world_group_patrols g JOIN world_npc_patrols p ON p.id=g.encounter AND p.pilot=g.pilot JOIN world_owned_ships s ON s.id=p.ship JOIN pilots u ON u.id=p.pilot WHERE g.team=? AND p.status='active' AND p.system=? AND p.pilot<>?").all(g.team,f.system,f.pilot);
  const storage=db.prepare("SELECT level FROM world_pilot_skills WHERE pilot=? AND skill='Energy Storage'").get(f.pilot)?.level||0;
  const reserve=Math.max(0,30+5*storage-g.sent);
  if(power.capacitor)power.energy=power.capacitor=Math.min(power.capacitor,reserve);
  return {drones:resources.supportWing(f,levels(f.pilot)),power,reserve,ready:g.support_ready,allies:allies.map(x=>{
   const energy=weapons.capacitor(x),limits=max(x);
   const patrol=get.get(x.pilot);
   const interference=defenses(patrol,g,fitted.all(x.ship).map(m=>m.asset)).interference;
   return {...x,interference,adapted:adapted({...g,last_primary:x.last_primary},patrol),energy,hp:{...hp(x,limits),capacitor:x.buffer,energy:Math.ceil(energy.charge)},max:{...limits,capacitor:20,energy:energy.cap}};
  })};
 }
 const trained=db.prepare('SELECT skill,level FROM world_pilot_skills WHERE pilot=?');
 if(!db.prepare('PRAGMA table_info(world_group_patrols)').all().some(c=>c.name==='events'))
  db.exec("ALTER TABLE world_group_patrols ADD COLUMN events TEXT NOT NULL DEFAULT '[]'");
 const finishLog=db.prepare(`UPDATE world_combat_history SET result=?,bounty=?,waves=COALESCE((SELECT waves FROM world_group_patrols WHERE pilot=?),1),
  damage=COALESCE((SELECT contributed FROM world_group_patrols WHERE pilot=?),0),repaired=COALESCE((SELECT repaired FROM world_group_patrols WHERE pilot=?),0),
  jams=COALESCE((SELECT jams FROM world_group_patrols WHERE pilot=?),0),sent=COALESCE((SELECT sent FROM world_group_patrols WHERE pilot=?),0),finished_at=?
  WHERE pilot=? AND id=(SELECT history_id FROM world_npc_patrols WHERE pilot=?)`);
 const audience=db.prepare("SELECT g.pilot,u.name FROM world_group_patrols g JOIN world_npc_patrols p ON p.pilot=g.pilot AND p.id=g.encounter JOIN pilots u ON u.id=g.pilot WHERE g.team=? AND p.status='active'");
 const saveEvents=db.prepare('UPDATE world_group_patrols SET events=? WHERE team=? AND pilot=?');
 const membership=db.prepare('SELECT * FROM world_group_patrols WHERE pilot=? AND encounter=?');
 function strike(f,r,target,dealt,left,shot,group){
  db.prepare('UPDATE world_group_patrols SET contributed=contributed+? WHERE pilot=?').run(dealt,f.pilot);
  const team=db.prepare(`SELECT g.pilot,g.contributed,g.repaired,g.jams,g.sent,g.encounter FROM world_group_patrols g
   JOIN world_npc_patrols p ON p.id=g.encounter AND p.pilot=g.pilot
   WHERE g.team=? AND p.status='active'`).all(group.team);
  if(!left&&group.wave<group.waves){
   // A new encounter ID rejects delayed attacks against the previous target.
   const wave=group.wave+1,hp=spec(r.faction,wave).maxHp*group.size;
   for(const member of team){
    const next=randomUUID();
    db.prepare("UPDATE world_npc_patrols SET hp=?,escort=10,paint=0,web=0,tackle=0,regrouped=0,sensor=0,nos_used=0,signal=0,dampen=0,disruption='',id=? WHERE id=?").run(hp,next,member.encounter);
    db.prepare('UPDATE world_group_patrols SET turns=0,sensor_source=NULL,last_primary=0,pending_field=0,pending_jam=0,wave=?,encounter=? WHERE pilot=?').run(wave,next,member.pilot);
   }
   return {dealt,shot,wave,bounty:0,victory:false};
  }
  let bounty=0;
  for(const {pilot,contributed,repaired,jams,sent,encounter} of team){
   if(left){db.prepare('UPDATE world_npc_patrols SET hp=? WHERE pilot=?').run(left,pilot);continue;}
   const eligible=contributed||repaired||jams||sent;
   finish({pilot},null,'victory',0,eligible?target.bounty:0);
   if(!eligible)continue;
   const n=balance.get(pilot)?.amount||0;
   if(n+target.bounty>MAX)throw Error('Wallet limit reached');
   setBalance.run(n+target.bounty,pilot);
   if(r.risk)wrecks.npc({pilot,system:f.system},{id:encounter});
   onVictory({pilot,system:f.system});
   if(pilot===f.pilot)bounty=target.bounty;
  }
  return {dealt,bounty,victory:true,shot};
 }
 const get=db.prepare('SELECT * FROM world_npc_patrols WHERE pilot=?'), damage=db.prepare('SELECT shield,armor,hull FROM world_ship_damage WHERE ship=?');
 const put=db.prepare('INSERT INTO world_ship_damage VALUES(?,?,?,?) ON CONFLICT(ship) DO UPDATE SET shield=excluded.shield,armor=excluded.armor,hull=excluded.hull');
 const balance=db.prepare("SELECT amount FROM world_ledger_balances WHERE owner=? AND asset='ISK' AND location='global'");
 const setBalance=db.prepare("UPDATE world_ledger_balances SET amount=? WHERE owner=? AND asset='ISK' AND location='global'");
 const fitted=db.prepare('SELECT asset FROM world_ship_modules WHERE ship=?');
 const levels=id=>Object.fromEntries(trained.all(id).map(x=>[x.skill,x.level]));
 const max=(f,skills=levels(f.pilot))=>{const limits=require('./defense').sharedLimits(
  f.hull,SHIPS[f.hull],skills,fitted.all(f.ship).map(x=>x.asset),MODULES);
  const {shields=0,barrier=0}=perks(f.pilot),grade=5*shields+barrier;
  return grade?{...limits,shield:Math.ceil(limits.shield*(1+grade/100))}:limits;
 };
 const hp=(f,m=max(f))=>{const d=damage.get(f.ship);return d?Object.fromEntries(Object.keys(m).map(k=>[k,Math.min(m[k],d[k])])):m;};
 const spec=(faction,wave=1)=>factions.patrolSpec(faction,wave,false);
 function opponent(r,wave){
  const base=spec(r.faction,wave);
  return r.id.startsWith('raid-')?{...base,name:'Invasion · '+base.name,maxHp:Math.ceil(base.maxHp*1.5),dps:base.dps*1.2,bounty:base.bounty*2}:base;
 }
 function state(f){if(!f.hull)return {capacitor:{charge:0,cap:0,recharge:0},health:{shield:0,armor:0,hull:0},maxHealth:{shield:0,armor:0,hull:0},droneRepairCost:0,repairCost:0,available:false,history:[],patrol:null};const r=get.get(f.pilot),group=r&&membership.get(f.pilot,r.id),m=max(f),d=hp(f,m),faction=factions.patrolFaction[f.system],enemy=r&&opponent(r,group?.wave);return {capacitor:weapons.capacitor(f),health:d,maxHealth:m,droneRepairCost:resources.repairCost(f.ship),repairCost:resources.repairCost(f.ship)+Object.keys(m).reduce((n,k)=>n+m[k]-d[k],0),available:!!faction,history:recentHistory.all(f.pilot),patrol:r?{...r,...defenses(r,group,fitted.all(f.ship).map(m=>m.asset)),electronic:electronic(f,levels(f.pilot)),siphon:siphon(group,r),escortRepair:repairTurn(group,r)?2*group.size:0,adapted:adapted(group,r),jamCrew:jamCrew(group,r),conversion:conversion(group,r),signalMax:jamCap(group),events:group?JSON.parse(group.events):[],jams:group?.jams||0,surge:surge(group,r),turns:group?.turns||0,wave:group?.wave||1,waves:group?.waves||1,name:enemy.name,damageProfile:enemy.damageProfile,sent:group?.sent,buffer:group?.buffer,repaired:group?.repaired,support:group&&r.status==='active'?support(f,group):null,groupSize:group?.size,contributed:group?.contributed,maxHp:enemy.maxHp*(group?.size||1),bounty:opponent(r,group?.waves).bounty}:null};}
 function active(f){return get.get(f.pilot)?.status==='active';}
 function guard(f){if(active(f))throw Error('Finish or retreat from the active NPC patrol first');}
 function finish(f,r,status,hpLeft,bounty=0){const now=Date.now();db.prepare('UPDATE world_npc_patrols SET hp=?,status=?,ready_at=? WHERE pilot=?').run(hpLeft,status,now+COOLDOWN,f.pilot);finishLog.run(status,bounty,f.pilot,f.pilot,f.pilot,f.pilot,f.pilot,now,f.pilot,f.pilot);if(bounty)bountyFlow.run(Math.floor(now/86400000),bounty);}
 function act(f,a,groupLaunch=false){
  if(!['fire-patrol','drone-strike','support-patrol','ewar-patrol','convert-signal','retreat-patrol'].includes(a.action)||typeof a.encounter!=='string')
   return resolve(f,a,groupLaunch);
  const g=membership.get(f.pilot,a.encounter);
  if(!g)return resolve(f,a,groupLaunch);
  // Capture participants before a wave transition, withdrawal or ship loss.
  const members=audience.all(g.team);
  const result=resolve(f,a,groupLaunch),shot=result.shot||{};
  const actor=members.find(x=>x.pilot===f.pilot)?.name;
  const event={wave:g.wave,actor,action:a.action,asset:a.action==='ewar-patrol'?a.asset:undefined,
   ally:a.action==='support-patrol'?members.find(x=>x.pilot===a.target)?.name:undefined,
   target:shot.target,layer:result.layer,damage:result.dealt,incoming:result.incoming,
   jammed:result.jammed,signal:result.signal,dampen:result.dampen,paint:result.paint,web:result.web,
   tackle:result.tackle,sensor:result.sensor,transfer:result.transferred,repair:result.repaired,
   recovered:result.recovered,next:result.wave,victory:result.victory,defeated:result.defeated,
   overload:shot.escortOverload,regroup:shot.regroup,escortRepair:shot.escortRepair,
   surge:shot.surge,adapted:shot.adapted,drained:shot.drained,interference:shot.interference,
   mitigation:shot.dampened,bonus:(shot.sensorBonus||0)+(shot.fieldBonus||0)};
  const events=JSON.stringify([event,...JSON.parse(g.events).slice(0,7)]);
  for(const member of members)saveEvents.run(events,g.team,member.pilot);
  return result;
 }
 function resolve(f,a,groupLaunch=false){if(a.ship!==f.ship)throw Error('Active ship changed; refresh combat controls');if(f.arrival_at)throw Error('Complete travel first');const r=get.get(f.pilot);
  if(a.action==='repair-ship'){if(!f.docked||active(f))throw Error('Dock before repairing');const m=max(f),d=hp(f,m),cost=resources.repairCost(f.ship)+Object.keys(m).reduce((n,k)=>n+m[k]-d[k],0);if(a.price!==cost||cost===0)throw Error('Repair quote changed or no damage');const n=balance.get(f.pilot)?.amount||0;if(n<cost)throw Error('Insufficient ISK for repair');setBalance.run(n-cost,f.pilot);recordFlow('repair_isk',cost);resources.repair(f.ship);put.run(f.ship,m.shield,m.armor,m.hull);return {cost};}
  if(f.docked)throw Error('Undock before engaging a patrol');
  if(a.action==='start-invasion'||a.action==='start-patrol'||a.action==='start-risk-patrol'){const risk=a.action==='start-risk-patrol';if(risk)wrecks.prepare(f);const faction=factions.patrolFaction[f.system];if(!faction)throw Error('No supported patrol here');if(r&&(r.status==='active'||r.ready_at>Date.now()))throw Error('Patrol active or on cooldown');if(!(groupLaunch===true&&electronic(f,levels(f.pilot)).some(m=>!m.recover))&&!weapons.state(f,false).some(w=>w.ready)&&!resources.units(f.ship).some(d=>d.deployed&&(!d.supportLayer&&!d.ecm||groupLaunch===true)&&d.readyAt<=Date.now()))throw Error('Prepare a loaded weapon first or deploy a combat drone');const d=hp(f);if(d.hull<=1)throw Error('Repair the ship before combat');const id=(a.action==='start-invasion'?'raid-':'')+randomUUID();db.prepare(`INSERT INTO world_npc_patrols(pilot,id,ship,system,faction,hp,status,ready_at,risk,history_id) VALUES(?,?,?,?,?,?,'active',0,?,?) ON CONFLICT(pilot) DO UPDATE SET id=excluded.id,ship=excluded.ship,system=excluded.system,faction=excluded.faction,hp=excluded.hp,status='active',ready_at=0,escort=10,paint=0,web=0,tackle=0,regrouped=0,sensor=0,nos_used=0,signal=0,dampen=0,disruption='',risk=excluded.risk,history_id=excluded.history_id`).run(f.pilot,id,f.ship,f.system,faction,opponent({faction,id}).maxHp,Number(risk),id);db.prepare("INSERT INTO world_combat_history(id,pilot,ship,system,faction,risk,result,started_at) VALUES(?,?,?,?,?,?,'active',?)").run(id,f.pilot,f.ship,f.system,faction,Number(risk),Date.now());return {encounter:id,risk};}
  if(!r||r.status!=='active'||r.ship!==f.ship||r.system!==f.system||r.id!==a.encounter)throw Error('Active patrol changed; refresh');
  if(a.action==='support-patrol'){
   const g=membership.get(f.pilot,r.id),now=Date.now();
   if(!g||(a.unit==null&&a.layer!=='sensor'&&g.support_ready>now))throw Error('Fleet support unavailable');
   const {power,allies,drones}=support(f,g),ally=allies.find(x=>x.pilot===a.target),k=a.layer;
   if(k==='sensor'){
    const mod=electronic(f,levels(f.pilot)).find(m=>m.sensor);
    if(!mod||!ally||a.unit!=null||ally.sensor||r.ewar_ready>now)throw Error('Select an active unboosted ally and a ready sensor booster');
    weapons.spend(f,mod.cost);
    const sensor=Math.round(mod.sensor/2);
    db.prepare('UPDATE world_npc_patrols SET ewar_ready=? WHERE id=?').run(now+10000,r.id);
    db.prepare('UPDATE world_npc_patrols SET sensor=? WHERE pilot=?').run(sensor,ally.pilot);
    db.prepare('UPDATE world_group_patrols SET sensor_source=? WHERE pilot=? AND team=?').run(f.pilot,ally.pilot,g.team);
    return {sensor,target:ally.pilot,cost:mod.cost};
   }
   if(a.unit!=null){
    const unit=drones.find(d=>d.id===a.unit&&d.supportLayer===k);
    if(!ally||!unit)throw Error('Select a deployed repair drone and active ally');
    const repaired=Math.min(unit.amount,ally.max[k]-ally.hp[k]);
    if(!repaired)throw Error('Ally already at capacity');
    resources.cycleSupport(unit.id,now);
    ally.hp[k]+=repaired;
    put.run(ally.ship,ally.hp.shield,ally.hp.armor,ally.hp.hull);
    db.prepare('UPDATE world_group_patrols SET repaired=repaired+? WHERE pilot=?').run(repaired,f.pilot);
    return {repaired,target:a.target,layer:k,unit:unit.id};
   }
   if(!ally||!['shield','armor','capacitor','energy'].includes(k)||!power[k])throw Error('Check ally and fitted support module');
   const d=ally.hp,repaired=Math.min(power[k],ally.max[k]-d[k]);
   if(!repaired)throw Error('Ally already at capacity');
   if(k==='capacitor'||k==='energy'){
    weapons.spend(f,repaired);
    if(k==='energy')weapons.restore(ally,repaired);
    else db.prepare('UPDATE world_group_patrols SET buffer=buffer+? WHERE pilot=?').run(repaired,ally.pilot);
    db.prepare('UPDATE world_group_patrols SET sent=sent+?,support_ready=? WHERE pilot=?').run(repaired,now+5000,f.pilot);
    return {transferred:repaired,target:a.target,layer:k};
   }
   weapons.spend(f,Math.ceil(repaired/2));
   d[k]+=repaired;put.run(ally.ship,d.shield,d.armor,d.hull);
   db.prepare('UPDATE world_group_patrols SET repaired=repaired+?,support_ready=? WHERE pilot=?').run(repaired,now+5000,f.pilot);
   return {repaired,target:a.target,layer:k};
  }
  if(a.action==='retreat-patrol'){finish(f,r,'retreated',r.hp);return {retreated:true};}
  const group=membership.get(f.pilot,r.id);
  const target=opponent(r,group?.wave),res=factions.resist(target),skills=levels(f.pilot);
  const mods=fitted.all(f.ship).map(m=>m.asset);
  if(a.action==='convert-signal'){
   const dampen=conversion(group,r);
   if(!dampen||a.signal!==r.signal)throw Error('Signal changed or shared with another contributor');
   setSignal(r,group,0,dampen);
   return {dampen};
  }
  if(a.action==='ewar-patrol'){
   const mod=electronic(f,skills).find(m=>m.asset===a.asset),now=Date.now();
   if(!mod||r.ewar_ready>now)throw Error('Electronic module missing or cycling');
   if(mod.paint||mod.web||mod.tackle){
    if(r.paint||r.web||r.tackle)throw Error('Fleet effect already active');
    if(mod.tackle&&r.disruption==='neutralize')throw Error('Escort already neutralized');
    if(mod.tackle&&!r.escort)throw Error('Escort already destroyed');
    weapons.spend(f,mod.cost);
    field(r,group,mod.paint||0,mod.web||0,mod.tackle||0);
    db.prepare('UPDATE world_npc_patrols SET ewar_ready=? WHERE id=?').run(now+10000,r.id);
    if(group)db.prepare('UPDATE world_group_patrols SET pending_field=1 WHERE pilot=?').run(f.pilot);
    return mod;
   }
   if(mod.recover||mod.sensor){
    if(mod.sensor){
     if(r.sensor)throw Error('Sensor boost already active');
     weapons.spend(f,mod.cost);
     db.prepare('UPDATE world_npc_patrols SET sensor=?,ewar_ready=? WHERE id=?').run(mod.sensor,now+10000,r.id);
     return {sensor:mod.sensor};
    }
    if(mod.nos&&r.nos_used)throw Error('Already drained this wave');
    if(!mod.nos&&!mod.charges)throw Error('Load Cap Booster 50 into cargo');
    const recovered=weapons.recover(f,mod.recover);
    if(!mod.nos)db.prepare("UPDATE world_ship_cargo SET amount=amount-1 WHERE ship=? AND hold='cargo' AND asset='Cap Booster 50'").run(f.ship);
    db.prepare('UPDATE world_npc_patrols SET nos_used=MAX(nos_used,?),ewar_ready=? WHERE id=?').run(Number(!!mod.nos),now+10000,r.id);
    return {recovered};
   }
   if(mod.disruption==='neutralize'&&r.tackle)throw Error('Escort already suppressed');
   if(r.dampen||r.signal>=jamCap(group)||(mod.dampen&&r.signal))throw Error('Electronic effect already committed');
   weapons.spend(f,mod.cost);
   const signal=Math.min(jamCap(group),Math.round((r.signal+mod.signal)*100)/100);
   setSignal(r,group,signal,mod.dampen,mod.disruption);
   db.prepare('UPDATE world_npc_patrols SET ewar_ready=? WHERE id=?').run(now+10000,r.id);
   if(group)db.prepare('UPDATE world_group_patrols SET pending_jam=1 WHERE pilot=?').run(f.pilot);
   return {signal,dampen:mod.dampen,cost:mod.cost};
  }
  if(a.action==='drone-strike'&&['jam','dampen'].includes(a.target)){
   const unit=resources.units(f.ship).find(d=>d.id===a.unit&&d.deployed&&d.ecm);
   if(!unit||r.dampen||(a.target==='dampen'&&r.signal)||r.signal>=jamCap(group))throw Error('Deploy an ECM drone or use the charged jam first');
   resources.cycleSupport(unit.id,Date.now());
   const trait=SHIPS[f.hull].ecmDroneBonus;
   const power=unit.ecm*signalFactor(skills)*(1+(trait?.perLevel||0)*(skills[trait?.skill]||0));
   const dampen=a.target==='dampen'?Math.min(50,Math.round(power*20)):0;
   const signal=dampen?0:Math.min(jamCap(group),Math.round((r.signal+power)*100)/100);
   setSignal(r,group,signal,dampen);
   if(group)db.prepare('UPDATE world_group_patrols SET pending_jam=1 WHERE pilot=?').run(f.pilot);
   return {signal,dampen,unit:unit.id};
  }
  const reduced=adapted(group,r);
  const primaryDamage=n=>reduced&&n>0?Math.max(1,Math.round(n*.6)):n;
  const intercept=a.action==='fire-patrol'&&a.target==='escort';
  if(a.action==='fire-patrol'&&a.target!==undefined&&!['primary','escort'].includes(a.target))throw Error('Invalid patrol target');
  if(intercept&&(!r.escort||!(r.web||r.sensor)))throw Error('Live escort and a web or sensor boost required');
  const quality=perks(f.pilot);
  const droneHit=damage=>Math.ceil(damage*(1+.05*(quality.drones||0)));
  let shot,dealt,left=r.hp;
  if(a.action==='drone-strike'){
   if(typeof a.unit!=='string'||!a.unit||!['primary','escort'].includes(a.target))throw Error('Select a drone and target');
   const escort=a.target==='escort';
   if(escort&&!r.escort)throw Error('Escort already destroyed');
   const damage=droneHit(resources.volley(f,skills,mods,res,a.unit));
   dealt=escort?Math.min(r.escort,damage):Math.min(r.hp,primaryDamage(damage));
   shot={unit:a.unit,target:a.target,droneDamage:dealt};
   if(!escort)left-=dealt;
  }else{
   if(a.action!=='fire-patrol')throw Error('Unknown combat action');
   shot={...weapons.act(f,{...a,action:'practice-fire'}),practice:false};
   const charge=ammo[shot.ammo],mult=1-charge.profile.reduce((n,x,i)=>n+x*res[i],0);
   const factor=require('./expansion-v03d3').weaponFactor({skills,ship:f.hull},shot.weapon);
   const raw=SHIPS[f.hull].dps*(1+damageTraining(skills)+Math.max(0,Number(MODULES[shot.weapon]?.[5])||0)*factor)*charge.damage;
   const effects=defenses(r,group,mods);
   const missile=require('./expansion-v03d3').family(shot.weapon)==='missile';
   shot.enhancement=missile?effects.missileBonus:effects.turretBonus;
   shot.interference=effects.interference;
   const damage=Math.max(1,Math.round(raw*mult*(1+.05*(quality.weapons||0))*(1+shot.enhancement/100)*(1-shot.interference/100)));
   if(intercept){
    shot.target='escort';shot.droneDamage=0;
    dealt=Math.min(r.escort,5,damage);
   }else{
    const direct=Math.min(r.hp,primaryDamage(damage));
    shot.droneDamage=direct===r.hp?0:Math.min(r.hp-direct,primaryDamage(droneHit(resources.volley(f,skills,mods,res))));
    dealt=direct+shot.droneDamage;left-=dealt;
   }
  }
  const primary=left<r.hp;
  if(primary&&group?.wave===4){
   shot.adapted=reduced;
   db.prepare('UPDATE world_group_patrols SET last_primary=(pilot=?) WHERE team=?').run(f.pilot,group.team);
  }
  if(shot.target==='escort'&&r.web){
   shot.fieldBonus=Math.min(r.escort-dealt,Math.ceil(dealt*r.web/100));
   dealt+=shot.fieldBonus;
  }
  if(primary&&(r.paint||r.web)){
   shot.fieldBonus=Math.min(left,Math.ceil(dealt*(r.paint||r.web)/100));
   left-=shot.fieldBonus;dealt+=shot.fieldBonus;
  }
  if(r.sensor&&(primary||intercept)){
   shot.sensorBonus=Math.min(primary?left:r.escort-dealt,Math.ceil(dealt*r.sensor/100));
   if(primary)left-=shot.sensorBonus;
   dealt+=shot.sensorBonus;
   db.prepare('UPDATE world_npc_patrols SET sensor=0 WHERE id=?').run(r.id);
   if(group?.sensor_source){
    if(shot.sensorBonus>0||intercept)db.prepare('UPDATE world_group_patrols SET jams=jams+1 WHERE team=? AND pilot=?').run(group.team,group.sensor_source);
    db.prepare('UPDATE world_group_patrols SET sensor_source=NULL WHERE encounter=?').run(r.id);
   }
  }
  if(shot.target==='escort'){
    r.escort-=dealt;
    if(group)db.prepare("UPDATE world_npc_patrols SET escort=? WHERE status='active' AND id IN (SELECT encounter FROM world_group_patrols WHERE team=?)").run(r.escort,group.team);
    else db.prepare('UPDATE world_npc_patrols SET escort=? WHERE id=?').run(r.escort,r.id);
  }
  const regroup=group?.wave===3&&!r.regrouped&&left>0&&left<=target.maxHp*group.size/2;
  if(regroup&&r.escort&&!suppressed(r)&&r.signal<jamCap(group)){
   shot.regroup=Math.ceil(target.maxHp*group.size*.1);
   left+=shot.regroup;
  }
  const spent=r.web||(primary&&r.paint)||r.tackle;
  if(spent||regroup){
   const remaining=r.escort?Math.max(0,r.tackle-1):0;
   field(r,group,primary?0:r.paint,0,remaining,regroup?1:r.regrouped);
   if(group&&spent){
    const helped=shot.fieldBonus>0||(intercept&&r.web)||(r.tackle&&left&&r.escort&&r.signal<jamCap(group));
    if(helped||!remaining)db.prepare('UPDATE world_group_patrols SET jams=jams+pending_field*?,pending_field=0 WHERE team=?').run(helped?1:0,group.team);
   }
  }
  if(group){
   if(left&&left<r.hp&&!suppressed(r)&&repairTurn(group,r)&&r.signal<jamCap(group)&&r.disruption!=='guidance'){
    shot.escortRepair=Math.min(2*group.size,Math.floor(dealt/2));
    left+=shot.escortRepair;
   }
   const result=strike(f,r,target,dealt,left,shot,group);
   if(!left)return result;
  }
  if(!left){const n=balance.get(f.pilot)?.amount||0;if(n+target.bounty>MAX)throw Error('Wallet limit reached');setBalance.run(n+target.bounty,f.pilot);finish(f,r,'victory',0,target.bounty);onVictory(f);return {dealt,bounty:target.bounty,victory:true,shot,...(r.risk?{wreck:wrecks.npc(f,r)}:{})};}
  if(group)db.prepare('UPDATE world_group_patrols SET turns=turns+1 WHERE team=?').run(group.team);
  if(r.dampen||r.signal>=jamCap(group)){
   if(!r.dampen&&r.escort&&jamCrew(group,r)>=2){
    shot.escortOverload=Math.min(5,r.escort);
    db.prepare("UPDATE world_npc_patrols SET escort=? WHERE status='active' AND id IN (SELECT encounter FROM world_group_patrols WHERE team=?)").run(r.escort-shot.escortOverload,group.team);
   }
   setSignal(r,group,0);
   if(group)db.prepare('UPDATE world_group_patrols SET jams=jams+pending_jam,pending_jam=0 WHERE team=?').run(group.team);
   if(!r.dampen){
    db.prepare('UPDATE world_npc_patrols SET hp=? WHERE pilot=?').run(left,f.pilot);
    return {dealt,incoming:0,jammed:true,shot};
   }
   shot.dampened=r.dampen;
  }
  if(!suppressed(r)&&siphon(group,r)&&(!r.dampen||r.disruption==='tracking')){
   shot.drained=Math.min(defenses(r,group,mods).siphonLimit,weapons.capacitor(f).charge);
   weapons.spend(f,shot.drained);
  }
  shot.surge=!suppressed(r)&&surge(group,r)&&r.disruption!=='tracking';
  const boost=Math.min(10,group?.buffer||0);
  if(boost)db.prepare('UPDATE world_group_patrols SET buffer=buffer-? WHERE pilot=?').run(boost,f.pilot);
  const d=hp(f,max(f,skills));
  const impact=target.dps*5*(1-r.dampen/100)*(shot.surge?1.5:1)*(r.escort&&!r.tackle?1:.7)*(1-skillBonus(skills,'defense'))*(1-boost*.03);
  const incoming=require('./defense').patrolHit(d,f.hull,SHIPS[f.hull],skills,
   fitted.all(f.ship).map(x=>x.asset),MODULES,impact,target.damageProfile,r.risk);
  shot.droneHit=resources.expose(f,skills,impact,r.risk,shot.unit);
  if(r.risk&&d.hull===0){finish(f,r,'defeated',left);return {dealt,incoming,defeated:true,shot,...wrecks.destroy(f,r,'NPC Patrol')};}
  put.run(f.ship,d.shield,d.armor,d.hull);if(d.hull===1){finish(f,r,'defeated',left);return {dealt,incoming,defeated:true,shot};}
  db.prepare('UPDATE world_npc_patrols SET hp=? WHERE pilot=?').run(left,f.pilot);return {dealt,incoming,shot};
 }
 return {state,act,guard,active};
}
module.exports={open};
