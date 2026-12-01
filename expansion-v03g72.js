'use strict';
// Electronic attack frigates and combat recon cruisers; offline advanced encounters only.
function build(ships){const hulls={},items={},recipes={};for(const [name,base,primary,secondary,slots,hardpoints,bay,bw,family] of [
 ['Sentinel','Crucifier',['neutralize',.15,.20],['tracking',.075,.05],{high:3,medium:4,low:3,rig:1},{turrets:2,launchers:0},60,20,'drone'],
 ['Kitsune','Griffin',['ecm',.20,.15],null,{high:3,medium:5,low:2,rig:1},{turrets:0,launchers:3},0,0,'missile'],
 ['Keres','Maulus',['damp',.075,.075],['disrupt',0,.15],{high:2,medium:5,low:3,rig:1},{turrets:2,launchers:0},10,10,'hybrid'],
 ['Hyena','Vigil',['web',0,.20],['paint',.075,.05],{high:3,medium:4,low:3,rig:1},{turrets:2,launchers:2},0,0,'projectile'],
 ['Curse','Arbitrator',['neutralize',.20,.25],['tracking',.05,.05],{high:5,medium:6,low:4,rig:1},{turrets:2,launchers:3},150,50,'drone'],
 ['Rook','Blackbird',['ecm',.25,.125],null,{high:5,medium:7,low:3,rig:1},{turrets:0,launchers:5},25,25,'missile'],
 ['Lachesis','Celestis',['damp',.075,.075],['disrupt',0,.20],{high:4,medium:7,low:4,rig:1},{turrets:2,launchers:4},50,50,'missile'],
 ['Huginn','Bellicose',['web',0,.30],['paint',.075,.05],{high:5,medium:6,low:4,rig:1},{turrets:3,launchers:3},40,40,'missile']]){
 const h=structuredClone(ships[base]),frig=h.shipClass==='Frigate',skill=frig?'Electronic Attack Ships':'Recon Ships',racial=h.faction+' '+h.shipClass,price=frig?2350000:6900000,vol=frig?2500:10000;
 const bonus=([type,perLevel,rangePerLevel])=>({skill,type,perLevel,rangePerLevel,...(type==='ecm'||type==='damp'?{costReduction:.08}:{})});
 Object.assign(h,{price,insurance:Math.floor(price*.6),shield:Math.round(h.shield*2.4),armor:Math.round(h.armor*2.4),hull:Math.round(h.hull*2.2),cpu:frig?240:460,grid:frig?165:420,dps:frig?35:130,slots,hardpoints,droneBay:bay,bandwidth:bw,technology:2,specialistRole:frig?'Electronic Attack Frigate':'Combat Recon Cruiser',requires:{[racial]:5,[skill]:1},ewarBonus:bonus(primary),combatBonus:{skill:racial,family,perLevel:.05,...(family==='drone'?{}:{size:frig?'small':'medium'})},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Custom offline electronic warfare in advanced encounters; no covert cloak or directional-scan immunity.'});h.hp=h.shield+h.armor+h.hull;if(secondary)h.ewarSecondary=bonus(secondary);
 hulls[name]=h;items[name]={price,vol,hull:true,offlineBlueprint:true};items['Packaged '+name]={price,vol,packagedHull:name,offlineBlueprint:true,marketDepth:2};recipes[name]={Tritanium:Math.ceil(price/25),Pyerite:Math.ceil(price/140),Mexallon:Math.ceil(price/650)};
 }return {hulls,items,recipes};}module.exports={build};
