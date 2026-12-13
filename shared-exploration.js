'use strict';
// Shared exploration: bounded per-system UTC-day stocks, no background work.
// All mutation calls are inside shared-economy's receipt transaction.
const {SYSTEMS,SHIPS,ITEMS}=require('./game');
const ice=require('./ice-mining'), DAY=86400000;
const exploration=require('./exploration'), PROBE='Core Scanner Probe I';
const types={data:{asset:'Burned Logic Circuit',capacity:10,quantity:3,analyzer:'Data Analyzer I'},relic:{asset:'Armor Plates',capacity:10,quantity:3,analyzer:'Relic Analyzer I'}};
function open(db,fitting,add){
 db.exec(`CREATE TABLE IF NOT EXISTS world_exploration_stock(system TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('data','relic','ice')),day INTEGER NOT NULL,remaining INTEGER NOT NULL CHECK(remaining>=0 AND remaining<=120),PRIMARY KEY(system,kind));
 CREATE TABLE IF NOT EXISTS world_exploration_ops(pilot TEXT PRIMARY KEY REFERENCES world_flight_pilots(pilot),ship TEXT NOT NULL REFERENCES world_owned_ships(id),system TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('data','relic','ice')),day INTEGER NOT NULL,ready_at INTEGER NOT NULL,quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 120));`);
 const op=db.prepare('SELECT * FROM world_exploration_ops WHERE pilot=?'), stock=db.prepare('SELECT * FROM world_exploration_stock WHERE system=? AND kind=?'), put=db.prepare('INSERT INTO world_exploration_stock VALUES(?,?,?,?) ON CONFLICT(system,kind) DO UPDATE SET day=excluded.day,remaining=excluded.remaining'), modules=db.prepare('SELECT asset FROM world_ship_modules WHERE ship=?'), cargo=db.prepare("SELECT amount FROM world_ship_cargo WHERE ship=? AND hold='cargo' AND asset=?");
 const day=now=>Math.floor(now/DAY), iceEligible=f=>SYSTEMS[f.system].sec>=.8&&!SYSTEMS[f.system].wormholeClass;
 function spec(f,kind){if(kind==='ice'){if(!iceEligible(f))throw Error('Ice deposits require eligible high-security space');return {asset:SYSTEMS[f.system].reference?.region==='Lonetrek'?ice.WHITE:ice.ICE,capacity:ice.CAP,quantity:1};}if(!Object.hasOwn(types,kind))throw Error('Invalid exploration site type');return types[kind];}
 function site(f,kind,now=Date.now()){const s=spec(f,kind),r=stock.get(f.system,kind);return {kind,asset:s.asset,capacity:s.capacity,remaining:r?.day===day(now)?r.remaining:s.capacity,resetAt:(day(now)+1)*DAY};}
 function profile(f){
  const skills={Astrometrics:0,Exploration:0,...fitting.levels(f.pilot)};
  const ship=f.hull,list=modules.all(f.ship).map(x=>x.asset);
  const pilot={ship,skills,modules:list};
  const scanMs=1000*exploration.stats(pilot).scanSeconds;
  return kind=>{
   const missing=[],requires=kind==='ice'?{'Ice Harvesting':1}:{Astrometrics:1,Exploration:1};
   const needsTraining=Object.keys(requires).filter(k=>!skills[k]);
   for(const skill of needsTraining)missing.push(skill+' I');
   let duration;
   if(kind==='ice'){
    if(!ice.fitted(list))missing.push('ice laser or harvester');
    if(fitting.holds(f).oreHold<ice.VOLUME)missing.push('larger ore hold');
    duration=1000*ice.duration(pilot,SHIPS[ship]);
   }else{
    for(const asset of ['Core Probe Launcher I',types[kind].analyzer])
     if(!list.includes(asset))missing.push(asset);
    const reduction=kind==='relic'?400*(skills['Relic Analysis']||0):0;
    duration=Math.max(1000,Math.round(scanMs-reduction));
   }
   return {duration,missing,equipped:!missing.length,training:needsTraining.length?requires:null};
  };
 }
 function state(f){
  const pending=op.get(f.pilot),now=Date.now(),describe=profile(f);
  const kinds=['data','relic',...(iceEligible(f)?['ice']:[])];
  const probeStock=cargo.get(f.ship,PROBE)?.amount||0;
  return {pending:pending?{...pending,expired:pending.day!==day(now)}:null,
   sites:kinds.map(kind=>({...site(f,kind,now),...describe(kind),probeStock}))};
 }
 function guard(f){if(op.get(f.pilot))throw Error('Claim or cancel the exploration operation first');}
 function act(f,a){const now=Date.now(),d=day(now),pending=op.get(f.pilot);if(a.ship!==f.ship||f.docked||f.arrival_at)throw Error('Use the selected undocked ship');
 if(a.action==='cancel-exploration'){if(!pending||pending.ship!==f.ship||pending.system!==f.system)throw Error('No matching exploration operation');db.prepare('DELETE FROM world_exploration_ops WHERE pilot=?').run(f.pilot);return {cancelled:true};}
 if(a.action==='start-exploration'){if(pending)throw Error('Exploration already pending');const s=site(f,a.kind,now),def=spec(f,a.kind);const info=profile(f)(a.kind);if(!s.remaining||!info.equipped)throw Error('Site depleted or required equipment/skills missing');const duration=info.duration;if(now+duration>=s.resetAt)throw Error('Site resets before cycle completes');if(a.kind!=='ice'){const n=cargo.get(f.ship,PROBE)?.amount||0;if(!n)throw Error('Load scanner probes into ship cargo');db.prepare("UPDATE world_ship_cargo SET amount=amount-1 WHERE ship=? AND hold='cargo' AND asset=?").run(f.ship,PROBE);}
 const quantity=a.kind==='ice'?Math.min(s.remaining,modules.all(f.ship).filter(x=>[ice.LASER,ice.HARVESTER].includes(x.asset)).length):def.quantity;
 db.prepare('INSERT INTO world_exploration_ops VALUES(?,?,?,?,?,?,?)').run(f.pilot,f.ship,f.system,a.kind,d,now+duration,quantity);return {kind:a.kind,readyAt:now+duration,quantity};}
 if(a.action!=='claim-exploration'||!pending||pending.ship!==f.ship||pending.system!==f.system||pending.kind!==a.kind||pending.day!==d||pending.ready_at>now||!profile(f)(a.kind).equipped)throw Error('Exploration operation not ready or expired');
 const s=site(f,a.kind,now),count=a.kind==='ice'?Math.min(s.remaining,pending.quantity):s.remaining?pending.quantity:0,spent=a.kind==='ice'?count:count?1:0;
 if(count){add(f,s.asset,count);put.run(f.system,a.kind,d,s.remaining-spent);}db.prepare('DELETE FROM world_exploration_ops WHERE pilot=?').run(f.pilot);return {kind:a.kind,asset:s.asset,quantity:count,remaining:s.remaining-spent};}
 return {state,guard,act};
}
module.exports={open};
