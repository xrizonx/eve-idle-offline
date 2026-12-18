'use strict';
const {bonus:skillBonus}=require('./skill-effects');
// NPC vendor is an explicit bounded source/sink, NOT a player market maker.
// Direct offers are immutable, non-reserving until recipient acceptance.
const crypto=require('node:crypto');
const {SYSTEMS,ITEMS,MARKET_DIRECTORY,RECIPES,REFINE}=require('./game');
const {open:openLedger}=require('./shared-ledger');
const MAX=1000000000000000,DAY=86400000,EXPIRY=3600000;
const validItem=k=>typeof k==='string'&&Object.hasOwn(ITEMS,k)&&Object.hasOwn(MARKET_DIRECTORY,k)&&!ITEMS[k].hull;
const stockItems=new Set([...require('./gas-sites').varieties,'Scrap','Accelerant Decryptor','Symmetry Decryptor',...Object.keys(ITEMS).filter(k=>k.startsWith('Datacore - ')||ITEMS[k].skillbook),...Object.values(RECIPES).flatMap(Object.keys),...Object.keys(REFINE).filter(k=>MARKET_DIRECTORY[k]?.path?.[1]==='Ore'),...Object.keys(MARKET_DIRECTORY).filter(k=>MARKET_DIRECTORY[k]?.path?.[1]==='Minerals')].filter(k=>validItem(k)&&!ITEMS[k].packagedHull&&Number.isSafeInteger(ITEMS[k].price)&&ITEMS[k].price>0));
const amount=q=>Number.isSafeInteger(q)&&q>0&&q<=1000000000;
const hash=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
function open(db,{saleTax=()=>null,surge=()=>false,deliveryRoom}={}){
 const record=require('./shared-market').history(db);
 const ledger=openLedger(db);
 db.exec(`CREATE TABLE IF NOT EXISTS world_npc_vendor_usage(station TEXT NOT NULL,asset TEXT NOT NULL,day INTEGER NOT NULL,sold INTEGER NOT NULL CHECK(sold>=0),bought INTEGER NOT NULL CHECK(bought>=0),PRIMARY KEY(station,asset));
 CREATE TABLE IF NOT EXISTS world_direct_trades(id TEXT PRIMARY KEY,sender TEXT NOT NULL REFERENCES world_ledger_accounts(id),recipient TEXT NOT NULL REFERENCES world_ledger_accounts(id),station TEXT NOT NULL,give_asset TEXT NOT NULL,give_qty INTEGER NOT NULL CHECK(give_qty>0),want_asset TEXT NOT NULL,want_qty INTEGER NOT NULL CHECK(want_qty>0),expires INTEGER NOT NULL,status TEXT NOT NULL CHECK(status IN ('pending','completed','cancelled','declined','expired')));
 CREATE INDEX IF NOT EXISTS world_trade_sender ON world_direct_trades(sender,status,expires);
 CREATE INDEX IF NOT EXISTS world_trade_recipient ON world_direct_trades(recipient,status,expires);
 CREATE TABLE IF NOT EXISTS world_ship_transfers(id TEXT PRIMARY KEY,sender TEXT NOT NULL REFERENCES world_ledger_accounts(id),recipient TEXT NOT NULL REFERENCES world_ledger_accounts(id),station TEXT NOT NULL,ship_id TEXT NOT NULL REFERENCES world_owned_ships(id),expires INTEGER NOT NULL,status TEXT NOT NULL CHECK(status IN ('pending','completed','cancelled','declined','expired')));
 CREATE INDEX IF NOT EXISTS world_ship_transfer_sender ON world_ship_transfers(sender,status,expires);
 CREATE INDEX IF NOT EXISTS world_ship_transfer_recipient ON world_ship_transfers(recipient,status,expires);
 CREATE TABLE IF NOT EXISTS world_economic_supply(day INTEGER PRIMARY KEY,isk INTEGER NOT NULL CHECK(isk>=0));
 CREATE TABLE IF NOT EXISTS world_economic_flows(day INTEGER PRIMARY KEY,npc_market_issued INTEGER NOT NULL DEFAULT 0,npc_market_removed INTEGER NOT NULL DEFAULT 0,patrol_bounties INTEGER NOT NULL DEFAULT 0);`);
 if(!db.prepare('PRAGMA table_info(world_economic_flows)').all().some(c=>c.name==='mission_rewards'))db.exec('ALTER TABLE world_economic_flows ADD COLUMN mission_rewards INTEGER NOT NULL DEFAULT 0 CHECK(mission_rewards>=0)');
 for(const c of ['boss_cores','event_ore','construction_isk','insurance_premiums','insurance_payouts','clone_isk','repair_isk','abyssal_isk'])
  if(!db.prepare('PRAGMA table_info(world_economic_flows)').all().some(x=>x.name===c))
   db.exec(`ALTER TABLE world_economic_flows ADD COLUMN ${c} INTEGER NOT NULL DEFAULT 0 CHECK(${c}>=0)`);
 const netFlow=db.prepare(`SELECT COALESCE(SUM(npc_market_issued+patrol_bounties+mission_rewards+insurance_payouts-npc_market_removed-insurance_premiums-clone_isk-repair_isk-construction_isk-abyssal_isk),0) n FROM world_economic_flows WHERE day=?`);
 const backfillSupply=db.prepare('INSERT OR IGNORE INTO world_economic_supply(day,isk) VALUES(?,?)');
 const lastSupplyDay=db.prepare('SELECT day,isk FROM world_economic_supply ORDER BY day DESC LIMIT 1');
 function backfillDormantDays(today){
  const last=lastSupplyDay.get();
  if(!last||last.day>=today-1)return;
  let isk=last.isk;
  for(let d=last.day+1;d<today;d++){
   isk=Math.max(0,isk+netFlow.get(d-1).n);
   backfillSupply.run(d,Math.round(isk));
  }
 }
 const supplySnapshot=db.prepare("INSERT OR IGNORE INTO world_economic_supply(day,isk) SELECT ?,COALESCE(SUM(amount),0) FROM world_ledger_balances WHERE asset='ISK'");
 const supplyAt=db.prepare('SELECT day,isk FROM world_economic_supply WHERE day<=? ORDER BY day DESC LIMIT 1');
 const supplyNow=db.prepare("SELECT COALESCE(SUM(amount),0) isk FROM world_ledger_balances WHERE asset='ISK'");
 const supplyFlow=db.prepare(`INSERT INTO world_economic_flows(day,npc_market_issued,npc_market_removed,patrol_bounties) VALUES(?,?,?,?) ON CONFLICT(day) DO UPDATE SET
  npc_market_issued=npc_market_issued+excluded.npc_market_issued,
  npc_market_removed=npc_market_removed+excluded.npc_market_removed,
  patrol_bounties=patrol_bounties+excluded.patrol_bounties`);
 let observedDay=-1,observedAt=0,observedSupply=0,priorSupply=null;
 function macro(now=Date.now()){
  const day=Math.floor(now/DAY);
  if(day!==observedDay){backfillDormantDays(day);supplySnapshot.run(day);priorSupply=supplyAt.get(day-30)||null;observedDay=day;observedAt=0;}
  if(now-observedAt>=30000){observedSupply=supplyNow.get().isk;observedAt=now;}
  const growth=priorSupply?.isk>0?(observedSupply/priorSupply.isk-1)*100:null;
  return {day,isk:observedSupply,baseline:priorSupply?.isk??null,baselineDay:priorSupply?.day??null,growth30:growth,
   faucetAdjustment:growth===null?0:Math.min(15,Math.max(0,Math.round((growth-10)*2)/4))};
 }
 const active=db.prepare('SELECT p.id,p.name,p.account_id,f.system,f.docked,f.arrival_at FROM pilots p JOIN accounts a ON a.id=p.account_id JOIN world_flight_pilots f ON f.pilot=p.id WHERE p.id=? AND a.suspended=0');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const usage=db.prepare('SELECT day,sold,bought FROM world_npc_vendor_usage WHERE station=? AND asset=?');
 db.exec(`CREATE TABLE IF NOT EXISTS world_procurement(id TEXT PRIMARY KEY,issuer TEXT,station TEXT,asset TEXT,units INTEGER,reward INTEGER,status TEXT);
 CREATE INDEX IF NOT EXISTS world_procurement_local ON world_procurement(status,station);
 CREATE INDEX IF NOT EXISTS world_procurement_owner ON world_procurement(issuer,status);`);
 function contracts(p){
  return db.prepare(`SELECT c.*,t.kind,t.offered,t.destination,t.carrier,t.expires,u.name,u.account_id=(SELECT account_id FROM pilots WHERE id=?) AS ownAccount
   FROM world_procurement c LEFT JOIN world_contract_terms t ON t.id=c.id JOIN pilots u ON u.id=c.issuer JOIN accounts a ON a.id=u.account_id
   WHERE c.status IN ('open','carried') AND (c.issuer=? OR t.carrier=? OR (c.status='open' AND c.station=? AND a.suspended=0))
   ORDER BY (c.issuer=? OR t.carrier=?) DESC,c.rowid LIMIT 100`).all(p.id,p.id,p.id,p.station,p.id,p.id);
 }
 function procurement(p,a,rid){
  const now=Date.now();
  const escrow=id=>'proc-'+id;
  if(a.action==='post-contract'){
   docked(p.id,p.station);
   if(!stockItems.has(a.asset)||!amount(a.quantity)||!amount(a.wantQty))throw Error('Check requested material, quantity and ISK reward');
   if(db.prepare("SELECT COUNT(*) n FROM world_procurement WHERE issuer=? AND status IN ('open','carried')").get(p.id).n>=5)throw Error('Five contracts already open');
   db.prepare("INSERT INTO world_ledger_accounts VALUES(?,'escrow')").run(escrow(rid));
   const kind=a.kind??'material';
   if(!['material','exchange','courier'].includes(kind))throw Error('Unknown contract type');
   const pay=kind==='exchange'?a.giveAsset:'ISK';
   if(kind==='exchange'&&(!stockItems.has(pay)||pay===a.asset))throw Error('Choose a different offered material');
   if(kind==='courier'&&(typeof a.destination!=='string'||!stationRoutes(p.station).has(a.destination)||a.destination===p.station||!ITEMS[a.asset].vol))throw Error('Choose a reachable station and physical cargo');
   const legs=[{from:p.id,to:escrow(rid),asset:pay,location:loc(pay,p.station),amount:a.wantQty}];
   if(kind==='courier')legs.push({from:p.id,to:escrow(rid),asset:a.asset,location:p.station,amount:a.quantity});
   ledger.transfer('post-'+rid,legs);
   db.prepare('INSERT INTO world_contract_terms(id,kind,offered,destination) VALUES(?,?,?,?)').run(rid,kind,pay,kind==='courier'?a.destination:null);
   db.prepare("INSERT INTO world_procurement VALUES(?,?,?,?,?,?,'open')").run(rid,p.id,p.station,a.asset,a.quantity,a.wantQty);
   return {contract:rid};
  }
  const c=db.prepare("SELECT c.*,t.kind,t.offered,t.carrier,t.destination,t.ship,t.expires FROM world_procurement c LEFT JOIN world_contract_terms t ON t.id=c.id WHERE c.id=? AND c.status IN ('open','carried')").get(typeof a.trade==='string'?a.trade:'');
  if(!c)throw Error('Contract is no longer open');
  const cancel=a.action==='cancel-contract',pay=c.offered||'ISK',carried=c.status==='carried';
  const legs=[{from:escrow(c.id),to:p.id,asset:pay,location:loc(pay,c.station),amount:c.reward}];
  if(a.action==='deliver-contract'&&!carried)throw Error('Collect the parcel first');
  if(c.kind==='courier'){
   if(cancel){
    if(c.issuer!==p.id||carried&&now<c.expires)throw Error('Cannot cancel a live delivery');
    legs.push({from:escrow(c.id),to:p.id,asset:c.asset,location:c.station,amount:c.units});
   }else if(!carried){
    const supplier=docked(p.id,c.station),issuer=active.get(c.issuer);
    if(!issuer||issuer.account_id===supplier.account_id)throw Error('Choose a different account');
    const ship=deliveryRoom(p.id,c.asset,c.units);
    db.prepare('UPDATE world_contract_terms SET carrier=?,ship=?,expires=? WHERE id=?').run(p.id,ship,now+DAY,c.id);
    db.prepare("UPDATE world_procurement SET status='carried' WHERE id=?").run(c.id);
    return {contract:c.id,status:'carried'};
   }else{
    if(a.action!=='deliver-contract'||c.carrier!==p.id||now>=c.expires)throw Error('No active parcel');
    docked(p.id,c.destination);
    if(!db.prepare('SELECT 1 FROM world_flight_pilots WHERE pilot=? AND active_ship=?').get(p.id,c.ship))throw Error('Use the original courier ship');
    db.prepare('UPDATE world_ledger_balances SET location=? WHERE owner=? AND asset=? AND location=?').run(c.destination,escrow(c.id),c.asset,c.station);
    legs.push({from:escrow(c.id),to:c.issuer,asset:c.asset,location:c.destination,amount:c.units});
   }
  }else if(a.action==='deliver-contract')throw Error('No parcel');
  else if(cancel){
   if(c.issuer!==p.id)throw Error('Only the issuer can cancel');
  }else{
   const supplier=docked(p.id,c.station),issuer=active.get(c.issuer);
   if(!issuer||issuer.account_id===supplier.account_id)throw Error('A different active account must supply this contract');
   legs.push({from:p.id,to:c.issuer,asset:c.asset,location:c.station,amount:c.units});
  }
  ledger.transfer('contract-'+rid,legs);
  const status=cancel?'cancelled':'fulfilled';
  db.prepare('UPDATE world_procurement SET status=? WHERE id=?').run(status,c.id);
  return {contract:c.id,status};
 }
 const trade=db.prepare('SELECT * FROM world_direct_trades WHERE id=?');
 const shipTransfer=db.prepare('SELECT * FROM world_ship_transfers WHERE id=?');
 const loc=(asset,station)=>asset==='ISK'?'global':station;
 function docked(id,station){const p=active.get(id);if(!p||!p.docked||p.arrival_at||p.system!==station)throw Error('Both pilots must be active and docked at this station');return p;}
 const trading=db.prepare("SELECT skill,level FROM world_pilot_skills WHERE pilot=?");
 function spread(id){
  const levels=Object.fromEntries(trading.all(id).map(r=>[r.skill,r.level]));
  return (50-2*(levels.Trade||0)-(levels['Broker Relations']||0))*(1-skillBonus(levels,'market'));
 }
 const stations=Object.keys(SYSTEMS).filter(k=>SYSTEMS[k].station);
 const regionOf=k=>SYSTEMS[k]?.reference?.region||'Frontier';
 const regions=[...new Set(stations.map(regionOf))].sort();
 const depth=db.prepare(`SELECT o.location,o.side,o.price,SUM(o.remaining) AS amount
  FROM world_market_orders o JOIN pilots p ON p.id=o.owner JOIN accounts a ON a.id=p.account_id
  WHERE o.status='open' AND o.asset=? AND o.owner<>? AND a.suspended=0
  GROUP BY o.location,o.side,o.price ORDER BY o.location,o.side,CASE WHEN o.side='buy' THEN -o.price ELSE o.price END`);
 function stationRoutes(origin){
  const routes=new Map([[origin,[origin]]]);
  for(const [system,path] of routes){
   for(const next of SYSTEMS[system].links)if(SYSTEMS[next]?.station&&!routes.has(next))routes.set(next,[...path,next]);
  }
  return routes;
 }
 function regional(p,item,region=regionOf(p.station)){
  if(typeof item!=='string'||!Object.hasOwn(MARKET_DIRECTORY,item)||!regions.includes(region))throw Error('Choose a catalog item and known region');
  const now=Date.now(),margin=spread(p.id),routes=stationRoutes(p.station);
  const orders=new Map();
  for(const row of depth.all(item,p.id)){
   if(!orders.has(row.location))orders.set(row.location,{buy:[],sell:[]});
   orders.get(row.location)[row.side].push({price:row.price,amount:row.amount});
  }
  const rows=stations.filter(k=>regionOf(k)===region).map(station=>{
   const q=npc({id:p.id,station},item,now,margin);
   return {station,route:routes.get(station)||null,...(orders.get(station)||{buy:[],sell:[]}),
    nextBid:q?.nextBid,nextAsk:q?.nextAsk,
    bid:q?.availableToSell?{price:q.sellPrice,amount:q.availableToSell}:null,
    ask:q?.availableToBuy?{price:q.buyPrice,amount:q.availableToBuy}:null};
  });
  const day=Math.floor(now/DAY),locations=rows.map(r=>r.station);
  const history=db.prepare('SELECT day,npc,SUM(volume) volume,SUM(value) value,MIN(low) low,MAX(high) high FROM world_market_history WHERE asset=? AND day BETWEEN ? AND ? AND station IN ('+locations.map(()=>'?').join(',')+') GROUP BY day,npc ORDER BY day DESC').all(item,day-729,day,...locations);
  return {regions,region,origin:p.station,item,now,rows,history};
 }
 function board(p){
  const now=Date.now(),margin=spread(p.id);
  const usageRows=db.prepare('SELECT asset,day,sold,bought FROM world_npc_vendor_usage WHERE station=? AND day=?').all(p.station,Math.floor(now/DAY));
  const byAsset=new Map(usageRows.map(u=>[u.asset,u]));
  const rows=Array.from(stockItems,asset=>npc(p,asset,now,margin,byAsset));
  return {station:p.station,margin,rows};
 }
 function npc(p,asset,now=Date.now(),margin=spread(p.id),byAsset){
  if(!stockItems.has(asset))return null;
  // Jita is the benchmark. Mining stations price local ore and its minerals below hub rates.
  const ore=SYSTEMS[p.station]?.ore;
  const discount=p.station==='Jita'?0:asset===ore?10:REFINE[ore]&&Object.hasOwn(REFINE[ore],asset)?5:0;
  const base=ITEMS[asset].price;
  const day=Math.floor(now/DAY);
  const baseLimit=Math.max(1,Math.min(10000,Math.floor(2500000/Math.ceil(base*1.5))));
  const quotaBonus=(discount===10?25:discount===5?10:0)+(asset===ore&&surge(now)?25:0);
  const limit=Math.floor(baseLimit*(100+quotaBonus)/100);
  const u=byAsset?byAsset.get(asset):usage.get(p.station,asset),sold=u?.day===day?u.sold:0,bought=u?.day===day?u.bought:0;
  const saturated=discount>0&&bought*4>=limit*3;
  // Reduce the final tranche of local refined mineral payouts after heavy selling.
  const pressure=discount===5?8:5;
  const bidDiscount=discount+(saturated?pressure:0);
  const fiscal=macro(now),bidAt=d=>Math.max(1,Math.floor(base*(100-d-fiscal.faucetAdjustment)/100*(100-margin)/100));
  const sellPrice=bidAt(bidDiscount);
  const scarce=discount>0&&sold*4>=limit*3;
  const askDiscount=scarce?discount/2:discount;
  const askAt=d=>Math.ceil(base*(100-d)/100*(100+margin)/100);
  const buyPrice=askAt(askDiscount);
  // Only advertise the quantity that can trade at this price.
  const threshold=Math.ceil(limit*3/4);
  const askLimit=discount&&!scarce?threshold:limit,bidLimit=discount&&!saturated?threshold:limit;
  const nextAsk=askLimit<limit?{price:askAt(discount/2),amount:limit-askLimit}:null;
  const nextBid=bidLimit<limit?{price:bidAt(discount+pressure),amount:limit-bidLimit}:null;
  const terms={station:p.station,asset,day,buyPrice,sellPrice,limit,faucetAdjustment:fiscal.faucetAdjustment};return {...terms,nextAsk,nextBid,sold,bought,discount,askDiscount,bidDiscount,saturated,scarce,quotaBonus,faucetAdjustment:fiscal.faucetAdjustment,availableToBuy:Math.max(0,askLimit-sold),availableToSell:Math.max(0,bidLimit-bought),quote:hash(terms),resetAt:(day+1)*DAY};
 }
 function state(p,item){const now=Date.now();const nearby=db.prepare(`SELECT p.id,p.name FROM pilots p JOIN accounts a ON a.id=p.account_id JOIN world_flight_pilots f ON f.pilot=p.id WHERE p.account_id<>? AND a.suspended=0 AND f.system=? AND f.docked=1 AND f.arrival_at=0 ORDER BY p.name,p.id LIMIT 128`).all(active.get(p.id)?.account_id,p.station);
  const pending=db.prepare(`SELECT t.*,COALESCE(s.name,'Unavailable pilot') senderName,COALESCE(r.name,'Unavailable pilot') recipientName FROM world_direct_trades t LEFT JOIN pilots s ON s.id=t.sender LEFT JOIN pilots r ON r.id=t.recipient WHERE (t.sender=? OR t.recipient=?) AND t.status='pending' AND t.expires>? ORDER BY t.expires,t.id LIMIT 40`).all(p.id,p.id,now);
  const pendingSt=db.prepare(`SELECT t.*,COALESCE(s.name,'Unavailable pilot') senderName,COALESCE(r.name,'Unavailable pilot') recipientName,o.hull FROM world_ship_transfers t LEFT JOIN pilots s ON s.id=t.sender LEFT JOIN pilots r ON r.id=t.recipient JOIN world_owned_ships o ON o.id=t.ship_id WHERE (t.sender=? OR t.recipient=?) AND t.status='pending' AND t.expires>? ORDER BY t.expires,t.id LIMIT 40`).all(p.id,p.id,now);
  return {destinations:[...stationRoutes(p.station).keys()].filter(k=>k!==p.station),materials:[...stockItems].sort(),contracts:contracts(p),npc:npc(p,item,now),npcItems:stockItems.size,nearby,pending,pendingTransfers:pendingSt};
 }
 function act(p,a,rid,resting=false){
  const now=Date.now();
  if(['post-contract','fill-contract','cancel-contract','deliver-contract'].includes(a.action))return procurement(p,a,rid);
  if(a.action==='npc-buy'||a.action==='npc-sell'){
   if(!resting)docked(p.id,p.station);const q=npc(p,a.asset,now);if(!q||!amount(a.quantity)||a.quote!==q.quote)throw Error('Invalid or stale NPC quote');
   const buying=a.action==='npc-buy',unit=buying?q.buyPrice:q.sellPrice,n=a.quantity;if(n>(buying?q.availableToBuy:q.availableToSell))throw Error('Quantity exceeds NPC volume at this price');
   const value=n*unit,isk=ledger.balance(p.id,'ISK','global'),stock=ledger.balance(p.id,a.asset,p.station),tax=buying?null:saleTax(p.id,value),newIsk=isk+(buying?-value:value-(tax?.amount||0)),newStock=stock+(buying?n:-n);
   if(!Number.isSafeInteger(value)||newIsk<0||newStock<0||newIsk>MAX||newStock>MAX)throw Error('Insufficient balance or stock limit');
   put.run(p.id,'ISK','global',newIsk);put.run(p.id,a.asset,p.station,newStock);
   if(tax){const balance=ledger.balance(tax.to,'ISK','global')+tax.amount;if(balance>MAX)throw Error('Corporation treasury balance overflow');put.run(tax.to,'ISK','global',balance);}
   const sold=q.sold+(buying?n:0),bought=q.bought+(buying?0:n);
   db.prepare('INSERT INTO world_npc_vendor_usage VALUES(?,?,?,?,?) ON CONFLICT(station,asset) DO UPDATE SET day=excluded.day,sold=excluded.sold,bought=excluded.bought').run(p.station,a.asset,q.day,sold,bought);
   record(a.asset,p.station,1,n,unit,now);
   supplyFlow.run(q.day,buying?0:value,buying?value:0,0);
   return {asset:a.asset,quantity:n,unit,value,tax:tax?.amount||0,side:buying?'buy':'sell'};
  }
  if(a.action==='trade-offer'){
   const sender=docked(p.id,p.station),recipient=docked(typeof a.target==='string'?a.target:'',p.station);if(sender.account_id===recipient.account_id)throw Error('Trade requires another account');
   const give=a.giveAsset,want=a.wantAsset,gq=a.giveQty,wq=a.wantQty;
   if(give===want||!(give==='ISK'||validItem(give))||!(want==='ISK'||validItem(want))||!amount(gq)||!amount(wq))throw Error('Invalid trade terms');
   if(ledger.balance(p.id,give,loc(give,p.station))<gq)throw Error('Insufficient offered stock');
   db.prepare("UPDATE world_direct_trades SET status='expired' WHERE status='pending' AND expires<=?").run(now);
   const count=(field,id)=>db.prepare(`SELECT count(*) n FROM world_direct_trades WHERE ${field}=? AND status='pending'`).get(id).n;
   if(count('sender',p.id)>=8||count('recipient',recipient.id)>=32||db.prepare("SELECT count(*) n FROM world_direct_trades WHERE status='pending'").get().n>=1024)throw Error('Pending trade limit reached');
   db.prepare("INSERT INTO world_direct_trades VALUES(?,?,?,?,?,?,?,?,?,'pending')").run(rid,p.id,recipient.id,p.station,give,gq,want,wq,now+EXPIRY);
   return {tradeId:rid,status:'pending',expires:now+EXPIRY};
  }
  const t=trade.get(typeof a.trade==='string'?a.trade:'');if(!t||t.status!=='pending'||t.expires<=now)throw Error('Trade unavailable or expired');
  if(a.action==='trade-cancel'){if(t.sender!==p.id)throw Error('Only sender may cancel');}
  else if(a.action==='trade-decline'){if(t.recipient!==p.id)throw Error('Only recipient may decline');}
  else if(a.action==='trade-accept'){
   if(t.recipient!==p.id)throw Error('Only recipient may accept');const s=docked(t.sender,t.station),r=docked(t.recipient,t.station);if(s.account_id===r.account_id)throw Error('Trade requires another account');
   const gl=loc(t.give_asset,t.station),wl=loc(t.want_asset,t.station);
   if(ledger.balance(t.sender,t.give_asset,gl)<t.give_qty||ledger.balance(t.recipient,t.want_asset,wl)<t.want_qty)throw Error('Trade assets no longer available');
   ledger.transfer('direct-'+rid,[{from:t.sender,to:t.recipient,asset:t.give_asset,location:gl,amount:t.give_qty},{from:t.recipient,to:t.sender,asset:t.want_asset,location:wl,amount:t.want_qty}]);
  }else throw Error('Unknown trade action');
    const status={'trade-accept':'completed','trade-cancel':'cancelled','trade-decline':'declined'}[a.action];db.prepare('UPDATE world_direct_trades SET status=? WHERE id=?').run(status,t.id);return {tradeId:t.id,status};
    const st=shipTransfer.get(typeof a.trade==='string'?a.trade:'');
    if(a.action==='ship-transfer-offer'){
     const sender=docked(p.id,p.station),recipient=docked(typeof a.target==='string'?a.target:'',p.station);if(sender.account_id===recipient.account_id)throw Error('Ship transfer requires another account');
     const ship=db.prepare('SELECT * FROM world_owned_ships WHERE id=? AND pilot=? AND system=?').get(a.ship,p.id,p.station);if(!ship)throw Error('Ship not owned at this station');
     if(db.prepare('SELECT 1 FROM world_ship_cargo WHERE ship=? AND amount>0').get(a.ship))throw Error('Unload cargo first');
     if(db.prepare('SELECT 1 FROM world_ship_modules WHERE ship=?').get(a.ship))throw Error('Unfit modules first');
     if(db.prepare('SELECT 1 FROM world_ship_mining_drones WHERE ship=?').get(a.ship))throw Error('Unload drones first');
     if(db.prepare('SELECT 1 FROM world_npc_patrols WHERE ship=?').get(a.ship))throw Error('Ship has active patrol');
     if(db.prepare('SELECT 1 FROM world_ship_transfers WHERE ship_id=? AND status=?').get(a.ship,'pending'))throw Error('Ship already has pending transfer');
     const count=(field,id)=>db.prepare(`SELECT count(*) n FROM world_ship_transfers WHERE ${field}=? AND status='pending'`).get(id).n;
     if(count('sender',p.id)>=8||count('recipient',recipient.id)>=32||db.prepare("SELECT count(*) n FROM world_ship_transfers WHERE status='pending'").get().n>=1024)throw Error('Pending transfer limit reached');
     db.prepare("INSERT INTO world_ship_transfers VALUES(?,?,?,?,?,?,'pending')").run(rid,p.id,recipient.id,p.station,a.ship,now+EXPIRY);
     return {tradeId:rid,status:'pending',expires:now+EXPIRY};
    }
    if(!st||st.status!=='pending'||st.expires<=now)throw Error('Transfer unavailable or expired');
    if(a.action==='ship-transfer-cancel'){if(st.sender!==p.id)throw Error('Only sender may cancel');}
    else if(a.action==='ship-transfer-decline'){if(st.recipient!==p.id)throw Error('Only recipient may decline');}
    else if(a.action==='ship-transfer-accept'){
     if(st.recipient!==p.id)throw Error('Only recipient may accept');const s=docked(st.sender,st.station),r=docked(st.recipient,st.station);if(s.account_id===r.account_id)throw Error('Transfer requires another account');
     if(db.prepare('SELECT count(*) n FROM world_owned_ships WHERE pilot=?').get(st.recipient).n>=16)throw Error('Recipient hangar full');
     db.prepare('UPDATE world_owned_ships SET pilot=? WHERE id=?').run(st.recipient,st.ship_id);
     db.prepare('UPDATE world_flight_pilots SET active_ship=? WHERE pilot=? AND active_ship=?').run(st.ship_id,st.recipient,st.ship_id);
    }else throw Error('Unknown transfer action');
    const tstatus={'ship-transfer-accept':'completed','ship-transfer-cancel':'cancelled','ship-transfer-decline':'declined'}[a.action];
    db.prepare('UPDATE world_ship_transfers SET status=? WHERE id=?').run(tstatus,st.id);
    return {tradeId:st.id,status:tstatus};}
 function sourceCosts(p,sources){
  const routes=stationRoutes(p.station);
  const nearby=stations.filter(k=>k!==p.station&&routes.has(k)&&regionOf(k)===regionOf(p.station))
   .sort((a,b)=>routes.get(a).length-routes.get(b).length||a.localeCompare(b));
  const now=Date.now(),margin=spread(p.id);
  return Object.entries(sources).map(([asset,needed])=>{
   const q=npc(p,asset,now,margin);
   const first=Math.min(needed,q?.availableToBuy||0);
   const second=Math.min(needed-first,q?.nextAsk?.amount||0);
   const offers=depth.all(asset,p.id).filter(x=>x.side==='sell');
   function estimate(station,q){
    const asks=offers.filter(x=>x.location===station);
    const first=q?.availableToBuy,second=q?.nextAsk?.amount;
    if(first)asks.push({price:q.buyPrice,amount:first,npc:true});
    if(second)asks.push({...q.nextAsk,npc:true});
    // Stable sort leaves player orders ahead of equal-priced station stock.
    asks.sort((a,b)=>a.price-b.price);
    let short=needed,players=0,total=0n;
    for(const ask of asks){
     if(!short)break;
     const units=Math.min(short,ask.amount);
     short-=units;
     if(!ask.npc)players+=units;
     total+=BigInt(units)*BigInt(ask.price);
    }
    return {players,npc:needed-short-players,short,cost:String(total)};
   }
   const local=estimate(p.station,q);
   let alternative=null;
   for(const station of nearby){
    const offer=estimate(station,npc({id:p.id,station},asset,now,margin));
    if(offer.short||(!local.short&&BigInt(offer.cost)>=BigInt(local.cost)))continue;
    if(!alternative||BigInt(offer.cost)<BigInt(alternative.cost))
     alternative={...offer,station,route:routes.get(station)};
   }
   return {asset,local,alternative,units:first+second,short:needed-first-second,
    cost:first*(q?.buyPrice||0)+second*(q?.nextAsk?.price||0)};
  });
 }
 return {state,act,board,npc,regional,sourceCosts,metrics:macro,recordFlow:(now,issued=0,removed=0,bounties=0)=>supplyFlow.run(Math.floor(now/DAY),issued,removed,bounties)};
}
module.exports={open,stockItems};
