'use strict';
// Dev100: modest 2.5x nominal material cost target for high-margin hulls.
// Keep hull, blueprint basis and packaged commodity reference prices aligned.
const prices=Object.freeze({Bhaalgorn:43150000,Sacrilege:10610000,Eagle:10610000,Ishtar:10610000,Muninn:10610000,Nightmare:43570000,Phantasm:14230000,Stratios:15410000,Vindicator:48320000,Machariel:48630000,Cynabal:15880000,Astero:2600000,Dramiel:2660000,Barghest:50410000,Orthrus:16450000});
function apply(ships,items,packaged){for(const [name,price] of Object.entries(prices)){const hull=ships[name],base=items[name],pack=items[packaged[name]];if(!hull||!base||!pack||pack.packagedHull!==name||hull.price!==base.price||base.price!==pack.price||price>=hull.price)throw Error('Invalid hull rebalance '+name);hull.price=price;base.price=price;pack.price=price;}}


// Published hull names and classes only. All progression and stats are local game rules.
function expand(ships,items,packaged,recipes){
 const {groups,typeIDs}=require('./ship-roadmap.json');
 const tiers=[
  ['Capsule|Shuttle','Spaceship Command',1,12000,50,40,0,0],
  ['Corvette|Frigate|Prototype Exploration Ship','Spaceship Command',1,90000,220,200,30,2],
  ['Assault Frigate|Interceptor|Covert Ops|Stealth Bomber|Electronic Attack Ship','Advanced Hulls',1,420000,350,510,84,3],
  ['Destroyer|Interdictor|Tactical Destroyer|Command Destroyer','Destroyers',3,680000,520,850,118,4],
  ['Cruiser|Logistics|Flag Cruiser|Force Recon Ship|Combat Recon Ship|Heavy Assault Cruiser|Heavy Interdiction Cruiser|Strategic Cruiser','Cruisers',4,4200000,1100,2800,245,4],
  ['Command Ship|Combat Battlecruiser|Attack Battlecruiser|Expedition Command Ship','Battlecruisers',4,6500000,1450,4900,330,5],
  ['Black Ops|Battleship|Marauder','Battleships',4,14000000,1900,9200,470,6],
  ['Hauler|Special Edition Yachts','Industrial Ships',2,730000,6500,940,12,2],
  ['Jump Freighter|Freighter','Freighters',4,32000000,90000,8200,0,0],
  ['Dreadnought|Carrier|Force Auxiliary|Capital Industrial Ship','Capital Ships',2,68000000,4200,24000,550,6],
  ['Lancer Dreadnought|Supercarrier|Command Carrier','Capital Ships',4,116000000,6500,36000,640,7],
  ['Titan','Capital Ships',5,210000000,9000,53000,745,8]
 ];
 const specialist={'Assault Frigate':'Assault Frigates',Interceptor:'Interceptors','Electronic Attack Ship':'Electronic Attack Ships','Force Recon Ship':'Recon Ships','Combat Recon Ship':'Recon Ships','Heavy Assault Cruiser':'Heavy Assault Cruisers','Strategic Cruiser':'Advanced Hulls','Covert Ops':'Exploration','Prototype Exploration Ship':'Astrometrics'};
 for(const [group,names] of Object.entries(groups))for(const name of names){
  if(!ships[name]){
   const [,base,level,cost,capacity,health,damage,high]=tiers.find(t=>t[0].split('|').includes(group));
   const skill=specialist[group]||base,industrial=group==='Capital Industrial Ship',carrier=/Carrier|Supercarrier/.test(group);
   const transport=['Industrial Ships','Freighters'].includes(base)||!high;
   const role=industrial?'mine':transport?'transport':'combat';
   const shield=Math.floor(health*.4),armor=Math.floor(health*.3);
   const requires={[base]:level};if(skill!==base)requires[skill]=2;
   const droneBay=industrial?250:carrier?375:high>=4?75:high?15:0;
   const cargo=industrial?35000:capacity;
   ships[name]={shipClass:group,role,requires,price:cost,insurance:Math.floor(cost*.6),cargo,oreHold:industrial?195000:0,
    hp:health,shield,armor,hull:health-shield-armor,dps:industrial?25:damage,yield:industrial?65:0,
    slots:{high,medium:Math.min(high,5),low:Math.min(6,high+1),rig:high?1:0},cpu:50+high*90,grid:45+high*110,
    droneBay,bandwidth:Math.min(125,droneBay),defaultGasResourceHold:industrial};
   const vol=high>=6?50000:high>=4?10000:2500;
   packaged[name]='Packaged '+name;
   items[name]={price:cost,vol,hull:true,offlineBlueprint:true};
   items[packaged[name]]={price:cost,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};
   recipes[name]={Tritanium:Math.ceil(cost/20),Pyerite:Math.ceil(cost/120),Mexallon:Math.ceil(cost/400),Salvage:Math.ceil(cost/200000)};
  }
  const h=ships[name];
  h.typeID=typeIDs[name];h.shipClass??=group;
  const skill=Object.keys(h.requires).at(-1)||'Spaceship Command';
  h.idleBonus={skill,percent:h.role==='transport'?2:1};
 }
}
// One local size classification for fit validation and both ship catalogs.
const previousRequirements=new Map();
const classSkills={
 Marauder:'Marauders','Black Ops':'Black Ops',Interdictor:'Interdictors',
 'Heavy Interdiction Cruiser':'Heavy Interdiction Cruisers',Logistics:'Logistics Cruisers',
 'Command Ship':'Command Ships','Command Destroyer':'Command Destroyers','Covert Ops':'Covert Ops',
 'Stealth Bomber':'Covert Ops','Lancer Dreadnought':'Lancer Dreadnoughts',
 'Jump Freighter':'Jump Freighters','Capital Industrial Ship':'Capital Industrial Ships',
 'Command Carrier':'Command Carriers','Expedition Command Ship':'Expedition Command Ships',
 'Flag Cruiser':'Flag Cruisers'
};
function specialize(name,h,raceID,skills){
 const race=({1:'Caldari',2:'Minmatar',4:'Amarr',8:'Gallente',135:'Precursor',168:'EDENCOM'})[raceID];
 const group=h.shipClass;
 const racialClass=({Marauder:'Battleship','Black Ops':'Battleship',Supercarrier:'Carrier',
  'Command Carrier':'Carrier','Force Auxiliary':'Carrier','Lancer Dreadnought':'Dreadnought',
  'Heavy Interdiction Cruiser':'Cruiser',Logistics:'Cruiser','Command Ship':'Battlecruiser',
  Interdictor:'Destroyer','Command Destroyer':'Destroyer','Stealth Bomber':'Frigate','Covert Ops':'Frigate'
 })[group]||group;
 const racial=race+' '+racialClass;
 const special=classSkills[group];
 const req={...h.requires};
 const advanced=special||['Strategic Cruiser','Tactical Destroyer','Titan','Dreadnought','Carrier','Supercarrier','Force Auxiliary'].includes(group);
 if(advanced||raceID===135||raceID===168){
  if(skills[racial])req[racial]=Math.max(req[racial]||0,['Marauder','Black Ops'].includes(group)?3:1);
  if(special)req[special]=Math.max(req[special]||0,1);
  if(Object.keys(req).some(k=>req[k]!==h.requires[k])){
   previousRequirements.set(name,h.requires);
   h.requires=req;
   h.idleBonus.skill=special||racial;
  }
 }
 // Legacy unrestricted mounts remain interchangeable within the high-slot limit.
 h.hardpoints??={turrets:h.slots.high,launchers:h.slots.high,flexible:true};
 if(h.role!=='combat'||h.combatBonus||h.universalWeaponFactor)return;
 const preferred=({1:'missile',2:'projectile',4:'laser',8:'hybrid',135:'laser',168:'hybrid'})[raceID]||'hybrid';
 const family=h.largeLaunchers||!h.hardpoints.turrets?'missile':
  preferred==='missile'&&(!h.hardpoints.launchers||h.largeTurrets)?'hybrid':preferred;
 h.combatBonus={skill:h.idleBonus.skill,family,size:h.weaponSize,perLevel:advanced ? .05 : .03};
}
function applySizes(ships,skills){
 const {raceIDs}=require('./ship-roadmap.json');
 const large=new Set(['Battleship','Siege Battleship','Titan','Dreadnought','Lancer Dreadnought','Black Ops','Marauder','Supercarrier','Carrier','Command Carrier','Force Auxiliary','Attack Battlecruiser']);
 const medium=new Set(['Cruiser','Battlecruiser','Heavy Assault Cruiser','Strategic Cruiser','Command Ship','Drone Cruiser','Armored Cruiser','Strike Battlecruiser','Force Recon Ship','Combat Recon Ship','Heavy Interdiction Cruiser','Logistics','Flag Cruiser','Expedition Command Ship','Combat Battlecruiser']);
 for(const [name,h] of Object.entries(ships)){
  const group=h.shipClass||name;
  h.weaponSize=h.largeTurrets||h.largeLaunchers||large.has(group)?'large':medium.has(group)?'medium':'small';
  if(h.typeID)specialize(name,h,raceIDs[name],skills);
 }
}
module.exports={previousRequirements,apply,prices,expand,applySizes};
