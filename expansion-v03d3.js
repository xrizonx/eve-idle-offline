'use strict';
// EVE University role reference: https://wiki.eveuniversity.org/Destroyers
// All numerical gameplay stats below are independently balanced, not SDE attributes.
const rows=[
 ['Cormorant','Caldari',8,3,2,7,1,310,180,160,340,225,115,105,450,0,0,'hybrid',.075],
 ['Corax','Caldari',7,4,2,0,7,340,180,180,355,240,120,100,480,0,0,'missile',.05],
 ['Catalyst','Gallente',8,2,3,8,0,180,310,250,310,230,115,115,450,0,0,'hybrid',.10],
 ['Algos','Gallente',6,3,3,5,0,190,280,260,325,220,105,80,500,60,35,'drone',.10],
 ['Coercer','Amarr',8,2,3,8,0,170,350,220,300,240,100,135,420,0,0,'laser',.10],
 ['Dragoon','Amarr',6,2,4,3,3,180,320,240,310,225,105,110,450,75,25,'drone',.10],
 ['Thrasher','Minmatar',8,3,2,7,1,270,240,180,365,220,115,110,440,0,0,'projectile',.10],
 ['Talwar','Minmatar',7,3,3,0,7,290,220,175,375,230,115,110,460,0,0,'missile',.05]
];
const skills={},hulls={},books={};
for(const faction of ['Amarr','Caldari','Gallente','Minmatar']){
 const name=faction+' Destroyer',book='Skillbook: '+name;
 skills[name]={category:'Ships',rank:2,description:'Unlocks '+faction+' destroyers and scales their offline hull traits.',requires:{[faction+' Frigate']:3,'Spaceship Command':2},book};
 books[book]={price:65000,vol:.01,skillbook:name};
}
for(const [name,faction,high,medium,low,turrets,launchers,shield,armor,hull,velocity,cpu,grid,dps,cargo,droneBay,bandwidth,family,perLevel] of rows){
 const skill=faction+' Destroyer',price=260000+(high-6)*15000+(droneBay?25000:0);
 hulls[name]={price,cargo,hp:shield+armor+hull,dps,yield:10,role:'combat',requires:{[skill]:1},slots:{high,medium,low,rig:1},cpu,grid,shield,armor,hull,oreHold:0,insurance:Math.floor(price*.6),droneBay,bandwidth,faction,shipClass:'Destroyer',technology:1,hardpoints:{turrets,launchers},balanceVelocity:velocity,combatBonus:{skill,family,perLevel},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Role reviewed; numerical values independently balanced; other retail traits deferred'};
}
const D6=require('./expansion-v03d6'),IE=require('./industry-v03e'),I1=require('./industry-v03e1'),FX=require('./attribute-effects');
const G8=require('./expansion-v03g8'),G9=require('./expansion-v03g9'),G10=require('./expansion-v03g10'),G11=require('./expansion-v03g11');
const family=k=>(G11.weaponSpecs[k]||G10.weaponSpecs[k]||G9.weaponSpecs[k]||G8.weaponSpecs[k]||D6.weaponSpecs[k])?.family||({'Hybrid Turret':'hybrid','Pulse Laser II':'laser','Energy Turret':'laser','Projectile Turret':'projectile','Compact Projectile Turret':'projectile','Missile Launcher':'missile','Heavy Missile Launcher':'missile'})[k];
const extra=require('./expansion-v03d4'),G7=require('./expansion-v03g7');
function trait(s,ship=s.ship){const k=s.shipTypes?.[ship]||ship;return require('./game').SHIPS[k]?.combatBonus;}
function weaponFactor(s,k,ship=s.ship){const b=trait(s,ship);const size=(G11.weaponSpecs[k]||G10.weaponSpecs[k]||G9.weaponSpecs[k]||G8.weaponSpecs[k]||D6.weaponSpecs[k])?.size||(k==='Heavy Missile Launcher'?'medium':'small');const hull=b&&b.family!=='drone'&&family(k)===b.family&&(!b.size||b.size===size)?FX.multiplier(s,b):1;const skill=G11.weaponSkill[k]||G10.weaponSkill[k]||G9.weaponSkill[k]||G8.weaponSkill[k]||D6.weaponSkill[k];const model=require('./game').SHIPS[s.shipTypes?.[ship]||ship],fixed=model?.universalWeaponFactor;return hull*(fixed&&size===(model.universalWeaponSize||'large')&&['laser','hybrid','projectile','missile'].includes(family(k))?fixed:1)*(skill?FX.multiplier(s,{skill,perLevel:.05}):1);}
function newHull(s){const k=s.shipTypes?.[s.ship]||s.ship;return require('./game').SHIPS[k];}
function weaponAttributeFactor(s,k,attribute){const h=newHull(s),b=h?.weaponAttributeBonus,t=h?.combatBonus,size=(G11.weaponSpecs[k]||G10.weaponSpecs[k]||G9.weaponSpecs[k]||G8.weaponSpecs[k]||D6.weaponSpecs[k])?.size||(k==='Heavy Missile Launcher'?'medium':'small');if(!b||b.attribute!==attribute||t.family!==family(k)||t.size!==size)return 1;const value=FX.perLevel(s,b);return b.reduce?1-value:1+value;}
function weaponAttributes(s,k,def){const next={...def};for(const key of ['optimal','falloff','tracking','velocity'])if(Number.isFinite(next[key]))next[key]*=weaponAttributeFactor(s,k,key);return next;}
function repairFactor(s,layer){const b=newHull(s)?.repairBonus;return b?.layer===layer?FX.multiplier(s,b):1;}
function droneFactor(s){const b=trait(s),h=require('./game').SHIPS[s.shipTypes?.[s.ship]||s.ship];return (b?.family==='drone'?FX.multiplier(s,b):1)*(h?.droneDamageFactor??1);}
const G76=require("./expansion-v03g76");
const E3=require('./mining-v03e3'),E4=require('./hauler-v03e4'),PI=require('./planetary');
function known(s,k){return (!skills[k]&&!extra.skills[k]&&!D6.skills[k]&&!IE.skills[k]&&!I1.skills[k]&&!E3.skills[k]&&!E4.skills[k]&&!PI.skills[k]&&!G76.skills[k]&&!require("./ice-mining").skills[k])||s.skills[k]>0||s.injectedSkills?.includes(k);}
function validate(s){if(s.injectedSkills!==undefined&&(!Array.isArray(s.injectedSkills)||new Set(s.injectedSkills).size!==s.injectedSkills.length||s.injectedSkills.some(k=>!Object.hasOwn(skills,k)&&!Object.hasOwn(extra.skills,k)&&!Object.hasOwn(D6.skills,k)&&!Object.hasOwn(IE.skills,k)&&!Object.hasOwn(I1.skills,k)&&!Object.hasOwn(E3.skills,k)&&!Object.hasOwn(E4.skills,k)&&!Object.hasOwn(PI.skills,k)&&!Object.hasOwn(G76.skills,k)&&!Object.hasOwn(require("./ice-mining").skills,k))))throw Error('Invalid injected skills');if(s.training.some(k=>!known(s,k)))throw Error('Uninjected skill in queue');}
module.exports={hulls,skills,books,family,trait,weaponFactor,weaponAttributeFactor,weaponAttributes,repairFactor,droneFactor,known,validate};
