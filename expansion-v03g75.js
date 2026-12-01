'use strict';
// Offline-adapted navy attack and pirate combat battlecruisers; no retail stat parity.
function build(ships){const hulls={},items={},recipes={};
const rows=[
 ['Oracle Navy Issue','Oracle','laser','optimal',.15,.075,7,3,7,6,0],
 ['Naga Navy Issue','Naga','missile',null,.10,0,8,7,3,0,8],
 ['Talos Navy Issue','Talos','hybrid','falloff',.15,.075,8,4,6,8,0],
 ['Tornado Fleet Issue','Tornado','projectile','falloff',.15,.075,8,6,4,8,0],
 ['Khizriel','Hurricane','projectile','falloff',.10,.10,7,5,6,6,0],
 ['Alligator','Drake','missile',null,.10,0,7,6,4,0,6]];
for(const [name,base,family,attr,damage,range,high,medium,low,turrets,launchers] of rows){
 const h=structuredClone(ships[base]),pirate=['Khizriel','Alligator'].includes(name),skill=h.faction+' Battlecruiser',price=pirate?7900000:5900000,vol=15000;
 for(const k of ['combatBonus','weaponAttributeBonus','resistanceBonus','repairBonus','reference','referenceSource','referenceStatus','largeTurrets'])delete h[k];
 for(const k of ['shield','armor','hull','cpu','grid'])h[k]=Math.round(h[k]*1.18);
 Object.assign(h,{price,insurance:Math.floor(price*.6),hp:h.shield+h.armor+h.hull,slots:{high,medium,low,rig:1},hardpoints:{turrets,launchers},requires:{[skill]:3},combatBonus:{skill,family,size:pirate?'medium':'large',perLevel:damage},referenceSource:pirate?'https://wiki.eveuniversity.org/'+name:'https://www.eveonline.com/news/view/fractured-skies-expansion-notes',referenceStatus:'Offline role adaptation; exact retail fitting discounts, activation cost, damage-type traits, rate of fire, missile velocity, signature/mass and command bursts deferred.'});
 if(!pirate){h.navy=true;if(family==='missile')h.largeLaunchers=true;else h.largeTurrets=true;}
 if(attr)h.weaponAttributeBonus={skill,attribute:attr,perLevel:range};
 if(name==='Khizriel')Object.assign(h,{pirate:'Angel Cartel',requires:{'Minmatar Battlecruiser':3,'Gallente Battlecruiser':3},weaponAttributeBonus:{skill:'Gallente Battlecruiser',attribute:'falloff',perLevel:range},droneBay:100,bandwidth:75,balanceVelocity:240});
 if(name==='Alligator')Object.assign(h,{pirate:'Guristas',requires:{'Caldari Battlecruiser':3,'Gallente Battlecruiser':3},combatBonus:{skill:'Gallente Battlecruiser',family:'missile',size:'medium',perLevel:damage},resistanceBonus:{skill:'Caldari Battlecruiser',layer:'shield',perLevel:.04},droneBay:100,bandwidth:20,droneDamageFactor:2.5});
 hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(price/25),Pyerite:Math.ceil(price/140),Mexallon:Math.ceil(price/650)};
}return {hulls,items,recipes};}
module.exports={build};
