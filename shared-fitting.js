'use strict';
const {bonus:skillBonus,preview:skillPreview}=require('./skill-effects');
// All mutations run inside the shared economy's receipt/transaction boundary.
const {travelFactor,holdCapacity,SHIPS,MODULES,ITEMS,SKILL_DATA,validateSharedFit}=require('./game');
const {laserFactor}=require('./mining-v03e3'),ice=require('./ice-mining');
const MAX=1000000000000000;
const skillBooks=Object.fromEntries(Object.entries(ITEMS).filter(([,item])=>item.skillbook&&SKILL_DATA[item.skillbook]).map(([asset,item])=>[item.skillbook,{asset,price:item.price}]));
const reqMet=(levels,req)=>Object.entries(req||{}).every(([k,v])=>(levels[k]||0)>=v);
function open(db){
 db.exec(`CREATE TABLE IF NOT EXISTS world_ship_modules(ship TEXT NOT NULL REFERENCES world_owned_ships(id),slot TEXT NOT NULL CHECK(slot IN('high','medium','low','rig')),position INTEGER NOT NULL CHECK(position>=0 AND position<32),asset TEXT NOT NULL,PRIMARY KEY(ship,slot,position));
 CREATE TABLE IF NOT EXISTS world_pilot_skills(pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),skill TEXT NOT NULL,level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 5),PRIMARY KEY(pilot,skill));
 CREATE TABLE IF NOT EXISTS world_pilot_training(pilot TEXT PRIMARY KEY REFERENCES world_flight_pilots(pilot),skill TEXT NOT NULL,target INTEGER NOT NULL CHECK(target BETWEEN 1 AND 5),ready_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS world_pilot_training_queue(pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 10),skill TEXT NOT NULL,target INTEGER NOT NULL CHECK(target BETWEEN 1 AND 5),ready_at INTEGER NOT NULL,PRIMARY KEY(pilot,position));`);
 const fitted=db.prepare('SELECT slot,position,asset FROM world_ship_modules WHERE ship=? ORDER BY slot,position');
 const getLevel=db.prepare('SELECT skill,level FROM world_pilot_skills WHERE pilot=?');
 const training=db.prepare('SELECT skill,target,ready_at AS readyAt FROM world_pilot_training WHERE pilot=?');
 const queue=db.prepare('SELECT position,skill,target,ready_at AS readyAt FROM world_pilot_training_queue WHERE pilot=? ORDER BY position');
 const clearQueue=db.prepare('DELETE FROM world_pilot_training_queue WHERE pilot=?');
 const seconds=(skill,target,levels)=>Math.ceil(300*SKILL_DATA[skill].rank*Math.pow(5.6,target-1)/(1+.02*(levels['Neural Calibration']||0)+skillBonus(levels,'training')));
 function projected(id){const l=levels(id);for(const t of [training.get(id),...queue.all(id)])if(t)l[t.skill]=t.target;return l;}
 const balance=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const levels=id=>Object.fromEntries(getLevel.all(id).map(r=>[r.skill,r.level]));
 function mastery(asset,levels){
  const {masteries,masteryFactor}=require('./weapon-runtime');
  if(!Object.hasOwn(masteries,asset))return undefined;
  const {skill,specialty}=masteries[asset];
  return {skill,level:levels[skill]||0,specialty,specialtyLevel:levels[specialty]||0,
   percent:Math.round(100*(masteryFactor(levels,asset)-1))};
 }
 function fitState(f,includeCatalog=true){const l=levels(f.pilot),mods=fitted.all(f.ship),h=SHIPS[f.hull],used=validateSharedFit(f.hull,mods.map(m=>m.asset),l),stock=includeCatalog?Object.fromEntries(db.prepare("SELECT asset,amount FROM world_ledger_balances WHERE owner=? AND location=? AND amount>0").all(f.pilot,f.system).map(r=>[r.asset,r.amount])):{};return {modules:mods.map(m=>({...m,mastery:mastery(m.asset,l)})),used,capacity:{...h.slots,cpu:h.cpu*(1+.05*(l['CPU Management']||0)),grid:h.grid*(1+.05*(l['Power Grid Management']||0)+.03*(l['Capacitor Systems']||0))},offers:includeCatalog?Object.entries(MODULES).filter(([asset,m])=>ITEMS[asset]&&Number.isSafeInteger(ITEMS[asset].price)&&ITEMS[asset].price>0).map(([asset,m])=>({asset,mastery:mastery(asset,l),slot:m[0],cpu:m[1],grid:m[2],requires:m[3],eligible:reqMet(l,m[3]),price:ITEMS[asset].price,stock:Object.hasOwn(stock,asset)?stock[asset]:0})):[]};}
 const forecasts=new Map();
 function skillState(id,includeCatalog=true){const l=levels(id),q=queue.all(id),current=training.get(id)||null,future={...l};
  for(const t of [current,...q])if(t)future[t.skill]=t.target;
  const state={levels:l,training:current,queue:q,queueLimit:10,offers:[]};
  if(!includeCatalog)return state;
  // Forecasts depend only on settled and projected skills. Never cache pilot timers.
  const key=JSON.stringify([l,future]);
  if(!forecasts.has(key)){
   if(forecasts.size>=16)forecasts.delete(forecasts.keys().next().value);
   forecasts.set(key,Object.freeze(Object.entries(SKILL_DATA).map(([skill,d])=>{const target=(l[skill]||0)+1,sp=300*d.rank*Math.pow(5.6,target-1),duration=target<=5?seconds(skill,target,l):0;return {skill,category:d.category,description:d.description,effectPreview:skillPreview(l,d,skill),level:l[skill]||0,requires:d.requires||{},eligible:(l[skill]||0)<5&&reqMet(l,d.requires),seconds:duration,spPerSecond:duration?Math.round(sp/duration*100)/100:0,book:skillBooks[skill]||null,queueEligible:(future[skill]||0)<5&&reqMet(future,d.requires),queueTarget:(future[skill]||0)+1,queueSeconds:(future[skill]||0)<5?seconds(skill,(future[skill]||0)+1,future):0};}).map(Object.freeze)));
  }
  state.offers=forecasts.get(key);
  return state;
 }
 function moduleBonus(f,effect,mods=fitted.all(f.ship)){
  return mods.reduce((sum,{asset})=>{
   const m=MODULES[asset];
   return sum+(m[4]===effect?m[5]:0);
  },0);
 }
 function travel(f){
  return travelFactor(SHIPS[f.hull],levels(f.pilot),moduleBonus(f,'travel'));
 }
 function holds(f){
  return holdCapacity(SHIPS[f.hull],levels(f.pilot),moduleBonus(f,'cargo'));
 }
 function preview(f,asset){
  if(typeof asset!=='string'||!Object.hasOwn(MODULES,asset))throw Error('Invalid module');
  const skills=levels(f.pilot),mods=[...fitted.all(f.ship),{asset}],h=SHIPS[f.hull];
  const eligible=reqMet(skills,MODULES[asset][3]);
  let used;
  try{used=validateSharedFit(f.hull,mods.map(m=>m.asset),skills);}
  catch(error){return {eligible,reason:error.message};}
  const moduleFactor=mastery(asset,skills)?require('./expansion-v03d3').weaponFactor({ship:f.hull,skills},asset):undefined;
  const maxHealth=require('./defense').sharedLimits(f.hull,h,skills,mods.map(m=>m.asset),MODULES);
  return {eligible,used,moduleFactor,maxHealth,holds:holdCapacity(h,skills,moduleBonus(f,'cargo',mods)),
   travel:travelFactor(h,skills,moduleBonus(f,'travel',mods))};
 }
 function miningBonus(f){
  const l=levels(f.pilot),h=SHIPS[f.hull],list=fitted.all(f.ship).map(m=>m.asset);
  const equipment=list.reduce((n,k)=>n+(MODULES[k][4]==='yield'?MODULES[k][5]:0),0);
  const skills=skillBonus(l,'mining')+.05*(l.Mining||0)+.03*(l['Mining Upgrades']||0)+.04*(l['Deep Core Mining']||0);
  const factor=ice.fitted(list)||h.iceSpecialist||h.droneMiningOnly?0:laserFactor({skills:l},h,f.hull,list);
  const reason=factor?'':h.droneMiningOnly?'Load mining drones':
   h.iceSpecialist?'Ore lasers unavailable on this ice hull':ice.fitted(list)?'Remove ice equipment to mine ore':
   h.miningBonus?'Fit a Strip Miner':'Fit a compatible mining laser';
  return {equipment,skills,factor,reason};
 }
 function act(f,a){const id=f.pilot,action=a.action,l=levels(id);
  if(action==='train-skill'){const k=a.skill;if(typeof k!=='string'||!Object.hasOwn(SKILL_DATA,k)||!reqMet(l,SKILL_DATA[k].requires)||(l[k]||0)>=5||training.get(id))throw Error('Skill unavailable or training already pending');const target=(l[k]||0)+1,readyAt=Date.now()+seconds(k,target,l)*1000;db.prepare('INSERT INTO world_pilot_training VALUES(?,?,?,?)').run(id,k,target,readyAt);return;}
  if(action==='queue-skill'){const k=a.skill,t=training.get(id),q=queue.all(id),future=projected(id);if(!t||q.length>=10||typeof k!=='string'||!Object.hasOwn(SKILL_DATA,k)||!reqMet(future,SKILL_DATA[k].requires)||(future[k]||0)>=5)throw Error('Skill unavailable or queue full');const target=(future[k]||0)+1,tail=q.at(-1)||t,position=q.length?q.at(-1).position+1:1;db.prepare('INSERT INTO world_pilot_training_queue VALUES(?,?,?,?,?)').run(id,position,k,target,Math.max(Date.now(),tail.readyAt)+seconds(k,target,future)*1000);return;}
  if(action==='clear-training-queue'){clearQueue.run(id);return;}
  // The economy transaction owns all promotions and the replay receipt.
  if(action==='claim-ready-skills'){
   const first=training.get(id),now=Date.now();
   if(!first||first.readyAt!==a.readyAt||first.skill!==a.skill||first.readyAt>now)
    throw Error('Training changed or incomplete. Refresh timing.');
   const pending=[first,...queue.all(id)];
   const save=db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?) ON CONFLICT(pilot,skill) DO UPDATE SET level=excluded.level');
   while(pending.length&&pending[0].readyAt<=now){
    const t=pending.shift();
    if(!Object.hasOwn(SKILL_DATA,t.skill)||(l[t.skill]||0)+1!==t.target||!reqMet(l,SKILL_DATA[t.skill].requires))throw Error('Skill training state conflict');
    save.run(id,t.skill,t.target);
    l[t.skill]=t.target;
   }
   db.prepare('DELETE FROM world_pilot_training WHERE pilot=?').run(id);
   clearQueue.run(id);
   const next=pending.shift();
   if(next){
    db.prepare('INSERT INTO world_pilot_training VALUES(?,?,?,?)').run(id,next.skill,next.target,next.readyAt);
    const insert=db.prepare('INSERT INTO world_pilot_training_queue VALUES(?,?,?,?,?)');
    pending.forEach((t,i)=>insert.run(id,i+1,t.skill,t.target,t.readyAt));
   }
   return;
  }
  if(action==='claim-skill'||action==='cancel-skill'){const t=training.get(id);if(!t)throw Error('No training pending');if(action==='claim-skill'){if(Date.now()<t.readyAt)throw Error('Training not complete');if((l[t.skill]||0)+1!==t.target||!reqMet(l,SKILL_DATA[t.skill].requires))throw Error('Skill training state conflict');db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?) ON CONFLICT(pilot,skill) DO UPDATE SET level=excluded.level').run(id,t.skill,t.target);}db.prepare('DELETE FROM world_pilot_training WHERE pilot=?').run(id);if(action==='cancel-skill'){clearQueue.run(id);}else{const q=queue.all(id);if(q.length){const next=q.shift();db.prepare('INSERT INTO world_pilot_training VALUES(?,?,?,?)').run(id,next.skill,next.target,next.readyAt);clearQueue.run(id);const insert=db.prepare('INSERT INTO world_pilot_training_queue VALUES(?,?,?,?,?)');q.forEach((x,i)=>insert.run(id,i+1,x.skill,x.target,x.readyAt));}}return;}
  if(!f.docked||f.arrival_at)throw Error('Dock to purchase or fit equipment');if(a.ship!==f.ship)throw Error('Active ship changed; refresh fitting');
  const asset=a.asset;if(typeof asset!=='string'||!Object.hasOwn(MODULES,asset)||!Object.hasOwn(ITEMS,asset))throw Error('Unknown fitting module');const m=MODULES[asset],stock=balance.get(id,asset,f.system)?.amount||0;
  if(action==='buy-module'){const price=ITEMS[asset].price,q=a.quantity;if(!Number.isSafeInteger(price)||price<1||!Number.isSafeInteger(q)||q<1||q>100||stock+q>MAX||!Number.isSafeInteger(price*q))throw Error('Invalid module purchase');if(a.price!==price)throw Error('Module price changed; refresh quote');const isk=balance.get(id,'ISK','global')?.amount||0;if(isk<price*q)throw Error('Insufficient ISK');put.run(id,'ISK','global',isk-price*q);put.run(id,asset,f.system,stock+q);return;}
  const list=fitted.all(f.ship);
  if(action==='fit-module'){if(!reqMet(l,m[3]))throw Error('Missing module skills');if(stock<1)throw Error('No station stock');validateSharedFit(f.hull,[...list.map(x=>x.asset),asset],l);let pos=0;while(list.some(x=>x.slot===m[0]&&x.position===pos))pos++;put.run(id,asset,f.system,stock-1);db.prepare('INSERT INTO world_ship_modules VALUES(?,?,?,?)').run(f.ship,m[0],pos,asset);return;}
  if(action==='unfit-module'){const found=list.find(x=>x.slot===a.slot&&x.position===a.position&&x.asset===asset);if(!found)throw Error('Module not fitted in that slot');if(stock>=MAX)throw Error('Station stock limit reached');db.prepare('DELETE FROM world_ship_modules WHERE ship=? AND slot=? AND position=?').run(f.ship,found.slot,found.position);put.run(id,asset,f.system,stock+1);return;}
  throw Error('Unknown fitting action');
 }
 return {preview,travel,holds,levels,fitState,skillState,miningBonus,act,reqMet};
}
module.exports={open};
