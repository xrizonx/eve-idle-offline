'use strict';
// Offline command hulls: own mining wing only; no invented NPC fleet production.
const traits=Object.freeze({Porpoise:{base:1.5,perLevel:.1},Orca:{base:1,perLevel:.15}});
function factor(s){const t=traits[s.shipTypes?.[s.ship]||s.ship];return t?t.base+t.perLevel*(s.skills['Industrial Ships']||0):1;}
function build(){const hulls={},items={},recipes={};for(const [name,price,cargo,hold,bay,shield,armor,structure,high,medium,low,vol,level] of [
 ['Porpoise',4200000,500,50000,125,3200,2500,4000,4,4,2,50000,3],['Orca',14000000,30000,150000,200,9500,7500,12000,6,5,2,500000,5]]){
 hulls[name]={faction:'ORE',shipClass:'Industrial Command Ship',technology:1,role:'mine',requires:{'Industrial Ships':level,'Mining Drone Operation':3},slots:{high,medium,low,rig:1},hardpoints:{turrets:0,launchers:0},droneMiningOnly:true,miningDroneBonus:traits[name],resourceHoldSkill:{skill:'Industrial Ships',perLevel:.05},cpu:name==='Orca'?600:420,grid:name==='Orca'?900:500,shield,armor,hull:structure,hp:shield+armor+structure,cargo,oreHold:hold,dps:0,yield:0,droneBay:bay,bandwidth:50,price,insurance:Math.floor(price*.6),referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Offline command hull with physical mining drone throughput and resource hold. Uses existing Industrial Ships skill. Fleet bursts, industrial cores, compression in space, fleet hangar and maintenance bay deferred.'};
 items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(price/25),Pyerite:Math.ceil(price/140),Mexallon:Math.ceil(price/650)};
 }return {hulls,items,recipes};}
module.exports={build,factor};
