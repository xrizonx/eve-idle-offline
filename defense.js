'use strict';
const TYPES=['em','thermal','kinetic','explosive'];
const LAYERS=['shield','armor','hull'];
const FIELDS=['shield','armor','hull','cap'];
const BASE={shield:[0,.2,.4,.5],armor:[.5,.35,.25,.1],hull:[.05,.05,.05,.05]};
function capacitor(b,skills,list,modules){
 const bonus=moduleBonus(list,modules);
 const cap=Math.max(1,Math.round((50+b.hp*.5)*(1+bonus('cap')+.05*(skills['Energy Storage']||0))));
 return {cap,recharge:cap/100*(1+bonus('recharge')+.05*(skills['Energy Recharge']||0))};
}
function totalHP(b,k,bonus){
 return Math.floor(b.hp*(1+.08*(k.Engineering||0)+.03*(k['Shield Operation']||0)+bonus));
}
function layerLimits(s,b,derived,bonus){
 const shieldBase=(b.reference||b.combatBonus||b.miningBonus||b.universalWeaponFactor)?b.shield/b.hp:.4,armorBase=(b.reference||b.combatBonus||b.miningBonus||b.universalWeaponFactor)?b.armor/b.hp:.3;const shield=Math.round(derived.hp*shieldBase*(1+bonus('shield')+.04*(s.skills['Shield Management']||0))*(b.miningBonus?require('./mining-v03e3').shieldFactor(s,b):1));const armor=Math.round(derived.hp*armorBase*(1+bonus('armor')+.04*(s.skills['Hull Plating']||0)));const hull=derived.hp-Math.round(derived.hp*shieldBase)-Math.round(derived.hp*armorBase);
 return {shield,armor,hull};
}
function moduleBonus(list,modules){
 return e=>list.reduce((sum,k)=>sum+(modules[k][4]===e?modules[k][5]:0),0);
}
function resistanceTraining(k){
 return Math.min(.7,.02*((k['Electronic Warfare']||0)+(k['Resistance Training']||0)));
}
function resistances(s,b,derived,bonus){
 const resist={};const common=derived.resist+bonus('resist');for(const l of LAYERS){const total=common+bonus(l+'Resist');const trait=b.resistanceBonus,role=(trait?.layer===l||trait?.layer==='both'&&l!=='hull')?require('./attribute-effects').perLevel(s,trait):0;resist[l]=BASE[l].map(r=>Math.min(.85,role?1-(1-r)*(1-total)*(1-role):r+(1-r)*total));}
 return resist;
}
function patrolHit(d,ship,b,skills,list,modules,raw,profile,risk){
 const resist=resistances({ship,skills,modules:list},b,{resist:resistanceTraining(skills)},moduleBonus(list,modules));
 const before=sum(d);
 for(let i=0;i<TYPES.length;i++)if(profile[i])damage(d,{resist},raw*profile[i],TYPES[i]);
 // Shared HP is integral. Round once per turn after the full damage mix crosses layers.
 for(const key of LAYERS)d[key]=Math.round(d[key]);
 if(!risk)d.hull=Math.max(1,d.hull);
 return before-sum(d);
}
function sharedLimits(ship,b,skills,list,modules){
 const bonus=moduleBonus(list,modules);
 const hp=totalHP(b,skills,bonus('hp'));
 return layerLimits({skills,ship,modules:list},b,{hp},bonus);
}
function limits(s,b,derived,modules){
 const bonus=moduleBonus(s.modules,modules);
 const {shield,armor,hull}=layerLimits(s,b,derived,bonus);
 const {cap,recharge}=capacitor(b,s.skills,s.modules,modules);const resist=resistances(s,b,derived,bonus);return {shield,armor,hull,cap,recharge,resist,shieldRecharge:shield/100*(1+.05*s.skills['Shield Recharge']+bonus('shieldRecharge')),repair:derived.repair};}
function fromHP(hp,lim){let missing=Math.max(0,lim.shield+lim.armor+lim.hull-hp);const out={cap:lim.cap};for(const k of LAYERS){const loss=Math.min(missing,lim[k]);out[k]=lim[k]-loss;missing-=loss;}return out;}
function sum(d){return d.shield+d.armor+d.hull;}
function clamp(d,l){for(const k of FIELDS)d[k]=Math.min(l[k],Math.max(0,d[k]));return d;}
function damage(d,l,raw,type){if(!Number.isFinite(raw)||raw<0||!TYPES.includes(type))throw Error('Invalid damage');let left=raw;for(const k of LAYERS){const multiplier=1-l.resist[k][TYPES.indexOf(type)];const applied=Math.min(d[k],left*multiplier);d[k]-=applied;left=Math.max(0,left-applied/multiplier);if(left<1e-9)break;}return raw-left;}
function regen(d,l,seconds){d.shield=Math.min(l.shield,d.shield+l.shieldRecharge*seconds);d.cap=Math.min(l.cap,d.cap+l.recharge*seconds);}
function spend(d,cost){if(d.cap+1e-9<cost)return false;d.cap=Math.max(0,d.cap-cost);return true;}
module.exports={capacitor,resistanceTraining,patrolHit,totalHP,sharedLimits,TYPES,LAYERS,limits,fromHP,sum,clamp,damage,regen,spend};
