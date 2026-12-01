'use strict';
// Dev100: modest 2.5x nominal material cost target for high-margin hulls.
// Keep hull, blueprint basis and packaged commodity reference prices aligned.
const prices=Object.freeze({Bhaalgorn:43150000,Sacrilege:10610000,Eagle:10610000,Ishtar:10610000,Muninn:10610000,Nightmare:43570000,Phantasm:14230000,Stratios:15410000,Vindicator:48320000,Machariel:48630000,Cynabal:15880000,Astero:2600000,Dramiel:2660000,Barghest:50410000,Orthrus:16450000});
function apply(ships,items,packaged){for(const [name,price] of Object.entries(prices)){const hull=ships[name],base=items[name],pack=items[packaged[name]];if(!hull||!base||!pack||pack.packagedHull!==name||hull.price!==base.price||base.price!==pack.price||price>=hull.price)throw Error('Invalid hull rebalance '+name);hull.price=price;base.price=price;pack.price=price;}}
module.exports={prices,apply};
