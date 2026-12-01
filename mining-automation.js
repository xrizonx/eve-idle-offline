'use strict';
// Bounded local-belt automation using existing finite resource, docking and transfer authorities.
// Local travel is an explicitly modeled wait, not a new spatial/navigation simulation.
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const Ice=require('./ice-mining');
const mined=(s,ore)=>Ice.isIce(ore)?s.iceOps?.harvested||0:s.stats.mined;
const phases=['outbound','mining','recall','returning','paused','completed','stopped'];
const active=p=>!!p&&['outbound','mining','recall','returning'].includes(p.phase);
const next=s=>active(s.miningPlan)?s.miningPlan.nextAt:Infinity;
function validate(s,systems){const p=s.miningPlan;if(p===undefined)return;const now=Math.round(s.stats.playtime*1000);if(!p||Array.isArray(p)||!Object.hasOwn(systems,p.system)||systems[p.system].sec<.8||(p.ore!==systems[p.system].ore&&!(Ice.isIce(p.ore)&&s.market?.version>=(p.ore===Ice.WHITE?55:52)))||typeof p.ship!=='string'||p.ship.length>100||!phases.includes(p.phase)||!integer(p.maxTrips,1,20)||!integer(p.maxSeconds,60,86400)||!integer(p.trips,0,p.maxTrips)||!integer(p.mined,0,Number.MAX_SAFE_INTEGER)||!integer(p.unloaded,0,p.mined)||!integer(p.lastMined,0,mined(s,p.ore))||!integer(p.startAt,0,now)||typeof p.useDrones!=='boolean'||typeof p.restart!=='boolean'||typeof p.reason!=='string'||p.reason.length>200||!['','pause','stop','limit'].includes(p.finish)||!(active(p)?integer(p.nextAt,now+1,now+20000):p.nextAt===null))throw Error('Invalid mining plan');if(active(p)&&((!Ice.isIce(p.ore)&&!s.resourceOps)||(Ice.isIce(p.ore)&&p.useDrones)||p.ship!==s.ship||s.system!==p.system||s.travel||s.site||s.mission||s.enemy||s.settings.autoSell))throw Error('Invalid active mining custody');}
function safe(s,env){if(!s.docked||s.travel||s.site||s.mission||s.enemy||s.activity!=='idle'||s.settings.autoSell||env.systems[s.system].sec<.8||s.drones[s.ship].some(d=>d.deployed)||s.exploration?.probes?.length||s.exploration?.warp||s.exploration?.site||s.exploration?.resourceSites?.active||s.exploration?.resourceSites?.pending||s.exploration?.expeditions?.pending||s.exploration?.combatWarp)throw Error('Dock idle in a safe local system, disable auto-sell, stop other operations and recall probes/drones first');
 if(!env.hullAllowed(s))throw Error('Missing hull skills');const ice=env.iceHull(s);if(!ice&&(!env.miningHull(s)||(!env.droneOnly?.(s)&&env.stats(s).yield<=0)))throw Error('Fit eligible mining equipment on a mining hull');if(env.droneOnly?.(s)&&!s.drones[s.ship].some(d=>env.isMiningDrone(d.type)&&env.canUseDrone(s,d.type)))throw Error('Load an eligible mining drone first');if(ice){const v=env.iceView(s);if(!v.eligible||!v.remaining||v.freeBlocks<1||s.skills[Ice.SKILL]<1||s.market?.version<52)throw Error('Ice mining requires a local deposit, eligible skills and room for an ice block');}else{const v=env.oreSurvey(s);if(v.freeMine<1)throw Error('No usable mining hold space');if(!v.asteroids.some(r=>r.remaining>0))throw Error('No eligible local asteroids remain');}const ore=ice?(env.iceView(s).item||Ice.ICE):env.systems[s.system].ore;if((s.ore[ore]||0)+(s.inventory[ore]||0)>0)throw Error('Unload existing local ore or ice before starting a plan');}
function readiness(s,env){try{safe(s,env);return {ready:true,reason:''};}catch(e){return {ready:false,reason:e.message};}}
function configure(s,a,env){if(active(s.miningPlan))throw Error('Stop the current mining plan first');safe(s,env);const c=a.config;if(!c||Array.isArray(c)||Object.keys(c).some(k=>!['maxTrips','maxSeconds','useDrones','restart'].includes(k))||!integer(c.maxTrips,1,20)||!integer(c.maxSeconds,60,86400)||typeof c.useDrones!=='boolean'||typeof c.restart!=='boolean')throw Error('Invalid mining limits');if(env.droneOnly?.(s)&&!c.useDrones)throw Error('Command hull requires mining drones');if(env.iceHull(s)&&c.useDrones)throw Error('Ice mining plans do not support mining drones');if(c.useDrones&&!s.drones[s.ship].some(d=>env.isMiningDrone(d.type)&&env.canUseDrone(s,d.type)))throw Error('Load an eligible mining drone first');const ore=env.iceHull(s)?(env.iceView(s).item||Ice.ICE):env.systems[s.system].ore;if(!Ice.isIce(ore)&&!env.enabled(s))env.command(s,{type:'resourceEnable'});const at=env.clock(s);s.miningPlan={ship:s.ship,system:s.system,ore,maxTrips:c.maxTrips,maxSeconds:c.maxSeconds,useDrones:c.useDrones,restart:c.restart,trips:0,mined:0,unloaded:0,lastMined:mined(s,ore),startAt:at,nextAt:at+5000,phase:'outbound',finish:'',reason:'Preparing local belt trip'};}
function terminate(p,phase,reason){p.phase=phase;p.nextAt=null;p.reason=String(reason).slice(0,200);p.finish='';}
function control(s,type,env){const p=s.miningPlan;if(!p)throw Error('No mining plan');if(type==='miningResume'){if(p.phase!=='paused')throw Error('Only paused plans may resume');safe(s,env);if((Ice.isIce(p.ore))!==env.iceHull(s)||Ice.isIce(p.ore)&&p.ore!==(env.iceView(s).item||Ice.ICE)||p.ship!==s.ship||p.system!==s.system||p.trips>=p.maxTrips||env.clock(s)>=p.startAt+p.maxSeconds*1000)throw Error('Plan ship, system or limits no longer eligible');p.phase='outbound';p.finish='';p.lastMined=mined(s,p.ore);p.nextAt=env.clock(s)+5000;p.reason='Resumed';return;}if(!active(p))throw Error('No running mining plan');p.finish=type==='miningPause'?'pause':'stop';p.reason='Return safely and unload';}
function guard(s,type){if(active(s.miningPlan)&&!['miningPause','miningStop','train','pauseTrain','cancelTrain','moveTrain','pilot'].includes(type))throw Error('Mining automation controls this ship; pause or stop the plan first');}
function run(s,at,env){let p=s.miningPlan;if(!active(p)||at<p.nextAt)return;const schedule=(phase,delay,reason)=>{p.phase=phase;p.nextAt=at+delay;p.reason=reason;};const command=(type,key,extra={})=>env.command(s,{type,key,...extra});const count=()=>{p.mined+=Math.max(0,mined(s,p.ore)-p.lastMined);p.lastMined=mined(s,p.ore);};const beginReturn=()=>{command('stop');if(env.flights(s)){command('resourceRecall');schedule('recall',5000,'Recalling physical mining drones');}else schedule('returning',10000,'Returning to local station');};
 count();if(p.ship!==s.ship||p.system!==s.system||s.travel||s.site||s.mission||s.enemy){terminate(p,'stopped','Ship or local operation changed; recover manually');return;}
 if(!p.finish&&at>=p.startAt+p.maxSeconds*1000)p.finish='limit';
 try{
 if(p.phase==='outbound'){
  if(p.finish){terminate(p,p.finish==='pause'?'paused':p.finish==='limit'?'completed':'stopped','Stopped before departure');return;}
  if(Ice.isIce(p.ore)){const v=env.iceView(s);if(p.ore!==(v.item||Ice.ICE)||!env.iceHull(s)||!v.eligible||!v.remaining||!v.freeBlocks){terminate(p,'completed','No eligible local ice or mining hold space remains');return;}command('undock');command('activity','mine');schedule('mining',5000,'Harvesting '+p.ore);return;}
  const survey=env.oreSurvey(s);if(survey.freeMine<1){terminate(p,'completed','No usable mining hold space remains');return;}const rock=survey.asteroids.find(r=>r.remaining>0);if(!rock){terminate(p,'completed','No eligible local asteroids remain');return;}
  if(!env.droneOnly?.(s)&&env.stats(s).yield<=0){terminate(p,'stopped','Mining equipment unavailable');return;}
  command('undock');command('resourceSelect',rock.id);if(!env.droneOnly?.(s))command('activity','mine');if(p.useDrones)command('resourceLaunch',rock.id,{repeat:true,...(env.droneOnly?.(s)?{distribute:true}:{})});schedule('mining',5000,'Mining '+p.ore);return;
 }
 if(p.phase==='mining'){
  if(Ice.isIce(p.ore)){const v=env.iceView(s);if(p.finish||p.ore!==(v.item||Ice.ICE)||!v.remaining||!v.freeBlocks||!env.iceHull(s)||s.activity!=='mine'){beginReturn();return;}schedule('mining',5000,'Harvesting '+p.ore);return;}
  const v=env.resources(s),rock=v.asteroids.find(r=>r.id===v.selected);
  if(env.droneOnly?.(s)){if(p.finish||v.freeMine<=0||!env.flights(s)){beginReturn();return;}schedule('mining',5000,'Mining with physical drone wing');return;}if(p.finish||v.freeMine<=0||env.stats(s).yield<=0){beginReturn();return;}
  // A depleted rock is not a full hold. Keep mining the same local belt when possible.
  // Never restart a stopped activity for any reason other than an exhausted selected rock.
  if(!rock?.remaining){const target=v.asteroids.find(r=>r.remaining>0);if(target&&['mine','idle'].includes(s.activity)){command('resourceSelect',target.id);if(s.activity==='idle'){
    // Resource drones already in flight prevent an activity restart; let them land first.
    if(env.flights(s)){beginReturn();return;}command('activity','mine');
  }schedule('mining',5000,'Mining next local asteroid');return;}beginReturn();return;}
  if(s.activity!=='mine'){beginReturn();return;}
  schedule('mining',5000,'Mining '+p.ore);return;
 }
 if(p.phase==='recall'){
  if(env.flights(s)){if(env.resources(s).flights.some(f=>f.phase==='blocked')){terminate(p,'stopped','Drone payload blocked; recover manually');return;}schedule('recall',5000,'Recalling physical mining drones');return;}
  schedule('returning',10000,'Returning to local station');return;
 }
 if(p.phase==='returning'){
  // All transfers are staged together so a failed second transfer cannot duplicate or partially settle.
  const w=structuredClone(s);env.command(w,{type:'dock'});let n=0;for(const kind of ['ore','cargo']){const qty=(kind==='ore'?w.ore:w.inventory)[p.ore]||0;if(qty){env.command(w,{type:'transfer',from:{kind},to:{kind:'station'},items:[{key:p.ore,qty}]});n+=qty;}}
  w.miningPlan.unloaded+=n;if(n)w.miningPlan.trips++;Object.assign(s,w);p=s.miningPlan;
  if(p.finish||!p.restart||p.trips>=p.maxTrips||!n){const f=p.finish;terminate(p,f==='pause'?'paused':f==='stop'?'stopped':'completed',f==='pause'?'Paused after safe unload':f==='stop'?'Stopped after safe unload':f==='limit'?'Duration limit reached':!n?'No resource collected':'Trip target reached or restart disabled');return;}
  schedule('outbound',5000,'Preparing next local belt trip');
 }
 }catch(e){if(s.activity==='mine')s.activity='idle';if(env.flights(s)){try{command('resourceRecall');}catch{}}terminate(p,'stopped',e.message);}
}
module.exports={active,next,validate,configure,control,guard,run,readiness};
