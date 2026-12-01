'use strict';
// Offline adaptations: four HACs and the flexible Praxis. Never mutate base hulls.
function build(ships){const hulls={},items={},recipes={};function add(name,h,price,vol,recipe){h.price=price;h.insurance=Math.floor(price*.6);h.hp=h.shield+h.armor+h.hull;h.referenceSource='https://wiki.eveuniversity.org/'+name;hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]=recipe;}
for(const [name,base,family,slots,hardpoints,droneBay,bandwidth,layer] of [
 ['Sacrilege','Maller','missile',{high:6,medium:4,low:5,rig:1},{turrets:1,launchers:5},100,50,'armor'],
 ['Eagle','Moa','hybrid',{high:5,medium:6,low:4,rig:1},{turrets:5,launchers:0},25,25,'shield'],
 ['Ishtar','Vexor','drone',{high:4,medium:4,low:6,rig:1},{turrets:4,launchers:0},375,125,null],
 ['Muninn','Rupture','missile',{high:5,medium:4,low:6,rig:1},{turrets:0,launchers:5},25,25,'both']]){
 const h=structuredClone(ships[base]),skill=h.faction+' Cruiser';for(const k of ['weaponAttributeBonus','resistanceBonus','reference','referenceSource','referenceStatus'])delete h[k];
 for(const k of ['shield','armor','hull'])h[k]=Math.round(h[k]*2.4);h.dps=245;h.cpu+=165;h.grid+=210;h.cargo=1100;
 Object.assign(h,{shipClass:'Heavy Assault Cruiser',technology:2,slots,hardpoints,droneBay,bandwidth,requires:{[skill]:5,'Heavy Assault Cruisers':1},combatBonus:{skill:'Heavy Assault Cruisers',family, ...(family==='drone'?{}:{size:'medium'}),perLevel:.10},referenceStatus:'Offline HAC role adaptation; no assault damage control, overheating or exact retail traits.'});
 if(layer)h.resistanceBonus={skill,layer,perLevel:layer==='both'?.03:.04};if(name==='Eagle')h.weaponAttributeBonus={skill:'Heavy Assault Cruisers',attribute:'optimal',perLevel:.075};
 add(name,h,15600000,10000,{Tritanium:210000,Pyerite:40000,Mexallon:9000});}
const p=structuredClone(ships.Raven);for(const k of ['combatBonus','weaponAttributeBonus','resistanceBonus','reference','referenceSource','referenceStatus'])delete p[k];Object.assign(p,{faction:'Society of Conscious Thought',shipClass:'Battleship',technology:1,requires:{'Spaceship Command':1},slots:{high:7,medium:7,low:7,rig:1},hardpoints:{turrets:6,launchers:6},shield:2300,armor:2300,hull:2300,cargo:2200,droneBay:225,bandwidth:100,cpu:640,grid:1000,universalWeaponFactor:1.2,droneDamageFactor:1.5,referenceStatus:'Offline flexible battleship: fixed large-weapon and drone bonuses; module skills still enforced.'});add('Praxis',p,12500000,50000,{Tritanium:300000,Pyerite:65000,Mexallon:14000});return {hulls,items,recipes};}
module.exports={build};
