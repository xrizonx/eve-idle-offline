'use strict';
// Every mutation is called inside the shared economy's receipt transaction.
const crypto=require('node:crypto');
const {SYSTEMS,ITEMS}=require('./game');
const LIMIT=8, TTL=3600000, READY=60000;
const actions=['fleet-blockade-plan','fleet-blockade-ready','fleet-blockade','fleet-siege-plan','fleet-siege-ready','fleet-siege','fleet-assault-plan','fleet-assault-ready','fleet-assault','fleet-create','fleet-invite','fleet-accept','fleet-decline','fleet-revoke','fleet-leave','fleet-kick','fleet-transfer','fleet-disband','fleet-plan','fleet-ready','fleet-unready','fleet-jump','fleet-mine-plan','fleet-mine','fleet-patrol-plan','fleet-patrol','fleet-risk-plan','fleet-risk-ready','fleet-risk-patrol','fleet-haul-plan','fleet-haul','fleet-cancel'];
function open(db,flight,cycleMs=60000){
 db.exec(`CREATE TABLE IF NOT EXISTS world_fleets(id TEXT PRIMARY KEY,leader TEXT NOT NULL,name TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS world_fleet_members(pilot TEXT PRIMARY KEY,fleet TEXT NOT NULL REFERENCES world_fleets(id) ON DELETE CASCADE);
 CREATE INDEX IF NOT EXISTS world_fleet_members_group ON world_fleet_members(fleet);
 CREATE TABLE IF NOT EXISTS world_fleet_invites(fleet TEXT NOT NULL REFERENCES world_fleets(id) ON DELETE CASCADE,pilot TEXT NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(fleet,pilot));
 CREATE INDEX IF NOT EXISTS world_fleet_invites_pilot ON world_fleet_invites(pilot,expires);
 CREATE TABLE IF NOT EXISTS world_fleet_plans(fleet TEXT PRIMARY KEY REFERENCES world_fleets(id) ON DELETE CASCADE,id TEXT UNIQUE NOT NULL,origin TEXT NOT NULL,destination TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS world_fleet_ready(plan TEXT NOT NULL REFERENCES world_fleet_plans(id) ON DELETE CASCADE,pilot TEXT NOT NULL,ship TEXT NOT NULL,PRIMARY KEY(plan,pilot));
 CREATE TRIGGER IF NOT EXISTS world_fleet_archive_consent AFTER DELETE ON pilots BEGIN DELETE FROM world_fleet_ready WHERE pilot=OLD.id; END;
 CREATE TRIGGER IF NOT EXISTS world_fleet_suspend_consent AFTER UPDATE OF suspended ON accounts WHEN NEW.suspended<>OLD.suspended BEGIN DELETE FROM world_fleet_ready WHERE pilot IN (SELECT id FROM pilots WHERE account_id=NEW.id); END;`);
 const active=db.prepare(`SELECT p.id,p.name,f.system,f.docked,f.active_ship,f.arrival_at,e.cycle_ready FROM pilots p JOIN accounts a ON a.id=p.account_id JOIN world_flight_pilots f ON f.pilot=p.id JOIN world_economy_pilots e ON e.id=p.id WHERE p.id=? AND a.suspended=0`);
 const membership=db.prepare('SELECT f.* FROM world_fleet_members m JOIN world_fleets f ON f.id=m.fleet WHERE m.pilot=?');
 const members=db.prepare('SELECT pilot FROM world_fleet_members WHERE fleet=? ORDER BY pilot');
 db.exec('CREATE TABLE IF NOT EXISTS world_fleet_mining(plan TEXT PRIMARY KEY REFERENCES world_fleet_plans(id) ON DELETE CASCADE,duration INTEGER NOT NULL)');
 db.exec('CREATE TABLE IF NOT EXISTS world_fleet_patrol_plan(plan TEXT PRIMARY KEY REFERENCES world_fleet_plans(id) ON DELETE CASCADE)');
 db.exec('CREATE TABLE IF NOT EXISTS world_risk_plans(plan TEXT PRIMARY KEY REFERENCES world_fleet_patrol_plan(plan) ON DELETE CASCADE)');
 db.exec('CREATE TABLE IF NOT EXISTS world_assault_plans(plan TEXT PRIMARY KEY REFERENCES world_fleet_patrol_plan(plan) ON DELETE CASCADE)');
 function patrol(group,pl){
  for(const {pilot} of group){
   const f=active.get(pilot);
   const r=flight.act(f,{action:pl.risk?'start-risk-patrol':'start-patrol',ship:f.active_ship},true);
   db.prepare('UPDATE world_npc_patrols SET hp=hp*? WHERE pilot=?').run(group.length,pilot);
   db.prepare('INSERT OR REPLACE INTO world_group_patrols(pilot,encounter,team,size) VALUES(?,?,?,?)')
    .run(pilot,r.combatResult.encounter,pl.id,group.length);
   if(pl.assault||pl.siege||pl.blockade)db.prepare('UPDATE world_group_patrols SET waves=? WHERE pilot=?').run(pl.blockade?4:pl.siege?3:2,pilot);
  }
  clear.run(pl.fleet);return {engaged:group.length};
 }
 db.exec('CREATE TABLE IF NOT EXISTS world_fleet_haul_plan(plan TEXT PRIMARY KEY REFERENCES world_fleet_plans(id) ON DELETE CASCADE,asset TEXT NOT NULL,units INTEGER NOT NULL)');
 db.exec(`CREATE TABLE IF NOT EXISTS world_convoy_stops(
  plan TEXT NOT NULL REFERENCES world_fleet_plans(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,system TEXT NOT NULL,PRIMARY KEY(plan,position))`);
 if(!db.prepare('PRAGMA table_info(world_convoy_stops)').all().some(c=>c.name==='units'))
  db.exec('ALTER TABLE world_convoy_stops ADD COLUMN units INTEGER CHECK(units BETWEEN 1 AND 1000000)');
 if(!db.prepare('PRAGMA table_info(world_convoy_stops)').all().some(c=>c.name==='asset'))
  db.exec('ALTER TABLE world_convoy_stops ADD COLUMN asset TEXT');
 function manifest(pl){
  const tail=stops.all(pl.id);
  pl.route=[pl.destination,...tail.map(s=>s.system)];
  pl.assets=[pl.asset,...tail.map(s=>s.asset??pl.asset)];
  pl.quantities=[pl.units,...tail.map(s=>s.units??pl.units)];
 }
 const stops=db.prepare('SELECT system,units,asset FROM world_convoy_stops WHERE plan=? ORDER BY position');
 const graph=Object.fromEntries(Object.entries(SYSTEMS).filter(([,x])=>x.station)
  .map(([name,x])=>[name,x.links.filter(k=>SYSTEMS[k]?.station)]));
 db.exec('CREATE TABLE IF NOT EXISTS world_siege_plans(plan TEXT PRIMARY KEY REFERENCES world_fleet_patrol_plan(plan) ON DELETE CASCADE)');
 db.exec('CREATE TABLE IF NOT EXISTS world_blockade_plans(plan TEXT PRIMARY KEY REFERENCES world_fleet_patrol_plan(plan) ON DELETE CASCADE)');
 const plan=db.prepare('SELECT p.*,b.plan AS blockade,siege.plan AS siege,m.duration,t.plan AS patrol,r.plan AS risk,z.plan AS assault,h.asset,h.units FROM world_fleet_plans p LEFT JOIN world_fleet_haul_plan h ON h.plan=p.id LEFT JOIN world_fleet_patrol_plan t ON t.plan=p.id LEFT JOIN world_blockade_plans b ON b.plan=p.id LEFT JOIN world_siege_plans siege ON siege.plan=p.id LEFT JOIN world_assault_plans z ON z.plan=p.id LEFT JOIN world_risk_plans r ON r.plan=p.id LEFT JOIN world_fleet_mining m ON m.plan=p.id WHERE fleet=?');
 const command=db.prepare("SELECT level FROM world_pilot_skills WHERE pilot=? AND skill='Fleet Command'");
 const airborne=db.prepare('SELECT 1 FROM world_drone_flights WHERE ship=?');
 const startCycle=db.prepare('UPDATE world_economy_pilots SET cycle_ready=?,cycle_target=?,cycle_quantity=? WHERE id=?');
 function launch(group,pl,now){
  const rocks=flight.state(group[0].pilot,false).belt.asteroids;
  const readyAt=now+pl.duration;
  for(const {pilot} of group){
   const rock=rocks.sort((a,b)=>b.remaining-a.remaining)[0];
   if(!rock.remaining)throw Error('Insufficient belt stock for the fleet');
   const quantity=flight.miningPlan(pilot).quantity;
   if(!quantity)throw Error('Every member needs mining equipment or drones');
   const job=flight.planCycle({id:pilot},Math.min(quantity,rock.remaining),rock.id);
   rock.remaining-=job.planned;
   startCycle.run(readyAt,job.target,job.planned,pilot);
  }
  clear.run(pl.fleet);
  return {mining:group.length,readyAt};
 }
 const clear=db.prepare('DELETE FROM world_fleet_plans WHERE fleet=?');
 const invite=db.prepare('SELECT * FROM world_fleet_invites WHERE fleet=? AND pilot=? AND expires>?');
 const invalidate=id=>db.prepare('DELETE FROM world_fleet_ready WHERE pilot=?').run(id);
 function state(id){const g=membership.get(id),p=active.get(id),now=Date.now(),pl=g?plan.get(g.id):null;
  const incoming=db.prepare('SELECT i.fleet,i.expires,f.name FROM world_fleet_invites i JOIN world_fleets f ON f.id=i.fleet WHERE i.pilot=? AND i.expires>? ORDER BY i.expires LIMIT 16').all(id,now);
  const roster=g?members.all(g.id).map(({pilot})=>{const a=active.get(pilot);return {pilot,name:a?.name||'Unavailable pilot',active:!!a,system:a?.system||null,docked:!!a?.docked,ready:!!(a&&pl&&pl.expires>now&&db.prepare('SELECT 1 FROM world_fleet_ready WHERE plan=? AND pilot=? AND ship=?').get(pl.id,pilot,a.active_ship))};}):[];
  const nearby=g?.leader===id?db.prepare(`SELECT p.id,p.name FROM pilots p JOIN accounts a ON a.id=p.account_id JOIN world_flight_pilots f ON f.pilot=p.id LEFT JOIN world_fleet_members m ON m.pilot=p.id WHERE a.suspended=0 AND f.system=? AND m.pilot IS NULL AND p.id<>? ORDER BY p.name,p.id LIMIT 32`).all(p.system,id):[];
  const outgoing=g?.leader===id?db.prepare('SELECT i.pilot,i.expires,p.name FROM world_fleet_invites i JOIN pilots p ON p.id=i.pilot WHERE i.fleet=? AND i.expires>? ORDER BY i.expires LIMIT 16').all(g.id,now):[];
  if(pl?.units)manifest(pl);
  return {graph:g?.leader===id&&p.docked?graph:undefined,fleet:g||null,roster,incoming,outgoing,nearby,plan:pl&&pl.expires>now?pl:null,limit:LIMIT};
 }
 function eligible(p,pl){if(!p||!!p.docked!==!!pl.units||p.arrival_at||p.cycle_ready||p.system!==pl.origin)throw Error(pl.units?'Dock together at the origin':'Fleet member must be undocked, idle and in the origin system');if(airborne.get(p.active_ship)||db.prepare('SELECT 1 FROM world_gas_runs WHERE pilot=?').get(p.id)||db.prepare("SELECT 1 FROM world_npc_patrols WHERE pilot=? AND status='active'").get(p.id)||db.prepare('SELECT 1 FROM world_exploration_ops WHERE pilot=?').get(p.id))throw Error('Fleet member has an active operation');
  if(pl.destination&&pl.destination!==pl.origin&&!pl.units&&!SYSTEMS[pl.origin].links.includes(pl.destination)&&!flight.passage(p.id,pl.destination,Date.now()))
   throw Error('Fleet member needs an open passage, required Astrometrics and probe launcher');
 }
 function act(p,a){const id=p.id,g=membership.get(id),now=Date.now(),action=a.action;
  if(action==='fleet-create'){if(g)throw Error('Already in a fleet');if(typeof a.name!=='string'||!/^[- A-Za-z0-9_]{3,40}$/.test(a.name)||a.name!==a.name.trim())throw Error('Fleet name: 3–40 letters, numbers, spaces, underscores or hyphens');if(db.prepare('SELECT count(*) n FROM world_fleets').get().n>=128)throw Error('Fleet limit reached');const f=crypto.randomUUID();db.prepare('INSERT INTO world_fleets VALUES(?,?,?)').run(f,id,a.name);db.prepare('INSERT INTO world_fleet_members VALUES(?,?)').run(id,f);db.prepare('DELETE FROM world_fleet_invites WHERE pilot=?').run(id);return state(id);}
  if(action==='fleet-accept'||action==='fleet-decline'){if(!invite.get(a.fleet??'',id,now))throw Error('Invitation unavailable');if(action==='fleet-accept'){if(g)throw Error('Already in a fleet');const target=db.prepare('SELECT * FROM world_fleets WHERE id=?').get(a.fleet);if(!target||!active.get(target.leader)||members.all(a.fleet).length>=LIMIT)throw Error('Fleet unavailable or full');db.prepare('INSERT INTO world_fleet_members VALUES(?,?)').run(id,a.fleet);clear.run(a.fleet);db.prepare('DELETE FROM world_fleet_invites WHERE pilot=?').run(id);}else db.prepare('DELETE FROM world_fleet_invites WHERE fleet=? AND pilot=?').run(a.fleet,id);return state(id);}
  if(!g||a.fleet!==g.id)throw Error('Current fleet required');
  if(action==='fleet-leave'){if(g.leader===id&&members.all(g.id).length>1)throw Error('Transfer leadership or disband first');clear.run(g.id);db.prepare('DELETE FROM world_fleet_members WHERE pilot=?').run(id);if(g.leader===id)db.prepare('DELETE FROM world_fleets WHERE id=?').run(g.id);return state(id);}
  if(['fleet-ready','fleet-blockade-ready','fleet-siege-ready','fleet-assault-ready','fleet-risk-ready','fleet-unready'].includes(action)){const pl=plan.get(g.id);if(!pl||pl.id!==a.plan||pl.expires<=now)throw Error('Current unexpired fleet plan required');if(action!=='fleet-unready'){
   if(!!pl.blockade!==(action==='fleet-blockade-ready')||!!pl.siege!==(action==='fleet-siege-ready')||!!pl.assault!==(action==='fleet-assault-ready'))throw Error('Consent must match encounter');
   if(!!pl.risk!==(action==='fleet-risk-ready'))throw Error('Consent must match patrol risk');
   const f=active.get(id);eligible(f,pl);if(a.ship!==f.active_ship)throw Error('Active ship changed');db.prepare('INSERT INTO world_fleet_ready VALUES(?,?,?) ON CONFLICT(plan,pilot) DO UPDATE SET ship=excluded.ship').run(pl.id,id,f.active_ship);}else invalidate(id);return state(id);}
  if(g.leader!==id)throw Error('Fleet leader required');
  if(action==='fleet-invite'){const t=active.get(a.target??'');if(!t||membership.get(t.id)||t.id===id)throw Error('Pilot unavailable');db.prepare('DELETE FROM world_fleet_invites WHERE expires<=?').run(now);if(members.all(g.id).length>=LIMIT||db.prepare('SELECT count(*) n FROM world_fleet_invites WHERE fleet=?').get(g.id).n>=16||db.prepare('SELECT count(*) n FROM world_fleet_invites WHERE pilot=?').get(t.id).n>=16)throw Error('Fleet invitation limit reached');db.prepare('INSERT INTO world_fleet_invites VALUES(?,?,?) ON CONFLICT(fleet,pilot) DO UPDATE SET expires=excluded.expires').run(g.id,t.id,now+TTL);}
  else if(action==='fleet-revoke'){if(!db.prepare('DELETE FROM world_fleet_invites WHERE fleet=? AND pilot=?').run(g.id,a.target??'').changes)throw Error('Invitation unavailable');}
  else if(action==='fleet-kick'||action==='fleet-transfer'){if(a.target===id||membership.get(a.target??'')?.id!==g.id)throw Error('Choose another fleet member');clear.run(g.id);if(action==='fleet-transfer'){if(!active.get(a.target))throw Error('Active member required');db.prepare('UPDATE world_fleets SET leader=? WHERE id=?').run(a.target,g.id);db.prepare('DELETE FROM world_fleet_invites WHERE fleet=?').run(g.id);}else db.prepare('DELETE FROM world_fleet_members WHERE pilot=?').run(a.target);}
  else if(action==='fleet-disband'){db.prepare('DELETE FROM world_fleets WHERE id=?').run(g.id);}
  else if(action==='fleet-blockade-plan'||action==='fleet-siege-plan'||action==='fleet-assault-plan'||action==='fleet-mine-plan'||action==='fleet-patrol-plan'||action==='fleet-risk-plan'){
   const leader=active.get(id);
   eligible(leader,{origin:leader.system});
   const token=crypto.randomUUID(),level=command.get(id)?.level||0;
   clear.run(g.id);
   db.prepare('INSERT INTO world_fleet_plans VALUES(?,?,?,?,?)').run(g.id,token,leader.system,leader.system,now+READY);
   if(action!=='fleet-mine-plan'){
    db.prepare('INSERT INTO world_fleet_patrol_plan VALUES(?)').run(token);
    if(action==='fleet-blockade-plan')db.prepare('INSERT INTO world_blockade_plans VALUES(?)').run(token);
    if(action==='fleet-siege-plan')db.prepare('INSERT INTO world_siege_plans VALUES(?)').run(token);
    if(action==='fleet-assault-plan')db.prepare('INSERT INTO world_assault_plans VALUES(?)').run(token);
    if(action==='fleet-risk-plan')db.prepare('INSERT INTO world_risk_plans VALUES(?)').run(token);
   }
   else db.prepare('INSERT INTO world_fleet_mining VALUES(?,?)').run(token,Math.round(cycleMs*(1-.02*level)));
  }
  else if(action==='fleet-haul-plan'){
   const leader=active.get(id),k=a.asset;
   if(!leader.docked||leader.arrival_at||!SYSTEMS[leader.system].links.includes(a.system)||!SYSTEMS[a.system]?.station)throw Error('Dock and select a neighboring station');
   if(typeof k!=='string'||!Object.hasOwn(ITEMS,k)||ITEMS[k].hull||!ITEMS[k].vol||!Number.isSafeInteger(a.quantity)||a.quantity<1||a.quantity>1000000)throw Error('Select a physical item and units per ship');
   const route=a.stops??[];
   if(!Array.isArray(route)||route.length>4||new Set([leader.system,a.system,...route]).size!==route.length+2)
    throw Error('Choose up to five distinct destinations');
   const quantities=a.quantities===undefined?Array(route.length+1).fill(a.quantity):a.quantities;
   if(!Array.isArray(quantities)||quantities.length!==route.length+1||quantities[0]!==a.quantity||
      quantities.some(n=>!Number.isSafeInteger(n)||n<1||n>1000000))throw Error('Enter 1–1000000 units per carrier at every stop');
   const assets=a.assets===undefined?Array(route.length+1).fill(k):a.assets;
   if(!Array.isArray(assets)||assets.length!==route.length+1||assets[0]!==k||
      assets.some(x=>typeof x!=='string'||!Object.hasOwn(ITEMS,x)||ITEMS[x].hull||!ITEMS[x].vol))throw Error('Select one physical item per stop');
   let previous=a.system;
   for(const stop of route){
    if(!graph[previous]?.includes(stop))throw Error('Every convoy stop needs a direct connection');
    previous=stop;
   }
   const token=crypto.randomUUID();clear.run(g.id);

   db.prepare('INSERT INTO world_fleet_plans VALUES(?,?,?,?,?)').run(g.id,token,leader.system,a.system,now+READY);
   db.prepare('INSERT INTO world_fleet_haul_plan VALUES(?,?,?)').run(token,k,a.quantity);
   route.forEach((system,i)=>db.prepare('INSERT INTO world_convoy_stops(plan,position,system,units,asset) VALUES(?,?,?,?,?)').run(token,i+1,system,quantities[i+1],assets[i+1]));
  }
  else if(action==='fleet-plan'){
   const f=active.get(id),dest=a.system,path=flight.passage(id,dest,now);
   const gate=typeof dest==='string'&&Object.hasOwn(SYSTEMS,dest)&&SYSTEMS[dest].station&&SYSTEMS[f.system].links.includes(dest);
   if(f.docked||f.arrival_at||(!gate&&!path))throw Error('Undock and choose an accessible passage or connected station system');
   clear.run(g.id);
   db.prepare('INSERT INTO world_fleet_plans VALUES(?,?,?,?,?)').run(g.id,crypto.randomUUID(),f.system,dest,Math.min(now+READY,path?.expires??Infinity));
  }
  else if(action==='fleet-cancel'){if(plan.get(g.id)?.id!==a.plan)throw Error('Fleet plan changed');clear.run(g.id);}
  else if(action==='fleet-blockade'||action==='fleet-siege'||action==='fleet-assault'||action==='fleet-jump'||action==='fleet-mine'||action==='fleet-patrol'||action==='fleet-risk-patrol'||action==='fleet-haul'){
   const pl=plan.get(g.id);
   if(!!pl?.blockade!==(action==='fleet-blockade')||!!pl?.siege!==(action==='fleet-siege')||!!pl?.assault!==(action==='fleet-assault')||!!pl?.units!==(action==='fleet-haul')||!!pl?.risk!==(action==='fleet-risk-patrol')||!!pl?.patrol!==['fleet-patrol','fleet-blockade','fleet-siege','fleet-assault','fleet-risk-patrol'].includes(action)||!!pl?.duration!==(action==='fleet-mine'))throw Error('Fleet activity changed');
   if(!pl||pl.id!==a.plan||pl.expires<=now)throw Error('Current unexpired fleet plan required');const group=members.all(g.id);if(group.length<2)throw Error('Fleet activity requires at least two pilots');for(const {pilot} of group){const f=active.get(pilot);eligible(f,pl);if(!db.prepare('SELECT 1 FROM world_fleet_ready WHERE plan=? AND pilot=? AND ship=?').get(pl.id,pilot,f.active_ship))throw Error('All fleet members must consent to this activity');}
   if(pl.units){manifest(pl);const delivery=flight.convoy(id,group,pl);clear.run(g.id);return delivery;}
   if(pl.patrol)return patrol(group,pl);
   if(pl.duration)return launch(group,pl,now);
   for(const {pilot} of group){const f=active.get(pilot);flight.act({...f,id:pilot},{action:'jump',system:pl.destination});}clear.run(g.id);return {jumped:group.length,destination:pl.destination};}
  else throw Error('Unknown fleet action');return state(id);
 }
 return {state,act,invalidate};
}
module.exports={open,actions};
