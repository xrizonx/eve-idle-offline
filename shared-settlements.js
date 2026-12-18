'use strict';
const {RECIPES,MARKET_DIRECTORY,ITEMS}=require('./game');
const actions=['install-service','hangar-store','hangar-take','fabricate','recycle','reforge','treaty','raid-turn'];
const prices={hangar:15000,workshop:40000};
const recycle={'Mining Laser I':25,'Cargo Expander':15,'Salvager I':25,'Mining Drone I':8};
const PERIOD=1800000,MAX=600;
const bosses=['Obsidian Warden','The Pale Engine','Solar Revenant'];
function open(db){
 db.exec(`
 CREATE TABLE IF NOT EXISTS station_services(pilot TEXT,station TEXT,kind TEXT,PRIMARY KEY(pilot,station,kind));
 CREATE TABLE IF NOT EXISTS station_hangars(pilot TEXT,station TEXT,asset TEXT,amount INTEGER CHECK(amount BETWEEN 0 AND 50000),PRIMARY KEY(pilot,station,asset));
 CREATE TABLE IF NOT EXISTS station_builds(pilot TEXT,station TEXT,asset TEXT,due INTEGER,PRIMARY KEY(pilot,station));
 CREATE TABLE IF NOT EXISTS corp_treaties(sender TEXT REFERENCES world_corps(id) ON DELETE CASCADE,recipient TEXT REFERENCES world_corps(id) ON DELETE CASCADE,status TEXT,PRIMARY KEY(sender,recipient));
 CREATE TABLE IF NOT EXISTS live_boss(period INTEGER PRIMARY KEY,hp INTEGER,shield INTEGER,exposed INTEGER,last_hit INTEGER);
 CREATE TABLE IF NOT EXISTS live_crew(period INTEGER,pilot TEXT,damage INTEGER,repair INTEGER,ready INTEGER,PRIMARY KEY(period,pilot));`);
 const loc=db.prepare('SELECT f.system,f.docked,f.arrival_at,f.active_ship AS ship,f.pilot,s.hull FROM world_flight_pilots f JOIN world_owned_ships s ON s.id=f.active_ship WHERE f.pilot=?');
 const services=db.prepare('SELECT kind FROM station_services WHERE pilot=? AND station=?');
 const build=db.prepare('SELECT * FROM station_builds WHERE pilot=? AND station=?');
 const store=db.prepare('SELECT asset,amount FROM station_hangars WHERE pilot=? AND station=? AND amount>0');
 const deduct=db.prepare('UPDATE world_ledger_balances SET amount=amount-? WHERE owner=? AND asset=? AND location=? AND amount>=?');
 const add=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET amount=amount+excluded.amount');
 const member=db.prepare('SELECT c.id,c.owner FROM world_members m JOIN world_corps c ON c.id=m.corp_id WHERE m.pilot_id=?');
 const relations=db.prepare('SELECT sender,recipient,status FROM corp_treaties WHERE sender=? OR recipient=?');
 const boss=db.prepare('SELECT * FROM live_boss WHERE period=?');
 const crew=db.prepare('SELECT * FROM live_crew WHERE period=? AND pilot=?');
 const weapons=require('./shared-weapons').open(db);
 let _flows=Object.create(null);function recordFlow(field,n){if(!Number.isSafeInteger(n)||n<=0)return;if(!_flows[field])_flows[field]=db.prepare(`INSERT INTO world_economic_flows(day,${field}) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET ${field}=${field}+excluded.${field}`);_flows[field].run(Math.floor(Date.now()/86400000),n);}
 function debit(id,k,station,n){
  if(!deduct.run(n,id,k,station,n).changes)throw Error('Insufficient '+k);
 }
 function battle(id,now=Date.now(),tier=0){
  if(![0,1,2].includes(tier))throw Error('Choose a difficulty');
  const window=Math.floor(now/PERIOD),period=tier?-(window*3+tier):window,f=loc.get(id),max=MAX*(tier+1);
  const b=boss.get(period)||{period,hp:max,shield:100,exposed:0,last_hit:0};
  const roster=db.prepare('SELECT COUNT(*) n,MAX(ready) last FROM live_crew WHERE period=?').get(period);
  const phase=b.hp>max*2/3?1:b.hp>max/3?2:3;
  const guardian=db.prepare("SELECT 1 FROM active_sets WHERE pilot=? AND name='Guardian'").get(id);
  return {...b,now,max,tier,phase,guardian:!!guardian,name:bosses[window%3],ends:(window+1)*PERIOD,participants:roster.n,
   me:crew.get(period,id)||{damage:0,repair:0,ready:0},power:weapons.capacitor(f),ship:f.ship};
 }
 function turn(p,a){
  const id=p.id,b=battle(id,Date.now(),a.tier),f=loc.get(id),now=b.now;
  if(a.period!==b.period||!b.hp||b.me.ready>now||f.ship!==a.ship||f.docked||f.arrival_at||p.cycle_ready)
   throw Error('Check boss window, ship, cooldown and flight status');
  if(db.prepare('SELECT 1 FROM world_exploration_ops WHERE pilot=? UNION ALL SELECT 1 FROM world_gas_runs WHERE pilot=?').get(id,id))throw Error('Finish exploration before joining combat');
  if(db.prepare("SELECT 1 FROM world_npc_patrols WHERE pilot=? AND status='active'").get(id))throw Error('Finish the local patrol first');
  let hit=0,repair=0;
  if(a.kind==='restore'){
   repair=Math.min(30,100-b.shield);if(!repair)throw Error('Team shield already full');
   b.shield+=repair;
  }else{
   if(!['strike','expose'].includes(a.kind)||!b.shield)throw Error('Restore the team shield first');
   const grade=db.prepare("SELECT grade FROM world_grades WHERE pilot=? AND kind='weapons'").get(id)?.grade||0;
   hit=a.kind==='expose'?8:20+grade*2+(b.guardian?5:0);
   if(a.kind==='expose')b.exposed=now+10000;
   else if(b.exposed>now)hit*=2;
   else if(b.phase===2)hit=Math.ceil(hit/2);
   if(b.phase===3&&a.kind==='strike'&&b.shield>=60)hit+=10;
   hit=Math.min(hit,b.hp);b.hp-=hit;
   b.shield=Math.max(0,b.shield-([0,12,16,22][b.phase]+b.tier*3));
   b.last_hit=now;
  }
  weapons.spend(f,a.kind==='strike'?4:3);
  db.prepare('INSERT OR REPLACE INTO live_boss VALUES(?,?,?,?,?)').run(b.period,b.hp,b.shield,b.exposed,b.last_hit);
  db.prepare('INSERT INTO live_crew VALUES(?,?,?,?,?) ON CONFLICT DO UPDATE SET damage=damage+excluded.damage,repair=repair+excluded.repair,ready=excluded.ready')
   .run(b.period,id,hit,repair,now+4000);
  if(!b.hp){
   db.prepare('INSERT INTO world_crystals(pilot,cores) SELECT pilot,? FROM live_crew WHERE period=? ON CONFLICT DO UPDATE SET cores=cores+excluded.cores').run(b.tier+1,b.period);
   db.prepare('INSERT INTO world_profiles(pilot,points) SELECT pilot,? FROM live_crew WHERE period=? ON CONFLICT DO UPDATE SET points=points+excluded.points').run(20*(b.tier+1),b.period);
  const crewN=db.prepare('SELECT COUNT(*) n FROM live_crew WHERE period=?').get(b.period).n;recordFlow('boss_cores',crewN*(b.tier+1));
  }
  return {hit,repair,hp:b.hp};
 }
 function diplomacy(id){
  const m=member.get(id);if(!m)return null;
  const links=relations.all(m.id,m.id);
  const corps=db.prepare('SELECT id,ticker,name FROM world_corps WHERE id<>? ORDER BY ticker').all(m.id);
  return {id:m.id,owner:m.owner===id,corps:corps.map(c=>{
   const pair=links.find(x=>x.sender===c.id||x.recipient===c.id);
   return {...c,status:!pair?'neutral':pair.status==='allied'?'allied':pair.sender===m.id?'sent':'received'};
  })};
 }
 function treaty(id,a){
  const d=diplomacy(id),other=d?.corps.find(x=>x.id===a.target);
  if(!d?.owner||d.id!==a.corporation||!other)throw Error('Corporation owner and valid partner required');
  const busy=x=>relations.all(x,x).some(y=>y.status==='allied');
  if(a.kind==='offer'&&other.status==='neutral'&&!busy(d.id)&&!busy(other.id)){
   db.prepare("INSERT INTO corp_treaties VALUES(?,?,'pending')").run(d.id,other.id);
  }else if(a.kind==='accept'&&other.status==='received'&&!busy(d.id)&&!busy(other.id)){
   db.prepare("UPDATE corp_treaties SET status='allied' WHERE sender=? AND recipient=?").run(other.id,d.id);
   db.prepare("DELETE FROM corp_treaties WHERE status='pending' AND (sender IN (?,?) OR recipient IN (?,?))").run(d.id,other.id,d.id,other.id);
  }else if(a.kind==='end'&&other.status!=='neutral'){
   db.prepare('DELETE FROM corp_treaties WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)').run(d.id,other.id,other.id,d.id);
  }else throw Error('Treaty status changed');
  return {updated:true};
 }
 function state(id){
  const l=loc.get(id);if(!l)return {prices:[],services:[],stored:[],build:null,recipes:{},recycle:{},diplomacy:{}};
  const s=l.system;
  return {prices,services:services.all(id,s).map(x=>x.kind),stored:store.all(id,s),build:build.get(id,s),
   recipes:Object.fromEntries(Object.keys(recycle).map(k=>[k,RECIPES[k]])),recycle,diplomacy:diplomacy(id)};
 }
 function act(p,a){
  const id=p.id,f=loc.get(id),s=f.system;
  if(a.action==='raid-turn')return turn(p,a);
  if(a.action==='treaty')return treaty(id,a);
  if(s!==a.station||!f.docked||f.arrival_at||!db.prepare('SELECT 1 FROM frontier_bases WHERE pilot=? AND station=?').get(id,s))throw Error('Dock at your outpost');
  const k=a.asset,n=a.quantity,installed=services.all(id,s).map(x=>x.kind);
  if(a.action==='install-service'){
   if(!['workshop','hangar'].includes(a.kind)||installed.includes(a.kind))throw Error('Check installed services');
   debit(id,'ISK','global',prices[a.kind]);
   db.prepare('INSERT INTO station_services VALUES(?,?,?)').run(id,s,a.kind);
   return {installed:a.kind};
  }
  if(['hangar-store','hangar-take'].includes(a.action)){
   if(!installed.includes('hangar')||typeof k!=='string'||!Object.hasOwn(MARKET_DIRECTORY,k)||!Object.hasOwn(ITEMS,k)||k==='ISK'||!Number.isSafeInteger(n)||n<1||n>50000)throw Error('Choose a valid asset and quantity');
   if(a.action==='hangar-store'){
    if(store.all(id,s).reduce((sum,x)=>sum+x.amount,0)+n>50000)throw Error('Hangar full');
    debit(id,k,s,n);
    db.prepare('INSERT INTO station_hangars VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET amount=amount+excluded.amount').run(id,s,k,n);
   }else{
    if(!db.prepare('UPDATE station_hangars SET amount=amount-? WHERE pilot=? AND station=? AND asset=? AND amount>=?').run(n,id,s,k,n).changes)throw Error('Insufficient hangar stock');
    add.run(id,k,s,n);
   }
   return {amount:n};
  }
  if(!installed.includes('workshop'))throw Error('Install a workshop');
  if(a.action==='reforge'){
   const r=db.prepare('SELECT * FROM frontier_relics WHERE pilot=?').get(id);
   if(!['forge','laser','barrier'].includes(a.kind)||!r?.[a.kind]||r[a.kind]>=6||r[a.kind]!==a.grade)throw Error('Select an upgradeable modifier');
   debit(id,'Scrap',s,50);
   if(!db.prepare('UPDATE world_crystals SET cores=cores-2 WHERE pilot=? AND cores>=2').run(id).changes)throw Error('Two cores required');
   db.prepare('UPDATE frontier_relics SET '+a.kind+'='+a.kind+'+2 WHERE pilot=?').run(id);
   return {grade:a.grade+2};
  }
  if(typeof k!=='string'||!Object.hasOwn(recycle,k))throw Error('Unsupported workshop item');
  if(a.action==='recycle'){
   debit(id,k,s,1);add.run(id,'Scrap',s,recycle[k]);return {scrap:recycle[k]};
  }
  if(a.action!=='fabricate'||build.get(id,s))throw Error('Workshop occupied');
  for(const [asset,amount] of Object.entries(RECIPES[k]))debit(id,asset,s,amount);
  debit(id,'Scrap',s,10);
  db.prepare('INSERT INTO station_builds VALUES(?,?,?,?)').run(id,s,k,Date.now()+300000);
  return {asset:k};
 }
 function sweep(){
  for(const j of db.prepare('SELECT * FROM station_builds WHERE due<=?').all(Date.now())){
   db.exec('BEGIN IMMEDIATE');
   try{
    // A full inventory leaves the build reserved for a later sweep.
    const stock=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?').get(j.pilot,j.asset,j.station);
    if(stock?.amount>=1000000000000000){db.exec('ROLLBACK');continue;}
    add.run(j.pilot,j.asset,j.station,1);
    db.prepare('DELETE FROM station_builds WHERE pilot=? AND station=?').run(j.pilot,j.station);
    db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e;}
  }
 }
 return {state,battle,act,sweep};
}
module.exports={open,actions};
