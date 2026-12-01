'use strict';
// Offline role adaptations; no critical mining, covert warp or retail fitting parity.
const skill='Mining Destroyer',book='Skillbook: '+skill;
const skills={[skill]:{category:'Ships',rank:2,requires:{'Mining Frigate':3},description:'Unlocks mining destroyers; improves fitted mining laser yield.',book}};
const books={[book]:{price:110000,vol:.01,skillbook:skill}};
function build(ships){const hulls={},items={...books},recipes={};
function add(name,h,price,vol){Object.assign(h,{price,insurance:Math.floor(price*.6),hp:h.shield+h.armor+h.hull,referenceSource:'https://wiki.eveuniversity.org/'+name.replaceAll(' ','_')});hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(price/25),Pyerite:Math.ceil(price/140),Mexallon:Math.ceil(price/650)};}
const m=structuredClone(ships.Heron);delete m.reference;Object.assign(m,{faction:'Society of Conscious Thought',shipClass:'Exploration frigate',requires:{'Spaceship Command':1},slots:{high:3,medium:3,low:3,rig:1},hardpoints:{turrets:1,launchers:1},cpu:240,grid:85,shield:190,armor:190,hull:200,cargo:350,droneBay:40,bandwidth:15,universalWeaponFactor:1.8,universalWeaponSize:'small',explorationBonus:{fixedScan:.375,virus:10,coreOnly:true},referenceStatus:'Offline core probe and virus bonus, small weapon damage. Covert warp, depot bay, fitting discounts, warp strength and drone durability deferred.'});add('Metamorphosis',m,1500000,2500);
for(const [name,cls,price,hold,base,rate,count,roleFactor,shield,armor,structure] of [
 ['Venture Consortium Issue','Mining Frigate',420000,1500,32,.05,2,1.15,180,100,120],
 ['Pioneer','Mining Destroyer',520000,2500,38,.10,3,1,320,180,230],
 ['Pioneer Consortium Issue','Mining Destroyer',1100000,3400,38,.10,3,1.15,420,240,300]]){
 const sk=cls==='Mining Frigate'?'Mining Frigate':skill;const h={faction:'ORE',shipClass:cls,technology:1,role:'mine',requires:{[sk]:name==='Pioneer'?1:3},slots:{high:count+1,medium:4,low:2,rig:1},hardpoints:{turrets:count,launchers:0},miningLaserLimit:count,cpu:count===2?190:300,grid:count===2?100:150,shield,armor,hull:structure,cargo:350,oreHold:hold,dps:10,yield:base,droneBay:count===2?25:60,bandwidth:count===2?10:20,miningLaserBonus:{skill:sk,perLevel:rate,roleFactor},referenceStatus:'Ordinary mining laser throughput and resource hold, custom offline balance. Consortium bonus is deterministic yield rather than retail critical mining. Ice, warp stability and range traits deferred.'};add(name,h,price,count===2?2500:5000);}
return {hulls,items,recipes};}
module.exports={skills,books,build};
