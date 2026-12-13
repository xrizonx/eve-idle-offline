'use strict';
// Shared resource stock is depleted only when a completed cycle is claimed.
// All mutation methods run inside the caller's SQLite transaction.
const {SYSTEMS,SHIPS,DRONES,ITEMS}=require('./game');
const CAPACITY=20000, RESPAWN_MS=15*60*1000, MAX=1000000000000000;
function open(db,fitting){
 db.exec(`CREATE TABLE IF NOT EXISTS world_asteroid_belts(system TEXT PRIMARY KEY,remaining INTEGER NOT NULL CHECK(remaining BETWEEN 0 AND 20000),respawn_at INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS world_ship_mining_drones(ship TEXT NOT NULL REFERENCES world_owned_ships(id),asset TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 5),PRIMARY KEY(ship,asset));`);
 const beltRow=db.prepare('SELECT remaining,respawn_at FROM world_asteroid_belts WHERE system=?');
 const writeBelt=db.prepare('INSERT INTO world_asteroid_belts VALUES(?,?,?) ON CONFLICT(system) DO UPDATE SET remaining=excluded.remaining,respawn_at=excluded.respawn_at');
 function belt(system,now=Date.now()){const r=beltRow.get(system);return {system,ore:SYSTEMS[system].ore,capacity:CAPACITY,remaining:!r||r.remaining===0&&now>=r.respawn_at?CAPACITY:r.remaining,respawnAt:r&&r.remaining===0&&now<r.respawn_at?r.respawn_at:0};}
 function extract(system,planned){const now=Date.now(),b=belt(system,now),q=Math.min(planned,b.remaining);if(q)writeBelt.run(system,b.remaining-q,b.remaining===q?now+RESPAWN_MS:0);return q;}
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
 function drones(f,includeCatalog=true){const l=fitting.levels(f.pilot),h=SHIPS[f.hull],wing=list.all(f.ship),count=wing.reduce((n,x)=>n+x.amount,0),volume=wing.reduce((n,x)=>n+x.amount*DRONES[x.asset].vol,0),bandwidth=wing.reduce((n,x)=>n+x.amount*DRONES[x.asset].bandwidth,0),base=wing.reduce((n,x)=>n+(x.amount-x.standby)*DRONES[x.asset].yield,0);return {wing,count,volume,bandwidth,limit:Math.min(5,l.Drones||0),bay:h.droneBay||0,bandwidthLimit:h.bandwidth||0,yield:Math.floor(base*(1+.1*(l.Drones||0)+.1*(l['Mining Drone Operation']||0))+1e-9),offers:includeCatalog?Object.entries(DRONES).filter(([k,d])=>d.yield>0&&ITEMS[k]&&Number.isSafeInteger(ITEMS[k].price)&&ITEMS[k].price>0).map(([asset,d])=>({asset,price:ITEMS[asset].price,volume:d.vol,bandwidth:d.bandwidth,yield:d.yield,requires:d.requires,eligible:fitting.reqMet(l,d.requires),stock:qty(f,asset)})):[]};}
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
 return {belt,extract,drones,act};
}
module.exports={open};
