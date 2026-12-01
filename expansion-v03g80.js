'use strict';
// Expedition frigates: offline role adaptations, no claim of cloak or fleet parity.
function build(ships){const hulls={},items={},recipes={};for(const [name,price,hold,cargo,limit,droneBay,bandwidth,base,roleFactor,iceFactor,gasFactor] of [
 ['Prospect',2200000,12500,150,2,0,0,36,1.35,1,1.5],
 ['Endurance',2400000,19000,200,1,30,15,48,2,.5,1]]){
 const h={...structuredClone(ships['Venture Consortium Issue']),price,insurance:Math.floor(price*.6),oreHold:hold,cargo,shipClass:'Expedition Frigate',technology:2,requires:{'Mining Frigate':5,Astrogeology:3},slots:{high:3,medium:4,low:3,rig:1},hardpoints:{turrets:limit,launchers:0},miningLaserLimit:limit,iceLaserLimit:limit,iceLaserCapable:true,iceCycleFactor:iceFactor,gasYieldFactor:gasFactor,defaultGasResourceHold:name==='Prospect',cpu:290,grid:110,shield:800,armor:600,hull:600,hp:2000,droneBay,bandwidth,yield:base,miningLaserBonus:{skill:'Mining Frigate',perLevel:.05,roleFactor},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Offline ore, gas and ice role adaptation; cloak and retail Expedition Frigates skill deferred.'};hulls[name]=h;items[name]={price,vol:2500,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol:2500,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(price/25),Pyerite:Math.ceil(price/140),Mexallon:Math.ceil(price/650)};
 }return {hulls,items,recipes};}
module.exports={build};
