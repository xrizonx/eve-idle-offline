'use strict';
// Dev99: fixed offline reference prices, calibrated against nominal Jita input
// purchases and after-tax NPC sales. No change to loot tables or hull economics.
const prices=Object.freeze({
 'Damage Control II':110000,'Expanded Probe Launcher I':23600,'Cap Recharger II':92300,
 'Data Analyzer I':9900,'Scan Rangefinding Array I':14600,'Scan Pinpointing Array I':14600,
 'Scan Acquisition Array I':14600,'Relic Analyzer I':10300,'Core Probe Launcher I':10600,
 'Offline Remote Shield Booster I':30200,'Offline Remote Armor Repairer I':30200,'Offline Capacitor Transmitter I':30200
});
function apply(items){for(const [key,price] of Object.entries(prices)){const item=items[key];if(!item||item.hull||item.packagedHull||price>=item.price)throw Error('Invalid module price adjustment '+key);item.price=price;item.productionCostBalanced=true;}}
module.exports={prices,apply};
