'use strict';
const {miningDroneFactor}=require('./skill-effects');
// Shared resource stock is depleted only when a completed cycle is claimed.
// All mutation methods run inside the caller's SQLite transaction.
const {SYSTEMS,SHIPS,DRONES,ITEMS}=require('./game');
const CAPACITY=20000, RESPAWN_MS=15*60*1000, MAX=1000000000000000;
function open(db,fitting){
 db.exec(`CREATE TABLE IF NOT EXISTS world_asteroid_belts(system TEXT PRIMARY KEY,remaining INTEGER NOT NULL CHECK(remaining BETWEEN 0 AND 20000),respawn_at INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS world_ship_mining_drones(ship TEXT NOT NULL REFERENCES world_owned_ships(id),asset TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 5),PRIMARY KEY(ship,asset));`);
 db.exec(`CREATE TABLE IF NOT EXISTS world_mining_drone_units(id TEXT PRIMARY KEY,ship TEXT NOT NULL,asset TEXT NOT NULL,hp INTEGER NOT NULL CHECK(hp>0),FOREIGN KEY(ship,asset) REFERENCES world_ship_mining_drones(ship,asset) ON DELETE CASCADE);
 CREATE INDEX IF NOT EXISTS world_mining_drone_bay ON world_mining_drone_units(ship,asset);`);
 const miningUnitCount=db.prepare('SELECT count(*) n FROM world_mining_drone_units WHERE ship=? AND asset=?'),addMiningUnit=db.prepare('INSERT INTO world_mining_drone_units VALUES(?,?,?,?)');
 for(const row of db.prepare('SELECT ship,asset,amount FROM world_ship_mining_drones').all())if(DRONES[row.asset]?.yield>0){const count=miningUnitCount.get(row.ship,row.asset).n;for(let i=count;i<row.amount;i++)addMiningUnit.run(require('node:crypto').randomUUID(),row.ship,row.asset,DRONES[row.asset].hp);}
 db.exec(`CREATE TABLE IF NOT EXISTS world_drone_flights(
  ship TEXT PRIMARY KEY REFERENCES world_owned_ships(id) ON DELETE CASCADE,
  id TEXT NOT NULL UNIQUE, target TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity>0),
  started INTEGER NOT NULL, travel INTEGER NOT NULL CHECK(travel>0),cycles INTEGER NOT NULL DEFAULT 1 CHECK(cycles BETWEEN 1 AND 20))`);
 if(!db.prepare('PRAGMA table_info(world_drone_flights)').all().some(c=>c.name==='cycles'))db.exec('ALTER TABLE world_drone_flights ADD COLUMN cycles INTEGER NOT NULL DEFAULT 1');
 db.exec(`CREATE TABLE IF NOT EXISTS world_sortie_queue(
  id TEXT PRIMARY KEY,
  ship TEXT NOT NULL REFERENCES world_owned_ships(id) ON DELETE CASCADE,
  target TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity>0),
  cycles INTEGER NOT NULL DEFAULT 1 CHECK(cycles BETWEEN 1 AND 20),
  targets TEXT,
  queued_at INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN('queued','launched','cancelled','expired')));
 CREATE INDEX IF NOT EXISTS world_sortie_queue_ship ON world_sortie_queue(ship,status,queued_at);`);
 const queueInsert=db.prepare('INSERT INTO world_sortie_queue VALUES(?,?,?,?,?,?,?,?)');
 const queueNext=db.prepare("SELECT * FROM world_sortie_queue WHERE ship=? AND status='queued' ORDER BY queued_at,id LIMIT 1");
 const queueGet=db.prepare('SELECT * FROM world_sortie_queue WHERE id=?');
 const queueMark=db.prepare('UPDATE world_sortie_queue SET status=? WHERE id=?');
 const queueCount=db.prepare("SELECT COUNT(*) n FROM world_sortie_queue WHERE ship=? AND status='queued'");
 const queueList=db.prepare("SELECT id,target,quantity,cycles,queued_at FROM world_sortie_queue WHERE ship=? AND status='queued' ORDER BY queued_at,id");
 function queue(ship){return queueList.all(ship);}
 db.exec(`CREATE TABLE IF NOT EXISTS world_drone_payloads(
  flight TEXT NOT NULL REFERENCES world_drone_flights(id) ON DELETE CASCADE,
  slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 5),asset TEXT NOT NULL,
  planned INTEGER NOT NULL CHECK(planned>=0),amount INTEGER CHECK(amount BETWEEN 0 AND planned),unit TEXT,drone_damage INTEGER NOT NULL DEFAULT 0 CHECK(drone_damage>=0),drone_lost INTEGER NOT NULL DEFAULT 0 CHECK(drone_lost IN(0,1)),
  PRIMARY KEY(flight,slot))`);
 if(!db.prepare('PRAGMA table_info(world_drone_payloads)').all().some(c=>c.name==='unit'))db.exec('ALTER TABLE world_drone_payloads ADD COLUMN unit TEXT');
 if(!db.prepare('PRAGMA table_info(world_drone_payloads)').all().some(c=>c.name==='drone_damage'))db.exec('ALTER TABLE world_drone_payloads ADD COLUMN drone_damage INTEGER NOT NULL DEFAULT 0');
 if(!db.prepare('PRAGMA table_info(world_drone_payloads)').all().some(c=>c.name==='drone_lost'))db.exec('ALTER TABLE world_drone_payloads ADD COLUMN drone_lost INTEGER NOT NULL DEFAULT 0');
 db.exec(`CREATE TABLE IF NOT EXISTS world_drone_routes(
  flight TEXT NOT NULL,slot INTEGER NOT NULL,target TEXT NOT NULL,travel INTEGER NOT NULL,
  PRIMARY KEY(flight,slot),FOREIGN KEY(flight,slot) REFERENCES world_drone_payloads(flight,slot) ON DELETE CASCADE)`);
 const loads=db.prepare('SELECT p.slot,p.asset,p.planned,p.amount,p.unit,p.drone_damage,p.drone_lost,r.target,r.travel FROM world_drone_payloads p LEFT JOIN world_drone_routes r USING(flight,slot) WHERE p.flight=? ORDER BY p.slot');
 const miningRoster=db.prepare('SELECT id,asset,hp FROM world_mining_drone_units WHERE ship=? ORDER BY rowid'),getMiningUnit=db.prepare('SELECT hp FROM world_mining_drone_units WHERE id=?'),miningUnitForUnload=db.prepare('SELECT id FROM world_mining_drone_units WHERE ship=? AND asset=? ORDER BY hp,id LIMIT 1');
 function manifest(ship,id,quantity){
  const resting=Object.fromEntries(list.all(ship).map(d=>[d.asset,d.standby])),used={},units=miningRoster.all(ship).filter(d=>{const n=used[d.asset]||0;used[d.asset]=n+1;return n>=(resting[d.asset]||0);});
  const total=units.reduce((sum,d)=>sum+DRONES[d.asset].yield,0);
  let weight=0,assigned=0;
  for(const [i,unit] of units.entries()){
   weight+=DRONES[unit.asset].yield;
   const share=Math.floor(quantity*weight/total);
   db.prepare('INSERT INTO world_drone_payloads(flight,slot,asset,planned,amount,unit) VALUES(?,?,?,?,NULL,?)').run(id,i+1,unit.asset,share-assigned,unit.id);
   assigned=share;
  }
 }
 function secure(f,wing,slot=null){
  if(!wing.payloads.length)manifest(f.ship,wing.id,wing.quantity);
  const now=Date.now();
  const ready=flight(f.ship,now).payloads.filter(d=>d.amount===null&&d.returnAt<=now&&(slot==null||slot===d.slot));
  if(!ready.length)throw Error('Payload already secured or mining incomplete');
  let total=0;
  for(const d of ready){
   const n=extract(f.system,d.planned,d.target);
   const unit=d.unit?miningRoster.all(f.ship).find(x=>x.id===d.unit):null;
   if(unit){const skill=fitting.levels(f.pilot)['Drone Durability']||0,damage=Math.max(1,Math.round((1+Math.ceil((d.travel||wing.travel)/5000))*(wing.cycles||1)*(1-.08*skill))),hp=unit.hp-damage,lost=hp<=0;
    if(lost){db.prepare('DELETE FROM world_mining_drone_units WHERE id=?').run(unit.id);const row=list.all(f.ship).find(x=>x.asset===unit.asset);if(row.amount===1)db.prepare('DELETE FROM world_ship_mining_drones WHERE ship=? AND asset=?').run(f.ship,unit.asset);else db.prepare('UPDATE world_ship_mining_drones SET amount=amount-1 WHERE ship=? AND asset=?').run(f.ship,unit.asset);}
    else db.prepare('UPDATE world_mining_drone_units SET hp=? WHERE id=?').run(hp,unit.id);
    db.prepare('UPDATE world_drone_payloads SET amount=?,drone_damage=?,drone_lost=? WHERE flight=? AND slot=?').run(n,Math.min(damage,unit.hp),Number(lost),wing.id,d.slot);
   }else db.prepare('UPDATE world_drone_payloads SET amount=? WHERE flight=? AND slot=?').run(n,wing.id,d.slot);
   total+=n;
  }
  return total;
 }
 function unload(f,wing,slot){
  if(slot!=null&&!wing.payloads.some(d=>d.slot===slot))throw Error('Payload unavailable');
  if(wing.payloads.some(d=>(slot==null||d.slot===slot)&&d.readyAt>Date.now()))throw Error('Drones still in flight');
  if(!wing.payloads.length||wing.payloads.some(d=>(slot==null||d.slot===slot)&&d.amount===null))secure(f,wing,slot);
  const selected=loads.all(wing.id).filter(d=>slot==null||d.slot===slot);
  if(!selected.length)throw Error('Payload unavailable');
  for(const d of selected)db.prepare('DELETE FROM world_drone_payloads WHERE flight=? AND slot=?').run(wing.id,d.slot);
  if(!loads.all(wing.id).length){finish(f.ship);pumpQueue(f);}
  return selected.reduce((sum,d)=>sum+d.amount,0);
 }
 const airborne=db.prepare('SELECT * FROM world_drone_flights WHERE ship=?');
 function flight(ship,now=Date.now()){
  const r=airborne.get(ship);
  if(!r)return null;
  const payloads=loads.all(r.id).map(d=>{
   const travel=d.travel||r.travel,arrival=r.started+travel,returnAt=arrival+10000*(r.cycles||1),readyAt=returnAt+travel;
   return {...d,hp:d.unit?(getMiningUnit.get(d.unit)?.hp||0):null,maxHp:d.unit?DRONES[d.asset].hp:null,target:d.target||r.target,returnAt,readyAt,phase:now<arrival?'Outbound':now<returnAt?'Mining':now<readyAt?'Returning':'Ready'};
  });
  const pending=payloads.filter(d=>d.amount===null);
  const quantity=payloads.length?payloads.reduce((n,d)=>n+(d.amount??d.planned),0):r.quantity;
  const readyAt=payloads.length?Math.max(...payloads.map(d=>d.readyAt)):r.started+2*r.travel+10000*(r.cycles||1);
  const returnAt=pending.length?Math.min(...pending.map(d=>d.returnAt)):r.started+r.travel+10000*(r.cycles||1);
  const phases=new Set(payloads.map(d=>d.phase));
  return {...r,quantity,payloads,secured:!!payloads.length&&!pending.length,returnAt,readyAt,
   phase:phases.size>1?'Split flight':payloads[0]?.phase||(now>=readyAt?'Ready':'In flight')};
 }
 function launch(f,target,quantity,targets,cycles=1){
  if(!Number.isInteger(cycles)||cycles<1||cycles>20)throw Error('Choose 1–20 autonomous extraction cycles');
  const rock=belt(f.system).asteroids.find(x=>x.id===target);
  if(!rock?.remaining)throw Error('Select an asteroid with ore remaining');
  const travel=Math.ceil(rock.distance/5)*5000;
  db.prepare('INSERT INTO world_drone_flights(ship,id,target,quantity,started,travel,cycles) VALUES(?,?,?,?,?,?,?)').run(f.ship,require('node:crypto').randomUUID(),target,quantity,Date.now(),travel,cycles);
  manifest(f.ship,airborne.get(f.ship).id,quantity);
  if(targets!=null){
   const wing=flight(f.ship),rocks=belt(f.system).asteroids;
   if(!Array.isArray(targets)||targets.length!==wing.payloads.length)throw Error('Choose one target per drone');
   for(const d of wing.payloads){
    const dest=rocks.find(x=>x.id===targets[d.slot-1]);
    if(!dest?.remaining)throw Error('Select an asteroid with ore remaining');
    db.prepare('INSERT INTO world_drone_routes VALUES(?,?,?,?)').run(wing.id,d.slot,dest.id,Math.ceil(dest.distance/5)*5000);
    const amount=Math.min(dest.remaining,d.planned);
    dest.remaining-=amount;
    db.prepare('UPDATE world_drone_payloads SET planned=? WHERE flight=? AND slot=?').run(amount,wing.id,d.slot);
   }
  }
  return flight(f.ship);
 }
 function finish(ship){db.prepare('DELETE FROM world_drone_flights WHERE ship=?').run(ship);}
function pumpQueue(f){
 let launched=null;
 while(!airborne.get(f.ship)){
  const entry=queueNext.get(f.ship);
  if(!entry)break;
  try{
   launched=launch(f,entry.target,entry.quantity,entry.targets?JSON.parse(entry.targets):null,entry.cycles);
   queueMark.run('launched',entry.id);
  }catch(e){queueMark.run('expired',entry.id);}
 }
 return launched;
}
function queueSortie(f,target,quantity,cycles=1,targets=null){
 if(!Number.isInteger(cycles)||cycles<1||cycles>20)throw Error('Choose 1–20 autonomous extraction cycles');
 if(!Number.isSafeInteger(quantity)||quantity<1)throw Error('Invalid ore quantity');
 const rock=belt(f.system).asteroids.find(x=>x.id===target);
 if(!rock?.remaining)throw Error('Select an asteroid with ore remaining');
 if(queueCount.get(f.ship).n>=8)throw Error('Sortie queue full');
 const id=require('node:crypto').randomUUID();
 queueInsert.run(id,f.ship,target,quantity,cycles,targets==null?null:JSON.stringify(targets),Date.now(),'queued');
 return pumpQueue(f);
}
function cancelQueued(f,id){
 const entry=queueGet.get(id);
 if(!entry||entry.ship!==f.ship||entry.status!=='queued')throw Error('Queued sortie unavailable');
 queueMark.run('cancelled',id);
 return queueList.all(f.ship);
}
 const beltRow=db.prepare('SELECT remaining,respawn_at FROM world_asteroid_belts WHERE system=?');
 const writeBelt=db.prepare('INSERT INTO world_asteroid_belts VALUES(?,?,?) ON CONFLICT(system) DO UPDATE SET remaining=excluded.remaining,respawn_at=excluded.respawn_at');
 db.exec(`CREATE TABLE IF NOT EXISTS world_belt_distribution(
  system TEXT PRIMARY KEY REFERENCES world_asteroid_belts(system) ON DELETE CASCADE,
  near INTEGER NOT NULL CHECK(near BETWEEN 0 AND 4500),
  middle INTEGER NOT NULL CHECK(middle BETWEEN 0 AND 6500),
  far INTEGER NOT NULL CHECK(far BETWEEN 0 AND 9000))`);
 const distribution=db.prepare('SELECT near,middle,far FROM world_belt_distribution WHERE system=?');
 const save=db.prepare('INSERT INTO world_belt_distribution VALUES(?,?,?,?) ON CONFLICT(system) DO UPDATE SET near=excluded.near,middle=excluded.middle,far=excluded.far');
 function belt(system,now=Date.now()){
  const r=beltRow.get(system),waiting=r?.remaining===0&&now<r.respawn_at;
  const remaining=!r||(!r.remaining&&!waiting)?CAPACITY:r.remaining;
  const stored=distribution.get(system);
  // Older saves only have a total. Fill nearest first without creating ore.
  const known=stored&&stored.near+stored.middle+stored.far===remaining;
  const amounts=known?[stored.near,stored.middle,stored.far]:null;
  let left=remaining;
  const asteroids=[4500,6500,9000].map((capacity,i)=>{
   const amount=amounts?amounts[i]:Math.min(capacity,left);
   left-=amount;
   return {id:'rock-'+(i+1),distance:[5,12,18][i],capacity,remaining:amount};
  });
  return {system,ore:SYSTEMS[system].ore,capacity:CAPACITY,remaining,respawnAt:waiting?r.respawn_at:0,asteroids};
 }
 function extract(system,planned,target){
  const now=Date.now(),b=belt(system,now);
  let q=0;
  // Only cycles started before target selection was introduced may span rocks.
  for(const rock of b.asteroids){
   if(target&&rock.id!==target)continue;
   const take=Math.min(planned-q,rock.remaining);
   rock.remaining-=take;q+=take;
  }
  if(q){
   writeBelt.run(system,b.remaining-q,b.remaining===q?now+RESPAWN_MS:0);
   save.run(system,...b.asteroids.map(x=>x.remaining));
  }
  return q;
 }
 db.exec(`CREATE TABLE IF NOT EXISTS world_drone_standby(
  ship TEXT NOT NULL,asset TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 5),
  PRIMARY KEY(ship,asset),FOREIGN KEY(ship,asset) REFERENCES world_ship_mining_drones(ship,asset) ON DELETE CASCADE)`);
 const list=db.prepare(`SELECT w.asset,w.amount,coalesce(r.amount,0) standby
  FROM world_ship_mining_drones w LEFT JOIN world_drone_standby r USING(ship,asset)
  WHERE w.ship=? ORDER BY w.asset`);
 db.exec('CREATE TABLE IF NOT EXISTS world_drone_cycles(ship TEXT PRIMARY KEY REFERENCES world_owned_ships(id) ON DELETE CASCADE,ready_at INTEGER NOT NULL)');
 const cycle=db.prepare('SELECT ready_at FROM world_drone_cycles WHERE ship=?');
 const setCycle=db.prepare('INSERT INTO world_drone_cycles VALUES(?,?) ON CONFLICT(ship) DO UPDATE SET ready_at=excluded.ready_at');
 // The bay remains the inventory authority. Individual combat records cascade on hull loss.
 db.exec(`CREATE TABLE IF NOT EXISTS world_combat_drones(
  id TEXT PRIMARY KEY,ship TEXT NOT NULL,asset TEXT NOT NULL,hp INTEGER NOT NULL CHECK(hp>0),
  deployed INTEGER NOT NULL CHECK(deployed IN (0,1)),
  FOREIGN KEY(ship,asset) REFERENCES world_ship_mining_drones(ship,asset) ON DELETE CASCADE);
  CREATE INDEX IF NOT EXISTS world_combat_bay ON world_combat_drones(ship,asset);`);
 if(!db.prepare('PRAGMA table_info(world_combat_drones)').all().some(c=>c.name==='ready_at'))
  db.exec('ALTER TABLE world_combat_drones ADD COLUMN ready_at INTEGER NOT NULL DEFAULT 0');
 const roster=db.prepare('SELECT id,asset,hp,deployed,ready_at AS readyAt FROM world_combat_drones WHERE ship=? ORDER BY rowid');
 const addUnit=db.prepare('INSERT INTO world_combat_drones(id,ship,asset,hp,deployed) VALUES(?,?,?,?,?)');
 function assign(ship,asset,deployed=true){
  addUnit.run(require('node:crypto').randomUUID(),ship,asset,DRONES[asset].hp,Number(deployed));
 }
 for(const row of db.prepare(`SELECT w.ship,w.asset,w.amount,coalesce(r.amount,0) resting,
  (SELECT count(*) FROM world_combat_drones d WHERE d.ship=w.ship AND d.asset=w.asset) assigned
  FROM world_ship_mining_drones w LEFT JOIN world_drone_standby r USING(ship,asset)`).all()){
  if(DRONES[row.asset]?.dps||DRONES[row.asset]?.supportLayer||DRONES[row.asset]?.ecm)for(let i=row.assigned;i<row.amount;i++)assign(row.ship,row.asset,i>=row.amount-row.resting);
 }
 function units(ship){
  return roster.all(ship).map(d=>({...d,maxHp:DRONES[d.asset].hp,supportLayer:DRONES[d.asset].supportLayer,ecm:DRONES[d.asset].ecm}));
 }
 function supportWing(f,skills){
  return units(f.ship).filter(d=>d.deployed&&d.supportLayer).map(d=>{
   const spec=DRONES[d.asset];
   const amount=Math.round(spec.supportAmount*(1+.05*(skills['Drone Interfacing']||0))*
    require('./skill-effects').droneFactor(skills,d.asset,spec));
   return {...d,amount};
  });
 }
 function cycleSupport(id,now){
  const result=db.prepare('UPDATE world_combat_drones SET ready_at=? WHERE id=? AND deployed=1 AND ready_at<=?').run(now+5000,id,now);
  if(result.changes!==1)throw Error('Drone cycling');
 }
 function repairCost(ship){return units(ship).reduce((n,d)=>n+d.maxHp-d.hp,0)+miningRoster.all(ship).reduce((n,d)=>n+DRONES[d.asset].hp-d.hp,0);}
 function repair(ship){
  for(const d of units(ship))db.prepare('UPDATE world_combat_drones SET hp=? WHERE id=?').run(d.maxHp,d.id);
  for(const d of miningRoster.all(ship))db.prepare('UPDATE world_mining_drone_units SET hp=? WHERE id=?').run(DRONES[d.asset].hp,d.id);
 }
 function expose(f,skills,impact,risk,attacker){
  const unit=units(f.ship).find(d=>d.deployed&&(!attacker||d.id===attacker));
  if(!unit)return null;
  const damage=Math.max(1,Math.round(impact*(1-.08*(skills['Drone Durability']||0))));
  const hp=Math.max(risk?0:1,unit.hp-damage);
  const row=list.all(f.ship).find(d=>d.asset===unit.asset);
  if(!hp){
   db.prepare('DELETE FROM world_combat_drones WHERE id=?').run(unit.id);
   if(row.amount===1)db.prepare('DELETE FROM world_ship_mining_drones WHERE ship=? AND asset=?').run(f.ship,unit.asset);
   else db.prepare('UPDATE world_ship_mining_drones SET amount=amount-1 WHERE ship=? AND asset=?').run(f.ship,unit.asset);
  }else{
   db.prepare('UPDATE world_combat_drones SET hp=?,deployed=? WHERE id=?').run(hp,Number(hp>1),unit.id);
   if(hp===1)standby(f.ship,unit.asset,row.standby+1);
  }
  return {id:unit.id,asset:unit.asset,damage:unit.hp-hp,hp,destroyed:!hp};
 }
 function volley(f,skills,modules,resist,unitId=null){
  const now=Date.now();
  if(!unitId&&cycle.get(f.ship)?.ready_at>now)return 0;
  const profile=require('./combat-profile'),effects=require('./skill-effects');
  const bonus=modules.reduce((n,k)=>{
   const m=require('./game').MODULES[k];
   return n+(m[4]==='droneDps'?m[5]:0);
  },0);
  const factor=(1+.1*(skills.Drones||0)+.1*(skills['Drone Interfacing']||0)+bonus)*
   require('./expansion-v03d3').droneFactor({ship:f.hull,skills});
  let damage=0;
  const wing=units(f.ship).filter(d=>!d.supportLayer&&!d.ecm&&d.deployed&&d.readyAt<=now&&(!unitId||unitId===d.id));
  if(unitId&&!wing.length)throw Error('Drone missing, recalled or still cycling');
  for(const {id,asset} of wing){
   const d=DRONES[asset];
   const index=profile.TYPES.indexOf(profile.DRONE_TYPES[asset]);
   damage+=d.dps*factor*effects.droneFactor(skills,asset,d)*(1-resist[index]);
   db.prepare('UPDATE world_combat_drones SET ready_at=? WHERE id=?').run(now+5000,id);
  }
  if(damage&&!unitId)setCycle.run(f.ship,now+5000);
  return Math.round(damage);
 }
 function standby(ship,asset,n){
  if(!n)db.prepare('DELETE FROM world_drone_standby WHERE ship=? AND asset=?').run(ship,asset);
  else db.prepare('INSERT INTO world_drone_standby VALUES(?,?,?) ON CONFLICT(ship,asset) DO UPDATE SET amount=excluded.amount').run(ship,asset,n);
 }
 const balance=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const qty=(f,asset)=>balance.get(f.pilot,asset,f.system)?.amount||0;
 function drones(f,includeCatalog=true){if(!f.hull)return {units:[],miningUnits:[],miningRepairCost:0,combatReadyAt:0,flight:null,wing:[],count:0,volume:0,bandwidth:0,limit:0,bay:0,yield:0,offers:[],queue:[]};const l=fitting.levels(f.pilot),h=SHIPS[f.hull],wing=list.all(f.ship).map(x=>({...x,combat:DRONES[x.asset].dps>0,supportLayer:DRONES[x.asset].supportLayer,ecm:DRONES[x.asset].ecm})),count=wing.reduce((n,x)=>n+x.amount,0),volume=wing.reduce((n,x)=>n+x.amount*DRONES[x.asset].vol,0),bandwidth=wing.reduce((n,x)=>n+x.amount*DRONES[x.asset].bandwidth,0),base=wing.reduce((n,x)=>n+(x.amount-x.standby)*DRONES[x.asset].yield,0);const bonus=fitting.fitState(f,false).modules.reduce((n,m)=>{
  const spec=require('./game').MODULES[m.asset];
  return n+(spec[4]==='droneYield'?spec[5]:0);
 },0);
 const factor=require('./expansion-v03g81').factor({ship:f.hull,skills:l});
 return {units:units(f.ship),miningUnits:miningRoster.all(f.ship).map(d=>({...d,maxHp:DRONES[d.asset].hp})),miningRepairCost:miningRoster.all(f.ship).reduce((n,d)=>n+DRONES[d.asset].hp-d.hp,0),combatReadyAt:cycle.get(f.ship)?.ready_at||0,flight:flight(f.ship),wing,count,volume,bandwidth,limit:Math.min(5,l.Drones||0),bay:h.droneBay||0,bandwidthLimit:h.bandwidth||0,yield:Math.floor(base*miningDroneFactor(l)*(1+.1*(l.Drones||0)+.1*(l['Mining Drone Operation']||0)+bonus)*factor+1e-9),queue:queueList.all(f.ship),offers:includeCatalog?Object.entries(DRONES).filter(([k,d])=>(d.yield>0||d.dps>0||d.supportLayer||d.ecm)&&ITEMS[k]&&Number.isSafeInteger(ITEMS[k].price)&&ITEMS[k].price>0).map(([asset,d])=>({asset,price:ITEMS[asset].price,volume:d.vol,bandwidth:d.bandwidth,yield:d.yield,dps:d.dps,supportLayer:d.supportLayer,ecm:d.ecm,supportAmount:d.supportAmount,requires:d.requires,eligible:fitting.reqMet(l,d.requires),stock:qty(f,asset)})):[]};}
 function yieldCompare(f){
 if(!f.hull)return null;
 const l=fitting.levels(f.pilot),cur=drones(f,true);
 const factor=require('./expansion-v03g81').factor;
 const bonus=fitting.fitState(f,false).modules.reduce((n,m)=>{const spec=require('./game').MODULES[m.asset];return n+(spec[4]==='droneYield'?spec[5]:0);},0);
 const trainMult=miningDroneFactor(l)*(1+.1*(l.Drones||0)+.1*(l['Mining Drone Operation']||0)+bonus);
 const f0=factor({ship:f.hull,skills:l});
 const base=cur.wing.reduce((n,x)=>n+(x.amount-x.standby)*(DRONES[x.asset]?.yield||0),0);
 const active=cur.wing.reduce((n,x)=>n+(x.amount-x.standby),0);
 const drones_=cur.offers.filter(o=>o.yield>0).map(o=>({asset:o.asset,yield:Math.floor(active*o.yield*trainMult*f0+1e-9)})).sort((a,b)=>b.yield-a.yield);
 const hulls=Object.keys(SHIPS).filter(h=>SHIPS[h].droneBay>0).map(h=>({hull:h,yield:Math.floor(base*trainMult*factor({ship:h,skills:l})+1e-9)})).sort((a,b)=>b.yield-a.yield);
 return {current:cur.yield,activeDrones:active,hullFactor:f0,droneOptions:drones_,hullOptions:hulls};
}
function act(f,a){const command=['recall-drone','deploy-drone'].includes(a.action);
 if((!command&&!f.docked)||f.arrival_at||a.ship!==f.ship)throw Error('Dock with the selected ship to manage drones');const k=a.asset;if(typeof k!=='string'||!Object.hasOwn(DRONES,k)||!(DRONES[k].yield||DRONES[k].dps||DRONES[k].supportLayer||DRONES[k].ecm)||!Object.hasOwn(ITEMS,k))throw Error('Invalid drone');const d=DRONES[k],stock=qty(f,k),wing=drones(f,false),owned=wing.wing.find(x=>x.asset===k)?.amount||0;
 const resting=wing.wing.find(x=>x.asset===k)?.standby||0;
 if(command){
  const next=resting+(a.action==='recall-drone'?1:-1);
  if(!owned||next<0||next>owned)throw Error('No matching drone available');
  if(d.dps||d.supportLayer||d.ecm){
   const deploy=a.action==='deploy-drone';
   const unit=wing.units.find(x=>x.asset===k&&!!x.deployed!==deploy&&(a.unit==null||a.unit===x.id));
   if(!unit)throw Error('Drone assignment changed');
   if(deploy&&unit.hp===1)throw Error('Repair drone at station first');
   db.prepare('UPDATE world_combat_drones SET deployed=? WHERE id=?').run(Number(deploy),unit.id);
  }
  standby(f.ship,k,next);return;
 }
 if(a.action==='buy-drone'){const q=a.quantity,price=ITEMS[k].price,isk=balance.get(f.pilot,'ISK','global')?.amount||0;if(!Number.isSafeInteger(q)||q<1||q>100||price!==a.price||!Number.isSafeInteger(price*q)||price*q>isk||stock+q>MAX)throw Error('Invalid drone purchase or insufficient ISK');put.run(f.pilot,'ISK','global',isk-price*q);put.run(f.pilot,k,f.system,stock+q);return;}
 if(a.action==='load-drone'){if(!fitting.reqMet(fitting.levels(f.pilot),d.requires)||stock<1||wing.count>=wing.limit||wing.volume+d.vol>wing.bay||wing.bandwidth+d.bandwidth>wing.bandwidthLimit)throw Error('Drone skills, stock, bay or bandwidth insufficient');put.run(f.pilot,k,f.system,stock-1);db.prepare('INSERT INTO world_ship_mining_drones VALUES(?,?,1) ON CONFLICT(ship,asset) DO UPDATE SET amount=amount+1').run(f.ship,k);if(d.yield) addMiningUnit.run(require('node:crypto').randomUUID(),f.ship,k,d.hp);if(d.dps||d.supportLayer||d.ecm)assign(f.ship,k);return;}
 if(a.action==='unload-drone'){if(!owned||stock>=MAX)throw Error('No drone in bay or station full');if(d.yield){const unit=miningUnitForUnload.get(f.ship,k);if(unit)db.prepare('DELETE FROM world_mining_drone_units WHERE id=?').run(unit.id);}if(d.dps||d.supportLayer||d.ecm){
   const unit=wing.units.find(x=>x.asset===k&&!!x.deployed===!resting&&x.hp===x.maxHp);
   if(!unit)throw Error('Repair drones before unloading');
   db.prepare('DELETE FROM world_combat_drones WHERE id=?').run(unit.id);
  }
  if(resting)standby(f.ship,k,resting-1);if(owned===1)db.prepare('DELETE FROM world_ship_mining_drones WHERE ship=? AND asset=?').run(f.ship,k);else db.prepare('UPDATE world_ship_mining_drones SET amount=amount-1 WHERE ship=? AND asset=?').run(f.ship,k);put.run(f.pilot,k,f.system,stock+1);return;}
 throw Error('Unknown drone action');}
 return {supportWing,cycleSupport,units,expose,repairCost,repair,volley,belt,extract,drones,act,flight,launch,finish,secure,unload,queueSortie,pumpQueue,cancelQueued,queue,yieldCompare};
}
module.exports={open};
