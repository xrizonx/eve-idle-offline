'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process'),{DatabaseSync}=require('node:sqlite');
const {open}=require('./shared-market');
const {Worker,workerData,parentPort}=require('node:worker_threads');
if(workerData?.marketRace){
 const {file,buyer,rounds}=workerData;
 const db=new DatabaseSync(file);
 try{
  db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL');
  const market=open(db);
  parentPort.once('message',()=>{
   let won=0,replayed=0,unavailable=0;
   try{
    for(let i=0;i<rounds;i++){
     // All connections retry the same command on even rounds. On odd rounds
     // two buyers compete for the one remaining unit of an order.
     const id=i%2?buyer:'a';
     try{
      const result=market.take('take-'+id+'-'+i,id,'sale-'+i,1,10);
      if(result.replayed)replayed++;else won++;
     }catch(e){
      if(i%2&&e.message==='Order unavailable')unavailable++;
      else throw e;
     }
    }
   }finally{db.close();}
   parentPort.postMessage({won,replayed,unavailable});
  });
  parentPort.postMessage('ready');
 }catch(e){db.close();throw e;}
 return;
}
if(process.argv[2]==='crash'){const db=new DatabaseSync(process.argv[3]);db.exec('PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL');const m=open(db);db.function('crash_now',()=>process.exit(73));db.exec('CREATE TEMP TRIGGER crash_after_debit BEFORE INSERT ON world_market_orders BEGIN SELECT crash_now(); END');m.place('crash','b','crash','sell','Tritanium','Jita',2,10);process.exit(99);}
const root=fs.mkdtempSync(path.join(os.tmpdir(),'market130-')),file=path.join(root,'test.sqlite');let db,m,n=0;
function connect(){db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=1000');m=open(db);}
const ck=(name,fn)=>{fn();console.log('PASS',name);n++};const balance=(o,a='ISK',l='global')=>m.balance(o,a,l);const total=a=>db.prepare('SELECT sum(amount) n FROM world_ledger_balances WHERE asset=?').get(a).n;
try{connect();db.exec("INSERT INTO world_ledger_accounts VALUES('a','pilot'),('b','pilot'),('c','pilot');INSERT INTO world_ledger_balances VALUES('a','ISK','global',1000),('b','Tritanium','Jita',100),('c','ISK','global',500),('c','Tritanium','Amarr',20)");
ck('sell order reserves station assets',()=>{m.place('p1','b','s1','sell','Tritanium','Jita',40,10);assert.equal(balance('b','Tritanium','Jita'),60);assert.equal(balance('market-escrow-s1','Tritanium','Jita'),40)});
ck('placement retry does not reserve twice',()=>{assert.equal(m.place('p1','b','s1','sell','Tritanium','Jita',40,10).replayed,true);assert.equal(balance('b','Tritanium','Jita'),60)});
ck('receipt conflict rejected',()=>assert.throws(()=>m.place('p1','b','s1','sell','Tritanium','Jita',41,10),/receipt conflict/));
ck('partial fill moves both assets and updates order',()=>{assert.equal(m.take('f1','a','s1',15,10).remaining,25);assert.equal(balance('a'),850);assert.equal(balance('b'),150);assert.equal(balance('a','Tritanium','Jita'),15)});
ck('fill replay does not debit twice',()=>{assert.equal(m.take('f1','a','s1',15,10).replayed,true);assert.equal(balance('a'),850)});
ck('stale quote rejected',()=>assert.throws(()=>m.take('stale','a','s1',1,11),/Price changed/));
ck('oversized fill rejected',()=>assert.throws(()=>m.take('oversize','a','s1',26,10),/unavailable/));
ck('self trade rejected',()=>assert.throws(()=>m.take('self','b','s1',1,10),/Self trade/));
ck('non-owner cancellation rejected',()=>assert.throws(()=>m.cancel('badcancel','a','s1'),/unavailable/));
ck('cancel releases only unfilled escrow',()=>{m.cancel('c1','b','s1');assert.equal(balance('b','Tritanium','Jita'),85);assert.equal(balance('market-escrow-s1','Tritanium','Jita'),0);assert.equal(m.book('Tritanium','Jita','sell').length,0)});
ck('cancel replay safe',()=>assert.equal(m.cancel('c1','b','s1').replayed,true));
ck('buy order reserves ISK',()=>{m.place('p2','a','b1','buy','Tritanium','Jita',20,12);assert.equal(balance('a'),610);assert.equal(balance('market-escrow-b1'),240)});
ck('wrong station seller has no eligible stock',()=>{assert.throws(()=>m.take('wrong','c','b1',1,12),/Insufficient/);assert.equal(balance('market-escrow-b1'),240);assert.equal(m.book('Tritanium','Jita','buy')[0].remaining,20)});
ck('buy order full fill settles and closes',()=>{assert.equal(m.take('f2','b','b1',20,12).status,'filled');assert.equal(balance('a','Tritanium','Jita'),35);assert.equal(balance('b'),390);assert.equal(balance('market-escrow-b1'),0)});
ck('cannot fill closed order',()=>assert.throws(()=>m.take('closed','b','b1',1,12),/unavailable/));
ck('failed placement leaves no order escrow or receipt',()=>{assert.throws(()=>m.place('bad','c','bad','sell','Tritanium','Jita',1,1),/Insufficient/);assert.equal(db.prepare("SELECT count(*) n FROM world_ledger_accounts WHERE id='market-escrow-bad'").get().n,0);assert.equal(db.prepare("SELECT count(*) n FROM world_market_receipts WHERE id='bad'").get().n,0)});
ck('insufficient buyer funds rollback',()=>{m.place('p3','b','s2','sell','Tritanium','Jita',10,100);assert.throws(()=>m.take('poor','c','s2',6,100),/Insufficient/);assert.equal(balance('c'),500);assert.equal(m.book('Tritanium','Jita','sell')[0].remaining,10)});
ck('overflow and invalid orders rejected',()=>{assert.throws(()=>m.place('huge','a','huge','buy','Tritanium','Jita',MAX(),MAX()),/overflow/);assert.throws(()=>m.place('invalid','a','invalid','buy','ISK','Jita',1,1),/Invalid/);function MAX(){return 1e15}});
ck('book price sorting and pagination',()=>{m.place('p4','b','s3','sell','Tritanium','Jita',5,50);assert.equal(m.book('Tritanium','Jita','sell',1,0)[0].id,'s3');assert.equal(m.book('Tritanium','Jita','sell',1,1)[0].id,'s2');assert.equal(m.book('Tritanium','Amarr','sell').length,0)});
ck('conservation before restart',()=>{assert.equal(total('ISK'),1500);assert.equal(total('Tritanium'),120)});
ck('outer transaction rolls back ledger when order insert fails',()=>{db.exec("CREATE TEMP TRIGGER abort_order BEFORE INSERT ON world_market_orders BEGIN SELECT RAISE(ABORT,'injected failure'); END");const before=balance('b','Tritanium','Jita');assert.throws(()=>m.place('inject','b','inject','sell','Tritanium','Jita',1,1),/injected failure/);assert.equal(balance('b','Tritanium','Jita'),before);assert.equal(db.prepare("SELECT count(*) n FROM world_ledger_receipts WHERE id='market-inject'").get().n,0);db.exec('DROP TRIGGER abort_order')});
ck('process exit after debit before order commit rolls back',()=>{const before=balance('b','Tritanium','Jita');db.close();const child=spawnSync(process.execPath,[__filename,'crash',file]);assert.equal(child.status,73,child.stderr.toString());connect();assert.equal(balance('b','Tritanium','Jita'),before);assert.equal(db.prepare("SELECT count(*) n FROM world_ledger_accounts WHERE id='market-escrow-crash'").get().n,0);assert.equal(db.prepare("SELECT count(*) n FROM world_ledger_receipts WHERE id='market-crash'").get().n,0);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')});
ck('committed receipt survives restart',()=>{assert.equal(m.take('f2','b','b1',20,12).replayed,true);assert.equal(balance('b'),390);assert.equal(total('ISK'),1500);assert.equal(total('Tritanium'),120)});

}finally{try{db.close()}catch{}fs.rmSync(root,{recursive:true,force:true})}

async function race(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'market-race-')),file=path.join(root,'race.sqlite');
 const workers=[],db=new DatabaseSync(file),rounds=200;
 try{
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
  const market=open(db);
  db.exec("INSERT INTO world_ledger_accounts VALUES('a','pilot'),('b','pilot'),('c','pilot');INSERT INTO world_ledger_balances VALUES('a','ISK','global',5000),('b','Tritanium','Jita',200),('c','ISK','global',5000)");
  for(let i=0;i<rounds;i++)market.place('place-'+i,'b','sale-'+i,'sell','Tritanium','Jita',1,10);
  let ready=0;
  const results=await Promise.all(['a','c'].map(buyer=>new Promise((resolve,reject)=>{
   const w=new Worker(__filename,{workerData:{marketRace:true,file,buyer,rounds}});workers.push(w);
   const timeout=setTimeout(()=>reject(Error('Market worker stalled')),30000);
   let result;
   w.on('error',reject);
   w.on('message',msg=>{
    if(msg==='ready'){
     if(++ready===2)for(const worker of workers)worker.postMessage('go');
    }else result=msg;
   });
   w.on('exit',code=>{
    clearTimeout(timeout);
    if(code||!result)reject(Error('Market worker exited without completing'));
    else resolve(result);
   });
  })));
  for(const [key,count] of Object.entries({won:rounds,replayed:rounds/2,unavailable:rounds/2}))
   assert.equal(results.reduce((sum,r)=>sum+r[key],0),count);
  assert.equal(market.balance('b','ISK','global'),rounds*10);
  assert.equal(market.balance('a','ISK','global')+market.balance('c','ISK','global'),10000-rounds*10);
  assert.equal(market.balance('a','Tritanium','Jita')+market.balance('c','Tritanium','Jita'),rounds);
  assert.equal(db.prepare('SELECT SUM(volume) n FROM world_market_history').get().n,rounds);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  console.log('PASS two concurrent market connections settle 200 orders once across retries and competing fills');
 }finally{
  await Promise.all(workers.map(w=>w.terminate()));db.close();fs.rmSync(root,{recursive:true,force:true});
 }
}
race().then(()=>console.log('TOTAL',n+1)).catch(e=>{console.error(e);process.exitCode=1});
