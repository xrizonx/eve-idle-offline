'use strict';
// Navy scouts and combat destroyers. Values are independently balanced for EvE-Idle.
function build(SHIPS){const hulls={},items={},recipes={};
const rows=[
 ['Magnate Navy Issue','Magnate','laser',2,1,0],
 ['Heron Navy Issue','Heron','missile',0,2,0],
 ['Imicus Navy Issue','Imicus','drone',1,0,0],
 ['Probe Fleet Issue','Probe','projectile',2,0,0],
 ['Coercer Navy Issue','Coercer','laser',7,0,1],
 ['Cormorant Navy Issue','Cormorant','hybrid',6,0,1],
 ['Catalyst Navy Issue','Catalyst','hybrid',7,0,1],
 ['Thrasher Fleet Issue','Thrasher','projectile',6,1,1]];
for(const [name,base,family,turrets,launchers,destroyer] of rows){
 const h=structuredClone(SHIPS[base]),skill=h.faction+' '+(destroyer?'Destroyer':'Frigate'),price=destroyer?1250000:850000,vol=destroyer?5000:2500;
 delete h.reference;h.referenceSource='https://wiki.eveuniversity.org/'+name.replaceAll(' ','_');h.referenceStatus='Role-inspired custom offline balance; advanced retail traits deferred.';
 Object.assign(h,{price,insurance:Math.floor(price*.6),navy:true,requires:{[skill]:3},hardpoints:{turrets,launchers},combatBonus:{skill,family,perLevel:family==='drone'?.10:.10,size:'small'}});
 for(const k of ['shield','armor','hull','cpu','grid','cargo','dps'])h[k]=Math.round(h[k]*(destroyer?1.22:1.35));h.hp=h.shield+h.armor+h.hull;
 if(destroyer){h.slots.high--;h.slots[['Coercer','Thrasher'].includes(base)?'low':'medium']++;if(base==='Cormorant')h.repairBonus={skill,layer:'shield',perLevel:.075};if(base==='Catalyst')h.repairBonus={skill,layer:'armor',perLevel:.075};if(base==='Coercer')h.armor=Math.round(h.armor*1.2);h.hp=h.shield+h.armor+h.hull;}
 else {h.shipClass='Exploration frigate';h.explorationBonus={skill,scanPerLevel:.075,virus:5};if(base==='Imicus'){h.droneBay=50;h.bandwidth=20;}}
 hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:destroyer?48000:32000,Pyerite:destroyer?10000:6500,Mexallon:destroyer?2600:1600};
}return {hulls,items,recipes};}
module.exports={build};
