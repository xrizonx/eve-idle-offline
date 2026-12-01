'use strict';
// Role-inspired offline logistics hulls; not retail Dogma. Repair effects only in local patrols.
const hulls={},items={},recipes={};
function build(base){for(const [name,race,layer,amount,cost,cap,shield,armor] of [
 ['Guardian','Amarr','armor',.15,.06,.08,620,1560],['Basilisk','Caldari','shield',.15,.06,.08,1560,620],['Oneiros','Gallente','armor',.18,.08,0,780,1400],['Scimitar','Minmatar','shield',.18,.08,0,1400,780]]){
 const skill=race+' Cruiser',price=4800000,h={...structuredClone(base),price,insurance:2880000,shield,armor,hull:800,hp:shield+armor+800,cpu:380,grid:360,dps:85,requires:{[skill]:4,'Advanced Hulls':3},faction:race,shipClass:'Cruiser',technology:2,hardpoints:{turrets:2,launchers:0},fleetSupportBonus:{skill,amountPerLevel:amount,costReductionPerLevel:cost,layer,capAmountPerLevel:cap},referenceStatus:'Role-inspired offline logistics; local escort support only.'};
 hulls[name]=h;items[name]={price,vol:800,hull:true};items['Packaged '+name]={price,vol:800,packagedHull:name,marketDepth:2};recipes[name]={'Packaged Logistics Ship':1,'Miniature Electronics':12,'Superconductors':8,Salvage:12};
}return {hulls,items,recipes};}
module.exports={build,hulls,items,recipes};
