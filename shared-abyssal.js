'use strict';
// Shared abyssal instances: timed, multi-wave PvE instances with ISK and crystal rewards.
// Runs are wall-clock bounded; each turn advances the current wave and failures expire the run.
const {MODULES}=require('./game');
const DAY=86400000;
const TURN_SPACING_MS=15000;
const TIERS={
 1:{waves:3,hp:[80,160,260],reward:150000,duration:10*60*1000,cooldown:60*60*1000},
 2:{waves:4,hp:[180,340,520,720],reward:400000,duration:15*60*1000,cooldown:60*60*1000},
 3:{waves:5,hp:[300,560,860,1200,1600],reward:900000,duration:20*60*1000,cooldown:60*60*1000},
};
const actions=['abyssal-enter','abyssal-turn','abyssal-abandon'];
function open(db){
 db.exec(`CREATE TABLE IF NOT EXISTS world_abyssal_runs(
  pilot TEXT PRIMARY KEY REFERENCES world_flight_pilots(pilot) ON DELETE CASCADE,
  tier INTEGER NOT NULL CHECK(tier IN(1,2,3)),
  wave INTEGER NOT NULL DEFAULT 1,
  waves INTEGER NOT NULL,
  wave_hp INTEGER NOT NULL DEFAULT 0,
  started INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  next_turn INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK(status IN('active','completed','failed')),
  reward_isk INTEGER NOT NULL DEFAULT 0,
  ended INTEGER NOT NULL DEFAULT 0)`);
 const runGet=db.prepare('SELECT * FROM world_abyssal_runs WHERE pilot=?');
 const runInsert=db.prepare('INSERT INTO world_abyssal_runs VALUES(?,?,?,?,?,?,?,?,?,?,?)');
 const runUpdate=db.prepare('UPDATE world_abyssal_runs SET wave=?,wave_hp=?,next_turn=?,status=?,reward_isk=?,ended=? WHERE pilot=?');
 const sweepRun=db.prepare("UPDATE world_abyssal_runs SET status='failed',ended=? WHERE status='active' AND expires<?");
 const balGet=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const balPut=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const crystalsUpsert=db.prepare('INSERT INTO world_crystals(pilot,cores) VALUES(?,?) ON CONFLICT(pilot) DO UPDATE SET cores=cores+excluded.cores');
 let _flow=null;
 function recordFlow(field,n){
  if(!Number.isSafeInteger(n)||n<=0)return;
  if(!_flow)_flow=db.prepare('INSERT INTO world_economic_flows(day,'+field+') VALUES(?,?) ON CONFLICT(day) DO UPDATE SET '+field+'='+field+'+excluded.'+field);
  _flow.run(Math.floor(Date.now()/DAY),n);
 }
 function now(){return Date.now();}
 function state(pilot){
  const r=runGet.get(pilot);
  const n=now(),t=r?TIERS[r.tier]:null;
  const cooldown=r&&r.ended>0?Math.max(0,r.ended+t.cooldown-n):0;
  return {run:r?{...r}:null,cooldown};
 }
 function enter(f,tier){
  const t=TIERS[tier];
  if(!t)throw Error('Invalid abyssal tier');
  const fl=db.prepare('SELECT docked,arrival_at FROM world_flight_pilots WHERE pilot=?').get(f.id);
  if(fl.docked||fl.arrival_at)throw Error('Undock and complete travel before entering an abyssal site');
  if(db.prepare('SELECT 1 FROM world_npc_patrols WHERE pilot=? AND status=\'active\'').get(f.id))throw Error('Finish the local patrol first');
  if(db.prepare('SELECT 1 FROM world_exploration_ops WHERE pilot=? UNION ALL SELECT 1 FROM world_gas_runs WHERE pilot=?').get(f.id,f.id))throw Error('Finish exploration before entering');
  const existing=runGet.get(f.id);
  if(existing&&existing.status==='active')throw Error('Abyssal run already active');
  if(existing&&existing.ended>0&&now()<existing.ended+t.cooldown)throw Error('Abyssal cooldown active · try again in '+Math.ceil((existing.ended+t.cooldown-now())/3600000)+' hours');
  runInsert.run(f.id,tier,1,t.waves,t.hp[0],now(),now()+t.duration,now(),'active',0,0);
  return {run:runGet.get(f.id)};
 }
 function turn(f){
  const n=now();
  const r=runGet.get(f.id);
  if(!r||r.status!=='active')throw Error('No active abyssal run');
  if(n>r.expires){runUpdate.run(r.wave,r.wave_hp,r.next_turn,'failed',0,n,f.id);return {run:runGet.get(f.id),expired:true};}
  if(n<r.next_turn)throw Error('Abyssal turn cooldown · try again later');
  const t=TIERS[r.tier];
  const damage=12;
  let hp=r.wave_hp-damage;
  let wave=r.wave,status='active',reward=0,ended=0;
  if(hp<=0){
   wave++;
   if(wave>t.waves){
    status='completed';ended=n;reward=t.reward;
    const bal=balGet.get(f.id,'ISK','global')?.amount||0;
    balPut.run(f.id,'ISK','global',bal+reward);
    recordFlow('abyssal_isk',reward);
    crystalsUpsert.run(f.id,r.tier+1);
   }else{
    hp=t.hp[wave-1];
   }
  }
  runUpdate.run(wave,hp,n+TURN_SPACING_MS,status,reward,ended,f.id);
  return {run:runGet.get(f.id),damage,reward,status};
 }
 function abandon(f){
  const n=now();
  const r=runGet.get(f.id);
  if(!r||r.status!=='active')throw Error('No active abyssal run to abandon');
  runUpdate.run(r.wave,r.wave_hp,r.next_turn,'failed',0,n,f.id);
  return {run:runGet.get(f.id)};
 }
 function sweep(n){
  sweepRun.run(n,n);
  return db.prepare('SELECT count(*) n FROM world_abyssal_runs WHERE status=\'failed\' AND ended<?').get(n).n;
 }
 function act(p,a){
  if(a.action==='abyssal-enter')return enter(p,a.tier);
  if(a.action==='abyssal-turn')return turn(p);
  if(a.action==='abyssal-abandon')return abandon(p);
  throw Error('Unknown abyssal action');
 }
 return {actions,state,act,enter,turn,abandon,sweep};
}
module.exports={open};
