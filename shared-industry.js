'use strict';
const {manufacturing}=require('./skill-effects');
// Catalog-backed manufacturing. Hull recipes produce packaged inventory, never a second owned ship.
const crypto=require('node:crypto'),{RECIPES,ITEMS,MARKET_DIRECTORY}=require('./game');
const recipes=Object.create(null),packages=new Map(Object.entries(ITEMS).filter(([k,v])=>v.packagedHull).map(([k,v])=>[v.packagedHull,k]));
for(const [k,materials] of Object.entries(RECIPES)){const asset=ITEMS[k]?.hull?packages.get(k):k;if(asset&&ITEMS[asset]&&Object.hasOwn(MARKET_DIRECTORY,asset)&&Number.isSafeInteger(ITEMS[asset].price)&&ITEMS[asset].price>0&&Object.entries(materials).length&&Object.entries(materials).every(([a,n])=>Object.hasOwn(ITEMS,a)&&Number.isSafeInteger(n)&&n>0))recipes[asset]=materials;}
const classic=require('./industry-v03e'),extended=require('./industry-v03e1');
const paths={...extended.chains,[classic.source]:{product:classic.product,science:['High Energy Physics','Quantum Physics'],encryption:'Amarr Encryption Methods'}};
// Original-only restrictions apply to the three products introduced in dev173.
const exclusive=new Set(Object.values(paths).map(p=>p.product));
function registerCopies(names,science,encryption){
 for(const name of names){
  const source=name+' I',product=name+' II';
  if(!recipes[source]||!recipes[product])throw Error('Missing invention recipe: '+source);
  paths[source]={product,science,encryption};
 }
}
registerCopies(['Mining Drone','Salvage Drone','Light Combat Drone','Medium Combat Drone','Heavy Combat Drone','Drone Damage Amplifier','Salvager'],
 ['Nanite Engineering','Mechanical Engineering'],'Gallente Encryption Methods');
registerCopies(['1MN Afterburner','10MN Afterburner','100MN Afterburner','Expanded Cargohold','200mm Steel Plates','400mm Steel Plates','800mm Steel Plates','1600mm Steel Plates'],
 ['Mechanical Engineering','Molecular Engineering'],'Gallente Encryption Methods');
registerCopies(['Small Shield Extender','Medium Shield Extender','Large Shield Extender','Multispectrum Shield Hardener','Small Cap Battery','Medium Cap Battery','Large Cap Battery'],
 ['High Energy Physics','Quantum Physics'],'Amarr Encryption Methods');
registerCopies(['Acolyte','Hornet','Hobgoblin','Warrior','Infiltrator','Vespa','Hammerhead','Valkyrie','Praetor','Wasp','Ogre','Berserker'],
 ['Nanite Engineering','Mechanical Engineering'],'Gallente Encryption Methods');
registerCopies(['Offline Remote Armor Repairer','Multispectrum Energized Membrane','Multispectrum Coating'],
 ['Mechanical Engineering','Molecular Engineering'],'Gallente Encryption Methods');
registerCopies(['Offline Remote Shield Booster','Offline Capacitor Transmitter','Cap Recharger'],
 ['High Energy Physics','Quantum Physics'],'Amarr Encryption Methods');
registerCopies(['Mining Laser'],['Laser Physics','High Energy Physics'],'Amarr Encryption Methods');
// Match paired equipment recipes to the existing local science and datacore markets.
const disciplines={
 laser:[['Laser Physics','High Energy Physics'],'Amarr Encryption Methods'],
 hybrid:[['Quantum Physics','Mechanical Engineering'],'Gallente Encryption Methods'],
 missile:[['High Energy Physics','Mechanical Engineering'],'Caldari Encryption Methods'],
 projectile:[['Mechanical Engineering','Molecular Engineering'],'Minmatar Encryption Methods']
};
for(const [name,spec] of Object.entries(require('./weapon-runtime').specs)){
 if(!name.endsWith(' II')||!recipes[name]||!recipes[name.slice(0,-1)])continue;
 registerCopies([name.slice(0,-3)],...disciplines[spec.family]);
}
registerCopies(['Offline Beam Sentry','Offline Thermal Sentry','Offline Rail Sentry','Offline Artillery Sentry'],
 ['Nanite Engineering','Mechanical Engineering'],'Gallente Encryption Methods');
paths['Energy Turret']={product:'Pulse Laser II',science:disciplines.laser[0],encryption:disciplines.laser[1]};
const advanced=new Map(Object.values(paths).map(x=>[x.product,x]));
const PRODUCTS=Object.keys(recipes).sort((a,b)=>a.localeCompare(b));
const supported=new Set(PRODUCTS),MAX=1000000000000000,RESEARCH_MAX=5;
function open(db,fitting,perks=()=>({})){
 db.exec(`CREATE TABLE IF NOT EXISTS world_industry_blueprints(pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),station TEXT NOT NULL,asset TEXT NOT NULL,PRIMARY KEY(pilot,station,asset));
 CREATE TABLE IF NOT EXISTS world_industry_jobs(id TEXT PRIMARY KEY,pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),station TEXT NOT NULL,asset TEXT NOT NULL,runs INTEGER NOT NULL CHECK(runs BETWEEN 1 AND 100),ready_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS world_industry_reserved(job TEXT NOT NULL REFERENCES world_industry_jobs(id) ON DELETE CASCADE,asset TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),PRIMARY KEY(job,asset));
 CREATE INDEX IF NOT EXISTS world_industry_jobs_pilot ON world_industry_jobs(pilot);
 CREATE TABLE IF NOT EXISTS world_industry_research(pilot TEXT NOT NULL,station TEXT NOT NULL,asset TEXT NOT NULL,me INTEGER NOT NULL DEFAULT 0 CHECK(me BETWEEN 0 AND 5),te INTEGER NOT NULL DEFAULT 0 CHECK(te BETWEEN 0 AND 5),PRIMARY KEY(pilot,station,asset),FOREIGN KEY(pilot,station,asset) REFERENCES world_industry_blueprints(pilot,station,asset));
 CREATE TABLE IF NOT EXISTS world_industry_research_jobs(job TEXT PRIMARY KEY REFERENCES world_industry_jobs(id) ON DELETE CASCADE,kind TEXT NOT NULL CHECK(kind IN ('me','te')),target INTEGER NOT NULL CHECK(target BETWEEN 1 AND 5));`);
 const bp=db.prepare('SELECT 1 FROM world_industry_blueprints WHERE pilot=? AND station=? AND asset=?');
 const owned=db.prepare('SELECT b.asset,COALESCE(r.me,0) me,COALESCE(r.te,0) te FROM world_industry_blueprints b LEFT JOIN world_industry_research r USING(pilot,station,asset) WHERE b.pilot=? AND b.station=?');
 const research=db.prepare('SELECT me,te FROM world_industry_research WHERE pilot=? AND station=? AND asset=?');
 db.exec('CREATE TABLE IF NOT EXISTS world_industry_schedule(job TEXT PRIMARY KEY REFERENCES world_industry_jobs(id) ON DELETE CASCADE,starts INTEGER NOT NULL)');
 db.exec(`CREATE TABLE IF NOT EXISTS world_blueprint_copies(
 id TEXT PRIMARY KEY,pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),station TEXT NOT NULL,asset TEXT NOT NULL,
 me INTEGER NOT NULL,te INTEGER NOT NULL,runs INTEGER NOT NULL CHECK(runs BETWEEN 1 AND 100));
 CREATE INDEX IF NOT EXISTS world_copy_library ON world_blueprint_copies(pilot,station);
 CREATE TABLE IF NOT EXISTS world_copy_jobs(job TEXT PRIMARY KEY REFERENCES world_industry_jobs(id) ON DELETE CASCADE,
 source TEXT UNIQUE REFERENCES world_blueprint_copies(id),me INTEGER NOT NULL,te INTEGER NOT NULL,fee INTEGER NOT NULL);`);
 db.exec('CREATE TABLE IF NOT EXISTS world_invented_copies(copy TEXT PRIMARY KEY REFERENCES world_blueprint_copies(id) ON DELETE CASCADE)');
 const copies=db.prepare('SELECT c.*,j.job,EXISTS(SELECT 1 FROM world_invented_copies WHERE copy=c.id) AS invented FROM world_blueprint_copies c LEFT JOIN world_copy_jobs j ON j.source=c.id WHERE c.pilot=? AND c.station=? ORDER BY c.asset,c.id');
 db.exec(`CREATE TABLE IF NOT EXISTS world_inventions(
 job TEXT PRIMARY KEY REFERENCES world_industry_jobs(id) ON DELETE CASCADE,
 product TEXT NOT NULL,output INTEGER NOT NULL,success INTEGER NOT NULL CHECK(success IN (0,1)))`);

 const queueLimit=10;
 if(!db.prepare('PRAGMA table_info(world_industry_research_jobs)').all().some(c=>c.name==='fee'))
  db.exec('ALTER TABLE world_industry_research_jobs ADD COLUMN fee INTEGER NOT NULL DEFAULT 0');
 const jobs=db.prepare("SELECT j.id,j.station,j.asset,j.runs,j.ready_at AS readyAt,COALESCE(t.starts,0) AS starts,c.source AS copy,CASE WHEN i.job IS NOT NULL THEN 'invent' WHEN c.job IS NOT NULL AND c.source IS NULL THEN 'copy' ELSE COALESCE(r.kind,'manufacture') END kind,r.target,r.fee AS researchFee FROM world_industry_jobs j LEFT JOIN world_inventions i ON i.job=j.id LEFT JOIN world_copy_jobs c ON c.job=j.id LEFT JOIN world_industry_schedule t ON t.job=j.id LEFT JOIN world_industry_research_jobs r ON r.job=j.id WHERE j.pilot=? ORDER BY j.ready_at,j.id");
 const stock=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const amt=(f,k,loc=f.system)=>stock.get(f.pilot,k,loc)?.amount||0;
 const price=k=>Math.max(1000,ITEMS[k].price*5);
 const levels=(f,k)=>research.get(f.pilot,f.system,k)||{me:0,te:0};
 const digest=terms=>crypto.createHash('sha256').update(JSON.stringify(terms)).digest('hex');
 const slots=f=>require('./game').jobSlots({skills:fitting.levels(f.pilot)});
 // Find the first interval with a free slot throughout. Existing reservations
 // keep their dates, including when an earlier installation is cancelled.
 function schedule(f,k,active,duration,copy){
  const now=Date.now(),limit=slots(f),future=active.filter(j=>j.readyAt>now);
  const same=j=>j.station===f.system&&j.asset===k&&j.copy===copy;
  if(active.length>=limit+queueLimit||active.some(j=>same(j)&&j.kind!=='manufacture'))return null;
  for(const start of [now,...future.map(j=>j.readyAt)]){
   const overlap=future.filter(j=>j.readyAt>start&&j.starts<start+duration);
   if(overlap.some(same))continue;
   const points=[start,...overlap.map(j=>j.starts).filter(t=>t>start)];
   if(points.every(t=>overlap.filter(j=>j.starts<=t&&t<j.readyAt).length<limit))
    return start===now?0:start;
  }
  return null;
 }
 function originalStart(f,k,active,duration){
  // Manufacturing terms are frozen at installation. Research and copying still lock the original until delivery.
  return schedule(f,k,active,duration,null);
 }
 function state(f){const local=new Map(owned.all(f.pilot,f.system).map(x=>[x.asset,x]));return {paths,copies:copies.all(f.pilot,f.system),queueLimit,limit:slots(f),researchMax:RESEARCH_MAX,jobs:jobs.all(f.pilot),offers:PRODUCTS.map(asset=>({asset,invented:exclusive.has(asset),price:price(asset),owned:local.has(asset),me:local.get(asset)?.me||0,te:local.get(asset)?.te||0,materials:recipes[asset]}))};}
 function inventQuote(f,a){
  const source=copies.all(f.pilot,f.system).find(x=>x.id===a.copy);
  if(!f.docked||f.arrival_at||!source||source.job||!Object.hasOwn(paths,source.asset))throw Error('Select an eligible local copy');
  const k=source.asset,skills=fitting.levels(f.pilot),active=jobs.all(f.pilot);
  const engine=k===classic.source?classic:extended;
  const t=engine.inventionTerms({skills,settings:{industryRate:1}},{recipe:k,runs:source.runs},a.decryptor??false,paths);
  const chanceBonus=Math.min(5,source.me),timeDiscount=2*Math.min(5,source.te);
  const terms={...t,station:f.system,copy:a.copy,asset:k,product:paths[k].product,
   chance:Math.min(1,t.chance+chanceBonus/100),chanceBonus,timeDiscount,
   duration:Math.ceil(t.duration*10*(100-timeDiscount))};
  const missing=Object.entries(t.reserved).filter(([key,n])=>amt(f,key)<n).map(([key])=>key);
  const count=db.prepare('SELECT COUNT(*) n FROM world_blueprint_copies WHERE pilot=?').get(f.pilot).n;
  terms.starts=schedule(f,k,active,terms.duration,source.id);
  const reason=terms.starts===null?'Industry queue full':
   count+active.filter(j=>['copy','invent'].includes(j.kind)).length>=2000?'Copy library full':
   amt(f,'ISK','global')<t.fee?'Insufficient ISK':missing.length?'Missing '+missing.join(', '):'';
  return {...terms,reason,quote:digest(terms)};
 }
 function copyQuote(f,k,runs){
  if(!f.docked||f.arrival_at||!supported.has(k)||!Number.isInteger(runs)||runs<1||runs>100)throw Error('Choose 1–100 copy runs while docked');
  const skill=fitting.levels(f.pilot).Research||0,r=levels(f,k),active=jobs.all(f.pilot);
  const baseFee=Math.ceil(Math.max(100,ITEMS[k].price*.05)*runs);
  const fee=Math.ceil(baseFee*(100-2*r.me)/100);
  const terms={asset:k,station:f.system,runs,me:r.me,te:r.te,fee,duration:Math.round(120000*runs*(1-.05*skill)*(1-.02*r.te))};
  const count=db.prepare('SELECT COUNT(*) n FROM world_blueprint_copies WHERE pilot=?').get(f.pilot).n;
  terms.starts=originalStart(f,k,active,terms.duration);
  const reason=!skill?'Train Research I':!bp.get(f.pilot,f.system,k)?'Original required':
   terms.starts===null?'Original busy or queue full':count+active.filter(j=>['copy','invent'].includes(j.kind)).length>=2000?'Copy library full':
   amt(f,'ISK','global')<fee?'Insufficient ISK':'';
  return {...terms,reason,quote:digest(terms)};
 }
 function quote(f,k,runs,copy=null){if(!f.docked||f.arrival_at||!supported.has(k)||!Number.isSafeInteger(runs)||runs<1||runs>100)throw Error('Dock and choose a supported recipe and 1–100 runs');
 const source=copy===null?null:copies.all(f.pilot,f.system).find(c=>c.id===copy&&c.asset===k);
 if(copy!==null&&(!source||source.job||source.runs<runs))throw Error('Copy unavailable or insufficient runs');
 const l=fitting.levels(f.pilot),hull=ITEMS[k].packagedHull;
 const construction=require('./skill-effects').construction(l,hull,require('./game').SHIPS[hull]);
 const r=source||levels(f,k);
 const {reserved,duration:baseTime}=manufacturing(l,recipes[k],runs,2*r.me,2*r.te,construction);
 const boosts=perks(f.pilot);
 const duration=Math.ceil(baseTime*(100-(boosts.forge||0)-2*(boosts.industry||0)-(hull&&boosts.shipyard?10:0))/100);
 const terms={station:f.system,asset:k,runs,reserved,duration,...(construction?{construction}:{}),me:r.me,te:r.te},missing=Object.fromEntries(Object.entries(reserved).filter(([a,n])=>amt(f,a)<n).map(([a,n])=>[a,n-amt(f,a)])),has=!!bp.get(f.pilot,f.system,k),active=jobs.all(f.pilot);if(source)terms.copy=source.id;terms.starts=schedule(f,k,active,duration,copy);const path=(exclusive.has(k)||source?.invented)&&advanced.get(k);
 const trained=!path||(l.Industry>=5&&path.science.every(x=>l[x]>=1));
 return {...terms,missing,trained,owned:has,available:trained&&(has||!!source)&&terms.starts!==null&&Object.keys(missing).length===0,quote:digest(terms)};}
 function researchQuote(f,k,kind){if(!f.docked||f.arrival_at||!supported.has(k)||!['me','te'].includes(kind))throw Error('Dock and choose a research type and recipe');const r=levels(f,k),target=r[kind]+1,l=fitting.levels(f.pilot),metallurgy=kind==='me'?l.Metallurgy||0:0;
  const duration=Math.ceil(6*target*(100-5*(l.Research||0))*(100-5*metallurgy)*(perks(f.pilot).laboratory?0.9:1));
  const fee=Math.ceil(Math.max(100,ITEMS[k].price*.05)*target);
  const terms={station:f.system,asset:k,kind,target,duration,metallurgy,fee,starts:originalStart(f,k,jobs.all(f.pilot),duration)};
  const funded=amt(f,'ISK','global')>=fee;
  return {...terms,funded,available:funded&&!!bp.get(f.pilot,f.system,k)&&target<=RESEARCH_MAX&&terms.starts!==null,quote:digest(terms)};}
 function act(f,a){if(!f.docked||f.arrival_at)throw Error('Dock to manage manufacturing');const k=a.asset;
 if(a.action==='buy-blueprint'){if(exclusive.has(k)||!supported.has(k)||a.price!==price(k)||bp.get(f.pilot,f.system,k))throw Error('Invalid or already owned blueprint');const isk=amt(f,'ISK','global');if(isk<a.price)throw Error('Insufficient ISK');put.run(f.pilot,'ISK','global',isk-a.price);db.prepare('INSERT INTO world_industry_blueprints VALUES(?,?,?)').run(f.pilot,f.system,k);return {asset:k,price:a.price};}
 if(a.action==='install-invention'){
  const q=inventQuote(f,a);
  if(q.reason||q.quote!==a.quote)throw Error(q.reason||'Invention quote changed');
  const id=crypto.randomUUID(),readyAt=(q.starts||Date.now())+q.duration;
  put.run(f.pilot,'ISK','global',amt(f,'ISK','global')-q.fee);
  db.prepare('INSERT INTO world_industry_jobs VALUES(?,?,?,?,?,?)').run(id,f.pilot,f.system,q.asset,1,readyAt);
  if(q.starts)db.prepare('INSERT INTO world_industry_schedule VALUES(?,?)').run(id,q.starts);
  db.prepare('INSERT INTO world_copy_jobs VALUES(?,?,?,?,?)').run(id,q.copy,q.me,q.te,q.fee);
  db.prepare('INSERT INTO world_inventions VALUES(?,?,?,?)').run(id,q.product,q.outRuns,Number(crypto.randomInt(1000000)<q.chance*1000000));
  for(const [asset,n] of Object.entries(q.reserved)){
   put.run(f.pilot,asset,f.system,amt(f,asset)-n);
   db.prepare('INSERT INTO world_industry_reserved VALUES(?,?,?)').run(id,asset,n);
  }
  return {id,readyAt};
 }
 if(['transfer-copy','transfer-original'].includes(a.action)){
  const target=a.target;
  if(typeof target!=='string'||!db.prepare('SELECT 1 FROM pilots p JOIN accounts a ON a.id=p.account_id JOIN world_flight_pilots w ON w.pilot=p.id WHERE p.id=? AND p.account_id<>(SELECT account_id FROM pilots WHERE id=?) AND a.suspended=0 AND w.docked=1 AND w.system=? AND w.arrival_at=0').get(target,f.pilot,f.system))throw Error('Choose another account at this station');
  if(a.action==='transfer-original'){
   const original=owned.all(f.pilot,f.system).find(x=>x.asset===k);
   if(!original||original.me!==a.me||original.te!==a.te)throw Error('Original or research changed');
   if(jobs.all(f.pilot).some(j=>!j.copy&&j.asset===k&&j.station===f.system))throw Error('Original in use');
   if(bp.get(target,f.system,k))throw Error('Recipient already owns this original here');
   db.prepare('INSERT INTO world_industry_blueprints VALUES(?,?,?)').run(target,f.system,k);
   db.prepare('UPDATE world_industry_research SET pilot=? WHERE pilot=? AND station=? AND asset=?').run(target,f.pilot,f.system,k);
   db.prepare('DELETE FROM world_industry_blueprints WHERE pilot=? AND station=? AND asset=?').run(f.pilot,f.system,k);
   return {...original,target};
  }
  const copy=copies.all(f.pilot,f.system).find(c=>c.id===a.copy);
  if(!copy||copy.job)throw Error('Choose an idle local copy');
  const count=db.prepare('SELECT COUNT(*) n FROM world_blueprint_copies WHERE pilot=?').get(target).n;
  if(count+jobs.all(target).filter(j=>['copy','invent'].includes(j.kind)).length>=2000)throw Error('Recipient library full');
  db.prepare('UPDATE world_blueprint_copies SET pilot=? WHERE id=? AND pilot=?').run(target,copy.id,f.pilot);
  return {copy:copy.id,target};
 }
 if(a.action==='install-copy'){
  const q=copyQuote(f,k,a.quantity);
  if(q.reason||a.quote!==q.quote)throw Error(q.reason||'Copy quote changed');
  const id=crypto.randomUUID(),readyAt=(q.starts||Date.now())+q.duration;
  put.run(f.pilot,'ISK','global',amt(f,'ISK','global')-q.fee);
  db.prepare('INSERT INTO world_industry_jobs VALUES(?,?,?,?,?,?)').run(id,f.pilot,f.system,k,q.runs,readyAt);
  if(q.starts)db.prepare('INSERT INTO world_industry_schedule VALUES(?,?)').run(id,q.starts);
  db.prepare('INSERT INTO world_copy_jobs VALUES(?,NULL,?,?,?)').run(id,q.me,q.te,q.fee);
  return {id,readyAt};
 }
 if(a.action==='install-job'){const q=quote(f,k,a.quantity,a.copy);if(a.quote!==q.quote||!q.available)throw Error('Job quote changed or requirements unmet');const id=crypto.randomUUID(),readyAt=(q.starts||Date.now())+q.duration;db.prepare('INSERT INTO world_industry_jobs VALUES(?,?,?,?,?,?)').run(id,f.pilot,f.system,k,q.runs,readyAt);if(q.copy)db.prepare('INSERT INTO world_copy_jobs VALUES(?,?,?,?,0)').run(id,q.copy,q.me,q.te);if(q.starts)db.prepare('INSERT INTO world_industry_schedule VALUES(?,?)').run(id,q.starts);for(const [asset,n] of Object.entries(q.reserved)){put.run(f.pilot,asset,f.system,amt(f,asset)-n);db.prepare('INSERT INTO world_industry_reserved VALUES(?,?,?)').run(id,asset,n);}return {id,asset:k,runs:q.runs,readyAt};}
 if(a.action==='install-research'){const q=researchQuote(f,k,a.kind);if(a.quote!==q.quote||!q.available)throw Error('Research quote changed or requirements unmet');const id=crypto.randomUUID(),readyAt=(q.starts||Date.now())+q.duration;db.prepare('INSERT INTO world_industry_jobs VALUES(?,?,?,?,?,?)').run(id,f.pilot,f.system,k,1,readyAt);if(q.starts)db.prepare('INSERT INTO world_industry_schedule VALUES(?,?)').run(id,q.starts);put.run(f.pilot,'ISK','global',amt(f,'ISK','global')-q.fee);db.prepare('INSERT INTO world_industry_research_jobs(job,kind,target,fee) VALUES(?,?,?,?)').run(id,q.kind,q.target,q.fee);return {id,asset:k,kind:q.kind,target:q.target,readyAt};}
 if(a.action==='deliver-ready-jobs'){
  if(!Array.isArray(a.jobs)||!a.jobs.length||a.jobs.length>13+queueLimit||new Set(a.jobs).size!==a.jobs.length||
   a.jobs.some(id=>typeof id!=='string'))throw Error('Select distinct ready jobs');
  // The outer flight transaction also covers every individual delivery.
  return {delivered:a.jobs.map(job=>act(f,{action:'deliver-job',job}))};
 }
 let success;const job=jobs.all(f.pilot).find(j=>j.id===a.job&&j.station===f.system);if(!job)throw Error('Job unavailable at this station');
 if(a.action==='deliver-job'){if(Date.now()<job.readyAt)throw Error('Manufacturing or research not complete');if(job.kind==='copy'){
  const r=db.prepare('SELECT me,te FROM world_copy_jobs WHERE job=?').get(job.id);
  db.prepare('INSERT INTO world_blueprint_copies VALUES(?,?,?,?,?,?,?)').run(job.id,f.pilot,f.system,job.asset,r.me,r.te,job.runs);
 }else if(job.kind==='manufacture'||job.kind==='invent'){
  if(job.kind==='invent'){
   const result=db.prepare('SELECT i.*,c.me,c.te FROM world_inventions i JOIN world_copy_jobs c ON c.job=i.job WHERE i.job=?').get(job.id);
   success=!!result.success;
   if(success)db.prepare('INSERT INTO world_blueprint_copies VALUES(?,?,?,?,?,?,?)').run(job.id,f.pilot,f.system,result.product,result.me,result.te,result.output);
   if(success)db.prepare('INSERT INTO world_invented_copies VALUES(?)').run(job.id);
  }
  if(job.copy){
   db.prepare('DELETE FROM world_copy_jobs WHERE job=?').run(job.id);
   const c=db.prepare('SELECT runs FROM world_blueprint_copies WHERE id=?').get(job.copy);
   if(!c||c.runs<job.runs)throw Error('Insufficient copy runs');
   if(c.runs===job.runs)db.prepare('DELETE FROM world_blueprint_copies WHERE id=?').run(job.copy);
   else db.prepare('UPDATE world_blueprint_copies SET runs=runs-? WHERE id=?').run(job.runs,job.copy);
  }
  if(job.kind==='manufacture'){const n=amt(f,job.asset);if(n+job.runs>MAX)throw Error('Station stock limit reached');put.run(f.pilot,job.asset,f.system,n+job.runs);}}else{const r=levels(f,job.asset);if(r[job.kind]+1!==job.target)throw Error('Research level changed');r[job.kind]=job.target;db.prepare('INSERT INTO world_industry_research VALUES(?,?,?,?,?) ON CONFLICT(pilot,station,asset) DO UPDATE SET me=excluded.me,te=excluded.te').run(f.pilot,f.system,job.asset,r.me,r.te);}}
 else if(a.action==='cancel-job'){if(Date.now()>=job.readyAt)throw Error('Completed jobs must be delivered');
 if(job.researchFee||job.kind==='copy'||job.kind==='invent'){
  const fee=job.researchFee||db.prepare('SELECT fee FROM world_copy_jobs WHERE job=?').get(job.id).fee;
  const wallet=amt(f,'ISK','global')+fee;if(wallet>MAX)throw Error('Wallet limit reached');
  put.run(f.pilot,'ISK','global',wallet);
 }
 for(const r of db.prepare('SELECT asset,amount FROM world_industry_reserved WHERE job=?').all(job.id)){const n=amt(f,r.asset);if(n+r.amount>MAX)throw Error('Station stock limit reached');put.run(f.pilot,r.asset,f.system,n+r.amount);}}
 else throw Error('Unknown industry action');db.prepare('DELETE FROM world_industry_jobs WHERE id=?').run(job.id);return {success,id:job.id,asset:job.asset,runs:job.runs,kind:job.kind,target:job.target};}
 // Expand only unmet quantities. One inventory pool is shared by every branch.
 function preview(f,k,runs,copy){
  const q=quote(f,k,runs,copy),balance=new Map(),components=[],sources=new Map();
  const expand=(asset,needed,parents)=>{
   const stock=balance.has(asset)?balance.get(asset):amt(f,asset);
   const used=Math.min(stock,needed),remaining=needed-used;
   balance.set(asset,stock-used);
   if(!remaining)return;
   if(!supported.has(asset)||exclusive.has(asset)||parents.includes(asset)||parents.length>12){
    sources.set(asset,(sources.get(asset)||0)+remaining);return;
   }
   const unit=quote(f,asset,1),path=[...parents,asset];
   for(const [part,count] of Object.entries(unit.reserved))expand(part,count*remaining,path);
   const batches=Math.floor(remaining/100),tail=remaining%100;
   const duration=(batches?batches*quote(f,asset,100).duration:0)+(tail?quote(f,asset,tail).duration:0);
   components.push({asset,quantity:remaining,owned:unit.owned,jobs:Math.ceil(remaining/100),duration});
  };
  for(const [asset,n] of Object.entries(q.reserved))expand(asset,n,[k]);
  return {...q,plan:{components,sources:Object.fromEntries(sources),serialDuration:components.reduce((ms,c)=>ms+c.duration,q.duration)}};
 }
 return {state,quote,preview,inventQuote,copyQuote,researchQuote,act};
}
module.exports={open,PRODUCTS};
