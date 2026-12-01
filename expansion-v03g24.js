'use strict';
// Custom offline repair drones. They support only living local patrol escorts.
const drones={},items={},recipes={};
for(const [size,vol,hp,amount,price] of [['Light',5,40,5,18000],['Medium',10,75,10,39000],['Heavy',25,150,22,85000]])for(const [label,layer,skill] of [['Shield','shield','Shield Management'],['Armor','armor','Hull Plating']]){
 const name=`Offline ${size} ${label} Repair Drone I`;
 drones[name]={price,vol,bandwidth:vol,hp,yield:0,dps:0,requires:{Drones:size==='Light'?2:size==='Medium'?3:5,[skill]:2},supportLayer:layer,supportAmount:amount};
 items[name]={price,vol,customOffline:true,offlineBlueprint:true,marketDepth:10,tradeProfile:'combat-drones'};
 recipes[name]={Tritanium:100*vol,Pyerite:20*vol,'Miniature Electronics':Math.ceil(vol/5)};
}
module.exports={drones,items,recipes};
