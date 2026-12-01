'use strict';
// Optional local mining risks. No inactive-system simulation; reuse persistent faction patrol custody.
const F=require('./npc-factions'),R=require('./resource-operations'),Living=require('./living-universe');
const INTERVAL=60000;
const risk=s=>!!s.beltThreats&&!s.beltThreats.pending&&R.enabled(s)&&!s.docked&&!s.travel&&!s.site&&!s.mission&&!s.agentState.offer&&!s.enemy&&!s.patrolActive&&(s.activity==='mine'||s.activity==='idle'&&s.drones[s.ship].some(d=>d.resourceFlight?.kind==='mine'&&(d.resourceFlight.repeat||['outbound','work'].includes(d.resourceFlight.phase))));
function next(s,systems){return risk(s)&&systems[s.system].sec<.8?s.beltThreats.nextAt:Infinity;}
function enable(s,clock){if(s.beltThreats||!R.enabled(s)||s.activity!=='idle'||s.travel||s.site||s.mission||s.agentState.offer||s.drones[s.ship].some(d=>d.deployed))throw Error('Enable finite resources, stop operations and recall drones first');s.beltThreats={nextAt:clock+INTERVAL,pending:false};}
function process(s,systems,at,rng,log){const t=s.beltThreats;if(!t)return;if(t.pending){if(!R.active(s)){t.pending=false;if(!s.docked&&!s.travel&&!s.site&&!s.mission&&!s.agentState.offer&&s.factionPatrols?.[s.system]?.hp>0){s.patrolActive=s.system;s.activity='combat';s.elapsed=0;log('Patrol engages after drone recall. Stop or dock to withdraw.');}}return;}
 if(next(s,systems)>at)return;t.nextAt=at+INTERVAL;const sec=systems[s.system].sec,prior=s.factionPatrols?.[s.system];if(prior&&prior.hp===0&&prior.readyAt>at)return;
 const chance=Living.patrolChance(s,systems,s.system,at,sec>=.5?.25:sec>0?.55:.75);if(rng()>=chance)return;
 F.start(s,systems,at,rng);s.activity='idle';s.elapsed=0;log('Hostile belt patrol detected; mining suspended.');if(R.active(s)){delete s.patrolActive;t.pending=true;R.recall(s,{},at);log('Resource drones recalling with any extracted payload; combat begins after they return. Stop to decline engagement.');}else{ s.activity='combat';log('Patrol engages. Stop or dock to withdraw.');}}
function validate(s,systems,clock){const t=s.beltThreats;if(t===undefined)return;if(!t||Object.keys(t).sort().join(',')!=='nextAt,pending'||!R.enabled(s)||!Number.isSafeInteger(t.nextAt)||t.nextAt<0||t.nextAt>clock+INTERVAL||typeof t.pending!=='boolean'||t.pending&&(s.activity!=='idle'||s.docked||s.travel||s.site||s.mission||s.agentState.offer||s.patrolActive||systems[s.system].sec>=.8||!(s.factionPatrols?.[s.system]?.hp>0)||!R.active(s)||s.drones[s.ship].some(d=>d.resourceFlight?.repeat)))throw Error('Invalid belt threat state');}
module.exports={next,enable,process,validate};
