'use strict';
// Ship/slot custody. Simulation clock is integer milliseconds, independent of wall speed.
const D6=require('./expansion-v03d6'),G8=require('./expansion-v03g8'),G9=require('./expansion-v03g9'),G10=require('./expansion-v03g10'),G11=require('./expansion-v03g11');
const ammo=Object.freeze({...D6.ammo,...G8.ammo,...G9.ammo,...G10.ammo,...G11.ammo,
 'Multifrequency S':{family:'laser',size:'small',reusable:true,price:1200,vol:.1,range:.75,damage:1.15,profile:[.6,.4,0,0]},
 'Standard S':{family:'laser',size:'small',reusable:true,price:1000,vol:.1,range:1,damage:1,profile:[.6,.4,0,0]},
 'Radio S':{family:'laser',size:'small',reusable:true,price:1100,vol:.1,range:1.6,damage:.72,profile:[1,0,0,0]},
 'Antimatter Charge S':{family:'hybrid',size:'small',price:12,vol:.01,range:.7,damage:1.2,profile:[0,.4,.6,0]},
 'Lead Charge S':{family:'hybrid',size:'small',price:9,vol:.01,range:1.2,damage:.85,profile:[0,.4,.6,0]},
 'EMP S':{family:'projectile',size:'small',price:11,vol:.01,range:.8,damage:1.1,profile:[.6,0,.2,.2]},
 'Fusion S':{family:'projectile',size:'small',price:11,vol:.01,range:.8,damage:1.1,profile:[0,0,.2,.8]},
 'Scourge Light Missile':{family:'missile',size:'small',price:18,vol:.02,range:1,damage:1,profile:[0,0,1,0]},
 'Inferno Light Missile':{family:'missile',size:'small',price:18,vol:.02,range:1,damage:1,profile:[0,1,0,0]},
 'Scourge Heavy Missile':{family:'missile',size:'medium',price:35,vol:.03,range:1,damage:1,profile:[0,0,1,0]},
 'Mjolnir Heavy Missile':{family:'missile',size:'medium',price:35,vol:.03,range:1,damage:1,profile:[1,0,0,0]}
});
const specs=Object.freeze({...D6.weaponSpecs,...G8.weaponSpecs,...G9.weaponSpecs,...G10.weaponSpecs,...G11.weaponSpecs,'Pulse Laser II':{family:'laser',size:'small',capacity:1,reload:5000},'Energy Turret':{family:'laser',size:'small',capacity:1,reload:5000},'Hybrid Turret':{family:'hybrid',size:'small',capacity:12,reload:10000},'Projectile Turret':{family:'projectile',size:'small',capacity:16,reload:10000},'Compact Projectile Turret':{family:'projectile',size:'small',capacity:16,reload:10000},'Missile Launcher':{family:'missile',size:'small',capacity:8,reload:10000,velocity:3},'Heavy Missile Launcher':{family:'missile',size:'medium',capacity:6,reload:10000,velocity:4}});
const own=(o,k)=>Object.hasOwn(o,k),fail=m=>{throw Error(m)},clock=s=>Math.round(s.stats.playtime*1000);
function compatible(name,k){const d=specs[name],a=own(ammo,k)?ammo[k]:null;return !!(d&&a&&d.family===a.family&&d.size===a.size&&(d.subtype??null)===(a.subtype??null));}
function list(s,ship=s.ship){return s.weaponRuntime?.[ship]||[];}
function find(s,i,ship=s.ship){return list(s,ship).find(r=>r.index===i);}
function ensure(s,i){const name=s.modules[i];if(!Number.isInteger(i)||!own(specs,name))fail('Invalid weapon slot');let r=find(s,i);if(!r){r={index:i,name,readyAt:0,ammo:null,quantity:0,reloadAt:0,autoReload:false};const a=(s.weaponRuntime??={})[s.ship]??((s.weaponRuntime)[s.ship]=[]);a.push(r);a.sort((a,b)=>a.index-b.index);}return r;}
function reserve(s,r,k,n,inv,at){const d=specs[r.name];if(!compatible(r.name,k))fail('Incompatible ammunition');if(r.reloadAt)fail('Reload already in progress');if(r.quantity&&r.ammo!==k)fail('Unload existing ammunition first');if(!Number.isSafeInteger(n)||n<1||n>d.capacity-r.quantity)fail('Invalid magazine quantity');if((inv[k]||0)<n)fail('Insufficient ammunition');const left=inv[k]-n;if(left)inv[k]=left;else delete inv[k];r.ammo=k;r.quantity+=n;r.reloadAt=Math.max(at,r.readyAt)+d.reload;}
function next(s){let n=Infinity;for(const a of Object.values(s.weaponRuntime||{}))for(const r of a)if(r.reloadAt)n=Math.min(n,r.reloadAt);return n;}
function complete(s,at){for(const a of Object.values(s.weaponRuntime||{}))for(const r of a)if(r.reloadAt&&r.reloadAt<=at)r.reloadAt=0;}
function auto(s,r,at){if(!r.autoReload||!r.ammo||r.reloadAt||r.quantity)return false;const n=Math.min(specs[r.name].capacity,s.inventory[r.ammo]||0);if(!n)return false;reserve(s,r,r.ammo,n,s.inventory,at);return true;}
function validate(s){if(s.weaponRuntime===undefined)return;const w=s.weaponRuntime;if(!w||typeof w!=='object'||Array.isArray(w)||Object.keys(w).length>s.owned.length)fail('Invalid weapon ownership');const now=clock(s);for(const [ship,a] of Object.entries(w)){if(!s.owned.includes(ship)||!Array.isArray(a)||!a.length||a.length>12)fail('Invalid weapon ship');const fit=ship===s.ship?s.modules:s.fittings[ship],seen=new Set();for(const r of a){if(!r||Object.keys(r).sort().join(',')!=='ammo,autoReload,index,name,quantity,readyAt,reloadAt'||!Number.isInteger(r.index)||seen.has(r.index)||fit[r.index]!==r.name||!own(specs,r.name)||typeof r.autoReload!=='boolean'||!Number.isSafeInteger(r.readyAt)||r.readyAt<0||r.readyAt>now+15000||!Number.isSafeInteger(r.reloadAt)||r.reloadAt<0||r.reloadAt!==0&&(r.reloadAt<=now||r.reloadAt>now+25000||r.quantity===0)||!Number.isSafeInteger(r.quantity)||r.quantity<0||r.quantity>specs[r.name].capacity||r.ammo===null&&r.quantity!==0||r.ammo!==null&&!compatible(r.name,r.ammo))fail('Invalid weapon magazine or cooldown');seen.add(r.index);}}}
function beforeUnfit(s,i){const r=find(s,i);if(r&&(r.quantity||r.reloadAt||r.readyAt>clock(s)))fail('Unload weapon and wait for cooldown before unfitting');}
function afterUnfit(s,i){if(s.weaponGroups?.[s.ship]){const groups=s.weaponGroups[s.ship].filter(g=>!g.includes(i)).map(g=>g.map(j=>j>i?j-1:j));if(groups.length)s.weaponGroups[s.ship]=groups;else removeGroups(s,s.ship);}const a=list(s).filter(r=>r.index!==i);for(const r of a)if(r.index>i)r.index--;if(s.weaponRuntime?.[s.ship]){if(a.length)s.weaponRuntime[s.ship]=a;else removeRuntime(s,s.ship);}}
function removeRuntime(s,k){if(s.weaponRuntime){delete s.weaponRuntime[k];if(!Object.keys(s.weaponRuntime).length)delete s.weaponRuntime;}}
function migrateOldRack(s){const x=s.mission?.encounter?.complex,t=x?.tactical;if(!t||!Array.isArray(t.rack)||!x.rooms?.[x.room-1])return;const tick=x.rooms[x.room-1].ticks;for(const r of t.rack)if(!find(s,r.index)&&own(specs,s.modules[r.index])&&Number.isSafeInteger(r.nextTick)&&r.nextTick<=tick+3){if(t.version===2)fail('Missing persisted tactical weapon identity');const v=ensure(s,r.index);v.readyAt=clock(s)+Math.max(0,(r.nextTick-tick)*5000-Math.round(s.elapsed*1000));}}
function groups(s,ship=s.ship){return s.weaponGroups?.[ship]||[];}
function removeGroups(s,ship){if(s.weaponGroups){delete s.weaponGroups[ship];if(!Object.keys(s.weaponGroups).length)delete s.weaponGroups;}}
function removeShip(s,ship){removeRuntime(s,ship);removeGroups(s,ship);}
function groupIds(key){if(typeof key!=='string'||!/^\d+(,\d+){1,3}$/.test(key))fail('Invalid weapon group');const a=key.split(',').map(Number);if(a.some((n,i)=>!Number.isSafeInteger(n)||String(n)!==key.split(',')[i]||i>0&&n<=a[i-1]))fail('Invalid weapon group');return a;}
function group(s,key,remove=false){const ids=groupIds(key),existing=groups(s),old=existing.find(g=>g.join(',')===key);if(remove){if(!old)fail('Unknown weapon group');const next=existing.filter(g=>g!==old);if(next.length)s.weaponGroups[s.ship]=next;else removeGroups(s,s.ship);return;}if(!own(specs,s.modules[ids[0]])||ids.some(i=>s.modules[i]!==s.modules[ids[0]]||existing.some(g=>g.includes(i))))fail('Group only ungrouped identical weapons');(s.weaponGroups??={})[s.ship]=[...existing,ids];}
function validateGroups(s){if(s.weaponGroups===undefined)return;if(!s.weaponGroups||Array.isArray(s.weaponGroups)||typeof s.weaponGroups!=='object')fail('Invalid weapon groups');for(const [ship,gs] of Object.entries(s.weaponGroups)){if(!s.owned.includes(ship)||!Array.isArray(gs)||!gs.length||gs.length>6)fail('Invalid weapon group owner');const fit=ship===s.ship?s.modules:s.fittings[ship],used=new Set();for(const g of gs){if(!Array.isArray(g)||g.length<2||g.length>4||!own(specs,fit[g[0]])||g.some((i,j)=>!Number.isInteger(i)||i<0||j>0&&i<=g[j-1]||used.has(i)||fit[i]!==fit[g[0]]))fail('Invalid weapon group members');for(const i of g)used.add(i);}}}
function magazines(s){return s.modules.flatMap((name,index)=>own(specs,name)?[{name,index,...specs[name],...(find(s,index)||{ammo:null,quantity:0,autoReload:false,reloadAt:0,readyAt:0}),reloadRemaining:Math.max(0,((find(s,index)?.reloadAt??0)-clock(s))/1000),cooldownRemaining:Math.max(0,((find(s,index)?.readyAt??0)-clock(s))/1000),compatible:Object.keys(ammo).filter(k=>compatible(name,k))}]:[]);}
// Idle mastery modifies only the fitted module contribution.
function mastery(name,{family,size,subtype}){
 const tier=size[0].toUpperCase()+size.slice(1);
 if(family==='missile'){
  const kind=subtype||({small:'Light',medium:'Heavy',large:'Cruise'})[size]+' Missile';
  return {skill:kind==='Torpedo'?'Torpedoes':kind+'s',specialty:kind+' Specialization'};
 }
 const skill=tier+' '+({laser:'Energy',hybrid:'Hybrid',projectile:'Projectile'})[family]+' Turret';
 const kind=/Pulse/.test(name)?'Pulse Laser':/Beam/.test(name)?'Beam Laser':
  /Blaster/.test(name)?'Blaster':/Railgun/.test(name)?'Railgun':
  /Howitzer|Artillery/.test(name)?'Artillery':/AutoCannon|Repeating Cannon/.test(name)?'Autocannon':null;
 return {skill,specialty:kind?tier+' '+kind+' Specialization':null};
}
const masteries=Object.fromEntries(Object.entries(specs).map(([k,w])=>[k,mastery(k,w)]));
function masteryFactor(levels,name){
 const m=masteries[name];
 return m?1+.05*(levels[m.skill]||0)+.02*(m.specialty?levels[m.specialty]||0:0):1;
}
module.exports={ammo,specs,masteries,masteryFactor,compatible,clock,list,find,ensure,reserve,next,complete,auto,validate,beforeUnfit,afterUnfit,removeShip,migrateOldRack,groups,groupIds,group,validateGroups,magazines};
