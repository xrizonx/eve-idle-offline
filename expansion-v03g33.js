'use strict';
// Custom offline numerical balance; not retail fitting, Dogma or manufacturing parity.
function build(base){
 const hulls={},items={},recipes={};
 function add(name,h,material){delete h.referenceSource;h.referenceStatus='Role-inspired offline balance; no retail Dogma parity.';h.insurance=Math.floor(h.price*.6);h.hp=h.shield+h.armor+h.hull;hulls[name]=h;items[name]={price:h.price,vol:material,hull:true};items['Packaged '+name]={price:h.price,vol:material,packagedHull:name,marketDepth:2};recipes[name]={Tritanium:Math.ceil(h.price/20),Pyerite:Math.ceil(h.price/120),Salvage:40};}
 for(const [name,parent,price,shield,armor,hull,oreHold,yieldRate,hold,tank,roleFactor] of [
 ['Skiff','Procurer',4200000,1600,1000,950,5000,.04,0,.06,1],
 ['Mackinaw','Retriever',4600000,850,850,900,10000,.04,.08,0,1.12],
 ['Hulk','Covetor',4800000,700,700,650,4500,.06,0,0,1.55]]){
 const h={...structuredClone(base[parent]),price,shield,armor,hull,oreHold,yield:100,technology:2,shipClass:'Exhumer',requires:{'Mining Barge':4,Exhumers:1},miningBonus:{skill:'Exhumers',perLevel:yieldRate,hold,shield:tank,roleFactor}};h.cpu+=40;h.grid+=45;add(name,h,3750);
 }
 for(const [name,parent,price,cargo,shield,armor,hull,rate,travel] of [
 ['Viator','Wreathe',3300000,6200,1300,1200,2100,.06,.65],['Occator','Miasmos',3900000,11000,1800,2200,2900,.08,.95]]){
 const h={...structuredClone(base[parent]),price,cargo,shield,armor,hull,oreHold:0,technology:2,faction:'Gallente',shipClass:name==='Viator'?'Blockade Runner':'Deep Space Transport',requires:{'Gallente Hauler':4,'Industrial Ships':3},haulingBonus:{skill:'Gallente Hauler',cargo:rate,hold:0,travel}};h.cpu+=50;h.grid+=35;add(name,h,20000);
 }
 return {hulls,items,recipes};
}
module.exports={build};
