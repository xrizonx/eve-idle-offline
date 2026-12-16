'use strict';
// Shared-world market engine. Never attach to isolated simulation wallets.
const {open:openLedger}=require('./shared-ledger');
const MAX=1_000_000_000_000_000;
const id=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v);
const label=v=>typeof v==='string'&&v.length>0&&v.length<=120&&!/[\x00-\x1f\x7f]/.test(v);
const number=v=>Number.isSafeInteger(v)&&v>0&&v<=MAX;
const cost=(q,p)=>{const n=BigInt(q)*BigInt(p);if(n>BigInt(MAX))throw Error('Order value overflow');return Number(n);};
function history(db){
 db.exec('CREATE TABLE IF NOT EXISTS world_market_history(asset TEXT,day INTEGER,station TEXT,npc INTEGER,volume REAL,value REAL,low INTEGER,high INTEGER,PRIMARY KEY(asset,day,station,npc))');
 const add=db.prepare('INSERT INTO world_market_history VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(asset,day,station,npc) DO UPDATE SET volume=volume+excluded.volume,value=value+excluded.value,low=min(low,excluded.low),high=max(high,excluded.high)');
 return (asset,station,npc,quantity,price,now=Date.now())=>add.run(asset,Math.floor(now/86400000),station,npc,quantity,quantity*price,price,price);
}
function open(db,{eligible=()=>true,saleTax=()=>null}={}){
 const record=history(db);
 const ledger=openLedger(db);
 db.exec(`CREATE TABLE IF NOT EXISTS world_market_orders(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES world_ledger_accounts(id),side TEXT NOT NULL CHECK(side IN ('buy','sell')),asset TEXT NOT NULL,location TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>0),remaining INTEGER NOT NULL CHECK(remaining>=0),status TEXT NOT NULL CHECK(status IN ('open','filled','cancelled')),escrow TEXT NOT NULL UNIQUE REFERENCES world_ledger_accounts(id));
 CREATE INDEX IF NOT EXISTS world_market_book ON world_market_orders(location,asset,side,status,price,id);
 CREATE TABLE IF NOT EXISTS world_market_receipts(id TEXT PRIMARY KEY,request TEXT NOT NULL,result TEXT NOT NULL);`);
 // Persist explicit priority: rowid alone can be renumbered by VACUUM.
 if(!db.prepare('PRAGMA table_info(world_market_orders)').all().some(c=>c.name==='priority')){
  db.exec('BEGIN IMMEDIATE');try{db.exec('ALTER TABLE world_market_orders ADD COLUMN priority INTEGER NOT NULL DEFAULT 0; UPDATE world_market_orders SET priority=rowid; COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 }
 db.exec('CREATE INDEX IF NOT EXISTS world_market_priority ON world_market_orders(location,asset,side,status,price,priority)');
 db.exec(`CREATE TABLE IF NOT EXISTS world_npc_orders(
  id TEXT PRIMARY KEY,location TEXT NOT NULL,asset TEXT NOT NULL,side TEXT NOT NULL CHECK(side IN ('sell','buy')),
  UNIQUE(location,asset,side));
 CREATE TABLE IF NOT EXISTS world_npc_routes(
  player_order TEXT PRIMARY KEY REFERENCES world_market_orders(id) ON DELETE CASCADE,
  npc_order TEXT NOT NULL REFERENCES world_npc_orders(id));
 CREATE TRIGGER IF NOT EXISTS close_npc_route AFTER UPDATE OF status ON world_market_orders
 WHEN NEW.status<>'open' BEGIN DELETE FROM world_npc_routes WHERE player_order=NEW.id; END;
 CREATE TABLE IF NOT EXISTS world_npc_fills(
  receipt TEXT PRIMARY KEY,owner TEXT NOT NULL,player_order TEXT NOT NULL,npc_order TEXT NOT NULL,
  asset TEXT NOT NULL,location TEXT NOT NULL,side TEXT NOT NULL,quantity INTEGER NOT NULL,
  price INTEGER NOT NULL,tax INTEGER NOT NULL,filled_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS world_npc_fill_history ON world_npc_fills(owner,filled_at)`);
 const standing=db.prepare(`SELECT o.*,n.id AS vendor FROM world_npc_routes r
  JOIN world_market_orders o ON o.id=r.player_order JOIN world_npc_orders n ON n.id=r.npc_order
  WHERE o.status='open' AND n.location=o.location AND n.asset=o.asset AND n.side<>o.side
  ORDER BY n.id,CASE WHEN o.side='buy' THEN -o.price ELSE o.price END,o.priority`);
 function subscribe(orderId,location,asset,side){
  const id=require('node:crypto').createHash('sha256').update(JSON.stringify([location,asset,side])).digest('hex');
  db.prepare('INSERT OR IGNORE INTO world_npc_orders VALUES(?,?,?,?)').run(id,location,asset,side);
  db.prepare('INSERT INTO world_npc_routes VALUES(?,?)').run(orderId,id);
 }
 function sweep(vendor){
  if(!db.prepare('SELECT 1 FROM world_npc_routes LIMIT 1').get())return 0;
  db.exec('BEGIN IMMEDIATE');
  let count=0;
  try{
   for(const o of standing.all()){
    if(!eligible(o.owner))continue;
    // Requote the same order before advancing to a lower-priority maker.
    while(o.remaining>0){
     const p={id:o.owner,station:o.location},q=vendor.npc(p,o.asset);
     if(!q)break;
     const buying=o.side==='buy',price=buying?q.buyPrice:q.sellPrice;
     if(buying?price>o.price:price<o.price)break;
     const quantity=Math.min(o.remaining,buying?q.availableToBuy:q.availableToSell);
     if(!quantity)break;
     const receipt=require('node:crypto').createHash('sha256').update('standing:'+o.id+':'+o.remaining).digest('hex');
     db.exec('SAVEPOINT npc_fill');
     try{
      const release=buying?move(o.escrow,o.owner,'ISK','global',cost(quantity,o.price)):move(o.escrow,o.owner,o.asset,o.location,quantity);
      if(ledger.transfer(receipt,[release]).replayed)throw Error('Duplicate NPC settlement');
      const sale=vendor.act(p,{action:'npc-'+o.side,asset:o.asset,quantity,quote:q.quote},receipt,true);
      db.prepare('INSERT INTO world_npc_fills VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(receipt,o.owner,o.id,o.vendor,o.asset,o.location,o.side,quantity,price,sale.tax,Date.now());
      const left=o.remaining-quantity;
      db.prepare('UPDATE world_market_orders SET remaining=?,status=? WHERE id=?').run(left,left?'open':'filled',o.id);
      db.exec('RELEASE npc_fill');count++;o.remaining=left;
     }catch(error){
      db.exec('ROLLBACK TO npc_fill; RELEASE npc_fill');
      if(!/balance overflow|balance or stock limit/.test(error.message))throw error;
      break;
     }
    }
   }
   db.exec('COMMIT');return count;
  }catch(error){db.exec('ROLLBACK');throw error;}
 }
 const read=db.prepare('SELECT * FROM world_market_orders WHERE id=?');
 const account=db.prepare('SELECT kind FROM world_ledger_accounts WHERE id=?');
 const pilot=v=>{if(!id(v)||account.get(v)?.kind!=='pilot')throw Error('Unknown pilot custody account');};
 const move=(from,to,asset,location,amount)=>({from,to,asset,location,amount});
 function proceeds(from,seller,value){const t=saleTax(seller,value);return t?[move(from,seller,'ISK','global',value-t.amount),move(from,t.to,'ISK','global',t.amount)]:[move(from,seller,'ISK','global',value)];}
 function action(requestId,request,fn){
  if(!id(requestId))throw Error('Invalid request id');
  const serialized=JSON.stringify(request);db.exec('BEGIN IMMEDIATE');
  try{const old=db.prepare('SELECT request,result FROM world_market_receipts WHERE id=?').get(requestId);
   if(old){if(old.request!==serialized)throw Error('Market receipt conflict');db.exec('COMMIT');return {...JSON.parse(old.result),replayed:true};}
   const result=fn('market-'+requestId);db.prepare('INSERT INTO world_market_receipts VALUES(?,?,?)').run(requestId,serialized,JSON.stringify(result));db.exec('COMMIT');return {...result,replayed:false};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function place(requestId,owner,orderId,side,asset,location,quantity,price,vendor=null,persist=false){
  if(!id(orderId)||!['buy','sell'].includes(side)||!label(asset)||asset==='ISK'||!label(location)||location==='global'||!number(quantity)||!number(price))throw Error('Invalid order');
  const value=cost(quantity,price);
  return action(requestId,['place',owner,orderId,side,asset,location,quantity,price,...(vendor?['npc']:[]),...(persist?['standing']:[])],rid=>{
   pilot(owner);if(read.get(orderId))throw Error('Order already exists');
   const escrow='market-escrow-'+orderId;
   db.prepare("INSERT INTO world_ledger_accounts VALUES(?,'escrow')").run(escrow);
   const leg=side==='sell'?move(owner,escrow,asset,location,quantity):move(owner,escrow,'ISK','global',value);
   ledger.transfer(rid,[leg]);
   db.prepare("INSERT INTO world_market_orders(id,owner,side,asset,location,price,remaining,status,escrow,priority) VALUES(?,?,?,?,?,?,?,'open',?,(SELECT COALESCE(MAX(priority),0)+1 FROM world_market_orders))").run(orderId,owner,side,asset,location,price,quantity,escrow);
   // Match in the same outer transaction; older resting order sets the execution price.
   const opposite=side==='buy'?'sell':'buy',comparison=side==='buy'?'<=':'>=',direction=side==='buy'?'ASC':'DESC';
   const candidates=db.prepare(`SELECT * FROM world_market_orders WHERE side=? AND asset=? AND location=? AND status='open' AND owner<>? AND price ${comparison} ? ORDER BY price ${direction},priority`).all(opposite,asset,location,owner,price);
   const customer={id:owner,station:location};
   const quote=vendor?.npc(customer,asset);
   if(persist&&!quote)throw Error('No station vendor for this item');
   function insertVendor(quote,start){
    if(!quote)return;
    const unit=side==='buy'?quote.buyPrice:quote.sellPrice;
    const available=side==='buy'?quote.availableToBuy:quote.availableToSell;
    if(available&&(side==='buy'?unit<=price:unit>=price)){
     // Preserve the player book's FIFO order, including every equal-price offer.
     const i=candidates.findIndex((o,j)=>j>=start&&(side==='buy'?o.price>unit:o.price<unit));
     candidates.splice(i<0?candidates.length:i,0,{npc:true,price:unit,remaining:available,quote:quote.quote});
    }
   }
   insertVendor(quote,0);
   let remaining=quantity;const fills=[];
   for(let i=0;remaining&&i<candidates.length;i++){
    const maker=candidates[i];
    if(maker.npc){
     const n=Math.min(remaining,maker.remaining),buying=side==='buy';
     // Release just this slice of escrow. The vendor debits the true price
     // and updates the shared quota and tax in the same transaction.
     const release=buying?move(escrow,owner,'ISK','global',cost(n,price)):move(escrow,owner,asset,location,n);
     ledger.transfer(require('node:crypto').createHash('sha256').update(rid+':vendor:'+fills.length).digest('hex'),[release]);
     const sale=vendor.act(customer,{action:'npc-'+side,asset,quantity:n,quote:maker.quote});
     fills.push({npc:true,quantity:n,price:sale.unit,value:sale.value,refund:buying?cost(n,price)-sale.value:0});
     remaining-=n;
     if(remaining)insertVendor(vendor.npc(customer,asset),i+1);
     continue;
    }
    if(!eligible(maker.owner))continue;const q=Math.min(remaining,maker.remaining),v=cost(q,maker.price),buy=side==='buy'?{owner,escrow,price}:maker,sell=side==='sell'?{owner,escrow}:maker,refund=cost(q,buy.price)-v;
    const legs=[...proceeds(buy.escrow,sell.owner,v),move(sell.escrow,buy.owner,asset,location,q)];if(refund)legs.push(move(buy.escrow,buy.owner,'ISK','global',refund));
    ledger.transfer('market-fill:'+require('node:crypto').createHash('sha256').update(rid+':'+fills.length).digest('hex'),legs);remaining-=q;const left=maker.remaining-q;db.prepare('UPDATE world_market_orders SET remaining=?,status=? WHERE id=?').run(left,left?'open':'filled',maker.id);record(asset,location,0,q,maker.price);fills.push({orderId:maker.id,quantity:q,price:maker.price,value:v,refund});
   }
   if(persist&&remaining)subscribe(orderId,location,asset,opposite);
   const status=remaining?'open':'filled';db.prepare('UPDATE world_market_orders SET remaining=?,status=? WHERE id=?').run(remaining,status,orderId);return {orderId,remaining,status,fills};
  });
 }
 function take(requestId,taker,orderId,quantity,expectedPrice){
  if(!id(orderId)||!number(quantity)||!number(expectedPrice))throw Error('Invalid fill');
  return action(requestId,['take',taker,orderId,quantity,expectedPrice],rid=>{
   pilot(taker);const o=read.get(orderId);if(!o||o.status!=='open'||quantity>o.remaining)throw Error('Order unavailable');if(o.owner===taker)throw Error('Self trade forbidden');if(o.price!==expectedPrice)throw Error('Price changed');
   const value=cost(quantity,o.price);
   const legs=o.side==='sell'?[...proceeds(taker,o.owner,value),move(o.escrow,taker,o.asset,o.location,quantity)]:[move(taker,o.owner,o.asset,o.location,quantity),...proceeds(o.escrow,taker,value)];
   ledger.transfer(rid,legs);record(o.asset,o.location,0,quantity,o.price);const remaining=o.remaining-quantity,status=remaining?'open':'filled';db.prepare('UPDATE world_market_orders SET remaining=?,status=? WHERE id=?').run(remaining,status,orderId);return {orderId,remaining,status,quantity,value};
  });
 }
 function cancel(requestId,owner,orderId){
  if(!id(orderId))throw Error('Invalid order');
  return action(requestId,['cancel',owner,orderId],rid=>{
   pilot(owner);const o=read.get(orderId);if(!o||o.owner!==owner||o.status!=='open')throw Error('Order unavailable');
   const leg=o.side==='sell'?move(o.escrow,owner,o.asset,o.location,o.remaining):move(o.escrow,owner,'ISK','global',cost(o.remaining,o.price));ledger.transfer(rid,[leg]);
   db.prepare("UPDATE world_market_orders SET remaining=0,status='cancelled' WHERE id=?").run(orderId);return {orderId,remaining:0,status:'cancelled'};
  });
 }
 function book(asset,location,side,limit=24,offset=0){if(!label(asset)||!label(location)||!['buy','sell'].includes(side)||!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(offset)||offset<0||offset>100000)throw Error('Invalid book filter');const direction=side==='buy'?'DESC':'ASC';return db.prepare(`SELECT id,owner,side,asset,location,price,remaining FROM world_market_orders WHERE asset=? AND location=? AND side=? AND status='open' ORDER BY price ${direction},priority LIMIT ? OFFSET ?`).all(asset,location,side,limit,offset);}
 return {place,take,cancel,book,sweep,balance:ledger.balance};
}
module.exports={open,history};
