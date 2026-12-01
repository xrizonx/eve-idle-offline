'use strict';
// EVE-inspired equipment; numerical values and recipes are custom offline balance.
const A=require('./expansion-v03g8'),B=require('./expansion-v03g7');
const hulls={},modules={},items={},recipes={},ammo={},weaponSpecs={},tactical={},profiles={},weaponSkill={};
const parts={laser:'Fusion Reactor Unit',hybrid:'Antimatter Reactor Unit',projectile:'Nuclear Reactor Unit',missile:'Graviton Reactor Unit'};
for(const [base,def] of Object.entries(A.weaponSpecs)){
 const name=base.replace(/ I$/,' II'),m=A.modules[base],tier={small:1,medium:2,large:3}[def.size];
 const req=Object.fromEntries(Object.entries(m[3]).map(([k,v])=>[k,k==='Battleships'?3:Math.max(4,v)]));
 modules[name]=[m[0],Math.ceil(m[1]*1.12),Math.ceil(m[2]*1.12),req,m[4],m[5]*1.22];
 items[name]={...A.items[base],price:A.items[base].price*3,marketDepth:8,technology:2,tradeProfile:`${def.family}-${def.size}-weapons`};
 recipes[name]={[base]:1,[parts[def.family]]:tier,Salvage:tier};
 weaponSpecs[name]={...def};tactical[name]={...A.tactical[base],cap:Math.ceil(A.tactical[base].cap*1.1)};profiles[name]=A.profiles[base];if(A.weaponSkill[base])weaponSkill[name]=A.weaponSkill[base];
}
// Named faction ammunition follows the established size/family compatibility abstraction.
for(const [name,base] of [
 ['Imperial Navy Multifrequency L','Multifrequency L'],['Imperial Navy Standard L','Standard L'],['Imperial Navy Radio M','Radio M'],
 ['Federation Navy Antimatter Charge L','Antimatter Charge L'],['Federation Navy Iron Charge S','Iron Charge S'],['Federation Navy Iron Charge M','Iron Charge M'],
 ['Republic Fleet EMP L','EMP L'],['Republic Fleet Fusion L','Fusion L'],['Republic Fleet Phased Plasma M','Phased Plasma M'],
 ['Caldari Navy Scourge Cruise Missile','Scourge Cruise Missile'],['Caldari Navy Mjolnir Light Missile','Mjolnir Light Missile'],['Caldari Navy Nova Heavy Missile','Nova Heavy Missile']]){
 const a=A.ammo[base];ammo[name]={...a,damage:a.damage*1.12,price:a.price*3};items[name]={...A.items[base],price:a.price*3,marketDepth:120};recipes[name]={[base]:1,Tritanium:2};
}
for(const [name,base,attr,rate] of [
 ['Retribution','Imperial Navy Slicer','optimal',.12],['Harpy','Caldari Navy Hookbill','optimal',.10],['Enyo','Federation Navy Comet','tracking',.10],['Wolf','Republic Fleet Firetail','falloff',.10],
 ['Zealot','Omen Navy Issue','optimal',.10],['Cerberus','Caracal Navy Issue',null,0],['Deimos','Vexor Navy Issue','falloff',.10],['Vagabond','Stabber Fleet Issue','falloff',.12]]){
 const b=B.hulls[base],frig=b.shipClass==='Frigate',skill=b.faction+' '+b.shipClass,price=b.price*3;
 const family=name==='Harpy'||name==='Deimos'?'hybrid':b.combatBonus.family;
 const h=hulls[name]={...structuredClone(b),price,insurance:Math.floor(price*.6),technology:2,navy:false,shipClass:frig?'Assault Frigate':'Heavy Assault Cruiser',requires:{[skill]:5},shield:Math.round(b.shield*1.15),armor:Math.round(b.armor*1.15),hull:Math.round(b.hull*1.15),cpu:Math.round(b.cpu*1.15),grid:Math.round(b.grid*1.15),combatBonus:{skill,family,size:frig?'small':'medium',perLevel:.12},referenceStatus:'Custom offline Tech II adaptation; no retail Dogma or invention parity.'};
 h.hp=h.shield+h.armor+h.hull;if(name==='Harpy')h.hardpoints={turrets:3,launchers:0};if(name==='Deimos')h.hardpoints={turrets:4,launchers:0};delete h.weaponAttributeBonus;delete h.repairBonus;delete h.referenceSource;if(attr)h.weaponAttributeBonus={skill,attribute:attr,perLevel:rate,reduce:false};
 items[name]={...B.items[base],price,technology:2};items['Packaged '+name]={...B.items['Packaged '+base],price,packagedHull:name,technology:2,marketDepth:2};
 recipes[name]={['Packaged '+base]:1,[parts[family]]:frig?3:12,Salvage:frig?4:12};
}
module.exports={hulls,modules,items,recipes,ammo,weaponSpecs,tactical,profiles,weaponSkill};
