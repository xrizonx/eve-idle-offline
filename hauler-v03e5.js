'use strict';
// Typed specialized slot retains the schema-6 wire/storage name "ore". Independent general cargo.
// Source: https://wiki.eveuniversity.org/Kryos and /Epithal. Ice and command centers are not yet modeled.
const hulls={};
for(const [name,specialHold,shield,armor,hull,cargo,hold,medium] of [['Kryos','mineral',950,950,1600,550,12000,4],['Epithal','planetary',880,1050,1700,600,11000,4]]){
 const price=800000;hulls[name]={price,cargo,oreHold:hold,specialHold,hp:shield+armor+hull,shield,armor,hull,dps:10,yield:8,role:'transport',requires:{'Gallente Hauler':1},slots:{high:2,medium,low:4,rig:1},cpu:250,grid:150,insurance:480000,droneBay:0,bandwidth:0,faction:'Gallente',shipClass:'Hauler',technology:1,hardpoints:{turrets:0,launchers:1},haulingBonus:{skill:'Gallente Hauler',cargo:0,hold:.1,travel:1},referenceSource:'https://wiki.eveuniversity.org/'+name,referenceStatus:'Retail-inspired 10% specialized capacity per level; offline-balanced statistics. Only modeled mineral/PI cargo; ice and command centers deferred.'};
}
module.exports={hulls};
