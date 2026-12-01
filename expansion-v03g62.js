'use strict';
// Role-inspired navy hulls and equipment; offline numerical balance, not retail Dogma.
function build(ships){const hulls={},items={},recipes={},modules={};
const rows=[
 ['Dragoon Navy Issue','Dragoon','drone',5,3,4,3,3,75,25],
 ['Corax Navy Issue','Corax','missile',6,5,2,0,6,0,0],
 ['Algos Navy Issue','Algos','drone',5,3,4,4,0,100,35],
 ['Talwar Fleet Issue','Talwar','missile',6,4,3,0,5,0,0],
 ['Augoror Navy Issue','Maller','laser',5,3,7,3,0,15,15],
 ['Osprey Navy Issue','Caracal','missile',5,6,3,0,5,25,25],
 ['Exequror Navy Issue','Thorax','hybrid',5,4,6,4,0,25,25],
 ['Scythe Fleet Issue','Stabber','projectile',5,5,5,4,4,25,25]];
for(const [name,base,family,high,medium,low,turrets,launchers,droneBay,bandwidth] of rows){const h=structuredClone(ships[base]),small=h.shipClass==='Destroyer',skill=h.faction+' '+h.shipClass,price=small?1250000:3400000,vol=small?5000:10000;
 for(const k of ['shield','armor','hull','cpu','grid','cargo','dps'])h[k]=Math.round(h[k]*1.22);
 if(name==='Augoror Navy Issue')h.armor=Math.round(h.armor*1.25);
 delete h.resistanceBonus;delete h.reference;delete h.weaponAttributeBonus;
 Object.assign(h,{price,insurance:Math.floor(price*.6),navy:true,hp:h.shield+h.armor+h.hull,slots:{high,medium,low,rig:1},hardpoints:{turrets,launchers},droneBay,bandwidth,requires:{[skill]:3},combatBonus:{skill,family,size:small?'small':'medium',perLevel:.10},referenceSource:'https://wiki.eveuniversity.org/'+name.replaceAll(' ','_'),referenceStatus:'Role-inspired offline balance; secondary retail bonuses, rate of fire, damage-type specialization and dual-weapon bonuses not reproduced.'});
 if(name==='Talwar Fleet Issue')h.repairBonus={skill,layer:'shield',perLevel:.075};
 if(name==='Exequror Navy Issue')h.weaponAttributeBonus={skill,attribute:'falloff',perLevel:.05};
 hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]=small?{Tritanium:48000,Pyerite:10000,Mexallon:2600}:{Tritanium:110000,Pyerite:22000,Mexallon:5500};}
// Existing effect keys intentionally used so fitting, persistence and simulation share one path.
for(const [name,slot,cpu,grid,req,effect,amount,price,tech] of [
 ['1600mm Steel Plates I','low',36,95,{'Hull Plating':2},'armor',.82,84000,1],
 ['1600mm Steel Plates II','low',42,110,{'Hull Plating':3},'armor',.97,252000,2],
 ['100MN Afterburner I','medium',38,125,{Navigation:3},'travel',.32,95000,1],
 ['100MN Afterburner II','medium',44,145,{Navigation:4},'travel',.38,285000,2],
 ['Cap Recharger I','medium',12,1,{'Energy Grid Upgrades':1},'recharge',.20,55000,1],
 ['Expanded Cargohold I','low',15,10,{'Ore Handling':1},'cargo',.50,26000,1],
 ['Multispectrum Coating I','low',8,5,{'Resistance Training':1},'armorResist',.18,27000,1],
 ['Multispectrum Coating II','low',10,6,{'Resistance Training':2},'armorResist',.22,81000,2]]){
 modules[name]=[slot,cpu,grid,req,effect,amount];items[name]={price,vol:5,offlineBlueprint:true,tradeProfile:'fitting-equipment',marketDepth:tech===2?12:20,technology:tech};recipes[name]={Tritanium:Math.ceil(price/30),Pyerite:Math.ceil(price/150)};}
 return {hulls,items,recipes,modules};}
module.exports={build};
