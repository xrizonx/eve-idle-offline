'use strict';
// Independent offline balancing. One existing RNG roll per kill; no extra draws.
const profiles=Object.freeze({'Pirate frigate':{item:'Tritanium',max:8,base:3},'Pirate destroyer':{item:'Pyerite',max:6,base:4},'Pirate cruiser':{item:'Mexallon',max:5,base:5},'Elite cruiser':{item:'Isogen',max:4,base:6},'Outlaw battleship':{item:'Megacyte',max:3,base:7}});
const EXTRA_ITEMS=Object.freeze(Object.values(profiles).map(p=>p.item));
const factionMineral={'Guristas-inspired raiders':'Tritanium','Serpentis-inspired smugglers':'Mexallon','Angel-inspired corsairs':'Pyerite','Sansha-inspired cultists':'Isogen'};
const factionProfiles=Object.fromEntries(Object.entries(factionMineral).map(([f,item])=>[f,Object.fromEntries(Object.entries(profiles).map(([name,p])=>[name,{...p,item}]))]));
function profile(name,faction){if(name==='Raider'||name==='Mission Raider')return null;const key=name.startsWith('Mission ')?name.slice(8):name;return Object.hasOwn(factionProfiles,faction)&&Object.hasOwn(factionProfiles[faction],key)?factionProfiles[faction][key]:Object.hasOwn(profiles,key)?profiles[key]:null;}
module.exports={profile,EXTRA_ITEMS};
