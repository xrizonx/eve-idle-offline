'use strict';
// Independently balanced offline activities, not a full retail Dogma or industry simulation.
// References: https://wiki.eveuniversity.org/Invention, /Research, /Reprocessing, /Compression
const skills={},books={};
for(const [name,rank,description,requires] of [
 ['Metallurgy',3,'5% faster new material-efficiency research per level.',{Science:1}],
 ['Advanced Industry',3,'3% shorter new manufacturing job duration per level.',{Industry:3}],
 ['Reprocessing Efficiency',3,'2% multiplicative station refining yield per level.',{Refining:3}],
 ['High Energy Physics',5,'Required for capacitor equipment invention; improves invention probability.',{Science:3}],
 ['Quantum Physics',5,'Required for capacitor equipment invention; improves invention probability.',{Science:3}],
 ['Amarr Encryption Methods',5,'Required for capacitor equipment invention; improves invention probability.',{Science:3}],
 ['Energy Grid Upgrades',2,'Unlocks Cap Recharger II at level III (CPU reduction remains reference-only).',{'Power Grid Management':2}]
]){const book='Skillbook: '+name;skills[name]={category:'Industry',rank,description,requires,book};books[book]={price:rank*50000,vol:.01,skillbook:name};}
const source='Capacitor Recharger',product='Cap Recharger II',decryptor='Accelerant Decryptor';
const cores={'Datacore - High Energy Physics':2,'Datacore - Quantum Physics':2};
const inventionSkills={'High Energy Physics':1,'Quantum Physics':1,'Amarr Encryption Methods':1};
const modules={[product]:['medium',15,1,{'Energy Grid Upgrades':3},'recharge',.25]};
const items={[product]:{price:170000,vol:5},[decryptor]:{price:50000,vol:.1},...Object.fromEntries(Object.keys(cores).map(k=>[k,{price:20000,vol:.1}]))};
const recipes={[product]:{[source]:1,Tritanium:250,Mexallon:75,'Burned Logic Circuit':2}};
const oreNames=['Veldspar','Scordite','Pyroxeres','Hedbergite','Arkonor'];
const Ice=require('./ice-mining');
const compressed=Object.fromEntries(oreNames.map(k=>['Compressed '+k,k]));
const allCompressed={...compressed,'Compressed Blue Ice':Ice.ICE,'Compressed White Glaze':Ice.WHITE};
function makeItems(legacy){return {...items,...books,...Object.fromEntries(Object.entries(compressed).map(([k,v])=>[k,{price:legacy[v].price,vol:legacy[v].vol*.01}]))};}
const facilities={Maurasi:{yield:.50,compress:true},Niyabainen:{yield:.50,compress:false},Ikuchi:{yield:.50,compress:false},Sobaseki:{yield:.50,compress:true},Jita:{yield:.50,compress:true},Perimeter:{yield:.55,compress:true},'New Caldari':{yield:.50,compress:false},Urlen:{yield:.52,compress:false},Tama:{yield:.55,compress:true},Nourvukaiken:{yield:.55,compress:false},Frontier:{yield:.60,compress:true}};
const level=(s,k)=>Math.max(0,Math.min(5,s.skills[k]||0));
function inventionTerms(s,bp,withDecryptor){if(typeof withDecryptor!=='boolean')throw Error('Invalid decryptor selection');if(bp.recipe!==source||bp.runs===null||bp.runs<1)throw Error('Invention requires an eligible copy with a remaining run');if(Object.entries(inventionSkills).some(([k,n])=>level(s,k)<n))throw Error('Missing invention skills');const chance=Math.min(1,.34*(1+(level(s,'High Energy Physics')+level(s,'Quantum Physics'))/30+level(s,'Amarr Encryption Methods')/40)*(withDecryptor?1.2:1));return {reserved:{...cores,...(withDecryptor?{[decryptor]:1}:{})},fee:25000,duration:Math.max(1,240*(1-.05*level(s,'Research'))/s.settings.industryRate),chance,outRuns:withDecryptor?11:10,me:withDecryptor?4:2,te:withDecryptor?7:2,decryptor:withDecryptor};}
function validateInvention(j,b){if(j.item!==source||b.runs===null||j.runs!==1||!Number.isFinite(j.roll)||j.roll<0||j.roll>=1||!Number.isFinite(j.chance)||j.chance<.34||j.chance>1||typeof j.decryptor!=='boolean'||j.outRuns!==(j.decryptor?11:10)||j.me!==(j.decryptor?4:2)||j.te!==(j.decryptor?7:2)||j.fee!==25000)throw Error('Invalid invention reservation');const reserved={...cores,...(j.decryptor?{[decryptor]:1}:{})};if(Object.keys(j.reserved).length!==Object.keys(reserved).length||Object.entries(reserved).some(([k,v])=>j.reserved[k]!==v))throw Error('Invalid invention materials');}
function stationQuote(s,a,refine,price){const kind=a.kind,k=a.key,n=a.qty; if(!['refine','compress'].includes(kind)||typeof k!=='string'||!Number.isSafeInteger(n)||n<1||n>1000000)throw Error('Invalid processing request');const facility=facilities[s.system],raw=Object.hasOwn(allCompressed,k)?allCompressed[k]:k; if(!facility||!Object.hasOwn(refine,raw))throw Error('Not an eligible ore');const inv=s.stations[s.system]||{};let outputs,gross={},yieldRate=1;const ice=Ice.isIce(raw);if(ice&&!(s.market?.version>=52))throw Error('Expand ice specialist market (Tier 52) first');if((raw===Ice.WHITE||ice&&k!==raw)&&!(s.market?.version>=55))throw Error('Expand regional ice market (Tier 55) first');if(kind==='compress'){if(ice&&!(s.market?.version>=55)||!facility.compress||!Object.hasOwn(allCompressed,'Compressed '+k)||!Object.hasOwn(refine,k))throw Error('Compression unavailable for this ore or station');outputs={['Compressed '+raw]:n};gross={...outputs};}else{if(!ice&&n%100)throw Error('Refining requires multiples of 100 ore units');yieldRate=Math.min(1,facility.yield*(1+.03*level(s,'Refining'))*(1+.02*level(s,'Reprocessing Efficiency'))*(1+require('./skill-effects').processingBonus(s.skills,raw).percent/100));gross=Object.fromEntries(Object.entries(refine[raw]).map(([x,q])=>[x,q*n]));outputs=Object.fromEntries(Object.entries(gross).map(([x,q])=>[x,Math.floor(q*yieldRate)]));}
 // Conservative fee floor covers possible immediate same-station spread, including open market books.
 const prices=(item,side)=>{const orders=s.market?.books[s.system+'|'+item]?.orders||[];const quotes=orders.filter(o=>o.side===side).map(o=>o.p);return side==='sell'?Math.min(price(s,item,true),...quotes):Math.max(price(s,item,false),...quotes);};
 const inputValue=prices(k,'sell')*n,outputValue=Object.entries(outputs).reduce((v,[x,q])=>v+prices(x,'buy')*q,0),fee=Math.max(0,outputValue-inputValue)+Math.ceil(outputValue*.03);
 if(!Number.isSafeInteger(fee)||!Number.isSafeInteger(outputValue))throw Error('Processing value limit');const blockers=[];if(!s.docked||s.travel)blockers.push('Dock at a station');if((inv[k]||0)<n)blockers.push('Insufficient station ore');if(s.isk<fee)blockers.push('Insufficient ISK');for(const [x,q] of Object.entries(outputs))if(!Number.isSafeInteger((inv[x]||0)+q))blockers.push('Inventory limit');return {kind,key:k,qty:n,station:s.system,gross,outputs,losses:Object.fromEntries(Object.entries(gross).map(([x,q])=>[x,q-outputs[x]])),yieldRate,fee,inputValue,outputValue,blockers,canInstall:!blockers.length};}
module.exports={skills,books,source,product,items,recipes,modules,makeItems,compressed,allCompressed,facilities,inventionTerms,validateInvention,stationQuote};
