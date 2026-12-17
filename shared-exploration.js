'use strict';
// Shared exploration: bounded per-system UTC-day stocks, no background work.
// All mutation calls are inside shared-economy's receipt transaction.
const {SYSTEMS,SHIPS,ITEMS}=require('./game');
const ice=require('./ice-mining'), DAY=86400000;
const exploration=require('./exploration'), PROBE='Core Scanner Probe I', COMBAT_PROBE='Combat Probe I', COMBAT_PROBE_LAUNCHER='Core Probe Launcher I';
const types={data:{asset:'Burned Logic Circuit',capacity:10,quantity:3,analyzer:'Data Analyzer I'},relic:{asset:'Armor Plates',capacity:10,quantity:3,analyzer:'Relic Analyzer I'},combat:{asset:'Burned Logic Circuit',capacity:1,quantity:1,analyzer:'Combat Probe Launcher I'}};
function open(db,fitting,add,room){
 const gas=require('./gas-sites');
 db.exec(`CREATE TABLE IF NOT EXISTS world_gas_clouds(system TEXT PRIMARY KEY,epoch INTEGER NOT NULL,remaining INTEGER NOT NULL CHECK(remaining BETWEEN 0 AND 120));
 CREATE TABLE IF NOT EXISTS world_gas_runs(pilot TEXT PRIMARY KEY REFERENCES world_flight_pilots(pilot),ship TEXT NOT NULL REFERENCES world_owned_ships(id),
 system TEXT NOT NULL,epoch INTEGER NOT NULL,started INTEGER NOT NULL,rate INTEGER NOT NULL,maximum INTEGER NOT NULL)`);
 const cloud=db.prepare('SELECT * FROM world_gas_clouds WHERE system=?');
 const run=db.prepare('SELECT * FROM world_gas_runs WHERE pilot=?');
 const prefixes={gas:'',wormhole:'wh:',archive:'archive:'};
 const gasZone=f=>SYSTEMS[f.system].sec<.5;
 const epoch=now=>Math.floor(now/gas.PERIOD);
 function gasSite(f,now,kind='gas'){
  const tier=SYSTEMS[f.system].wormholeClass;
  const archive=kind==='archive',pocket=kind!=='gas';
  if(archive&&!tier)throw Error('Sleeper archives require wormhole travel');
  const asset=archive?'Offline Sleeper Data':pocket?'Offline Sleeper Salvage':tier?gas.varieties[Math.floor((tier-1)/2)]:gas.GAS;
  const key=prefixes[kind]+f.system;
  const skills=fitting.levels(f.pilot),list=modules.all(f.ship).map(m=>m.asset);
  const hull=SHIPS[f.hull],missing=[];
  const requirements={Astrometrics:Math.min(5,3+Math.floor((tier-1)/2)),Hacking:Math.ceil(tier/2),Exploration:1};
  const training=archive?(Object.entries(requirements).some(([k,n])=>(skills[k]||0)<n)?requirements:null):pocket?((skills.Astrometrics||0)<3||!skills.Exploration?{Astrometrics:3,Exploration:1}:null):skills.Mining?null:{Mining:1};
  if(pocket){
   if(training)missing.push(Object.entries(training).map(([k,n])=>k+' '+n).join(', '));
   for(const k of ['Core Probe Launcher I',archive?'Data Analyzer I':'Relic Analyzer I'])if(!list.includes(k))missing.push(k);
  }else{
  if(training)missing.push('Mining I');
  if(hull.role!=='mine')missing.push('mining hull');
  if(!list.includes(gas.MODULE))missing.push(gas.MODULE);
  }
  const {free,hold}=room(f,asset);
  if(!free)missing.push(ITEMS[asset].vol+' m³ free in '+hold+' hold');
  const rate=archive?1+Math.floor((skills.Hacking||0)/3):pocket?1+Math.floor((skills.Astrometrics||0)/2)+(skills['Relic Analysis']||0):gas.cycleYield({modules:list,skills:{Mining:0,...skills},shipTypes:{active:f.hull},ship:'active'},SHIPS);
  const c=cloud.get(key),capacity=archive?4+2*tier:pocket?36:SYSTEMS[f.system].sec<.2?120:80;
  const remaining=c?.epoch===epoch(now)?c.remaining:capacity;
  const resetAt=(epoch(now)+1)*gas.PERIOD;
  const cycles=Math.min(6,Math.floor((resetAt-now-1)/gas.CYCLE));
  if(!cycles)missing.push('cloud refresh');
  return {key,kind,asset,capacity,remaining,resetAt,training,missing,equipped:!missing.length,
   rate,hold,duration:gas.CYCLE,maximum:Math.min(remaining,free,cycles*rate)};
 }
 function gasState(r,now){
  return {...r,kind:r.system.startsWith('archive:')?'archive':r.system.startsWith('wh:')?'wormhole':'gas',ready_at:r.started+gas.CYCLE,resetAt:(r.epoch+1)*gas.PERIOD,expired:r.epoch!==epoch(now),
   quantity:Math.min(r.maximum,Math.floor(Math.max(0,now-r.started)/gas.CYCLE)*r.rate)};
 }
 function harvest(f,a,now,r){
  if(!gasZone(f))throw Error('No gas cloud in this system');
  if(a.action==='start-exploration'){
   guard(f);
   const s=gasSite(f,now,a.kind);
   if(!s.equipped||!s.maximum)throw Error('Site depleted, insufficient hold or missing expedition requirements');
   db.prepare('INSERT INTO world_gas_runs VALUES(?,?,?,?,?,?,?)').run(f.pilot,f.ship,s.key,epoch(now),now,s.rate,s.maximum);
   return {kind:s.kind,readyAt:now+gas.CYCLE,quantity:s.maximum};
  }
  if(!r||r.ship!==f.ship||typeof a.kind!=='string'||!Object.hasOwn(prefixes,a.kind)||r.system!==prefixes[a.kind]+f.system)throw Error('Gas operation changed');
  const pending=gasState(r,now);
  if(a.action==='cancel-exploration'){
   db.prepare('DELETE FROM world_gas_runs WHERE pilot=?').run(f.pilot);return {cancelled:true};
  }
  if(a.action!=='claim-exploration'||pending.expired||!pending.quantity)throw Error('Run not ready or site expired');
  const s=gasSite(f,now,a.kind),quantity=Math.min(s.remaining,pending.quantity);
  if(quantity)add(f,s.asset,quantity);
  db.prepare('INSERT OR REPLACE INTO world_gas_clouds VALUES(?,?,?)').run(s.key,r.epoch,s.remaining-quantity);
  db.prepare('DELETE FROM world_gas_runs WHERE pilot=?').run(f.pilot);
  return {kind:s.kind,asset:s.asset,quantity,remaining:s.remaining-quantity};
 }
 db.exec(`CREATE TABLE IF NOT EXISTS world_exploration_stock(system TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('data','relic','ice')),day INTEGER NOT NULL,remaining INTEGER NOT NULL CHECK(remaining>=0 AND remaining<=120),PRIMARY KEY(system,kind));
 CREATE TABLE IF NOT EXISTS world_exploration_ops(pilot TEXT PRIMARY KEY REFERENCES world_flight_pilots(pilot),ship TEXT NOT NULL REFERENCES world_owned_ships(id),system TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN('data','relic','ice')),day INTEGER NOT NULL,ready_at INTEGER NOT NULL,quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 120),probes INTEGER NOT NULL DEFAULT 0 CHECK(probes BETWEEN 0 AND 8));`);
 if(!db.prepare('PRAGMA table_info(world_exploration_ops)').all().some(c=>c.name==='probes'))db.exec('ALTER TABLE world_exploration_ops ADD COLUMN probes INTEGER NOT NULL DEFAULT 0 CHECK(probes BETWEEN 0 AND 8)');
 db.exec(`CREATE TABLE IF NOT EXISTS world_site_hacks(
  pilot TEXT PRIMARY KEY REFERENCES world_exploration_ops(pilot) ON DELETE CASCADE,
  attempt TEXT NOT NULL UNIQUE,seed TEXT NOT NULL,coherence INTEGER NOT NULL,strength INTEGER NOT NULL,
  moves TEXT NOT NULL DEFAULT '[]')`);
 db.exec(`CREATE TABLE IF NOT EXISTS world_exploration_signatures(system TEXT NOT NULL,day INTEGER NOT NULL,kind TEXT NOT NULL CHECK(kind IN('data','relic')),signature TEXT NOT NULL UNIQUE,discoverer TEXT NOT NULL,discovered_at INTEGER NOT NULL,PRIMARY KEY(system,day,kind));
 CREATE TABLE IF NOT EXISTS world_exploration_sites(signature TEXT PRIMARY KEY,system TEXT NOT NULL,day INTEGER NOT NULL,kind TEXT NOT NULL CHECK(kind IN('data','relic')),discoverer TEXT NOT NULL,discovered_at INTEGER NOT NULL,remaining INTEGER NOT NULL DEFAULT 1 CHECK(remaining IN(0,1)));
 CREATE INDEX IF NOT EXISTS world_exploration_sites_daily ON world_exploration_sites(system,day,kind);
 CREATE TABLE IF NOT EXISTS world_exploration_saved_marks(id TEXT PRIMARY KEY,pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot) ON DELETE CASCADE,signature TEXT NOT NULL REFERENCES world_exploration_sites(signature),name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 48),created_at INTEGER NOT NULL,UNIQUE(pilot,signature));
CREATE TABLE IF NOT EXISTS world_combat_probe_scans(pilot TEXT NOT NULL,system TEXT NOT NULL,signal INTEGER NOT NULL CHECK(signal>=0 AND signal<=100),estimate_x REAL NOT NULL,estimate_y REAL NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(pilot,system));
CREATE TABLE IF NOT EXISTS world_combat_probe_warp(pilot TEXT NOT NULL,system TEXT NOT NULL,patrol_id TEXT NOT NULL,ship TEXT NOT NULL,ready_at INTEGER NOT NULL,PRIMARY KEY(pilot,system));
CREATE INDEX IF NOT EXISTS world_combat_probe_scans_system ON world_combat_probe_scans(system);
CREATE INDEX IF NOT EXISTS world_combat_probe_warp_pilot ON world_combat_probe_warp(pilot);`);
 if(!db.prepare('PRAGMA table_info(world_exploration_ops)').all().some(c=>c.name==='signature'))db.exec('ALTER TABLE world_exploration_ops ADD COLUMN signature TEXT');
 for(const [column,sql] of [['formation',"ALTER TABLE world_exploration_ops ADD COLUMN formation TEXT NOT NULL DEFAULT 'spread' CHECK(formation IN('spread','pinpoint','wide'))"],['scan_strength','ALTER TABLE world_exploration_ops ADD COLUMN scan_strength REAL NOT NULL DEFAULT 0 CHECK(scan_strength>=0)'],['deviation','ALTER TABLE world_exploration_ops ADD COLUMN deviation REAL NOT NULL DEFAULT 1 CHECK(deviation>=0)']])if(!db.prepare('PRAGMA table_info(world_exploration_ops)').all().some(c=>c.name===column))db.exec(sql);
 for(const [column,sql] of [['probe_x','ALTER TABLE world_exploration_ops ADD COLUMN probe_x REAL NOT NULL DEFAULT 0 CHECK(probe_x BETWEEN -20 AND 20)'],['probe_y','ALTER TABLE world_exploration_ops ADD COLUMN probe_y REAL NOT NULL DEFAULT 0 CHECK(probe_y BETWEEN -20 AND 20)']])if(!db.prepare('PRAGMA table_info(world_exploration_ops)').all().some(c=>c.name===column))db.exec(sql);
 for(const [column,sql] of [['target_x','ALTER TABLE world_exploration_ops ADD COLUMN target_x REAL NOT NULL DEFAULT 0 CHECK(target_x BETWEEN -20 AND 20)'],['target_y','ALTER TABLE world_exploration_ops ADD COLUMN target_y REAL NOT NULL DEFAULT 0 CHECK(target_y BETWEEN -20 AND 20)'],['scan_progress','ALTER TABLE world_exploration_ops ADD COLUMN scan_progress INTEGER NOT NULL DEFAULT 0 CHECK(scan_progress BETWEEN 0 AND 100)'],['scan_ready_at','ALTER TABLE world_exploration_ops ADD COLUMN scan_ready_at INTEGER NOT NULL DEFAULT 0 CHECK(scan_ready_at>=0)']])if(!db.prepare('PRAGMA table_info(world_exploration_ops)').all().some(c=>c.name===column))db.exec(sql);
 for(const [column,sql] of [['scan_range','ALTER TABLE world_exploration_ops ADD COLUMN scan_range INTEGER NOT NULL DEFAULT 32 CHECK(scan_range IN(32,16,8,4,2,1))'],['scan_confidence','ALTER TABLE world_exploration_ops ADD COLUMN scan_confidence INTEGER NOT NULL DEFAULT 0 CHECK(scan_confidence BETWEEN 0 AND 100)']])if(!db.prepare('PRAGMA table_info(world_exploration_ops)').all().some(c=>c.name===column))db.exec(sql);
 if(!db.prepare('PRAGMA table_info(world_exploration_ops)').all().some(c=>c.name==='scan_radius'))db.exec('ALTER TABLE world_exploration_ops ADD COLUMN scan_radius REAL NOT NULL DEFAULT 0 CHECK(scan_radius>=0)');
 for(const [column,sql] of [['formation',"ALTER TABLE world_exploration_sites ADD COLUMN formation TEXT NOT NULL DEFAULT 'spread' CHECK(formation IN('spread','pinpoint','wide'))"],['scan_strength','ALTER TABLE world_exploration_sites ADD COLUMN scan_strength REAL NOT NULL DEFAULT 0 CHECK(scan_strength>=0)'],['deviation','ALTER TABLE world_exploration_sites ADD COLUMN deviation REAL NOT NULL DEFAULT 1 CHECK(deviation>=0)']])if(!db.prepare('PRAGMA table_info(world_exploration_sites)').all().some(c=>c.name===column))db.exec(sql);
 for(const [column,sql] of [['scan_range','ALTER TABLE world_exploration_sites ADD COLUMN scan_range INTEGER NOT NULL DEFAULT 32 CHECK(scan_range IN(32,16,8,4,2,1))'],['scan_confidence','ALTER TABLE world_exploration_sites ADD COLUMN scan_confidence INTEGER NOT NULL DEFAULT 0 CHECK(scan_confidence BETWEEN 0 AND 100)']])if(!db.prepare('PRAGMA table_info(world_exploration_sites)').all().some(c=>c.name===column))db.exec(sql);
 const legacySig=db.prepare('SELECT * FROM world_exploration_signatures');
 for(const s of legacySig.all())db.prepare('INSERT OR IGNORE INTO world_exploration_sites(signature,system,day,kind,discoverer,discovered_at,remaining) VALUES(?,?,?,?,?,?,?)').run(s.signature,s.system,s.day,s.kind,s.discoverer,s.discovered_at,db.prepare('SELECT remaining FROM world_exploration_stock WHERE system=? AND kind=? AND day=?').get(s.system,s.kind,s.day)?.remaining>0?1:0);
 if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='world_exploration_bookmarks'").get())for(const b of db.prepare('SELECT * FROM world_exploration_bookmarks').all())if(db.prepare('SELECT 1 FROM world_exploration_sites WHERE signature=?').get(b.signature))db.prepare('INSERT OR IGNORE INTO world_exploration_saved_marks VALUES(?,?,?,?,?)').run(b.id,b.pilot,b.signature,b.name,b.created_at);
 const signatures=db.prepare("SELECT s.*,COALESCE(p.name,'Former pilot') AS discoverer_name FROM world_exploration_sites s LEFT JOIN pilots p ON p.id=s.discoverer WHERE s.system=? AND s.day=? ORDER BY s.kind,s.discovered_at,s.signature");
 const bookmarks=db.prepare('SELECT b.id,b.signature,b.name,b.created_at,s.system,s.day,s.kind,s.discovered_at FROM world_exploration_saved_marks b JOIN world_exploration_sites s USING(signature) WHERE b.pilot=? ORDER BY b.created_at DESC LIMIT 50');
 const conditions=[{id:'clear-window',name:'Clear signal window',description:'Data and relic scans gain 15% signal strength.',data:1.15,relic:1.15},{id:'ionized-field',name:'Ionized field',description:'Data and relic scans lose 20% signal strength.',data:.8,relic:.8},{id:'relic-echo',name:'Relic echo',description:'Relic scans gain 25% signal strength.',data:1,relic:1.25}];
 function conditionFor(system,utcDay){const offset=[...system].reduce((sum,char)=>sum+char.charCodeAt(0),0);return conditions[(offset+utcDay)%conditions.length];}
 function scanEstimate(r){const q=r.scan_radius>0?r.scan_radius:Math.max(.125,(r.scan_range||32)*r.deviation*(1-r.scan_progress/100)/2);return {x:Math.round(r.target_x/q)*q,y:Math.round(r.target_y/q)*q,radius:Math.round(q*1000)/1000};}
 const hack=db.prepare('SELECT * FROM world_site_hacks WHERE pilot=?');
 function encounter(row,kind){
  const board=exploration.board({seed:row.seed},kind,0,0,row.coherence,row.strength);
  const moves=JSON.parse(row.moves);
  for(const move of moves)exploration.apply(board,move);
  return {board,moves};
 }
 function visibleHack(pending,now){
  if(pending.ready_at>now||pending.day!==day(now)||pending.probes>0)return null;
  const row=hack.get(pending.pilot);
  if(!row)return null;
  const {board,moves}=encounter(row,pending.kind);
  return {...board,attempt:row.attempt,turn:moves.length,nodes:board.nodes.map((node,i)=>{
   const accessible=!node.cleared&&board.nodes.some((n,j)=>n.cleared&&exploration.adjacent(i,j));
   return node.revealed?{...node,accessible}:{accessible};
  })};
 }
 const op=db.prepare('SELECT * FROM world_exploration_ops WHERE pilot=?'), stock=db.prepare('SELECT * FROM world_exploration_stock WHERE system=? AND kind=?'), put=db.prepare('INSERT INTO world_exploration_stock VALUES(?,?,?,?) ON CONFLICT(system,kind) DO UPDATE SET day=excluded.day,remaining=excluded.remaining'), modules=db.prepare('SELECT asset FROM world_ship_modules WHERE ship=?'), cargo=db.prepare("SELECT amount FROM world_ship_cargo WHERE ship=? AND hold='cargo' AND asset=?");
 const day=now=>Math.floor(now/DAY), iceEligible=f=>SYSTEMS[f.system].sec>=.8&&!SYSTEMS[f.system].wormholeClass;
 function spec(f,kind){if(kind==='ice'){if(!iceEligible(f))throw Error('Ice deposits require eligible high-security space');return {asset:SYSTEMS[f.system].reference?.region==='Lonetrek'?ice.WHITE:ice.ICE,capacity:ice.CAP,quantity:1};}if(!Object.hasOwn(types,kind))throw Error('Invalid exploration site type');return types[kind];}
 function site(f,kind,now=Date.now()){const s=spec(f,kind),r=stock.get(f.system,kind);if(kind==='data'||kind==='relic'){const used=db.prepare('SELECT (SELECT COUNT(*) FROM world_exploration_sites WHERE system=? AND day=? AND kind=?)+(SELECT COUNT(*) FROM world_exploration_ops WHERE system=? AND day=? AND kind=?) n').get(f.system,day(now),kind,f.system,day(now),kind).n;return {kind,asset:s.asset,capacity:3,remaining:Math.max(0,3-used),resetAt:(day(now)+1)*DAY};}return {kind,asset:s.asset,capacity:s.capacity,remaining:r?.day===day(now)?r.remaining:s.capacity,resetAt:(day(now)+1)*DAY};}
 function profile(f){
  const skills={Astrometrics:0,Exploration:0,...fitting.levels(f.pilot)};
  const ship=f.hull,list=modules.all(f.ship).map(x=>x.asset);
  const pilot={ship,skills,modules:list};
  const scanMs=1000*exploration.stats(pilot).scanSeconds;
  return kind=>{
   const missing=[],requires=kind==='ice'?{'Ice Harvesting':1}:{Astrometrics:1,Exploration:1};
   const needsTraining=Object.keys(requires).filter(k=>!skills[k]);
   for(const skill of needsTraining)missing.push(skill+' I');
   let duration;
   if(kind==='ice'){
    if(!ice.fitted(list))missing.push('ice laser or harvester');
    if(fitting.holds(f).oreHold<ice.VOLUME)missing.push('larger ore hold');
    duration=1000*ice.duration(pilot,SHIPS[ship]);
   }else{
    for(const asset of ['Core Probe Launcher I',types[kind].analyzer])
     if(!list.includes(asset))missing.push(asset);
    const reduction=kind==='relic'?400*(skills['Relic Analysis']||0):0;
    duration=Math.max(1000,Math.round(scanMs-reduction));
   }
   return {duration,missing,equipped:!missing.length,training:needsTraining.length?requires:null};
  };
 }
 function state(f){
  if(!f.hull)return {pending:null,signatures:[],bookmarks:[],condition:null,formations:[{id:"spread",strength:1,deviation:1,duration:1},{id:"pinpoint",strength:1.2,deviation:.7,duration:1.2},{id:"wide",strength:.8,deviation:1.3,duration:.8}],scanRanges:[32,16,8,4,2,1],sites:[],probeStock:0,combatScan:null,combatWarp:null};
  const pending=op.get(f.pilot),now=Date.now(),describe=profile(f);
  const kinds=['data','relic',...(iceEligible(f)?['ice']:[]),'combat'];
  const probeStock=cargo.get(f.ship,PROBE)?.amount||0;
  const combatProbeStock=cargo.get(f.ship,COMBAT_PROBE)?.amount||0;
  const gasRun=run.get(f.pilot);
  const combatScan=db.prepare('SELECT * FROM world_combat_probe_scans WHERE pilot=? AND system=?').get(f.pilot,f.system);
  const combatWarp=db.prepare('SELECT * FROM world_combat_probe_warp WHERE pilot=? AND system=?').get(f.pilot,f.system);
  const available=kind=>Math.max(0,3-db.prepare('SELECT (SELECT COUNT(*) FROM world_exploration_sites WHERE system=? AND day=? AND kind=?)+(SELECT COUNT(*) FROM world_exploration_ops WHERE system=? AND day=? AND kind=?) n').get(f.system,day(now),kind,f.system,day(now),kind).n);
  const pendingPublic=pending?(({target_x,target_y,...r})=>({...r,hack:visibleHack(r,now),expired:r.day!==day(now),estimate:r.scan_progress?scanEstimate(pending):null}))(pending):null;
  return {pending:gasRun?gasState(gasRun,now):pendingPublic,
    signatures:signatures.all(f.system,day(now)),bookmarks:bookmarks.all(f.pilot),
    condition:conditionFor(f.system,day(now)),formations:[{id:'spread',strength:1,deviation:1,duration:1},{id:'pinpoint',strength:1.25,deviation:.75,duration:1.2},{id:'wide',strength:.8,deviation:1.35,duration:.8}],scanRanges:[32,16,8,4,2,1],
    sites:kinds.map(kind=>({...site(f,kind,now),...describe(kind),...(kind==='data'||kind==='relic'?{availableSignatures:available(kind),signatureLimit:3}:{}),probeStock:kind==='combat'?combatProbeStock:probeStock})).concat(gasZone(f)?[gasSite(f,now),gasSite(f,now,'wormhole')]:[],SYSTEMS[f.system].wormholeClass?[gasSite(f,now,'archive')]:[]),combatScan:combatScan?{signal:combatScan.signal,estimate:[combatScan.estimate_x,combatScan.estimate_y],updated:combatScan.updated}:null,combatWarp:combatWarp?{patrolId:combatWarp.patrol_id,readyAt:combatWarp.ready_at}:null};
 }
 function guard(f){if(run.get(f.pilot)||op.get(f.pilot))throw Error('Claim or cancel the exploration operation first');}
 function act(f,a){const now=Date.now(),d=day(now),pending=op.get(f.pilot);if(a.ship!==f.ship||f.docked||f.arrival_at)throw Error('Use the selected undocked ship');
  const gasRun=run.get(f.pilot);if(gasRun||(typeof a.kind==='string'&&Object.hasOwn(prefixes,a.kind)))return harvest(f,a,now,gasRun);
  if(a.action==='bookmark-exploration'){
  const signature=db.prepare('SELECT signature FROM world_exploration_sites WHERE system=? AND day=? AND signature=?').get(f.system,d,a.signature);
  if(!signature||typeof a.name!=='string'||a.name.trim().length<1||a.name.trim().length>48)throw Error('Choose a discovered signature and a bookmark name of 1–48 characters');
  if(bookmarks.all(f.pilot).length>=50&&!db.prepare('SELECT 1 FROM world_exploration_saved_marks WHERE pilot=? AND signature=?').get(f.pilot,a.signature))throw Error('Bookmark limit reached');
  const id=require('node:crypto').randomUUID();db.prepare('INSERT INTO world_exploration_saved_marks VALUES(?,?,?,?,?) ON CONFLICT(pilot,signature) DO UPDATE SET name=excluded.name').run(id,f.pilot,a.signature,a.name.trim(),now);
  return {bookmarked:true,signature:a.signature};
 }
 if(a.action==='remove-exploration-bookmark'){
  const result=db.prepare('DELETE FROM world_exploration_saved_marks WHERE id=? AND pilot=?').run(a.bookmark,f.pilot);
  if(!result.changes)throw Error('Bookmark not found');return {removed:true};
 }
 if(a.action==='move-exploration-probes'){if(!pending||!['data','relic'].includes(pending.kind)||pending.ship!==f.ship||pending.system!==f.system||pending.day!==d||!Number.isFinite(a.x)||!Number.isFinite(a.y)||Math.abs(a.x)>20||Math.abs(a.y)>20)throw Error('Move probes within the active scan area');const x=Math.round(a.x*4)/4,y=Math.round(a.y*4)/4;db.prepare('UPDATE world_exploration_ops SET probe_x=?,probe_y=? WHERE pilot=?').run(x,y,f.pilot);return {moved:true,x,y};}
 if(a.action==='scan-probes'){const range=a.range??pending?.scan_range??32;if(!pending)throw Error('No active exploration operation');if(pending.kind==='combat'){if(pending.ship!==f.ship||pending.system!==f.system||pending.day!==d||pending.probes<=0||pending.scan_ready_at>now||pending.scan_progress>=100||![32,16,8,4,2,1].includes(range))throw Error('Combat probe scan is unavailable, resolved or cooling down');const distance=Math.hypot(pending.target_x-pending.probe_x,pending.target_y-pending.probe_y),coverage=Math.max(0,1-distance/(range+pending.deviation*3));if(!coverage)throw Error('Move the formation or use a wider scan range');const skills={Astrometrics:0,Exploration:0,...fitting.levels(f.pilot)},stats=exploration.stats({skills,ship:f.hull,modules:modules.all(f.ship).map(m=>m.asset)}),effectiveStrength=stats.strength*1.0,confidence=Math.max(pending.scan_confidence,Math.max(1,Math.min(99,Math.round(100*effectiveStrength/(effectiveStrength+pending.deviation*30+range))))),precision=Math.min(2,Math.pow(32/range,.2)),gain=Math.max(1,Math.min(50,Math.round(45*coverage*confidence/100*precision))),progress=Math.min(100,pending.scan_progress+gain),rawRadius=Math.max(.125,range*pending.deviation*(1-progress/100)/2),radius=Math.min(pending.scan_radius||Infinity,rawRadius),readyAt=now+4000;db.prepare('UPDATE world_exploration_ops SET scan_progress=?,scan_ready_at=?,scan_range=?,scan_confidence=?,scan_radius=? WHERE pilot=?').run(progress,readyAt,range,confidence,radius,f.pilot);return {progress,estimate:scanEstimate({...pending,scan_progress:progress,scan_range:range,scan_confidence:confidence,scan_radius:radius}),confidence,range,readyAt,gain};}if(!['data','relic'].includes(pending.kind)||pending.ship!==f.ship||pending.system!==f.system||pending.day!==d||pending.probes<=0||pending.scan_ready_at>now||pending.scan_progress>=100||![32,16,8,4,2,1].includes(range))throw Error('Probe scan is unavailable, resolved or cooling down');const distance=Math.hypot(pending.target_x-pending.probe_x,pending.target_y-pending.probe_y),coverage=Math.max(0,1-distance/(range+pending.deviation*3));if(!coverage)throw Error('Move the formation or use a wider scan range');const weather=conditionFor(f.system,d),difficulty=pending.kind==='relic'?1.25:1,effectiveStrength=pending.scan_strength*weather[pending.kind],confidence=Math.max(pending.scan_confidence,Math.max(1,Math.min(99,Math.round(100*effectiveStrength/(effectiveStrength+pending.deviation*30*difficulty+range))))),precision=Math.min(2,Math.pow(32/range,.2)),gain=Math.max(1,Math.min(50,Math.round(45*coverage*confidence/100*precision))),progress=Math.min(100,pending.scan_progress+gain),rawRadius=Math.max(.125,range*pending.deviation*(1-progress/100)/2),radius=Math.min(pending.scan_radius||Infinity,rawRadius),readyAt=now+4000;db.prepare('UPDATE world_exploration_ops SET scan_progress=?,scan_ready_at=?,scan_range=?,scan_confidence=?,scan_radius=? WHERE pilot=?').run(progress,readyAt,range,confidence,radius,f.pilot);return {progress,estimate:scanEstimate({...pending,scan_progress:progress,scan_range:range,scan_confidence:confidence,scan_radius:radius}),confidence,range,condition:weather.id,readyAt,gain};}
 if(a.action==='cancel-exploration'){if(!pending||pending.ship!==f.ship||pending.system!==f.system)throw Error('No matching exploration operation');if(pending.probes)add(f,PROBE,pending.probes);db.prepare('DELETE FROM world_exploration_ops WHERE pilot=?').run(f.pilot);return {cancelled:true,recovered:pending.probes||0};}
if(a.action==='exploration-combat-warp'){if(!f.docked&&!f.arrival_at)throw Error('Undock to warp');const scan=db.prepare('SELECT * FROM world_combat_probe_scans WHERE pilot=? AND system=? AND signal>=75').get(f.pilot,f.system);if(!scan)throw Error('No combat signature with sufficient signal strength');const existing=db.prepare('SELECT * FROM world_combat_probe_warp WHERE pilot=? AND system=?').get(f.pilot,f.system);if(existing)throw Error('Combat probe warp already active');const patrolId='combat:'+f.system+':'+scan.signal;db.prepare('INSERT INTO world_combat_probe_warp VALUES(?,?,?,?,?)').run(f.pilot,f.system,patrolId,f.ship,now+10000);return {warp:true,patrolId,readyAt:now+10000};}
if(a.action==='exploration-combat-cancel'){const w=db.prepare('SELECT * FROM world_combat_probe_warp WHERE pilot=? AND system=?').get(f.pilot,f.system);if(!w)throw Error('No active combat probe warp');db.prepare('DELETE FROM world_combat_probe_warp WHERE pilot=? AND system=?').run(f.pilot,f.system);return {cancelled:true};}
if(a.action==='exploration-combat-enter'){const w=db.prepare('SELECT * FROM world_combat_probe_warp WHERE pilot=? AND system=? AND ready_at<=?').get(f.pilot,f.system,now);if(!w)throw Error('No active combat probe warp ready');const scan=db.prepare('SELECT * FROM world_combat_probe_scans WHERE pilot=? AND system=? AND signal>=75').get(f.pilot,f.system);if(!scan)throw Error('Combat signature lost');db.prepare('DELETE FROM world_combat_probe_warp WHERE pilot=? AND system=?').run(f.pilot,f.system);return {combatEnter:true,patrolId:w.patrol_id,signal:scan.signal};}
 if(a.action==='start-exploration'){if(pending)throw Error('Exploration already pending');const s=site(f,a.kind,now),def=spec(f,a.kind);const info=profile(f)(a.kind);if(!s.remaining||!info.equipped)throw Error('Site depleted or required equipment/skills missing');if(a.kind!=='ice'&&!['spread','pinpoint','wide'].includes(a.formation||'spread'))throw Error('Choose a valid probe formation');if(['data','relic'].includes(a.kind)){const count=db.prepare('SELECT (SELECT COUNT(*) FROM world_exploration_sites WHERE system=? AND day=? AND kind=?)+(SELECT COUNT(*) FROM world_exploration_ops WHERE system=? AND day=? AND kind=?) n').get(f.system,d,a.kind,f.system,d,a.kind).n;if(count>=3)throw Error('No undiscovered signatures remain for this site class today');}if(a.kind==='combat'){const n=cargo.get(f.ship,COMBAT_PROBE)?.amount||0;if(n<4)throw Error('Load four combat probe launchers into ship cargo');const launcher=modules.all(f.ship).some(m=>m.asset===COMBAT_PROBE_LAUNCHER);if(!launcher)throw Error('Combat Probe Launcher I required');const levels={Astrometrics:0,Exploration:0,...fitting.levels(f.pilot)},stats=exploration.stats({skills:levels,ship:f.hull,modules:modules.all(f.ship).map(m=>m.asset)});const signal=Math.min(100,Math.round(stats.strength*10)),estimateX=crypto.randomInt(-48,49)/4,estimateY=crypto.randomInt(-48,49)/4;db.prepare('INSERT INTO world_combat_probe_scans VALUES(?,?,?,?,?,?) ON CONFLICT(pilot,system) DO UPDATE SET signal=excluded.signal,estimate_x=excluded.estimate_x,estimate_y=excluded.estimate_y,updated=excluded.updated').run(f.pilot,f.system,signal,estimateX,estimateY,now);db.prepare("UPDATE world_ship_cargo SET amount=amount-4 WHERE ship=? AND hold='cargo' AND asset=? AND amount>=4").run(f.ship,COMBAT_PROBE);return {kind:a.kind,signal,estimate:[estimateX,estimateY],readyAt:now};}let formation='spread',scanStrength=0,deviation=1,duration=info.duration;if(a.kind!=='ice'){formation=a.formation||'spread';const levels={Astrometrics:0,Exploration:0,...fitting.levels(f.pilot)},scan=exploration.stats({skills:levels,ship:f.hull,modules:modules.all(f.ship).map(m=>m.asset)}),mod={spread:[1,1,1],pinpoint:[1.25,.75,1.2],wide:[.8,1.35,.8]}[formation];scanStrength=Math.round(scan.strength*mod[0]*10)/10;deviation=Math.max(.05,Math.round((1-(scan.deviationReduction||0)-.05*(levels['Astrometric Pinpointing']||0))*mod[1]*1000)/1000);duration=Math.max(1000,Math.round(duration*mod[2]));}if(now+duration>=s.resetAt)throw Error('Site resets before cycle completes');let probes=0;if(a.kind!=='ice'){const n=cargo.get(f.ship,PROBE)?.amount||0;if(n<8)throw Error('Load eight scanner probes into ship cargo');db.prepare("UPDATE world_ship_cargo SET amount=amount-8 WHERE ship=? AND hold='cargo' AND asset=? AND amount>=8").run(f.ship,PROBE);probes=8;}
 const quantity=a.kind==='ice'?Math.min(s.remaining,modules.all(f.ship).filter(x=>[ice.LASER,ice.HARVESTER].includes(x.asset)).length):def.quantity;
 const crypto=require('node:crypto'),targetX=a.kind==='ice'?0:crypto.randomInt(-48,49)/4,targetY=a.kind==='ice'?0:crypto.randomInt(-48,49)/4;
 db.prepare('INSERT INTO world_exploration_ops(pilot,ship,system,kind,day,ready_at,quantity,probes,formation,scan_strength,deviation,target_x,target_y) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(f.pilot,f.ship,f.system,a.kind,d,now+duration,quantity,probes,formation,scanStrength,deviation,targetX,targetY);
 if(a.kind!=='ice'){
  const skills={...fitting.levels(f.pilot)},stats=exploration.stats({skills,ship:f.hull,modules:modules.all(f.ship).map(m=>m.asset)});
  const uuid=require('node:crypto').randomUUID;
  db.prepare('INSERT INTO world_site_hacks(pilot,attempt,seed,coherence,strength) VALUES(?,?,?,?,?)')
   .run(f.pilot,uuid(),uuid(),a.kind==='data'?stats.dataCoherence:stats.relicCoherence,stats.virusStrength);
 }
 return {kind:a.kind,readyAt:now+duration,quantity};}
 if(a.action==='recover-exploration'){if(!pending||pending.ship!==f.ship||pending.system!==f.system||pending.kind!==a.kind||pending.ready_at>now||!pending.probes||['data','relic'].includes(pending.kind)&&pending.scan_progress<100)throw Error('Resolve the signature and wait for the scan before probe recovery');add(f,PROBE,pending.probes);let signature=null;if(['data','relic'].includes(pending.kind)){signature=require('node:crypto').randomUUID();db.prepare('INSERT INTO world_exploration_sites(signature,system,day,kind,discoverer,discovered_at,remaining,formation,scan_strength,deviation,scan_range,scan_confidence) VALUES(?,?,?,?,?,?,1,?,?,?,?,?)').run(signature,pending.system,pending.day,pending.kind,f.pilot,now,pending.formation,pending.scan_strength,pending.deviation,pending.scan_range,pending.scan_confidence);db.prepare('UPDATE world_exploration_ops SET probes=0,signature=? WHERE pilot=?').run(signature,f.pilot);}else db.prepare('UPDATE world_exploration_ops SET probes=0 WHERE pilot=?').run(f.pilot);return {recovered:pending.probes,signature,formation:pending.formation,scanStrength:pending.scan_strength,deviation:pending.deviation,scanRange:pending.scan_range,scanConfidence:pending.scan_confidence};}
 if(!['claim-exploration','hack-exploration'].includes(a.action)||!pending||pending.ship!==f.ship||pending.system!==f.system||pending.kind!==a.kind||pending.day!==d||pending.ready_at>now||!profile(f)(a.kind).equipped)throw Error('Exploration operation not ready or expired');
 if(pending.probes)throw Error('Recover scan probes before accessing the site');
 const row=hack.get(f.pilot);
 if(a.action==='hack-exploration'){
  if(!row||a.attempt!==row.attempt)throw Error('No matching hack');
  const {board,moves}=encounter(row,a.kind);
  if(a.turn!==moves.length)throw Error('Refresh the hacking grid');
  if(a.move!=='repair'&&!Number.isInteger(a.move))throw Error('Invalid move');
  exploration.apply(board,a.move);
  moves.push(a.move);
  db.prepare('UPDATE world_site_hacks SET moves=? WHERE pilot=?').run(JSON.stringify(moves),f.pilot);
  return {status:board.status,turn:moves.length};
 }
 // Pre-upgrade scans and ice harvesting do not require a grid.
 if(row&&encounter(row,a.kind).board.status!=='won')throw Error('Defeat the system core before claiming');
 const s=site(f,a.kind,now);let count,remaining;
 if(a.kind==='ice'){count=Math.min(s.remaining,pending.quantity);remaining=s.remaining-count;if(count)put.run(f.system,a.kind,d,remaining);}
 else{const cache=pending.signature&&db.prepare('SELECT remaining FROM world_exploration_sites WHERE signature=? AND system=? AND day=? AND kind=?').get(pending.signature,f.system,d,a.kind);count=cache?.remaining?pending.quantity:0;remaining=cache?.remaining||0;if(count)db.prepare('UPDATE world_exploration_sites SET remaining=0 WHERE signature=? AND remaining=1').run(pending.signature);}
 if(count)add(f,s.asset,count);db.prepare('DELETE FROM world_exploration_ops WHERE pilot=?').run(f.pilot);return {kind:a.kind,asset:s.asset,quantity:count,remaining};}
 return {state,guard,act};
}
module.exports={open};
