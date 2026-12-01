'use strict';
// Role-inspired offline hulls; assault damage control and exact retail traits deferred.
function build(ships){const hulls={},items={},recipes={};const rows=[
 ['Vengeance','Retribution','missile',4,3,4,0,4,0,0,'armor'],
 ['Hawk','Harpy','missile',5,5,2,0,4,0,0,'shield'],
 ['Ishkur','Enyo','drone',4,3,4,3,0,50,25,null],
 ['Jaguar','Wolf','missile',4,5,3,0,3,10,10,'shield'],
 ['Oracle','Harbinger','laser',8,3,6,8,0,0,0,null],
 ['Naga','Ferox','hybrid',8,6,3,8,0,0,0,null],
 ['Talos','Brutix','hybrid',8,4,5,8,0,25,25,null],
 ['Tornado','Hurricane','projectile',8,5,4,8,0,0,0,null]];
for(const [name,base,family,high,medium,low,turrets,launchers,droneBay,bandwidth,repair] of rows){const h=structuredClone(ships[base]),attack=h.shipClass==='Battlecruiser',racial=h.faction+' '+(attack?'Battlecruiser':'Frigate'),price=attack?3700000:2550000,vol=attack?15000:2500;
 for(const k of ['resistanceBonus','weaponAttributeBonus','repairBonus','reference','referenceSource','referenceStatus'])delete h[k];
 Object.assign(h,{price,insurance:Math.floor(price*.6),slots:{high,medium,low,rig:1},hardpoints:{turrets,launchers},droneBay,bandwidth,requires:attack?{[racial]:1}:{[racial]:5,'Assault Frigates':1},combatBonus:{skill:racial,family,size:attack?'large':'small',perLevel:attack?.1:.12},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Role-inspired offline balance; specialist retail traits deferred.'});
 if(attack){h.largeTurrets=true;h.cpu=560;h.grid=1120;for(const k of ['shield','armor','hull'])h[k]=Math.round(h[k]*.78);h.dps=Math.round(h.dps*1.15);h.weaponAttributeBonus={skill:racial,attribute:family==='projectile'?'falloff':'optimal',perLevel:.05};}
 if(repair)h.repairBonus={skill:'Assault Frigates',layer:repair,perLevel:.075};
 h.hp=h.shield+h.armor+h.hull;hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]=attack?{Tritanium:115000,Pyerite:24000,Mexallon:6000}:{Tritanium:50000,Pyerite:10000,Mexallon:2500};}
return {hulls,items,recipes};}
module.exports={build};
