'use strict';
// Custom offline Tech I escort logistics, using the existing support engine.
function build(){const hulls={},items={},recipes={};
for(const [name,faction,layer,shield,armor,hull,medium,low,amount,cost] of [
 ['Inquisitor','Amarr','armor',110,230,160,2,4,.12,.06],
 ['Bantam','Caldari','shield',230,105,150,4,2,.12,.06],
 ['Navitas','Gallente','armor',125,200,175,3,3,.12,.06],
 ['Burst','Minmatar','shield',200,130,150,3,3,.12,.06]]){
 const skill=faction+' Frigate',price=180000,vol=2500;
 hulls[name]={price,shield,armor,hull,hp:shield+armor+hull,cargo:300,dps:18,yield:10,role:'combat',requires:{[skill]:1},slots:{high:3,medium,low,rig:1},cpu:185,grid:105,hardpoints:{turrets:1,launchers:0},oreHold:0,insurance:Math.floor(price*.6),droneBay:5,bandwidth:5,faction,shipClass:'Frigate',technology:1,fleetSupportBonus:{skill,layer,amountPerLevel:amount,costReductionPerLevel:cost},referenceStatus:'Custom offline role bonus; local escort support in supported patrols and agent missions, not retail Dogma.'};
 items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:9000,Pyerite:1500,Mexallon:450};
}return {hulls,items,recipes};}
module.exports={build};
