'use strict';
// Named, role-inspired offline hulls. Numerical stats and recipes are custom.
function build(){
 const hulls={},items={},recipes={};
 function add(name,h,vol){h.hp=h.shield+h.armor+h.hull;h.insurance=Math.floor(h.price*.6);h.referenceStatus='Role-inspired offline balance; not retail Dogma or manufacturing parity.';hulls[name]=h;items[name]={price:h.price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price:h.price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(h.price/20),Pyerite:Math.ceil(h.price/120),Mexallon:Math.ceil(h.price/400),Salvage:Math.ceil(h.price/200000)};}
 const rows=[
 // name, faction, family, shield, armor, hull, high, mid, low, turrets, launchers, drone bandwidth, drone bay, bonus, optional trait
 ['Armageddon','Amarr','drone',1500,2900,2100,7,4,7,5,5,100,250,.10],
 ['Apocalypse','Amarr','laser',1500,2900,2000,8,4,7,8,0,50,75,.05,['weaponAttributeBonus','optimal',.075]],
 ['Abaddon','Amarr','laser',1500,3400,2200,8,4,7,8,0,50,75,.05,['resistanceBonus','armor',.04]],
 ['Raven','Caldari','missile',3200,1700,1900,7,7,5,0,6,50,75,.075],
 ['Rokh','Caldari','hybrid',3400,1800,2100,8,6,5,8,0,50,75,.05,['resistanceBonus','shield',.04]],
 ['Dominix','Gallente','drone',1700,2800,2900,6,5,7,6,0,125,375,.10],
 ['Megathron','Gallente','hybrid',1900,2600,2700,8,4,7,7,0,75,125,.075,['weaponAttributeBonus','tracking',.075]],
 ['Hyperion','Gallente','hybrid',1900,2800,2900,7,5,7,6,0,100,175,.075,['repairBonus','armor',.075]],
 ['Typhoon','Minmatar','missile',2500,2300,2200,7,5,7,5,6,100,125,.075],
 ['Tempest','Minmatar','projectile',2600,2500,2100,8,5,6,6,4,50,75,.075,['weaponAttributeBonus','falloff',.075]],
 ['Maelstrom','Minmatar','projectile',3300,2300,2300,8,6,5,8,0,75,100,.05,['repairBonus','shield',.075]]];
 for(const [name,faction,family,shield,armor,hull,high,medium,low,turrets,launchers,bandwidth,droneBay,perLevel,extra] of rows){
  const skill='Battleships',price=6000000+(shield+armor+hull)*250;
  const h={price,cargo:1800,dps:380,yield:35,role:'combat',requires:{Battleships:1,[faction+' Cruiser']:3},slots:{high,medium,low,rig:1},cpu:600,grid:950,shield,armor,hull,oreHold:0,droneBay,bandwidth,faction,shipClass:'Battleship',technology:1,hardpoints:{turrets,launchers},combatBonus:{skill,family,perLevel,...(family==='drone'?{}:{size:'large'})}};
  if(extra){const [key,kind,rate]=extra;h[key]={skill,perLevel:rate,...(key==='weaponAttributeBonus'?{attribute:kind,reduce:false}:{layer:kind})};}add(name,h,50000);
 }
 add('Noctis',{price:2200000,cargo:5000,dps:18,yield:10,role:'transport',requires:{'Industrial Ships':3,Salvaging:3},slots:{high:8,medium:2,low:3,rig:1},cpu:330,grid:260,shield:800,armor:900,hull:1100,oreHold:0,droneBay:25,bandwidth:25,faction:'ORE',shipClass:'Salvage Ship',technology:1,hardpoints:{turrets:0,launchers:0},salvageBonus:{skill:'Salvaging',perLevel:.12}},20000);
 return {hulls,items,recipes};
}
module.exports={build};
