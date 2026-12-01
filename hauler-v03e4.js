'use strict';
// Cargo and role traits based on UniWiki Haulers and individual ship pages. Numeric hull balance is offline.
const skills={},books={},hulls={};
for(const [name,faction,shield,armor,hull,cargo,oreHold,medium,low,fast] of [
 ['Bestower','Amarr',450,850,940,4800,0,3,6,false],['Badger','Caldari',1440,750,2060,3900,0,6,4,true],['Wreathe','Minmatar',1140,1000,2250,2900,0,5,5,true],['Miasmos','Gallente',900,900,1500,550,10000,4,4,false]
]){const skill=faction+' Hauler',book='Skillbook: '+skill;skills[skill]={category:'Ships',rank:4,requires:{'Spaceship Command':1},description:'Unlocks '+name+' and increases supported '+(oreHold?'mining hold':'cargo')+' capacity per level.',book};books[book]={price:160000,vol:.01,skillbook:skill};const price=650000;hulls[name]={price,cargo,oreHold,hp:shield+armor+hull,shield,armor,hull,dps:10,yield:8,role:'transport',requires:{[skill]:1},slots:{high:2,medium,low,rig:1},cpu:250,grid:150,insurance:390000,droneBay:0,bandwidth:0,faction,shipClass:'Hauler',technology:1,hardpoints:{turrets:0,launchers:1},haulingBonus:{skill,cargo:oreHold?0:.05,hold:oreHold?.1:0,travel:fast?1/1.3:1},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Retail-inspired cargo and speed traits; fast warp role converted to shorter modeled gate travel. Offline hull prices, fitting and hold capacity. Mining hold supports inherited raw ores only.'};}
const level=(s,b)=>s.skills[b.haulingBonus?.skill]||0;
function cargoFactor(s,b){return 1+(b.haulingBonus?.cargo||0)*level(s,b);}
function holdFactor(s,b){return 1+(b.haulingBonus?.hold||0)*level(s,b);}
function travelFactor(s,b){return b.haulingBonus?.travel||1;}
module.exports={skills,books,hulls,cargoFactor,holdFactor,travelFactor};
