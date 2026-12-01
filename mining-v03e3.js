'use strict';
// Reference roles from UniWiki individual ship pages; numeric capacities, prices and throughput are offline balance.
const skills={},books={},hulls={};
function skill(name,rank,requires,description,category){const book='Skillbook: '+name;skills[name]={category,rank,requires,description,book};books[book]={price:rank*55000,vol:.01,skillbook:name};}
skill('Mining Frigate',2,{'Spaceship Command':1},'5% Venture mining yield per level (offline implementation); prerequisite for Mining Barge.','Ships');
skill('Astrogeology',3,{Science:4,Mining:4},'5% mining laser yield per level.','Mining');
skill('Mining Barge',4,{Astrogeology:3,Industry:5,'Mining Frigate':3},'Unlocks ORE mining barges and scales their supported individual traits.','Ships');
for(const [name,shield,armor,hull,medium,low,cpu,grid,oreHold,baseYield,rate,hold,shieldRate,roleFactor] of [
 ['Procurer',850,450,500,4,3,310,176,3000,65,.02,0,.06,1],
 ['Retriever',440,440,440,2,3,280,145,5000,65,.03,.05,0,1.10],
 ['Covetor',360,360,350,2,3,255,155,2200,65,.03,0,0,4/3]
]){const price=950000+Math.round((shield+armor+hull)*180);hulls[name]={price,cargo:350,hp:shield+armor+hull,dps:18,yield:baseYield,role:'mine',requires:{'Mining Barge':1},slots:{high:2,medium,low,rig:1},cpu,grid,shield,armor,hull,oreHold,insurance:Math.floor(price*.6),droneBay:name==='Procurer'?50:25,bandwidth:25,faction:'ORE',shipClass:'Mining Barge',technology:1,hardpoints:{turrets:0,launchers:0},miningBonus:{skill:'Mining Barge',perLevel:rate,hold,shield:shieldRate,roleFactor},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Role reviewed. Strip Miner is the inherited Strip Miner I alias; Covetor duration translated to throughput on fixed five-second cycles. Offline HP, capacities and economy. Drone role, ice/gas and range traits deferred.'};}
const level=(s,k)=>s.skills[k]||0;
function laserFactor(s,h,type,list){const astro=1+.05*level(s,'Astrogeology');if(h.miningBonus){if(!list.includes('Strip Miner'))return 0;return astro*(1+h.miningBonus.perLevel*level(s,h.miningBonus?.skill||'Mining Barge'))*h.miningBonus.roleFactor;}if(h.miningLaserBonus){if(!list.some(k=>['Mining Laser I','Mining Laser II','Deep Core Miner'].includes(k)))return 0;const b=h.miningLaserBonus;return astro*(1+b.perLevel*level(s,b.skill))*b.roleFactor;}return astro*(type==='Venture'?1+.05*level(s,'Mining Frigate'):1);}
function holdFactor(s,h){return 1+(h.miningBonus?.hold||0)*level(s,h.miningBonus?.skill||'Mining Barge');}
function shieldFactor(s,h){return 1+(h.miningBonus?.shield||0)*level(s,h.miningBonus?.skill||'Mining Barge');}
module.exports={skills,books,hulls,laserFactor,holdFactor,shieldFactor};
