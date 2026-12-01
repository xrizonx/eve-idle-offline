'use strict';
// Deterministic regional advisories derived from simulation time, never wall time.
// No event queue, RNG consumption, rewards or background timer. Opt-in once per pilot.
const PERIOD=1500000,REGIONS=['The Citadel','Lonetrek','Frontier'];
const clock=s=>Math.round(s.stats.playtime*1000);
function enable(s){if(s.livingUniverse!==undefined||!s.docked||s.travel||s.activity!=='idle')throw Error('Dock idle to enable living universe once');s.livingUniverse={version:1,enabledAt:clock(s)};}
function validate(s){const x=s.livingUniverse;if(x===undefined)return;if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='enabledAt,version'||x.version!==1||!Number.isSafeInteger(x.enabledAt)||x.enabledAt<0||x.enabledAt>clock(s))throw Error('Invalid living universe state');}
function regionOf(sys,k){return sys.reference?.region||(k==='Frontier'?'Frontier':null);}
function eventAt(s,at){if(!s.livingUniverse||at<s.livingUniverse.enabledAt)return null;const slot=Math.floor(at/PERIOD);return {id:slot,region:REGIONS[slot%REGIONS.length],kind:slot%2===0?'interdiction':'patrol',start:Math.max(slot*PERIOD,s.livingUniverse.enabledAt),end:(slot+1)*PERIOD};}
function effect(s,systems,k,at){const sys=systems[k];if(!sys||sys.wormholeClass||sys.sec>=.5||!sys.station)return null;const e=eventAt(s,at);return e&&regionOf(sys,k)===e.region?e.kind:null;}
function outboundBlocked(s,systems,k,at){return effect(s,systems,k,at)==='interdiction';}
function patrolChance(s,systems,k,at,base){const e=effect(s,systems,k,at);return e==='interdiction'?Math.min(.95,base*1.25):e==='patrol'?base*.5:base;}
function view(s,systems){const now=clock(s),event=eventAt(s,now);return {enabled:!!s.livingUniverse,canEnable:!s.livingUniverse&&s.docked&&!s.travel&&s.activity==='idle',period:PERIOD/1000,event,affected:event?Object.keys(systems).filter(k=>effect(s,systems,k,now)):[],local:effect(s,systems,s.system,now),remaining:event?Math.max(0,(event.end-now)/1000):0,marketActivity:!!s.market?.activity,beltThreats:!!s.beltThreats};}
module.exports={enable,validate,eventAt,effect,outboundBlocked,patrolChance,view,PERIOD};
