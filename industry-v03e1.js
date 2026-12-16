'use strict';
// Retail reference: https://everef.net/types/2047 and /22543, https://wiki.eveuniversity.org/Invention.
// Existing generic T1 identities retained; materials, durations and numerical effects are offline-balanced.
const skills={},books={},items={},modules={},recipes={};
for(const name of ['Nanite Engineering','Molecular Engineering','Laser Physics','Mechanical Engineering','Gallente Encryption Methods']){const book='Skillbook: '+name;skills[name]={category:'Industry',rank:5,description:'Unlocks supported Tech II invention and increases its success chance.',requires:{Science:3},book};books[book]={price:250000,vol:.01,skillbook:name};if(!name.endsWith('Methods'))items['Datacore - '+name]={price:20000,vol:.1};}
const chains={
 'Damage Control':{product:'Damage Control II',science:['Nanite Engineering','Molecular Engineering'],encryption:'Gallente Encryption Methods'},
 'Mining Upgrade':{product:'Mining Laser Upgrade II',science:['Laser Physics','Mechanical Engineering'],encryption:'Gallente Encryption Methods'}
};
modules['Damage Control II']=['low',12,10,{'Hull Plating':4},'resist',.15];
modules['Mining Laser Upgrade II']=['low',20,12,{'Mining Upgrades':4},'yield',.35];
for(const k of Object.keys(modules))items[k]={price:250000,vol:5};
items['Mechanical Parts']={price:2200,vol:1};items['Laser Focusing Crystals']={price:5000,vol:1};items['Symmetry Decryptor']={price:50000,vol:.1};
recipes['Mechanical Parts']={Tritanium:80,Pyerite:12};recipes['Laser Focusing Crystals']={Mexallon:25,'Burned Logic Circuit':1};
recipes['Damage Control II']={'Damage Control':1,'Mechanical Parts':5,'Tripped Power Circuit':2,Mexallon:60};
recipes['Mining Laser Upgrade II']={'Mining Upgrade':1,'Mechanical Parts':8,'Laser Focusing Crystals':8,Mexallon:60};
const byProduct=Object.fromEntries(Object.entries(chains).map(([k,v])=>[v.product,{...v,source:k}]));
const level=(s,k)=>Math.max(0,Math.min(5,s.skills[k]||0));
function canBuild(s,k){return s.skills.Industry>=5&&byProduct[k].science.every(x=>level(s,x)>=1);}
function decryptTerms(d){if(d===false)return {mult:1,outRuns:10,me:2,te:2};if(d===true)return {mult:1.2,outRuns:11,me:4,te:7,item:'Accelerant Decryptor'};if(d==='Symmetry Decryptor')return {mult:1,outRuns:12,me:3,te:6,item:d};throw Error('Invalid decryptor selection');}
function shape(source,d,c=chains[source]){const dt=decryptTerms(d),reserved=Object.fromEntries(c.science.map(x=>['Datacore - '+x,2]));if(dt.item)reserved[dt.item]=1;return {reserved,fee:25000,outRuns:dt.outRuns,me:dt.me,te:dt.te,decryptor:d};}
function inventionTerms(s,bp,d,recipes=chains){const c=recipes[bp.recipe];if(!c||bp.runs===null||bp.runs<1)throw Error('Invention requires an eligible copy with a remaining run');if([...c.science,c.encryption].some(k=>level(s,k)<1))throw Error('Missing invention skills');const dt=decryptTerms(d);return {...shape(bp.recipe,d,c),chance:Math.min(1,.34*(1+c.science.reduce((n,k)=>n+level(s,k),0)/30+level(s,c.encryption)/40)*dt.mult),duration:Math.max(1,240*(1-.05*level(s,'Research'))/s.settings.industryRate)};}
function validateInvention(j,b){const q=shape(j.item,j.decryptor);if(b.runs===null||j.runs!==1||!Number.isFinite(j.roll)||j.roll<0||j.roll>=1||!Number.isFinite(j.chance)||j.chance<.34||j.chance>1||['outRuns','me','te','fee'].some(k=>j[k]!==q[k])||Object.keys(j.reserved).length!==Object.keys(q.reserved).length||Object.entries(q.reserved).some(([k,n])=>j.reserved[k]!==n))throw Error('Invalid invention reservation');}
module.exports={skills,books,items,modules,recipes,chains,byProduct,canBuild,inventionTerms,validateInvention};
