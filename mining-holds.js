'use strict';
// Base mining capacities for named hulls, checked against UniWiki ship pages.
// Preserve existing general cargo capacity: shrinking it could invalidate a loaded save.
const named=Object.freeze({Venture:5000,'Venture Consortium Issue':6250,Pioneer:8000,'Pioneer Consortium Issue':10000,Procurer:16000,Retriever:27500,Covetor:9000,Skiff:18500,Mackinaw:31500,Hulk:11500,Miasmos:42000,Perseverance:21000,Prospect:12500,Endurance:19000,Porpoise:50000,Orca:150000});
// Legacy/custom types have no retail equivalent; retain distinct offline progression.
const legacy=Object.freeze({Prospector:12500,Barge:16000,'Deep Core Barge':22000,Exhumer:28000,'Heavy Exhumer':40000,'Industrial Command Ship':60000});
function apply(ships){for(const [name,cap] of Object.entries({...named,...legacy})){const h=ships[name];if(!h||h.specialHold||!['mine','transport'].includes(h.role)||cap<h.oreHold||cap<h.cargo*4)throw Error('Invalid mining hold update: '+name);h.oreHold=cap;}for(const [name,h] of Object.entries(ships))if(h.role==='mine'&&!Object.hasOwn(named,name)&&!Object.hasOwn(legacy,name))throw Error('Unaudited mining hull: '+name);}
module.exports={apply,named,legacy};
