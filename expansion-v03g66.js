'use strict';
// Role-inspired interceptors: tactical speed, MWD signature and tackle effects.
function build(ships){const hulls={},items={},recipes={};for(const [name,base,family,high,medium,low,turrets,launchers,fleet,droneBay] of [
 ['Crusader','Executioner','laser',4,2,4,4,0,false,0],['Malediction','Executioner','missile',3,3,4,0,3,true,0],
 ['Crow','Condor','missile',4,4,2,0,4,true,0],['Raptor','Condor','hybrid',3,4,3,3,0,false,0],
 ['Taranis','Atron','hybrid',4,3,3,3,0,false,10],['Ares','Atron','hybrid',3,3,4,3,0,true,0],
 ['Claw','Slasher','projectile',4,2,4,3,0,false,0],['Stiletto','Slasher','projectile',3,4,3,2,0,true,0]]){
 const h=structuredClone(ships[base]),skill=h.faction+' Frigate',price=2200000,vol=2500;
 for(const k of ['weaponAttributeBonus','resistanceBonus','reference','referenceSource','referenceStatus'])delete h[k];
 for(const k of ['shield','armor','hull'])h[k]=Math.round(h[k]*1.45);h.hp=h.shield+h.armor+h.hull;h.dps=Math.round(h.dps*1.25);h.cpu+=55;h.grid+=45;
 Object.assign(h,{price,insurance:Math.floor(price*.6),shipClass:'Interceptor',technology:2,slots:{high,medium,low,rig:1},hardpoints:{turrets,launchers},droneBay,bandwidth:droneBay,requires:{[skill]:5,Interceptors:1},combatBonus:{skill,family,size:'small',perLevel:fleet?.08:.12},interceptorBonus:{fleet},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Offline tactical speed, MWD signature, tackle and weapon adaptation; no overheating, warp bubbles or exact retail traits.'});
 if(!fleet)h.weaponAttributeBonus={skill:'Interceptors',attribute:name==='Raptor'?'optimal':'tracking',perLevel:.05};
 hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:45000,Pyerite:9000,Mexallon:2200};}
 return {hulls,items,recipes};}
function mobility(s){const h=require('./game').SHIPS[s.shipTypes?.[s.ship]||s.ship],b=h?.interceptorBonus,l=s.skills?.Interceptors||0;return b?{velocity:1.35+.05*l,mwdSignature:1+2*(1-.15*l),tackleCost:.2,tackleRange:b.fleet?1+.05*l:1}:{velocity:1,mwdSignature:3,tackleCost:1,tackleRange:1};}
module.exports={build,mobility};
