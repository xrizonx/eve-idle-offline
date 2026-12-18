'use strict';
// Caller owns the transaction for every mutation. Ship and cargo custody are per hull.
const crypto=require('node:crypto');
const {SHIPS,SYSTEMS,ITEMS,MARKET_DIRECTORY,REFINE}=require('./game');
const {batches}=require('./gas-sites');
const STARTER='Corvette', MINER='Venture', TRAVEL_MS=10000, MAX_SHIPS=16, MAX_AMOUNT=1000000000000000;
const INSURANCE={basic:[0.05,0.35],standard:[0.1,0.6],premium:[0.2,0.8]};
const milli=v=>{const n=Math.round(v*1000);if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid volume');return n;};
function open(db,creditVictory=()=>{},yieldBonus=()=>0,perks=()=>({}),regions){
 // Retire the dev133 single-hull representation atomically, including existing experimental databases.
 db.exec('BEGIN IMMEDIATE');try{
 db.exec(`CREATE TABLE IF NOT EXISTS world_flight_pilots(pilot TEXT PRIMARY KEY REFERENCES world_ledger_accounts(id),system TEXT NOT NULL,docked INTEGER NOT NULL CHECK(docked IN(0,1)),active_ship TEXT REFERENCES world_owned_ships(id),destination TEXT,arrival_at INTEGER NOT NULL DEFAULT 0,autopilot_dest TEXT,autopilot_route TEXT);
 CREATE TABLE IF NOT EXISTS world_owned_ships(id TEXT PRIMARY KEY,pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),hull TEXT NOT NULL,system TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS world_owned_ships_pilot ON world_owned_ships(pilot);
 CREATE TABLE IF NOT EXISTS world_ship_cargo(ship TEXT NOT NULL REFERENCES world_owned_ships(id),hold TEXT NOT NULL CHECK(hold IN('cargo','ore')),asset TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 0 AND 1000000000000000),PRIMARY KEY(ship,hold,asset));
 CREATE TABLE IF NOT EXISTS world_flight_receipts(id TEXT PRIMARY KEY,pilot TEXT NOT NULL,request TEXT NOT NULL,result TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS world_ship_insurance(ship TEXT NOT NULL REFERENCES world_owned_ships(id) ON DELETE CASCADE,tier TEXT NOT NULL CHECK(tier IN('basic','standard','premium')),basis INTEGER NOT NULL CHECK(basis>0 AND basis<=1000000000000),premium INTEGER NOT NULL CHECK(premium>0 AND premium<=1000000000000),expires INTEGER NOT NULL CHECK(expires>0),purchased INTEGER NOT NULL,PRIMARY KEY(ship,tier));
CREATE TABLE IF NOT EXISTS world_kill_history(id INTEGER PRIMARY KEY AUTOINCREMENT,victim TEXT NOT NULL,killer TEXT NOT NULL,victimHull TEXT NOT NULL,killerHull TEXT NOT NULL,system TEXT NOT NULL,at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS world_kill_history_victim ON world_kill_history(victim,at);
CREATE INDEX IF NOT EXISTS world_kill_history_killer ON world_kill_history(killer,at);
CREATE TABLE IF NOT EXISTS world_pvp_challenges(id TEXT PRIMARY KEY,challenger TEXT NOT NULL REFERENCES world_flight_pilots(pilot),challenged TEXT NOT NULL REFERENCES world_flight_pilots(pilot),station TEXT NOT NULL,expires INTEGER NOT NULL,status TEXT NOT NULL CHECK(status IN('pending','accepted','declined','expired')));
CREATE INDEX IF NOT EXISTS world_pvp_challenger ON world_pvp_challenges(challenger,status);
CREATE INDEX IF NOT EXISTS world_pvp_challenged ON world_pvp_challenges(challenged,status);
CREATE TABLE IF NOT EXISTS world_clones(pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot) ON DELETE CASCADE,station TEXT NOT NULL,implant INTEGER NOT NULL DEFAULT 0 CHECK(implant>=0 AND implant<=5),last_clone INTEGER NOT NULL,clone_count INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(pilot,station));
CREATE INDEX IF NOT EXISTS world_clones_pilot ON world_clones(pilot)`);
 const cols=db.prepare('PRAGMA table_info(world_flight_pilots)').all().map(c=>c.name);
 if(cols.includes('hull')){
  db.exec('ALTER TABLE world_flight_pilots ADD COLUMN active_ship TEXT REFERENCES world_owned_ships(id); ALTER TABLE world_flight_pilots ADD COLUMN destination TEXT; ALTER TABLE world_flight_pilots ADD COLUMN arrival_at INTEGER NOT NULL DEFAULT 0;');
  for(const f of db.prepare('SELECT pilot,system,hull FROM world_flight_pilots').all()){
   const id=crypto.randomUUID();db.prepare('INSERT INTO world_owned_ships VALUES(?,?,?,?)').run(id,f.pilot,f.hull,f.system);
   db.prepare('INSERT INTO world_ship_cargo SELECT ?,hold,asset,amount FROM world_flight_cargo WHERE pilot=?').run(id,f.pilot);
   db.prepare('UPDATE world_flight_pilots SET active_ship=? WHERE pilot=?').run(id,f.pilot);
  }
  db.exec('DROP TABLE world_flight_cargo; ALTER TABLE world_flight_pilots DROP COLUMN hull;');
 }
 db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 // Migrate autopilot columns if missing
 const fcols=db.prepare('PRAGMA table_info(world_flight_pilots)').all().map(c=>c.name);
 if(!fcols.includes('autopilot_dest'))db.exec('ALTER TABLE world_flight_pilots ADD COLUMN autopilot_dest TEXT; ALTER TABLE world_flight_pilots ADD COLUMN autopilot_route TEXT;');
 const row=db.prepare('SELECT f.*,s.id AS ship,s.hull FROM world_flight_pilots f LEFT JOIN world_owned_ships s ON s.id=f.active_ship AND s.pilot=f.pilot WHERE f.pilot=?');
 const balances=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const cargo=db.prepare('SELECT hold,asset,amount FROM world_ship_cargo WHERE ship=? AND amount>0 ORDER BY hold,asset');
 const putCargo=db.prepare('INSERT INTO world_ship_cargo VALUES(?,?,?,?) ON CONFLICT(ship,hold,asset) DO UPDATE SET amount=excluded.amount');
 const countCargo=db.prepare('SELECT amount FROM world_ship_cargo WHERE ship=? AND hold=? AND asset=?');
 const ships=db.prepare('SELECT id,hull,system FROM world_owned_ships WHERE pilot=? ORDER BY rowid');
 const fitting=require('./shared-fitting').open(db), weapons=require('./shared-weapons').open(db);
 const missions=require('./shared-missions').open(db,require('./shared-treasury').open(db),fitting,f=>limits(f).cargo-Number(used(f,'cargo')));
 const wrecks=require('./shared-wrecks').open(db,add,insurancePayout);
 const resources=require('./shared-resources').open(db,fitting), industry=require('./shared-industry').open(db,fitting,perks);
 const combat=require('./shared-combat').open(db,weapons,f=>{missions.victory(f);creditVictory(f.pilot);},wrecks,resources,perks);
 const exploration=require('./shared-exploration').open(db,fitting,add,(f,asset)=>{
  const hold=holdFor(f,asset);
  return {hold,free:Math.max(0,Math.floor((limits(f)[hold]-Number(used(f,hold)))/volume(asset)))};
 });
 const shipCatalog=Object.entries(SHIPS)
  .filter(([h,s])=>h!==STARTER&&Number.isSafeInteger(s.price)&&s.price>0&&s.cargo>0)
  .map(([hull,s])=>({hull,weaponSize:s.weaponSize,hardpoints:s.hardpoints,combatBonus:s.combatBonus,shipClass:s.shipClass,faction:s.faction,idleBonus:s.idleBonus,hp:s.hp,slots:s.slots,droneBay:s.droneBay,price:s.price,cargo:s.cargo,oreHold:s.oreHold||0,requires:s.requires||{},recommendedModules:fitting.recommended(hull),
   role:({both:'Multirole',mine:'Mining',combat:'Combat',transport:'Transport'})[s.role]}));
 function offers(id){
  const levels=fitting.levels(id);
  return shipCatalog.filter(s=>fitting.reqMet(levels,s.requires))
   .map(({hull,price,cargo,oreHold})=>({hull,price,cargo,oreHold}));
 }
 function newShip(pilot,hull,system){const id=crypto.randomUUID();db.prepare('INSERT INTO world_owned_ships VALUES(?,?,?,?)').run(id,pilot,hull,system);return id;}
 function init(id,system){const existing=db.prepare('SELECT active_ship FROM world_flight_pilots WHERE pilot=?').get(id);if(existing){if(!existing.active_ship)throw Error('Missing active ship');return;}db.prepare('INSERT INTO world_flight_pilots(pilot,system,docked) VALUES(?,?,1)').run(id,system);db.prepare('UPDATE world_flight_pilots SET active_ship=? WHERE pilot=?').run(newShip(id,STARTER,system),id);}
 db.exec('BEGIN IMMEDIATE');try{for(const p of db.prepare('SELECT id,station FROM world_economy_pilots').all())init(p.id,p.station);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 function volume(asset){if(!Object.hasOwn(ITEMS,asset))throw Error('Item has no supported physical volume');return milli(ITEMS[asset].vol);}
 function holdFor(f,asset){if(!f.hull)return 'cargo';if((asset===require('./gas-sites').GAS||ITEMS[asset]?.wormholeGas)&&SHIPS[f.hull].defaultGasResourceHold&&SHIPS[f.hull].oreHold)return 'ore';return SHIPS[f.hull].oreHold>0&&MARKET_DIRECTORY[asset]?.path?.[0]==='Materials'&&['Ore','Ice'].includes(MARKET_DIRECTORY[asset]?.path?.[1])?'ore':'cargo';}
 const travelMs=f=>!f.hull?0:Math.round(TRAVEL_MS*fitting.travel(f));
 function limits(f){if(!f.hull)return {cargo:0,ore:0};const {cargo,oreHold}=fitting.holds(f);return {cargo:milli(cargo),ore:oreHold?milli(oreHold):0};}
 db.exec(`CREATE TABLE IF NOT EXISTS world_convoy_cargo(
 ship TEXT PRIMARY KEY REFERENCES world_owned_ships(id),owner TEXT NOT NULL REFERENCES world_flight_pilots(pilot),
 asset TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),destination TEXT NOT NULL)`);
 db.exec(`CREATE TABLE IF NOT EXISTS world_convoy_legs(
  ship TEXT NOT NULL REFERENCES world_convoy_cargo(ship) ON DELETE CASCADE,
  position INTEGER NOT NULL,destination TEXT NOT NULL,units INTEGER NOT NULL CHECK(units>0),PRIMARY KEY(ship,position))`);
 if(!db.prepare('PRAGMA table_info(world_convoy_legs)').all().some(c=>c.name==='asset'))
  db.exec('ALTER TABLE world_convoy_legs ADD COLUMN asset TEXT');
 const legs=db.prepare('SELECT position,destination,units,asset FROM world_convoy_legs WHERE ship=? ORDER BY position');
 db.exec(`CREATE TABLE IF NOT EXISTS world_procurement(id TEXT PRIMARY KEY,issuer TEXT,station TEXT,asset TEXT,units INTEGER,reward INTEGER,status TEXT); CREATE TABLE IF NOT EXISTS world_contract_terms(id TEXT PRIMARY KEY,kind TEXT,offered TEXT,destination TEXT,carrier TEXT,ship TEXT,expires INTEGER);
 CREATE INDEX IF NOT EXISTS world_courier_ship ON world_contract_terms(ship,expires);`);
 const sealed=db.prepare("SELECT c.units,c.asset FROM world_contract_terms t JOIN world_procurement c ON t.id=c.id WHERE t.ship=? AND t.expires>? AND c.status='carried'");
 function deliveryRoom(id,asset,units){
  const f=row.get(id);
  if(!f.docked||f.arrival_at||sealed.get(f.ship,Date.now())||used(f,'cargo')+BigInt(volume(asset))*BigInt(units)>BigInt(limits(f).cargo))throw Error('Dock with enough empty cargo space and no active courier parcel');
  return f.ship;
 }
 const freight=db.prepare('SELECT * FROM world_convoy_cargo WHERE ship=?');
 function shipment(ship){
  const c=freight.get(ship);
  if(!c)return 0n;
  const route=legs.all(ship);
  return route.length?route.reduce((sum,x)=>sum+BigInt(x.units)*BigInt(volume(x.asset??c.asset)),0n):BigInt(c.amount)*BigInt(volume(c.asset));
 }
 function convoy(owner,group,plan){
  const load=plan.quantities.reduce((sum,n)=>sum+n,0),total=group.length*load;
  const required=new Map();
  let space=0n;
  plan.assets.forEach((asset,i)=>{
   required.set(asset,(required.get(asset)||0)+plan.quantities[i]*group.length);
   space+=BigInt(plan.quantities[i])*BigInt(volume(asset));
  });
  for(const [asset,amount] of required){
   const stock=balances.get(owner,asset,plan.origin)?.amount||0;
   if(stock<amount)throw Error('Leader station stock insufficient for '+asset);
   put.run(owner,asset,plan.origin,stock-amount);
  }
  for(const {pilot} of group){
   const f=row.get(pilot);
   if(!f.docked||f.system!==plan.origin||f.arrival_at)throw Error('Dock together before dispatch');
   if(used(f,'cargo')+space>BigInt(limits(f).cargo))throw Error('A carrier lacks cargo space');
   db.prepare('INSERT INTO world_convoy_cargo VALUES(?,?,?,?,?)').run(f.ship,owner,plan.asset,load,plan.destination);
   plan.route.forEach((dest,i)=>db.prepare('INSERT INTO world_convoy_legs(ship,position,destination,units,asset) VALUES(?,?,?,?,?)').run(f.ship,i,dest,plan.quantities[i],plan.assets[i]));
   db.prepare('UPDATE world_flight_pilots SET docked=0,destination=?,arrival_at=? WHERE pilot=?').run(plan.destination,Date.now()+travelMs(f),pilot);
  }
  return {total,asset:plan.asset,destination:plan.destination};
 }
 function deliverFreight(f){
  const c=freight.get(f.ship);if(!c)return;
  if(c.destination!==f.destination)throw Error('Unexpected freight destination');
  const n=balances.get(c.owner,c.asset,c.destination)?.amount||0;
  const [here,next]=legs.all(f.ship),units=here?.units??c.amount;
  if(n+units>MAX_AMOUNT)throw Error('Freight owner must free destination stock space');
  put.run(c.owner,c.asset,c.destination,n+units);
  if(next){
   db.prepare('DELETE FROM world_convoy_legs WHERE ship=? AND position=?').run(f.ship,here.position);
   db.prepare('UPDATE world_convoy_cargo SET destination=?,amount=amount-?,asset=? WHERE ship=?').run(next.destination,units,next.asset??c.asset,f.ship);
   return next.destination;
  }
  db.prepare('DELETE FROM world_convoy_cargo WHERE ship=?').run(f.ship);
 }
 function used(f,hold){const parcel=hold==='cargo'&&sealed.get(f.ship,Date.now());return (parcel?BigInt(parcel.units)*BigInt(volume(parcel.asset)):0n)+(hold==='cargo'?shipment(f.ship):0n)+BigInt(hold==='cargo'?1000*missions.carried(f.ship):0)+cargo.all(f.ship).filter(x=>x.hold===hold).reduce((a,x)=>a+BigInt(x.amount)*BigInt(volume(x.asset)),0n);}
 function add(f,asset,quantity){const hold=holdFor(f,asset);if(used(f,hold)+BigInt(quantity)*BigInt(volume(asset))>BigInt(limits(f)[hold]))throw Error('Not enough ship hold capacity');const n=countCargo.get(f.ship,hold,asset)?.amount||0;putCargo.run(f.ship,hold,asset,n+quantity);return hold;}
 function repackReason(f,ship){if(!f.docked||f.arrival_at||ship.system!==f.system||ship.id===f.ship)return 'Select a parked local ship while docked';const asset='Packaged '+ship.hull;if(!Object.hasOwn(ITEMS,asset)||ITEMS[asset].packagedHull!==ship.hull)return 'Hull has no packaged catalog item';if(sealed.get(ship.id,Date.now())||missions.carried(ship.id))return 'Deliver the sealed shipment first';if(cargo.all(ship.id).length)return 'Unload all cargo and resource holds';if(db.prepare('SELECT 1 FROM world_ship_modules WHERE ship=?').get(ship.id)||db.prepare('SELECT 1 FROM world_ship_mining_drones WHERE ship=?').get(ship.id))return 'Remove all modules and drones';if(db.prepare('SELECT 1 FROM world_npc_patrols WHERE ship=?').get(ship.id)||db.prepare('SELECT 1 FROM world_exploration_ops WHERE ship=?').get(ship.id))return 'Ship is referenced by a current or most recent encounter/operation';if(combat.state({...f,ship:ship.id,hull:ship.hull}).repairCost)return 'Repair the ship first';return null;}
 function repackage(f,a){const ship=ships.all(f.pilot).find(x=>x.id===a.ship);if(!ship)throw Error('Ship not owned');const asset='Packaged '+ship.hull;if(a.asset!==asset)throw Error('Packaged hull changed; refresh');const reason=repackReason(f,ship);if(reason)throw Error(reason);const n=balances.get(f.pilot,asset,f.system)?.amount||0;if(n>=MAX_AMOUNT)throw Error('Station stock limit reached');db.prepare('DELETE FROM world_ship_cargo WHERE ship=? AND amount=0').run(ship.id);db.prepare('DELETE FROM world_ship_damage WHERE ship=?').run(ship.id);db.prepare('DELETE FROM world_owned_ships WHERE id=?').run(ship.id);put.run(f.pilot,asset,f.system,n+1);return {asset,ship:ship.id,quantity:1};}

const INSURANCE_DAYS=30;
const insuranceByShip=db.prepare('SELECT tier,basis,premium,expires,purchased FROM world_ship_insurance WHERE ship=?');
const insuranceDelete=db.prepare('DELETE FROM world_ship_insurance WHERE ship=?');
const insuranceUpsert=db.prepare('INSERT INTO world_ship_insurance VALUES(?,?,?,?,?,?) ON CONFLICT(ship,tier) DO UPDATE SET basis=excluded.basis,premium=excluded.premium,expires=excluded.expires,purchased=excluded.purchased');
 let _flows=Object.create(null);function recordFlow(field,n){if(!Number.isSafeInteger(n)||n<=0)return;if(!_flows[field])_flows[field]=db.prepare(`INSERT INTO world_economic_flows(day,${field}) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET ${field}=${field}+excluded.${field}`);_flows[field].run(Math.floor(Date.now()/86400000),n);}
function insuranceBasis(f,hullName){return SHIPS[hullName]?.price||0;}
function insuranceTerms(shipId,tier){const s=db.prepare('SELECT pilot,hull,system FROM world_owned_ships WHERE id=?').get(shipId);if(!s)throw Error('Ship not found');const terms=INSURANCE[tier];if(!terms)throw Error('Invalid insurance tier');const basis=insuranceBasis({hull:s.hull},s.hull);return {tier,premium:Math.max(1,Math.ceil(basis*terms[0])),payout:Math.max(1,Math.ceil(basis*terms[1])),basis,active:false}};
function insuranceQuote(f,shipId){const ship=ships.all(f.pilot).find(x=>x.id===shipId);if(!ship)throw Error('Ship not owned');const insured=insuranceByShip.all(shipId);const active=insured.find(x=>x.purchased&&x.expires>Date.now());const current=active?{tier:active.tier,basis:active.basis,premium:active.premium,payout:Math.ceil(active.basis*INSURANCE[active.tier][1]),expires:active.expires}:null;const options=Object.keys(INSURANCE).map(tier=>insuranceTerms(shipId,tier)).map(o=>({...o,payout:Math.ceil(o.basis*INSURANCE[o.tier][1])}));return {current,options};}
function insureShip(f,shipId,tier){const ship=ships.all(f.pilot).find(x=>x.id===shipId);if(!ship)throw Error('Ship not owned');if(!f.docked)throw Error('Dock to insure a ship');const terms=INSURANCE[tier];if(!terms)throw Error('Invalid insurance tier');const basis=insuranceBasis({hull:ship.hull},ship.hull);if(!basis)throw Error('Hull has no insurable value');const premium=Math.max(1,Math.ceil(basis*terms[0]));const wallet=balances.get(f.pilot,'ISK','global')?.amount||0;if(wallet<premium)throw Error('Insufficient ISK for premium');db.prepare('DELETE FROM world_ship_insurance WHERE ship=?').run(shipId);const expires=Date.now()+INSURANCE_DAYS*86400000;insuranceUpsert.run(shipId,tier,basis,premium,expires,1);put.run(f.pilot,'ISK','global',wallet-premium);recordFlow('insurance_premiums',premium);return {tier,basis,premium,payout:Math.ceil(basis*terms[1]),expires};}
function insurancePayout(shipId){const insured=insuranceByShip.all(shipId);const active=insured.find(x=>x.purchased&&x.expires>Date.now());if(!active)return null;insuranceDelete.run(shipId);const payout=Math.ceil(active.basis*INSURANCE[active.tier][1]);recordFlow('insurance_payouts',payout);return {tier:active.tier,payout,basis:active.basis};}
const cloneByPilot=db.prepare('SELECT * FROM world_clones WHERE pilot=?');
const cloneUpsert=db.prepare('INSERT INTO world_clones VALUES(?,?,?,?,?) ON CONFLICT(pilot,station) DO UPDATE SET implant=excluded.implant,last_clone=excluded.last_clone,clone_count=excluded.clone_count');
const CLONE_COST=50000;
const POD_HULL='Corvette';
function cloneQuote(f){const now=Date.now();const clones=cloneByPilot.all(f.pilot);const activeClone=clones.find(c=>c.last_clone>now-30*86400000);return {clones:clones.map(c=>({station:c.station,implant:c.implant,lastClone:c.last_clone,cloneCount:c.clone_count,active:c.last_clone>now-30*86400000})),cost:CLONE_COST,canClone:!activeClone||now-c.activeClone.last_clone>=24*86400000};}
function activateClone(f,station){if(!f.docked)throw Error('Dock to activate clone');if(!SYSTEMS[station].station)throw Error('Station has no clone facility');const now=Date.now();const existing=cloneByPilot.all(f.pilot);const active=existing.find(c=>c.last_clone>now-24*86400000);if(active)throw Error('Clone cooldown active · try again in '+Math.ceil((24*86400000-(now-active.last_clone))/3600000)+' hours');const wallet=balances.get(f.pilot,'ISK','global')?.amount||0;if(wallet<CLONE_COST)throw Error('Insufficient ISK for clone activation');put.run(f.pilot,'ISK','global',wallet-CLONE_COST);recordFlow('clone_isk',CLONE_COST);const ship=newShip(f.pilot,POD_HULL,station);db.prepare('UPDATE world_flight_pilots SET active_ship=?,docked=1 WHERE pilot=?').run(ship,f.pilot);cloneUpsert.run(f.pilot,station,0,now,(existing.find(c=>c.station===station)?.clone_count||0)+1);return {ship:ship.id,hull:POD_HULL,station,cost:CLONE_COST,nextClone:now+24*86400000};}
const autopilotUpdate=db.prepare('UPDATE world_flight_pilots SET autopilot_dest=?,autopilot_route=? WHERE pilot=?');
const autopilotClear=db.prepare('UPDATE world_flight_pilots SET autopilot_dest=NULL,autopilot_route=NULL WHERE pilot=?');
function autopilotRoute(from,to,avoid){const path=U.route(SYSTEMS,from,to,-1,100,avoid||[]);return path?path.join(','):null;}
function autopilotNext(f){if(!f.autopilot_dest)return null;const route=f.autopilot_route?f.autopilot_route.split(',').filter(Boolean):[];const cur=route.indexOf(f.system);if(cur<0||cur>=route.length-1)return null;return route[cur+1];}
function autopilotJump(pilotId){const f=row.get(pilotId);if(!f)throw Error('Shared ship not found');const next=autopilotNext(f);if(!next)throw Error('Autopilot route complete or invalid');if(!SYSTEMS[f.system].links.includes(next)&&!passages(f).some(x=>x.system===next&&!x.locked))throw Error('No route to '+next);db.prepare('UPDATE world_flight_pilots SET destination=?,arrival_at=? WHERE pilot=?').run(next,Date.now()+travelMs(f),pilotId);}
function passages(f,now=Date.now()){
  const tier=SYSTEMS[f.system].wormholeClass||0;
  if(!tier&&f.system!=='Tama')return [];
  const paths=tier?[{system:tier===1?'Tama':'Offline C'+(tier-1),back:true}]:[];
  if(tier<6){
   const level=Math.min(5,3+Math.floor(tier/2));
   const equipped=db.prepare("SELECT 1 FROM world_ship_modules WHERE ship=? AND asset='Core Probe Launcher I'").get(f.ship);
   paths.push({system:'Offline C'+(tier+1),level,locked:!equipped||(fitting.levels(f.pilot).Astrometrics||0)<level});
  }
  // Stable exits remain available when the shared shortcut rotates mid-flight.
  const period=1800000,window=Math.floor(now/period),low=1+window%3,high=low+3;
  if(tier===low||tier===high){
   const back=tier===high,level=high===4?4:5;
   const launcher=db.prepare("SELECT 1 FROM world_ship_modules WHERE ship=? AND asset='Core Probe Launcher I'").get(f.ship);
   paths.push({system:'Offline C'+(back?low:high),back,level,expires:(window+1)*period,
    locked:!back&&(!launcher||(fitting.levels(f.pilot).Astrometrics||0)<level)});
  }
  return paths;
 }
 function state(id,includeCatalog=true){const f=row.get(id);if(!f)throw Error('Shared ship not found');const s=SYSTEMS[f.system],l=limits(f),inPod=!f.ship;const shipDependant=inPod?{freight:0,route:[],hull:null,activeShip:null,cargo:[],holds:{cargo:{used:0,max:0},ore:{used:0,max:0}},venturePrice:SHIPS[MINER].price}:{freight:freight.get(f.ship),route:legs.all(f.ship),hull:f.hull,activeShip:f.ship,cargo:cargo.all(f.ship),holds:{cargo:{used:Number(used(f,'cargo'))/1000,max:l.cargo/1000},ore:{used:Number(used(f,'ore'))/1000,max:l.ore/1000}},venturePrice:SHIPS[MINER].price};return {...shipDependant,system:f.system,docked:!!f.docked,inPod,ships:ships.all(id).map(x=>({...x,active:x.id===f.ship,cargo:cargo.all(x.id),repackReason:includeCatalog?repackReason(f,x):undefined,insured:includeCatalog?insuranceQuote({pilot:id},x.id):undefined})),shipCatalog:includeCatalog?shipCatalog:undefined,shipOffers:offers(id),fitting:fitting.fitState(f,includeCatalog),weapons:weapons.state(f,includeCatalog),combat:combat.state(f),wrecks:includeCatalog?wrecks.state(f):undefined,publicWrecks:includeCatalog?wrecks.publicWrecks(f):undefined,missions:includeCatalog?missions.state(f):undefined,exploration:includeCatalog?exploration.state(f):undefined,skills:fitting.skillState(id,includeCatalog),drones:resources.drones(f,includeCatalog),belt:resources.belt(f.system),industry:includeCatalog?industry.state(f):undefined,shipLimit:MAX_SHIPS,travel:f.arrival_at?{destination:f.destination,readyAt:f.arrival_at}:null,autopilot:f.autopilot_dest?{destination:f.autopilot_dest,route:f.autopilot_route?f.autopilot_route.split(',').filter(Boolean):[]}:null,killHistory:db.prepare('SELECT * FROM world_kill_history WHERE victim=? OR killer=? ORDER BY at DESC LIMIT 50').all(id,id),travelMs:travelMs(f),ore:s.ore,passages:passages(f),links:s.links.filter(n=>Object.hasOwn(SYSTEMS,n)&&SYSTEMS[n].station),hasStation:!!s.station};}
 function fitPreview(id,ship,asset){
  const f=row.get(id);
  if(!f?.docked||f.ship!==ship)throw Error('Dock and select the current ship');
  const result=fitting.preview(f,asset);
  if(result.used)result.travelMs=Math.round(TRAVEL_MS*result.travel);
  return result;
 }
 function fitBundleQuote(id,hull){const f=row.get(id);if(!f)throw Error('Shared ship not found');return fitting.loadoutQuote(f,hull);}
 function refineQuote(id,asset,quantity){const f=row.get(id);if(!f||!f.docked||f.arrival_at)throw Error('Dock to refine station ore');
  const batch=typeof asset==='string'&&Object.hasOwn(batches,asset)?batches[asset]:0;
  if(typeof asset!=='string'||(!batch&&(!Object.hasOwn(REFINE,asset)||!['Ore','Ice'].includes(MARKET_DIRECTORY[asset]?.path?.[1])))||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000000)throw Error('Invalid refining ore or quantity');
  if(batch&&quantity%batch)throw Error('Process whole batches of '+batch+' gas units');
  const levels=fitting.levels(id),level=levels.Refining||0;
  const {processingBonus,refinedUnits}=require('./skill-effects');
  const processing=processingBonus(levels,asset,!!batch);
  const outputs=batch?{'Offline Fullerite Condensate':refinedUnits(1,quantity/batch,level,processing.percent)}:Object.fromEntries(Object.entries(REFINE[asset]).map(([k,n])=>[k,refinedUnits(n,quantity,level,processing.percent)]));const value=Object.entries(outputs).reduce((v,[k,n])=>v+n*ITEMS[k].price,0),fee=Math.max(0,value-quantity*ITEMS[asset].price)+Math.ceil(value*3/100);const stock=balances.get(id,asset,f.system)?.amount||0,wallet=balances.get(id,'ISK','global')?.amount||0;const quote={station:f.system,asset,quantity,outputs,fee,level,processing};return {...quote,stock,wallet,affordable:stock>=quantity&&wallet>=fee,quote:crypto.createHash('sha256').update(JSON.stringify(quote)).digest('hex')};}
 function refine(f,a){const q=refineQuote(f.pilot,a.asset,a.quantity);if(a.quote!==q.quote)throw Error('Refining quote changed; refresh');if(!q.affordable)throw Error('Insufficient station stock or ISK');for(const [k,n] of Object.entries(q.outputs)){if((balances.get(f.pilot,k,f.system)?.amount||0)+n>MAX_AMOUNT)throw Error('Station stock limit reached');}put.run(f.pilot,q.asset,f.system,q.stock-q.quantity);put.run(f.pilot,'ISK','global',q.wallet-q.fee);for(const [k,n] of Object.entries(q.outputs))put.run(f.pilot,k,f.system,(balances.get(f.pilot,k,f.system)?.amount||0)+n);return {asset:q.asset,quantity:q.quantity,outputs:q.outputs,fee:q.fee};}
 function act(p,a,groupLaunch=false){const f=row.get(p.id);if(!f)throw Error('Shared ship not found');const action=a.action;
  if(['select-ship','start-risk-patrol'].includes(action)&&sealed.get(f.ship,Date.now()))throw Error('Deliver your courier parcel before switching ships or risking loss');
  const wing=resources.flight(f.ship);
  if(action==='secure-wing'||action==='collect-wing'||action==='abort-wing'){
   if(!wing||a.ship!==f.ship||a.flight!==wing.id)throw Error('Refresh the active drone flight');
   if(action==='secure-wing')return {quantity:resources.secure(f,wing)};
   if(action==='abort-wing'&&wing.payloads.some(d=>d.amount>0))throw Error('Collect secured cargo first');
   const collect=action==='collect-wing';
   if(collect&&a.slot==null&&wing.readyAt>Date.now())throw Error('Drones still in flight');
   const quantity=collect?resources.unload(f,wing,a.slot):0;
   if(quantity)add(f,SYSTEMS[f.system].ore,quantity);
   if(!collect){resources.finish(f.ship);resources.pumpQueue(f);}return {quantity,ore:SYSTEMS[f.system].ore};
  }
  if(action==='queue-wing'||action==='cancel-queued-wing'){
   if(a.ship!==f.ship)throw Error('Choose the current ship');
   if(action==='cancel-queued-wing')return {queue:resources.cancelQueued(f,a.id)};
   if(p.cycle_ready)throw Error('Claim or cancel mining before queueing sorties');
   const cycles=a.cycles??1;if(!Number.isInteger(cycles)||cycles<1||cycles>20)throw Error('Choose 1-20 autonomous extraction cycles');
   const amount=resources.drones(f,false).yield*cycles;
   if(!amount)throw Error('Assign active mining drones first');
   if(a.targets!=null){
    if(!Array.isArray(a.targets)||!a.targets.length||a.targets.length>5)throw Error('Invalid drone targets');
    const launched=resources.queueSortie(f,a.targets[0],amount,cycles,a.targets);
    return {queue:resources.queue(f.ship),launched};
   }
   const plan=planCycle(p,amount,a.target);
   const launched=resources.queueSortie(f,plan.target,plan.planned,cycles,null);
   return {queue:resources.queue(f.ship),launched};

  }
  if(wing)throw Error('Collect or recall the mining wing first');
  if(action==='launch-wing'){
   if(a.ship!==f.ship||p.cycle_ready)throw Error('Choose the current idle ship');
   const cycles=a.cycles??1;if(!Number.isInteger(cycles)||cycles<1||cycles>20)throw Error('Choose 1–20 autonomous extraction cycles');const amount=resources.drones(f,false).yield*cycles;
   if(!amount)throw Error('Assign active mining drones first');
   if(a.targets!=null){
    if(!Array.isArray(a.targets)||!a.targets.length||a.targets.length>5)throw Error('Invalid drone targets');
    const wing=resources.launch(f,a.targets[0],amount,a.targets,cycles);
    checkMining(p,wing.quantity);
    return {wing};
   }
   const plan=planCycle(p,amount,a.target);
   return {wing:resources.launch(f,plan.target,plan.planned,null,cycles)};
  }
  if(p.cycle_ready)throw Error('Claim or cancel mining before moving or changing cargo');
  if(f.arrival_at&&action!=='arrive')throw Error('Complete travel before other flight actions');
  const wingCommand=['deploy-drone','recall-drone'].includes(action)&&Object.hasOwn(require('./game').DRONES,a.asset)&&!!(require('./game').DRONES[a.asset].dps||require('./game').DRONES[a.asset].supportLayer||require('./game').DRONES[a.asset].ecm);
  if(combat.active(f)&&!wingCommand&&!['support-patrol','ewar-patrol','convert-signal','fire-patrol','drone-strike','retreat-patrol','load-ammo'].includes(action))combat.guard(f);
  if(['hack-exploration','start-exploration','recover-exploration','claim-exploration','cancel-exploration','bookmark-exploration','remove-exploration-bookmark','move-exploration-probes','scan-probes','exploration-combat-warp','exploration-combat-enter','exploration-combat-cancel'].includes(action)){const result=exploration.act(f,a);if(action==='claim-exploration'&&['data','relic'].includes(a.kind)&&result.quantity>0)missions.victory(f,'exploration');return {...state(p.id,false),explorationResult:result};}
  exploration.guard(f);
  if(action==='recover-discovery'){if(f.ship!==a.ship)throw Error('Ship changed');const loot=regions.recover(f,a.period);add(f,loot.asset,loot.quantity);return loot;}
  if(action==='start-invasion'){const e=regions.local(p.id,f.system);if(!e.invasion||e.period!==a.period)throw Error('Invasion ended');return {combatResult:combat.act(f,a)};}
  if(['redeem-loyalty','deliver-mission','request-mission','accept-mission','decline-mission','abandon-mission','claim-mission','expire-mission'].includes(action))return {missionResult:missions.act(f,a)};
  if(['start-patrol','start-risk-patrol','support-patrol','ewar-patrol','convert-signal','fire-patrol','drone-strike','retreat-patrol','repair-ship'].includes(action)){const result=combat.act(f,a,groupLaunch);return {...state(p.id,false),combatResult:result};}
  if(action==='loot-wreck'){const result=wrecks.loot(f,a);if(result.recovered)missions.victory(f,'salvage');return {...state(p.id,false),loot:result};}
  if(action==='undock'){if(!f.docked)throw Error('Already undocked');db.prepare('UPDATE world_flight_pilots SET docked=0 WHERE pilot=?').run(p.id);}
  else if(action==='dock'){if(f.docked||!SYSTEMS[f.system].station)throw Error('Cannot dock');db.prepare('UPDATE world_flight_pilots SET docked=1 WHERE pilot=?').run(p.id);}
  else if(action==='jump'){if(f.docked||typeof a.system!=='string'||!(passages(f).some(x=>x.system===a.system&&!x.locked)||(SYSTEMS[f.system].links.includes(a.system)&&Object.hasOwn(SYSTEMS,a.system)&&SYSTEMS[a.system].station)))throw Error('Undock and choose an accessible passage or connected station system');db.prepare('UPDATE world_flight_pilots SET destination=?,arrival_at=? WHERE pilot=?').run(a.system,Date.now()+travelMs(f),p.id);}
  else if(action==='arrive'){if(!f.arrival_at||Date.now()<f.arrival_at)throw Error('Travel not complete');const next=deliverFreight(f);db.prepare('UPDATE world_flight_pilots SET system=destination,destination=?,arrival_at=? WHERE pilot=?').run(next||null,next?Date.now()+travelMs(f):0,p.id);db.prepare('UPDATE world_owned_ships SET system=? WHERE id=?').run(f.destination,f.ship);db.prepare('UPDATE world_economy_pilots SET station=? WHERE id=?').run(f.destination,p.id);if(f.autopilot_dest&&f.destination!==f.autopilot_dest)autopilotJump(p.id);}
  else if(action==='buy-ship'||action==='upgrade-venture'){const hull=action==='upgrade-venture'?MINER:a.hull;const offer=offers(p.id).find(x=>x.hull===hull);if(!f.docked||!offer)throw Error('Dock and choose an eligible hull');if(action==='upgrade-venture'&&f.hull!==STARTER)throw Error('Corvette required');if(ships.all(p.id).length>=MAX_SHIPS)throw Error('Ship limit reached');const n=balances.get(p.id,'ISK','global')?.amount||0;if(n<offer.price)throw Error('Insufficient ISK');put.run(p.id,'ISK','global',n-offer.price);const id=newShip(p.id,hull,f.system);if(action==='upgrade-venture')db.prepare('UPDATE world_flight_pilots SET active_ship=? WHERE pilot=?').run(id,p.id);}
  else if(action==='assemble-ship'){const hull=typeof a.asset==='string'&&Object.hasOwn(ITEMS,a.asset)?ITEMS[a.asset].packagedHull:null,offer=offers(p.id).find(x=>x.hull===hull);if(!f.docked||!offer)throw Error('Dock and choose an eligible packaged hull');if(ships.all(p.id).length>=MAX_SHIPS)throw Error('Ship limit reached');const n=balances.get(p.id,a.asset,f.system)?.amount||0;if(n<1)throw Error('Packaged hull not in station');put.run(p.id,a.asset,f.system,n-1);newShip(p.id,hull,f.system);}
  else if(action==='repackage-ship'){const result=repackage(f,a);return {...state(p.id,false),repackaged:result};}
  else if(action==='select-ship'){if(!f.docked||typeof a.ship!=='string')throw Error('Dock to switch ships');const ship=ships.all(p.id).find(x=>x.id===a.ship);if(!ship||ship.system!==f.system)throw Error('Ship not owned at this station');db.prepare('UPDATE world_flight_pilots SET active_ship=? WHERE pilot=?').run(ship.id,p.id);}
  else if(action==='insure-ship'){if(!f.docked||typeof a.ship!=='string'||typeof a.tier!=='string')throw Error('Dock and choose ship and tier');const ship=ships.all(p.id).find(x=>x.id===a.ship);if(!ship||ship.system!==f.system)throw Error('Ship not owned at this station');return {...state(p.id,false),insured:insureShip(f,a.ship,a.tier)};}
  else if(action==='renew-insurance'){if(!f.docked||typeof a.ship!=='string')throw Error('Dock and choose ship');const ship=ships.all(p.id).find(x=>x.id===a.ship);if(!ship||ship.system!==f.system)throw Error('Ship not owned at this station');const insured=insuranceByShip.all(ship.id);const active=insured.find(x=>x.purchased&&x.expires>Date.now());if(active)throw Error('Insurance already active');const expired=insured.find(x=>!x.purchased||x.expires<=Date.now());if(!expired)throw Error('No expired insurance to renew');const terms=INSURANCE[expired.tier];const basis=expired.basis;const premium=Math.max(1,Math.ceil(basis*terms[0]));const wallet=balances.get(p.id,'ISK','global')?.amount||0;if(wallet<premium)throw Error('Insufficient ISK for premium');const expires=Date.now()+INSURANCE_DAYS*86400000;insuranceUpsert.run(ship.id,expired.tier,basis,premium,expires,1);put.run(p.id,'ISK','global',wallet-premium);return {...state(p.id,false),insured:insuranceQuote({pilot:p.id},ship.id)};}
  else if(action==='set-autopilot'){if(f.arrival_at)throw Error('Complete travel first');if(!f.docked&&!f.autopilot_dest)throw Error('Dock to set autopilot');if(typeof a.destination!=='string'||!Object.hasOwn(SYSTEMS,a.destination)||a.destination===f.system)throw Error('Invalid destination');if(f.autopilot_dest&&!f.arrival_at)throw Error('Cancel current autopilot first');const route=autopilotRoute(f.system,a.destination,a.avoid||[]);if(!route)throw Error('No route to '+a.destination);autopilotUpdate.run(a.destination,route,p.id);}
  else if(action==='cancel-autopilot'){autopilotClear.run(p.id);}
  else if(action==='activate-clone'){if(!f.docked)throw Error('Dock to activate clone');if(typeof a.station!=='string'||!Object.hasOwn(SYSTEMS,a.station)||!SYSTEMS[a.station].station)throw Error('Choose a station with a clone facility');return {...state(p.id,false),cloned:activateClone(f,a.station)};}
  else if(action==='pvp-challenge'){if(!f.docked)throw Error('Dock to challenge');if(typeof a.target!=='string')throw Error('Choose a target');const target=db.prepare('SELECT p.id,p.name,p.account_id,f.system,f.docked,f.active_ship,s.hull FROM pilots p JOIN accounts a ON a.id=p.account_id JOIN world_flight_pilots f ON f.pilot=p.id JOIN world_owned_ships s ON s.id=f.active_ship WHERE p.id=? AND f.system=? AND f.docked=1 AND f.arrival_at=0').get(a.target,f.system);if(!target)throw Error('Target not docked at this station');if(target.account_id===p.account_id)throw Error('Cannot challenge yourself');if(db.prepare('SELECT 1 FROM world_pvp_challenges WHERE challenger=? AND status=?').get(p.id,'pending'))throw Error('Already has pending challenge');if(db.prepare('SELECT 1 FROM world_pvp_challenges WHERE challenged=? AND status=?').get(target.id,'pending'))throw Error('Target already has pending challenge');const id=crypto.randomUUID();db.prepare('INSERT INTO world_pvp_challenges VALUES(?,?,?,?,?,\'pending\')').run(id,p.id,target.id,f.system,Date.now()+600000);return {...state(p.id,false),pvpChallenge:{id,target:target.name,hull:target.hull,expires:Date.now()+600000}};}
  else if(action==='pvp-accept'){if(!f.docked)throw Error('Dock to accept');const c=db.prepare('SELECT * FROM world_pvp_challenges WHERE id=? AND challenged=? AND status=? AND expires>?').get(a.target,p.id,'pending',Date.now());if(!c)throw Error('No valid challenge');db.prepare('UPDATE world_pvp_challenges SET status=? WHERE id=?').run('accepted',c.id);return {...state(p.id,false),pvpAccepted:{id:c.id,challenger:c.challenger}};}
  else if(action==='pvp-decline'){if(!f.docked)throw Error('Dock to decline');const c=db.prepare('SELECT * FROM world_pvp_challenges WHERE id=? AND challenged=? AND status=? AND expires>?').get(a.target,p.id,'pending',Date.now());if(!c)throw Error('No valid challenge');db.prepare('UPDATE world_pvp_challenges SET status=? WHERE id=?').run('declined',c.id);return {...state(p.id,false),pvpDeclined:{id:c.id}};}
  else if(action==='pvp-fire'){if(!f.docked)throw Error('Undock to fire');const c=db.prepare('SELECT * FROM world_pvp_challenges WHERE id=? AND (challenger=? OR challenged=?) AND status=? AND expires>?').get(a.target,p.id,p.id,'accepted',Date.now());if(!c)throw Error('No active duel');const victimId=c.challenger===p.id?c.challenged:c.challenger;const vf=row.get(victimId);if(!vf)throw Error('Target no longer available');const vship=db.prepare('SELECT id,hull,system FROM world_owned_ships WHERE id=? AND pilot=?').get(vf.active_ship,victimId);if(!vship||vship.system!==f.system)throw Error('Target not in this system');const kh=db.prepare('SELECT shield,armor,hull FROM world_owned_ships WHERE id=?').get(vf.active_ship);const dmg=10;const total=kh.shield+kh.armor+kh.hull;if(total<=dmg){db.prepare('UPDATE world_pvp_challenges SET status=? WHERE id=?').run(c.id,'expired');const pay=insurancePayout(vf.active_ship);if(pay)put.run(victimId,'ISK','global',(balances.get(victimId,'ISK','global')?.amount||0)+pay.payout);wrecks.destroy(f,{id:'pvp-'+c.id},'PvP');db.prepare('INSERT INTO world_kill_history(victim,killer,victimHull,killerHull,system,at) VALUES(?,?,?,?,?,?)').run(victimId,p.id,vship.hull,'Corvette',f.system,Date.now());return {...state(p.id,false),pvpResult:{victim:vship.hull,destroyed:true}};}db.prepare('UPDATE world_owned_ships SET shield=?,armor=?,hull=? WHERE id=?').run(Math.max(0,kh.shield-dmg),Math.max(0,kh.armor-dmg),Math.max(0,kh.hull-dmg),vf.active_ship);db.prepare('UPDATE world_pvp_challenges SET status=? WHERE id=?').run(c.id,'expired');return {...state(p.id,false),pvpResult:{victim:vship.hull,destroyed:false,damage:dmg,remaining:total-dmg}};}
  else if(action==='load'||action==='unload'){if(!f.docked||typeof a.asset!=='string'||!Number.isSafeInteger(a.quantity)||a.quantity<1||a.quantity>1000000)throw Error('Dock and enter valid cargo quantity');volume(a.asset);const n=balances.get(p.id,a.asset,f.system)?.amount||0;
   if(action==='load'){if(n<a.quantity)throw Error('Insufficient station stock');add(f,a.asset,a.quantity);put.run(p.id,a.asset,f.system,n-a.quantity);}
   else{if(!['cargo','ore'].includes(a.hold))throw Error('Invalid hold');const q=countCargo.get(f.ship,a.hold,a.asset)?.amount||0;if(q<a.quantity)throw Error('Insufficient ship stock');if(n+a.quantity>MAX_AMOUNT)throw Error('Station stock limit reached');putCargo.run(f.ship,a.hold,a.asset,q-a.quantity);put.run(p.id,a.asset,f.system,n+a.quantity);}}
  else if(['buy-drone','load-drone','unload-drone','recall-drone','deploy-drone'].includes(action))resources.act(f,a);
  else if(['buy-blueprint','install-job','transfer-original','transfer-copy','install-copy','install-invention','install-research','deliver-job','deliver-ready-jobs','cancel-job'].includes(action)){const result=industry.act(f,a);return {...state(p.id,false),industryResult:result};}
  else if(action==='refine-ore'){const result=refine(f,a);return {...state(p.id,false),refined:result};}
  else if(['load-ammo','unload-ammo','practice-fire','set-auto-reload'].includes(action)){const result=weapons.act(f,a);return {...state(p.id,false),weaponResult:result};}
  else if(action==='buy-loadout'){const result=fitting.act(f,a);return {...state(p.id,false),fittingResult:result};}
  else if(['buy-module','fit-module','unfit-module','train-skill','claim-skill','claim-ready-skills','cancel-skill','queue-skill','clear-training-queue'].includes(action)){if(action==='unfit-module')weapons.beforeUnfit(f,a);fitting.act(f,a);
   if(action==='unfit-module'&&used(f,'cargo')>BigInt(limits(f).cargo))
    throw Error('Unload excess cargo before removing this module');
  }
  else throw Error('Unknown flight action');return state(p.id,false);
 }
 function miningPlan(id){const f=row.get(id),bonus=fitting.miningBonus(f),catalogYield=SHIPS[f.hull]?.yield,hullYield=Number.isFinite(catalogYield)&&catalogYield>0?catalogYield:SHIPS.Corvette.yield,hullBase=Math.round(100*hullYield/SHIPS.Corvette.yield);const drones=resources.drones(f,false),droneYield=drones.flight?0:drones.yield;const extra=yieldBonus(id);return {...bonus,hullBase,droneYield,extra,quantity:Math.floor((hullBase+extra)*(1+bonus.equipment+bonus.skills)*bonus.factor+1e-9)+droneYield};}
 function checkMining(p,quantity){const f=row.get(p.id);combat.guard(f);exploration.guard(f);if(f.docked||f.arrival_at)throw Error('Undock and finish travel before mining');const ore=SYSTEMS[f.system].ore,h=holdFor(f,ore);if(used(f,h)+BigInt(quantity)*BigInt(volume(ore))>BigInt(limits(f)[h]))throw Error('Not enough ship hold capacity');}
 function mine(p,quantity){checkMining(p,quantity);const f=row.get(p.id),ore=SYSTEMS[f.system].ore,actual=resources.extract(f.system,quantity,p.cycle_target);return {ore,hold:holdFor(f,ore),quantity:actual,...(actual?{hold:add(f,ore,actual)}:{})};}
 function planCycle(p,quantity,target){
  if(!quantity)throw Error(miningPlan(p.id).reason);
  const f=row.get(p.id),b=resources.belt(f.system);
  if(!b.remaining)throw Error('Asteroid belt depleted; wait for respawn');
  const rock=b.asteroids.find(r=>target==null?r.remaining>0:r.id===target);
  if(!rock?.remaining)throw Error('Select an asteroid with ore remaining');
  const planned=Math.min(quantity,rock.remaining);
  checkMining(p,planned+(resources.flight(f.ship)?.quantity||0));
  return {planned,target:rock.id};
 }
 function inventQuote(id,a){return industry.inventQuote(row.get(id),a);}
 function copyQuote(id,asset,runs){return industry.copyQuote(row.get(id),asset,runs);}
 function industryQuote(id,asset,quantity,copy){return industry.preview(row.get(id),asset,quantity,copy);}
 function researchQuote(id,asset,kind){return industry.researchQuote(row.get(id),asset,kind);}
 function passage(id,system,now){
  const path=passages(row.get(id),now).find(x=>x.system===system);
  return path&&!path.locked?path:null;
 }
 function yieldCompare(pilotId){const f=row.get(pilotId);if(!f)throw Error('Shared ship not found');return resources.yieldCompare(f);}
 return {deliveryRoom,passage,convoy,fitPreview,yieldCompare,fitBundleQuote,init,state,act,mine,checkMining,miningPlan,refineQuote,planCycle,inventQuote,copyQuote,industryQuote,researchQuote,insuranceQuote,insureShip,insurancePayout,cloneQuote,activateClone};
}
module.exports={open};
