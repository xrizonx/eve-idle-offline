'use strict';
// Navy EWAR frigates with custom offline statistics. ECM drone specialist is deferred.
function build(ships){const hulls={},items={},recipes={};for(const [name,base,weapon,ewar,shield,armor,hull,high,medium,low,turrets,launchers,bay,bw] of [
 ['Crucifier Navy Issue','Crucifier','laser',{type:'tracking',perLevel:.10,rangeFactor:.65},330,560,410,3,4,3,2,0,20,10],
 ['Maulus Navy Issue','Maulus',null,{type:'scram',perLevel:0,strengthFactor:2,rangePerLevel:.10},400,625,575,3,3,4,3,0,50,25],
 ['Vigil Fleet Issue','Vigil','missile',{type:'web',perLevel:0,rangeFactor:1.5},420,340,390,3,4,3,1,2,15,15]]){
 const h=structuredClone(ships[base]),skill=h.faction+' Frigate',price=850000,vol=2500;
 Object.assign(h,{price,insurance:510000,navy:true,shield,armor,hull,hp:shield+armor+hull,cargo:350,cpu:210,grid:145,dps:32,slots:{high,medium,low,rig:1},hardpoints:{turrets,launchers},droneBay:bay,bandwidth:bw,requires:{[skill]:3},ewarBonus:{skill,...ewar},referenceStatus:'Role-inspired offline hull; retail drone/application and spatial civilian tackle mechanics deferred.'});
 if(weapon)h.combatBonus={skill,family:weapon,perLevel:.10,size:'small'};
 hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:32000,Pyerite:6500,Mexallon:1600};
 }return {hulls,items,recipes};}
module.exports={build};
