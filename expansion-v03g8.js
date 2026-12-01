'use strict';
// EVE-inspired named equipment, custom offline stats/recipes. Missile variants share the existing
// size-based ammunition abstraction, not retail launcher subtype rules. No official type IDs assigned.
const hulls={},modules={},items={},recipes={},ammo={},weaponSpecs={},tactical={},profiles={},weaponSkill={};
const rows=[
 ['Dual Light Pulse Laser I','laser','small',12,8,.32,6,4,110,1,4],['Small Focused Beam Laser I','laser','small',17,12,.40,17,5,65,2,6],
 ['Light Ion Blaster I','hybrid','small',11,7,.36,3,5,130,1,3],['125mm Railgun I','hybrid','small',15,11,.33,16,8,70,2,4],
 ['150mm Light AutoCannon I','projectile','small',10,7,.34,4,9,125,1,0],['280mm Howitzer Artillery I','projectile','small',16,13,.43,17,14,55,2,0],
 ['Light Missile Launcher I','missile','small',15,9,.40,32,0,0,2,0],
 ['Heavy Pulse Laser I','laser','medium',32,72,.72,11,6,46,1,12],['Focused Medium Beam Laser I','laser','medium',29,65,.64,25,8,34,2,14],
 ['Heavy Neutron Blaster I','hybrid','medium',37,82,.82,7,8,48,1,10],['250mm Railgun I','hybrid','medium',39,92,.78,28,14,26,2,12],
 ['425mm AutoCannon I','projectile','medium',32,76,.76,6,15,52,1,0],['720mm Howitzer Artillery I','projectile','medium',38,94,.87,25,18,22,2,0],
 ['Heavy Missile Launcher I','missile','medium',35,65,.73,48,0,0,3,0],
 ['Mega Pulse Laser I','laser','large',45,105,.89,22,10,24,2,18],['Mega Beam Laser I','laser','large',51,125,.98,48,13,15,3,22],
 ['Neutron Blaster Cannon I','hybrid','large',45,110,1.02,9,12,29,2,15],['425mm Railgun I','hybrid','large',50,130,.98,52,20,12,3,18],
 ['800mm Repeating Cannon I','projectile','large',43,108,.94,10,25,25,2,0],['1400mm Howitzer Artillery I','projectile','large',52,135,1.14,46,35,10,3,0],
 ['Cruise Missile Launcher I','missile','large',45,112,1.00,75,0,0,3,0]
];
const damage={laser:[.6,.4,0,0],hybrid:[0,.4,.6,0],projectile:[0,0,.4,.6],missile:[0,0,1,0]};
for(const [name,family,size,cpu,grid,dps,optimal,falloff,tracking,cycle,cap] of rows){
 const tier={small:1,medium:2,large:3}[size],skill=family==='missile'?'Missiles':size==='medium'?({laser:'Medium Energy Turret',hybrid:'Medium Hybrid Turret',projectile:'Medium Projectile Turret'})[family]:family==='laser'?'Energy Weapons':'Gunnery';
 const req={[skill]:tier===3?3:1};if(tier===3)req.Battleships=1;
 const price=Math.round((12000+tier*14000+grid*600)/100)*100;
 modules[name]=['high',cpu,grid,req,'dps',dps];items[name]={price,vol:5*tier,tradeProfile:`${family}-${size}-weapons`,marketDepth:18,offlineBlueprint:true};
 recipes[name]={Tritanium:Math.ceil(price/20),Pyerite:Math.ceil(price/180),Mexallon:Math.ceil(price/500)};if(tier===3)recipes[name].Salvage=4;
 weaponSpecs[name]={family,size,capacity:family==='laser'?1:family==='missile'?6:family==='hybrid'?12:16,reload:family==='laser'?5000:10000,...(family==='missile'?{velocity:2+tier}:{})};
 tactical[name]=family==='missile'?{kind:'missile',range:optimal,radius:[55,140,300][tier-1],explosionVelocity:[180,115,80][tier-1],exponent:.7,cycle,cap:0}:{kind:'turret',optimal,falloff,tracking,cycle,cap};profiles[name]=damage[family];if(size==='medium'&&family!=='missile')weaponSkill[name]=skill;
}
function charge(name,family,size,range,mult,profile,reusable=false){const tier={small:1,medium:2,large:3}[size],price=reusable?1000*tier:12*tier;ammo[name]={family,size,range,damage:mult,profile,price,vol:reusable?.1*tier:.01*tier,...(reusable?{reusable:true}:{})};items[name]={price,vol:ammo[name].vol,tradeProfile:`${family}-${size}-ammo`,marketDepth:400,offlineBlueprint:true};recipes[name]=reusable?{Tritanium:20*tier,Mexallon:5*tier}:{Tritanium:tier};}
for(const [name,range,mult] of [['Multifrequency L',.75,1.15],['Standard L',1,1],['Radio L',1.6,.72]])charge(name,'laser','large',range,mult,damage.laser,true);
for(const [name,range,mult] of [['Antimatter Charge L',.7,1.2],['Lead Charge L',1.2,.85],['Iron Charge L',1.6,.65]])charge(name,'hybrid','large',range,mult,damage.hybrid);
for(const [name,range,mult,p] of [['EMP L',.8,1.1,[.6,0,.2,.2]],['Fusion L',.8,1.1,[0,0,.2,.8]],['Phased Plasma L',.8,1.1,[0,.8,.2,0]],['Phased Plasma S',.8,1.1,[0,.8,.2,0]],['Phased Plasma M',.8,1.1,[0,.8,.2,0]]])charge(name,'projectile',name.endsWith(' L')?'large':name.endsWith(' M')?'medium':'small',range,mult,p);
for(const [name,p] of [['Mjolnir',[1,0,0,0]],['Inferno',[0,1,0,0]],['Scourge',[0,0,1,0]],['Nova',[0,0,0,1]]]){charge(name+' Cruise Missile','missile','large',1,1,p);if(['Mjolnir','Nova'].includes(name))charge(name+' Light Missile','missile','small',1,1,p);if(['Inferno','Nova'].includes(name))charge(name+' Heavy Missile','missile','medium',1,1,p);}
charge('Radio M','laser','medium',1.6,.72,[1,0,0,0],true);charge('Iron Charge S','hybrid','small',1.6,.65,damage.hybrid);charge('Iron Charge M','hybrid','medium',1.6,.65,damage.hybrid);
// Four Navy battleships using existing generic Battleships + racial cruiser skills.
for(const [name,faction,family,attr,rate,shield,armor,hull,high,med,low,turrets,launchers,part] of [
 ['Apocalypse Navy Issue','Amarr','laser','optimal',.075,1700,3700,2300,8,4,8,8,0,'Fusion Reactor Unit'],
 ['Raven Navy Issue','Caldari','missile',null,0,3800,1900,2100,8,7,5,0,8,'Graviton Reactor Unit'],
 ['Megathron Navy Issue','Gallente','hybrid','tracking',.075,2000,3300,3200,8,4,8,7,0,'Antimatter Reactor Unit'],
 ['Tempest Fleet Issue','Minmatar','projectile','falloff',.075,3000,2900,2400,8,6,6,6,2,'Nuclear Reactor Unit']
]){const price=16000000,vol=50000,skill='Battleships';hulls[name]={price,cargo:2200,hp:shield+armor+hull,dps:470,yield:35,role:'combat',requires:{Battleships:3,[faction+' Cruiser']:3},slots:{high,medium:med,low,rig:1},cpu:680,grid:1000,shield,armor,hull,oreHold:0,insurance:price*.6,droneBay:125,bandwidth:75,faction,shipClass:'Battleship',technology:1,navy:true,hardpoints:{turrets,launchers},combatBonus:{skill,family,perLevel:.075,size:'large'},referenceStatus:'Offline numerical balance and generic Battleships skill, not retail dogma.'};if(attr)hulls[name].weaponAttributeBonus={skill,attribute:attr,perLevel:rate,reduce:false};items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,tradeProfile:faction.toLowerCase()+'-navy',marketDepth:2};recipes[name]={Tritanium:360000,Pyerite:36000,Mexallon:12000,[part]:16};}
module.exports={hulls,modules,items,recipes,ammo,weaponSpecs,tactical,profiles,weaponSkill};
