'use strict';
// Offline one-block recipes; balanced against the local market, not retail batch quantities.
const recipes={},items={};
for(const [name,isotope] of [['Gallente Fuel Block','Oxygen Isotopes'],['Caldari Fuel Block','Nitrogen Isotopes']]){
 recipes[name]={[isotope]:10,'Heavy Water':4,'Liquid Ozone':4,'Coolant':1,'Mechanical Parts':1,'Enriched Uranium':1,'Robotics':1};
 items[name]={price:39000,vol:5,marketGroup:'Fuel blocks'};
}
const enabled=(s,k)=>!Object.hasOwn(items,k)||s.market?.version>=56;
module.exports={items,recipes,enabled};
