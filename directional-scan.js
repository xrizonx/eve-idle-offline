'use strict';
// Simplified 2D offline scanner; modeled geometry, not retail celestial coordinates.
const {createHash}=require('node:crypto');
const AU_KM=149597870.7,COOLDOWN=2000,ANGLES=[5,15,30,60,90,180,360],FILTERS=['all','station','gate','npc','wreck','drone','probe'];
const clock=s=>Math.round(s.stats.playtime*1000),check=(v,m)=>{if(!v)throw Error(m);};
const unavailable=s=>s.docked||s.travel||s.exploration?.warp||s.exploration?.combatWarp||s.exploration?.expeditions?.pending||s.exploration?.resourceSites?.pending||s.exploration?.resourceSites?.active;
const hash=k=>createHash('sha256').update(k).digest().readUInt32LE(0);
const polar=(d,a)=>[d*Math.cos(a*Math.PI/180),d*Math.sin(a*Math.PI/180)];
function angle(k){return hash(k)%360;}
function parameters(key){let a;try{a=JSON.parse(key);}catch{throw Error('Invalid directional scanner controls');}check(a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===4&&Number.isFinite(a.range)&&a.range>=.1&&a.range<=14.3&&ANGLES.includes(a.angle)&&Number.isFinite(a.direction)&&a.direction>=0&&a.direction<360&&FILTERS.includes(a.filter),'Invalid directional scanner controls');return a;}
function scan(s,a,systems,E,X){check(s.exploration&&!unavailable(s),'Directional scanning requires exploration enabled and a ship in space');const p=parameters(a.key),at=clock(s);check(!s.directionalScan||at-s.directionalScan.at>=COOLDOWN,'Directional scanner cooling down');const sys=s.system,ex=X.view(s,systems);const origin=ex.site?ex.signatures.find(t=>t.id===ex.site)?.estimate||[0,0]:[0,0],objects=[];
 const absolute=(kind,name,x,y)=>objects.push({kind,name,x:x-origin[0],y:y-origin[1]});
 const local=(kind,name,d,id)=>{const [x,y]=polar(d,angle(sys+':'+id));objects.push({kind,name,x,y});};
 if(systems[sys].station)absolute('station',sys+' station',0,0);for(const k of systems[sys].links){const [x,y]=polar(2+hash(sys+'>'+k)%1100/100,angle(sys+'>'+k));absolute('gate','Stargate to '+k,x,y);}
 // Scheduled traffic is a sensor approximation: only the recorded departure/current system is visible.
 if(s.market?.convoys&&(p.filter==='all'||p.filter==='npc'))for(const t of require('./market').npcTraffic(s.market,systems)){if(t.from!==sys)continue;const name=t.role+' '+t.id+(t.to?' (scheduled departure to '+t.to+')':t.status==='Loaded at belt'?' (loaded at belt)':' (station traffic)');if(t.to&&systems[sys].links.includes(t.to)){const [x,y]=polar(2+hash(sys+'>'+t.to)%1100/100,angle(sys+'>'+t.to));absolute('npc',name,x,y);}else if(t.status==='Loaded at belt'){const [x,y]=polar(3,angle(sys+':npc-miner'));absolute('npc',name,x,y);}else if(!t.to)absolute('npc',name,0,0);}
 for(const [i,pos] of ex.positions.entries())absolute('probe',(ex.probeType==='combat'?'Combat':'Core')+' Scanner Probe '+(i+1),...pos);
 const encounter=E.active(s)?E.view(s):null;for(const t of encounter?.targets||[])local('npc',t.name,Math.max(.001,t.distance||1)/AU_KM,t.id);
 if(s.enemy&&!encounter)local('npc',s.enemy.name,15/AU_KM,'legacy-enemy');if(s.patrolActive===sys&&s.factionPatrols?.[sys]?.hp>0){const p=s.factionPatrols[sys],F=require('./npc-factions');if(p.fleet){for(const foe of F.fleetView(p))if(foe.hp>0)local('npc',foe.name,(20+foe.id*2)/AU_KM,'patrol:'+foe.id);}else local('npc',F.patrolSpec(p.factionId,p.tier,p.rare,p.wave).name,20/AU_KM,'patrol');}
 for(const w of (s.wreckRecords[sys]||[]))if(w.site===s.site&&w.expires>s.last)local('wreck',w.source+' wreck',5/AU_KM,'wreck:'+w.id);
 for(const d of s.drones[s.ship]||[])if(d.deployed)local('drone',d.type+' #'+d.id,2/AU_KM,'drone:'+d.id);
 const results=objects.flatMap(o=>{const dist=Math.hypot(o.x,o.y),bearing=(Math.atan2(o.y,o.x)*180/Math.PI+360)%360,delta=Math.abs(((bearing-p.direction+540)%360)-180);return (p.filter==='all'||p.filter===o.kind)&&dist<=p.range&&(dist===0||p.angle===360||delta<=p.angle/2)?[{kind:o.kind,name:o.name,distanceAU:Math.round(dist*1e9)/1e9}]:[];}).sort((a,b)=>a.distanceAU-b.distanceAU||a.name.localeCompare(b.name)).slice(0,200);
 s.directionalScan={at,system:sys,ship:s.ship,site:s.site??null,explorationSite:ex.site??null,params:p,results};
}
function view(s){const r=s.directionalScan,remaining=r?Math.max(0,(r.at+COOLDOWN-clock(s))/1000):0;return {remaining,last:r&&r.system===s.system&&r.ship===s.ship&&r.site===(s.site??null)&&r.explorationSite===(s.exploration?.site??null)&&!unavailable(s)?{params:r.params,results:r.results,at:r.at}:null};}
function validate(s,systems){const r=s.directionalScan;if(r===undefined)return;check(r&&typeof r==='object'&&!Array.isArray(r)&&Number.isSafeInteger(r.at)&&r.at>=0&&r.at<=clock(s)&&Object.hasOwn(systems,r.system)&&typeof r.ship==='string'&&(r.site===null||typeof r.site==='string')&&(r.explorationSite===null||typeof r.explorationSite==='string')&&Array.isArray(r.results)&&r.results.length<=200,'Invalid directional scan state');parameters(JSON.stringify(r.params));check(r.results.every(v=>v&&FILTERS.slice(1).includes(v.kind)&&typeof v.name==='string'&&v.name.length<=200&&Number.isFinite(v.distanceAU)&&v.distanceAU>=0&&v.distanceAU<=r.params.range+1e-9),'Invalid directional scan results');}
module.exports={scan,view,validate,COOLDOWN,ANGLES,FILTERS};
