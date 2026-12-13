'use strict';
// Shared resource stock is depleted only when a completed cycle is claimed.
// All mutation methods run inside the caller's SQLite transaction.
const {SYSTEMS,SHIPS,DRONES,ITEMS}=require('./game');
const CAPACITY=20000, RESPAWN_MS=15*60*1000, MAX=1000000000000000;
function open(db,fitting){
 db.exec(`CREATE TABLE IF NOT EXISTS world_asteroid_belts(system TEXT PRIMARY KEY,remaining INTEGER NOT NULL CHECK(remaining BETWEEN 0 AND 20000),respawn_at INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS world_ship_mining_drones(ship TEXT NOT NULL REFERENCES world_owned_ships(id),asset TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 5),PRIMARY KEY(ship,asset));`);
 db.exec(`CREATE TABLE IF NOT EXISTS world_drone_flights(
  ship TEXT PRIMARY KEY REFERENCES world_owned_ships(id) ON DELETE CASCADE,
  id TEXT NOT NULL UNIQUE, target TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity>0),
  started INTEGER NOT NULL, travel INTEGER NOT NULL CHECK(travel>0))`);
 db.exec(`CREATE TABLE IF NOT EXISTS world_drone_payloads(
  flight TEXT NOT NULL REFERENCES world_drone_flights(id) ON DELETE CASCADE,
  slot INTEGER NOT NULL CHECK(slot BETWEEN 1 AND 5),asset TEXT NOT NULL,
  planned INTEGER NOT NULL CHECK(planned>=0),amount INTEGER CHECK(amount BETWEEN 0 AND planned),
  PRIMARY KEY(flight,slot))`);
 const loads=db.prepare('SELECT slot,asset,planned,amount FROM world_drone_payloads WHERE flight=? ORDER BY slot');
 function manifest(ship,id,quantity){
  const units=list.all(ship).flatMap(d=>Array(d.amount-d.standby).fill(d.asset));
  const total=units.reduce((sum,k)=>sum+DRONES[k].yield,0);
  let weight=0,assigned=0;
  for(const [i,asset] of units.entries()){
   weight+=DRONES[asset].yield;
   const share=Math.floor(quantity*weight/total);
   db.prepare('INSERT INTO world_drone_payloads VALUES(?,?,?,?,NULL)').run(id,i+1,asset,share-assigned);
   assigned=share;
  }
 }
 function secure(f,wing){
  if(wing.secured||Date.now()<wing.returnAt)throw Error('Payload already secured or mining incomplete');
  if(!wing.payloads.length)manifest(f.ship,wing.id,wing.quantity);
  const total=extract(f.system,wing.quantity,wing.target);
  let planned=0,assigned=0;
  for(const d of loads.all(wing.id)){
   planned+=d.planned;
   const share=Math.floor(total*planned/wing.quantity);
   db.prepare('UPDATE world_drone_payloads SET amount=? WHERE flight=? AND slot=?').run(share-assigned,wing.id,d.slot);
   assigned=share;
  }
  if(assigned!==total)throw Error('Invalid wing allocation');
  return total;
 }
 function unload(f,wing,slot){
  if(!wing.secured)secure(f,wing);
  const selected=loads.all(wing.id).filter(d=>slot==null||d.slot===slot);
  if(!selected.length)throw Error('Payload unavailable');
  for(const d of selected)db.prepare('DELETE FROM world_drone_payloads WHERE flight=? AND slot=?').run(wing.id,d.slot);
  if(!loads.all(wing.id).length)finish(f.ship);
  return selected.reduce((sum,d)=>sum+d.amount,0);
 }
 const airborne=db.prepare('SELECT * FROM world_drone_flights WHERE ship=?');
 function flight(ship,now=Date.now()){
  const r=airborne.get(ship);
  if(!r)return null;
  const arrival=r.started+r.travel,returnAt=arrival+10000,readyAt=returnAt+r.travel;
  const payloads=loads.all(r.id),secured=payloads.length>0&&payloads.every(d=>d.amount!==null);
  const quantity=secured?payloads.reduce((sum,d)=>sum+d.amount,0):r.quantity;
  return {...r,quantity,payloads,secured,returnAt,readyAt,phase:now<arrival?'Outbound':now<returnAt?'Mining':now<readyAt?'Returning':'Ready'};
 }
 function launch(f,target,quantity){
  const rock=belt(f.system).asteroids.find(x=>x.id===target);
  const travel=Math.ceil(rock.distance/5)*5000;
  db.prepare('INSERT INTO world_drone_flights VALUES(?,?,?,?,?,?)').run(f.ship,require('node:crypto').randomUUID(),target,quantity,Date.now(),travel);
  manifest(f.ship,airborne.get(f.ship).id,quantity);
  return flight(f.ship);
 }
 function finish(ship){db.prepare('DELETE FROM world_drone_flights WHERE ship=?').run(ship);}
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
 function standby(ship,asset,n){
  if(!n)db.prepare('DELETE FROM world_drone_standby WHERE ship=? AND asset=?').run(ship,asset);
  else db.prepare('INSERT INTO world_drone_standby VALUES(?,?,?) ON CONFLICT(ship,asset) DO UPDATE SET amount=excluded.amount').run(ship,asset,n);
 }
 const balance=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const qty=(f,asset)=>balance.get(f.pilot,asset,f.system)?.amount||0;
 function drones(f,includeCatalog=true){const l=fitting.levels(f.pilot),h=SHIPS[f.hull],wing=list.all(f.ship),count=wing.reduce((n,x)=>n+x.amount,0),volume=wing.reduce((n,x)=>n+x.amount*DRONES[x.asset].vol,0),bandwidth=wing.reduce((n,x)=>n+x.amount*DRONES[x.asset].bandwidth,0),base=wing.reduce((n,x)=>n+(x.amount-x.standby)*DRONES[x.asset].yield,0);const bonus=fitting.fitState(f,false).modules.reduce((n,m)=>{
  const spec=require('./game').MODULES[m.asset];
  return n+(spec[4]==='droneYield'?spec[5]:0);
 },0);
 const factor=require('./expansion-v03g81').factor({ship:f.hull,skills:l});
 return {flight:flight(f.ship),wing,count,volume,bandwidth,limit:Math.min(5,l.Drones||0),bay:h.droneBay||0,bandwidthLimit:h.bandwidth||0,yield:Math.floor(base*(1+.1*(l.Drones||0)+.1*(l['Mining Drone Operation']||0)+bonus)*factor+1e-9),offers:includeCatalog?Object.entries(DRONES).filter(([k,d])=>d.yield>0&&ITEMS[k]&&Number.isSafeInteger(ITEMS[k].price)&&ITEMS[k].price>0).map(([asset,d])=>({asset,price:ITEMS[asset].price,volume:d.vol,bandwidth:d.bandwidth,yield:d.yield,requires:d.requires,eligible:fitting.reqMet(l,d.requires),stock:qty(f,asset)})):[]};}
 function act(f,a){const command=['recall-drone','deploy-drone'].includes(a.action);
 if((!command&&!f.docked)||f.arrival_at||a.ship!==f.ship)throw Error('Dock with the selected ship to manage mining drones');const k=a.asset;if(typeof k!=='string'||!Object.hasOwn(DRONES,k)||!DRONES[k].yield||!Object.hasOwn(ITEMS,k))throw Error('Invalid mining drone');const d=DRONES[k],stock=qty(f,k),wing=drones(f,false),owned=wing.wing.find(x=>x.asset===k)?.amount||0;
 const resting=wing.wing.find(x=>x.asset===k)?.standby||0;
 if(command){
  const next=resting+(a.action==='recall-drone'?1:-1);
  if(!owned||next<0||next>owned)throw Error('No matching drone available');
  standby(f.ship,k,next);return;
 }
 if(a.action==='buy-drone'){const q=a.quantity,price=ITEMS[k].price,isk=balance.get(f.pilot,'ISK','global')?.amount||0;if(!Number.isSafeInteger(q)||q<1||q>100||price!==a.price||!Number.isSafeInteger(price*q)||price*q>isk||stock+q>MAX)throw Error('Invalid drone purchase or insufficient ISK');put.run(f.pilot,'ISK','global',isk-price*q);put.run(f.pilot,k,f.system,stock+q);return;}
 if(a.action==='load-drone'){if(!fitting.reqMet(fitting.levels(f.pilot),d.requires)||stock<1||wing.count>=wing.limit||wing.volume+d.vol>wing.bay||wing.bandwidth+d.bandwidth>wing.bandwidthLimit)throw Error('Drone skills, stock, bay or bandwidth insufficient');put.run(f.pilot,k,f.system,stock-1);db.prepare('INSERT INTO world_ship_mining_drones VALUES(?,?,1) ON CONFLICT(ship,asset) DO UPDATE SET amount=amount+1').run(f.ship,k);return;}
 if(a.action==='unload-drone'){if(!owned||stock>=MAX)throw Error('No drone in bay or station full');if(resting)standby(f.ship,k,resting-1);if(owned===1)db.prepare('DELETE FROM world_ship_mining_drones WHERE ship=? AND asset=?').run(f.ship,k);else db.prepare('UPDATE world_ship_mining_drones SET amount=amount-1 WHERE ship=? AND asset=?').run(f.ship,k);put.run(f.pilot,k,f.system,stock+1);return;}
 throw Error('Unknown drone action');}
 return {belt,extract,drones,act,flight,launch,finish,secure,unload};
}
module.exports={open};
