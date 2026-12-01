'use strict';
// Offline role-inspired EWAR ships. Numerical stats and recipes are custom.
function build(){const hulls={},items={},recipes={};
for(const [name,faction,cls,type,shield,armor,hull,high,medium,low,turrets,launchers,droneBay,bandwidth] of [
 ['Crucifier','Amarr','Frigate','tracking',100,180,120,2,4,3,2,0,15,10],
 ['Arbitrator','Amarr','Cruiser','tracking',480,850,600,4,4,5,2,2,150,50],
 ['Maulus','Gallente','Frigate','damp',110,160,140,2,4,3,2,0,20,20],
 ['Celestis','Gallente','Cruiser','damp',550,700,750,3,5,5,3,0,50,50],
 ['Vigil','Minmatar','Frigate','paint',160,120,110,2,5,2,2,2,5,5],
 ['Bellicose','Minmatar','Cruiser','paint',850,550,530,4,5,4,0,4,40,40]]){
 const frig=cls==='Frigate',skill=faction+' '+cls,price=frig?150000:850000,vol=frig?2500:10000;
 hulls[name]={price,shield,armor,hull,hp:shield+armor+hull,cargo:frig?300:850,dps:frig?22:95,yield:10,role:'combat',requires:{[skill]:1},slots:{high,medium,low,rig:1},cpu:frig?180:330,grid:frig?100:310,hardpoints:{turrets,launchers},oreHold:0,insurance:Math.floor(price*.6),droneBay,bandwidth,faction,shipClass:cls,technology:1,ewarBonus:{skill,type,perLevel:.075,rangePerLevel:.075},...(name==='Arbitrator'?{combatBonus:{skill,family:'drone',perLevel:.1}}:{}),referenceStatus:'Custom offline role bonus in advanced agent encounters; not retail Dogma.'};
 items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(price/20),Pyerite:Math.ceil(price/120),Mexallon:Math.ceil(price/400)};
}return {hulls,items,recipes};}
function bonus(s,type){const h=require('./game').SHIPS[s.shipTypes?.[s.ship]||s.ship];return [h?.ewarBonus,h?.ewarSecondary].find(b=>b&&(b.type===type||(b.type==='tracking'&&type==='guidance')||(b.type==='disrupt'&&type==='scram')))||null;}
function modifiers(s,type){const b=bonus(s,type),l=b?(s.skills[b.skill]||0):0;const i=require("./expansion-v03g66").mobility(s),t=["scram","disrupt","web"].includes(type),point=["scram","disrupt"].includes(type);return {strength:(b?.strengthFactor||1)*(1+(b?.perLevel||0)*l),range:(b?.rangeFactor||1)*(1+(b?.rangePerLevel||0)*l)*(point?i.tackleRange:1),cost:(1-(b?.costReduction||0)*l)*(t?i.tackleCost:1)};}
function effect(s,type,base){return base*modifiers(s,type).strength;}
function validStrength(s,type,base,actual){const b=bonus(s,type);if(!b||type==='ecm')return actual===base;for(let l=0;l<=(s.skills[b.skill]||0);l++)if(actual===base*(b.strengthFactor||1)*(1+b.perLevel*l))return true;return false;}
module.exports={build,modifiers,effect,validStrength};
