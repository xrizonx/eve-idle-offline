'use strict';
// Independent balance values, not extracted from EVE Idle.
const skills={};
function group(category,rows){for(const [name,rank,description,requires={}] of rows)skills[name]={category,rank,description,requires};}
group('Core',[['Mining',1,'5% mining yield per level'],['Gunnery',1,'8% damage per level'],['Engineering',1,'8% durability per level'],['Industry',1,'5% manufacturing speed per level'],['Trade',1,'2% better market spread per level'],['Navigation',1,'8% shorter travel per level'],['Exploration',1,'10% relic yield per level'],['Salvaging',1,'15% salvage yield per level']]);
group('Ships',[['Electronic Attack Ships',4,'Specialist frigate electronic warfare',{'Spaceship Command':3,'Electronic Warfare':4,'Targeting':4}],['Recon Ships',6,'Specialist cruiser electronic warfare',{'Spaceship Command':5,'Electronic Warfare':4,'Targeting':4}],['Logistics Frigates',4,'Specialist local escort repair operation',{'Spaceship Command':3,'Targeting':4,'Energy Storage':4}],['Transport Ships',6,'Specialized Tech II gate transport operation',{'Industrial Ships':5,'Spaceship Command':3}],['Upwell Hauler',4,'Upwell transport operation and hold capacity',{'Spaceship Command':1}]]);
group('Ships',['Amarr','Caldari','Gallente','Minmatar','Upwell'].map(f=>[f+' Freighter',10,'Gate freighter operation and capacity',{'Freighters':1,'Spaceship Command':5,...(f==='Upwell'?{'Industrial Ships':5}:{[f+' Hauler']:5})}]));
group('Ships',[['Spaceship Command',1,'Basic hull unlocks'],['Destroyers',2,'Destroyer unlock',{'Spaceship Command':2}],['Cruisers',3,'Cruiser unlock',{'Spaceship Command':3}],['Battlecruisers',4,'Battlecruiser unlock',{Cruisers:2}],['Battleships',5,'Battleship unlock',{Battlecruisers:2}],['Advanced Hulls',5,'Specialist hull unlock',{Cruisers:3}],['Heavy Assault Cruisers',6,'Specialist heavy assault cruiser operation',{'Spaceship Command':5,'Weapon Upgrades':5,'Engineering':4}],['Interceptors',4,'Interceptor operation, tactical speed and reduced MWD signature bloom',{'Spaceship Command':3,Navigation:5}],['Assault Frigates',4,'Specialist assault frigate operation and matching active repairs',{'Spaceship Command':3,'Engineering':3}],['Mining Barges',3,'Barge unlock',{Mining:2}],['Exhumers',5,'Exhumer unlock',{'Mining Barges':3}],['Industrial Ships',2,'Hauler unlock',{'Spaceship Command':1}],['Freighters',5,'Freighter unlock',{'Industrial Ships':4}],['Capital Ships',8,'Capital hull access and travel efficiency',{Battleships:4}]]);
group('Mining',[['Mining Upgrades',2,'3% mining yield per level',{Mining:2}],['Ore Handling',2,'5% cargo capacity per level',{Mining:1}],['Deep Core Mining',4,'4% mining yield per level',{Mining:3}]]);
group('Combat',[['Missiles',2,'2% damage per level',{Gunnery:1}],['Drones',2,'2% damage per level',{Gunnery:1}],['Weapon Upgrades',2,'3% damage per level',{Gunnery:2}],['Shield Operation',2,'3% durability per level',{Engineering:1}],['Armor Repair',2,'4% active repair amount per level',{Engineering:1}],['Targeting',1,'2% damage per level'],['Electronic Warfare',3,'2% incoming damage reduction per level',{Targeting:2}],['Resistance Training',3,'2% incoming damage reduction per level',{Engineering:2}],['Capacitor Systems',2,'3% grid capacity per level',{Engineering:1}],['CPU Management',1,'5% fitting CPU per level'],['Power Grid Management',1,'5% fitting grid per level']]);
group('Industry',[['Refining',2,'10% refining yield per level',{Industry:1}],['Material Efficiency',3,'3% lower material cost per level',{Industry:2}],['Production Management',3,'3% faster jobs per level',{Industry:2}],['Science',1,'Unlock advanced manufacturing'],['Research',3,'2% faster jobs per level',{Science:2}]]);
group('Support',[['Warp Drive',2,'4% faster travel per level',{Navigation:2}],['Broker Relations',2,'1% better market spread per level',{Trade:2}],['Contract Negotiation',2,'5% mission rewards per level',{Trade:1}],['Astrometrics',2,'5% relic yield per level',{Exploration:1}],['Salvage Recovery',2,'5% salvage yield per level',{Salvaging:1}],['Corporation Management',3,'Level II unlocks Fleet Command training'],['Fleet Command',4,'2% shorter shared fleet mining cycles per leader level',{'Corporation Management':2}]]);
group('Engineering',[['Shield Management',2,'4% shield capacity per level',{Engineering:1}],['Hull Plating',2,'4% armor capacity per level',{Engineering:1}],['Energy Storage',2,'5% capacitor capacity per level',{Engineering:1}],['Energy Recharge',2,'5% capacitor recharge per level',{Engineering:1}],['Shield Recharge',2,'5% shield recharge per level',{Engineering:1}],['Energy Weapons',2,'5% less energy weapon capacitor cost per level',{Gunnery:1}],['Repair Efficiency',2,'5% less repair capacitor cost per level',{'Armor Repair':1}]]);
group('Combat',[['Drone Interfacing',3,'10% drone combat damage per level',{Drones:2}],['Drone Durability',2,'8% less drone damage taken per level',{Drones:1}]]);
group('Mining',[['Mining Drone Operation',2,'10% drone mining yield per level',{Drones:1,Mining:1}]]);
group('Industry',[['Mass Production',2,'One extra industry slot per level',{Industry:2}],['Advanced Mass Production',4,'One extra industry slot per level',{'Mass Production':4}]]);
group('Social',[['Social',1,'5% more positive agent standing per level'],['Connections',2,'4% improvement to positive standing per level',{Social:1}],['Diplomacy',2,'4% improvement to negative standing per level',{Social:1}]]);
const extraShips={Exhumer:[1800000,6500,850,35,240,'mine','Exhumers',1],Battlecruiser:[1200000,1200,1900,250,25,'combat','Battlecruisers',1],'Assault Frigate':[350000,300,520,85,10,'combat','Advanced Hulls',1],'Heavy Assault Cruiser':[2400000,1100,2000,330,20,'combat','Advanced Hulls',2],'Strategic Cruiser':[4500000,1400,2900,450,25,'combat','Advanced Hulls',3],'Command Ship':[3800000,1400,3300,420,25,'combat','Advanced Hulls',3],'Logistics Ship':[1900000,1000,1900,95,15,'combat','Advanced Hulls',1],Freighter:[12000000,60000,3000,15,5,'transport','Freighters',1],'Industrial Command Ship':[3500000,12000,2300,50,180,'mine','Industrial Ships',3]};
// Additional independently balanced subcapital roles, no fleet-only promises.
Object.assign(extraShips,{
 'Scout Frigate':[90000,350,200,38,8,'combat','Spaceship Command',1],
 'Patrol Frigate':[125000,260,330,45,10,'combat','Spaceship Command',2],
 'Interceptor':[520000,220,400,110,8,'combat','Advanced Hulls',2],
 'Heavy Destroyer':[330000,500,680,105,12,'combat','Destroyers',3],
 'Drone Cruiser':[900000,1000,1250,105,15,'combat','Cruisers',2],
 'Armored Cruiser':[1100000,900,1700,170,15,'combat','Cruisers',3],
 'Strike Battlecruiser':[1650000,1000,1700,310,18,'combat','Battlecruisers',2],
 'Siege Battleship':[3600000,2200,3600,420,30,'combat','Battleships',3],
 'Prospector':[140000,1000,220,12,55,'mine','Mining',2],
 'Deep Core Barge':[760000,4000,550,18,155,'mine','Mining Barges',2],
 'Heavy Exhumer':[2800000,8500,1150,40,310,'mine','Exhumers',3],
 'Fast Transport':[680000,8500,450,22,8,'transport','Industrial Ships',2],
 'Armored Transport':[1100000,13000,1300,30,8,'transport','Industrial Ships',3]
});
const modules={ 'Mining Laser II':['high',20,12,{Mining:1},'yield',.5], 'Pulse Laser II':['high',25,20,{Gunnery:1},'dps',.5], 'Shield Booster':['medium',18,15,{},'hp',.35], 'Cargo Expander':['low',10,5,{},'cargo',.5], 'Strip Miner':['high',35,45,{'Mining Barges':1},'yield',.75], 'Missile Launcher':['high',25,22,{Missiles:1},'dps',.35], 'Drone Controller':['high',25,15,{Drones:1},'dps',.3], 'Armor Repairer':['medium',20,20,{'Armor Repair':1},'repair',.5], 'Damage Amplifier':['low',15,10,{'Weapon Upgrades':1},'dps',.25], 'Mining Upgrade':['low',15,10,{'Mining Upgrades':1},'yield',.25], 'Afterburner':['medium',18,12,{Navigation:1},'travel',.2], 'Reinforced Bulkhead':['rig',0,0,{Engineering:1},'hp',.2]};
Object.assign(modules,{'Salvager I':['high',15,10,{Salvaging:1},'salvage',2],'Salvager II':['high',22,15,{Salvaging:3,'Salvage Recovery':2},'salvage',4]});
Object.assign(modules,{'Shield Extender':['medium',18,15,{},'shield',.25],'Armor Plate':['low',15,18,{},'armor',.3],'Damage Control':['low',10,8,{Engineering:1},'resist',.1],'Shield Hardener':['medium',20,15,{'Resistance Training':1},'shieldResist',.2],'Armor Hardener':['low',20,15,{'Resistance Training':1},'armorResist',.2],'Capacitor Battery':['medium',15,10,{},'cap',.35],'Capacitor Recharger':['medium',15,8,{},'recharge',.3],'Energy Turret':['high',20,15,{Gunnery:1},'dps',.35],'Projectile Turret':['high',20,15,{Gunnery:1},'dps',.25]});
Object.assign(modules,{
 'Mining Laser I':['high',12,8,{Mining:1},'yield',.25],
 'Deep Core Miner':['high',28,30,{'Deep Core Mining':1},'yield',.65],
 'Hybrid Turret':['high',23,19,{Gunnery:2},'dps',.4],
 'Heavy Missile Launcher':['high',42,46,{Missiles:3},'dps',.65],
 'Compact Projectile Turret':['high',14,11,{Gunnery:1},'dps',.19],
 'Large Shield Extender':['medium',30,35,{'Shield Management':2},'shield',.55],
 'Compact Shield Extender':['medium',10,9,{},'shield',.15],
 'Heavy Armor Plate':['low',25,38,{'Hull Plating':2},'armor',.6],
 'Compact Armor Plate':['low',9,10,{},'armor',.18],
 'Adaptive Armor Membrane':['low',18,12,{'Resistance Training':2},'armorResist',.28],
 'Adaptive Shield Matrix':['medium',25,20,{'Resistance Training':2},'shieldResist',.3],
 'Large Capacitor Battery':['medium',25,22,{'Energy Storage':2},'cap',.7],
 'Compact Capacitor Recharger':['medium',8,5,{},'recharge',.16],
 'Expanded Cargo Rack':['low',18,14,{'Ore Handling':2},'cargo',.7],
 'Microwarpdrive':['medium',30,35,{Navigation:3},'travel',.35],
 'Drone Damage Amplifier':['low',20,12,{'Drone Interfacing':1},'droneDps',.3],
 'Drone Mining Upgrade':['low',18,12,{'Mining Drone Operation':1},'droneYield',.25],
 'Shield Recharge Rig':['rig',0,0,{'Shield Recharge':1},'shieldRecharge',.25],
 'Capacitor Recharge Rig':['rig',0,0,{'Energy Recharge':1},'recharge',.2]
});
Object.assign(modules,{'Stasis Webifier I':['medium',15,8,{'Electronic Warfare':1},'encounterWeb',1],'Target Painter I':['medium',18,10,{'Electronic Warfare':1},'encounterPaint',1],'Energy Neutralizer I':['high',20,15,{'Electronic Warfare':2},'encounterNeut',12],'Warp Core Stabilizer I':['low',10,5,{'Electronic Warfare':1},'encounterWarpResist',1]});
Object.assign(modules,{'Multispectral ECM I':['medium',20,12,{'Electronic Warfare':2},'encounterECM',4],'Small Energy Nosferatu I':['high',15,10,{'Electronic Warfare':1},'encounterNos',10],'Remote Sensor Dampener I':['medium',18,10,{'Electronic Warfare':2},'encounterDamp',.45],'Backup Sensor Array I':['low',12,6,{'Electronic Warfare':1},'encounterSensor',.5],'Warp Disruptor I':['medium',18,10,{'Electronic Warfare':1},'encounterDisrupt',1],'Warp Scrambler I':['medium',18,10,{'Electronic Warfare':2},'encounterScram',2],'Sensor Booster I':['medium',18,10,{'Electronic Warfare':1},'encounterSensorBoost',.4],'Small Capacitor Booster I':['medium',15,15,{'Energy Storage':1},'encounterCapBooster',50]});
Object.assign(modules,{'Tracking Disruptor I':['medium',18,10,{'Electronic Warfare':2},'encounterTrackingDisrupt',.25],'Guidance Disruptor I':['medium',18,10,{'Electronic Warfare':2},'encounterGuidanceDisrupt',.25],'Tracking Enhancer I':['low',12,8,{'Weapon Upgrades':1},'encounterTrackingEnhance',.15],'Missile Guidance Enhancer I':['low',12,8,{Missiles:2},'encounterGuidanceEnhance',.15]});
Object.assign(modules,require('./integration-catalog').modules,require('./exploration-catalog').modules,require('./expansion-v03d4').modules,require('./expansion-v03d5').modules,require('./expansion-v03d6').modules,require('./industry-v03e').modules,require('./industry-v03e1').modules);
const defaults={skillRate:1,miningRate:1,combatRate:1,missionRate:1,industryRate:1,marketRate:1,npcDifficulty:1,offlineDays:14,saveSeconds:60,startingISK:250000,autoRepair:false,autoCombat:false,autoMine:false,autoSalvage:false,autoExplore:false,autoRenewInsurance:false,...require('./agents').DEFAULTS};
Object.assign(skills,require('./expansion-v03d1').skills,require('./expansion-v03d3').skills,require('./expansion-v03d4').skills,require('./expansion-v03d6').skills,require('./industry-v03e').skills,require('./industry-v03e1').skills,require('./mining-v03e3').skills,require('./planetary').skills,require('./hauler-v03e4').skills);
Object.assign(skills,require('./expansion-v03g42').skills);
Object.assign(skills,require("./expansion-v03g76").skills,require("./ice-mining").skills);
for(const [name,base,category,rank,description] of [
  [
    "Neural Calibration",
    "Engineering",
    "Core",
    2,
    "2% faster skill training per level after completion"
  ],
  [
    "Wreck Sorting",
    "Salvaging",
    "Industry",
    3,
    "3% extra base salvage yield per level"
  ],
  [
    "Relic Analysis",
    "Exploration",
    "Core",
    3,
    "4% extra base relic yield per level"
  ]
]){
  if(Object.hasOwn(skills,name)||!Object.hasOwn(skills,base)) throw Error('Invalid academy skill '+name);
  skills[name]={category,rank,description,requires:{[base]:2}};
}
require('./skill-effects').install(skills);
const masteryRates=new Map();
for(const {skill,specialty} of Object.values(require('./weapon-runtime').masteries)){
 masteryRates.set(skill,5);
 if(specialty)masteryRates.set(specialty,2);
}
for(const [key,rate] of masteryRates){
 const d=skills[key];
 d.description='+'+rate+'% matching module damage per level.'+(d.effect?' '+d.description:'');
}
module.exports={skills,extraShips,modules,defaults};
