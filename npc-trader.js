'use strict';
// One bounded autonomous merchant. Only current NPC orders are executable; no player custody.
const FUND=250000,LIMIT=40,SCAN=32,HISTORY=40,DAY=86400000;
const integer=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const check=(ok,msg)=>{if(!ok)throw Error('Invalid NPC trader '+msg);};
function create(){return {version:1,wallet:FUND,spent:0,earned:0,bought:0,sold:0,completed:0,soldByItem:{},pending:null,recent:[]};}
// Opt-in location authority. Existing version-one accounts retain their exact behaviour.
function enableNavigation(s,systems,fullMarket){const m=s.market,t=m.trader;check(t&&!t.navigation,'merchant navigation already enabled or merchant absent');const location=t.pending?.from||t.recent[0]?.to||s.system;check(Object.hasOwn(systems,location)&&!systems[location].wormholeClass&&fullMarket(m,systems,location),'navigation requires initialized station');t.version=2;t.navigation={id:'merchant-1',location,jumps:0,emptyJumps:0,relocation:null};}
function enablePartial(s){const t=s.market.trader;check(t?.version===2&&t.navigation,'enable merchant navigation first or partial sales already enabled');t.version=3;}
function increment(o,k,n){check(integer(o[k]+n),'accounting limit');o[k]+=n;}
// Match the authoritative NPC quote priority without allocating and sorting arrays per candidate.
function bestQuote(b,side){let best=null;for(const o of b.orders){if(o.owner!=='npc'||o.q<=0||o.side===side)continue;if(!best||(side==='buy'?o.p<best.p:o.p>best.p)||o.p===best.p&&(o.at<best.at||o.at===best.at&&o.priority<best.priority))best=o;}return best;}
// Build a full-cargo liquidation quote from NPC bids only, in price/time order.
// Read-only quote. Legacy merchants require full depth; opt-in v3 can settle available quantities.
function saleQuote(b,qty,opposite){let left=qty,revenue=0;const fills=[];for(const o of opposite(b,'sell')){const q=Math.min(left,o.q);if(!q)break;revenue+=q*o.p;fills.push([o,q]);left-=q;}return {left,revenue,fills};}
function status(m,at,api){const t=m.trader,p=t?.pending,n=t?.navigation;if(!t)return null;if(!p)return {phase:n?.relocation?'repositioning':'searching'};const b=m.books[api.bookKey(p.to,p.item)];if(!b||api.stale(m,b))return {phase:at<p.earliest?'traveling':'awaiting-market',quote:null};const {left,revenue}=saleQuote(b,p.qty,api.opposite),partial=t.version>=3,fillable=p.qty-left;return {phase:at<p.earliest?'traveling':left?'awaiting-liquidity':'awaiting-update',quote:{fillable,revenue:left&&!partial?null:revenue,profit:left&&!partial?null:revenue-fillable*(p.cost/p.qty),...(partial?{partial:true}:{})}};}
function process(s,day,systems,due,api){const m=s.market,t=m.trader;if(!t)return;const {opposite,stale,prune,bookKey,inc}=api;
 const nav=t.navigation;
 if(nav?.relocation){const p=nav.relocation;if(day<p.earliest||!due.has(p.to))return;nav.location=p.to;increment(nav,'jumps',1);increment(nav,'emptyJumps',1);nav.relocation=null;return;}
 // Liquidate at actual arrival prices, even if the planned margin disappeared.
 if(t.pending){const p=t.pending,b=m.books[bookKey(p.to,p.item)];if(day<p.earliest||!due.has(p.to)||!b||stale(m,b))return;
  const partial=t.version>=3,{left,revenue,fills}=saleQuote(b,p.qty,opposite),qty=p.qty-left;
  if(partial&&!p.arrived){check(integer(nav.jumps+1),'navigation limit');nav.location=p.to;increment(nav,'jumps',1);p.arrived=true;}
  if(!qty||left&&!partial||!integer(t.wallet+revenue)||!integer(FUND+t.earned+revenue)||!integer(m.cash.npcPaid+revenue)||!integer(m.goods[p.item].consumed+qty)||!integer(t.completed+1)||!integer(t.sold+qty)||!integer((t.soldByItem[p.item]||0)+qty))return;
  const cost=p.cost/p.qty*qty,expected=p.expected/p.qty*qty;
  for(const [o,q] of fills)o.q-=q;prune(b);b.flow-=qty;inc(m.cash,'npcPaid',revenue);inc(m.goods[p.item],'consumed',qty);increment(t,'wallet',revenue);increment(t,'earned',revenue);increment(t,'sold',qty);inc(t.soldByItem,p.item,qty);increment(t,'completed',1);
  const {arrived,...manifest}=p;t.recent.unshift({...manifest,qty,cost,expected,arrive:day,revenue});if(t.recent.length>HISTORY)t.recent.pop();
  if(left){p.qty=left;p.cost-=cost;p.expected-=expected;}else{t.pending=null;if(nav&&!partial){nav.location=p.to;increment(nav,'jumps',1);}}return;
 }
 // Navigation uses current local quotes across the complete bounded catalog. Legacy
 // accounts retain the rotating window and deterministic historical order.
 const keys=Object.keys(m.goods),start=(Math.floor(day/DAY)*SCAN)%keys.length;
 const sample=nav?keys:Array.from({length:Math.min(SCAN,keys.length)},(_,i)=>keys[(start+i)%keys.length]);
 function opportunity(from){let best=null;const destinations=systems[from].links.filter(to=>due.has(to)).sort();if(!destinations.length)return null;for(const item of new Set([systems[from].ore,...sample])){const src=m.books[bookKey(from,item)];if(!src||stale(m,src))continue;const ask=bestQuote(src,'buy');if(!ask)continue;
  for(const to of destinations){const dst=m.books[bookKey(to,item)];if(!dst||stale(m,dst))continue;const bid=bestQuote(dst,'sell');if(!bid||bid.p<=ask.p)continue;const qty=Math.min(LIMIT,ask.q,bid.q,Math.floor(t.wallet/ask.p));if(!qty)continue;const cost=ask.p*qty,expected=bid.p*qty,margin=expected-cost;if(!integer(t.spent+cost)||!integer(t.bought+qty)||!integer(m.cash.npcReceipts+cost))continue;
   if(!best||margin>best.margin)best={from,to,item,src,ask,qty,cost,expected,margin};
  }
 }return best;}
 let best=null;for(const from of (nav?(due.has(nav.location)?[nav.location]:[]):[...due].sort())){const candidate=opportunity(from);if(candidate&&(!best||candidate.margin>best.margin))best=candidate;}
 if(!best){if(nav&&due.has(nav.location)){const options=systems[nav.location].links.filter(to=>due.has(to)).sort();if(options.length){
  // Inspect reachable fresh markets, not only the immediately adjacent ones.
  // At most one visit per due station; execute only the first real gate hop.
  const visited=new Set([nav.location]),queue=[{at:nav.location,first:null,distance:0}];let choice=null;
  for(let i=0;i<queue.length;i++){const node=queue[i];if(node.distance){const candidate=opportunity(node.at);if(candidate){const score=candidate.margin/(node.distance+1);if(!choice||score>choice.score)choice={first:node.first,score};}}
   for(const at of systems[node.at].links.filter(k=>due.has(k)).sort()){if(visited.has(at))continue;visited.add(at);queue.push({at,first:node.first||at,distance:node.distance+1});}
  }
  const to=choice?.first||options[nav.emptyJumps%options.length];nav.relocation={from:nav.location,to,depart:day,earliest:day+DAY};}}return;}const {from,to,item,src,ask,qty,cost,expected}=best;ask.q-=qty;prune(src);src.flow+=qty;inc(m.cash,'npcReceipts',cost);t.wallet-=cost;increment(t,'spent',cost);increment(t,'bought',qty);t.pending={from,to,item,qty,cost,expected,depart:day,earliest:day+DAY};
}
function validate(s,systems,fullMarket,clock){const m=s.market,t=m.trader;if(t===undefined)return;check(m.convoys&&t&&(t.version===1&&t.navigation===undefined||[2,3,4].includes(t.version)&&t.navigation!==undefined)&&Object.keys(t).filter(k=>k!=='navigation'&&!(t.version===4&&k==='loss')).sort().join(',')==='bought,completed,earned,pending,recent,sold,soldByItem,spent,version,wallet'&&['wallet','spent','earned','bought','sold','completed'].every(k=>integer(t[k]))&&integer(FUND+t.earned)&&t.wallet===FUND+t.earned-t.spent&&t.sold<=t.bought&&t.completed<=t.sold&&t.sold<=t.completed*LIMIT&&t.spent<=m.cash.npcReceipts&&t.earned<=m.cash.npcPaid&&Array.isArray(t.recent)&&t.recent.length===Math.min(HISTORY,t.completed),'state or wallet ledger');
 if(t.version===4){const l=t.loss;check(l&&Object.keys(l).sort().join(',')==='cost,qty,shipments'&&integer(l.qty,1,t.bought)&&integer(l.cost,l.qty,t.spent)&&integer(l.shipments,1,l.qty)&&l.qty<=l.shipments*LIMIT,'loss ledger');}else check(t.loss===undefined,'unexpected loss ledger');
 function shipment(p,complete){check(p&&Object.keys(p).filter(k=>!(!complete&&t.version>=3&&k==='arrived'&&p.arrived===true)).sort().join(',')===(complete?'arrive,cost,depart,earliest,expected,from,item,qty,revenue,to':'cost,depart,earliest,expected,from,item,qty,to')&&Object.hasOwn(systems,p.from)&&Object.hasOwn(systems,p.to)&&systems[p.from].links.includes(p.to)&&!systems[p.from].wormholeClass&&!systems[p.to].wormholeClass&&fullMarket(m,systems,p.from)&&fullMarket(m,systems,p.to)&&Object.hasOwn(m.goods,p.item)&&integer(p.qty,1,LIMIT)&&integer(p.cost,p.qty,p.qty*1000000000)&&p.cost%p.qty===0&&integer(p.expected,p.cost+1,p.qty*1000000000)&&p.expected%p.qty===0&&integer(p.depart,DAY,clock(s))&&p.depart%DAY===0&&p.earliest===p.depart+DAY,'cargo manifest');if(complete)check(integer(p.arrive,p.earliest,clock(s))&&p.arrive%DAY===0&&integer(p.revenue,p.qty,p.qty*1000000000),'sale record');}
 check(t.soldByItem&&typeof t.soldByItem==='object'&&!Array.isArray(t.soldByItem)&&Object.entries(t.soldByItem).every(([k,v])=>Object.hasOwn(m.goods,k)&&integer(v,1)&&v<=m.goods[k].consumed)&&Object.values(t.soldByItem).reduce((a,b)=>a+b,0)===t.sold,'sold item ledger');
 let sold=0,spent=0,earned=0,last=Infinity;const recentItems={};for(const p of t.recent){shipment(p,true);check(p.arrive<last,'history order');last=p.arrive;sold+=p.qty;recentItems[p.item]=(recentItems[p.item]||0)+p.qty;spent+=p.cost;earned+=p.revenue;}if(t.pending!==null)shipment(t.pending,false);check(t.bought===t.sold+(t.pending?.qty||0)+(t.loss?.qty||0)&&sold<=t.sold&&spent+(t.pending?.cost||0)+(t.loss?.cost||0)<=t.spent&&earned<=t.earned&&Object.entries(recentItems).every(([k,v])=>v<=t.soldByItem[k]),'cargo or history totals');if(t.completed<=HISTORY)check(sold===t.sold&&spent+(t.pending?.cost||0)+(t.loss?.cost||0)===t.spent&&earned===t.earned,'complete history totals');
 if(t.navigation!==undefined){const n=t.navigation;const validLocation=k=>typeof k==='string'&&Object.hasOwn(systems,k)&&!systems[k].wormholeClass&&fullMarket(m,systems,k);check(n&&Object.keys(n).sort().join(',')==='emptyJumps,id,jumps,location,relocation'&&n.id==='merchant-1'&&validLocation(n.location)&&integer(n.jumps)&&integer(n.emptyJumps,0,n.jumps)&&n.jumps-n.emptyJumps<=t.completed+(t.pending?.arrived?1:0),'navigation state');if(t.pending)check((t.pending.arrived?t.pending.to:t.pending.from)===n.location&&n.relocation===null&&(!t.pending.arrived||t.version>=3&&t.pending.earliest<=clock(s)),'cargo origin mismatch');if(n.relocation!==null){const r=n.relocation;check(!t.pending&&r&&Object.keys(r).sort().join(',')==='depart,earliest,from,to'&&r.from===n.location&&validLocation(r.to)&&systems[r.from].links.includes(r.to)&&integer(r.depart,DAY,clock(s))&&r.depart%DAY===0&&r.earliest===r.depart+DAY,'empty relocation manifest');}}
}
// Outbound navigation-enabled partial merchants only; arrived cargo is docked and protected.
function contact(s,systems){const t=s.market?.trader,p=t?.pending;if(!t||t.version<3||!p||p.arrived||p.from!==s.system||systems[s.system].sec>=.5||systems[s.system].wormholeClass)return null;return {id:'merchant-1',earliest:p.earliest,item:p.item,qty:p.qty};}
function lose(s,systems,earliest){const c=contact(s,systems);if(!c||c.earliest!==earliest)return null;const t=s.market.trader,p=t.pending;if(t.version===3){t.version=4;t.loss={qty:0,cost:0,shipments:0};}increment(t.loss,'qty',p.qty);increment(t.loss,'cost',p.cost);increment(t.loss,'shipments',1);t.pending=null;return c;}
module.exports={contact,lose,create,process,validate,enableNavigation,enablePartial,status,FUND,LIMIT};
