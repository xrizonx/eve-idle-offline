'use strict';
// EVE University references, reviewed 2026-11-28. Reference attributes are not effective offline statistics.
const rows=[
 ['Heron','Caldari',260,24,245,3,5,2,2,2,400,200,200,340,3.57,1150000,40,37.5,430,12,35,15,[50,45,25,10]],
 ['Magnate','Amarr',230,26,325,3,3,4,2,2,250,350,250,350,3.8,1072000,39,34,445,10,40,15,[50,35,25,20]],
 ['Imicus','Gallente',250,21,270,3,4,3,1,0,275,325,275,330,4.15,997000,41,35,450,11,40,20,[50,35,35,10]],
 ['Probe','Minmatar',240,25,235,3,4,3,2,2,300,300,225,360,3.58,1123000,38,32.5,465,9,35,15,[60,35,25,10]]
];
const hulls=Object.fromEntries(rows.map(([name,faction,cpu,grid,capacitor,high,medium,low,turrets,launchers,shield,armor,hull,velocity,inertia,mass,signature,targetRange,scanResolution,sensorStrength,droneBay,bandwidth,armorResists])=>{
 const skill=faction+' Frigate',baseShield=Math.round(shield*.4),baseArmor=Math.round(armor*.4),baseHull=Math.round(hull*.4);
 return [name,{price:180000,cargo:400,hp:baseShield+baseArmor+baseHull,dps:23,yield:8,role:'combat',requires:{'Spaceship Command':1,[skill]:1},slots:{high,medium,low,rig:1},cpu,grid:Math.max(65,grid*3),shield:baseShield,armor:baseArmor,hull:baseHull,oreHold:0,insurance:108000,droneBay,bandwidth,faction,shipClass:'Exploration frigate',technology:1,explorationBonus:{skill,scanPerLevel:.075,virus:5},reference:{source:'https://wiki.eveuniversity.org/'+name,techLevel:1,cpu,grid,capacitor,slots:{high,medium,low,rig:3},turrets,launchers,calibration:400,shield,armor,hull,velocity,inertia,mass,signature,targetRange,scanResolution,sensorStrength,droneBay,bandwidth,cargo:400,warpSpeed:5,maxTargets:4,shieldResists:[0,20,40,50],armorResists,traits:['7.5% probe strength per racial frigate level','+5 analyzer virus strength','5% salvager duration reduction per level (reference only; not implemented)']}}];
}));
const skills={};for(const [,faction] of rows)skills[faction+' Frigate']={category:'Ships',rank:2,description:'Unlocks the racial exploration frigate; 7.5% probe strength per level on that hull.',requires:{'Spaceship Command':1}};
Object.assign(skills,{
 'Astrometric Rangefinding':{category:'Scanning',rank:8,description:'5% probe scan strength per level',requires:{Astrometrics:3}},
 'Astrometric Acquisition':{category:'Scanning',rank:5,description:'5% shorter probe scan duration per level',requires:{Astrometrics:3}},
 'Astrometric Pinpointing':{category:'Scanning',rank:5,description:'5% finer partial location estimates per level',requires:{Astrometrics:3}},
 'Hacking':{category:'Scanning',rank:3,description:'10 extra virus coherence per level in data sites',requires:{Exploration:1}},
 'Archaeology':{category:'Scanning',rank:3,description:'10 extra virus coherence per level in relic sites',requires:{Exploration:1}}
});
function bonus(s){const name=s.shipTypes?.[s.ship]||s.ship;const b=require('./game').SHIPS[name]?.explorationBonus;return b?{scan:b.coreOnly&&s.exploration?.probeType==='combat'?0:(b.fixedScan||0)+(b.scanPerLevel||0)*(s.skills[b.skill]||0),virus:b.virus}:{scan:0,virus:0};}
module.exports={hulls,skills,bonus};
