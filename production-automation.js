'use strict';
// Legacy single slot remains readable; seven additional slots, each owning at most one job.
// Procurement is atomic with job installation; no partial purchases or automatic retries.
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const MAX_EXTRA=7,MAX_MONEY=1e12,MAX_Q=1000000;
const get=(s,id)=>id==='legacy'?s.productionPlan:Object.hasOwn(s.productionPlans||{},id)?s.productionPlans[id]:undefined;
const entries=s=>[...(s.productionPlan!==undefined?[['legacy',s.productionPlan]]:[]),...Object.entries(s.productionPlans||{})];
function policy(c,recipe){if(!object(c)||Object.keys(c).some(k=>!['budget','limits'].includes(k))||!integer(c.budget,1,MAX_MONEY)||!object(c.limits)||!Object.keys(c.limits).length)throw Error('Invalid procurement policy');const limits={};for(const [k,l] of Object.entries(c.limits)){if(!Object.hasOwn(recipe,k)||!object(l)||Object.keys(l).some(x=>!['maxPrice','maxQty','maxPerPurchase'].includes(x))||!integer(l.maxPrice,1,1e9)||!integer(l.maxQty,1,MAX_Q)||!integer(l.maxPerPurchase,1,l.maxQty))throw Error('Invalid procurement limit: '+k);limits[k]={...l};}return {budget:c.budget,limits,spent:0,purchased:{},history:[]};}
function validatePolicy(p,recipe){if(!object(p)||Object.keys(p).some(k=>!['budget','limits','spent','purchased','history'].includes(k)))throw Error('Invalid procurement state');policy({budget:p.budget,limits:p.limits},recipe);if(!integer(p.spent,0,p.budget)||!object(p.purchased)||!Object.entries(p.purchased).every(([k,v])=>Object.hasOwn(p.limits,k)&&integer(v,1,p.limits[k].maxQty))||!Array.isArray(p.history)||p.history.length>50||!p.history.every(r=>object(r)&&Object.hasOwn(p.limits,r.item)&&integer(r.qty,1,p.limits[r.item].maxPerPurchase)&&integer(r.cost,1,p.budget)&&r.cost<=r.qty*p.limits[r.item].maxPrice&&integer(r.at,0,Number.MAX_SAFE_INTEGER)))throw Error('Invalid procurement accounting');const cost=p.history.reduce((n,r)=>n+r.cost,0);if(cost>p.spent)throw Error('Invalid procurement history');for(const k of Object.keys(p.limits))if(p.history.filter(r=>r.item===k).reduce((n,r)=>n+r.qty,0)>(p.purchased[k]||0))throw Error('Invalid purchased quantity');}
function validate(s,systems,recipes){if(s.productionPlans!==undefined&&(!object(s.productionPlans)||(Object.keys(s.productionPlans).length>MAX_EXTRA||Object.hasOwn(s.productionPlans,'legacy'))))throw Error('Invalid production plans');const ids=new Set(),jobs=new Set();for(const [id,p] of entries(s)){if(!object(p)||id!=='legacy'&&id!==p.blueprintId||!Object.hasOwn(systems,p.station)||!Object.hasOwn(recipes,p.item)||typeof p.blueprintId!=='string'||p.blueprintId.length>100||ids.has(p.blueprintId)||!integer(p.target,1,100)||!integer(p.batch,1,p.target)||!integer(p.completed,0,p.target)||!integer(p.minWallet,0,Number.MAX_SAFE_INTEGER)||typeof p.autoDeliver!=='boolean'||typeof p.enabled!=='boolean'||typeof p.reason!=='string'||p.reason.length>250||!(p.jobId===null||integer(p.jobId,1,s.jobSeq)))throw Error('Invalid production plan');ids.add(p.blueprintId);if(p.waitForSupply!==undefined&&typeof p.waitForSupply!=='boolean')throw Error('Invalid supply wait mode');if(p.priority!==undefined&&!integer(p.priority,0,9))throw Error('Invalid priority');if(p.procurement!==undefined)validatePolicy(p.procurement,recipes[p.item]);if(p.jobId!==null){const j=s.jobs.find(x=>x.id===p.jobId);if(jobs.has(p.jobId)||!j||j.kind!=='manufacture'||j.item!==p.item||j.blueprintId!==p.blueprintId||j.origin!==p.station||j.runs>p.target-p.completed)throw Error('Invalid production job custody');jobs.add(p.jobId);}}}
function configure(s,a,recipes){const extra=a.type==='productionAdd',id=extra?a.key:'legacy';const current=get(s,id);if(current?.jobId!=null)throw Error('Settle current automated job first');const bp=s.blueprints[a.key],c=a.config;if(!s.docked||s.travel||!Object.hasOwn(s.blueprints,a.key)||bp.location!==s.system||!Object.hasOwn(recipes,bp.recipe))throw Error('Choose a local blueprint while docked');if(extra&&a.key==='legacy'||entries(s).some(([k,p])=>k!==id&&p.blueprintId===a.key))throw Error('Blueprint already belongs to a plan');if(extra&&!current&&Object.keys(s.productionPlans||{}).length>=MAX_EXTRA)throw Error('Production plan limit');if(!object(c)||Object.keys(c).some(k=>!['batch','minWallet','autoDeliver','priority','procurement','waitForSupply'].includes(k))||!integer(a.qty,1,100)||!integer(c.batch,1,a.qty)||!integer(c.minWallet,0,Number.MAX_SAFE_INTEGER)||typeof c.autoDeliver!=='boolean'||c.waitForSupply!==undefined&&typeof c.waitForSupply!=='boolean'||c.priority!==undefined&&!integer(c.priority,0,9))throw Error('Invalid production limits');const p={station:s.system,item:bp.recipe,blueprintId:a.key,target:a.qty,batch:c.batch,completed:0,minWallet:c.minWallet,autoDeliver:c.autoDeliver,enabled:true,jobId:null,reason:'Configured',...(c.waitForSupply===true?{waitForSupply:true}:{}),...(c.priority!==undefined?{priority:c.priority}:{}),...(c.procurement!==undefined?{procurement:policy(c.procurement,recipes[bp.recipe])}:{})};if(extra)(s.productionPlans??={})[id]=p;else s.productionPlan=p;}
function settle(s,j,delivered){const p=entries(s).find(([,p])=>p.jobId===j.id)?.[1];if(!p)return;p.jobId=null;if(delivered){p.completed+=j.runs;p.reason='Delivered '+j.runs+' run(s)';if(p.completed===p.target){p.enabled=false;p.reason='Target reached';}}else{p.enabled=false;p.reason='Job cancelled; resume explicitly';}}
function control(s,type,id='legacy'){id=id||'legacy';const p=get(s,id);if(!p)throw Error('No production plan');if(type==='productionClear'){if(p.jobId!==null)throw Error('Settle current automated job first');if(id==='legacy')delete s.productionPlan;else{delete s.productionPlans[id];if(!Object.keys(s.productionPlans).length)delete s.productionPlans;}}else if(type==='productionPause'){p.enabled=false;p.reason='Paused by player';}else{if(p.completed>=p.target)throw Error('Production target reached');p.enabled=true;p.reason='Resumed';}}
function procure(w,p,missing,env){const pol=p.procurement;if(!pol)throw Error('Missing station materials');for(const [k,n] of Object.entries(missing)){const l=pol.limits[k];if(!l)throw Error('Unauthorized commodity: '+k);if(n>l.maxPerPurchase||n+(pol.purchased[k]||0)>l.maxQty)throw Error('Procurement quantity limit: '+k);const a={type:'marketOrder',key:k,qty:n,side:'buy',mode:'immediate'};const q=env.marketQuote(w,a);if(q.rows.some(r=>r.p>l.maxPrice))throw Error('Procurement price limit: '+k);const cost=q.gross+q.fees+q.escrow;if(!integer(cost,1,MAX_MONEY)||cost>pol.budget-pol.spent)throw Error('Procurement spending limit');if(w.isk-cost<p.minWallet)throw Error('Procurement wallet reserve');env.marketBuy(w,{...a,quote:q.token});pol.spent+=cost;pol.purchased[k]=(pol.purchased[k]||0)+n;pol.history.push({item:k,qty:n,cost,at:Math.round(w.stats.playtime*1000)});if(pol.history.length>50)pol.history.shift();}}
// Only higher-priority, enabled local producers qualify. Strict ordering prevents
// dependency cycles. Future output is indicative, not reserved or guaranteed.
function supplyWait(s,id,p,missing,env){
 if(!p.waitForSupply||!env.output)return [];
 const rows=[];
 for(const [item,qty] of Object.entries(missing)){
  let total=0;const sources=[];
  for(const [otherId,other] of entries(s)){
   if(otherId===id||!other.enabled||other.station!==p.station||(other.priority??0)<=(p.priority??0))continue;
   const job=other.jobId===null?null:s.jobs.find(j=>j.id===other.jobId);
   const committed=job&&env.output(s,other.item,job)===item?job.runs:0;
   const bp=s.blueprints[other.blueprintId];
   const future=bp?.recipe===other.item&&bp.location===other.station&&env.output(s,other.item)===item?Math.min(Math.max(0,other.target-other.completed-(job?.runs||0)),bp.runs===null?100:bp.runs):0;
   const units=committed+future;
   if(units>0){total+=units;sources.push({id:otherId,item:other.item,units});}
  }
  if(total<qty)return [];
  rows.push({item,qty,expected:total,sources});
 }
 return rows;
}
function runOne(s,id,env){const {quote,command,check,slots}=env;let p=get(s,id);if(!p?.enabled)return false;if(p.jobId!==null){const j=s.jobs.find(x=>x.id===p.jobId);if(j?.state!=='ready'||!p.autoDeliver)return false;}const stop=reason=>{p.enabled=false;p.reason=String(reason).slice(0,250);return true;};if(!s.docked||s.travel||s.system!==p.station)return stop('Return to configured station and resume');if(p.jobId===null&&s.isk<p.minWallet)return stop('Minimum wallet reserve');let changed=false;try{if(p.jobId!==null){const w=structuredClone(s);command(w,{type:'deliverJob',jobId:p.jobId});check(w);Object.assign(s,w);p=get(s,id);changed=true;if(!p.enabled)return true;}
if(s.isk<p.minWallet)return stop('Minimum wallet reserve');if(s.jobs.filter(j=>j.state==='active'||j.state==='queued').length+(s.job?1:0)>=slots(s))return changed;const bp=s.blueprints[p.blueprintId];if(!bp||bp.recipe!==p.item||bp.location!==p.station)return stop('Blueprint unavailable');const qty=Math.min(p.batch,p.target-p.completed);const args={blueprintId:p.blueprintId,qty};const q=quote(s,args);if(!q.canInstall&&q.blockers.every(b=>b==='Missing station materials')){const waiting=supplyWait(s,id,p,q.missing,env);if(waiting.length){const reason=('Waiting for supply: '+waiting.map(r=>r.qty+' '+r.item).join(', ')).slice(0,250);if(p.reason===reason)return changed;p.reason=reason;return true;}}if(!q.canInstall&&(!p.procurement||q.blockers.some(b=>b!=='Missing station materials')))return stop(q.blockers.join('; '));const w=structuredClone(s),wp=get(w,id);if(!q.canInstall)procure(w,wp,q.missing,env);if(!quote(w,args).canInstall)throw Error('Manufacturing requirements changed');command(w,{type:'installJob',...args});wp.jobId=w.jobSeq;wp.reason='Manufacturing '+qty+' run(s)';check(w);Object.assign(s,w);return true;}catch(e){return stop(e.message);}}
function run(s,env){let changed=false;for(const [id] of entries(s).sort((a,b)=>(b[1].priority??0)-(a[1].priority??0)))if(runOne(s,id,env))changed=true;return changed;}
// Read-only preview of the first batch using the identical atomic procurement/install path.
// Other plans are deliberately not executed; their future competition is not predicted.
function preview(s,a,recipes,env){
 if(!['legacy','extra'].includes(a.mode))throw Error('Invalid production preview mode');
 const w=structuredClone(s),type=a.mode==='extra'?'productionAdd':'productionConfigure',id=a.mode==='extra'?a.key:'legacy';
 configure(w,{...a,type},recipes);
 const initial=get(w,id),qty=Math.min(initial.batch,initial.target),q=env.quote(w,{blueprintId:initial.blueprintId,qty});
 runOne(w,id,env);
 const p=get(w,id),job=p.jobId===null?null:w.jobs.find(j=>j.id===p.jobId),spent=s.isk-w.isk;
 return {item:p.item,station:p.station,target:p.target,batch:qty,required:q.reserved,missing:q.missing,blockers:q.blockers,
  status:job?'ready-to-start':p.enabled?(p.reason.startsWith('Waiting for supply:')?'waiting-for-supply':'waiting-for-slot'):'blocked',reason:p.reason,estimatedDuration:q.duration,
  purchases:p.procurement?.history||[],estimatedSpend:spent,walletAfter:w.isk,minWallet:p.minWallet,
  budget:p.procurement?.budget??0,waitForSupply:!!p.waitForSupply,supplyDependencies:!job&&p.enabled?supplyWait(w,id,p,q.missing,env):[],competingPlans:entries(s).filter(([k,v])=>k!==id&&v.enabled).length};
}
// Aggregate uninstalled demand per station. Existing jobs already own their reserved inputs.
// No stock reservations, procurement, job transitions or cross-station transfers occur here.
function supplyForecast(s,env){
 const stations=new Map(),plans=[];let paused=0,committedRuns=0,unforecastable=0;
 for(const [id,p] of entries(s)){
  const job=p.jobId===null?null:s.jobs.find(j=>j.id===p.jobId),committed=job?.runs||0;
  committedRuns+=committed;
  const remaining=Math.max(0,p.target-p.completed-committed);
  if(!p.enabled){paused++;continue;}
  const plan={id,item:p.item,station:p.station,priority:p.priority||0,remaining,committed,nextBatch:Math.min(p.batch,remaining),warning:null};plans.push(plan);
  if(!remaining)continue;
  const bp=s.blueprints[p.blueprintId];
  if(!bp||bp.recipe!==p.item||bp.location!==p.station){plan.warning='Blueprint unavailable at configured station';unforecastable++;continue;}
  if(bp.runs!==null&&bp.runs<remaining)plan.warning='Blueprint copy has insufficient runs for full target';
  let terms,next;try{terms=env.terms(s,bp,remaining);next=env.terms(s,bp,plan.nextBatch);}catch(e){plan.warning=String(e.message).slice(0,250);unforecastable++;continue;}
  if(!stations.has(p.station))stations.set(p.station,new Map());const rows=stations.get(p.station);
  for(const [item,required] of Object.entries(terms.reserved)){
   const row=rows.get(item)||{item,required:0,nextRequired:0};row.required+=required;row.nextRequired+=next.reserved[item]||0;rows.set(item,row);
  }
 }
 const groups=[...stations].sort(([a],[b])=>a.localeCompare(b)).map(([station,rows])=>{
  const inv=s.stations[station]||{};
  const materials=[...rows.values()].sort((a,b)=>a.item.localeCompare(b.item)).map(row=>{
   const stock=inv[row.item]||0,missing=Math.max(0,row.required-stock),nextMissing=Math.max(0,row.nextRequired-stock);
   const quote=missing?env.appraisal(s,station,row.item,missing):null;
   return {...row,stock,missing,nextMissing,marketAvailable:quote?quote.available:true,pricedQuantity:quote?.quantity||0,estimatedCost:quote?.available?quote.gross:missing?null:0,marketReason:quote&&!quote.available?quote.reason:null};
  });
  return {station,materials,missingTypes:materials.filter(m=>m.missing>0).length,nextMissingTypes:materials.filter(m=>m.nextMissing>0).length,fullyPriced:materials.every(m=>m.estimatedCost!==null),knownCost:materials.reduce((n,m)=>n+(m.estimatedCost??0),0)};
 });
 return {at:s.last,plans,paused,committedRuns,unforecastable,groups};
}
module.exports={validate,configure,settle,control,run,preview,supplyForecast};
