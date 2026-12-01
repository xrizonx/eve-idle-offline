'use strict';
// Role-inspired offline hulls, not retail Dogma. One primary weapon family per hull.
function build(ships){const hulls={},items={},recipes={};
const rows=[
 ['Harbinger Navy Issue','Harbinger','laser',7,5,6,6,0,75,50,'tracking'],
 ['Prophecy Navy Issue','Prophecy','laser',6,4,7,5,0,125,50,'optimal'],
 ['Drake Navy Issue','Drake','missile',8,6,4,0,8,75,50,null],
 ['Ferox Navy Issue','Ferox','hybrid',7,6,4,6,0,25,25,'tracking'],
 ['Brutix Navy Issue','Brutix','hybrid',7,4,7,6,0,75,50,'tracking'],
 ['Myrmidon Navy Issue','Myrmidon','drone',5,5,6,5,0,250,100,null],
 ['Hurricane Fleet Issue','Hurricane','projectile',8,4,6,7,3,40,40,'falloff'],
 ['Cyclone Fleet Issue','Cyclone','missile',7,5,5,2,6,50,50,null],
 ['Armageddon Navy Issue','Armageddon','missile',7,4,7,5,5,375,125,null],
 ['Scorpion Navy Issue','Scorpion','missile',7,8,4,0,6,75,50,null],
 ['Dominix Navy Issue','Dominix','drone',6,6,7,6,0,375,125,null],
 ['Typhoon Fleet Issue','Typhoon','missile',8,5,7,6,6,200,125,null]];
for(const [name,base,family,high,medium,low,turrets,launchers,droneBay,bandwidth,attr] of rows){const h=structuredClone(ships[base]),large=h.shipClass==='Battleship',skill=h.faction+' '+h.shipClass,price=large?14500000:5200000,vol=large?50000:15000;
 for(const k of ['shield','armor','hull','cpu','grid','cargo','dps'])h[k]=Math.round(h[k]*1.20);
 for(const k of ['resistanceBonus','weaponAttributeBonus','repairBonus','ewarBonus','ecmBonus','reference','referenceSource','referenceStatus'])delete h[k];
 Object.assign(h,{price,insurance:Math.floor(price*.6),navy:true,hp:h.shield+h.armor+h.hull,slots:{high,medium,low,rig:1},hardpoints:{turrets,launchers},droneBay,bandwidth,requires:{...h.requires,[skill]:3},combatBonus:{skill,family,size:large?'large':'medium',perLevel:.10},referenceSource:'https://wiki.eveuniversity.org/'+name.replaceAll(' ','_'),referenceStatus:'Primary role adapted; secondary weapons, command bursts, energy warfare, web drones, exact application and retail numerical traits deferred.'});
 if(attr)h.weaponAttributeBonus={skill,attribute:attr,perLevel:.05};
 if(name==='Scorpion Navy Issue')h.resistanceBonus={skill,layer:'shield',perLevel:.04};
 if(name==='Dominix Navy Issue'||name==='Myrmidon Navy Issue')h.repairBonus={skill,layer:'armor',perLevel:.075};
 if(name==='Cyclone Fleet Issue')h.repairBonus={skill,layer:'shield',perLevel:.075};
 hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]=large?{Tritanium:400000,Pyerite:80000,Mexallon:20000}:{Tritanium:160000,Pyerite:32000,Mexallon:8000};}
 return {hulls,items,recipes};}
module.exports={build};
