'use strict';
// Racial battleship training and ECM specialists; custom offline balance.
const factions=['Amarr','Caldari','Gallente','Minmatar'];
const skills=Object.fromEntries(factions.map(f=>[f+' Battleship',{category:'Ships',rank:5,description:'Qualifies pilots for '+f+' battleships; scales new hull-specific traits where listed.',requires:{Battleships:1,'Spaceship Command':4,[f+' Battlecruiser']:3}}]));
function build(){const hulls={},items={},recipes={};
for(const [name,cls,skill,price,shield,armor,hull,cargo,dps,high,medium,low,cpu,grid,turrets,launchers,droneBay,bandwidth,vol] of [
 ['Griffin','Frigate','Caldari Frigate',150000,180,95,100,300,22,2,5,2,180,100,0,2,10,10,2500],
 ['Blackbird','Cruiser','Caldari Cruiser',850000,750,400,420,850,95,4,6,3,330,310,3,3,10,10,10000],
 ['Scorpion','Battleship','Caldari Battleship',7800000,2900,2300,2200,1800,240,6,8,5,650,950,4,4,75,50,50000]]){
 hulls[name]={price,shield,armor,hull,hp:shield+armor+hull,cargo,dps,yield:10,role:'combat',requires:{[skill]:1},slots:{high,medium,low,rig:1},cpu,grid,hardpoints:{turrets,launchers},oreHold:0,insurance:Math.floor(price*.6),droneBay,bandwidth,faction:'Caldari',shipClass:cls,technology:1,ewarBonus:{skill,type:'ecm',perLevel:.15,...(name==='Griffin'?{costReduction:.10}:{rangePerLevel:name==='Blackbird'?.125:.25})},referenceStatus:'Custom offline ECM strength bonus in advanced agent encounters; not retail Dogma.'};
 items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(price/20),Pyerite:Math.ceil(price/120),Mexallon:Math.ceil(price/400)};
}return {hulls,items,recipes};}
function requirements(hulls){const previous={};for(const [name,h] of Object.entries(hulls)){if(h.shipClass!=='Battleship'||!h.requires.Battleships)continue;previous[name]={...h.requires};for(const f of factions)if(h.requires[f+' Cruiser'])h.requires[f+' Battleship']=h.requires.Battleships;}return previous;}
function ecmModifiers(s){const h=require('./game').SHIPS[s.shipTypes?.[s.ship]||s.ship],b=h?.ewarBonus,l=b?.type==='ecm'?(s.skills[b.skill]||0):0;return {strength:1+(b?.perLevel||0)*l,range:1+(b?.rangePerLevel||0)*l,cost:1-(b?.costReduction||0)*l};}
function ecmFactor(s){return ecmModifiers(s).strength;}
module.exports={skills,build,requirements,ecmFactor,ecmModifiers};
