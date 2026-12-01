'use strict';
// Exact-name candidates. Stats are offline balance, not SDE. Retail role sources: UniWiki individual hull pages and Turrets.
const hulls={},skills={},books={},modules={},items={},recipes={},ammo={},weaponSpecs={},tactical={},profiles={},weaponSkill={};
const factions=['Amarr','Caldari','Gallente','Minmatar'];
function skill(name,rank,requires,description,category='Combat'){const book='Skillbook: '+name;skills[name]={category,rank,requires,description,book};books[book]={price:rank*55000,vol:.01,skillbook:name};}
for(const f of factions)skill(f+' Battlecruiser',6,{[f+' Cruiser']:3,'Spaceship Command':3},'Unlocks '+f+' battlecruisers and scales their implemented hull traits.','Ships');
for(const [name,family] of [['Medium Energy Turret','laser'],['Medium Hybrid Turret','hybrid'],['Medium Projectile Turret','projectile']])skill(name,3,{Gunnery:3},'5% matching new medium '+family+' weapon contribution per level (offline adaptation).');
// name, faction, class, slots, hardpoints, shield/armor/hull, CPU/PG, base output, bay/bandwidth, role, rate
const rows=[
 ['Condor','Caldari','Frigate',4,4,2,0,3,140,85,85,155,65,39,0,0,'missile',.05],
 ['Atron','Gallente','Frigate',4,3,3,3,0,85,130,115,150,72,42,0,0,'hybrid',.05],
 ['Executioner','Amarr','Frigate',4,3,3,3,0,80,155,100,148,78,40,0,0,'laser',.05],
 ['Slasher','Minmatar','Frigate',4,4,2,3,0,120,100,95,155,65,40,0,0,'projectile',.05],
 ['Harbinger','Amarr','Battlecruiser',7,4,6,6,0,680,1370,950,470,540,275,75,50,'laser',.10],
 ['Prophecy','Amarr','Battlecruiser',5,4,7,4,4,620,1510,1050,460,510,230,225,75,'drone',.10],
 ['Drake','Caldari','Battlecruiser',7,6,4,0,6,1500,790,800,510,490,280,25,25,'missile',.05],
 ['Ferox','Caldari','Battlecruiser',7,6,4,6,0,1320,850,900,505,530,290,25,25,'hybrid',.05],
 ['Brutix','Gallente','Battlecruiser',7,4,6,6,0,800,1300,1150,470,550,320,75,50,'hybrid',.10],
 ['Myrmidon','Gallente','Battlecruiser',5,5,6,5,0,750,1280,1130,455,500,225,200,100,'drone',.10],
 ['Hurricane','Minmatar','Battlecruiser',7,4,6,6,3,1090,1100,800,470,520,300,40,40,'projectile',.05],
 ['Cyclone','Minmatar','Battlecruiser',7,5,5,2,5,1320,900,790,490,500,275,50,50,'missile',.05]
];
for(const [name,faction,shipClass,high,medium,low,turrets,launchers,shield,armor,hull,cpu,grid,dps,droneBay,bandwidth,family,perLevel] of rows){const bc=shipClass==='Battlecruiser',skill=faction+' '+shipClass,price=bc?2200000+Math.round((shield+armor+hull)*180):120000;hulls[name]={price,cargo:bc?1500:220,hp:shield+armor+hull,dps,yield:bc?20:9,role:'combat',requires:{[skill]:1},slots:{high,medium,low,rig:1},cpu,grid,shield,armor,hull,oreHold:0,insurance:Math.floor(price*.6),droneBay,bandwidth,faction,shipClass,technology:1,hardpoints:{turrets,launchers},combatBonus:{skill,family,perLevel,...(bc&&family!=='drone'?{size:'medium'}:{size:'small'})},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Role-reviewed, offline numerical balance; not exact retail traits. Command bursts, range, application and mobility traits deferred.'};}
for(const [name,layer] of Object.entries({Drake:'shield',Prophecy:'armor'}))hulls[name].resistanceBonus={skill:hulls[name].combatBonus.skill,layer,perLevel:.04};
// Supported secondary traits, applied only to the matching weapon family/size or active repair layer.
for(const [name,attribute,perLevel,reduce] of [['Atron','falloff',.10,false],['Slasher','tracking',.075,false],['Executioner','cap',.10,true],['Harbinger','cap',.10,true],['Ferox','optimal',.10,false]])hulls[name].weaponAttributeBonus={skill:hulls[name].combatBonus.skill,attribute,perLevel,reduce};
for(const [name,layer] of [['Brutix','armor'],['Myrmidon','armor'],['Cyclone','shield']])hulls[name].repairBonus={skill:hulls[name].combatBonus.skill,layer,perLevel:.075};
// Medium turrets retain the inherited five-second timing grid. These are distinct offline tactical variants.
const weapons=[
 ['Focused Medium Pulse Laser I','laser','Medium Energy Turret',26,54,.55,10,6,46,1,10],
 ['Heavy Beam Laser I','laser','Medium Energy Turret',36,85,.72,22,8,30,2,16],
 ['Heavy Ion Blaster I','hybrid','Medium Hybrid Turret',29,60,.66,6,8,55,1,8],
 ['200mm Railgun I','hybrid','Medium Hybrid Turret',31,68,.58,20,12,32,2,9],
 ['220mm Vulcan AutoCannon I','projectile','Medium Projectile Turret',25,55,.59,5,14,60,1,0],
 ['650mm Artillery Cannon I','projectile','Medium Projectile Turret',32,80,.75,18,16,26,2,0]
];
const damageProfiles={laser:[.6,.4,0,0],hybrid:[0,.4,.6,0],projectile:[0,0,.4,.6]};
for(const [name,family,skill,cpu,grid,damage,optimal,falloff,tracking,cycle,cap] of weapons){modules[name]=['high',cpu,grid,{[skill]:1},'dps',damage];items[name]={price:65000+grid*500,vol:10};recipes[name]={Tritanium:2200+grid*10,Pyerite:400,Mexallon:100};weaponSpecs[name]={family,size:'medium',capacity:family==='laser'?1:family==='hybrid'?12:16,reload:family==='laser'?5000:10000};tactical[name]={kind:'turret',optimal,falloff,tracking,cycle,cap};profiles[name]=damageProfiles[family];weaponSkill[name]=skill;}
for(const [name,family,reusable,range,damage,profile] of [['Multifrequency M','laser',true,.75,1.15,[.6,.4,0,0]],['Standard M','laser',true,1,1,[.6,.4,0,0]],['Antimatter Charge M','hybrid',false,.7,1.2,[0,.4,.6,0]],['Lead Charge M','hybrid',false,1.2,.85,[0,.4,.6,0]],['EMP M','projectile',false,.8,1.1,[.6,0,.2,.2]],['Fusion M','projectile',false,.8,1.1,[0,0,.2,.8]]]){ammo[name]={family,size:'medium',reusable,price:reusable?3200:28,vol:reusable?.2:.025,range,damage,profile};items[name]={price:ammo[name].price,vol:ammo[name].vol};recipes[name]=reusable?{Tritanium:40,Mexallon:10}:{Tritanium:2};}
module.exports={hulls,skills,books,modules,items,recipes,ammo,weaponSpecs,tactical,profiles,weaponSkill};
