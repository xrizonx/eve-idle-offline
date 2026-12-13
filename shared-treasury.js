'use strict';
// Corporate custody uses a reserved ledger-account namespace. All mutations run
// inside the caller's transaction; tax is assessed on actual sale proceeds only.
const {open:openLedger}=require('./shared-ledger');
const MAX=1_000_000_000_000_000;
function open(db){
 const ledger=openLedger(db);
 db.exec(`CREATE TABLE IF NOT EXISTS world_corp_finance(corp TEXT PRIMARY KEY REFERENCES world_corps(id) ON DELETE CASCADE, custody TEXT NOT NULL UNIQUE REFERENCES world_ledger_accounts(id), tax_bps INTEGER NOT NULL DEFAULT 0 CHECK(tax_bps BETWEEN 0 AND 2000));
 CREATE TABLE IF NOT EXISTS world_corp_finance_audit(seq INTEGER PRIMARY KEY,corp TEXT NOT NULL,actor TEXT NOT NULL,kind TEXT NOT NULL,amount INTEGER NOT NULL,rate INTEGER NOT NULL,at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS world_corp_finance_history ON world_corp_finance_audit(corp,seq);
 CREATE TRIGGER IF NOT EXISTS world_corp_finance_no_funded_disband BEFORE DELETE ON world_corps WHEN EXISTS(SELECT 1 FROM world_corp_finance f JOIN world_ledger_balances b ON b.owner=f.custody WHERE f.corp=OLD.id AND b.amount>0) BEGIN SELECT RAISE(ABORT,'Empty corporation treasury before disbanding'); END;`);
 const membership=db.prepare(`SELECT c.id,c.ticker,c.owner,m.role,f.custody,COALESCE(f.tax_bps,0) tax_bps FROM world_members m JOIN world_corps c ON c.id=m.corp_id JOIN pilots p ON p.id=m.pilot_id JOIN accounts a ON a.id=p.account_id LEFT JOIN world_corp_finance f ON f.corp=c.id WHERE m.pilot_id=? AND a.suspended=0`);
 const audit=db.prepare('INSERT INTO world_corp_finance_audit(corp,actor,kind,amount,rate,at) VALUES(?,?,?,?,?,?)');
 function ensure(m){if(m.custody)return m.custody;const custody='corp-treasury-'+m.id;db.prepare("INSERT INTO world_ledger_accounts VALUES(?,'escrow')").run(custody);db.prepare('INSERT INTO world_corp_finance(corp,custody) VALUES(?,?)').run(m.id,custody);return custody;}
 function state(p){const m=membership.get(p);if(!m)return null;return {id:m.id,ticker:m.ticker,owner:m.owner===p,role:m.owner===p?'owner':m.role,balance:m.custody?ledger.balance(m.custody,'ISK','global'):0,taxBps:m.tax_bps,history:db.prepare('SELECT actor,kind,amount,rate,at FROM world_corp_finance_audit WHERE corp=? ORDER BY seq DESC LIMIT 30').all(m.id)};}
 function act(p,a,rid){const m=membership.get(p.id);if(!m||a.corporation!==m.id)throw Error('Current corporation membership required');const owner=m.owner===p.id;
  if(a.action==='corp-tax'){if(!owner)throw Error('Only the corporation owner may change tax');if(!Number.isInteger(a.rate)||a.rate<0||a.rate>2000)throw Error('Tax must be 0–2000 basis points');ensure(m);db.prepare('UPDATE world_corp_finance SET tax_bps=? WHERE corp=?').run(a.rate,m.id);audit.run(m.id,p.id,'tax-rate',0,a.rate,Date.now());return {taxBps:a.rate};}
  if(!['corp-deposit','corp-withdraw'].includes(a.action))throw Error('Unknown treasury action');if(a.action==='corp-withdraw'&&!owner)throw Error('Only the corporation owner may withdraw');if(!Number.isSafeInteger(a.quantity)||a.quantity<1||a.quantity>MAX)throw Error('Invalid treasury amount');const custody=ensure(m),deposit=a.action==='corp-deposit';
  ledger.transfer('treasury-'+rid,[{from:deposit?p.id:custody,to:deposit?custody:p.id,asset:'ISK',location:'global',amount:a.quantity}]);audit.run(m.id,p.id,deposit?'deposit':'withdraw',a.quantity,m.tax_bps,Date.now());return {balance:ledger.balance(custody,'ISK','global'),amount:a.quantity};
 }
 // The callback runs inside the market transaction before settlement. The audit
 // insert rolls back with the settlement if any ledger leg fails.
 function sale(seller,value,kind='sale-tax'){const m=membership.get(seller);if(!m||!m.custody||!m.tax_bps)return null;const amount=Number(BigInt(value)*BigInt(m.tax_bps)/10000n);if(!amount)return null;audit.run(m.id,seller,kind,amount,m.tax_bps,Date.now());return {to:m.custody,amount};}
 return {state,act,sale};
}
module.exports={open};
