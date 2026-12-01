'use strict';
// Named hulls are role-inspired; all numerical balance and custom faction equipment are offline adaptations.
const B=require('./expansion-v03g7'),N=require('./expansion-v03g8'),P=require('./expansion-v03g10');
const hulls={},modules={},items={},recipes={},ammo={},weaponSpecs={},tactical={},profiles={},weaponSkill={};
for(const [name,base,other,pirate,attr,rate,reduce] of [
 ['Nightmare','Apocalypse Navy Issue','Caldari','Sansha Nation','tracking',.08,false],
 ['Phantasm','Omen Navy Issue','Caldari','Sansha Nation','tracking',.08,false],
 ['Bhaalgorn','Apocalypse Navy Issue','Minmatar','Blood Raiders','cap',.07,true],
 ['Vindicator','Megathron Navy Issue','Minmatar','Serpentis','tracking',.08,false],
 ['Orthrus','Caracal Navy Issue','Gallente','Mordu\'s Legion','velocity',.08,false],
 ['Barghest','Raven Navy Issue','Gallente','Mordu\'s Legion','velocity',.08,false]]){
 const b=B.hulls[base]||N.hulls[base],h=structuredClone(b),skill=h.combatBonus.skill,otherSkill=other+' Cruiser',price=b.price*4;
 Object.assign(h,{price,insurance:Math.floor(price*.6),navy:false,pirate,requires:{...h.requires,[otherSkill]:3},shield:Math.round(h.shield*1.12),armor:Math.round(h.armor*1.12),hull:Math.round(h.hull*1.1),cpu:Math.round(h.cpu*1.1),grid:Math.round(h.grid*1.1),combatBonus:{...h.combatBonus,perLevel:.10},weaponAttributeBonus:{skill:otherSkill,attribute:attr,perLevel:rate,reduce},referenceStatus:'Role-inspired custom offline balance; no retail Dogma parity.'});
 delete h.referenceSource;delete h.repairBonus;h.hp=h.shield+h.armor+h.hull;hulls[name]=h;
 const x=B.items[base]||N.items[base];items[name]={...x,price};items['Packaged '+name]={...x,price,packagedHull:name,marketDepth:2,tradeProfile:pirate.toLowerCase().replaceAll(' ','-')+'-ships'};delete items['Packaged '+name].hull;
 recipes[name]={['Packaged '+base]:1,'Offline Sleeper Composite':h.shipClass==='Battleship'?12:5,Salvage:15};
}
const parts={laser:'Fusion Reactor Unit',hybrid:'Antimatter Reactor Unit',projectile:'Nuclear Reactor Unit',missile:'Graviton Reactor Unit'};
for(const [base,def] of Object.entries(N.weaponSpecs)){
 const name='Offline Faction '+base.replace(/ I$/,''),m=N.modules[base],size={small:1,medium:2,large:3}[def.size];
 modules[name]=[m[0],Math.ceil(m[1]*.94),Math.ceil(m[2]*.94),{...m[3]},m[4],m[5]*1.16];
 items[name]={...N.items[base],price:N.items[base].price*4,marketDepth:5,customOffline:true,offlineBase:base};recipes[name]={[base]:1,[parts[def.family]]:size,Salvage:size*2};
 weaponSpecs[name]={...def};tactical[name]={...N.tactical[base],cap:Math.ceil(N.tactical[base].cap*.9)};profiles[name]=N.profiles[base];if(N.weaponSkill[base])weaponSkill[name]=N.weaponSkill[base];
}
for(const [base,a] of Object.entries(N.ammo).filter(([k])=>/^(Multifrequency L|Standard L|Radio L|Antimatter Charge L|Lead Charge L|Iron Charge L|EMP L|Fusion L|Phased Plasma L|Mjolnir Cruise Missile|Inferno Cruise Missile|Scourge Cruise Missile|Nova Cruise Missile)$/.test(k))){
 const k='Offline Precision '+base;ammo[k]={...a,damage:a.damage*.94,range:a.range*1.18,price:a.price*3};items[k]={...N.items[base],price:a.price*3,marketDepth:120,customOffline:true,offlineBase:base};recipes[k]={[base]:1,Tritanium:2};
}
for(const [name,effect,bonus,skill] of [['Offline Shield Reinforcement Rig','shield',.16,'Shield Operation'],['Offline Armor Reinforcement Rig','armor',.16,'Hull Plating'],['Offline Capacitor Reservoir Rig','cap',.18,'Energy Storage'],['Offline Capacitor Recovery Rig','recharge',.24,'Energy Recharge'],['Offline Shield Recovery Rig','shieldRecharge',.28,'Shield Operation'],['Offline Cargo Optimization Rig','cargo',.18,'CPU Management'],['Offline Navigation Rig','travel',.12,'Navigation'],['Offline Structural Reinforcement Rig','hp',.22,'Hull Plating']]){
 modules[name]=['rig',0,0,{[skill]:3},effect,bonus];items[name]={price:10000,vol:5,marketDepth:10,customOffline:true,tradeProfile:'rig-equipment',lootCostBalanced:true};recipes[name]={Salvage:8,'Fried Interface Circuit':2,Tritanium:250};
}
module.exports={hulls,modules,items,recipes,ammo,weaponSpecs,tactical,profiles,weaponSkill};
