'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{open}=require('./shared-economy'),{ITEMS}=require('./game');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eve-progression-')),file=path.join(dir,'test.sqlite');let db=new DatabaseSync(file),e,n=0,seq=0;
function pass(name,fn){fn();console.log('PASS '+name);n++;}function a(action,opts={},id='p',account='a'){return e.act(account,{pilot:id,action,requestId:'progression-'+String(++seq).padStart(10,'0'),...opts});}const v=()=>a('view'),stock=k=>v().inventory.find(x=>x.asset===k)?.amount||0,ready=()=>db.prepare('UPDATE world_pilot_training SET ready_at=1 WHERE pilot=?').run('p');
try{db.exec(`PRAGMA foreign_keys=ON; CREATE TABLE accounts(id TEXT PRIMARY KEY,suspended INTEGER); CREATE TABLE pilots(id TEXT PRIMARY KEY,account_id TEXT,name TEXT,slot INTEGER); INSERT INTO accounts VALUES('a',0),('b',0); INSERT INTO pilots VALUES('p','a','Pilot',1),('q','b','Other',1);`);e=open(db);for(const id of ['p','q']){db.exec('BEGIN');e.init(id);db.exec('COMMIT');}

const key='Neural Calibration';
pass('release check tracks the complete catalog and rejects missing, duplicate and invalid cache records',()=>{
 const {validArtCoverage}=require('./Release-Preflight'),A=require('./official-art');
 const coverage=A.descriptors(require('./game')).filter(d=>!A.localReason(d)).map(({group,key})=>({group,key,status:'valid-cache'}));
 const art={total:coverage.length,available:coverage.length,coverage};
 assert(validArtCoverage(art));assert(!validArtCoverage({...art,available:0}));
 assert(!validArtCoverage({...art,coverage:coverage.slice(1)}));
 coverage[0].status='invalid-or-missing-file';assert(!validArtCoverage(art));
 coverage[0]=coverage[1];assert(!validArtCoverage(art));
});
pass('local symbols cover every catalog entry with safe, distinct routes',()=>{
 const A=require('./official-art'),G=require('./game'),routes=A.symbols(G),serve=A.serveSymbols(G);
 assert.equal(routes.size,['SHIPS','SKILL_DATA','ITEMS','RECIPES','RECIPES'].reduce((n,k)=>n+Object.keys(G[k]).length,0));
 const res={writeHead(status,h){assert.equal(status,200);assert.equal(h['Content-Type'],'image/svg+xml');},
  end(svg){assert(svg.startsWith('<svg')&&svg.endsWith('</svg>'));assert(!/script|href=|undefined/i.test(svg));}};
 for(const [url,x] of routes){assert.equal(new URL(url,'http://localhost').pathname,url);assert(serve(url,res));}
 assert(!serve('/idle-art/ships/../../server.js',res));
 assert(A.localReason({group:'ships',key:'Boobook'}));
});
pass('skill descriptions and all training and fitting prerequisites resolve without cycles',()=>{
 const {SKILL_DATA,SKILLS,SHIPS,MODULES}=require('./game'),seen=new Set(),path=new Set();
 function check(req){
  for(const [name,level] of Object.entries(req||{})){
   assert.ok(SKILL_DATA[name]&&Number.isInteger(level)&&level>=1&&level<=5,name+' '+level);
   assert.ok(!path.has(name),'cycle at '+name);
   if(seen.has(name))continue;
   path.add(name);check(SKILL_DATA[name].requires);path.delete(name);seen.add(name);
  }
 }
 for(const [name,s] of Object.entries(SKILL_DATA)){
  assert.equal(SKILLS[name],s.description,name);assert.ok(s.rank>0&&s.description,name);check(s.requires);
 }
 for(const h of Object.values(SHIPS))check(h.requires);
 for(const m of Object.values(MODULES))check(m[3]);
});
pass('combat hulls can fit weapons and train their advertised damage family',()=>{
 const g=require('./game'),{specs}=require('./weapon-runtime'),{weaponFactor}=require('./expansion-v03d3');
 const levels=Object.fromEntries(Object.keys(g.SKILLS).map(k=>[k,5]));
 for(const [name,h] of Object.entries(g.SHIPS)){
  const b=h.combatBonus;
  if(b)assert.ok(levels[b.skill]&&b.perLevel>0,name);
  const fits=Object.keys(specs).filter(k=>{
   try{g.validateSharedFit(name,[k],levels);return true}
   catch(err){assert.match(err.message,/^(Medium weapon requires|Large weapon requires|Weapon hardpoint capacity exceeded|Fitting capacity exceeded)/);return false}
  });
  if(h.role==='combat')assert.ok(fits.length,name);
  if(!b||b.family==='drone')continue;
  const k=fits.find(k=>specs[k].family===b.family&&specs[k].size===(b.size||h.weaponSize));
  assert.ok(k,name);
  const factor=n=>weaponFactor({ship:name,skills:{[b.skill]:n}},k);
  assert.ok(Math.abs(factor(5)/factor(0)-(1+5*b.perLevel))<1e-8,name);
 }
 assert.equal(g.damageTraining({Gunnery:3}),.24);
});
pass('all published skills resolve and each new level grants a bounded gameplay bonus',()=>{
 const g=require('./game'),effects=require('./skill-effects'),state=g.fresh(),ids=new Set(),all={};
 for(const [group,rows] of Object.entries(require('./published-skills.json'))){
  for(const [id,key] of rows){
   assert.ok(!ids.has(id));ids.add(id);
   const d=g.SKILL_DATA[key];
   assert.equal(d.typeID,id);assert.equal(d.publishedGroup,group);
   if(!d.effect)continue;
   Object.assign(state.skills,d.requires);
   state.skills[key]=0;
   g.act(state,{type:'train',key});
   assert.equal(state.training.pop(),key);
   for(let n=1;n<=5;n++){
    const before=effects.bonus(all,d.effect);all[key]=n;
    const after=effects.bonus(all,d.effect);
    assert.ok(after>before&&after<.25,key);
   }
  }
 }
 const art=require('./skill-art');
 for(const a of Object.values(art.mapping(g.SKILL_DATA))){
  assert.ok(fs.existsSync(path.join(__dirname,'public','skill-art','category-'+art.slug(a.category)+'.svg')),a.category);
 }
 assert.equal(ids.size,513);assert.equal(Object.keys(all).length,417);
 const base=g.fresh(),trained=g.fresh();Object.assign(trained.skills,all);
 const a=g.view(base),b=g.view(trained);
 assert.ok(b.derived.dps>a.derived.dps&&b.derived.travel<a.derived.travel);
 assert.ok(b.derived.cargo>a.derived.cargo);
 assert.ok(b.trainingDetails.skills.Mining.rate>a.trainingDetails.skills.Mining.rate);
});
pass('all module masteries scale matching contributions once and ignore unrelated training',()=>{
 const w=require('./weapon-runtime'),g=require('./game'),d=require('./expansion-v03d3');
 for(const [key,{skill,specialty}] of Object.entries(w.masteries)){
  const factor=skills=>d.weaponFactor({ship:'Corvette',skills},key);
  assert.ok(g.SKILL_DATA[skill],key);assert.equal(factor({[skill]:5}),1.25,key);
  assert.equal(factor({Mining:5}),1,key);
  if(specialty){
   assert.ok(g.SKILL_DATA[specialty],key);
   assert.equal(factor({[skill]:5,[specialty]:5}),1.35,key);
  }
 }
});
pass('specialized hull progression preserves old pilot access but gates another purchase',()=>{
 const g=require('./game'),s=g.fresh();
 for(const h of Object.values(g.SHIPS).filter(h=>h.typeID)){
  assert.ok(h.hardpoints);
  if(h.role==='combat')assert.ok(h.combatBonus||h.universalWeaponFactor);
 }
 assert.equal(g.SHIPS.Tengu.requires['Caldari Strategic Cruiser'],1);
 assert.equal(g.SHIPS.Erebus.requires['Gallente Titan'],1);
 assert.equal(g.SHIPS.Paladin.requires['Amarr Battleship'],3);
 s.isk=1e10;s.docked=true;
 Object.assign(s.skills,g.SHIPS.Paladin.requires,{Trade:1});
 const purchase=()=>g.act(s,{type:'ship',key:'Paladin'});
 purchase();const id=s.owned.at(-1);
 s.skills.Marauders=0;delete s.specialistHulls;
 g.migrate(s);g.migrate(s);
 assert.equal(s.legacyHulls.filter(k=>k===id).length,1);
 assert.throws(purchase,/Marauders/);
});
pass('drone training distinguishes size, faction, sentries and utility roles',()=>{
 const {DRONES}=require('./game'),{droneFactor}=require('./skill-effects');
 const levels={'Gallente Drone Specialization':5,'Light Drone Operation':4,'Sentry Drone Interfacing':2,'Repair Drone Operation':3,'Mining Drone Specialization':5,'Salvage Drone Operation':2};
 for(const [name,expected] of Object.entries({'Ogre I':1.15,'Hobgoblin II':1.35,'Hornet I':1.2,'Vespa I':1,'Offline Thermal Sentry II':1.1,'Mining Drone I':1.25,'Salvage Drone II':1.1,'Offline Light Shield Repair Drone I':1.15})){
  assert.ok(Math.abs(droneFactor(levels,name,DRONES[name])-expected)<1e-8,name);
 }
});
pass('published ship catalog supports training, travel and physical hull packages',()=>{
 const {SHIPS,ITEMS,RECIPES,travelFactor,SKILL_DATA}=require('./game'),data=require('./ship-roadmap.json');
 const names=Object.values(data.groups).flat(),offers=new Set(v().flight.shipCatalog.map(x=>x.hull));
 assert.equal(new Set(names).size,430);assert.equal(new Set(Object.values(data.typeIDs)).size,430);
 for(const name of names){
  const h=SHIPS[name];assert(offers.has(name),name);assert.equal(h.typeID,data.typeIDs[name]);
  assert.equal(ITEMS['Packaged '+name].packagedHull,name);assert(RECIPES[name]);
  const {skill,percent}=h.idleBonus;assert(SKILL_DATA[skill]);assert([1,2].includes(percent));
  assert(travelFactor(h,{[skill]:5})<travelFactor(h,{}),name);
 }
});
pass('shipyard previews locked hulls without granting purchase rights',()=>{
 const {shipCatalog,shipOffers,skills}=v().flight;
 const locked=shipCatalog.find(s=>!shipOffers.some(o=>o.hull===s.hull));
 assert.ok(locked);
 for(const s of shipCatalog)for(const key of Object.keys(s.requires))
  assert.ok(skills.offers.some(o=>o.skill===key),key);
 assert.throws(()=>a('buy-ship',{hull:locked.hull}),/eligible/);
});
pass('skill offers expose exact SP-per-second rates and purchasable book links',()=>{
 const offers=v().flight.skills.offers,trained=offers.find(x=>x.skill==='Mining'),book=offers.find(x=>x.book);
 assert.equal(trained.spPerSecond,Math.round((300*require('./game').SKILL_DATA.Mining.rank)/trained.seconds*100)/100);
 assert.ok(book&&book.book.asset.startsWith('Skillbook: '));
 const board=a('npc-board');assert(board.rows.some(x=>x.asset===book.book.asset&&x.availableToBuy>0));
});
pass('reject unmet requirements and foreign pilot',()=>{
 assert.throws(()=>a('train-skill',{skill:key}));
 assert.throws(()=>a('train-skill',{skill:'Engineering'},'q','a'));
});
pass('project prerequisite and accelerated queue dates',()=>{
 const before=a('view',{},'q','b').flight.skills;
 a('train-skill',{skill:'Engineering'});
 const other=a('view',{},'q','b').flight.skills;
 assert.equal(other.training,null);
 assert.deepEqual(other.offers,before.offers);
 assert.notDeepEqual(v().flight.skills.offers,other.offers);
 a('queue-skill',{skill:'Engineering'});
 a('queue-skill',{skill:key});
 a('queue-skill',{skill:'Mining'});
 const q=v().flight.skills.queue;
 assert.equal(q[1].readyAt-q[0].readyAt,600000);
 assert.equal(q[2].readyAt-q[1].readyAt,295000);
 assert.equal(v().flight.skills.offers.find(x=>x.skill==='Mining').queueSeconds,Math.ceil(1680/1.02));
});
pass('restart and claim with replay protection',()=>{
 db.close();db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON');e=open(db);
 for(let i=0;i<3;i++){ready();const opts={requestId:'academy-claim-restart-'+i};a('claim-skill',opts);assert(a('claim-skill',opts).replayed);}
 assert.equal(v().flight.skills.levels[key],1);
 assert.equal(v().flight.skills.training.skill,'Mining');
});
pass('failed promotion rolls back training and skill',()=>{
 ready();a('queue-skill',{skill:'Mining'});
 db.exec("CREATE TRIGGER stop_promote BEFORE INSERT ON world_pilot_training BEGIN SELECT RAISE(ABORT,'blocked'); END");
 assert.throws(()=>a('claim-skill'),/blocked/);
 db.exec('DROP TRIGGER stop_promote');
 const s=v().flight.skills;assert.equal(s.levels.Mining||0,0);assert.equal(s.training.target,1);assert.equal(s.queue.length,1);
});
pass('shared scan duration and max-level training rate',()=>{
 db.exec("INSERT INTO world_pilot_skills VALUES('p','Relic Analysis',5)");
 assert.equal(v().flight.exploration.sites.find(x=>x.kind==='relic').duration,8000);
 assert.equal(v().flight.exploration.sites.find(x=>x.kind==='data').duration,10000);
 assert.equal(v().flight.skills.offers.find(x=>x.skill==='Relic Analysis').eligible,false);
});
pass('bulk claim rejects stale requests and foreign accounts',()=>{
 assert.throws(()=>a('claim-ready-skills',{skill:'Mining',readyAt:2}));
 assert.throws(()=>a('claim-ready-skills',{skill:'Mining',readyAt:1},'p','b'));
});
pass('bulk claim rolls back on second write, keeps future dates and replays once',()=>{
 a('queue-skill',{skill:'Exploration'});a('queue-skill',{skill:'Exploration'});
 const future=v().flight.skills.queue.slice(1);
 db.exec("UPDATE world_pilot_training_queue SET ready_at=2 WHERE pilot='p' AND position=1");
 const opts={skill:'Mining',readyAt:1,requestId:'academy-bulk-claim-001'};
 db.exec("CREATE TRIGGER stop_second BEFORE UPDATE ON world_pilot_skills WHEN NEW.skill='Mining' BEGIN SELECT RAISE(ABORT,'stop second'); END");
 assert.throws(()=>a('claim-ready-skills',opts),/stop second/);
 assert.equal(v().flight.skills.levels.Mining||0,0);
 db.exec('DROP TRIGGER stop_second');
 a('claim-ready-skills',opts);
 assert.equal(a('claim-ready-skills',opts).replayed,true);
 assert.throws(()=>a('claim-ready-skills',{...opts,readyAt:2}));
 const s=v().flight.skills;
 assert.equal(s.levels.Mining,2);assert.equal(s.training.readyAt,future[0].readyAt);
 assert.equal(s.queue[0].readyAt,future[1].readyAt);assert.equal(s.queue[0].position,1);
});
pass('isolated training forecast matches offline progress and split ticks',()=>{
 const game=require('./game'),start=1700000000000,s=game.fresh(start);
 s.skills.Engineering=2;
 for(const key of ['Neural Calibration','Mining'])game.act(s,{type:'train',key});
 const forecast=game.view(s).trainingDetails.queue.at(-1).cumulativeSeconds;
 assert(Math.abs(forecast-(600+300/1.02))<1e-6);
 const other=structuredClone(s);game.advance(s,start+895000);
 for(let i=1;i<=895;i++)game.advance(other,start+i*1000);
 assert.equal(s.skills.Mining,1);assert.equal(s.skills['Neural Calibration'],1);
 assert.deepEqual(s.skills,other.skills);assert.equal(s.training.length,0);
});
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
