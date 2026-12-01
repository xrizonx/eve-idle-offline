'use strict';
// Starter hull and Tech I transport adaptations. Legacy Corvette and recovery remain unchanged.
function build(ships){const hulls={},items={},recipes={};function add(name,h,price,vol,recipe){Object.assign(h,{price,insurance:Math.floor(price*.6),hp:h.shield+h.armor+h.hull,referenceSource:'https://wiki.eveuniversity.org/'+name.replaceAll(' ','_')});hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]=recipe;}
for(const [name,faction,shield,armor,hull,family,droneBay] of [['Impairor','Amarr',35,55,40,'laser',5],['Ibis','Caldari',55,35,40,'hybrid',5],['Velator','Gallente',35,45,50,'hybrid',10],['Reaper','Minmatar',45,40,45,'projectile',5]]){
 const h={...structuredClone(ships.Corvette),faction,shipClass:'Corvette',technology:1,preferredWeaponFamily:family,shield,armor,hull,requires:{},hardpoints:{turrets:2,launchers:name==='Ibis'||name==='Reaper'?1:0},droneBay,bandwidth:droneBay,dps:14,referenceStatus:'Offline starter hull; inexpensive market acquisition, not the retail free corvette grant. Legacy free recovery Corvette retained.'};if(name==='Velator')h.droneDamageFactor=1.2;
 add(name,h,20000,500,{Tritanium:900,Pyerite:140,Mexallon:30});}
for(const [name,base,cargo,travel,hold] of [['Sigil','Bestower',3300,1/1.3,0],['Tayra','Badger',5500,1,0],['Nereus','Bestower',3500,1/1.3,0],['Iteron Mark V','Bestower',5800,1,0],['Mammoth','Wreathe',5300,1,0],['Hoarder','Wreathe',600,1,10000]]){
 const h=structuredClone(ships[base]),faction=['Nereus','Iteron Mark V'].includes(name)?'Gallente':h.faction,skill=faction+' Hauler';Object.assign(h,{faction,cargo,oreHold:hold,requires:{[skill]:1},haulingBonus:{skill,cargo:hold?0:.05,hold:hold?.1:0,travel},referenceStatus:'Offline gate transport; cargo and gate speed role adaptation.'});if(hold){h.specialHold='ammunition';h.referenceStatus='Offline ammunition-only specialized hold. Gas hold and retail fitting traits deferred.';}
 add(name,h,hold?800000:650000,20000,{Tritanium:hold?38000:32000,Pyerite:hold?8000:6500,Mexallon:hold?2000:1600});}
 return {hulls,items,recipes};}
module.exports={build};
