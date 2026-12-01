'use strict';
// Explicitly custom offline sentries: fixed launch position in the radial tactical model.
const drones={},items={},recipes={},droneTypes={};
for(const [label,type,base,optimal] of [['Beam','em','Praetor',30],['Thermal','thermal','Ogre',24],['Rail','kinetic','Wasp',35],['Artillery','explosive','Berserker',28]]){
 for(const tech of [1,2]){const name=`Offline ${label} Sentry ${tech===1?'I':'II'}`,price=tech===1?65000:210000;drones[name]={price,vol:25,bandwidth:25,hp:tech===1?170:200,yield:0,dps:tech===1?31:38,requires:tech===1?{Drones:5,'Drone Interfacing':2}:{Drones:5,'Drone Interfacing':4},sentry:true,optimal,falloff:12};items[name]={price,vol:25,customOffline:true,offlineBlueprint:true,marketDepth:8,tradeProfile:'combat-drones'};recipes[name]=tech===1?{[base+' I']:1,'Miniature Electronics':3,'Salvage':2}:{[`Offline ${label} Sentry I`]:1,'Superconductors':2,'Salvage':3};droneTypes[name]=type;}
}
// Rare commander-only drops, one item, deterministic roll derived from the existing wreck RNG.
const family={guristas:['missile','Light Missile Launcher','Heavy Missile Launcher','Cruise Missile Launcher'],angel:['projectile','150mm Light AutoCannon','425mm AutoCannon','800mm Repeating Cannon'],serpentis:['hybrid','125mm Railgun','250mm Railgun','425mm Railgun'],sansha:['laser','Dual Light Pulse Laser','Heavy Pulse Laser','Mega Pulse Laser'],blood:['laser','Small Focused Beam Laser','Focused Medium Beam Laser','Mega Beam Laser']};
function commanderItem(f,tier){const row=family[f];return row&&'Offline Faction '+row[tier<=2?1:tier<=4?2:3];}
function commanderDrop(f,tier,commander,roll){return commander&&roll<.12?commanderItem(f,tier):undefined;}
module.exports={drones,items,recipes,droneTypes,commanderItem,commanderDrop};
