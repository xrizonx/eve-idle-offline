'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-treasury-')),file=path.join(dir,'test.sqlite');let db,e,w,n=0,seq=0,corp;
const owners={p:'a',q:'b',r:'c'};function reopen(){db?.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');}
function open(){w=require('./shared-world').open(db);e=require('./shared-economy').open(db);}
function pass(label,fn){fn();n++;console.log('PASS '+label);}
function act(p,action,extra={}){return e.act(owners[p],{pilot:p,action,requestId:'treasury-request-'+String(++seq).padStart(8,'0'),...extra});}
const view=p=>act(p,'view',{item:'Veldspar'}),finance=(p,action,extra={})=>act(p,action,{corporation:corp,...extra}),balance=p=>view(p).wallet,treasury=p=>view(p).treasury?.balance;
const social=(p,action,extra={})=>w.act(owners[p],{slot:1,action,...extra});
try{reopen();db.exec(`CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER);CREATE TABLE archived_pilots(id TEXT PRIMARY KEY,name TEXT); INSERT INTO accounts VALUES('a',0),('b',0),('c',0);INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1),('r','c','Third',1);`);open();for(const p of Object.keys(owners)){db.exec('BEGIN');e.init(p);db.exec('COMMIT');}
pass('nonmember finance denied; new corp starts empty',()=>{assert.equal(view('p').treasury,null);assert.throws(()=>finance('p','corp-deposit',{quantity:10}));social('p','create',{name:'Test Corp',ticker:'TEST'});corp=view('p').treasury.id;social('q','join',{corporation:corp});assert.equal(treasury('q'),0);assert.equal(view('p').treasury.taxBps,0);});
pass('members pool actual Jita minerals and unlock a persistent array',()=>{
 const before=view('p').miningPlan.quantity;
 const input={asset:'Tritanium',quantity:1,requestId:'project-donation-0001'};
 assert.throws(()=>finance('r','build-array',input));
 assert.throws(()=>finance('q','build-array',input));
 for(const [asset,n] of Object.entries(view('q').community.project.recipe)){
  const pilot=asset==='Tritanium'?'q':'p';
  db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES(?,?,'Jita',?)").run(pilot,asset,n);
  if(pilot==='q'){
   finance(pilot,'build-array',input);assert(finance(pilot,'build-array',input).replayed);
   assert.throws(()=>finance(pilot,'build-array',{asset,quantity:n}));
  }
  finance(pilot,'build-array',{asset,quantity:n-(pilot==='q'?1:0)});
  assert(!view(pilot).inventory.some(i=>i.asset===asset));
 }
 reopen();open();assert(view('q').community.project.complete);
 assert.equal(view('p').miningPlan.quantity,Math.floor(before*1.05));assert.equal(view('r').miningPlan.extra,0);
});
pass('corporation warehouse retains custody and restricts retrieval',()=>{
 const materials=view('p').community.facilities.find(x=>x.kind==='warehouse').recipe;
 for(const [asset,n] of Object.entries(materials)){
  db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES(?,?,'Jita',?)").run('q',asset,n+20);
  finance('q','build-array',{kind:'warehouse',asset,quantity:n});
 }
 const goods={asset:'Tritanium',quantity:20};
 finance('q','corp-store',goods);assert.throws(()=>finance('q','corp-retrieve',goods));
 assert.equal(view('p').treasury.storage[0].amount,20);
 finance('p','corp-retrieve',goods);assert.equal(view('q').treasury.storage.length,0);
});
pass('shipyard and research laboratory affect only new matching quotes',()=>{
 const quote=asset=>act('p','industry-quote',{asset,quantity:1}).duration;
 const hull=view('p').flight.industry.offers.find(x=>x.asset.startsWith('Packaged ')).asset;
 const before=quote(hull),basic=quote('Mining Laser I');
 for(const x of view('p').community.facilities.filter(x=>x.kind!=='warehouse')){
  for(const [asset,quantity] of Object.entries(x.recipe)){
   db.prepare("INSERT OR REPLACE INTO world_ledger_balances VALUES(?,?,'Jita',?)").run('q',asset,quantity);
   finance('q','build-array',{kind:x.kind,asset,quantity});
  }
 }
 assert.equal(quote(hull),Math.ceil(before*.9));assert.equal(quote('Mining Laser I'),basic);
 db.prepare("INSERT INTO world_grades VALUES('p','industry',2)").run();
 assert.equal(quote('Mining Laser I'),Math.ceil(basic*.96));
});
pass('deposit exactly once and request conflict',()=>{const a={quantity:1000,requestId:'deposit-replay-test-0001'};finance('q','corp-deposit',a);assert(finance('q','corp-deposit',a).replayed);assert.throws(()=>finance('q','corp-deposit',{...a,quantity:1001}));assert.equal(balance('q'),99000);assert.equal(treasury('p'),1000);});
pass('foreign, negative and insufficient deposits rejected',()=>{assert.throws(()=>finance('r','corp-deposit',{quantity:1}));assert.throws(()=>finance('p','corp-deposit',{quantity:-1}));assert.throws(()=>finance('p','corp-deposit',{quantity:100001}));assert.equal(treasury('p'),1000);});
pass('members and officers cannot spend or change tax',()=>{social('p','promote',{target:'q'});assert.throws(()=>finance('q','corp-withdraw',{quantity:1}));assert.throws(()=>finance('q','corp-tax',{rate:1000}));assert.throws(()=>finance('p','corp-tax',{rate:2001}));assert.throws(()=>finance('p','corp-tax',{rate:0.5}));});
pass('owner withdrawal and replay preserve conservation',()=>{const before=balance('p')+balance('q')+treasury('p'),a={quantity:200,requestId:'withdraw-replay-test-001'};finance('p','corp-withdraw',a);assert(finance('p','corp-withdraw',a).replayed);assert.equal(balance('p')+balance('q')+treasury('p'),before);assert.equal(treasury('p'),800);assert.throws(()=>finance('p','corp-withdraw',{quantity:801}));});
pass('tax configuration and audit persist',()=>{finance('p','corp-tax',{rate:1000});reopen();open();assert.equal(view('q').treasury.taxBps,1000);assert.equal(treasury('q'),800);assert.equal(view('q').treasury.history[0].kind,'tax-rate');assert.equal(view('r').treasury,null);});
pass('manual sell fill taxed, buyer pays gross, replay safe',()=>{const o=act('q','place',{side:'sell',item:'Veldspar',quantity:10,price:20}).orderId,b=balance('q'),c=treasury('q'),r=balance('r');const a={order:o,quantity:10,price:20,requestId:'tax-fill-replay-test-001'};act('r','take',a);assert(act('r','take',a).replayed);assert.equal(balance('q'),b+180);assert.equal(balance('r'),r-200);assert.equal(treasury('q'),c+20);});
pass('manual buy fill taxes seller not buyer',()=>{const o=act('r','place',{side:'buy',item:'Veldspar',quantity:5,price:20}).orderId,b=balance('q'),c=treasury('q');act('q','take',{order:o,quantity:5,price:20});assert.equal(balance('q'),b+90);assert.equal(treasury('q'),c+10);});
pass('automatic matching uses actual price and preserves refunds',()=>{const b=balance('q'),r=balance('r'),c=treasury('q');act('q','place',{side:'sell',item:'Veldspar',quantity:10,price:20});act('r','place',{side:'buy',item:'Veldspar',quantity:10,price:25});assert.equal(balance('q'),b+180);assert.equal(balance('r'),r-200);assert.equal(treasury('q'),c+20);});
pass('cancel escrow is not taxed',()=>{const b=balance('q'),c=treasury('q'),o=act('q','place',{side:'buy',item:'Veldspar',quantity:10,price:1}).orderId;act('q','cancel',{order:o});assert.equal(balance('q'),b);assert.equal(treasury('q'),c);});
pass('NPC sales split income, purchases and direct barter exempt',()=>{const quote=view('q').commerce.npc,b=balance('q'),c=treasury('q'),gross=20*quote.sellPrice,tax=Math.floor(gross/10);act('q','npc-sell',{asset:'Veldspar',quantity:20,quote:quote.quote});assert.equal(balance('q'),b+gross-tax);assert.equal(treasury('q'),c+tax);act('q','npc-buy',{asset:'Veldspar',quantity:1,quote:quote.quote});assert.equal(treasury('q'),c+tax);const trade=act('q','trade-offer',{target:'r',giveAsset:'Veldspar',giveQty:1,wantAsset:'ISK',wantQty:100}).tradeId;act('r','trade-accept',{trade});assert.equal(treasury('q'),c+tax);});
pass('forced audit failure rolls back entire market settlement',()=>{const o=act('q','place',{side:'sell',item:'Veldspar',quantity:1,price:100}).orderId,b=balance('q'),r=balance('r'),c=treasury('q');db.exec("CREATE TRIGGER fail_tax BEFORE INSERT ON world_corp_finance_audit WHEN NEW.kind='sale-tax' BEGIN SELECT RAISE(ABORT,'synthetic audit failure');END;");assert.throws(()=>act('r','take',{order:o,quantity:1,price:100}));assert.equal(balance('q'),b);assert.equal(balance('r'),r);assert.equal(treasury('q'),c);assert.equal(db.prepare('SELECT remaining FROM world_market_orders WHERE id=?').get(o).remaining,1);db.exec('DROP TRIGGER fail_tax');act('q','cancel',{order:o});});
pass('suspension blocks access and role transfer changes authority',()=>{db.exec("UPDATE accounts SET suspended=1 WHERE id='b'");assert.throws(()=>finance('q','corp-deposit',{quantity:1}));db.exec("UPDATE accounts SET suspended=0 WHERE id='b'");social('p','transfer',{target:'q',confirm:'TEST'});assert.throws(()=>finance('p','corp-withdraw',{quantity:1}));finance('q','corp-withdraw',{quantity:1});});
pass('former member cannot see funds or use stale corporation',()=>{social('p','leave');assert.equal(view('p').treasury,null);assert.throws(()=>finance('p','corp-deposit',{quantity:1}));});
pass('funded disband rejected; empty disband preserves audit',()=>{assert.throws(()=>social('q','disband',{confirm:'TEST'}));finance('q','corp-withdraw',{quantity:treasury('q')});social('q','disband',{confirm:'TEST'});assert.equal(view('q').treasury,null);assert(db.prepare('SELECT count(*) n FROM world_corp_finance_audit WHERE corp=?').get(corp).n>0);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);});
console.log('TOTAL '+n);
}finally{db?.close();fs.rmSync(dir,{recursive:true,force:true});}
