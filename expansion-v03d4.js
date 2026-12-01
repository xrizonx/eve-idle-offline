'use strict';
// Roles reviewed against EVE University Frigates/Cruisers; all numbers are offline balance.
// name, faction, class, high/mid/low, turret/launcher, shield/armor/hull, cpu/grid, base damage, cargo, bay/bandwidth, effect family/rate
const rows=[
 ['Kestrel','Caldari','Frigate',4,4,2,0,4,185,95,100,160,70,46,260,0,0,'missile',.05],
 ['Merlin','Caldari','Frigate',3,4,3,3,0,220,110,110,165,72,44,250,0,0,'hybrid',.05],
 ['Incursus','Gallente','Frigate',3,3,4,3,0,105,195,150,155,75,49,245,5,5,'hybrid',.05],
 ['Tristan','Gallente','Frigate',3,3,3,2,0,120,150,160,160,70,38,260,40,25,'drone',.10],
 ['Punisher','Amarr','Frigate',4,2,5,4,0,95,245,140,150,85,43,240,0,0,'laser',.05],
 ['Tormentor','Amarr','Frigate',3,3,4,3,0,100,180,130,155,75,48,250,20,10,'laser',.05],
 ['Rifter','Minmatar','Frigate',3,3,4,3,0,155,150,105,155,75,48,255,0,0,'projectile',.05],
 ['Breacher','Minmatar','Frigate',3,4,3,0,3,185,105,110,165,70,42,270,10,10,'missile',.05],
 ['Caracal','Caldari','Cruiser',5,5,4,0,5,620,330,300,335,250,175,950,10,10,'missile',.10],
 ['Moa','Caldari','Cruiser',5,5,4,5,0,660,360,350,340,260,180,900,15,15,'hybrid',.05],
 ['Thorax','Gallente','Cruiser',5,4,5,5,0,340,600,510,320,270,195,950,50,50,'hybrid',.05],
 ['Vexor','Gallente','Cruiser',4,4,5,4,0,360,590,520,310,245,145,1000,125,75,'drone',.10],
 ['Omen','Amarr','Cruiser',5,3,6,5,0,330,640,420,310,285,180,900,40,40,'laser',.05],
 ['Maller','Amarr','Cruiser',5,3,6,5,0,320,790,460,310,290,165,850,15,15,'laser',.05],
 ['Stabber','Minmatar','Cruiser',6,4,4,4,2,530,450,330,330,240,175,950,25,25,'projectile',.05],
 ['Rupture','Minmatar','Cruiser',5,4,5,4,1,500,570,360,320,260,190,950,30,30,'projectile',.05]
];
const skills={},books={},hulls={};
for(const f of ['Amarr','Caldari','Gallente','Minmatar']){const k=f+' Cruiser',book='Skillbook: '+k;skills[k]={category:'Ships',rank:5,description:'Unlocks '+f+' cruisers and scales their offline hull traits.',requires:{[f+' Destroyer']:3,'Spaceship Command':2},book};books[book]={price:180000,vol:.01,skillbook:k};}
for(const [name,faction,shipClass,high,medium,low,turrets,launchers,shield,armor,hull,cpu,grid,dps,cargo,droneBay,bandwidth,family,perLevel] of rows){const skill=faction+' '+shipClass,price=shipClass==='Frigate'?85000+Math.round((shield+armor+hull)*100):750000+Math.round((shield+armor+hull)*250);hulls[name]={price,cargo,hp:shield+armor+hull,dps,yield:10,role:'combat',requires:{[skill]:1},slots:{high,medium,low,rig:1},cpu,grid,shield,armor,hull,oreHold:0,insurance:Math.floor(price*.6),droneBay,bandwidth,faction,shipClass,technology:1,hardpoints:{turrets,launchers},combatBonus:{skill,family,perLevel},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Role reference; offline balance; unsupported retail traits deferred'};}
for(const [name,layer] of Object.entries({Merlin:'shield',Moa:'shield',Punisher:'armor',Maller:'armor'}))hulls[name].resistanceBonus={skill:hulls[name].combatBonus.skill,layer,perLevel:.04};
const modules={
 'Scan Rangefinding Array I':['medium',15,3,{'Astrometric Rangefinding':2},'scanStrength',.05],
 'Scan Pinpointing Array I':['medium',12,3,{'Astrometric Pinpointing':2},'scanDeviation',.05],
 'Scan Acquisition Array I':['medium',12,3,{'Astrometric Acquisition':2},'scanDuration',.05]
};
const items=Object.fromEntries(Object.keys(modules).map(k=>[k,{price:26000,vol:5}]));
const recipes=Object.fromEntries(Object.keys(modules).map(k=>[k,{Tritanium:350,Pyerite:60,Mexallon:20}]));
module.exports={skills,books,hulls,modules,items,recipes};
