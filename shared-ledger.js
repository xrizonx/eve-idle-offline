'use strict';
// Shared custody primitive. Isolated pilot SQLite snapshots remain economically separate.
const MAX=1_000_000_000_000_000;
function open(db){
 db.exec(`CREATE TABLE IF NOT EXISTS world_ledger_accounts(id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('pilot','escrow')));
 CREATE TABLE IF NOT EXISTS world_ledger_balances(owner TEXT NOT NULL REFERENCES world_ledger_accounts(id),asset TEXT NOT NULL,location TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 0 AND 1000000000000000),PRIMARY KEY(owner,asset,location));
 CREATE TABLE IF NOT EXISTS world_ledger_receipts(id TEXT PRIMARY KEY,request TEXT NOT NULL,created INTEGER NOT NULL);`);
 const get=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const known=db.prepare('SELECT 1 FROM world_ledger_accounts WHERE id=?');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const receipt=db.prepare('SELECT request FROM world_ledger_receipts WHERE id=?');
 const record=db.prepare('INSERT INTO world_ledger_receipts VALUES(?,?,?)');
 const identifier=v=>typeof v==='string'&&v.length>=1&&v.length<=120&&!/[\x00-\x1f\x7f]/.test(v);
 function transfer(id,moves){
  if(!identifier(id)||!Array.isArray(moves)||moves.length<1||moves.length>32)throw Error('Invalid ledger request');
  const legs=moves.map(m=>{if(!m||!['from','to','asset','location'].every(k=>identifier(m[k]))||m.from===m.to||!Number.isSafeInteger(m.amount)||m.amount<1||m.amount>MAX)throw Error('Invalid ledger movement');return {from:m.from,to:m.to,asset:m.asset,location:m.location,amount:m.amount};});
  const request=JSON.stringify(legs);db.exec('SAVEPOINT ledger_transfer');
  try{const previous=receipt.get(id);if(previous){if(previous.request!==request)throw Error('Receipt conflict');db.exec('RELEASE ledger_transfer');return {id,replayed:true};}
   // Net all legs before writing, with exact integer arithmetic and bounds.
   const deltas=new Map();function add(owner,asset,location,delta){const key=JSON.stringify([owner,asset,location]);const current=deltas.get(key);if(current)current.delta+=delta;else deltas.set(key,{owner,asset,location,delta});}
   for(const m of legs){if(!known.get(m.from)||!known.get(m.to))throw Error('Unknown custody account');add(m.from,m.asset,m.location,-BigInt(m.amount));add(m.to,m.asset,m.location,BigInt(m.amount));}
   for(const d of deltas.values()){const amount=BigInt(get.get(d.owner,d.asset,d.location)?.amount||0)+d.delta;if(amount<0n||amount>BigInt(MAX))throw Error('Insufficient custody or balance overflow');put.run(d.owner,d.asset,d.location,Number(amount));}
   record.run(id,request,Date.now());db.exec('RELEASE ledger_transfer');return {id,replayed:false};
  }catch(e){db.exec('ROLLBACK TO ledger_transfer; RELEASE ledger_transfer');throw e;}
 }
 return {transfer,balance:(owner,asset,location)=>get.get(owner,asset,location)?.amount||0};
}
module.exports={open};
