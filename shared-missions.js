'use strict';
// Level-one security and procurement agents. Caller owns the flight transaction.
const {randomUUID}=require('node:crypto');
const {AGENTS,BASE}=require('./agents');
const {SYSTEMS}=require('./game');
const factions=require('./npc-factions');
const TTL=24*3600000, COOLDOWN=60000, MAX=1000000000000000;
const catalog=Object.values(AGENTS).filter(a=>a.level===1&&SYSTEMS[a.system]?.station&&((a.specialization==='security'&&factions.patrolFaction[a.system])||(a.specialization==='mining'&&SYSTEMS[a.system].ore))).map(a=>({...a,target:BASE[a.specialization][0],reward:BASE[a.specialization][1],asset:a.specialization==='mining'?SYSTEMS[a.system].ore:null,lp:25}));
function open(db,treasury){
 db.exec(`CREATE TABLE IF NOT EXISTS world_agent_missions(id TEXT PRIMARY KEY,pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),agent TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('security','mining')),system TEXT NOT NULL,asset TEXT,target INTEGER NOT NULL CHECK(target>0),progress INTEGER NOT NULL DEFAULT 0 CHECK(progress>=0 AND progress<=target),reward INTEGER NOT NULL CHECK(reward>0),lp INTEGER NOT NULL CHECK(lp>0),status TEXT NOT NULL CHECK(status IN ('offered','active','claimed','declined','abandoned','expired')),expires INTEGER NOT NULL,ended_at INTEGER NOT NULL DEFAULT 0);
 CREATE UNIQUE INDEX IF NOT EXISTS world_agent_one_current ON world_agent_missions(pilot) WHERE status IN ('offered','active');
 CREATE INDEX IF NOT EXISTS world_agent_history ON world_agent_missions(pilot,ended_at);
 CREATE TABLE IF NOT EXISTS world_agent_progress(pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),agent TEXT NOT NULL,completed INTEGER NOT NULL CHECK(completed>=0),standing_bp INTEGER NOT NULL CHECK(standing_bp BETWEEN 0 AND 1000),PRIMARY KEY(pilot,agent));
 CREATE TABLE IF NOT EXISTS world_agent_lp(pilot TEXT NOT NULL REFERENCES world_flight_pilots(pilot),corporation TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount BETWEEN 0 AND 1000000000000000),PRIMARY KEY(pilot,corporation));`);
 const current=db.prepare("SELECT * FROM world_agent_missions WHERE pilot=? AND status IN ('offered','active')");
 const balance=db.prepare('SELECT amount FROM world_ledger_balances WHERE owner=? AND asset=? AND location=?');
 const put=db.prepare('INSERT INTO world_ledger_balances VALUES(?,?,?,?) ON CONFLICT(owner,asset,location) DO UPDATE SET amount=excluded.amount');
 const status=db.prepare('UPDATE world_agent_missions SET status=?,ended_at=? WHERE id=?');
 const money=(owner,amount)=>{const n=(balance.get(owner,'ISK','global')?.amount||0)+amount;if(!Number.isSafeInteger(n)||n>MAX)throw Error('Wallet limit reached');put.run(owner,'ISK','global',n);};
 function local(f,system){if(!f.docked||f.arrival_at||f.system!==system)throw Error('Dock at the issuing agent station');}
 function state(f){const now=Date.now(),r=current.get(f.pilot);return {agents:catalog.filter(a=>a.system===f.system),current:r?{...r,expired:r.expires<=now,available:r.asset?balance.get(f.pilot,r.asset,r.system)?.amount||0:0}:null,history:db.prepare("SELECT id,agent,kind,status,reward,ended_at FROM world_agent_missions WHERE pilot=? AND status NOT IN ('offered','active') ORDER BY ended_at DESC,rowid DESC LIMIT 20").all(f.pilot),standings:db.prepare('SELECT agent,completed,standing_bp FROM world_agent_progress WHERE pilot=?').all(f.pilot),lp:db.prepare('SELECT corporation,amount FROM world_agent_lp WHERE pilot=?').all(f.pilot)};}
 function victory(f){const r=current.get(f.pilot);if(r?.status==='active'&&r.kind==='security'&&r.system===f.system&&r.expires>Date.now()&&r.progress<r.target)db.prepare('UPDATE world_agent_missions SET progress=progress+1 WHERE id=?').run(r.id);}
 function act(f,a){const now=Date.now();let r=current.get(f.pilot);if(a.action==='request-mission'){
  const agent=catalog.find(x=>x.id===a.agent);if(!agent)throw Error('Unsupported agent');local(f,agent.system);
  if(r&&r.expires<=now){status.run('expired',now,r.id);r=null;}if(r)throw Error('Resolve current mission first');
  const last=db.prepare('SELECT MAX(ended_at) t FROM world_agent_missions WHERE pilot=? AND agent=?').get(f.pilot,agent.id).t||0;if(last+COOLDOWN>now)throw Error('Agent cooldown active');
  const id=randomUUID();db.prepare("INSERT INTO world_agent_missions(id,pilot,agent,kind,system,asset,target,reward,lp,status,expires) VALUES(?,?,?,?,?,?,?,?,?,'offered',?)").run(id,f.pilot,agent.id,agent.specialization,agent.system,agent.asset,agent.target,agent.reward,agent.lp,now+TTL);return {mission:id,status:'offered'};
 }
 if(!r||a.mission!==r.id)throw Error('Current mission changed');local(f,r.system);
 if(a.action==='expire-mission'){if(r.expires>now)throw Error('Mission not expired');status.run('expired',now,r.id);return {status:'expired'};}
 if(r.expires<=now)throw Error('Mission expired');
 if(a.action==='accept-mission'&&r.status==='offered'){db.prepare("UPDATE world_agent_missions SET status='active',expires=? WHERE id=?").run(now+TTL,r.id);return {status:'active'};}
 if(a.action==='decline-mission'&&r.status==='offered'){status.run('declined',now,r.id);return {status:'declined'};}
 if(a.action==='abandon-mission'&&r.status==='active'){status.run('abandoned',now,r.id);return {status:'abandoned'};}
 if(a.action!=='claim-mission'||r.status!=='active')throw Error('Invalid mission action');
 if(r.kind==='security'){if(r.progress!==r.target)throw Error('Patrol objective incomplete');}else{const n=balance.get(f.pilot,r.asset,r.system)?.amount||0;if(n<r.target)throw Error('Insufficient procurement stock');put.run(f.pilot,r.asset,r.system,n-r.target);}
 const tax=treasury.sale(f.pilot,r.reward,'mission-tax');money(f.pilot,r.reward-(tax?.amount||0));if(tax)money(tax.to,tax.amount);
 const agent=AGENTS[r.agent];db.prepare('INSERT INTO world_agent_lp VALUES(?,?,?) ON CONFLICT(pilot,corporation) DO UPDATE SET amount=amount+excluded.amount').run(f.pilot,agent.corporation,r.lp);
 db.prepare('INSERT INTO world_agent_progress VALUES(?,?,1,10) ON CONFLICT(pilot,agent) DO UPDATE SET completed=completed+1,standing_bp=MIN(1000,standing_bp+10)').run(f.pilot,r.agent);
 db.prepare("UPDATE world_agent_missions SET progress=target,status='claimed',ended_at=? WHERE id=?").run(now,r.id);return {status:'claimed',reward:r.reward,tax:tax?.amount||0,lp:r.lp};
 }
 return {state,act,victory};
}
module.exports={open};
