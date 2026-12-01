'use strict';
// Offline pirate roles; exact retail Dogma, energy vampire and non-tactical propulsion are not simulated here.
function build(ships){
 const hulls={},items={},recipes={};
 const rows=[
  ['Cruor','Punisher','Blood Raiders','Minmatar','laser',4,3,3,2,0,0,0,['neutralize','Amarr',.15,0],['web','Minmatar',0,.20]],
  ['Garmur','Kestrel',"Mordu's Legion",'Gallente','missile',3,4,3,0,3,0,0,['disrupt','Gallente',0,.15]],
  ['Succubus','Punisher','Sansha Nation','Caldari','laser',3,4,3,2,0,0,0],
  ['Daredevil','Incursus','Serpentis','Minmatar','hybrid',3,3,4,2,0,0,0,['web','Minmatar',.075,0]],
  ['Ashimmu','Omen','Blood Raiders','Minmatar','laser',5,4,6,3,0,40,40,['neutralize','Amarr',.15,0],['web','Minmatar',0,.20]],
  ['Vigilant','Thorax','Serpentis','Minmatar','hybrid',5,4,6,5,0,50,50,['web','Minmatar',.075,0]]
 ];
 for(const [name,base,pirate,second,family,high,medium,low,turrets,launchers,droneBay,bandwidth,primary,secondary] of rows){
  const h=structuredClone(ships[base]),frig=h.shipClass==='Frigate',skill=h.faction+' '+h.shipClass,other=second+' '+h.shipClass,price=frig?3400000:20800000,vol=frig?2500:10000;
  for(const k of ['combatBonus','resistanceBonus','weaponAttributeBonus','repairBonus','ewarBonus','ewarSecondary','reference','referenceSource','referenceStatus'])delete h[k];
  for(const k of ['shield','armor','hull','cpu','grid','dps','cargo'])h[k]=Math.round(h[k]*(k==='cpu'||k==='grid'?1.55:k==='dps'?1.35:k==='cargo'?1.2:1.75));
  Object.assign(h,{price,insurance:Math.floor(price*.6),hp:h.shield+h.armor+h.hull,pirate,requires:{[skill]:3,[other]:3},slots:{high,medium,low,rig:1},hardpoints:{turrets,launchers},droneBay,bandwidth,combatBonus:{skill,family,size:frig?'small':'medium',perLevel:name==='Garmur'?.15:.12},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Custom offline weapons and advanced encounter role; no exact retail stats, nosferatu, overheating or full spatial parity.'});
  const bonus=([type,race,perLevel,rangePerLevel])=>({skill:race+' '+h.shipClass,type,perLevel,rangePerLevel});
  if(primary)h.ewarBonus=bonus(primary);if(secondary)h.ewarSecondary=bonus(secondary);
  if(name==='Succubus')h.afterburnerBonus={skill:other,perLevel:.20};
  hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(price/25),Pyerite:Math.ceil(price/140),Mexallon:Math.ceil(price/650)};
 }return {hulls,items,recipes};
}
function afterburnerMultiplier(s){const h=require('./game').SHIPS[s.shipTypes?.[s.ship]||s.ship],b=h?.afterburnerBonus;return 1+.5*(1+(b?.perLevel||0)*(s.skills?.[b?.skill]||0));}
module.exports={build,afterburnerMultiplier};
