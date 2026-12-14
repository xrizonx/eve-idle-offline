'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-weapons-')),file=path.join(dir,'world.sqlite');let db,e,n=0,seq=0;
function start(){db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL');}
function check(name,fn){fn();n++;console.log('PASS '+name);}
try{start();db.exec(`CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER);CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER);INSERT INTO accounts VALUES('a',0),('b',0);INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);`);e=open(db);for(const id of ['p','q']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}const act=(action,args={},id='p',acc='a')=>e.act(acc,{pilot:id,action,requestId:'weapons-request-'+String(++seq).padStart(8,'0'),...args});const v=()=>act('view'),ship=v().flight.activeShip;
 const seed=(asset,amount)=>db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount').run('p',asset,'Jita',amount);const stock=asset=>v().inventory.find(x=>x.asset===asset)?.amount||0;
 db.prepare('INSERT INTO world_pilot_skills VALUES(?,?,?)').run('p','Gunnery',1);for(const [asset,amount] of [['Projectile Turret',1],['Energy Turret',1],['EMP S',30],['Multifrequency S',1],['Lead Charge S',10]])seed(asset,amount);
 act('fit-module',{ship,asset:'Projectile Turret'});act('fit-module',{ship,asset:'Energy Turret'});const w=(name='Projectile Turret')=>v().flight.weapons.find(x=>x.asset===name),args=(name='Projectile Turret')=>({ship,slot:w(name).slot,position:w(name).position,weapon:name});const load=(asset,quantity,extra={})=>act('load-ammo',{...args(),asset,quantity,source:'station',...extra});const ready=()=>db.prepare('UPDATE world_weapon_magazines SET reload_at=0,ready_at=0 WHERE ship=?').run(ship);
 check('canonical compatible ammo and fitted slots',()=>{assert.ok(w().compatible.some(x=>x.asset==='EMP S'));assert.ok(!w().compatible.some(x=>x.asset==='Lead Charge S'));assert.equal(v().flight.weapons.length,2);});
 check('reject incompatible, over-capacity, wrong ship and foreign pilot',()=>{assert.throws(()=>load('Lead Charge S',1));assert.throws(()=>load('EMP S',17));assert.throws(()=>load('EMP S',1,{ship:'bogus'}));assert.throws(()=>act('load-ammo',{...args(),asset:'EMP S',quantity:1,source:'station'},'p','b'));assert.equal(stock('EMP S'),30);});
 check('station load and receipt replay',()=>{const requestId='weapons-replay-load-0001';assert.equal(load('EMP S',12,{requestId}).weaponResult.quantity,12);assert.equal(load('EMP S',12,{requestId}).replayed,true);assert.throws(()=>load('EMP S',12,{requestId,source:'cargo'}));assert.equal(stock('EMP S'),18);assert.equal(w().quantity,12);});
 check('reload timer and unfit guard',()=>{assert.ok(w().reloadAt>Date.now());assert.throws(()=>load('EMP S',1));assert.throws(()=>act('unfit-module',{ship,asset:w().asset,slot:w().slot,position:w().position}));assert.throws(()=>act('unload-ammo',{...args(),asset:'EMP S'}));});
 check('restart preserves magazine and reload time',()=>{const reload=w().reloadAt;db.close();start();e=open(db);assert.equal(w().reloadAt,reload);assert.equal(w().quantity,12);assert.equal(stock('EMP S'),18);});
 check('dock prevents firing and unload conserves stock',()=>{ready();assert.throws(()=>act('practice-fire',{...args(),asset:'EMP S'}));act('unload-ammo',{...args(),asset:'EMP S'});assert.equal(stock('EMP S'),30);assert.equal(w().quantity,0);});
 check('cargo reload reserves physically owned ammo',()=>{act('load',{asset:'EMP S',quantity:20});act('undock');assert.throws(()=>load('EMP S',1));load('EMP S',16,{source:'cargo'});assert.equal(w().quantity,16);assert.equal(v().flight.cargo.find(x=>x.asset==='EMP S').amount,4);assert.equal(stock('EMP S'),10);});
 check('cannot shoot before reload; consumes one shot and replay is safe',()=>{assert.throws(()=>act('practice-fire',{...args(),asset:'EMP S'}));ready();const requestId='weapons-fire-replay-0001';const shot=act('practice-fire',{...args(),asset:'EMP S',requestId});assert.equal(shot.weaponResult.remaining,15);assert.equal(shot.weaponResult.consumed,1);assert.equal(act('practice-fire',{...args(),asset:'EMP S',requestId}).replayed,true);assert.throws(()=>act('practice-fire',{...args(),asset:'EMP S'}));assert.equal(w().quantity,15);});
 check('cooldown survives restart',()=>{const until=w().readyAt;db.close();start();e=open(db);assert.equal(w().readyAt,until);assert.throws(()=>act('practice-fire',{...args(),asset:'EMP S'}));});
 check('unload only docked and crystal retained',()=>{ready();assert.throws(()=>act('unload-ammo',{...args(),asset:'EMP S'}));act('dock');act('unload-ammo',{...args(),asset:'EMP S'});assert.equal(stock('EMP S'),25);act('load-ammo',{...args('Energy Turret'),asset:'Multifrequency S',quantity:1,source:'station'});ready();act('undock');assert.equal(act('practice-fire',{...args('Energy Turret'),asset:'Multifrequency S'}).weaponResult.consumed,0);assert.equal(w('Energy Turret').quantity,1);});
 check('physical capacitor charges by elapsed time and rejects exhausted fire atomically',()=>{
  const energy=()=>v().flight.combat.capacitor;
  const stored=()=>db.prepare('SELECT charge FROM world_ship_energy WHERE ship=?').get(ship).charge;
  assert.equal(stored(),energy().cap-8);
  assert.equal(w('Energy Turret').cost,8);
  const set=db.prepare('UPDATE world_ship_energy SET charge=0,updated=? WHERE ship=?');
  ready();set.run(Date.now(),ship);
  const shot={...args('Energy Turret'),asset:'Multifrequency S',requestId:'capacitor-practice-225'};
  assert.throws(()=>act('practice-fire',shot),/capacitor/);
  assert.equal(w('Energy Turret').ready,false);assert.equal(w('Energy Turret').readyAt,0);
  assert.equal(stored(),0);assert.equal(w('Energy Turret').quantity,1);
  set.run(Date.now()-200000,ship);
  assert.equal(energy().charge,energy().cap);
  act('practice-fire',shot);
  assert(act('practice-fire',shot).replayed);
  assert.equal(stored(),energy().cap-8);
 });
 check('fitted weapon slots remain independent',()=>{assert.equal(w().quantity,0);assert.equal(w('Energy Turret').quantity,1);});
 check('switching ships preserves loaded ammunition',()=>{ready();act('dock');act('buy-ship',{hull:'Venture'});const other=v().flight.ships.find(x=>x.hull==='Venture').id;act('select-ship',{ship:other});assert.equal(v().flight.weapons.length,0);act('select-ship',{ship});assert.equal(w('Energy Turret').quantity,1);});
 check('SQL rollback on magazine write failure',()=>{db.exec("CREATE TRIGGER fail_mag BEFORE INSERT ON world_weapon_magazines BEGIN SELECT RAISE(ABORT,'injected'); END");const before=stock('EMP S');assert.throws(()=>load('EMP S',1));assert.equal(stock('EMP S'),before);assert.equal(w().quantity,0);db.exec('DROP TRIGGER fail_mag');});
 check('unload and unfit then integrity',()=>{act('unload-ammo',{...args('Energy Turret'),asset:'Multifrequency S'});act('unfit-module',{ship,asset:'Energy Turret',slot:'high',position:1});assert.equal(stock('Multifrequency S'),1);assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');});
 console.log('TOTAL '+n);
}finally{db?.close();fs.rmSync(dir,{recursive:true,force:true});}
