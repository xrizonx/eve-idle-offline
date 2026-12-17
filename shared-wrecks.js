'use strict';
// Wreck custody is inside the same flight transaction as the lethal shot.
const {randomUUID}=require('node:crypto');
const {ITEMS,SHIPS}=require('./game');
const TTL=86400000,LIMIT=32,PUBLIC_GRACE=3600000;
function open(db,add,insurePayout){
 db.exec(`CREATE TABLE IF NOT EXISTS world_wrecks(id TEXT PRIMARY KEY,pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),system TEXT NOT NULL,encounter TEXT UNIQUE NOT NULL,kind TEXT NOT NULL CHECK(kind IN('npc','ship')),lost_ship TEXT,hull TEXT,expires INTEGER NOT NULL,public_after INTEGER NOT NULL DEFAULT 0);
 CREATE INDEX IF NOT EXISTS world_wrecks_owner ON world_wrecks(pilot,expires);
 CREATE TABLE IF NOT EXISTS world_wreck_items(wreck TEXT NOT NULL REFERENCES world_wrecks(id) ON DELETE CASCADE,asset TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0 AND amount<=1000000000000000),PRIMARY KEY(wreck,asset))`);
 const wcols=db.prepare('PRAGMA table_info(world_wrecks)').all().map(c=>c.name);
 if(!wcols.includes('public_after'))db.exec('ALTER TABLE world_wrecks ADD COLUMN public_after INTEGER NOT NULL DEFAULT 0');
 const items=db.prepare('SELECT asset,amount FROM world_wreck_items WHERE wreck=? ORDER BY asset');
 const stock=db.prepare('INSERT INTO world_wreck_items VALUES(?,?,?) ON CONFLICT(wreck,asset) DO UPDATE SET amount=amount+excluded.amount');
 function prepare(f){db.prepare('DELETE FROM world_wrecks WHERE pilot=? AND (expires<=? OR NOT EXISTS(SELECT 1 FROM world_wreck_items WHERE wreck=world_wrecks.id))').run(f.pilot,Date.now());if(db.prepare('SELECT count(*) n FROM world_wrecks WHERE pilot=?').get(f.pilot).n>=LIMIT)throw Error('Recover existing wrecks or wait for expiration');}
 function create(f,r,kind){const id=randomUUID();db.prepare('INSERT INTO world_wrecks VALUES(?,?,?,?,?,?,?,?,?)').run(id,f.pilot,f.system,r.id,kind,kind==='ship'?f.ship:null,kind==='ship'?f.hull:null,Date.now()+TTL,Date.now()+PUBLIC_GRACE);return id;}
 const sorting=db.prepare("SELECT level FROM world_pilot_skills WHERE pilot=? AND skill='Wreck Sorting'");
 function npc(f,r){const id=create(f,r,'npc');stock.run(id,'Burned Logic Circuit',3+(sorting.get(f.pilot)?.level||0));return id;}
 function destroy(f,r,killer){const id=create(f,r,'ship');
  // Aggregate each distinct physical custody location exactly once, including loaded crystals.
  for(const [table,asset,amount] of [['world_ship_cargo','asset','amount'],['world_ship_modules','asset','1'],['world_ship_mining_drones','asset','amount'],['world_weapon_magazines','ammo','quantity']]){
   for(const x of db.prepare(`SELECT ${asset} AS asset,${amount} AS amount FROM ${table} WHERE ship=? AND ${amount}>0`).all(f.ship))stock.run(id,x.asset,x.amount);
  }
  // Insurance payout before hull deletion (cascade removes insurance row).
  if(insurePayout){const pay=insurePayout(f.ship);if(pay){const isk=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?').get(f.pilot,'ISK','global');db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount').run(f.pilot,'ISK','global',(isk?.amount||0)+pay.payout);}}
  // Record kill history
  const kh=db.prepare('SELECT id,hull,system FROM world_owned_ships WHERE id=?').get(f.ship);
  if(kh&&killer){db.prepare('INSERT INTO world_kill_history(victim,killer,victimHull,killerHull,system,at) VALUES(?,?,?,?,?,?)').run(f.pilot,killer,kh.hull,SHIPS[kh.hull]?.name||kh.hull,kh.system,Date.now());}
  // A bare recovery Corvette has no free equipment, cargo or insurance payout.
  const replacement=randomUUID();db.prepare('INSERT INTO world_owned_ships VALUES(?,?,?,?)').run(replacement,f.pilot,'Corvette',f.system);
  db.prepare('UPDATE world_flight_pilots SET active_ship=?,docked=1 WHERE pilot=?').run(replacement,f.pilot);
  db.prepare('UPDATE world_npc_patrols SET ship=? WHERE pilot=?').run(replacement,f.pilot);
  for(const table of ['world_weapon_magazines','world_ship_modules','world_ship_mining_drones','world_ship_cargo','world_ship_damage'])db.prepare(`DELETE FROM ${table} WHERE ship=?`).run(f.ship);
  db.prepare("UPDATE world_agent_missions SET status='abandoned',ended_at=? WHERE id IN (SELECT mission FROM world_courier_holds WHERE ship=?)").run(Date.now(),f.ship);
  db.prepare('DELETE FROM world_owned_ships WHERE id=?').run(f.ship);return {wreck:id,lostShip:f.ship,replacement};
 }
 function state(f){const now=Date.now();return db.prepare('SELECT * FROM world_wrecks WHERE pilot=? AND expires>? ORDER BY expires DESC LIMIT 32').all(f.pilot,now).map(r=>({...r,items:items.all(r.id)}));}
 function publicWrecks(f,now=Date.now()){return db.prepare('SELECT * FROM world_wrecks WHERE system=? AND expires>? AND public_after<=? AND pilot<>? ORDER BY expires DESC').all(f.system,now,now,f.pilot).map(r=>({...r,items:items.all(r.id)}));}
 function loot(f,a){if(f.docked||f.arrival_at||a.ship!==f.ship)throw Error('Undock with the current ship to recover wreck loot');const now=Date.now();const r=db.prepare('SELECT * FROM world_wrecks WHERE id=? AND system=? AND expires>?').get(typeof a.wreck==='string'?a.wreck:'',f.system,now);if(!r)throw Error('Wreck unavailable');const owner=r.pilot===f.pilot;if(!owner&&r.public_after>now)throw Error('Wreck not yet public');if(typeof a.asset!=='string'||!Object.hasOwn(ITEMS,a.asset)||!Number.isSafeInteger(a.quantity)||a.quantity<1||a.quantity>1000000)throw Error('Invalid loot quantity');const n=items.all(r.id).find(x=>x.asset===a.asset)?.amount||0;if(n<a.quantity)throw Error('Insufficient wreck stock');const hold=add(f,a.asset,a.quantity);if(n===a.quantity)db.prepare('DELETE FROM world_wreck_items WHERE wreck=? AND asset=?').run(r.id,a.asset);else db.prepare('UPDATE world_wreck_items SET amount=? WHERE wreck=? AND asset=?').run(n-a.quantity,r.id,a.asset);return {wreck:r.id,asset:a.asset,quantity:a.quantity,hold,recovered:r.kind==='npc'&&!items.all(r.id).length};}
 return {prepare,npc,destroy,state,publicWrecks,loot};
}
module.exports={open};
