'use strict';
// Names cross-checked against EVE Ref/UniWiki; volumes, prices and recipes are offline balance.
// No official type IDs or retail market prices asserted. These are optional Tier 18 market goods.
const items={},recipes={};
function add(name,price,vol,marketGroup,tradeProfile){items[name]={price,vol,marketGroup,tradeProfile,referenceName:true};}
for(const [name,price] of [
 ['Biocells',2400],['Construction Blocks',2600],['Enriched Uranium',3500],['Fertilizer',1700],['Genetically Enhanced Livestock',3200],['Livestock',2100],['Microfiber Shielding',2900],['Miniature Electronics',2800],['Nanites',3300],['Oxides',2000],['Polyaramids',3100],['Polytextiles',2300],['Rocket Fuel',2800],['Silicate Glass',2500],['Superconductors',3400],['Supertensile Plastics',3000],['Synthetic Oil',2200],['Test Cultures',2500],['Transmitter',2900],['Viral Agent',2700],['Water-Cooled CPU',3600]
])add(name,price,.75,'Refined planetary commodities','refined');
for(const [name,price] of [['Smartfab Units',18500],['Planetary Vehicles',22000],['Guidance Systems',21000],['Camera Drones',17500],['Supercomputers',25000],['Cryoprotectant Solution',19000]])add(name,price,3,'Specialized planetary commodities','specialized');
for(const [name,price] of [['Alloyed Tritanium Bar',750],['Broken Drone Transceiver',640],['Charred Micro Circuit',410],['Conductive Polymer',800],['Contaminated Lorentz Fluid',720],['Contaminated Nanite Compound',680],['Damaged Artificial Neural Network',560],['Defective Current Pump',850],['Fried Interface Circuit',630],['Melted Capacitor Console',920],['Scorched Telemetry Processor',770],['Smashed Trigger Unit',890],['Tangled Power Conduit',710],['Thruster Console',900],['Ward Console',1000]])add(name,price,.1,'Salvage materials','salvage');
for(const [name,price,vol] of [['Antibiotics',325,.2],['Frozen Plant Seeds',400,.5],['Data Sheets',550,.1],['High-Tech Manufacturing Tools',4500,1]])add(name,price,vol,'Industrial and consumer trade goods','trade');
// These two products are intentionally fictional; keep them out of the official-art name resolver.
items['Offline Fullerite Condensate']={price:8500,vol:3,marketGroup:'Wormhole processing',tradeProfile:'wormhole',customOffline:true};
items['Offline Sleeper Composite']={price:18000,vol:2,marketGroup:'Wormhole processing',tradeProfile:'wormhole',customOffline:true};
// Deliberately offline station-manufacturing recipes, not CCP PI schematics.
Object.assign(recipes,{
 'Construction Blocks':{'Reactive Metals':3,'Precious Metals':2},
 'Miniature Electronics':{'Chiral Structures':3,'Reactive Metals':2},
 'Nanites':{'Reactive Metals':3,'Electrolytes':2},
 'Silicate Glass':{'Chiral Structures':3,'Water':2},
 'Superconductors':{'Electrolytes':3,'Precious Metals':2},
 'Water-Cooled CPU':{'Water':3,'Chiral Structures':3},
 'Smartfab Units':{'Construction Blocks':3,'Miniature Electronics':3},
 'Guidance Systems':{'Consumer Electronics':3,'Transmitter':3},
 'Supercomputers':{'Water-Cooled CPU':3,'Consumer Electronics':3},
 'Camera Drones':{'Miniature Electronics':3,'Silicate Glass':3},
 'Cryoprotectant Solution':{'Coolant':3,'Test Cultures':3},
 'Planetary Vehicles':{'Construction Blocks':3,'Mechanical Parts':3},
 'Offline Fullerite Condensate':{'Offline Fullerite Gas':4,Water:2},
 'Offline Sleeper Composite':{'Offline Sleeper Salvage':3,'Offline Fullerite Condensate':1}
});
// Station recipes have no official blueprint counterpart. Do not ask ESI to resolve one.
for(const key of Object.keys(recipes))items[key].offlineBlueprint=true;
// Offline faction pools; not claimed as CCP's drop probabilities. Deterministic by wreck ID,
// no additional RNG draw and legacy wrecks retain their already-persisted material.
const salvagePools={guristas:['Damaged Artificial Neural Network','Fried Interface Circuit','Defective Current Pump'],angel:['Alloyed Tritanium Bar','Thruster Console'],serpentis:['Conductive Polymer','Contaminated Lorentz Fluid'],sansha:['Melted Capacitor Console','Ward Console'],blood:['Contaminated Nanite Compound','Tangled Power Conduit'],rogue:['Broken Drone Transceiver','Smashed Trigger Unit'],mercenary:['Charred Micro Circuit','Scorched Telemetry Processor']};
const salvageFor=(f,id)=>Object.hasOwn(salvagePools,f)?salvagePools[f][id%salvagePools[f].length]:undefined;
const isSalvage=k=>Object.hasOwn(items,k)&&items[k].tradeProfile==='salvage';
module.exports={items,recipes,salvagePools,salvageFor,isSalvage};
