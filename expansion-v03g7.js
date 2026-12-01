'use strict';
// Names/roles reviewed against UniWiki. Numerical values, simplified bonuses and station
// recipes are independently balanced, NOT CCP dogma, exact BPOs or LP-store requirements.
const hulls={},modules={},drones={},items={},recipes={},droneTypes={};
function item(name,price,vol,extra={}){items[name]={price,vol,offlineBlueprint:true,...extra};}
function component(name,recipe,price,profile){item(name,price,2,{marketGroup:'Advanced ship components',tradeProfile:profile,marketDepth:45});recipes[name]=recipe;}
for(const [name,recipe,price,profile] of [
 ['Fusion Reactor Unit',{'Enriched Uranium':2,'Superconductors':2},17000,'amarr-components'],
 ['Antimatter Reactor Unit',{'Rocket Fuel':2,'Superconductors':2},15000,'gallente-components'],
 ['Graviton Reactor Unit',{'Superconductors':2,'Miniature Electronics':2},15500,'caldari-components'],
 ['Nuclear Reactor Unit',{'Enriched Uranium':2,'Construction Blocks':2},15500,'minmatar-components'],
 ['Fusion Thruster',{'Rocket Fuel':2,'Thruster Console':3},11000,'amarr-components'],
 ['Ion Thruster',{'Rocket Fuel':2,'Miniature Electronics':2},14500,'gallente-components'],
 ['Magpulse Thruster',{'Rocket Fuel':2,'Fried Interface Circuit':3},10500,'caldari-components'],
 ['Plasma Thruster',{'Rocket Fuel':2,'Alloyed Tritanium Bar':3},11000,'minmatar-components'],
 ['Radar Sensor Cluster',{'Miniature Electronics':2,'Silicate Glass':2},13500,'amarr-components'],
 ['Magnetometric Sensor Cluster',{'Miniature Electronics':2,'Damaged Artificial Neural Network':3},9500,'gallente-components'],
 ['Gravimetric Sensor Cluster',{'Miniature Electronics':2,'Defective Current Pump':3},10500,'caldari-components'],
 ['Ladar Sensor Cluster',{'Miniature Electronics':2,'Scorched Telemetry Processor':3},10000,'minmatar-components']
])component(name,recipe,price,profile);
// Faction navy hulls. Damage traits use the existing family/size-specific engine. A rate-of-fire
// trait is approximated by fitted weapon contribution; all values are offline balance.
const rows=[
 ['Imperial Navy Slicer','Amarr','Frigate',3,2,5,2,0,180,360,230,205,125,70,0,0,'laser',.10,'optimal',.10],
 ['Caldari Navy Hookbill','Caldari','Frigate',3,5,2,0,3,360,160,195,220,120,73,0,0,'missile',.10],
 ['Federation Navy Comet','Gallente','Frigate',3,3,4,2,0,190,290,350,205,130,75,25,15,'hybrid',.10,'tracking',.075],
 ['Republic Fleet Firetail','Minmatar','Frigate',3,4,3,2,1,275,250,220,215,130,72,0,0,'projectile',.075,'tracking',.10],
 ['Omen Navy Issue','Amarr','Cruiser',5,3,6,5,0,650,1420,1050,410,410,245,50,50,'laser',.10,'optimal',.10],
 ['Caracal Navy Issue','Caldari','Cruiser',6,5,3,0,6,1500,750,850,440,410,245,25,25,'missile',.075],
 ['Vexor Navy Issue','Gallente','Cruiser',4,4,6,3,0,800,1280,1250,420,420,225,100,75,'drone',.10],
 ['Stabber Fleet Issue','Minmatar','Cruiser',5,4,6,4,2,1100,1100,850,425,425,250,40,40,'projectile',.075,'falloff',.05]
];
const parts={Amarr:['Fusion Reactor Unit','Fusion Thruster','Radar Sensor Cluster'],Caldari:['Graviton Reactor Unit','Magpulse Thruster','Gravimetric Sensor Cluster'],Gallente:['Antimatter Reactor Unit','Ion Thruster','Magnetometric Sensor Cluster'],Minmatar:['Nuclear Reactor Unit','Plasma Thruster','Ladar Sensor Cluster']};
for(const [name,faction,shipClass,high,medium,low,turrets,launchers,shield,armor,hull,cpu,grid,dps,droneBay,bandwidth,family,perLevel,attribute,attributeRate] of rows){
 const frig=shipClass==='Frigate',skill=faction+' '+shipClass,price=frig?850000:5200000,vol=frig?2500:10000;
 hulls[name]={price,cargo:frig?300:1100,hp:shield+armor+hull,dps,yield:frig?12:22,role:'combat',requires:{[skill]:3},slots:{high,medium,low,rig:1},cpu,grid,shield,armor,hull,oreHold:0,insurance:Math.floor(price*.6),droneBay,bandwidth,faction,shipClass,technology:1,navy:true,hardpoints:{turrets,launchers},combatBonus:{skill,family,perLevel,...(family==='drone'?{}:{size:frig?'small':'medium'})},referenceSource:'https://wiki.eveuniversity.org/'+name.replaceAll(' ','_'),referenceStatus:'Navy role-inspired offline balance; simplified damage, fitting and production; not retail attributes.'};
 if(attribute)hulls[name].weaponAttributeBonus={skill,attribute,perLevel:attributeRate,reduce:false};
 if(name==='Vexor Navy Issue')hulls[name].repairBonus={skill,layer:'armor',perLevel:.075};
 const profile=faction.toLowerCase()+'-navy';item(name,price,vol,{hull:true});item('Packaged '+name,price,vol,{packagedHull:name,tradeProfile:profile,marketDepth:3});
 const n=frig?2:8;recipes[name]={Tritanium:frig?35000:240000,Pyerite:frig?4000:24000,Mexallon:frig?1000:8000,[parts[faction][0]]:n,[parts[faction][1]]:n,[parts[faction][2]]:n};
}
// Distinct supported fitting effects; no unsupported active cycles or bogus weapon family.
for(const [name,slot,cpu,grid,req,effect,bonus,price] of [
 ['Small Shield Extender I','medium',10,8,{},'shield',.18,12000],
 ['Medium Shield Extender I','medium',18,15,{'Shield Management':1},'shield',.35,28000],
 ['Large Shield Extender I','medium',30,35,{'Shield Management':2},'shield',.55,52000],
 ['200mm Steel Plates I','low',10,10,{'Hull Plating':1},'armor',.20,14000],
 ['400mm Steel Plates I','low',18,20,{'Hull Plating':1},'armor',.38,26000],
 ['800mm Steel Plates I','low',25,38,{'Hull Plating':2},'armor',.6,48000],
 ['Multispectrum Energized Membrane I','low',18,12,{'Resistance Training':2},'armorResist',.28,46000],
 ['Multispectrum Shield Hardener I','medium',25,20,{'Resistance Training':2},'shieldResist',.3,48000],
 ['Small Cap Battery I','medium',10,6,{'Energy Storage':1},'cap',.22,15000],
 ['Medium Cap Battery I','medium',18,12,{'Energy Storage':2},'cap',.45,32000],
 ['Large Cap Battery I','medium',25,22,{'Energy Storage':2},'cap',.7,55000],
 ['Expanded Cargohold II','low',18,14,{'Ore Handling':2},'cargo',.7,42000],
 ['Drone Damage Amplifier I','low',18,10,{'Drone Interfacing':1},'droneDps',.22,36000],
 ['1MN Afterburner I','medium',12,10,{Navigation:1},'travel',.12,16000],
 ['10MN Afterburner I','medium',25,26,{Navigation:2},'travel',.24,42000],
 ['Small Capacitor Control Circuit I','rig',0,0,{'Energy Recharge':1},'recharge',.18,26000]
]){modules[name]=[slot,cpu,grid,req,effect,bonus];item(name,price,5,{tradeProfile:'fitting-equipment',marketDepth:20});recipes[name]={Tritanium:Math.ceil(price/24),Pyerite:Math.ceil(price/160),Mexallon:Math.ceil(price/400),Salvage:Math.ceil(price/12000)};}
for(const [name,type,bw,hp,dps] of [
 ['Acolyte I','em',5,48,5],['Hornet I','kinetic',5,44,6],['Hobgoblin I','thermal',5,42,7],['Warrior I','explosive',5,38,6],
 ['Infiltrator I','em',10,98,11],['Vespa I','kinetic',10,90,13],['Hammerhead I','thermal',10,84,15],['Valkyrie I','explosive',10,76,13],
 ['Praetor I','em',25,210,28],['Wasp I','kinetic',25,195,32],['Ogre I','thermal',25,180,36],['Berserker I','explosive',25,170,32]
]){const price=bw*1500+dps*150;drones[name]={price,vol:bw,bandwidth:bw,hp,yield:0,dps,requires:{Drones:bw===5?1:bw===10?3:5}};droneTypes[name]=type;item(name,price,bw,{tradeProfile:'combat-drones',marketDepth:30});recipes[name]={Tritanium:bw*105,Pyerite:bw*20,Mexallon:bw*2};}
module.exports={hulls,modules,drones,items,recipes,droneTypes};
