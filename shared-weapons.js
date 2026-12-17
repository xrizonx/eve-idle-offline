'use strict';
// Per-fitted-slot ammunition custody. Caller owns the enclosing transaction and receipt.
const {ammo,specs,compatible}=require('./weapon-runtime');
const {ITEMS,MODULES,SHIPS}=require('./game');
const MAX=1000000000000000, PRACTICE_COOLDOWN=5000;
function open(db){
 db.exec('CREATE TABLE IF NOT EXISTS world_ship_energy(ship TEXT PRIMARY KEY REFERENCES world_owned_ships(id) ON DELETE CASCADE,charge REAL NOT NULL CHECK(charge>=0),updated INTEGER NOT NULL)');
 const energy=db.prepare('SELECT charge,updated FROM world_ship_energy WHERE ship=?');
 const saveEnergy=db.prepare('INSERT INTO world_ship_energy VALUES(?,?,?) ON CONFLICT(ship) DO UPDATE SET charge=excluded.charge,updated=excluded.updated');
 const trained=db.prepare('SELECT skill,level FROM world_pilot_skills WHERE pilot=?');
 function power(f,now=Date.now()){
  const skills=Object.fromEntries(trained.all(f.pilot).map(x=>[x.skill,x.level]));
  const {cap,recharge}=require('./defense').capacitor(SHIPS[f.hull],skills,fitted.all(f.ship).map(m=>m.asset),MODULES);
  const old=energy.get(f.ship);
  const charge=old?Math.min(cap,old.charge+Math.max(0,now-old.updated)*recharge/1000):cap;
  return {skills,charge,cap,recharge,now};
 }
 function capacitor(f){
  const {charge,cap,recharge}=power(f);
  return {charge,cap,recharge};
 }
 function recover(f,limit){
  const p=power(f),amount=Math.min(limit,Math.floor(p.cap-p.charge));
  if(amount<1)throw Error('Capacitor already full');
  saveEnergy.run(f.ship,p.charge+amount,p.now);
  return amount;
 }
 function restore(f,amount){
  const p=power(f);
  if(!Number.isSafeInteger(amount)||amount<1||p.charge+amount>p.cap+1e-9)throw Error('Invalid capacitor transfer');
  saveEnergy.run(f.ship,Math.min(p.cap,p.charge+amount),p.now);
 }
 function spend(f,cost,p=power(f)){
  if(!Number.isFinite(cost)||cost<0||cost>p.charge+1e-9)throw Error('Insufficient capacitor charge');
  if(cost)saveEnergy.run(f.ship,Math.max(0,p.charge-cost),p.now);
 }

 db.exec(`CREATE TABLE IF NOT EXISTS world_weapon_magazines(
 ship TEXT NOT NULL,slot TEXT NOT NULL,position INTEGER NOT NULL,ammo TEXT NOT NULL,
 quantity INTEGER NOT NULL CHECK(quantity BETWEEN 0 AND 10000),reload_at INTEGER NOT NULL CHECK(reload_at>=0),ready_at INTEGER NOT NULL CHECK(ready_at>=0),
 PRIMARY KEY(ship,slot,position),FOREIGN KEY(ship,slot,position) REFERENCES world_ship_modules(ship,slot,position) ON DELETE CASCADE);`);
 db.exec(`CREATE TABLE IF NOT EXISTS world_weapon_auto_reload(
 ship TEXT NOT NULL,slot TEXT NOT NULL,position INTEGER NOT NULL,enabled INTEGER NOT NULL CHECK(enabled IN(0,1)),
 PRIMARY KEY(ship,slot,position),FOREIGN KEY(ship,slot,position) REFERENCES world_ship_modules(ship,slot,position) ON DELETE CASCADE);`);
 // Enforce custody even if a future unfit path forgets the application check.
 db.exec(`CREATE TRIGGER IF NOT EXISTS world_weapon_unfit_guard BEFORE DELETE ON world_ship_modules
 WHEN EXISTS(SELECT 1 FROM world_weapon_magazines w WHERE w.ship=OLD.ship AND w.slot=OLD.slot AND w.position=OLD.position AND w.quantity>0)
 BEGIN SELECT RAISE(ABORT,'Unload ammunition before unfitting'); END;`);
 const fitted=db.prepare('SELECT slot,position,asset FROM world_ship_modules WHERE ship=? ORDER BY slot,position');
 const get=db.prepare('SELECT ammo,quantity,reload_at,ready_at FROM world_weapon_magazines WHERE ship=? AND slot=? AND position=?');
 const put=db.prepare('INSERT INTO world_weapon_magazines VALUES(?,?,?,?,?,?,?) ON CONFLICT(ship,slot,position) DO UPDATE SET ammo=excluded.ammo,quantity=excluded.quantity,reload_at=excluded.reload_at,ready_at=excluded.ready_at');
 const auto=db.prepare('SELECT enabled FROM world_weapon_auto_reload WHERE ship=? AND slot=? AND position=?');
 const setAuto=db.prepare('INSERT INTO world_weapon_auto_reload VALUES(?,?,?,?) ON CONFLICT(ship,slot,position) DO UPDATE SET enabled=excluded.enabled');
 const stock=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const setStock=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const cargo=db.prepare("SELECT amount FROM world_ship_cargo WHERE ship=? AND hold='cargo' AND asset=?");
 const setCargo=db.prepare("INSERT INTO world_ship_cargo VALUES(?,'cargo',?,?) ON CONFLICT(ship,hold,asset) DO UPDATE SET amount=excluded.amount");
 const supported=k=>typeof k==='string'&&Object.hasOwn(ammo,k)&&Object.hasOwn(ITEMS,k);
 function state(f,includeCatalog=true){if(!f.hull)return [];const now=Date.now(),p=power(f,now);return fitted.all(f.ship).filter(m=>Object.hasOwn(specs,m.asset)).map(m=>{const s=specs[m.asset],r=get.get(f.ship,m.slot,m.position),automatic=auto.get(f.ship,m.slot,m.position);const cost=require("./game").weaponCost(f.hull,p.skills,m.asset),energyAt=cost>p.cap?null:now+Math.ceil(1000*Math.max(0,cost-p.charge)/p.recharge);return {...m,cost,energyAt,family:s.family,size:s.size,capacity:s.capacity,ammo:r?.ammo||null,quantity:r?.quantity||0,reloadAt:r?.reload_at||0,readyAt:r?.ready_at||0,autoReload:!!automatic?.enabled,ready:energyAt===now&&!!r?.quantity&&now>=r.reload_at&&now>=r.ready_at,compatible:includeCatalog?Object.keys(ammo).filter(k=>supported(k)&&compatible(m.asset,k)).map(k=>({asset:k,reusable:!!ammo[k].reusable,station:stock.get(f.pilot,k,f.system)?.amount||0,cargo:cargo.get(f.ship,k)?.amount||0})):[]};});}
 function beforeUnfit(f,a){const r=get.get(f.ship,a.slot,a.position);if(r&&(r.quantity||r.reload_at>Date.now()||r.ready_at>Date.now()))throw Error('Unload ammunition and wait for weapon cooldown before unfitting');}
 function act(f,a){if(a.ship!==f.ship)throw Error('Active ship changed; refresh weapon controls');if(f.arrival_at)throw Error('Complete travel first');
 const m=fitted.all(f.ship).find(x=>x.slot===a.slot&&x.position===a.position&&x.asset===a.weapon);if(!m||!Object.hasOwn(specs,m.asset))throw Error('Select a fitted compatible weapon');
 const s=specs[m.asset],r=get.get(f.ship,m.slot,m.position)||{ammo:null,quantity:0,reload_at:0,ready_at:0},now=Date.now();
 if(a.action==='set-auto-reload'){if(typeof a.enabled!=='boolean')throw Error('Choose whether automatic cargo reload is enabled');setAuto.run(f.ship,m.slot,m.position,Number(a.enabled));return {autoReload:a.enabled,slot:m.slot,position:m.position};}
 if(now<r.reload_at||now<r.ready_at)throw Error('Weapon reloading or cooling down');
 if(a.action==='load-ammo'){
  const k=a.asset,n=a.quantity;if(!supported(k)||!compatible(m.asset,k))throw Error('Incompatible ammunition');if(r.quantity&&r.ammo!==k)throw Error('Unload existing ammunition first');if(!Number.isSafeInteger(n)||n<1||n>s.capacity-r.quantity)throw Error('Invalid magazine quantity');
  if(a.source==='station'){if(!f.docked)throw Error('Dock to load station ammunition');const q=stock.get(f.pilot,k,f.system)?.amount||0;if(q<n)throw Error('Insufficient station ammunition');setStock.run(f.pilot,k,f.system,q-n);}
  else if(a.source==='cargo'){const q=cargo.get(f.ship,k)?.amount||0;if(q<n)throw Error('Insufficient cargo ammunition');setCargo.run(f.ship,k,q-n);}
  else throw Error('Choose station or cargo ammunition');
  put.run(f.ship,m.slot,m.position,k,r.quantity+n,now+s.reload,0);return {ammo:k,quantity:r.quantity+n,reloadAt:now+s.reload};
 }
 if(a.action==='unload-ammo'){if(!f.docked)throw Error('Dock to unload magazine');if(!r.quantity||a.asset!==r.ammo)throw Error('Magazine empty or changed');const q=stock.get(f.pilot,r.ammo,f.system)?.amount||0;if(q+r.quantity>MAX)throw Error('Station stock limit reached');setStock.run(f.pilot,r.ammo,f.system,q+r.quantity);db.prepare('DELETE FROM world_weapon_magazines WHERE ship=? AND slot=? AND position=?').run(f.ship,m.slot,m.position);return {ammo:r.ammo,quantity:r.quantity};}
 if(a.action==='practice-fire'){if(f.docked)throw Error('Undock before firing at the practice target');if(!r.quantity||!supported(r.ammo)||!compatible(m.asset,r.ammo)||a.asset!==r.ammo)throw Error('Load ammunition or refresh magazine');const p=power(f,now),cost=require('./game').weaponCost(f.hull,p.skills,m.asset);spend(f,cost,p);const charge=ammo[r.ammo],remaining=r.quantity-(charge.reusable?0:1),enabled=!!auto.get(f.ship,m.slot,m.position)?.enabled;let loaded=0,reloadAt=0;if(remaining===0&&!charge.reusable&&enabled){const available=cargo.get(f.ship,r.ammo)?.amount||0;loaded=Math.min(s.capacity,available);if(loaded){setCargo.run(f.ship,r.ammo,available-loaded);reloadAt=now+s.reload;}}put.run(f.ship,m.slot,m.position,r.ammo,remaining+loaded,reloadAt,now+PRACTICE_COOLDOWN);return {weapon:m.asset,cost,ammo:r.ammo,remaining:remaining+loaded,consumed:charge.reusable?0:1,autoLoaded:loaded,reloadAt,readyAt:now+PRACTICE_COOLDOWN,practice:true};}
 throw Error('Unknown weapon action');
 }
 return {state,act,beforeUnfit,capacitor,spend,restore,recover};
}
module.exports={open};
