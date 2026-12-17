'use strict';
const $=id=>document.getElementById(id),status=$('message');let working=false;
async function api(path,body){const r=await fetch('/account/'+path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed');return data;}
async function run(fn){if(working)return;working=true;status.textContent='';
 const pilot=$('economy-pilot'),panel=$('economy-panel');
 pilot.disabled=true;panel.setAttribute('aria-busy','true');
 try{await fn();}catch(e){
  status.textContent=e.message;
  if(panel.open&&panel.contains(document.activeElement))status.scrollIntoView({block:'nearest'});
 }finally{working=false;pilot.disabled=false;panel.removeAttribute('aria-busy');}}
function el(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e;}
async function refresh(){const s=await api('session');$('auth').hidden=!!s.username;$('account').hidden=!s.username;$('world-list').replaceChildren();$('world-slot').replaceChildren();$('world-corp').replaceChildren();$('world-details').replaceChildren();$('world-target').replaceChildren();$('world-invitations').replaceChildren();$('recruit-results').replaceChildren();worldData=null;if(!s.username){$('world-panel').open=false;$('notice-panel').open=false;$('notice-list').replaceChildren();noticeData=null;noticePage=0;$('notice-filter').value='';$('economy-panel').open=false;$('economy-state').replaceChildren();$('economy-book').replaceChildren();$('economy-pilot').replaceChildren();return;}$('welcome').textContent='Welcome, '+s.username;$('slots').replaceChildren();for(let slot=1;slot<=3;slot++){const p=s.pilots.find(p=>p.slot===slot),card=el('article');card.className='lobby-card';card.append(el('span','PILOT SLOT '+slot),el('h3',p?.name||'Empty slot'));if(p){const b=el('button',s.selected===slot?'Resume pilot':'Play pilot');if(p.mode==='shared'){b.textContent='Open shared economy';b.onclick=()=>run(async()=>{$('economy-panel').open=true;await refreshEconomy(slot);$('economy-panel').scrollIntoView({block:'start'});});}else b.onclick=()=>run(async()=>{await api('select',{slot});location.assign('/');});card.append(b);const archive=el('button','Archive pilot…');archive.type='button';archive.className='lobby-archive';archive.onclick=()=>{const name=prompt('Archive this pilot? Type its exact name: '+p.name);if(name===null)return;run(async()=>{await api('archive',{slot,name});await refresh();});};card.append(archive);}else{const f=el('form'),label=el('label','Pilot name'),input=el('input'),b=el('button','Create pilot');input.required=true;input.maxLength=40;input.autocomplete='off';label.append(input);const mode=el('select');for(const [value,text] of [['isolated','Isolated full gameplay'],['shared','Shared economy (experimental)']]){const opt=el('option',text);opt.value=value;mode.append(opt);}const ml=el('label','Pilot mode (permanent)');ml.append(mode);f.append(label,ml,b);f.onsubmit=e=>{e.preventDefault();run(async()=>{await api('create',{slot,name:input.value.trim(),mode:mode.value});await refresh();});};card.append(f);}$('slots').append(card);}const list=$('archives');list.replaceChildren();if(!s.archives?.length)list.append(el('p','No archived pilots.'));for(const p of s.archives||[]){const row=el('div');row.className='lobby-archive-row';row.append(el('strong',p.name));const sel=el('select');for(let slot=1;slot<=3;slot++){if(s.pilots.some(x=>x.slot===slot))continue;const opt=el('option','Slot '+slot);opt.value=String(slot);sel.append(opt);}const b=el('button','Restore');b.disabled=!sel.options.length;b.onclick=()=>run(async()=>{await api('restore',{id:p.id,slot:Number(sel.value)});await refresh();});row.append(sel,b);list.append(row);}if($('world-panel').open)await refreshWorld();if($('notice-panel').open)await refreshNotices();if($('economy-panel').open)await refreshEconomy();}
for(const type of ['login','register','admin','password'])$(type).onsubmit=e=>{e.preventDefault();const f=e.currentTarget,data=Object.fromEntries(new FormData(f));run(async()=>{try{if(type==='admin'&&data.action!=='status'&&!confirm('Apply '+data.action+' to '+data.username+'?'))return;const r=await api(type,data);if(type==='admin')$('admin-result').textContent=JSON.stringify(r,null,2);else await refresh();}finally{f.reset();}});};
$('logout').onclick=()=>run(async()=>{await api('logout',{});await refresh();});
const themes=['default','midnight','contrast'];function theme(t){document.documentElement.dataset.eveTheme=t;try{localStorage.setItem('eve-theme',t);}catch{}}try{theme(themes.includes(localStorage.getItem('eve-theme'))?localStorage.getItem('eve-theme'):'default');}catch{}$('theme').onclick=()=>theme(themes[(themes.indexOf(document.documentElement.dataset.eveTheme)+1)%themes.length]);

let worldData=null;
async function refreshWorld(data){const w=data||await api('world');worldData=w;const list=$('world-list'),slots=$('world-slot'),corps=$('world-corp');list.replaceChildren();slots.replaceChildren();corps.replaceChildren();if(!w.corporations.length)list.append(el('p','No corporations yet.'));for(const c of w.corporations){list.append(el('p',`${c.ticker} · ${c.name} · ${c.members}/32 members · ${w.recruitment.find(r=>r.id===c.id)?.recruiting?'Open':'Closed'}`));const o=el('option',`${c.ticker} — ${c.name}`);o.value=c.id;corps.append(o);}for(const p of w.pilots){const o=el('option',`${p.name} · ${p.ticker||'No corporation'}${p.role?' ('+p.role+')':''}`);o.value=String(p.slot);slots.append(o);}$('world-form').querySelector('button:not([type=button])').disabled=!slots.options.length;renderMembers();}
$('world-refresh').onclick=()=>run(()=>refreshWorld());$('world-panel').ontoggle=()=>{if($('world-panel').open)run(()=>refreshWorld());};$('world-form').onsubmit=e=>{e.preventDefault();const a=Object.fromEntries(new FormData(e.currentTarget));a.slot=Number(a.slot);a.ticker=a.ticker.toUpperCase();if(['open','close'].includes(a.action)){a.open=a.action==='open';a.action='recruitment';}if(['kick','transfer','disband','ban'].includes(a.action)&&!confirm('Confirm '+a.action+'?'))return;run(async()=>{await refreshWorld(await api('world',a));status.textContent='Corporation updated.';});};

function renderMembers(){const invitations=$('world-invitations');invitations.replaceChildren();$('recruit-results').replaceChildren();for(const i of worldData?.invitations||[]){const row=el('div');row.className='lobby-archive-row';row.append(el('strong',`${i.ticker} invitation · Slot ${i.slot}`));for(const [action,label] of [['join','Accept'],['decline','Decline']]){const b=el('button',label);b.type='button';b.onclick=()=>run(async()=>{await refreshWorld(await api('world',{action,slot:i.slot,corporation:i.corporation}));});row.append(b);}invitations.append(row);}const details=$('world-details'),target=$('world-target');details.replaceChildren();target.replaceChildren();const pilot=worldData?.pilots.find(p=>p.slot===Number($('world-slot').value));const corp=worldData?.details.find(c=>c.id===pilot?.corporation);if(!corp)return;const members=el('div');members.className='corp-members';
 details.append(el('h3',corp.ticker+' roster · '+corp.roster.filter(m=>m.active).length+' active'),members);for(const m of corp.roster){const member=el('div');member.append(el('strong',m.name),el('small',m.role+(m.active?'':' · archived')));members.append(member);const opt=el('option',`${m.name} · ${m.role}`);opt.value=m.id;target.append(opt);}for(const [label,entries] of [['Pending invitations',corp.pending||[]],['Banned pilots',corp.bans||[]]]){if(!entries.length)continue;details.append(el('h4',label));for(const m of entries){details.append(el('p',m.name));const opt=el('option',`${m.name} · ${label}`);opt.value=m.id;target.append(opt);}}const audit=el('details');audit.append(el('summary','Recent member activity'));for(const a of corp.audit)audit.append(el('p',`${new Date(a.at).toLocaleString()} · ${a.actor} · ${a.action} ${a.target}`));details.append(audit);}
$('world-slot').onchange=renderMembers;
$('recruit-search').onclick=()=>run(async()=>{const slot=Number($('world-slot').value),results=await api('recruit-search',{slot,query:$('recruit-query').value.trim()}),list=$('recruit-results');list.replaceChildren();if(!results.length)list.append(el('p','No eligible pilots.'));for(const p of results){const row=el('div');row.className='lobby-archive-row';row.append(el('span',p.name+' · '+p.id.slice(0,8)));const b=el('button','Invite');b.type='button';b.onclick=()=>run(async()=>{await refreshWorld(await api('world',{action:'invite',slot,target:p.id}));status.textContent='Invitation sent.';});row.append(b);list.append(row);}});
let noticeCatalog=null,noticeData=null,noticePage=0;const noticePageSize=24;
function renderNotices(){const list=$('notice-list'),filter=$('notice-filter').value.trim().toLowerCase();list.replaceChildren();const results=(noticeData?.list||[]).filter(n=>{const region=noticeCatalog?.systems.find(s=>s.name===n.system)?.region||'';return `${n.item} ${n.system} ${region}`.toLowerCase().includes(filter);});const pages=Math.max(1,Math.ceil(results.length/noticePageSize));noticePage=Math.min(noticePage,pages-1);$('notice-prev').disabled=noticePage===0;$('notice-next').disabled=noticePage>=pages-1;$('notice-page').textContent=`${noticePage+1}/${pages} · ${results.length} notices`;if(!results.length)list.append(el('p','No matching notices.'));for(const n of results.slice(noticePage*noticePageSize,(noticePage+1)*noticePageSize)){const row=el('article');row.className='lobby-card';const region=noticeCatalog?.systems.find(s=>s.name===n.system)?.region||'';row.append(el('strong',`${n.side.toUpperCase()} · ${n.item}`),el('p',`${n.quantity.toLocaleString()} units · ${n.unitPrice.toLocaleString()} ISK/unit · ${n.system} (${region})`),el('p',`${n.name} · expires ${new Date(n.expires).toLocaleString()}`));if(n.mine){const b=el('button','Cancel notice');b.onclick=()=>run(async()=>{await refreshNotices(await api('notices',{action:'cancel',slot:n.slot,id:n.id}));});row.append(b);}list.append(row);}}
async function refreshNotices(data){if(!noticeCatalog){noticeCatalog=await api('notice-catalog');for(const sys of noticeCatalog.systems){const o=el('option',`${sys.name} · ${sys.region}`);o.value=sys.name;$('notice-system').append(o);}for(const item of noticeCatalog.items){const o=el('option');o.value=item;$('notice-items').append(o);}}noticeData=data||await api('notices');const slots=$('notice-slot');slots.replaceChildren();for(const p of noticeData.pilots){const o=el('option',p.name);o.value=String(p.slot);slots.append(o);}$('notice-form').querySelector('button').disabled=!slots.options.length;renderNotices();}
$('notice-panel').ontoggle=()=>{if($('notice-panel').open)run(()=>refreshNotices());};$('notice-refresh').onclick=()=>run(()=>refreshNotices());$('notice-filter').oninput=()=>{noticePage=0;renderNotices();};$('notice-prev').onclick=()=>{noticePage=Math.max(0,noticePage-1);renderNotices();};$('notice-next').onclick=()=>{noticePage++;renderNotices();};$('notice-form').onsubmit=e=>{e.preventDefault();const a=Object.fromEntries(new FormData(e.currentTarget));a.slot=Number(a.slot);a.quantity=Number(a.quantity);a.unitPrice=Number(a.unitPrice);a.action='post';run(async()=>{await refreshNotices(await api('notices',a));status.textContent='Non-binding trade notice posted.';});};
function economyId(){const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');}
async function economyAction(action,extra={}){return api('economy',{pilot:$('economy-pilot').value,item:$('economy-item').value.trim(),action,requestId:economyId(),...extra});}
let fleetHistoryOpen=false,economyDronesOpen=false,economyCatalogLoaded=false,economyFittingOpen=false,economyTrainingOpen=false,economyIndustryOpen=false,economyCommerceOpen=false,economyTreasuryOpen=false,economyWeaponsOpen=false,economyCombatOpen=false;
// One local timer for the currently displayed pilot. No polling or automatic claims.
function patrolVitals({health,maxHealth,patrol}){
 const panel=el('div');panel.className='patrol-vitals';
 const heading=el('section');heading.className='patrol-heading';
 heading.append(el('strong',patrol?.status==='active'?'In combat':'Ship status'));
 panel.append(heading);
 function gauge(key,title,value,limit){
  const row=el('div');row.className='patrol-'+key;
  const bar=el('progress');bar.max=Math.max(1,limit);bar.value=value;bar.setAttribute('aria-label',title);
  const reading=el('strong',value.toLocaleString()+' / '+limit.toLocaleString());
  if(value>0&&value<=limit*.25&&key!=='target')row.classList.add('critical');
  row.append(el('span',title),reading,bar);
  panel.append(row);
 }
 for(const key of ['shield','armor','hull'])gauge(key,key[0].toUpperCase()+key.slice(1),health[key],maxHealth[key]);
 if(patrol?.status==='active'){
  gauge('target',patrol.name,patrol.hp,patrol.maxHp);
  if(patrol.escort!=null)gauge('target',patrol.escort?'Escort':'Escort down · −30% return fire',patrol.escort,10);
  if(patrol.damageProfile){
   const names=['EM','Thermal','Kinetic','Explosive'];
   const profile=el('section');profile.className='patrol-profile';
   const strip=el('div');strip.className='damage-strip';strip.setAttribute('aria-hidden','true');
   profile.append(el('b','Incoming damage'),strip);
   patrol.damageProfile.forEach((n,i)=>{
    if(!n)return;
    const part=el('i'),key=el('span',names[i]+' '+Math.round(100*n)+'%');
    part.style.flexGrow=n;part.className=key.className='damage-'+i;
    strip.append(part);profile.append(key);
   });
   panel.append(profile);
  }
  const label=el('strong',(patrol.waves>1?'Wave '+patrol.wave+' / '+patrol.waves+' · Final bounty':patrol.risk?'Bounty':'Standard patrol')+' · '+patrol.bounty.toLocaleString()+' ISK');
  label.className=patrol.risk?'patrol-risk':'patrol-reward';heading.append(label);if(patrol.risk)heading.firstChild.textContent='Hull at risk';
 }
 return panel;
}
function pilotClock(serverNow){
 const origin=performance.now(),tasks=new Set();
 let timer;
 function tick(){
  const now=serverNow+(performance.now()-origin);
  for(const job of tasks)if(!job.node.isConnected||!job.update(now))tasks.delete(job);
  if(tasks.size)timer=setTimeout(tick,500);
 }
 return (node,update)=>{
  if(!update(serverNow))return;
  tasks.add({node,update});
  if(!timer)timer=setTimeout(tick,500);
 };
}
function remainingTime(ms){
 const seconds=Math.max(0,Math.ceil(ms/1000));
 return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
let industryDraft={};
async function refreshEconomy(slot){if(!economyCatalogLoaded){const c=await api('notice-catalog');for(const item of c.items){const o=el('option');o.value=item;$('economy-items').append(o);}economyCatalogLoaded=true;}const sel=$('economy-pilot'),previous=sel.value,state=$('economy-state'),book=$('economy-book');
 const showing=state.dataset.pilot;
 let r,v;
 try{
  r=await api('economy');
  const selected=(slot?r.pilots.find(p=>p.slot===slot):r.pilots.find(p=>p.id===previous))||r.pilots[0];
  if(selected)v=await economyAction('view',{pilot:selected.id});
 }catch(error){
  if(showing)sel.value=showing;
  throw error;
 }
 const focus=document.activeElement,anchor=state.contains(focus)?focus.closest('#economy-state > details'):null;
 const offset=anchor?.getBoundingClientRect().top;
 sel.replaceChildren();for(const p of r.pilots){const o=el('option',p.name+' · '+p.station);o.value=p.id;sel.append(o);}if(slot){sel.value=r.pilots.find(p=>p.slot===slot)?.id||sel.value;}else if(r.pilots.some(p=>p.id===previous))sel.value=previous;state.dataset.pilot=sel.value;state.replaceChildren();book.replaceChildren();$('economy-order').querySelector('button').disabled=!sel.value;if(!sel.value){state.append(el('p','Create a shared-economy pilot in an empty slot.'));return;}if(anchor&&showing===sel.value){
  const index=[...anchor.classList].find(k=>k.startsWith('pilot-')||k==='skill-library');
  requestAnimationFrame(()=>{
   const next=index&&state.querySelector('.'+index);
   if(!next||!state.isConnected||state.dataset.pilot!==showing)return;
   next.open=true;
   if(document.activeElement===document.body)next.querySelector('summary')?.focus({preventScroll:true});
   window.scrollBy(0,next.getBoundingClientRect().top-offset);
  });
 }
 const watch=pilotClock(v.now);
 const f=v.flight;
 const inventory=el('details'),stockSearch=el('input'),stores=el('div');
 inventory.className='pilot-stock';inventory.open=true;
 stockSearch.type='search';stockSearch.placeholder='Filter station and ship items';
 stockSearch.setAttribute('aria-label',stockSearch.placeholder);
 stores.className='stock-stores';
 const locations=[['Station stock',v.inventory],['Ship stock',f.cargo]];
 function drawStock(){
  const term=stockSearch.value.trim().toLowerCase();
  stores.replaceChildren();
  for(const [title,items] of locations){
   const section=el('section'),list=el('ul');
   const matches=items.filter(item=>item.asset.toLowerCase().includes(term));
   section.append(el('h4',title+' · '+matches.length+(term?' / '+items.length:'')));
   for(const item of matches){
    const row=el('li');
    row.append(el('span',item.asset+(item.hold?' · '+item.hold:'')),el('b','× '+item.amount.toLocaleString()));
    list.append(row);
   }
   section.append(matches.length?list:el('small',items.length?'No matching items':'Empty'));
   stores.append(section);
  }
 }
 stockSearch.oninput=drawStock;drawStock();
 inventory.append(el('summary','Inventory · '+f.system),stockSearch,stores);
 const bridge=pilotBridge(v,state,watch);
 if(f.docked){
  const overview=el('div');overview.className='station-overview';
  const tiles=[['Stock lines','.pilot-stock'],['Jobs ready','.pilot-industry'],['Incoming trades','.pilot-commerce'],['Contract','.pilot-missions']];
  const values=tiles.map(([label,selector])=>{
   const tile=el('button'),value=el('strong');tile.type='button';
   tile.append(el('small',label),value);
   tile.onclick=()=>bridge.querySelector('[data-section="'+selector+'"]')?.click();
   overview.append(tile);return value;
  });
  bridge.querySelector('nav').before(overview);
  const jobs=f.industry.jobs.filter(j=>j.station===f.system),offers=v.commerce.pending.filter(t=>t.recipient===v.pilot&&t.station===f.system),contract=f.missions.current;
  watch(overview,now=>{
   const ready=jobs.filter(j=>j.readyAt<=now).length,incoming=offers.filter(t=>t.expires>now).length;
   const expired=contract&&(contract.expired||contract.expires<=now);
   [v.inventory.length,ready,incoming,contract?expired?'Expired':contract.status:'Browse'].forEach((value,i)=>{
    if(values[i].textContent!==String(value))values[i].textContent=String(value);
   });
   return ready<jobs.length||incoming>0||!!(contract?.expires&&!expired);
  });
 }
 state.append(bridge,inventory);
const inCombat=f.combat?.patrol?.status==='active';const controls=el('section'),routes=el('div');
controls.className='flight-routes';routes.className='route-list';
controls.append(el('h3',f.travel?'In transit · '+f.travel.destination:'Navigation · '+f.system));
function button(label,action,extra={},disabled=false){const b=el('button',label);b.type='button';b.dataset.flightAction=action;b.disabled=disabled;b.onclick=()=>run(async()=>{await economyAction(action,extra);await refreshEconomy();});(action==='jump'?routes:controls).append(b);return b;}
if(f.travel){controls.append(el('p','Travelling to '+f.travel.destination+' · Arrival: '+new Date(f.travel.readyAt).toLocaleTimeString()));const arrive=button('Complete arrival','arrive');
 watch(arrive,now=>{
  const left=f.travel.readyAt-now;arrive.disabled=left>0;
  arrive.textContent=left>0?'Arrival in '+remainingTime(left):'Complete arrival';return left>0;
 });}else{button(f.docked?'Undock':'Dock',f.docked?'undock':'dock',{},!!v.readyAt||inCombat||!!f.exploration.pending);if(!f.docked){
 for(const path of f.passages||[]){
  const shortcut=button((path.expires?'Shortcut to ':path.back?'Return to ':'Enter ')+path.system+(path.expires?' · closes '+new Date(path.expires).toLocaleTimeString():'')+(path.locked?' · Astrometrics '+path.level+' + Core Probe Launcher I':' · '+f.travelMs/1000+'s'),'jump',{system:path.system},!!path.locked||!!v.readyAt||inCombat||!!f.exploration.pending);
  if(path.expires)watch(shortcut,now=>{
   if(now<path.expires)return true;
   shortcut.disabled=true;shortcut.textContent='Closed · '+path.system;return false;
  });
 }
 for(const system of f.links)button('Jump to '+system+' ('+f.travelMs/1000+'s)','jump',{system},!!v.readyAt||inCombat||!!f.exploration.pending);}
 if(routes.childElementCount){
  const search=el('input');search.type='search';search.placeholder='Find destination';search.setAttribute('aria-label',search.placeholder);
  const empty=el('small','No matching destinations');empty.hidden=true;
  search.oninput=()=>{
   const term=search.value.trim().toLowerCase();
   for(const b of routes.children)b.hidden=!b.textContent.toLowerCase().includes(term);
   empty.hidden=!!routes.querySelector('button:not([hidden])');
  };
  controls.append(search,routes,empty);
 }
}state.append(controls);
const fleets=el('details');fleets.className='pilot-fleets';fleets.open=!!v.fleets.fleet;const fg=v.fleets,group=fg.fleet,plan=fg.plan;fleets.append(el('summary','Shared fleet'+(group?' · '+group.name:'')),el('p','All members must be undocked in the origin system and explicitly consent to the same gate destination. Consent expires after 60 seconds and any flight action revokes it.'));
function fleetButton(label,action,args={},disabled=false){const b=el('button',label);b.type='button';b.disabled=disabled;b.onclick=()=>run(async()=>{if(action==='fleet-risk-ready'&&!confirm('Accept a loss-enabled group patrol in '+f.hull+'? Defeat destroys this ship and can cost you cargo and modules.'))return;
 await economyAction(action,{...(group?{fleet:group.id}:{}),...args});await refreshEconomy();});return b;}
if(f.freight)fleets.append(el('p','Sealed convoy cargo · '+f.freight.amount+' units'+' · Remaining stops '+(f.route?.map(x=>x.destination+' × '+x.units+' '+(x.asset??f.freight.asset)).join(' → ')||f.freight.destination)));
if(!group){const create=el('button','Create fleet…');create.type='button';create.onclick=()=>{const name=prompt('Fleet name (3–40 characters)');if(name!==null)run(async()=>{await economyAction('fleet-create',{name});await refreshEconomy();});};fleets.append(create);for(const i of fg.incoming){const r=el('div');r.append(el('span',i.name+' · invitation'),fleetButton('Accept','fleet-accept',{fleet:i.fleet}),fleetButton('Decline','fleet-decline',{fleet:i.fleet}));fleets.append(r);}}
else{const leader=group.leader===v.pilot;
 const roster=el('div');roster.className='fleet-roster';
 fleets.querySelector('summary').after(metrics([
  ['Members',fg.roster.length+' / '+fg.limit],
  ['In '+f.system,fg.roster.filter(m=>m.system===f.system).length],
  ['Ready',fg.roster.filter(m=>m.ready).length+' / '+fg.roster.length]
 ]),roster);
 for(const m of fg.roster){
  const r=el('div'),identity=el('div'),badge=el('small',m.ready?'Ready':'Not ready');
  r.className='fleet-member';badge.className=m.ready?'is-ready':'';
  identity.append(el('strong',m.name+(m.pilot===group.leader?' · Leader':'')),el('small',m.system||'Unavailable'));
  r.append(identity,badge);
  if(leader&&m.pilot!==v.pilot)r.append(fleetButton('Remove','fleet-kick',{target:m.pilot}),fleetButton('Make leader','fleet-transfer',{target:m.pilot},!m.active));roster.append(r);}if(leader){for(const n of fg.nearby)fleets.append(fleetButton('Invite '+n.name,'fleet-invite',{target:n.id}));for(const i of fg.outgoing)fleets.append(fleetButton('Revoke invitation to '+i.name,'fleet-revoke',{target:i.pilot}));if(!f.docked&&!f.travel&&!inCombat&&!v.readyAt&&!f.exploration.pending){
 for(const system of f.links)fleets.append(fleetButton('Plan jump to '+system,'fleet-plan',{system}));
 for(const path of f.passages||[]){
  const label=path.expires?'Plan shortcut to ':'Plan fleet passage to ';
  fleets.append(fleetButton(label+path.system+(path.back?' · Return':' · Each pilot needs Astrometrics '+path.level+' and a launcher'),'fleet-plan',{system:path.system},!!path.locked));
 }
}}if(leader&&!plan&&!f.docked&&!f.travel&&!v.readyAt&&!inCombat&&!f.exploration.pending&&!f.drones.flight)
 fleets.append(fleetButton('Plan fleet mining','fleet-mine-plan',{}),fleetButton('Plan four-wave blockade','fleet-blockade-plan',{},!f.combat.available),fleetButton('Plan three-wave siege','fleet-siege-plan',{},!f.combat.available),fleetButton('Plan two-wave assault','fleet-assault-plan',{},!f.combat.available),fleetButton('Plan group patrol','fleet-patrol-plan',{},!f.combat.available),fleetButton('Plan loss-enabled patrol','fleet-risk-plan',{},!f.combat.available));
 if(leader&&f.docked&&!plan&&v.inventory.length&&f.links.length){
  const item=el('select'),dest=el('select'),qty=el('input'),send=el('button','Propose convoy');
  item.setAttribute('aria-label','Freight item');dest.setAttribute('aria-label','Convoy destination');
  qty.type='number';qty.min=1;qty.max=1000000;qty.value=1;qty.setAttribute('aria-label','Units per carrier');
  for(const r of v.inventory){const opt=el('option',r.asset+' × '+r.amount);opt.value=r.asset;item.append(opt);}
  for(const system of f.links)dest.append(el('option',system));
  const more=el('button','Add stop'),back=el('button','Remove last'),routeBox=el('div'),route=[dest],amounts=[qty],items=[item],total=el('p');
  more.type=back.type='button';
  function nextStops(){
   const visited=[f.system,...route.map(d=>d.value)];
   return (fg.graph?.[visited.at(-1)]||[]).filter(s=>!visited.includes(s));
  }
  function updateLoad(){
   const load=amounts.reduce((sum,input)=>sum+Number(input.value),0);
   send.disabled=amounts.some(input=>!input.value||!input.validity.valid);
   total.textContent=send.disabled?'Enter 1–1,000,000 whole units at each stop':load+' units per ship · '+load*fg.roster.length+' units total';
  }
  function drawRoute(){
   routeBox.replaceChildren(...route.map((d,i)=>{
    const row=el('div');row.className='lobby-archive-row';
    row.append(el('span','Stop '+(i+1)),d,items[i],amounts[i]);return row;
   }));more.disabled=route.length>=5||!nextStops().length;back.disabled=route.length===1;
   updateLoad();
   route.forEach((d,i)=>{d.onchange=()=>{route.splice(i+1);amounts.splice(i+1);items.splice(i+1);drawRoute();};});
  }
  more.onclick=()=>{const pick=el('select');pick.setAttribute('aria-label','Stop '+(route.length+1));
   for(const name of nextStops())pick.append(el('option',name));route.push(pick);
   const cargo=item.cloneNode(true);cargo.value=items.at(-1).value;cargo.setAttribute('aria-label','Freight at destination '+route.length);items.push(cargo);
   const input=qty.cloneNode();input.value=amounts.at(-1).value;input.setAttribute('aria-label','Carrier quantity at destination '+route.length);input.oninput=updateLoad;amounts.push(input);drawRoute();};
  back.onclick=()=>{route.pop();amounts.pop();items.pop();drawRoute();};qty.oninput=updateLoad;drawRoute();
  send.type='button';send.onclick=()=>run(async()=>{
   await economyAction('fleet-haul-plan',{fleet:group.id,asset:item.value,quantity:Number(qty.value),system:dest.value,assets:items.map(x=>x.value),quantities:amounts.map(x=>Number(x.value)),stops:route.slice(1).map(d=>d.value)});await refreshEconomy();
  });
  fleets.append(el('p','Convoy · Split your station stock equally across all docked ships, including yours. Enter units per carrier per stop. Completing arrival starts the next leg.'),routeBox,more,back,total,send);
 }
 if(plan){fleets.append(el('p',(plan.units?'Convoy to '+plan.route.map((name,i)=>name+' × '+(plan.quantities?.[i]??plan.units)+' '+(plan.assets?.[i]??plan.asset)).join(' → ')+' per ship · '+(plan.route.reduce((sum,_,i)=>sum+(plan.quantities?.[i]??plan.units),0)*fg.roster.length)+' total. Dispatch undocks and jumps every carrier. The leader receives freight on each arrival.':plan.blockade?'Four-wave blockade · Three siege waves followed by a cruiser. Its surge can defeat a full-health Corvette in one turn. Rotate attackers or counter the escort to avoid a 40% repeat-hit penalty. Health and cooldowns carry over. One final bounty for surviving contributors. Standard loss rules.':plan.siege?'Three-wave siege · Health and cooldowns carry over. Final escort alternates capacitor siphons and surges and can regroup once at half HP. One final bounty for surviving contributors. Standard loss rules.':plan.assault?'Two-wave assault · Defeat a raider and a stronger frigate. Health and cooldowns carry over. Surviving contributors earn one final bounty. Standard loss rules.':plan.risk?'Loss-enabled fleet patrol · Defeat destroys your ship. Surviving contributors receive a bounty and a personal wreck.':plan.patrol?'Group patrol · Shared target, individual turns. Contribute and stay through victory for bounty and mission credit.':plan.duration?'Mine in '+plan.origin+' · '+plan.duration/1000+' s · Targets assigned by remaining stock. Collect your own ore.':plan.origin+' → '+plan.destination)+' · expires '+new Date(plan.expires).toLocaleTimeString()));const ready=fg.roster.find(m=>m.pilot===v.pilot)?.ready;fleets.append(fleetButton(ready?'Withdraw consent':plan.units?'Consent to convoy':plan.blockade?'Consent to four waves':plan.siege?'Consent to three waves':plan.assault?'Consent to two waves':plan.risk?'Accept ship loss risk…':plan.patrol?'Consent to patrol':plan.duration?'Consent to mining':'Consent to jump','fleet-'+(ready?'unready':plan.blockade?'blockade-ready':plan.siege?'siege-ready':plan.assault?'assault-ready':plan.risk?'risk-ready':'ready'),{plan:plan.id,ship:f.activeShip},!ready&&(!!f.docked!==!!plan.units||!!f.travel||inCombat||!!v.readyAt||!!f.exploration.pending||f.system!==plan.origin)));if(leader)fleets.append(fleetButton(plan.units?'Dispatch convoy':plan.blockade?'Launch four-wave blockade':plan.siege?'Launch three-wave siege':plan.assault?'Launch two-wave assault':plan.risk?'Engage loss-enabled fleet patrol':plan.patrol?'Engage group patrol':plan.duration?'Start fleet mining':'Execute fleet jump',plan.units?'fleet-haul':plan.blockade?'fleet-blockade':plan.siege?'fleet-siege':plan.assault?'fleet-assault':plan.risk?'fleet-risk-patrol':plan.patrol?'fleet-patrol':plan.duration?'fleet-mine':'fleet-jump',{plan:plan.id},fg.roster.length<2||!fg.roster.every(m=>m.ready)),fleetButton('Cancel plan','fleet-cancel',{plan:plan.id}));}if(leader){const b=fleetButton('Disband fleet','fleet-disband');b.onclick=()=>{if(confirm('Disband the entire fleet?'))run(async()=>{await economyAction('fleet-disband',{fleet:group.id});await refreshEconomy();});};fleets.append(b);}else fleets.append(fleetButton('Leave fleet','fleet-leave'));}state.append(fleets);

const hangar=el('details');hangar.append(el('summary','Hangar & shipyard ('+f.ships.length+'/'+f.shipLimit+')'));const uninsured=f.ships.filter(s=>!s.insured||!s.insured.current||s.insured.current.expires<=Date.now());if(f.docked&&uninsured.length){const bi=el('button','Insure all · '+uninsured.reduce((n,s)=>n+(s.insured?.options?.find(o=>o.tier==='basic')?.premium||0),0).toLocaleString()+' ISK');bi.type='button';bi.disabled=v.wallet<uninsured.reduce((n,s)=>n+(s.insured?.options?.find(o=>o.tier==='basic')?.premium||0),0);bi.onclick=()=>run(async()=>{await economyAction('insure-all',{tier:'basic'});await refreshEconomy();});hangar.append(el('small','Uninsured ships: '+uninsured.map(s=>s.hull).join(', ')),bi);}for(const ship of f.ships){const line=el('div');line.className='lobby-archive-row';line.append(el('span',ship.hull+' · '+ship.system+(ship.active?' · Active':' · Parked')+' · '+ship.cargo.length+' cargo stacks'));if(!ship.active&&f.docked&&ship.system===f.system){const b=el('button','Board ship');b.type='button';b.onclick=()=>run(async()=>{await economyAction('select-ship',{ship:ship.id});await refreshEconomy();});line.append(b);const pack=el('button','Repackage…');pack.type='button';pack.disabled=!!ship.repackReason;pack.title=ship.repackReason||'Convert empty parked ship into one packaged hull';pack.onclick=()=>{if(confirm('Repackage '+ship.hull+' into station stock? This removes the assembled ship.'))run(async()=>{await economyAction('repackage-ship',{ship:ship.id,asset:'Packaged '+ship.hull});await refreshEconomy();});};line.append(pack);if(ship.repackReason)line.append(el('span',ship.repackReason));const ins=ship.insured;if(ins){const active=ins.current;if(active){line.append(el('small','Insured · '+active.tier+' · '+active.payout.toLocaleString()+' ISK payout · expires '+new Date(active.expires).toLocaleString().slice(0,16)));}else{for(const tier of ['basic','standard','premium']){const o=ins.options.find(x=>x.tier===tier);if(!o)continue;const btn=el('button','Insure '+tier+' · '+o.premium.toLocaleString()+' ISK');btn.type='button';btn.disabled=v.wallet<o.premium;btn.onclick=()=>run(async()=>{await economyAction('insure-ship',{ship:ship.id,tier});await refreshEconomy();});line.append(btn);}const expired=ins.options.find(x=>!x.active&&x.expires<=Date.now());if(expired){const rbtn=el('button','Renew '+expired.tier+' · '+Math.ceil(expired.basis*INSURANCE[expired.tier][0]).toLocaleString()+' ISK');rbtn.type='button';rbtn.disabled=v.wallet<expired.premium;rbtn.onclick=()=>run(async()=>{await economyAction('renew-insurance',{ship:ship.id});await refreshEconomy();});line.append(rbtn);}}}const xfer=v.commerce?.pendingTransfers||[];const pending=xfer.find(t=>t.ship===ship.id);if(pending){line.append(el('small','Transfer to '+pending.recipientName+' · expires '+new Date(pending.expires).toLocaleString().slice(0,16)));const btn=el('button','Cancel transfer');btn.type='button';btn.onclick=()=>run(async()=>{await economyAction('ship-transfer-cancel',{trade:pending.id});await refreshEconomy();});line.append(btn);}else if(v.commerce?.nearby.length){const btn=el('button','Transfer ship…');btn.type='button';btn.onclick=()=>{const tgt=prompt('Transfer '+ship.hull+' to pilot name?');if(!tgt)return;const recipient=v.commerce.nearby.find(p=>p.name===tgt);if(!recipient){alert('Pilot not found or not docked here.');return;}if(confirm('Transfer '+ship.hull+' to '+tgt+'? They must accept at this station.'))run(async()=>{await economyAction('ship-transfer-offer',{target:recipient.id,ship:ship.id});await refreshEconomy();});};line.append(btn);}}hangar.append(line);}shipBrowser(v,state,hangar);if(f.docked){for(const offer of f.shipOffers){const packed=v.inventory.find(x=>x.asset==='Packaged '+offer.hull);if(!packed)continue;const line=el('div');line.className='lobby-archive-row';line.append(el('span',packed.asset+' × '+packed.amount));const assemble=el('button','Assemble ship…');assemble.type='button';assemble.disabled=f.ships.length>=f.shipLimit;assemble.onclick=()=>{if(confirm('Consume one '+packed.asset+' and park the assembled ship here?'))run(async()=>{await economyAction('assemble-ship',{asset:packed.asset});await refreshEconomy();});};line.append(assemble);hangar.append(line);}}state.append(hangar);
if(f.inPod){const pod=el('details');pod.append(el('summary','Pod state · No active ship'),el('p','Your ship was destroyed. You are in a pod at '+f.system+'. Activate a clone at any station with a clone facility to receive a new Corvette.'),el('p','Clone activation costs 50,000 ISK · 24-hour cooldown between activations.'));const stations=Object.keys(SYSTEMS||{}).filter(s=>SYSTEMS[s].station).sort();const sel=el('select');sel.setAttribute('aria-label','Clone station');for(const s of stations){if(s===f.system)continue;sel.append(el('option',s));}const btn=el('button','Activate clone · 50,000 ISK');btn.type='button';btn.onclick=()=>run(async()=>{await economyAction('activate-clone',{station:sel.value});await refreshEconomy();});pod.append(sel,btn);state.append(pod);}
if(f.autopilot){const ap=el('details');ap.append(el('summary','Autopilot · '+f.autopilot.destination),el('p','Route: '+f.autopilot.route.join(' → ')),el('p','Travel continues automatically on arrival. Dock to change or cancel.'));const btn=el('button','Cancel autopilot');btn.type='button';btn.onclick=()=>run(async()=>{await economyAction('cancel-autopilot');await refreshEconomy();});ap.append(btn);state.append(ap);}
if(f.killHistory&&f.killHistory.length){const kh=el('details');kh.append(el('summary','Kill history · '+f.killHistory.length+' entries'));const list=el('div');list.className='lobby-list';for(const k of f.killHistory){const row=el('div');row.className='lobby-archive-row';row.append(el('span',k.victimHull+' lost to '+k.killerHull+' · '+k.system+' · '+new Date(k.at).toLocaleString().slice(0,16)));list.append(row);}kh.append(list);state.append(kh);}
if(f.publicWrecks&&f.publicWrecks.length){const pw=el('details');pw.append(el('summary','Public wrecks · '+f.publicWrecks.length+' available'),el('p','Wrecks older than 1 hour are open to any pilot.'));const plist=el('div');plist.className='lobby-list';for(const w of f.publicWrecks){const row=el('div');row.className='lobby-archive-row';row.append(el('span',w.hull+' · '+w.system+' · '+new Date(w.expires).toLocaleString().slice(0,16)));plist.append(row);}pw.append(plist);state.append(pw);}
function masteryLabel(m){
 if(!m)return '';
 return ' · '+m.skill+' '+m.level+'/5'+(m.specialty?' · '+m.specialty+' '+m.specialtyLevel+'/5':'')+' · +'+m.percent+'% module damage';
}
const fitting=el('details');fitting.open=economyFittingOpen;fitting.ontoggle=()=>{economyFittingOpen=fitting.open;};fitting.append(el('summary','Ship fitting · '+f.fitting.modules.length+' modules'));
const resources=el('div'),slots=el('div');
resources.className='console-grid';slots.className='console-grid slot-board';
for(const [key,label] of [['cpu','CPU'],['grid','Power grid']]){
 const used=f.fitting.used[key],max=f.fitting.capacity[key],card=el('div'),bar=el('progress');
 bar.max=max||1;bar.value=used;bar.setAttribute('aria-label',label);
 if(max&&used/max>=.8)bar.style.setProperty('--bar','#f1c779');
 card.append(el('small',label),el('strong',used+' / '+max.toFixed(1)),bar,el('small',(max-used).toFixed(1)+' free'));
 resources.append(card);
}
fitting.append(resources,slots);if(v.community)fitting.append(crystalBay(v));
for(const slot of ['high','medium','low','rig']){
 const used=f.fitting.used[slot],max=f.fitting.capacity[slot],card=el('div');
 card.append(el('small',slot+' slots'),el('strong',used+' / '+max),levelTrack(used,max));
 slots.append(card);
 if(used)fitting.append(el('h4',slot+' · '+used+'/'+max));
 for(const m of f.fitting.modules.filter(m=>m.slot===slot)){const row=el('div');row.className='lobby-archive-row';row.append(el('span',m.asset+masteryLabel(m.mastery)));const b=el('button','Unfit to station');b.type='button';b.disabled=!f.docked||!!v.readyAt;b.onclick=()=>run(async()=>{await economyAction('unfit-module',{asset:m.asset,slot:m.slot,position:m.position,ship:f.activeShip});await refreshEconomy();});row.append(b);fitting.append(row);}}
if(f.docked){const search=el('input');search.placeholder='Search module or skill';search.setAttribute('aria-label','Search module or skill');const sel=el('select');sel.setAttribute('aria-label','Equipment module');const desc=el('p');const buy=el('button','Buy 1…'),fit=el('button','Fit from station');const preview=el('button','Preview fit'),train=el('button','View module training path'),result=el('p');
 result.setAttribute('role','status');let revision=0;
 preview.type=train.type=buy.type=fit.type='button';
 preview.onclick=()=>run(async()=>{
  const token=revision,asset=sel.value;
  const info=await economyAction('fit-preview',{ship:f.activeShip,asset});
  if(token!==revision)return;
  if(info.reason){result.textContent=info.reason;fit.disabled=true;return;}
  const cap=f.fitting.capacity;
  result.textContent=(info.eligible?'Compatible':'Training needed')+' · After fitting '+asset+
   ' · CPU '+info.used.cpu+'/'+Number(cap.cpu.toFixed(2))+' · PG '+info.used.grid+'/'+Number(cap.grid.toFixed(2))+
   ' · Cargo '+info.holds.cargo.toLocaleString()+' m³ · Gate travel '+info.travelMs/1000+' s'+
   (info.maxHealth?' · Max HP after fit · Shield '+info.maxHealth.shield+' · Armor '+info.maxHealth.armor+' · Hull '+info.maxHealth.hull:'')+
   (info.moduleFactor?' · Hull and training ×'+Number(info.moduleFactor.toFixed(4))+' module damage':'');
 });
 function describe(){
  revision++;result.textContent='';
  const selected=f.fitting.offers.find(x=>x.asset===sel.value);
  preview.disabled=!selected;train.hidden=!selected||selected.eligible;
  train.onclick=()=>state.querySelector('.skill-library').showPlan(selected.asset,selected.requires);
 const m=f.fitting.offers.find(x=>x.asset===sel.value);desc.textContent=m?`${m.slot} · CPU ${m.cpu} · PG ${m.grid} · ${m.stock} in station · ${m.price.toLocaleString()} ISK · ${m.eligible?'Skills ready':'Requires '+Object.entries(m.requires).map(([k,n])=>k+' '+n).join(', ')}`+masteryLabel(m.mastery):'No matching equipment';buy.disabled=!m||!!v.readyAt||v.wallet<m.price;fit.disabled=!m||!!v.readyAt||!m.stock||!m.eligible;}function options(){const prev=sel.value;sel.replaceChildren();for(const m of f.fitting.offers.filter(x=>(x.asset+' '+(x.mastery?.skill||'')+' '+(x.mastery?.specialty||'')).toLowerCase().includes(search.value.toLowerCase()))){const o=el('option',m.asset);o.value=m.asset;sel.append(o);}if([...sel.options].some(x=>x.value===prev))sel.value=prev;describe();}search.oninput=options;sel.onchange=describe;options();buy.onclick=()=>{const m=f.fitting.offers.find(x=>x.asset===sel.value);if(m&&confirm('Purchase '+m.asset+' for '+m.price.toLocaleString()+' ISK into station inventory?'))run(async()=>{await economyAction('buy-module',{asset:m.asset,quantity:1,price:m.price,ship:f.activeShip});await refreshEconomy();});};fit.onclick=()=>run(async()=>{await economyAction('fit-module',{asset:sel.value,ship:f.activeShip});await refreshEconomy();});const filters=el('div');filters.className='fit-filters';filters.append(search,sel);
 fitting.append(filters,desc,preview,train,result,buy,fit);}
fitting.classList.add('pilot-fit');state.append(fitting);
const patrolRack=el('div');patrolRack.className='patrol-rack';
const weapons=el('details');weapons.open=economyWeaponsOpen;weapons.ontoggle=()=>{economyWeaponsOpen=weapons.open;};weapons.append(el('summary','Weapon magazines · '+f.weapons.length+' fitted'),el('p','Load from station or ship cargo. Practice shots consume ordinary ammunition, not reusable crystals, and grant no rewards. Reload and cooldown timers update automatically.'));
for(const w of f.weapons){const line=el('div');line.className='lobby-archive-row';line.append(el('span',w.asset+' · '+w.slot+' '+(w.position+1)+' · '+(w.ammo||'Empty')+' '+w.quantity+'/'+w.capacity));const args={ship:f.activeShip,slot:w.slot,position:w.position,weapon:w.asset};const until=Math.max(w.reloadAt,w.readyAt),poweredAt=w.energyAt===null?Infinity:(w.energyAt||0);let locked=true;const select=el('select');select.setAttribute('aria-label','Compatible ammunition');for(const x of w.compatible){if(w.quantity&&x.asset!==w.ammo)continue;const o=el('option',x.asset+' · station '+x.station+' / cargo '+x.cargo);o.value=x.asset;select.append(o);}const src=el('select');src.setAttribute('aria-label','Ammo source');for(const x of f.docked?['station','cargo']:['cargo']){const o=el('option',x);o.value=x;src.append(o);}const load=el('button','Load magazine');load.type='button';const describe=()=>{const x=w.compatible.find(x=>x.asset===select.value);load.disabled=locked||!x||w.quantity>=w.capacity||!(x[src.value]>0);};select.onchange=src.onchange=describe;describe();load.onclick=()=>run(async()=>{const x=w.compatible.find(x=>x.asset===select.value);await economyAction('load-ammo',{...args,asset:x.asset,source:src.value,quantity:Math.min(w.capacity-w.quantity,x[src.value])});await refreshEconomy();});const unload=el('button','Unload to station');unload.type='button';unload.disabled=locked||!f.docked||!w.quantity;unload.onclick=()=>run(async()=>{await economyAction('unload-ammo',{...args,asset:w.ammo});await refreshEconomy();});const automatic=el('input');automatic.type='checkbox';automatic.checked=w.autoReload;automatic.setAttribute('aria-label','Automatically reload '+w.asset+' from ship cargo');automatic.onchange=()=>run(async()=>{await economyAction('set-auto-reload',{...args,enabled:automatic.checked});await refreshEconomy();});const automaticLabel=el('label','Auto reload from cargo');automaticLabel.prepend(automatic);const fire=el('button',inCombat?'Fire at patrol':'Practice fire');fire.type='button';fire.disabled=locked||f.docked||!w.ready;fire.onclick=()=>run(async()=>{await economyAction(inCombat?'fire-patrol':'practice-fire',{...args,asset:w.ammo,...(inCombat?{encounter:f.combat.patrol.id}:{})});await refreshEconomy();});line.append(select,src,load,unload,automaticLabel);
const readiness=el('small');let escortFire;
if(inCombat){
 const slot=el('div');slot.className='patrol-slot';
 slot.append(el('strong',w.asset+' · '+(w.position+1)),el('span',(w.ammo||'Empty')+' · '+w.quantity+'/'+w.capacity),readiness,fire);
 const target=f.combat.patrol;
 if(target.escort&&(target.web||target.sensor)){
  escortFire=el('button','Intercept escort');escortFire.type='button';slot.append(escortFire);
  escortFire.onclick=()=>run(async()=>{await economyAction('fire-patrol',{...args,asset:w.ammo,encounter:target.id,target:'escort'});await refreshEconomy();});
 }
 patrolRack.append(slot);
}else line.append(readiness,fire);
watch(fire,now=>{
 locked=!!f.travel||!!v.readyAt||now<until;
 describe();unload.disabled=locked||!f.docked||!w.quantity;
 fire.disabled=locked||f.docked||!w.quantity||now<poweredAt;
 if(escortFire)escortFire.disabled=fire.disabled;
 readiness.textContent=(w.cost?Number(w.cost.toFixed(2))+' GJ · ':'')+(now<until?(now<w.reloadAt?'Reloading ':'Cooldown ')+remainingTime(until-now):!w.quantity?'Load ammunition':f.docked?'Docked':poweredAt===Infinity?'Insufficient capacity':now<poweredAt?'Charging '+remainingTime(poweredAt-now):'Ready');
 return now<until||(poweredAt!==Infinity&&now<poweredAt);
});
weapons.append(line);}const weaponRefresh=el('button','Refresh weapon status');weaponRefresh.type='button';weaponRefresh.onclick=()=>run(()=>refreshEconomy());weapons.append(weaponRefresh);state.append(weapons);
const combat=el('details');combat.open=economyCombatOpen||inCombat;combat.ontoggle=()=>{economyCombatOpen=combat.open;};const combatState=f.combat,patrol=combatState.patrol;combat.classList.add('combat-console');
combat.append(el('summary','NPC patrol · '+(patrol?.status||'Available')),patrolVitals(combatState));
if(combatState.history?.length){const log=el('details');log.append(el('summary','Recent combat record · '+combatState.history.length));for(const entry of combatState.history){const row=el('p');row.textContent=entry.faction+' · '+entry.result+' · '+entry.system+' · '+entry.waves+' wave'+(entry.waves===1?'':'s')+' · '+(entry.risk?'Hull at risk · ':'')+entry.bounty.toLocaleString()+' ISK · '+new Date(entry.finished_at).toLocaleString();log.append(row);}combat.append(log);}
const rules=el('details');
rules.append(el('summary','Patrol rules and loss risks'),el('p','Each nonlethal attack triggers a response. Destroying the escort cuts return fire by 30%. There are no offline attacks. Standard defeat leaves 1 hull HP and drones recall at 1 HP. Loss-enabled patrols can destroy drones and your hull. You return in an empty Corvette and have 24 hours to recover the wreck.'));
combat.append(rules);
function metrics(entries){
 const strip=el('dl');strip.className='pilot-metrics';
 for(const [title,value] of entries){
  const cell=el('div');cell.append(el('dt',title),el('dd',String(value)));strip.append(cell);
 }
 return strip;
}
if(patrol?.groupSize)combat.append(metrics([['Pilots',patrol.groupSize],['Damage',patrol.contributed],['Repairs',patrol.repaired],['EW assists',patrol.jams||0]]));
if(combatState.capacitor){
 const {charge,cap,recharge}=combatState.capacitor,stamp=v.now;
 const bar=el('progress'),status=el('span'),row=el('div');
 bar.max=cap;bar.setAttribute('aria-label','Ship capacitor');row.className='patrol-energy';
 row.append(status,bar);combat.querySelector('.patrol-vitals').append(row);
 watch(bar,now=>{
  const current=Math.min(cap,charge+Math.max(0,now-stamp)*recharge/1000);
  bar.value=current;
  status.textContent='Capacitor '+current.toFixed(1)+' / '+cap+' GJ · +'+Number(recharge.toFixed(2))+' GJ/s';
  return current<cap;
 });
}
if(patrol?.events?.length){
 const history=el('details');
 history.open=fleetHistoryOpen;history.ontoggle=()=>{fleetHistoryOpen=history.open;};
 history.append(el('summary','Earlier fleet actions · '+(patrol.events.length-1)));
 for(const [i,e] of patrol.events.entries()){
  const parts=['Wave '+e.wave,e.actor];
  if(e.asset)parts.push(e.asset);
  if(e.ally)parts.push('Supporting '+e.ally);
  if(e.action==='retreat-patrol')parts.push('Withdrew');
  if(e.damage!=null)parts.push((e.target==='escort'?'Escort':'Primary')+' −'+e.damage+' HP');
  if(e.bonus)parts.push('Includes +'+e.bonus+' bonus');
  if(e.signal)parts.push('ECM '+e.signal);
  if(e.action==='convert-signal')parts.push('Converted ECM charge');
  if(e.dampen)parts.push('Dampening '+e.dampen+'%');
  if(e.web||e.paint)parts.push('Fleet bonus +'+(e.web||e.paint)+'%');
  if(e.tackle)parts.push('Escort suppressed × '+e.tackle);
  if(e.sensor)parts.push('Sensor boost +'+e.sensor+'%');
  if(e.repair||e.transfer)parts.push(e.layer+' +'+(e.repair||e.transfer));
  if(e.recovered)parts.push('Capacitor +'+e.recovered);
  if(e.jammed)parts.push('Retaliation blocked');
  if(e.overload)parts.push('ECM overload −'+e.overload+' escort HP');
  if(e.adapted)parts.push('Repeat-hit penalty');
  if(e.surge)parts.push('Surge');
  if(e.interference)parts.push('Interference −'+e.interference+'%');
  if(e.mitigation)parts.push('Return fire −'+e.mitigation+'%');
  if(e.drained)parts.push('Siphon −'+Number(e.drained.toFixed(1))+' GJ');
  if(e.regroup||e.escortRepair)parts.push('Enemy restored '+(e.regroup||e.escortRepair)+' HP');
  if(e.incoming)parts.push('Received '+e.incoming+' damage');
  if(e.next)parts.push('Wave '+e.next+' started');
  if(e.victory)parts.push('Victory');
  if(e.defeated)parts.push('Defeated');
  const row=el('p',parts.join(' · '));
  if(i===0)combat.append(row);else history.append(row);
 }
 if(patrol.events.length>1)combat.append(history);
}
if(inCombat){
 if(patrol.escort&&f.weapons.length)combat.append(el('p',patrol.web||patrol.sensor?'Intercept escort · Up to 5 base damage plus active bonuses. Uses one turn without drone assist.':'Use a web or sensor boost to intercept the escort with a fitted weapon.'));
 combat.append(patrolRack);
 const neutralized=patrol.disruption==='neutralize';
 if(patrol.turretBonus||patrol.missileBonus)combat.append(el('p',[patrol.turretBonus?'Turrets +'+patrol.turretBonus+'%':'',patrol.missileBonus?'Missiles +'+patrol.missileBonus+'%':''].filter(Boolean).join(' · ')));
 if(patrol.wave===4&&patrol.escort)combat.append(el('p',patrol.adapted?'Escort locked on you · −40% primary damage. Rotate attackers, boost sensors, paint the target, jam or suppress the escort.':'Clear shot · The escort adapts to consecutive primary hits by the same pilot.'));
 if(patrol.interference)combat.append(el('p','Escort interference · Direct fire −'+patrol.interference+'% this turn. Use drones, boost sensors or suppress the escort.'));
 if(!neutralized&&patrol.wave===3&&patrol.escort&&!patrol.regrouped)combat.append(el('p','At half HP the escort restores 10% of maximum HP once. Tackle, jam or destroy the escort to prevent regrouping.'));
 if(patrol.tackle)combat.append(el('p','Escort suppressed · '+patrol.tackle+' turns remaining'));
 if(patrol.paint||patrol.web)combat.append(el('p','Fleet bonus +'+(patrol.paint||patrol.web)+'% on the next '+(patrol.paint?'primary hit':'hit')));
 if(!neutralized&&!patrol.tackle&&patrol.wave>=2&&patrol.escort>0){
  const interval=patrol.wave===3?2:3;
  combat.append(el('p',patrol.surge?(patrol.disruption==='tracking'||patrol.signal>=patrol.signalMax?'Surge countered':'Surge next · +50% return fire. Jam, disrupt tracking or destroy the escort.'):'Escort surge in '+(interval-(patrol.turns??0)%interval)+' turns · +50% return fire'));
 }
 if(!neutralized&&!patrol.tackle&&patrol.escortRepair&&patrol.disruption!=='guidance'&&patrol.signal<patrol.signalMax)combat.append(el('p','Escort repair next · Up to '+patrol.escortRepair+' HP, capped at half the primary hit. Jam, disrupt guidance or destroy the escort.'));
 if(patrol.disruption)combat.append(el('p',neutralized?'Neutralized · Escort abilities blocked this turn':patrol.disruption==='tracking'?'Tracking disrupted · Surge blocked':'Guidance disrupted · Repair and siphon blocked'));
 if(!neutralized&&!patrol.tackle&&patrol.siphon&&(!patrol.dampen||patrol.disruption==='tracking')&&patrol.signal<patrol.signalMax)combat.append(el('p','Escort siphon next · Up to '+(patrol.siphonLimit||8)+' capacitor. Jam, dampen, disrupt guidance or destroy the escort to block it.'));
 if(patrol.sensor)combat.append(el('p','Sensor boost · +'+patrol.sensor+'% on your next primary hit or interception'));
 const electronics=el('div');electronics.className='electronic-rack';
 if(patrol.electronic?.length)combat.append(el('h4','Electronic warfare'),electronics);
 for(const m of patrol.electronic||[]){
  const b=el('button');b.type='button';electronics.append(b);
  watch(b,now=>{
   const cap=combatState.capacitor;
   const short=Math.min(cap.cap,cap.charge+Math.max(0,now-v.now)*cap.recharge/1000)<m.cost;
   const wait=patrol.ewar_ready-now;
   if(m.tackle||m.paint||m.web){
    b.disabled=!!(wait>0||short||patrol.paint||patrol.web||patrol.tackle||(m.tackle&&(!patrol.escort||neutralized)));
    const effect=m.tackle?'Suppress escort × '+m.tackle:'+'+(m.paint||m.web)+'% next '+(m.paint?'primary hit':'hit');
    b.textContent=m.asset+' · '+effect+' · '+m.cost+' cap'+(wait>0?' · '+remainingTime(wait):short?' · Recharging':'');
    return wait>0||short;
   }
   if(m.recover||m.sensor){
    const full=m.recover&&cap.cap-cap.charge-Math.max(0,now-v.now)*cap.recharge/1000<1;
    const used=m.nos&&patrol.nos_used;
    b.disabled=!!(wait>0||short||full||used||m.charges===0||(m.sensor&&patrol.sensor));
    b.textContent=m.asset+' · '+(m.sensor?'+'+m.sensor+'% primary · '+m.cost+' cap':'Up to +'+m.recover+' cap · '+(m.nos?(used?'Drained':'Once per wave'):m.charges+' Cap Booster 50'))+(wait>0?' · '+remainingTime(wait):full?' · Full':'');
    return wait>0||short||!!(m.recover&&!full);
   }
   const locked=!!(m.disruption==='neutralize'&&patrol.tackle)||!!patrol.dampen||patrol.signal>=patrol.signalMax||!!(m.dampen&&patrol.signal);
   b.disabled=locked||wait>0||short;
   b.textContent=m.asset+' · '+(m.disruption==='neutralize'?'Block escort abilities · ':m.disruption==='tracking'?'Block surge · ':m.disruption==='guidance'?'Block repair/siphon · ':'')+(m.dampen?'−'+m.dampen+'% incoming':'+'+m.signal+' jam')+' · '+m.cost+' cap'+(wait>0?' · '+remainingTime(wait):short?' · Recharging':'');
   return wait>0||short;
  });
  b.onclick=()=>run(async()=>{await economyAction('ewar-patrol',{ship:f.activeShip,encounter:patrol.id,asset:m.asset});await refreshEconomy();});
 }
 const ecmWing=(f.drones.units||[]).filter(d=>d.ecm&&d.deployed);
 const jammer=(patrol.electronic||[]).some(m=>m.signal);
 if(ecmWing.length||jammer||patrol.dampen||patrol.signal){
  const full=patrol.signal>=patrol.signalMax;
  combat.append(el('p',patrol.dampen?'ECM · Next retaliation −'+patrol.dampen+'%':'ECM '+patrol.signal+'/'+patrol.signalMax+' · '+(full?'Next retaliation blocked':'Charge to block one retaliation')));
  if(patrol.groupSize>1&&patrol.escort&&!patrol.dampen){
   const crew=patrol.jamCrew||0;
   combat.append(el('p',crew+' ECM contributors · '+(full?(crew>=2?'Next block also removes '+Math.min(5,patrol.escort)+' escort HP':'Single-pilot jam'):'Combine signals from two active pilots to remove up to 5 escort HP on a full block.')));
  }
  if(patrol.conversion){
   const convert=el('button','Spend '+patrol.signal+' ECM · Reduce next hit by '+patrol.conversion+'%');
   convert.type='button';
   convert.onclick=()=>run(async()=>{await economyAction('convert-signal',{ship:f.activeShip,encounter:patrol.id,signal:patrol.signal});await refreshEconomy();});
   combat.append(convert);
  }
  if(patrol.wave>=2&&patrol.signal&&!full)combat.append(el('p','At half charge a single contributor can spend the signal to dampen one hit. Shared charges require a full jam.'));
  if(jammer&&!ecmWing.length)combat.append(el('p','Electronic Warfare levels III–V each add 10% ECM strength.'));
  if(ecmWing.length)combat.append(el('p','Dampen reduces one hit by 20% per strength (max 50%). Electronic Warfare above II adds 10% strength per level. Choose one mode per charge.'));
  for(const d of ecmWing){
   const damp=el('button');damp.type='button';combat.append(damp);
   watch(damp,now=>{
    damp.disabled=!!(patrol.signal||patrol.dampen)||d.readyAt>now;
    damp.textContent=d.asset+' · Dampen';
    return d.readyAt>now;
   });
   damp.onclick=()=>run(async()=>{await economyAction('drone-strike',{ship:f.activeShip,encounter:patrol.id,unit:d.id,target:'dampen'});await refreshEconomy();});
   const b=el('button');b.type='button';combat.append(b);
   watch(b,now=>{
    b.disabled=!!patrol.dampen||full||d.readyAt>now;
    b.textContent=d.asset+' · '+(full?'Jam charged':d.readyAt>now?remainingTime(d.readyAt-now):'Charge jam');
    return !full&&d.readyAt>now;
   });
   b.onclick=()=>run(async()=>{await economyAction('drone-strike',{ship:f.activeShip,encounter:patrol.id,unit:d.id,target:'jam'});await refreshEconomy();});
  }
 }
 const wing=f.drones.wing.filter(d=>d.combat);
 if(wing.length){
  combat.append(el('p','Each drone attack takes a turn. Destroy the escort to reduce return fire, or defeat the primary to finish the patrol.'));
  const count=wing.reduce((n,d)=>n+d.amount-d.standby,0);
  const status=el('p'),manageWing=el('button','Manage combat drones');
  watch(status,now=>{
   const active=(f.drones.units||[]).filter(d=>d.deployed&&!d.supportLayer&&!d.ecm);
   const wait=Math.max(f.drones.combatReadyAt||0,active.length?Math.min(...active.map(d=>d.readyAt)):0)-now;
   status.textContent=count+' combat drones deployed · '+(!count?'Recalled':wait>0?'Ready in '+remainingTime(wait):'Assist on next shot');
   return !!count&&wait>0;
  });
  manageWing.type='button';manageWing.onclick=()=>{drones.open=true;drones.scrollIntoView({block:'center'});};
  combat.append(status,manageWing);
  for(const [i,d] of (f.drones.units||[]).entries()){
   if(!d.deployed||d.supportLayer||d.ecm)continue;
   const tile=el('div');tile.className='patrol-slot';
   tile.append(el('strong',d.asset+' #'+(i+1)+' · '+d.hp+'/'+d.maxHp+' HP'));
   for(const target of ['primary','escort']){
    if(target==='escort'&&!patrol.escort)continue;
    const b=el('button');b.type='button';tile.append(b);
    watch(b,now=>{
     b.disabled=d.readyAt>now;
     b.textContent='Attack '+target+(b.disabled?' · '+remainingTime(d.readyAt-now):'');
     return b.disabled;
    });
    b.onclick=()=>run(async()=>{await economyAction('drone-strike',{ship:f.activeShip,encounter:patrol.id,unit:d.id,target});await refreshEconomy();});
   }
   patrolRack.append(tile);
  }
 }
 const manage=el('button','Manage ammunition');manage.type='button';
 manage.onclick=()=>{weapons.open=true;weapons.scrollIntoView({block:'center'});};
 combat.append(manage);
}
if(patrol?.support){
 const {power,allies,ready,reserve}=patrol.support;
 combat.append(el('p','Defense buffer '+patrol.buffer+'/20 · Up to 10 spent per incoming hit for 3% protection per unit.'));
 if('capacitor' in power)combat.append(el('p','Transmitter reserve '+reserve+' · Sent '+patrol.sent+' · Resets each patrol'));
 const link=(patrol.electronic||[]).find(m=>m.sensor);
 if(!link&&!Object.keys(power).length&&!patrol.support.drones?.length)combat.append(el('p','Fit a sensor booster, capacitor transmitter, remote shield booster or armor repairer before patrol to support allies.'));
 for(const ally of allies){
  const row=el('div');row.className='lobby-archive-row';
  row.append(el('span',ally.name+' · '+ally.hull+' · Shield '+ally.hp.shield+'/'+ally.max.shield+' · Armor '+ally.hp.armor+'/'+ally.max.armor+' · Buffer '+ally.buffer+'/20 · Capacitor '+ally.hp.energy+'/'+ally.max.energy+' GJ · Damage '+ally.contributed+' · Repairs '+ally.repaired+' · Sent '+ally.sent+' · Electronic assists '+(ally.jams||0)));
  if(ally.sensor||ally.adapted||ally.interference)row.append(el('span',ally.sensor?'Boosted +'+ally.sensor+'%':ally.adapted?'Escort lock −40%':'Interference −'+ally.interference+'%'));
  if(link){
   const b=el('button');b.type='button';row.append(b);
   watch(b,now=>{
    const cap=combatState.capacitor,wait=patrol.ewar_ready-now;
    const short=Math.min(cap.cap,cap.charge+Math.max(0,now-v.now)*cap.recharge/1000)<link.cost;
    b.disabled=!!ally.sensor||wait>0||short;
    b.textContent='Link sensors +'+Math.round(link.sensor/2)+'% · '+link.cost+' cap'+(wait>0?' · '+remainingTime(wait):short?' · Recharging':'');
    return wait>0||short;
   });
   b.onclick=()=>run(async()=>{await economyAction('support-patrol',{ship:f.activeShip,encounter:patrol.id,target:ally.pilot,layer:'sensor'});await refreshEconomy();});
  }
  for(const [i,d] of (patrol.support.drones||[]).entries()){
   const layer=d.supportLayer,amount=Math.min(d.amount,ally.max[layer]-ally.hp[layer]);
   const b=el('button');b.type='button';
   watch(b,now=>{
    b.disabled=!amount||now<d.readyAt;
    b.textContent='Drone '+(i+1)+' · '+layer+' +'+amount+' HP'+(now<d.readyAt?' · '+remainingTime(d.readyAt-now):'');
    return now<d.readyAt;
   });
   b.onclick=()=>run(async()=>{await economyAction('support-patrol',{ship:f.activeShip,encounter:patrol.id,target:ally.pilot,layer,unit:d.id});await refreshEconomy();});
   row.append(b);
  }
  for(const [layer,amount] of Object.entries(power)){
   const label=layer==='energy'?'Recharge ship':layer==='capacitor'?'Boost buffer':'Restore '+layer;
   const b=el('button',label);b.type='button';
   watch(b,now=>{
    const current=p=>Math.min(p.cap,p.charge+Math.max(0,now-v.now)*p.recharge/1000);
    const missing=layer==='energy'?Math.floor(ally.energy.cap-current(ally.energy)):ally.max[layer]-ally.hp[layer];
    const transfer=Math.min(amount,missing),cost=['energy','capacitor'].includes(layer)?transfer:Math.ceil(transfer/2);
    const short=current(combatState.capacitor)<cost;
    b.disabled=!transfer||ready>now||short;
    b.textContent=label+(transfer?' +'+transfer+' · '+cost+' GJ':' · '+(amount?'Full':'Reserve empty'))+
     (ready>now?' · '+remainingTime(ready-now):short?' · Charging':'');
    return ready>now||short||layer==='energy'&&transfer>0;
   });
   b.onclick=()=>run(async()=>{await economyAction('support-patrol',{ship:f.activeShip,encounter:patrol.id,target:ally.pilot,layer});await refreshEconomy();});
   row.append(b);
  }
  combat.append(row);
 }
}if(patrol&&!inCombat)combat.append(el('p',patrol.name+' · '+patrol.hp+'/'+patrol.maxHp+' HP · '+patrol.status+' · Bounty '+patrol.bounty+' ISK'+(patrol.ready_at>v.now?' · Next patrol '+new Date(patrol.ready_at).toLocaleTimeString():'')));function combatButton(label,action,args,disabled){const b=el('button',label);b.type='button';b.disabled=disabled;b.onclick=()=>run(async()=>{await economyAction(action,{ship:f.activeShip,...args});await refreshEconomy();});combat.append(b);return b;}if(inCombat){combatButton('Retreat','retreat-patrol',{encounter:patrol.id},false);}else{const start=combatButton('Engage NPC patrol','start-patrol',{},true);
 const raid=v.region?.invasion?combatButton('Repel invasion · +50% HP · +20% damage · double bounty','start-invasion',{period:v.region.period},true):null;
 const risk=combatButton('Engage loss-enabled patrol (hull at risk)','start-risk-patrol',{},true);
 const hint=el('p');combat.append(hint);
 const ready=Math.max(patrol?.ready_at||0,Math.min(...(f.drones.units||[]).filter(d=>d.deployed&&!d.supportLayer&&!d.ecm).map(d=>d.readyAt),...f.weapons.filter(w=>w.quantity).map(w=>Math.max(w.readyAt,w.reloadAt,w.energyAt===null?Infinity:w.energyAt||0))));
 watch(start,now=>{
  const reason=f.docked?'Undock to patrol.':f.travel||v.readyAt?'Finish your current operation.':!combatState.available?'No local patrols.':!Number.isFinite(ready)?'Load a compatible module or deploy a combat drone.':'';
  start.disabled=risk.disabled=!!reason||now<ready;if(raid)raid.disabled=start.disabled||now>=v.region.ends;
  hint.textContent=reason||(now<ready?'Patrol ready in '+remainingTime(ready-now):'');
  return !reason&&now<ready;
 });
}if(f.docked)combatButton((combatState.droneRepairCost?'Repair ship and drones · ':'Repair ship · ')+combatState.repairCost+' ISK','repair-ship',{price:combatState.repairCost},!combatState.repairCost||v.wallet<combatState.repairCost);if(patrol?.risk)combat.append(el('p','Loss-enabled encounter: hull destruction possible.'));combat.classList.add('pilot-patrol');state.append(combat);const wreckPanel=el('details');wreckPanel.append(el('summary','Owned wrecks · '+f.wrecks.length),el('p','Recover within 24 hours, undocked in the same system. Cargo capacity applies.'));for(const wreck of f.wrecks){wreckPanel.append(el('p',wreck.kind+' · '+wreck.system+' · expires '+new Date(wreck.expires).toLocaleString()));for(const x of wreck.items){const line=el('div');line.className='lobby-archive-row';line.append(el('span',x.asset+' × '+x.amount));const qty=el('input');qty.type='number';qty.min='1';qty.max=String(x.amount);qty.value=String(Math.min(x.amount,1000000));qty.setAttribute('aria-label','Loot quantity');const b=el('button','Recover');b.type='button';b.disabled=f.docked||!!f.travel||!!v.readyAt||inCombat||f.system!==wreck.system;b.onclick=()=>run(async()=>{await economyAction('loot-wreck',{ship:f.activeShip,wreck:wreck.id,asset:x.asset,quantity:Number(qty.value)});await refreshEconomy();});line.append(qty,b);wreckPanel.append(line);}}state.append(wreckPanel);
const exp=el('details');exp.className='pilot-sites';exp.open=!!f.exploration.pending;const guidebook=el('details'),sites=el('div');sites.className='site-grid';exp.append(el('summary','Exploration, ice and gas'),guidebook,sites);guidebook.append(el('summary','Equipment and reset guide'),el('p','Recover salvage at wormhole entrances. Inside C1–C6, scan archives with a Data Analyzer and probe launcher. Combine Sleeper Data and Fullerite Condensate to manufacture decryptors. Gas clouds and wormhole entrances appear below 0.5 security and reset every 30 minutes. Other stocks reset daily. Core scans deploy eight reusable cargo probes; recover them after scanning before hacking or claiming the site. Ice uses fitted harvesters and the resource hold.'));exp.append(el("p","Signal conditions · "+f.exploration.condition.name+" · "+f.exploration.condition.description));const explorationPending=f.exploration.pending;function expButton(label,action,kind,disabled,parent=exp){const b=el('button',label);b.type='button';b.disabled=disabled;b.onclick=()=>run(async()=>{await economyAction(action,{ship:f.activeShip,kind});await refreshEconomy();});parent.append(b);return b;}if(explorationPending){exp.append(el('p',explorationPending.kind+' · '+(explorationPending.expired?'Expired':new Date(explorationPending.ready_at).toLocaleTimeString())));if(explorationPending.probes&&explorationPending.kind!=='ice'){exp.append(el('p',explorationPending.formation+' formation · '+explorationPending.scan_strength+' scan strength · '+explorationPending.deviation+' deviation · probe center '+explorationPending.probe_x+', '+explorationPending.probe_y));const moveX=el('input'),moveY=el('input');for(const [input,label,value] of [[moveX,'Probe center X',explorationPending.probe_x],[moveY,'Probe center Y',explorationPending.probe_y]]){input.type='number';input.min='-20';input.max='20';input.step='.25';input.value=String(value);input.setAttribute('aria-label',label);}const move=el('button','Move probe formation');move.type='button';move.disabled=!!explorationPending.expired;move.onclick=()=>run(async()=>{await economyAction('move-exploration-probes',{ship:f.activeShip,x:Number(moveX.value),y:Number(moveY.value)});await refreshEconomy();});exp.append(moveX,moveY,move);}const extraction=['wormhole','gas','archive'].includes(explorationPending.kind);
 const estimate=el('p');if(extraction)exp.append(estimate);
 if(explorationPending.probes&&explorationPending.kind!=='ice'){const progress=el('progress');progress.max=100;progress.value=explorationPending.scan_progress;progress.setAttribute('aria-label','Signature scan progress');exp.append(el('span','Signal resolution · '+explorationPending.scan_progress+'% · '+explorationPending.scan_confidence+'% confidence · estimate ±'+(explorationPending.estimate?.radius??'—')),progress);if(explorationPending.estimate)exp.append(el('span','Estimated position '+explorationPending.estimate.x+', '+explorationPending.estimate.y));const rangeSelect=el('select');rangeSelect.setAttribute('aria-label','Probe scan range');for(const range of f.exploration.scanRanges){const option=el('option',range+' AU');option.value=String(range);option.selected=range===explorationPending.scan_range;rangeSelect.append(option);}const scan=el('button','Scan signatures');scan.type='button';watch(scan,now=>{const wait=explorationPending.scan_ready_at-now;scan.disabled=wait>0||explorationPending.scan_progress>=100;scan.textContent=explorationPending.scan_progress>=100?'Signal resolved':wait>0?'Scan ready in '+remainingTime(wait):'Scan signatures';return wait>0;});scan.onclick=()=>run(async()=>{await economyAction('scan-probes',{ship:f.activeShip,range:Number(rangeSelect.value)});await refreshEconomy();});exp.append(rangeSelect,scan);}const grid=explorationPending.hack;
 if(grid)exp.append(hackingGrid(grid,f.activeShip,explorationPending.kind));
 if(explorationPending.probes){const recover=expButton('Recover eight scan probes','recover-exploration',explorationPending.kind,true);watch(recover,now=>{const wait=explorationPending.ready_at-now;recover.disabled=wait>0||explorationPending.scan_progress<100;recover.textContent=explorationPending.scan_progress<100?'Resolve signal to recover':wait>0?'Recover in '+remainingTime(wait):'Recover eight scan probes';return wait>0;});}
 const claimOutput=expButton('Claim output','claim-exploration',explorationPending.kind,true);
 const op=explorationPending;
 const unlockGrid=['data','relic'].includes(op.kind)&&!grid&&v.now<op.ready_at;
 if(unlockGrid)claimOutput.onclick=()=>run(()=>refreshEconomy());
 watch(claimOutput,now=>{
  const left=op.ready_at-now,expired=op.expired||now>=(op.resetAt??(op.day+1)*86400000);
  if(extraction){
   const cycles=Math.floor(Math.max(0,now-op.started)/(op.ready_at-op.started));
   const units=Math.min(op.maximum,cycles*op.rate);
   estimate.textContent=expired?'Site reset. Cancel to start again.':'Up to '+units+' / '+op.maximum+' units · '+op.rate+' per 10 s · Claim ends extraction. Shared stock may change.';
  }
  claimOutput.disabled=expired||left>0||!!explorationPending.probes||!!grid&&grid.status!=='won';
  claimOutput.textContent=expired?'Expired':left>0?'Ready in '+remainingTime(left):unlockGrid?'Open hacking grid':'Claim output';
  return !expired&&(left>0||extraction);
 });expButton('Cancel operation','cancel-exploration',explorationPending.kind,false);const refresh=el('button','Refresh site status');refresh.type='button';refresh.onclick=()=>run(()=>refreshEconomy());exp.append(refresh);}else for(const site of f.exploration.sites){
 const card=el('article'),stock=el('progress'),status=el('small');
 const harvest=['gas','wormhole','archive'].includes(site.kind),scan=['data','relic'].includes(site.kind);
 stock.max=site.capacity||1;stock.value=site.remaining;stock.setAttribute('aria-label',site.kind+' remaining');
 card.append(el('strong',site.kind+' · '+site.asset),el('span',site.remaining+'/'+site.capacity+' remaining · '+site.duration/1000+' s'),stock);
 if(harvest)card.append(el('span',site.rate+' per cycle · up to '+site.maximum+' in '+site.hold+' hold'));
 let formationSelect=null;if(scan){card.append(el('span',site.probeStock+' probes in cargo'),el('span',site.availableSignatures+' / '+site.signatureLimit+' daily signature slots available'));formationSelect=el('select');formationSelect.setAttribute('aria-label',site.kind+' probe formation');for(const form of f.exploration.formations){const option=el('option',form.id+' · '+Math.round(form.strength*100)+'% strength · '+Math.round(form.deviation*100)+'% deviation');option.value=form.id;formationSelect.append(option);}card.append(formationSelect);}
 card.append(status);sites.append(card);
 if(site.training){
  const train=el('button','View '+site.kind+' training path');train.type='button';
  train.onclick=()=>state.querySelector('.skill-library').showPlan(site.kind+' sites',site.training);card.append(train);
 }
 const start=expButton('Start '+site.kind,'start-exploration',site.kind,false,card);
 if(scan)start.onclick=()=>run(async()=>{await economyAction('start-exploration',{ship:f.activeShip,kind:site.kind,formation:formationSelect.value});await refreshEconomy();});
 watch(card,now=>{
  const factor=scan?(f.exploration.formations.find(x=>x.id===formationSelect.value)?.duration||1):1,closing=now+site.duration*factor>=site.resetAt;
  const reason=closing?'Reset due · Refresh sites':!site.remaining?'Depleted':!site.equipped?'Needs '+site.missing.join(', '):
   harvest&&!site.maximum?'No extraction capacity':scan&&!site.probeStock?'Load scanner probes':f.docked?'Undock to start':f.travel?'Finish travel':v.readyAt?'Finish mining':inCombat?'Finish patrol':'';
  start.disabled=!!reason;
  status.textContent=(reason||'Ready')+(site.resetAt&&!closing?' · Reset in '+remainingTime(site.resetAt-now):'');
  return !!site.resetAt&&!closing;
 });
}
if(!explorationPending){
 const refresh=el('button','Refresh sites');refresh.type='button';refresh.onclick=()=>run(()=>refreshEconomy());exp.append(refresh);
}
const sharedScans=el('section');sharedScans.className='shared-signatures';sharedScans.append(el('h3','Shared signatures · '+f.exploration.signatures.length));
for(const signature of f.exploration.signatures){const row=el('div');row.className='lobby-archive-row';row.append(el('span',signature.kind+' · '+signature.system+' · found by '+signature.discoverer_name+' · '+signature.formation+' · '+signature.scan_strength+' strength / '+signature.deviation+' deviation'));const save=el('button','Bookmark');save.type='button';save.disabled=!!explorationPending||f.docked||!!f.travel;save.onclick=()=>run(async()=>{await economyAction('bookmark-exploration',{ship:f.activeShip,signature:signature.signature,name:signature.system+' '+signature.kind});await refreshEconomy();});row.append(save);sharedScans.append(row);}
if(!f.exploration.signatures.length)sharedScans.append(el('p','No pilot has published a data or relic signature in this system today. Complete and recover a scan to share its discovery.'));
const saved=el('details');saved.append(el('summary','Pilot bookmarks · '+f.exploration.bookmarks.length));for(const mark of f.exploration.bookmarks){const row=el('div');row.className='lobby-archive-row';row.append(el('span',mark.name+' · '+mark.system+' · '+mark.kind));const remove=el('button','Remove');remove.type='button';remove.disabled=!!explorationPending;remove.onclick=()=>run(async()=>{await economyAction('remove-exploration-bookmark',{ship:f.activeShip,bookmark:mark.id});await refreshEconomy();});row.append(remove);saved.append(row);}sharedScans.append(saved);exp.append(sharedScans);
state.append(exp);
if(f.exploration.combatScan||f.exploration.combatWarp){const cp=el('details');cp.append(el('summary','Combat probe exploration'));const scan=f.exploration.combatScan;if(scan){cp.append(el('p','Combat signature detected · signal '+scan.signal+'% · estimate '+scan.estimate[0].toFixed(1)+', '+scan.estimate[1].toFixed(1)));if(scan.signal>=75&&!f.exploration.combatWarp){const warpBtn=el('button','Warp to signature · 10 s');warpBtn.type='button';warpBtn.onclick=()=>run(async()=>{await economyAction('exploration-combat-warp',{ship:f.activeShip});await refreshEconomy();});cp.append(warpBtn);}if(scan.signal<75){cp.append(el('p','Scan further to reach 75% signal strength for warp.'));}}const warp=f.exploration.combatWarp;if(warp){cp.append(el('p','Warp to combat signature active · ready '+new Date(warp.readyAt).toLocaleTimeString().slice(0,16)));const now=Date.now();if(warp.readyAt<=now){const enterBtn=el('button','Enter combat');enterBtn.type='button';enterBtn.onclick=()=>run(async()=>{await economyAction('exploration-combat-enter',{ship:f.activeShip});await refreshEconomy();});cp.append(enterBtn);}else{const cancelBtn=el('button','Cancel warp');cancelBtn.type='button';cancelBtn.onclick=()=>run(async()=>{await economyAction('exploration-combat-cancel',{ship:f.activeShip});await refreshEconomy();});cp.append(cancelBtn);}}state.append(cp);}
const objective={distribution:'sealed delivery',security:'patrol victories',salvage:'NPC wrecks emptied after risk patrols',exploration:'data or relic caches claimed'};
const missions=el('details');missions.open=!!f.missions.current;missions.append(el('summary','Agents and missions'),el('p','Security, procurement, distribution, salvage and exploration · Access uses your best effective agent, corporation or faction standing. Return to the issuing station to accept, decline or claim.'));const m=f.missions.current;
 const arc=f.missions.campaign,guide=el('section'),meter=el('progress');
 guide.className='station-circuit';meter.max=arc.total;meter.value=arc.completed;meter.setAttribute('aria-label','Campaign progress');
 guide.append(el('strong','Station circuit · '+arc.completed+' / '+arc.total),meter);
 if(arc.next){
  const next=arc.next;
  guide.append(el('b',next.name+' · '+next.system+' · '+next.specialization));
  if(m&&m.agent!==next.id)guide.append(el('span','Finish your current mission first. Other jobs keep your place in the circuit.'));
  else{
   if(arc.route.length>1)guide.append(el('span','Route · '+arc.route.join(' → ')));
   const hint={
    security:'Use Patrol to win five encounters in Jita. Repair between flights.',
    mining:'Deliver 80 Scordite from station stock in Perimeter.',
    distribution:'Reserve 25 m³ of cargo space. Deliver the shipment and return to New Caldari.',
    exploration:'Equip a launcher and analyzer, load probes, then hack and claim six caches in Urlen.',
    salvage:'Recover all loot from six NPC wrecks in Tama. Risk patrols can cost you your ship.'
   };
   guide.append(el('span',hint[next.specialization]));
  }
 }else guide.append(el('b','Circuit complete · All five assignments claimed'));
 missions.append(guide);
 let declinePenalty=false;
 const contractActions=el('div');contractActions.className='contract-actions';
 function missionButton(label,action,args,disabled){const b=el('button',label);b.type='button';b.disabled=disabled;b.onclick=()=>run(async()=>{if(action==='decline-mission'&&declinePenalty&&!confirm('Declining again within four hours reduces agent, corporation and faction standings. Continue?'))return;await economyAction(action,args);await refreshEconomy();});(m?contractActions:missions).append(b);}if(m){const local=f.docked&&!f.travel&&f.system===m.system;
 const assignment=el('section'),progress=el('progress'),amount=m.kind==='mining'?m.available:m.progress;
 assignment.className='mission-card';
 progress.max=m.target;progress.value=amount;progress.setAttribute('aria-label','Mission objective');
 assignment.append(el('strong',m.kind+' · '+m.system+' · '+(m.expired?'expired':m.status)),
  metrics([['Objective',amount+' / '+m.target],['Reward',m.reward.toLocaleString()+' ISK'],['Loyalty',m.lp+' LP']]),
  el('span',m.kind==='mining'?m.asset+' in station':objective[m.kind]),progress);
 missions.querySelector('summary').after(assignment);
 if(!m.expired&&m.status==='offered'&&m.bonusLP)contractActions.append(el('p','Claim within 6 hours of acceptance for +'+m.bonusLP+' LP.'));
 if(!m.expired&&m.status==='active'&&m.bonus_until){
  const timer=el('p');contractActions.append(timer);
  watch(timer,now=>{
   timer.textContent=now<m.bonus_until?'Early claim +'+m.bonusLP+' LP · '+remainingTime(m.bonus_until-now):'Early bonus ended · Base reward unchanged';
   return now<m.bonus_until;
  });
 }
 if(!m.expired&&m.status==='offered'&&m.declineUntil>v.now){
  const warning=el('p');contractActions.append(warning);
  watch(warning,now=>{
   declinePenalty=now<m.declineUntil;
   warning.textContent=declinePenalty?'Declining costs 0.05 agent standing · Penalty ends in '+remainingTime(m.declineUntil-now):'No decline penalty';
   return now<m.declineUntil;
  });
 }
 if(m.route){
  if(m.route.stops?.length>1)missions.append(el('p','Delivered '+m.progress+' / '+m.target+' · '+m.route.stops.join(' → ')));
  if(m.route.path?.length>1)missions.append(el('p','Next route · '+m.route.path.join(' → ')));
  missions.append(el('p',m.progress===m.target?'Delivered · Return to '+m.system+' for payment':m.route.volume+' m³ sealed freight → '+m.route.destination+
   (m.route.ship&&m.route.ship!==f.activeShip?' · Board the original ship':' ')));
  if(m.status==='active'&&!m.expired&&m.progress<m.target)missionButton('Deliver sealed freight','deliver-mission',{mission:m.id,stop:m.progress},!f.docked||f.system!==m.route.destination||m.route.ship!==f.activeShip);
 }
 if(m.expired)missionButton('Close expired mission','expire-mission',{mission:m.id},!local);else if(m.status==='offered'){missionButton('Accept','accept-mission',{mission:m.id},!local);missionButton('Decline','decline-mission',{mission:m.id},!local);}else{missionButton('Claim reward','claim-mission',{mission:m.id},!local||(m.kind!=='mining'?m.progress<m.target:m.available<m.target));missionButton('Abandon','abandon-mission',{mission:m.id},!local);}
 missions.append(contractActions);
 if(m.expires&&!m.expired){
  const deadline=el('small');assignment.append(deadline);
  watch(deadline,now=>{
   const left=m.expires-now;
   if(left>0){deadline.textContent='Contract expires in '+remainingTime(left);return true;}
   assignment.firstChild.textContent=m.kind+' · '+m.system+' · expired';
   deadline.textContent=local?'Contract expired':'Return to '+m.system+' to close';
   contractActions.replaceChildren();missionButton('Close expired mission','expire-mission',{mission:m.id},!local);
   return false;
  });
 }
 }else for(const a of f.missions.agents){missions.append(el('p','Level '+a.level+' · '+a.name+' · '+a.specialization+' · '+(a.route?'':a.target+' ')+(a.route?a.route.volume+' m³ to '+(a.route.stops?.join(' → ')||a.route.destination):a.asset||objective[a.specialization])+' · '+a.reward.toLocaleString()+' ISK + '+a.lp+' LP · Standing '+a.standing.toFixed(2)+(a.level>1?' / '+a.required:' ')));
 missionButton(a.id===arc.next?.id?'Request circuit mission':'Request mission','request-mission',{agent:a.id},!f.docked||!!f.travel||!a.eligible);
 if(!a.eligible&&(f.skills.levels.Connections||0)<5){
  const path=el('button','Train Connections');path.type='button';
  path.onclick=()=>state.querySelector('.skill-library').showPlan('Connections',{Connections:(f.skills.levels.Connections||0)+1});
  missions.append(path);
 }}for(const x of f.missions.lp)missions.append(el('p',x.corporation+' · '+x.amount+' LP'));if(f.missions.store.length){
 const shop=el('details');shop.append(el('summary','Loyalty store · '+f.missions.store[0].corporation));
 for(const o of f.missions.store){
  const row=el('div'),name=o.kind==='blueprint'?o.asset+' original':o.qty+' × '+o.asset;
  const cost=o.lp+' LP + '+o.price.toLocaleString()+' ISK'+(o.requiredScrap?' + '+o.requiredScrap+' Scrap':'');
  row.className='lobby-archive-row';row.append(el('span',name+' · '+cost));
  const redeem=el('button',o.reason||'Redeem…');redeem.type='button';redeem.disabled=!!o.reason;
  redeem.onclick=()=>{if(confirm('Redeem '+name+' for '+cost+' at '+f.system+'?'))run(async()=>{
   await economyAction('redeem-loyalty',{offer:o.id,price:o.price});await refreshEconomy();
  });};
  row.append(redeem);shop.append(row);
 }
 missions.append(shop);
}
const records=el('details');records.append(el('summary','Standings and recent missions'));
 if(f.missions.standings.length||f.missions.history.length)missions.append(records);
 for(const x of f.missions.standings)records.append(el('p',x.agent+' · '+x.completed+' completed · Standing '+(x.standing_bp/100).toFixed(2)));for(const x of f.missions.history.slice(0,5))records.append(el('p',x.kind+' · '+x.status));missions.classList.add('pilot-missions');state.append(missions);

const drones=el('details');drones.className='pilot-drones';drones.open=economyDronesOpen||!!f.drones.flight;drones.ontoggle=()=>{economyDronesOpen=drones.open;};drones.append(el('summary','Drone bay · '+f.drones.count+' assigned'),metrics([['Bay · m³',f.drones.volume+' / '+f.drones.bay],['Bandwidth · Mbit/s',f.drones.bandwidth+' / '+f.drones.bandwidthLimit],['Mining per cycle','+'+f.drones.yield]]),el('p','Combat drones assist patrol shots once every 5 seconds. Shield and armor drones repair allies in group patrols. Mining drones work on mining cycles. Recalled drones stay aboard.'));
if(f.docked&&f.drones.miningRepairCost){const cost=f.combat.repairCost,repair=el('button','Repair ship and mining drones · '+cost.toLocaleString()+' ISK');repair.type='button';repair.disabled=!!inCombat||v.wallet<cost;repair.onclick=()=>run(async()=>{await economyAction('repair-ship',{ship:f.activeShip,price:cost});await refreshEconomy();});drones.append(repair);}
for(const d of f.drones.wing){const r=el('div');r.className='drone-group';r.append(el('strong',d.asset+' · '+(d.amount-d.standby)+' active · '+d.standby+' recalled'));
 const miningUnits=(f.drones.miningUnits||[]).filter(x=>x.asset===d.asset);for(const [index,unit] of miningUnits.entries()){const line=el('div');line.className='patrol-slot';line.append(el('strong',d.asset+' #'+(index+1)+' · '+unit.hp+'/'+unit.maxHp+' HP'));const health=el('progress');health.max=unit.maxHp;health.value=unit.hp;health.setAttribute('aria-label',d.asset+' #'+(index+1)+' durability');if(unit.hp<unit.maxHp/3)health.style.setProperty('--bar','#f1c779');line.append(health);r.append(line);}
 const units=(f.drones.units||[]).filter(x=>x.asset===d.asset);
 for(const [index,unit] of units.entries()){
  const line=el('div');line.className='patrol-slot';
  line.append(el('strong',d.asset+' #'+(index+1)+' · '+unit.hp+'/'+unit.maxHp+' HP'));
  const cmd=el('button',unit.deployed?'Recall':unit.hp===1?'Repair at station':'Deploy');
  cmd.type='button';cmd.disabled=!!f.drones.flight||!!v.readyAt||!!f.travel||!!f.exploration.pending||unit.hp===1;
  cmd.onclick=()=>run(async()=>{await economyAction(unit.deployed?'recall-drone':'deploy-drone',{unit:unit.id,asset:d.asset,ship:f.activeShip});await refreshEconomy();});
  const health=el('progress');health.max=unit.maxHp;health.value=unit.hp;
  health.setAttribute('aria-label',d.asset+' #'+(index+1)+' health');
  if(unit.hp===1)health.style.setProperty('--bar','#f1c779');
  line.append(health,cmd);r.append(line);
 }
 if(!units.length)for(const [label,action,available] of [['Recall one','recall-drone',d.amount-d.standby],['Deploy one','deploy-drone',d.standby]]){
  const cmd=el('button',label);cmd.type='button';cmd.setAttribute('aria-label',label+' '+d.asset);
  cmd.disabled=!!f.drones.flight||!available||!!v.readyAt||!!f.travel||(inCombat&&!d.combat&&!d.supportLayer&&!d.ecm)||!!f.exploration.pending;
  cmd.onclick=()=>run(async()=>{await economyAction(action,{asset:d.asset,ship:f.activeShip});await refreshEconomy();});
  r.append(cmd);
 }
 const b=el('button','Return one to station');b.type='button';b.disabled=!f.docked||!!v.readyAt;b.onclick=()=>run(async()=>{await economyAction('unload-drone',{asset:d.asset,ship:f.activeShip});await refreshEconomy();});r.append(b);drones.append(r);}
if(f.docked&&f.drones.bay){const pick=el('select'),desc=el('p'),buy=el('button','Buy drone…'),load=el('button','Assign from station');pick.setAttribute('aria-label','Mining or combat drone');buy.type=load.type='button';for(const d of f.drones.offers){const o=el('option',d.asset);o.value=d.asset;pick.append(o);}const trainDrone=el('button','View drone training path');trainDrone.type='button';drones.append(trainDrone);
 function describeDrone(){const d=f.drones.offers.find(x=>x.asset===pick.value);trainDrone.hidden=!d||d.eligible;trainDrone.onclick=()=>state.querySelector('.skill-library').showPlan(d.asset,d.requires);desc.textContent=d?(d.ecm?d.ecm+' base ECM strength':d.supportLayer?d.supportAmount+' base '+d.supportLayer+' repair per fleet cycle':d.dps?d.dps+' base combat damage':'Mining yield '+d.yield)+' · '+d.stock+' in station · '+d.price+' ISK · '+d.volume+' m³ · '+d.bandwidth+' Mbit/s · '+(d.eligible?'Skills ready':'Missing skills'):'No drone available';buy.disabled=!d||!!v.readyAt||v.wallet<d.price;load.disabled=!d||!!v.readyAt||!d.stock||!d.eligible||f.drones.count>=f.drones.limit||f.drones.volume+d.volume>f.drones.bay||f.drones.bandwidth+d.bandwidth>f.drones.bandwidthLimit;}pick.onchange=describeDrone;describeDrone();buy.onclick=()=>{const d=f.drones.offers.find(x=>x.asset===pick.value);if(d&&confirm('Buy '+d.asset+' for '+d.price+' ISK?'))run(async()=>{await economyAction('buy-drone',{asset:d.asset,quantity:1,price:d.price,ship:f.activeShip});await refreshEconomy();});};load.onclick=()=>run(async()=>{await economyAction('load-drone',{asset:pick.value,ship:f.activeShip});await refreshEconomy();});drones.append(pick,desc,buy,load);}const sortie=f.drones.flight;
 if(sortie||f.drones.yield){
  const target=el('select');target.setAttribute('aria-label','Drone asteroid');
  for(const rock of f.belt.asteroids){
   const o=el('option',rock.distance+' km · '+rock.remaining+' units · '+(10+10*Math.ceil(rock.distance/5))+' s');
   o.value=rock.id;o.disabled=!rock.remaining;target.append(o);
  }
  const targets=[];let cyclesInput=null;
  const command=el('button',sortie?'Collect drone ore':'Launch mining wing');command.type='button';
  if(sortie){
   const rock=f.belt.asteroids.find(x=>x.id===sortie.target);
   drones.append(el('p',sortie.phase+' · '+sortie.cycles+' autonomous cycles · up to '+sortie.quantity+' '+f.ore+' · Return '+new Date(sortie.readyAt).toLocaleTimeString()));
   const abort=el('button','Recall empty'),refresh=el('button','Check flight');abort.type=refresh.type='button';
   for(const d of sortie.payloads){
    const row=el('div'),take=el('button','Unload #'+d.slot);row.className='lobby-archive-row';
    take.type='button';watch(take,now=>{
     const left=(d.readyAt||sortie.readyAt)-now;
     take.disabled=left>0;take.textContent='Unload #'+d.slot+(left>0?' · '+remainingTime(left):'');
     return left>0;
    });
    take.onclick=()=>run(async()=>{await economyAction('collect-wing',{ship:f.activeShip,flight:sortie.id,slot:d.slot});await refreshEconomy();});
    row.append(el('span',d.asset+' · '+(f.belt.asteroids.find(x=>x.id===d.target)||rock).distance+' km · '+(d.phase||sortie.phase)+' · '+new Date(d.readyAt||sortie.readyAt).toLocaleTimeString()+' · '+(d.amount!=null?d.amount+' secured':'up to '+d.planned)+' '+f.ore),take);if(d.drone_lost)row.append(el('strong','Drone destroyed on return'));else if(d.drone_damage)row.append(el('small','Return wear · −'+d.drone_damage+' HP · '+(d.hp||0)+' HP remaining'));drones.append(row);
   }
   if(!sortie.secured){
    const secure=el('button','Secure ore for return');secure.type='button';secure.disabled=v.now<sortie.returnAt;
    secure.onclick=()=>run(async()=>{await economyAction('secure-wing',{ship:f.activeShip,flight:sortie.id});await refreshEconomy();});
    drones.append(el('p','Mining finishes at '+new Date(sortie.returnAt).toLocaleTimeString()+'. Secure ore then or collect directly after return.'),secure);
   }
   abort.disabled=sortie.payloads.some(d=>d.amount>0);
   abort.onclick=()=>{if(confirm('Recall the wing without collecting ore?'))run(async()=>{await economyAction('abort-wing',{ship:f.activeShip,flight:sortie.id});await refreshEconomy();});};
   refresh.onclick=()=>run(()=>refreshEconomy());drones.append(refresh,abort);watch(command,now=>command.disabled=now<sortie.readyAt);
  }else{
   drones.append(el('p','Mining drones run consecutive extraction cycles, then return with the gathered ore. Drones share the belt and reserve hold space until collection. Recall before travel.'));
   const cycleLabel=el('label','Autonomous extraction cycles');cyclesInput=el('input');cyclesInput.type='number';cyclesInput.min='1';cyclesInput.max='20';cyclesInput.step='1';cyclesInput.value='1';cyclesInput.setAttribute('aria-label','Autonomous extraction cycles');cycleLabel.append(cyclesInput);drones.append(cycleLabel);
   for(const d of f.drones.wing.filter(x=>!x.combat&&!x.supportLayer&&!x.ecm))for(let i=0;i<d.amount-d.standby;i++){
    const pick=target.cloneNode(true),label=el('label',d.asset+' #'+(targets.length+1));
    pick.setAttribute('aria-label','Drone asteroid '+(targets.length+1));label.append(pick);targets.push(pick);drones.append(label);
   }
   command.disabled=f.docked||!!f.travel||!!v.readyAt||inCombat||!!f.exploration.pending||!f.belt.remaining;
  }
  command.onclick=()=>run(async()=>{
   const count=Number(cyclesInput?.value||1);if(!sortie&&(!Number.isSafeInteger(count)||count<1||count>20))throw Error('Choose 1–20 extraction cycles');const result=await economyAction(sortie?'collect-wing':'launch-wing',{ship:f.activeShip,...(sortie?{flight:sortie.id}:{targets:targets.map(x=>x.value),cycles:count})});
   await refreshEconomy();if(sortie)alert('Collected '+result.quantity+' '+result.ore);
  });
  drones.append(command);
 }
 state.append(drones);

state.append(trainingStrip(f.skills,watch),flightAcademy(f.skills),skillLibrary(f.skills,v));const training=el('details');training.open=economyTrainingOpen;training.ontoggle=()=>{economyTrainingOpen=training.open;};training.append(el('summary','Skill training · '+Object.keys(f.skills.levels).length+' trained skills'));const pending=f.skills.training;
if(pending){training.append(el('p',pending.skill+' '+pending.target+' · ready '+new Date(pending.readyAt).toLocaleString()));const claim=el('button',v.now>=pending.readyAt?'Claim level':'Refresh training status'),cancel=el('button','Cancel training');claim.type=cancel.type='button';
 watch(claim,now=>{
  claim.disabled=now<pending.readyAt;cancel.disabled=!claim.disabled;
  claim.textContent=claim.disabled?'Training · '+remainingTime(pending.readyAt-now):'Claim level';return claim.disabled;
 });
 claim.onclick=()=>run(async()=>{await economyAction('claim-skill');await refreshEconomy();});cancel.onclick=()=>{if(confirm('Cancel active training and clear all queued levels? Current progress is lost.'))run(async()=>{await economyAction('cancel-skill');await refreshEconomy();});};training.append(claim,cancel);const queue=f.skills.queue||[];training.append(el('h4','Queued training ('+queue.length+'/'+f.skills.queueLimit+')'));for(const t of queue)training.append(el('p',t.skill+' '+t.target+' · ready '+new Date(t.readyAt).toLocaleString()));const qs=el('select');qs.setAttribute('aria-label','Queue eligible skill');for(const s of f.skills.offers.filter(x=>x.queueEligible)){const o=el('option',s.skill+' '+s.queueTarget+' · '+Math.ceil(s.queueSeconds/60)+' min');o.value=s.skill;qs.append(o);}const add=el('button','Queue next level'),clear=el('button','Clear waiting queue');add.type=clear.type='button';add.disabled=!qs.options.length||queue.length>=f.skills.queueLimit;clear.disabled=!queue.length;add.onclick=()=>run(async()=>{await economyAction('queue-skill',{skill:qs.value});await refreshEconomy();});clear.onclick=()=>{if(confirm('Remove waiting levels? Active training is retained.'))run(async()=>{await economyAction('clear-training-queue');await refreshEconomy();});};training.append(qs,add,clear);}else{const sel=el('select');sel.setAttribute('aria-label','Eligible skill');for(const s of f.skills.offers.filter(x=>x.eligible)){const o=el('option',s.skill+' '+(s.level+1)+' · '+Math.ceil(s.seconds/60)+' min');o.value=s.skill;sel.append(o);}const b=el('button','Start training');b.type='button';b.disabled=!sel.options.length;b.onclick=()=>run(async()=>{await economyAction('train-skill',{skill:sel.value});await refreshEconomy();});training.append(sel,b);}training.classList.add('pilot-queue');state.append(training);

const industry=el('details');industry.open=economyIndustryOpen;industry.ontoggle=()=>{economyIndustryOpen=industry.open;};industry.append(el('summary','Manufacturing & research'),el('p',f.industry.offers.length+' recipes · Originals stay at their station. Materials are reserved on installation. Research locks the original until delivery or cancellation.'));
industry.classList.add('industry-console');
const jobCounts=metrics([['Active',0],['Queued',0],['Ready',0]]);
industry.querySelector('summary').after(jobCounts);
watch(jobCounts,now=>{
 const jobs=f.industry.jobs,ready=jobs.filter(j=>j.readyAt<=now).length,queued=jobs.filter(j=>j.starts>now).length;
 const values=[(jobs.length-ready-queued)+' / '+f.industry.limit,queued,ready];
 const title='Manufacturing & research'+(ready?' · '+ready+' ready':'');
 if(industry.firstChild.textContent!==title)industry.firstChild.textContent=title;
 jobCounts.querySelectorAll('dd').forEach((node,i)=>{if(node.textContent!==String(values[i]))node.textContent=values[i];});
 return ready<jobs.length;
});
const readyJobs=f.industry.jobs.filter(j=>j.station===f.system&&v.now>=j.readyAt);
 if(f.docked&&readyJobs.length>1){
  const collect=el('button','Deliver '+readyJobs.length+' completed jobs here');collect.type='button';
  collect.onclick=()=>run(async()=>{await economyAction('deliver-ready-jobs',{jobs:readyJobs.map(j=>j.id)});await refreshEconomy();});
  industry.append(collect);
 }
 const slotHelp=el('details');slotHelp.append(el('summary','Training for more job slots'));industry.append(slotHelp);
 slotHelp.append(el('p','One base slot · +1 per Mass Production or Advanced Mass Production level · +1 per two Production Management levels.'));
 for(const skill of ['Mass Production','Advanced Mass Production','Production Management']){
  const level=f.skills.levels[skill]||0,next=skill==='Production Management'?2+2*Math.floor(level/2):level+1;
  if(next>5)continue;
  const train=el('button',skill+' '+next+' · +1 slot');train.type='button';
  train.onclick=()=>state.querySelector('.skill-library').showPlan(skill,{[skill]:next});slotHelp.append(train);
 }
for(const j of f.industry.jobs){const r=el('div');r.className='lobby-archive-row industry-job';
 const info=el('div'),timing=el('small'),progress=el('progress'),b=el('button');
 const local=f.docked&&j.station===f.system;
 progress.max=1;progress.setAttribute('aria-label','Job progress · '+j.asset);
 info.append(el('strong',(j.kind==='invent'?j.asset+' · Invention':j.kind==='copy'?j.asset+' · Copy · '+j.runs+' runs':j.kind==='manufacture'?j.runs+' × '+j.asset+(j.copy?' · using copy':''):j.asset+' · '+j.kind.toUpperCase()+(j.target==null?'':' '+j.target))+' · '+j.station),timing,progress);
 r.append(info);b.type='button';let ready=false;
 watch(r,now=>{
  progress.value=now>=j.readyAt?1:now<=j.starts?0:(now-j.starts)/(j.readyAt-j.starts);
  ready=now>=j.readyAt;r.dataset.phase=ready?'ready':now<j.starts?'queued':'active';b.textContent=ready?'Deliver':'Cancel…';
    timing.textContent=ready?(local?'Ready for delivery':'Ready · Dock at '+j.station+' to deliver'):
   now<j.starts?'Queued · Starts in '+remainingTime(j.starts-now):'Remaining '+remainingTime(j.readyAt-now);
  timing.title=new Date(now<j.starts?j.starts:j.readyAt).toLocaleString();
  return !ready;
 });
 if(local){b.onclick=()=>{if(ready||confirm(j.researchFee?'Cancel research and refund '+j.researchFee.toLocaleString()+' ISK?':'Cancel job and recover any reserved materials?'))run(async()=>{const response=await economyAction(ready?'deliver-job':'cancel-job',{job:j.id});await refreshEconomy();if(response.industryResult.success!=null)alert(response.industryResult.success?'Invention succeeded. Check station copies.':'Invention failed. One source run was spent.');});};r.append(b);}industry.append(r);}
if(f.docked){const search=el('input'),select=el('select'),desc=el('p'),buy=el('button','Buy original…'),install=el('button','Quote job…'),me=el('button','Research ME…'),te=el('button','Research TE…');search.placeholder='Search recipes';search.setAttribute('aria-label','Search manufacturing recipes');select.setAttribute('aria-label','Manufacturing recipe');buy.type=install.type=me.type=te.type='button';const planRuns=el('input'),preview=el('button','Plan production'),report=el('div');
 const pilot=$('economy-pilot').value;
 if(industryDraft.pilot!==pilot||industryDraft.station!==f.system)industryDraft={pilot,station:f.system};
 const draft=industryDraft,actions=el('div'),transfer=el('div'),inputs=el('div'),lookup=el('div');
 actions.className='job-actions';inputs.className='job-runs';transfer.className='job-gift';lookup.className='job-lookup';
 search.type='search';search.value=draft.search||'';
 planRuns.type='number';planRuns.value=draft.runs||'1';planRuns.min='1';planRuns.max='100';planRuns.required=true;
 planRuns.setAttribute('aria-label','Production runs');
 preview.type='button';report.setAttribute('aria-live','polite');report.className='production-report';
 let revision=0;
 function resetPlan(){revision++;report.replaceChildren();preview.disabled=!select.value||!planRuns.validity.valid;}
 planRuns.oninput=()=>{draft.runs=planRuns.value;describeJob();};
 preview.onclick=()=>run(async()=>{
  const version=++revision;
  const q=await economyAction('industry-quote',{asset:select.value,quantity:Number(planRuns.value)});
  if(version!==revision)return;
  const line=(label,value)=>{const row=el('div');row.className='lobby-archive-row';row.append(el('span',label),el('strong',value));report.append(row);};
  report.replaceChildren(el('h4',q.runs+' × '+q.asset+' · '+Math.ceil(q.duration/1000)+' s final job'));
  if(q.construction)report.append(el('p','Build time −'+q.construction.percent+'% · '+q.construction.skills.join(' · ')));
  for(const [k,n] of Object.entries(q.reserved))line(k+' × '+n,q.missing[k]?'Need '+q.missing[k]:'In stock');
  if(q.plan.components.length)report.append(el('h4','Build missing components in this order'));
  for(const c of q.plan.components)line(c.asset+' × '+c.quantity,c.jobs+' job(s) · '+Math.ceil(c.duration/1000)+' s'+(c.owned?'':' · Original needed'));
  if(q.plan.components.length)line('Total build time in one slot',remainingTime(q.plan.serialDuration));
  if(Object.keys(q.plan.sources).length)report.append(el('h4','Remaining supplies after component builds'));
  for(const x of q.plan.sourcing)line(x.asset+' × '+(x.units+x.short).toLocaleString(),x.units.toLocaleString()+' from NPCs · '+x.cost.toLocaleString()+' ISK'+(x.short?' · Still need '+x.short.toLocaleString():''));
  if(q.plan.sourcing.length)line('Local NPC subtotal',q.plan.sourcing.reduce((n,x)=>n+x.cost,0).toLocaleString()+' ISK');
  if(q.plan.sourcing.some(x=>x.local?.players)){
   report.append(el('h4','Lowest local asks including player orders'));
   for(const {asset,local} of q.plan.sourcing)line(asset,local.players.toLocaleString()+' player · '+local.npc.toLocaleString()+' NPC · '+BigInt(local.cost).toLocaleString()+' ISK'+(local.short?' · Still need '+local.short.toLocaleString():''));
   line('Combined subtotal',q.plan.sourcing.reduce((n,x)=>n+BigInt(x.local.cost),0n).toLocaleString()+' ISK');
  }
  const alternatives=q.plan.sourcing.filter(x=>x.alternative);
  if(alternatives.length){
   report.append(el('h4','Regional options for the full quantity'),el('p','Each route starts here. Prices exclude hauling and no cargo moves automatically.'));
   for(const {asset,local,alternative:a} of alternatives){
    line(asset+' · '+a.station,BigInt(a.cost).toLocaleString()+' ISK · '+(local.short?'Covers local shortage':'Save '+(BigInt(local.cost)-BigInt(a.cost)).toLocaleString()+' ISK'));
    report.append(el('small',a.route.join(' → ')));
   }
  }
  if(v.development){
   const budget=q.plan.sourcing.reduce((sum,x)=>sum+Number(x.cost),0);
   const blocked=!q.owned||!q.trained||q.plan.components.some(x=>!x.owned)||q.plan.sourcing.some(x=>x.short);
   report.append(el('h4','Automatic production'),el('p',blocked?'Supply missing inputs and train or acquire all originals before launching.':'Local NPC inputs are purchased upfront. Stay docked for sequential installation and delivery. Keep stock available for later steps.'),
    sharedAction(v,'Start chain · cap '+budget.toLocaleString()+' ISK','chain-start',{station:f.system,asset:q.asset,quantity:q.runs,budget},
    ()=>('Buy missing local NPC materials for up to '+budget.toLocaleString()+' ISK and install the chain for '+q.runs+' × '+q.asset+'?'),blocked||v.development.chain?.status==='active'));
  }
  report.append(el('p',(!q.owned?'Final blueprint required. ':'')+(!q.trained?'Training required. ':'')+'Estimate uses station stock and original research. No items or job slots reserved.'));
 });
 function describeJob(){resetPlan();const o=f.industry.offers.find(x=>x.asset===select.value),originalJobs=o?f.industry.jobs.filter(j=>!j.copy&&j.asset===o.asset&&j.station===f.system):[];
 const locked=originalJobs.length>0,blocked=originalJobs.some(j=>j.kind!=='manufacture');
 const queueFull=f.industry.jobs.length>=f.industry.limit+f.industry.queueLimit;
 const full=f.industry.jobs.filter(j=>j.starts<=v.now&&j.readyAt>v.now).length>=f.industry.limit;
 draft.search=search.value;draft.asset=select.value;
 desc.className='job-recipe';desc.replaceChildren();
 if(o){
  const ownership=o.owned?'Original owned · ME '+o.me+' · TE '+o.te:o.invented?'Requires an invented copy':o.price.toLocaleString()+' ISK for original';
  desc.append(idleSymbol('blueprints',o.asset),el('strong',ownership));
  const inputs=el('div');inputs.className='blueprint-inputs';
  for(const [asset,n] of Object.entries(o.materials)){
   const item=el('div');item.append(el('span',asset),el('b','× '+n.toLocaleString()));inputs.append(item);
  }
  desc.append(el('small','Base materials per run'),inputs);
  if(f.industry.paths[o.asset])desc.append(el('span','Copy to invent '+f.industry.paths[o.asset].product));
  if(!o.owned&&!o.invented&&v.wallet<o.price)desc.append(el('small','Short by '+(o.price-v.wallet).toLocaleString()+' ISK'));
  if(blocked)desc.append(el('small','Original reserved · deliver or cancel its research or copy job first.'));
  else if(queueFull)desc.append(el('small','Queue full · deliver completed jobs or cancel a reservation.'));
  else if(o.owned&&(full||locked))desc.append(el('small','Manufacturing, research and copying can use the next free slot. Check the start time before confirming.'));
  if(!planRuns.validity.valid)desc.append(el('small','Enter 1–100 whole runs'));
 }else desc.textContent='No matching recipe. Clear the search to see all recipes.';
 transfer.hidden=!o?.owned||locked;
 buy.hidden=!!o?.owned||!!o?.invented;
 buy.disabled=!o||o.invented||o.owned||v.wallet<o.price;const unavailable=!o?.owned||queueFull||blocked;
 install.disabled=unavailable||!planRuns.validity.valid;
 install.textContent=full||locked?'Quote queued job…':'Quote job…';
 me.disabled=unavailable||o?.me>=f.industry.researchMax;
 te.disabled=unavailable||o?.te>=f.industry.researchMax;
 duplicate.disabled=!!f.skills.levels.Research&&unavailable;
 }function recipeOptions(){const prev=select.value||draft.asset;select.replaceChildren();for(const o of f.industry.offers.filter(o=>o.asset.toLowerCase().includes(search.value.toLowerCase()))){const opt=el('option',(o.owned?'✓ ':'')+o.asset);opt.value=o.asset;select.append(opt);}if([...select.options].some(x=>x.value===prev))select.value=prev;describeJob();}search.oninput=recipeOptions;select.onchange=describeJob;buy.onclick=()=>{const o=f.industry.offers.find(x=>x.asset===select.value);if(o&&confirm('Buy original for '+o.price+' ISK at this station?'))run(async()=>{await economyAction('buy-blueprint',{asset:o.asset,price:o.price});await refreshEconomy();});};install.onclick=()=>{const qty=planRuns.value;run(async()=>{const q=await economyAction('industry-quote',{asset:select.value,quantity:Number(qty)});if(!q.available){const needs=Object.entries(q.missing).map(([k,n])=>n.toLocaleString()+' '+k);report.replaceChildren(el('p',needs.length?'Missing supplies · '+needs.join(', '):!q.trained?'Complete required manufacturing training.':'Check the original and available queue slots.'));return;}if(confirm(q.asset+' · '+(q.starts?'Scheduled start '+new Date(q.starts).toLocaleString()+'. ':'Start now. ')+'Reserve '+Object.entries(q.reserved).map(([a,n])=>n+' '+a).join(', ')+' for '+q.runs+' units in '+Math.ceil(q.duration/1000)+' seconds?')){await economyAction('install-job',{asset:q.asset,quantity:q.runs,quote:q.quote});await refreshEconomy();}});};function research(kind){run(async()=>{const q=await economyAction('research-quote',{asset:select.value,kind});if(!q.available)throw Error(q.funded?'Research unavailable':'Research requires '+q.fee.toLocaleString()+' ISK');if(confirm((q.starts?'Start '+new Date(q.starts).toLocaleString()+' · Pay now · ':'')+'Research '+q.asset+' to '+kind.toUpperCase()+' '+q.target+' · '+q.fee.toLocaleString()+' ISK'+(q.metallurgy?' · Metallurgy −'+5*q.metallurgy+'%':'')+' in '+Math.ceil(q.duration/1000)+' seconds?')){await economyAction('install-research',{asset:q.asset,kind,quote:q.quote});await refreshEconomy();}});}me.onclick=()=>research('me');te.onclick=()=>research('te');const duplicate=el('button',f.skills.levels.Research?'Copy original…':'Train Research I');duplicate.type='button';
 duplicate.onclick=()=>{
  if(!f.skills.levels.Research)return state.querySelector('.skill-library').showPlan('Blueprint copying',{Research:1});
  const quantity=Number(prompt('Runs on this copy (1–100)','1'));if(!quantity)return;
  run(async()=>{
   const q=await economyAction('copy-quote',{asset:select.value,quantity});
   if(q.reason)throw Error(q.reason);
   if(!confirm((q.starts?'Start '+new Date(q.starts).toLocaleString()+' · Pay now · ':'')+'Copy '+q.asset+' for '+q.runs+' runs · ME '+q.me+' (−'+2*q.me+'% fee) · TE '+q.te+' (−'+2*q.te+'% time) · '+q.fee.toLocaleString()+' ISK · '+q.duration/1000+' seconds?'))return;
   await economyAction('install-copy',{asset:q.asset,quantity,quote:q.quote});await refreshEconomy();
  });
 };
 lookup.append(search,select);inputs.append(el('span','Runs'),planRuns,preview);
 actions.append(buy,install,me,te,duplicate);
 industry.append(lookup,desc,inputs,report,actions,transfer);
 recipeOptions();
 if(v.commerce?.nearby.length){
  const recipient=el('select'),gift=el('button','Gift selected original…');
  recipient.setAttribute('aria-label','Original blueprint recipient');
  for(const p of v.commerce.nearby){const opt=el('option',p.name);opt.value=p.id;recipient.append(opt);}
  gift.type='button';gift.onclick=()=>{
   const o=f.industry.offers.find(x=>x.asset===select.value),target=recipient.value;
   if(!o?.owned)return alert('Choose an original you own at this station.');
   if(confirm('Give the unlimited '+o.asset+' original and all research (ME '+o.me+', TE '+o.te+') to '+recipient.selectedOptions[0].textContent+' for free? This is permanent.'))
    run(async()=>{await economyAction('transfer-original',{asset:o.asset,me:o.me,te:o.te,target});await refreshEconomy();});
  };
  transfer.append(recipient,gift);
 }
 const library=el('details'),copies=f.industry.copies,filter=el('input'),available=el('input'),label=el('label'),empty=el('p','No matching copies');
 library.className='copy-library';library.append(el('summary','Station blueprint copies · '+copies.length));
 filter.type='search';filter.placeholder='Find blueprint copy';filter.setAttribute('aria-label',filter.placeholder);
 available.type='checkbox';label.append(available,el('span','Available copies only'));
 function filterCopies(){
  const term=filter.value.trim().toLowerCase();let count=0;
  library.querySelectorAll('.copy-card').forEach((row,i)=>{
   row.hidden=!copies[i].asset.toLowerCase().includes(term)||(available.checked&&!!copies[i].job);
   if(!row.hidden)count++;
  });
  empty.hidden=count>0;
 }
 filter.oninput=available.onchange=filterCopies;
 if(copies.length)library.append(metrics([['Available',copies.filter(c=>!c.job).length],['In use',copies.filter(c=>c.job).length],['Available runs',copies.reduce((n,c)=>n+(c.job?0:c.runs),0)]]),filter,label,empty);
 else library.append(el('p','Copy an original blueprint to manufacture from a limited number of runs.'));
 for(const c of f.industry.copies){
  const row=el('div'),use=el('button',c.job?'In use':'Manufacture…');row.className='copy-card';
  use.type='button';use.disabled=!!c.job;
  use.onclick=()=>{
   const quantity=Number(prompt('Manufacturing runs · '+c.runs+' available','1'));if(!quantity)return;
   run(async()=>{
    const request={asset:c.asset,quantity,copy:c.id},q=await economyAction('industry-quote',request);
    if(!q.trained)throw Error('Train Industry V and both invention sciences');if(!q.available)throw Error('Check station materials and queue space');
    if(!confirm('Use '+quantity+' runs of '+c.asset+' and reserve '+Object.entries(q.reserved).map(([k,n])=>n+' '+k).join(', ')+(q.starts?' starting '+new Date(q.starts).toLocaleString():' now')+'?'))return;
    await economyAction('install-job',{...request,quote:q.quote});await refreshEconomy();
   });
  };
  row.append(el('span',c.asset+' · ME '+c.me+' · TE '+c.te+' · '+c.runs+' runs'),use);library.append(row);
  const build=Object.values(f.industry.paths).find(p=>p.product===c.asset);
  if(c.invented&&build&&(!(f.skills.levels.Industry>=5)||build.science.some(k=>!f.skills.levels[k]))){
   const req={Industry:5,...Object.fromEntries(build.science.map(k=>[k,1]))};
   use.textContent='Train manufacturing skills';
   use.onclick=()=>state.querySelector('.skill-library').showPlan(c.asset,req);
  }
  if(!c.job&&v.commerce?.nearby.length){
   const recipient=el('select'),give=el('button','Gift copy…');
   recipient.setAttribute('aria-label','Recipient for '+c.asset);
   for(const p of v.commerce.nearby){const opt=el('option',p.name);opt.value=p.id;recipient.append(opt);}
   give.type='button';give.onclick=()=>{
    const target=recipient.value;
    if(confirm('Permanently give '+c.asset+' ('+c.runs+' runs, ME '+c.me+', TE '+c.te+') to '+recipient.selectedOptions[0].textContent+' for free?'))
     run(async()=>{await economyAction('transfer-copy',{copy:c.id,target});await refreshEconomy();});
   };
   row.append(recipient,give);
  }
  const path=f.industry.paths[c.asset];
  if(path&&!c.job){
   const skills=[...path.science,path.encryption],requires=Object.fromEntries(skills.map(k=>[k,1]));
   const trained=skills.every(k=>f.skills.levels[k]>=1);
   const start=el('button',trained?'Invent '+path.product+'…':'Train for '+path.product);
   start.type='button';const mod=el('select');mod.setAttribute('aria-label','Decryptor for '+c.asset);
   for(const name of ['None','Accelerant Decryptor',...(c.asset==='Capacitor Recharger'?[]:['Symmetry Decryptor'])])mod.append(el('option',name));
   if(trained)row.append(mod);
   start.onclick=()=>{
    if(!trained)return state.querySelector('.skill-library').showPlan(path.product,requires);
    run(async()=>{
     const args={copy:c.id,decryptor:mod.selectedIndex===0?false:mod.selectedIndex===1?true:mod.value};
     const q=await economyAction('invention-quote',args);
     const terms=(q.starts?'Scheduled '+new Date(q.starts).toLocaleString()+' · Reserve now · ':'')+q.product+' · '+(100*q.chance).toFixed(1)+'% chance · Copy bonus +'+q.chanceBonus+' percentage points, −'+q.timeDiscount+'% time · '+q.outRuns+' runs · ME '+q.me+' / TE '+q.te+' · '+q.duration/1000+' s · '+q.fee.toLocaleString()+' ISK · '+Object.entries(q.reserved).map(([k,n])=>n+' '+k).join(', ');
     if(q.reason)return alert(terms+' · '+q.reason);
     if(confirm(terms+'. Spend one source run even on failure?')){
      await economyAction('install-invention',{...args,quote:q.quote});await refreshEconomy();
     }
    });
   };
   row.append(start);
  }
 }
 filterCopies();industry.append(library);}industry.classList.add('pilot-industry');state.append(industry);
if(f.docked){const refine=el('details');refine.append(el('summary','Station refining · Ore, ice and gas'),el('p','Uses catalog reference prices for service fees, not live market quotes.'));for(const i of v.inventory.filter(x=>v.refinable.includes(x.asset))){const batch=v.gasBatches?.[i.asset]||1;
 const b=el('button',batch>1?'Process '+i.asset+' · '+batch+' per batch…':'Refine '+i.asset+'…');
 b.type='button';b.disabled=i.amount<batch;b.onclick=()=>{const qty=prompt(batch>1?'Gas units in multiples of '+batch+' · Refining improves condensate output':'Quantity to refine',String(Math.floor(Math.min(i.amount,100)/batch)*batch));if(qty===null)return;run(async()=>{const q=await economyAction('refine-quote',{asset:i.asset,quantity:Number(qty)});if(!q.affordable)throw Error('Insufficient stock or ISK for this quote');if(confirm('Refine '+q.quantity+' '+q.asset+' for '+q.fee+' ISK? Receive '+Object.entries(q.outputs).map(([k,n])=>n+' '+k).join(', ')+' into station inventory. Processing bonus +'+q.processing.percent+'% · '+q.processing.skill+'.')){await economyAction('refine-ore',{asset:i.asset,quantity:q.quantity,quote:q.quote});await refreshEconomy();}});};refine.append(b);}state.append(refine);for(const i of v.inventory){const b=el('button','Load '+i.asset+'…');b.type='button';b.onclick=()=>{const q=prompt('Quantity to load',String(Math.min(i.amount,100)));if(q!==null)run(async()=>{await economyAction('load',{asset:i.asset,quantity:Number(q)});await refreshEconomy();});};state.append(b);}for(const i of f.cargo){const b=el('button','Unload '+i.amount+' '+i.asset);b.type='button';b.onclick=()=>run(async()=>{await economyAction('unload',{asset:i.asset,quantity:i.amount,hold:i.hold});await refreshEconomy();});state.append(b);}}
const commerce=el('details');commerce.className='pilot-commerce';commerce.open=economyCommerceOpen;commerce.ontoggle=()=>{economyCommerceOpen=commerce.open;};commerce.append(el('summary','Regional markets, NPC supply & direct trade'),el('p','NPC quotas reset daily at 00:00 UTC; limit orders can include current NPC prices at placement. Direct offers do not reserve assets and expire after one hour. Both pilots must remain docked here at acceptance.'));
commerce.append(regionalMarket(v),vendorBoard(v),materialContracts(v));const c=v.commerce,q=c.npc;commerce.append(el('h4','NPC supply · '+v.item));if(q){
 const quotes=el('div');quotes.className='console-grid npc-quotes';commerce.append(quotes);
 for(const side of ['buy','sell']){
 const card=el('div'),available=side==='buy'?q.availableToBuy:q.availableToSell,price=side==='buy'?q.buyPrice:q.sellPrice;
 card.append(el('small',side==='buy'?'Buy price':'Sell price'),el('strong',price.toLocaleString()+' ISK'),el('span',available.toLocaleString()+' units at this price'));
 quotes.append(card);const b=el('button',side==='buy'?'Buy from NPC…':'Sell to NPC…');b.type='button';b.disabled=!f.docked||!(side==='buy'?q.availableToBuy:q.availableToSell);b.onclick=()=>{const qty=prompt('Quantity','1');if(qty===null)return;const n=Number(qty),unit=side==='buy'?q.buyPrice:q.sellPrice;if(!Number.isSafeInteger(n)||n<1)return;if(confirm((side==='buy'?'Buy ':'Sell ')+n+' '+q.asset+' for '+(n*unit).toLocaleString()+' ISK?'))run(async()=>{await economyAction('npc-'+side,{asset:q.asset,quantity:n,quote:q.quote});await refreshEconomy();});};card.append(b);}}else commerce.append(el('p','NPC supply is not available for this item. Select a manufacturing input or ore in the market item field.'));
commerce.append(el('h4','Direct trade offers'));for(const t of c.pending){const incoming=t.recipient===v.pilot,r=el('article');r.className='lobby-card';r.append(el('strong',incoming?'From '+t.senderName:'To '+t.recipientName),el('p',t.senderName+' gives '+t.give_qty+' '+t.give_asset+'; '+t.recipientName+' gives '+t.want_qty+' '+t.want_asset),el('p',t.station+' · expires '+new Date(t.expires).toLocaleTimeString()));for(const action of incoming?['trade-accept','trade-decline']:['trade-cancel']){const b=el('button',action==='trade-accept'?'Accept & settle…':action==='trade-decline'?'Decline':'Cancel');b.type='button';b.disabled=action==='trade-accept'&&(!f.docked||f.system!==t.station);b.onclick=()=>{if(action==='trade-accept'&&!confirm('Settle exactly the displayed offer? Both sides must have the stated assets.'))return;run(async()=>{await economyAction(action,{trade:t.id});await refreshEconomy();});};r.append(b);}
 const expiry=el('small');r.prepend(expiry);
 watch(r,now=>{
  const left=t.expires-now;
  expiry.textContent=left>0?'Expires in '+remainingTime(left):'Expired';
  if(left<=0)for(const action of r.querySelectorAll('button'))action.disabled=true;
  return left>0;
 });
 commerce.append(r);}
if(f.docked&&c.nearby.length){const form=el('form'),target=el('select');for(const p of c.nearby){const opt=el('option',p.name+' · '+p.id.slice(0,8));opt.value=p.id;target.append(opt);}function field(label,kind,def){const l=el('label',label),i=el('input');i.type=kind;i.required=true;i.value=def;if(kind==='number'){i.min='1';i.max='1000000000';i.step='1';}else{i.maxLength=120;i.setAttribute('list','economy-items');}l.append(i);form.append(l);return i;}const l=el('label','Docked recipient');l.append(target);form.append(l);const give=field('You give (catalog item or ISK)','text',v.item),gq=field('Quantity you give','number','1'),want=field('You receive (catalog item or ISK)','text','ISK'),wq=field('Quantity you receive','number','1'),b=el('button','Send confirmed offer…');form.append(b);form.onsubmit=e=>{e.preventDefault();if(confirm('Offer '+gq.value+' '+give.value+' for '+wq.value+' '+want.value+'? No assets are reserved until acceptance.'))run(async()=>{await economyAction('trade-offer',{target:target.value,giveAsset:give.value.trim(),giveQty:Number(gq.value),wantAsset:want.value.trim(),wantQty:Number(wq.value)});await refreshEconomy();});};commerce.append(form);}else commerce.append(el('p','No eligible docked recipient at this station.'));state.append(commerce);
const treasury=el('details');treasury.className='pilot-treasury';treasury.open=economyTreasuryOpen;treasury.ontoggle=()=>{economyTreasuryOpen=treasury.open;};treasury.append(el('summary','Corporation treasury'));const tr=v.treasury;
if(!tr)treasury.append(el('p','Join a player corporation to access its shared treasury.'));else{treasury.append(metrics([['Corporation',tr.ticker],['Balance',tr.balance.toLocaleString()+' ISK'],['Sales tax',(tr.taxBps/100).toFixed(2)+'%'],['Access',tr.owner?'Owner':'Member']]),el('p','Tax applies to completed player-market and NPC sales, not deposits, direct trades, or refunds. Only the current corporation owner may withdraw or change tax.'));
for(const action of ['corp-deposit',...(tr.owner?['corp-withdraw','corp-tax']:[])]){const b=el('button',{'corp-deposit':'Deposit ISK…','corp-withdraw':'Withdraw ISK…','corp-tax':'Set sales tax…'}[action]);b.type='button';b.onclick=()=>{const raw=prompt(action==='corp-tax'?'Tax percent (0–20, up to two decimal places)':'Whole ISK amount',action==='corp-tax'?String(tr.taxBps/100):'1000');if(raw===null)return;const value=Number(raw);const tax=action==='corp-tax';
 if(tax?!/^\d+(?:\.\d{1,2})?$/.test(raw.trim())||value>20:!Number.isSafeInteger(value)||value<1){
  alert(tax?'Enter 0 to 20 with up to two decimal places.':'Enter a positive whole ISK amount.');return;
 }
 if(!confirm(b.textContent.replace('…','')+' · '+(tax?value.toFixed(2)+'%':value.toLocaleString()+' ISK')+' · '+tr.ticker+'?'))return;run(async()=>{await economyAction(action,{corporation:tr.id,...(action==='corp-tax'?{rate:Math.round(value*100)}:{quantity:value})});await refreshEconomy();});};treasury.append(b);}
const ledger=el('div');ledger.className='corp-ledger';
 for(const h of tr.history){
  const row=el('div');row.append(el('strong',h.kind),el('b',h.amount.toLocaleString()+' ISK'),el('small',new Date(h.at).toLocaleString()+' · pilot '+h.actor.slice(0,8)));ledger.append(row);
 }
 if(tr.history.length)treasury.append(el('h4','Recent transactions'),ledger);}if(v.community?.project){
  treasury.append(arrayProject(v,v.community.project));
  for(const facility of v.community.facilities||[])treasury.append(arrayProject(v,facility));
 }state.append(treasury);

const rocks=el('select');rocks.setAttribute('aria-label','Target asteroid');
 for(const rock of f.belt.asteroids){
  const option=el('option',rock.distance+' km · '+rock.remaining.toLocaleString()+' / '+rock.capacity.toLocaleString()+' '+f.belt.ore);
  option.value=rock.id;option.disabled=!rock.remaining;rocks.append(option);
 }
 rocks.value=v.miningTarget||f.belt.asteroids.find(x=>x.remaining)?.id||'rock-1';
 rocks.disabled=!!v.readyAt||!f.belt.remaining;
 const survey=el('h3','Asteroid survey');survey.className='pilot-survey';survey.tabIndex=-1;state.append(survey);
 if(v.region?.discovery)state.append(sharedAction(v,'Recover discovery · 10 '+f.ore+' · '+v.region.remaining+' caches left','recover-discovery',{ship:f.activeShip,period:v.region.period},()=>('Recover ore at '+f.system+'? One cache per pilot per system during this discovery.'),v.region.claimed||!v.region.remaining||f.docked||!!f.travel||inCombat||!!v.readyAt||!!f.exploration.pending));
 state.append(rocks);
 state.append(el('p','Shared asteroid belt: '+f.belt.remaining.toLocaleString()+' / '+f.belt.capacity.toLocaleString()+' '+f.belt.ore+(f.belt.respawnAt?' · Respawns '+new Date(f.belt.respawnAt).toLocaleTimeString():'')),el('p',(v.readyAt?'Planned collection: '+v.yield+' units':'Mining yield: '+v.yield+' units / 60s')+' · fitted bonus '+Math.round(v.miningPlan.equipment*100)+'% · skill bonus '+Math.round(v.miningPlan.skills*100)+'% · laser multiplier ×'+Number(v.miningPlan.factor.toFixed(3))+(v.miningPlan.extra?' · world and crystal bonuses +'+v.miningPlan.extra+'%':'')+' · drones +'+v.miningPlan.droneYield+(v.miningPlan.reason&&!v.miningPlan.droneYield?' · '+v.miningPlan.reason:'')));const mining=el('button',v.readyAt?(v.readyAt<=v.now?'Claim mined ore':'Check mining progress'):'Mine '+f.ore+' (60 seconds)');mining.type='button';mining.disabled=f.docked||!!f.travel||inCombat||!!f.exploration.pending||(!v.readyAt&&(!f.belt.remaining||!v.miningPlan.quantity));if(v.readyAt)watch(mining,now=>{
  mining.disabled=now<v.readyAt;
  mining.textContent=mining.disabled?'Mining · '+remainingTime(v.readyAt-now):'Claim mined ore';return mining.disabled;
 });
 mining.onclick=()=>run(async()=>{if(!v.readyAt)await economyAction('start-mining',{target:rocks.value});else{const r=await economyAction('claim-mining');alert('Extracted '+r.yield+' units.');}await refreshEconomy();});state.append(mining);if(v.readyAt){state.append(el('p','Ready: '+new Date(v.readyAt).toLocaleTimeString()));const b=el('button','Cancel mining');b.type='button';b.onclick=()=>run(async()=>{await economyAction('cancel-mining');await refreshEconomy();});state.append(b);}$('economy-order').querySelector('button').disabled=!f.docked;book.append(el('h3','Open orders · '+v.item));for(const o of v.orders){const row=el('article');row.className='lobby-card';row.append(el('strong',o.side.toUpperCase()+' · '+o.remaining+' × '+o.price+' ISK'),el('p',o.name));if(!o.mine&&f.docked){const b=el('button','Fill order…');b.type='button';b.onclick=()=>{const q=prompt('Quantity at '+o.price+' ISK per unit',String(o.remaining));if(q===null||!confirm('Settle '+q+' units at '+o.price+' ISK each?'))return;run(async()=>{await economyAction('take',{order:o.id,quantity:Number(q),price:o.price});await refreshEconomy();});};row.append(b);}book.append(row);}if(v.npcFills.length){
 const log=el('details');log.append(el('summary','Recent standing NPC fills'));
 for(const x of v.npcFills)log.append(el('p',new Date(x.filled_at).toLocaleString()+' · '+x.location+' · '+x.side+' '+x.quantity+' '+x.asset+' @ '+x.price+' ISK · tax '+x.tax));
 book.append(log);
}
book.append(el('h3','Your escrowed orders'));for(const o of v.mine){const row=el('div');row.className='lobby-archive-row';row.append(el('span',o.side+' '+o.remaining+' '+o.asset+' @ '+o.price+' · '+o.location+(o.standingNpc?' · NPC matching active':'')));const b=el('button','Cancel');b.type='button';b.onclick=()=>run(async()=>{if(confirm('Cancel and return remaining escrow?')){await economyAction('cancel',{order:o.id});await refreshEconomy();}});row.append(b);book.append(row);}}
$('economy-panel').ontoggle=()=>{if($('economy-panel').open)run(()=>refreshEconomy());};$('economy-refresh').onclick=()=>run(()=>refreshEconomy());$('economy-pilot').onchange=()=>run(()=>refreshEconomy());$('economy-order').onsubmit=e=>{e.preventDefault();const a=Object.fromEntries(new FormData(e.currentTarget));if(!confirm('Place '+a.side+' limit order for '+a.quantity+' units at '+a.price+' ISK each? '+(a.standingNpc?'Keep matching NPC quotes until filled or cancelled, including while offline. ':a.includeNpc?'Include NPC quotes. ':'Players only. ')+'Unfilled quantity remains escrowed.'))return;run(async()=>{const r=await economyAction('place',{side:a.side,includeNpc:!!a.includeNpc,standingNpc:!!a.standingNpc,quantity:Number(a.quantity),price:Number(a.price)});await refreshEconomy();const fills=r.fills||[],q=fills.reduce((n,f)=>n+f.quantity,0),v=fills.reduce((n,f)=>n+f.value,0);if(q)alert('Matched '+q.toLocaleString()+' units for '+v.toLocaleString()+' ISK. NPC units: '+fills.filter(x=>x.npc).reduce((n,x)=>n+x.quantity,0)+'. Remaining: '+r.remaining.toLocaleString());});};
run(refresh);

function exportTrades(book,period,includeNpc,totals){
 const cell=value=>{
  let text=String(value);
  if(/^[\s]*[=+@-]/.test(text))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
 };
 const lines=[['UTC date','Region','Item','Period days','Includes NPC','Volume','Low ISK','High ISK','Weighted average ISK','Trade value ISK']];
 for(const [day,t] of [...totals].sort(([a],[b])=>a-b)){
  lines.push([new Date(day*86400000).toISOString().slice(0,10),book.region,book.item,period,includeNpc?'yes':'no',
   t.volume,t.low,t.high,(t.value/t.volume).toFixed(2),t.value]);
 }
 const csv=lines.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
 const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
 const link=el('a');link.href=url;
 link.download=['trades',book.region,book.item,period+'d',includeNpc?'all':'players',new Date(book.now).toISOString().slice(0,10)].join('-').replace(/[^a-zA-Z0-9_-]/g,'_')+'.csv';
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function sharedAction(v,label,action,args,message,disabled=false){
 const button=el('button',label);button.type='button';button.disabled=disabled;
 button.onclick=()=>run(async()=>{
  const payload=typeof args==='function'?args():args;
  if(!payload||!confirm(message(payload)))return;
  await economyAction(action,{...payload,pilot:v.pilot});await refreshEconomy();
 });
 return button;
}
function materialContracts(v){
 const panel=el('details'),orders=v.commerce.contracts||[];
 panel.className='community-panel';
 panel.append(el('summary','Player contracts · '+orders.length),el('p','Choose the material in the market. Rewards and outgoing goods are held in escrow. Couriers have 24 hours from pickup. After expiry the issuer can reclaim the goods and reward.'));
 const offer=v.commerce.npc;
 if(offer){
  const form=el('div');form.className='profile-settings';
  function amount(name){
   const label=el('label'),input=el('input');input.type='number';input.min='1';input.max='1000000000';input.step='1';
   label.append(el('span',name),input);form.append(label);return input;
  }
  function choose(name,items){
   const label=el('label'),select=el('select');select.setAttribute('aria-label',name);label.append(el('span',name),select);
   for(const text of items)select.append(el('option',text));
   form.append(label);return select;
  }
  const type=choose('Contract type',['Material request','Item exchange','Courier']);
  const dest=choose('Destination',v.commerce.destinations||[]);
  const give=choose('Offered item',(v.commerce.materials||[]).filter(x=>x!==offer.asset));
  const units=amount(offer.asset+' units'),pay=amount('Total reward in ISK');
  type.onchange=()=>{
   dest.parentElement.hidden=type.selectedIndex!==2;give.parentElement.hidden=type.selectedIndex!==1;
   pay.previousSibling.textContent=type.selectedIndex===1?'Offered quantity':'Total reward in ISK';
  };type.onchange();
  form.append(sharedAction(v,'Fund contract','post-contract',()=>{
   const quantity=units.valueAsNumber,wantQty=pay.valueAsNumber;
   if(![quantity,wantQty].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=1000000000)||(type.selectedIndex!==1&&wantQty>v.wallet))throw Error('Check whole units, reward and wallet balance');
   return {quantity,wantQty,asset:offer.asset,kind:['material','exchange','courier'][type.selectedIndex],giveAsset:type.selectedIndex===1?give.value:undefined,destination:type.selectedIndex===2?dest.value:undefined};
  },a=>'Reserve '+a.wantQty.toLocaleString()+' '+(a.giveAsset||'ISK')+' for '+a.quantity.toLocaleString()+' '+a.asset+' at '+v.station+(a.destination?' → '+a.destination:'')+'?',!v.flight.docked));
  panel.append(form);
 }else panel.append(el('p','Select an NPC-stocked material in the market to post a request.'));
 for(const c of orders){
  const mine=c.issuer===v.pilot,card=el('article');
  const stock=v.inventory.find(x=>x.asset===c.asset)?.amount||0;
  const courier=c.kind==='courier',carried=c.status==='carried',expired=carried&&v.now>=c.expires;
  const terms=c.units.toLocaleString()+' '+c.asset+' at '+c.station+(courier?' → '+c.destination:'')+' for '+c.reward.toLocaleString()+' '+(c.offered||'ISK');
  const label=mine?'Cancel and refund':carried?'Deliver parcel':courier?'Collect parcel':'Deliver materials';
  card.append(el('strong',terms),el('small',mine?'Your funded request':c.name+(courier?'':' · '+stock.toLocaleString()+' in stock')));
  if(carried)card.append(el('small',expired?'Expired · issuer can reclaim':'Delivery by '+new Date(c.expires).toLocaleString()));
  card.append(sharedAction(v,label,mine?'cancel-contract':carried?'deliver-contract':'fill-contract',{trade:c.id},
   ()=>label+' · '+terms+'?'+(courier&&!carried&&!mine?' Sealed cargo blocks switching ships and loss-enabled patrols for up to 24 hours.':''),
   mine?carried&&!expired:!!c.ownAccount||!v.flight.docked||expired||(carried?v.flight.system!==c.destination:!courier&&stock<c.units)));
  panel.append(card);
 }
 return panel;
}
function arrayProject(v,x){
 const panel=el('details');panel.className='community-panel';
 const [name,effect]=({shipyard:['Shipyard','New hull jobs take 10% less time.'],laboratory:['Research laboratory','Material and time research jobs take 10% less time.'],warehouse:['Mineral warehouse','All members can deposit. Only the owner can retrieve. Capacity 100,000 units.']})[x.kind]||['Corporation mining array','All members gain +5% ore laser yield.'];
 panel.append(el('summary',name+' · '+(x.complete?'Online':'Construction')),
  el('p',effect+' Contributions consume Jita minerals permanently. Disbanding removes the array.'));
 for(const [asset,target] of Object.entries(x.recipe)){
  const done=x.stock[asset]||0,stock=v.inventory.find(i=>i.asset===asset)?.amount||0;
  const row=el('article'),meter=el('progress');meter.max=target;meter.value=done;meter.setAttribute('aria-label',asset+' contributed');
  row.append(el('strong',asset+' · '+done.toLocaleString()+' / '+target.toLocaleString()),meter);
  if(done<target){
   const max=Math.min(stock,target-done);
   row.append(sharedAction(v,'Contribute '+asset,'build-array',()=>{
    const quantity=Number(prompt('How many '+asset+'? Up to '+max,max));if(!quantity)return;
    return {asset,quantity,corporation:x.corp,kind:x.kind};
   },a=>'Permanently contribute '+a.quantity+' '+asset+' to '+v.treasury.ticker+'?',!max||!v.flight.docked||v.station!=='Jita'));
  }
  if(x.kind==='warehouse'&&x.complete){
   const held=v.treasury.storage.find(i=>i.asset===asset)?.amount||0;
   row.replaceChildren(el('strong',asset+' · '+held.toLocaleString()+' stored'));
   for(const store of v.treasury.owner?[true,false]:[true]){
    const verb=store?'Store':'Retrieve';
    row.append(sharedAction(v,verb+' '+asset,store?'corp-store':'corp-retrieve',()=>{
     const quantity=Number(prompt(verb+' how many '+asset+'?','1'));
     return quantity?{quantity,asset,corporation:x.corp}:null;
    },a=>verb+' '+a.quantity+' '+asset+' at the Jita warehouse?',!v.flight.docked||v.station!=='Jita'||!(store?stock:held)));
   }
  }
  panel.append(row);
 }
 return panel;
}
function crystalBay(v){
 const {grade,cores,dry}=v.community.gear,panel=el('details'),cost=2**grade;
 panel.className='community-panel';
 panel.append(el('summary','Mining crystal · '+['Standard','Refined','Rare','Exceptional'][grade]+' · +'+grade*2+'%'),
  el('p',cores+(cores===1?' salvage core':' salvage cores')+' · '+(10-dry)+(dry===9?' eligible victory':' eligible victories')+' until a guaranteed drop. Each bounty victory has a 10% chance. A drop resets the guarantee.'),
  el('small','Bound to this pilot. Improves ore laser yield on compatible ships. Upgrade while docked.'));
 if(grade<3)panel.append(sharedAction(v,'Upgrade · '+cost+(cost===1?' core':' cores'),'upgrade-crystal',{grade},
  ()=>'Spend '+cost+(cost===1?' salvage core':' salvage cores')+' to raise the crystal bonus to '+(grade+1)*2+'%?',!v.flight.docked||cores<cost));
 panel.append(el('h4','Equipment quality'),el('small','Pilot-bound upgrades share the same salvage cores. Each grade improves the listed effect.'));
 for(const [kind,label,effect] of [['weapons','Weapons','patrol damage'],['shields','Shields','maximum shield'],['drones','Drones','combat drone damage'],['industry','Industrial modules','manufacturing time']]){
  const level=v.community.grades?.[kind]||0,price=2**level,row=el('article');
  row.append(el('strong',label+' · '+['Standard','Refined','Rare','Exceptional'][level]),el('span',(kind==='industry'?'−'+2*level:'+'+5*level)+'% '+effect));
  if(level<3)row.append(sharedAction(v,'Improve '+label+' · '+price+(price===1?' core':' cores'),'upgrade-grade',{kind,grade:level},
   ()=>'Spend '+price+' salvage core(s) to improve '+label+'?',!v.flight.docked||cores<price));
  panel.append(row);
 }
 return panel;
}
function careerDirectory(v,paths){
 const panel=el('details'),select=el('select'),list=el('div');
 panel.className='community-panel';select.setAttribute('aria-label','Leaderboard career');
 for(const path of paths){const option=el('option',path.name);option.value=path.id;select.append(option);}
 const publish=!v.community.published;
 panel.append(el('summary','Career rankings · '+(publish?'Private profile':'Public profile')),
  el('p','Top 25 active published pilots per career. Publishing shares your pilot name, selected title, specialisation and all six career totals.'),
  sharedAction(v,publish?'Publish profile':'Hide profile','profile-visibility',{publish},()=>publish?'Share this profile with other shared-world pilots?':'Remove this pilot from public rankings?'),select,list);
 let revision=0;
 async function load(){
  const token=++revision,path=paths.find(x=>x.id===select.value);
  const rows=await economyAction('career-board',{track:path.id,pilot:v.pilot});
  if(token!==revision)return;
  list.replaceChildren();
  if(!rows.length)list.append(el('p','No published pilots in this career yet.'));
  rows.forEach((r,i)=>{
   const entry=el('details');
   entry.append(el('summary',(i+1)+'. '+r.name+' · '+r.total.toLocaleString()+' '+path.unit),
    el('strong',r.title?careerTitle(r.title):'No title selected'),
    el('p','Specialisation · '+(paths.find(x=>x.id===r.specialty)?.name||'None')));
   for(const x of paths)entry.append(el('div',x.name+' · '+(r.stats[x.id]||0).toLocaleString()+' '+x.unit));
   list.append(entry);
  });
 }
 panel.ontoggle=()=>{if(panel.open)run(load);};select.onchange=()=>run(load);
 return panel;
}
function regionalMarket(v){
 const panel=el('details'),tools=el('div'),region=el('select'),order=el('select'),npc=el('input'),label=el('label');
 const list=el('div'),status=el('p'),refresh=el('button','Refresh prices');
 panel.className='regional-market';tools.className='library-tools';list.className='library-list';
 region.setAttribute('aria-label','Market region');order.setAttribute('aria-label','Rank stations');
 for(const name of ['Lowest ask','Highest bid','Fewest jumps'])order.append(el('option',name));
 npc.type='checkbox';npc.checked=true;label.append(npc,el('span','Include NPCs'));
 refresh.type='button';status.setAttribute('role','status');
 tools.append(region,order,label,refresh);
 const trend=el('details'),days=el('div');
 const span=el('select');span.setAttribute('aria-label','Trade history period');
 for(const n of [30,90,365]){const opt=el('option','Last '+n+' days');opt.value=n;span.append(opt);}
 span.onchange=draw;
 const download=el('button','Export history CSV');download.type='button';download.disabled=true;
 trend.append(el('summary','Trade history (UTC)'),span,download,days);
 const highlights=el('div');highlights.className='console-grid price-leaders';
 panel.append(el('summary','Regional prices · '+v.item),tools,status,highlights,trend,list);
 let book;
 function levels(rows,vendor,side,next){
  const prices=rows.map(r=>({...r,npc:0}));
  if(npc.checked)for(const tier of [vendor,next]){
   if(!tier)continue;
   const same=prices.find(r=>r.price===tier.price);
   if(same){same.amount+=tier.amount;same.npc+=tier.amount;}
   else prices.push({...tier,npc:tier.amount});
  }
  return prices.sort((a,b)=>side*(a.price-b.price));
 }
 function draw(){
  if(!book)return;
  const totals=new Map(),period=Number(span.value),today=Math.floor(book.now/86400000);
  const current={value:0,volume:0},prior={value:0,volume:0};
  for(const h of book.history||[]){
   if(h.npc&&!npc.checked)continue;
   const age=today-h.day;
   if(age<0||age>=2*period)continue;
   const bucket=age<period?current:prior;
   bucket.volume+=h.volume;bucket.value+=h.value;
   if(bucket===prior)continue;
   const t=totals.get(h.day)||{volume:0,value:0,low:Infinity,high:0};
   t.volume+=h.volume;t.value+=h.value;t.low=Math.min(t.low,h.low);t.high=Math.max(t.high,h.high);totals.set(h.day,t);
  }
  download.disabled=!totals.size;
  const includeNpc=npc.checked,snapshot=book;
  download.onclick=()=>exportTrades(snapshot,period,includeNpc,totals);
  days.replaceChildren(el('p',totals.size?'Volume-weighted average and daily range in ISK · Bars show units traded':'No recorded trades for this selection since history began in dev185.'));
  const summary=x=>x.volume?(x.value/x.volume).toFixed(2)+' ISK · '+x.volume.toLocaleString()+' units':'No recorded trades';
  if(current.volume||prior.volume){
   days.append(el('p','Selected '+period+' days · '+summary(current)),el('p','Previous '+period+' days · '+summary(prior)));
   if(current.volume&&prior.volume){
    const change=100*((current.value/current.volume)/(prior.value/prior.volume)-1);
    days.append(el('p','Weighted price change '+(change>0?'+':'')+change.toFixed(2)+'%'));
   }
  }
  const peak=Math.max(1,...Array.from(totals.values(),x=>x.volume));
  for(const [day,t] of totals){
   const bar=el('meter');bar.max=peak;bar.value=t.volume;bar.setAttribute('aria-label','Units traded');
   days.append(el('p',new Date(day*86400000).toISOString().slice(0,10)+' · Avg '+(t.value/t.volume).toFixed(2)+' · '+t.low+'–'+t.high+' ISK · '+t.volume.toLocaleString()+' units'),bar);
  }
  const rows=book.rows.map(r=>({...r,bids:levels(r.buy,r.bid,-1,r.nextBid),asks:levels(r.sell,r.ask,1,r.nextAsk),jumps:r.route?r.route.length-1:Infinity}));
  const value=r=>order.selectedIndex===2?r.jumps:order.selectedIndex===1?-(r.bids[0]?.price??-Infinity):r.asks[0]?.price??Infinity;
  rows.sort((a,b)=>value(a)-value(b)||a.jumps-b.jumps||a.station.localeCompare(b.station));
  status.textContent=book.region+' · '+rows.length+' stations · '+new Date(book.now).toLocaleTimeString()+' · Your own orders are excluded. Dock locally to trade.';
  list.replaceChildren();
  highlights.replaceChildren();
  const stations=new Map();
  for(const [side,label,direction] of [['bids','Highest bid',-1],['asks','Lowest ask',1]]){
   const best=rows.filter(r=>r[side].length).sort((a,b)=>direction*(a[side][0].price-b[side][0].price)||a.jumps-b.jumps)[0];
   const button=el('button');button.type='button';button.disabled=!best;
   button.append(el('small',label));
   if(best){
    const q=best[side][0];
    button.append(el('strong',q.price.toLocaleString()+' ISK'),el('span',best.station+' · '+q.amount.toLocaleString()+' units ›'));
    button.onclick=()=>{
     const detail=stations.get(best);detail.open=true;
     detail.querySelector('summary').focus();detail.scrollIntoView({block:'nearest'});
    };
   }else button.append(el('strong','No orders'));
   highlights.append(button);
  }
  const quote=r=>r?r.price.toLocaleString()+' ISK × '+r.amount.toLocaleString()+(r.npc?' ('+r.npc.toLocaleString()+' NPC)':''):'—';
  for(const r of rows){
   const detail=el('details'),summary=el('summary'),line=el('div');
   const route=r.route?r.jumps?r.jumps+' jumps · '+(v.flight.travelMs*r.jumps/1000).toFixed(1)+' s':'Here':'No station route';
   stations.set(r,detail);summary.className='station-quote';
   summary.append(el('strong',r.station+' · '+route),el('small','Bid '+quote(r.bids[0])),el('small','Ask '+quote(r.asks[0])));
   detail.append(summary);
   if(r.route)line.append(el('p',r.route.join(' → ')));
   for(const [name,data] of [['Buy orders',r.bids],['Sell orders',r.asks]]){
    line.append(el('b',name+' · '+data.length+' price levels'));
    for(const row of data)line.append(el('small',quote(row)));
   }
   detail.append(line);list.append(detail);
  }
 }
 function load(){
  const item=$('economy-item').value.trim()||v.item;
  run(async()=>{
   const result=await economyAction('regional-book',{item,region:region.value||undefined});
   book=result;region.replaceChildren(...book.regions.map(name=>el('option',name)));region.value=book.region;
   panel.querySelector('summary').textContent='Regional prices · '+item;
   draw();
  });
 }
 panel.ontoggle=()=>{if(panel.open)load();};
 refresh.onclick=region.onchange=load;order.onchange=npc.onchange=draw;
 return panel;
}
function vendorBoard(v){
 const panel=el('details'),tools=el('div'),search=el('input'),owned=el('input'),label=el('label'),list=el('div'),summary=el('p');
 panel.append(el('summary','Browse NPC bids and asks · '+v.commerce.npcItems+' items'));
 search.type='search';search.placeholder='Filter station supplies';search.setAttribute('aria-label',search.placeholder);
 owned.type='checkbox';label.append(owned,el('span','In my station inventory'));
 tools.className='library-tools';tools.append(search,label);list.className='library-list';
 panel.append(summary,tools,list);
 const inventory=new Map(v.inventory.map(r=>[r.asset,r.amount]));
 let board,loading=false;
 function draw(){
  if(!board)return;
  const term=search.value.trim().toLowerCase();
  const rows=board.rows.filter(q=>q.asset.toLowerCase().includes(term)&&(!owned.checked||inventory.has(q.asset)));
  summary.textContent=rows.length+' items · '+board.station+' · NPC margin '+Number(board.margin.toFixed(2))+'% after trading skills';
  const fragment=document.createDocumentFragment();
  for(const q of rows){
   const row=el('article'),copy=el('div'),select=el('button','View market');
   copy.append(el('strong',q.asset+' · '+(inventory.get(q.asset)||0).toLocaleString()+' owned'),
    el('small',(q.discount?(q.scarce?'Low supply · ':'')+'Ask −'+q.askDiscount+'% · '+(q.saturated?'Low demand · ':'')+'Bid −'+q.bidDiscount+'% · Daily quota +'+q.quotaBonus+'% · ':'')+(q.faucetAdjustment?'Inflation control −'+q.faucetAdjustment+' pp · ':'')+'Bid '+q.sellPrice.toLocaleString()+' ISK × '+q.availableToSell.toLocaleString()+
    ' · Ask '+q.buyPrice.toLocaleString()+' ISK × '+q.availableToBuy.toLocaleString()));
   select.type='button';select.setAttribute('aria-label','View market for '+q.asset);
   select.onclick=()=>run(async()=>{
    $('economy-item').value=q.asset;await refreshEconomy();
    document.querySelector('.pilot-commerce summary')?.focus();
   });
   row.append(copy,select);fragment.append(row);
  }
  list.replaceChildren(fragment);
 }
 search.oninput=owned.onchange=draw;
 panel.ontoggle=()=>{
  if(!panel.open||loading)return;
  run(async()=>{
   loading=true;
   try{board=await economyAction('npc-board');board.rows.sort((a,b)=>a.asset.localeCompare(b.asset));draw();}
   finally{loading=false;}
  });
 };
 return panel;
}
function hackingGrid(grid,ship,kind){
 const panel=el('section'),nodes=el('div'),active=grid.status==='active';
 nodes.className='site-grid';
 panel.append(el('h3',active?'Find and defeat the core':grid.status==='won'?'Core defeated · Claim output':'Connection lost · Cancel to try again'),
  el('p','Coherence '+grid.coherence+'/'+grid.maxCoherence+' · Strength '+grid.strength+' · Repairs '+grid.utilities));
 if(active)panel.append(el('small','Open a neighboring node. Select a defense again to attack. A utility grants a 25-point repair.'));
 function moveButton(label,move,disabled){
  const b=el('button',label);b.type='button';b.disabled=!active||disabled;
  b.onclick=()=>run(async()=>{
   await economyAction('hack-exploration',{ship,kind,attempt:grid.attempt,turn:grid.turn,move});
   await refreshEconomy();
   const next=document.querySelector('.site-grid');
   if(next)(next.children[move]?.disabled===false?next.children[move]:next.querySelector('button:enabled')||next).focus();
  });
  return b;
 }
 nodes.tabIndex=-1;
 grid.nodes.forEach((n,i)=>{
  const name=n.cleared?(n.type==='utility'?'+':'✓'):n.revealed?n.type+' '+n.hp:n.accessible?'?':'·';
  const button=moveButton(name,i,!n.accessible);
  button.setAttribute('aria-label','Row '+(1+Math.floor(i/5))+', column '+(1+i%5)+' · '+(n.cleared?'cleared':n.revealed?name:n.accessible?'open':'locked'));
  if(n.revealed)button.className=n.cleared?'cleared':'defense';
  nodes.append(button);
 });
 panel.append(nodes,moveButton('Repair +25','repair',!grid.utilities||grid.coherence>=grid.maxCoherence));
 return panel;
}
function flightAcademy(skills){
 const panel=el('section');panel.className='academy';
 const header=el('header'),grid=el('div');grid.className='academy-grid';
 const tracks=[
  ['Neural Calibration','Training speed',2,'%','Engineering'],
  ['Wreck Sorting','NPC wreck circuits',1,'','Salvaging'],
  ['Relic Analysis','Relic scan time',4,'%','Exploration']
 ];
 const total=tracks.reduce((n,[k])=>n+(skills.levels[k]||0),0);
 header.append(el('h3','Flight Academy'),el('span',total+' / 15 levels'));
 panel.append(header,grid);
 for(const [name,benefit,gain,unit,base] of tracks){
  const active=skills.training,queue=skills.queue||[],n=skills.levels[name]||0;
  const future=[active,...queue].filter(Boolean);
  const planned=future.filter(t=>t.skill===name).length;
  const card=el('article');card.className='academy-track'+(active?.skill===name?' academy-active':'');
  const signal=el('div');signal.className='academy-signal';
  signal.append(el('span',benefit),el('b',(n===0?'':name==='Relic Analysis'?'−':'+')+gain*n+unit));
  const meter=el('div');meter.className='academy-pips';meter.setAttribute('aria-hidden','true');
  for(let i=0;i<5;i++){const pip=el('i');pip.className=i<n?'done':i<n+planned?'planned':'';meter.append(pip);}
  const prereq=(skills.levels[base]||0)+future.filter(t=>t.skill===base).length;
  const key=prereq<2?base:name,offer=skills.offers.find(x=>x.skill===key);
  const full=active&&queue.length>=skills.queueLimit;
  const capped=n+planned>=5;
  const allowed=offer&&(active?offer.queueEligible:offer.eligible);
  const level=active?offer?.queueTarget:(offer?.level||0)+1;
  const minutes=Math.ceil((active?offer?.queueSeconds:offer?.seconds)/60);
  const footer=el('footer'),button=el('button',capped?(n===5?'Mastered':'Fully scheduled'):full?'Queue full':!allowed?'Unavailable':(active?'Queue ':'Train ')+key+' '+level);
  button.type='button';button.disabled=!!(full||capped||!allowed);
  button.onclick=()=>run(async()=>{await economyAction(active?'queue-skill':'train-skill',{skill:key});await refreshEconomy();});
  footer.append(button);if(!button.disabled)footer.append(el('span',minutes+' min'));
  card.append(signal,el('h4',name),meter,el('small','Level '+n+' / 5 · '+planned+' scheduled'+(prereq<2?' · Needs '+base+' II':'')),footer);
  grid.append(card);
 }
 return panel;
}

// The catalog is already part of the full economy view. Filter locally on demand.
let libraryFilter={pilot:null,query:'',category:'',available:false,open:false};
function skillLibrary(skills,v){
 const pilot=$('economy-pilot').value;
 if(libraryFilter.pilot!==pilot)libraryFilter={pilot,query:'',category:'',available:false,open:false};
 const draft=libraryFilter,box=el('details'),active=skills.training,queue=skills.queue||[];
 box.className='skill-library';
 box.append(el('summary','Skill library · '+skills.offers.length+' skills'));
 const overview=el('div');overview.className='console-grid';
 for(const [label,value] of [['Trained',skills.offers.filter(x=>x.level>0).length],['Mastered',skills.offers.filter(x=>x.level===5).length],['Queued',queue.length+' / '+skills.queueLimit]]){
  const card=el('div');card.append(el('small',label),el('strong',String(value)));overview.append(card);
 }
 box.append(overview);
 const toolbar=el('div'),input=el('input'),select=el('select'),label=el('label'),toggle=el('input');
 toolbar.className='library-tools';input.type='search';input.placeholder='Search skills or effects';input.value=draft.query;
 input.setAttribute('aria-label','Search skills or effects');select.setAttribute('aria-label','Skill category');
 for(const name of ['',...new Set(skills.offers.map(x=>x.category).sort())]){
  const option=el('option',name||'All categories');option.value=name;select.append(option);
 }
 select.value=draft.category;toggle.type='checkbox';toggle.checked=draft.available;
 label.append(toggle,el('span',active?'Queueable':'Trainable'));toolbar.append(input,select,label);
 const reset=el('button','Clear filters');
 reset.type='button';toolbar.append(reset);
 const plan=el('div');plan.className='training-plan';box.append(plan);
 reset.onclick=()=>{input.value=select.value='';toggle.checked=false;draft.goal=null;draw();input.focus();};
 function showPlan(title,requires){
  draft.goal={title,requires};input.value=select.value='';toggle.checked=false;
  box.open=true;draft.scroll=0;draw();plan.tabIndex=-1;
  plan.focus({preventScroll:true});box.scrollIntoView({block:'start'});
 }
 box.showPlan=showPlan;
 const count=el('p'),list=el('div');list.className='library-list';count.setAttribute('role','status');box.append(toolbar,count,list);
 const projected={...skills.levels};
 for(const item of [active,...queue])if(item)projected[item.skill]=item.target;
 const full=active&&queue.length>=skills.queueLimit;
 function draw(){
  if(draft.query!==input.value||draft.category!==select.value||draft.available!==toggle.checked)draft.scroll=0;
  draft.query=input.value;draft.category=select.value;draft.available=toggle.checked;
  const term=input.value.trim().toLowerCase(),fragment=document.createDocumentFragment();
  let matches=0,offers=skills.offers;
  const targets=new Map();
  plan.replaceChildren();
  if(draft.goal){
   const catalog=new Map(offers.map(o=>[o.skill,o])),seen=new Set();
   function visit(requirements){
    for(const [key,n] of Object.entries(requirements)){
     if((projected[key]||0)>=n)continue;
     if(!seen.has(key)){
      seen.add(key);visit(catalog.get(key)?.requires||{});
     }
     targets.set(key,Math.max(n,targets.get(key)||0));
    }
   }
   visit(draft.goal.requires);
   offers=[...targets.keys()].map(k=>catalog.get(k)).filter(Boolean);
   plan.append(el('strong',draft.goal.title),el('span',targets.size?'Requirements in training order · includes queued progress':'Requirements met or scheduled'));
  }
  for(const offer of offers){
   const {skill,category,description,level,requires}=offer;
   const eligible=!full&&(active?offer.queueEligible:offer.eligible);
   if((select.value&&category!==select.value)||(toggle.checked&&!eligible)||!(skill+' '+description).toLowerCase().includes(term))continue;
   matches++;
   const row=el('article'),copy=el('div'),target=(projected[skill]||0)+1;
   const unmet=Object.entries(requires).filter(([key,n])=>(projected[key]||0)<n).map(([key,n])=>key+' '+n);
   copy.append(idleSymbol('skills',skill),el('strong',skill+' · '+level+'/5'),levelTrack(level,5,projected[skill]),el('small',category+' · '+description));
   if(offer.spPerSecond)copy.append(el('small','Training speed · '+offer.spPerSecond.toFixed(2)+' SP/s'));
   if(offer.effectPreview)copy.append(el('b',offer.effectPreview));
   if(targets.has(skill))copy.append(el('b','Planned '+(projected[skill]||0)+' / '+targets.get(skill)));
   if(unmet.length){
    copy.append(el('small','Needs '+unmet.join(', ')));
    if(!draft.goal){
     const path=el('button','View training path');path.type='button';
     path.onclick=()=>showPlan(skill,{[skill]:target});copy.append(path);
    }
   }
   const minutes=Math.ceil((active?offer.queueSeconds:offer.seconds)/60);
   const button=el('button',level===5?'Mastered':target>5?'Scheduled':full?'Queue full':!eligible?'Locked':(active?'Queue ':'Train ')+target+' · '+minutes+' min');
   button.type='button';button.disabled=!eligible;button.setAttribute('aria-label',skill+' · '+button.textContent);
   button.onclick=()=>run(async()=>{await economyAction(active?'queue-skill':'train-skill',{skill});await refreshEconomy();});
   row.append(copy,button);
   if(offer.book){
    const owned=(v.inventory||[]).find(x=>x.asset===offer.book.asset)?.amount||0,buy=el('button',owned?'Skillbook in station':'Buy skillbook · '+offer.book.price.toLocaleString()+' ISK');buy.type='button';buy.disabled=!v.flight?.docked||owned>0||v.wallet<offer.book.price;
    buy.onclick=()=>run(async()=>{const board=await economyAction('npc-board'),quote=board.rows.find(x=>x.asset===offer.book.asset);if(!quote?.availableToBuy)throw Error('No skillbook supply at this station. Choose another local market.');await economyAction('npc-buy',{asset:offer.book.asset,quantity:1,quote:quote.quote});await refreshEconomy();});
    row.append(buy);
   }
   fragment.append(row);
  }
  count.textContent=draft.goal&&!targets.size?'':matches?matches+(matches===1?' matching skill':' matching skills'):'No matches. Change your filters.';
  list.replaceChildren(fragment);list.scrollTop=draft.scroll||0;
 }
 list.onscroll=()=>{if(box.open&&list.isConnected)draft.scroll=list.scrollTop;};
 input.oninput=select.onchange=toggle.onchange=draw;
 box.ontoggle=()=>{draft.open=box.open;if(box.open)draw();};box.open=draft.open;
 return box;
}
let shipFilter={};
function idleSymbol(group,key){
 const icon=el('img');icon.alt='';icon.loading='lazy';icon.className='idle-symbol';
 icon.onerror=()=>icon.remove();
 icon.src='/idle-art/'+group+'/'+encodeURIComponent(key)+'.svg';
 return icon;
}
function shipBrowser(v,state,hangar){
 const f=v.flight,pilot=$('economy-pilot').value;
 if(shipFilter.pilot!==pilot)shipFilter={pilot,query:'',sort:'price',ready:false,open:false};
 const draft=shipFilter,tools=el('div'),search=el('input'),sort=el('select'),label=el('label'),ready=el('input');
 hangar.className='pilot-ships';tools.className='library-tools';
 search.type='search';search.placeholder='Find hull or role';search.setAttribute('aria-label',search.placeholder);search.value=draft.query;
 sort.setAttribute('aria-label','Sort hulls');
 for(const [key,name] of [['price','Lowest price'],['cargo','Largest cargo'],['oreHold','Largest ore hold']]){
  const o=el('option',name);o.value=key;sort.append(o);
 }
 sort.value=draft.sort;ready.type='checkbox';ready.checked=draft.ready;
 label.append(ready,el('span','Qualified'));tools.append(search,sort,label);
 const count=el('p'),cards=el('div');cards.className='ship-cards';count.setAttribute('role','status');
 hangar.append(el('h3','Shipyard'),tools,count,cards);
 const qualified=new Set(f.shipOffers.map(s=>s.hull)),cache=new Map();
 const projected={...f.skills.levels};
 for(const item of [f.skills.training,...(f.skills.queue||[])])if(item)projected[item.skill]=item.target;
 function masteryStep(ship,detail,skill){
  const current=f.skills.levels[skill]||0,planned=projected[skill]||0;
  const next=Math.min(5,planned+1);
  const effects=[];
  if(ship.idleBonus?.skill===skill)effects.push('Travel −'+ship.idleBonus.percent*next+'%');
  const trait=ship.combatBonus;
  if(trait?.skill===skill)effects.push(trait.family+' +'+Number((100*trait.perLevel*next).toFixed(2))+'%');
  if(current===5){detail.append(el('div',skill+' V · Mastered'));return;}
  if(planned>current)detail.append(el('div',skill+' · queued through '+planned));
  if(planned>=5)return;
  const button=el('button','Plan '+skill+' '+next);
  button.type='button';
  button.onclick=()=>state.querySelector('.skill-library').showPlan(ship.hull+' · '+skill,{[skill]:next});
  detail.append(el('div','At '+next+' · '+effects.join(' · ')),button);
 }
 const index=new Map(f.shipCatalog.map(s=>[s.hull,[s.hull,s.role,s.shipClass,s.faction,s.idleBonus?.skill,s.combatBonus?.family,s.combatBonus?.skill,...Object.keys(s.requires||{}),s.weaponSize].join(' ').toLowerCase()]));
 cards.onscroll=()=>{if(hangar.open&&cards.isConnected)draft.scroll=cards.scrollTop;};
 function draw(){
  if(draft.query!==search.value||draft.sort!==sort.value||draft.ready!==ready.checked)draft.scroll=0;
  draft.query=search.value;draft.sort=sort.value;draft.ready=ready.checked;
  const term=search.value.trim().toLowerCase();
  const rows=f.shipCatalog.filter(s=>(!ready.checked||qualified.has(s.hull))&&
   index.get(s.hull).includes(term));
  rows.sort((a,b)=>sort.value==='price'?a.price-b.price:b[sort.value]-a[sort.value]||a.price-b.price);
  count.textContent=rows.length?rows.length+(rows.length===1?' hull':' hulls')+' · Base capacities before bonuses':ready.checked?'No qualified hulls match. Clear Qualified to see training paths.':'No matching hulls. Try a ship class or skill.';
  const fragment=document.createDocumentFragment();
  for(const s of rows){
   if(cache.has(s.hull)){fragment.append(cache.get(s.hull));continue;}
   const card=el('article'),action=el('button'),missing=s.price-v.wallet;
   action.type='button';
   card.dataset.role=s.role;card.append(idleSymbol('ships',s.hull));
   card.append(el('small',[s.role,s.faction,s.shipClass].filter(Boolean).join(' · ')),el('strong',s.hull),el('b',s.price.toLocaleString()+' ISK'),
    el('span','Cargo '+s.cargo.toLocaleString()+' m³ · Ore '+s.oreHold.toLocaleString()+' m³'));
   if(s.slots){
    card.append(el('span',s.hp.toLocaleString()+' HP · '+s.droneBay+' m³ drones'));
    const slots=el('div');slots.className='slot-strip';
    for(const [k,label] of [['high','High'],['medium','Mid'],['low','Low'],['rig','Rig']]){
     const cell=el('div',label);cell.append(el('b',String(s.slots[k])));slots.append(cell);
    }
    card.append(slots);
    const hp=s.hardpoints,trait=s.combatBonus;
    const mounts=!s.slots.high||hp&&!(hp.turrets||hp.launchers)?'No weapon mounts':
     'Up to '+s.weaponSize+' · '+(hp?.flexible?s.slots.high+' shared high slots':hp?hp.turrets+' turret / '+hp.launchers+' launcher':'shared high slots');
    card.append(el('span',mounts));
    if(trait)card.append(el('span',trait.family+' · +'+Number((100*trait.perLevel).toFixed(2))+'% per '+trait.skill+' level'));
   }
   if(s.idleBonus){
    const {skill,percent}=s.idleBonus,level=f.skills.levels[skill]||0;
    const detail=el('div',skill+' · '+level+'/5');
    detail.className='hull-mastery';
    detail.append(el('div',(level?'Travel time −'+level*percent+'%':'No travel bonus')+' · '+percent+'% per level'));
    const meter=el('meter');meter.max=5;meter.value=level;meter.setAttribute('aria-label',skill);detail.append(meter);
    if(qualified.has(s.hull)){
     masteryStep(s,detail,skill);
     if(s.combatBonus&&s.combatBonus.skill!==skill)masteryStep(s,detail,s.combatBonus.skill);
    }
    card.append(detail);
   }
   const preset=s.recommendedModules||[],requirements={...(s.requires||{})};
   for(const asset of preset){const offer=f.fitting.offers.find(x=>x.asset===asset);for(const [skill,n] of Object.entries(offer?.requires||{}))requirements[skill]=Math.max(requirements[skill]||0,n);}
   if(preset.length){
    const fitting=el('div');fitting.className='hull-loadout';fitting.append(el('strong','Recommended starter fitting'),el('small',preset.join(' · ')));
    const missing=Object.fromEntries(Object.entries(requirements).filter(([skill,n])=>(f.skills.levels[skill]||0)<n));
    if(Object.keys(missing).length){const plan=el('button','Plan missing hull and module skills');plan.type='button';plan.onclick=()=>state.querySelector('.skill-library').showPlan(s.hull+' recommended fitting',requirements);fitting.append(plan);}
    const need=preset.map(asset=>f.fitting.offers.find(x=>x.asset===asset)).filter(Boolean).filter(x=>!x.stock),cost=need.reduce((n,x)=>n+x.price,0),buyFit=el('button',need.length?'Buy recommended fit · '+cost.toLocaleString()+' ISK':'Fitting parts already in station');buyFit.type='button';buyFit.disabled=!f.docked||!qualified.has(s.hull)||!!Object.keys(missing).length||!need.length||v.wallet<cost;
    buyFit.onclick=()=>run(async()=>{const quote=await economyAction('fit-bundle-quote',{hull:s.hull});if(!quote.eligible){state.querySelector('.skill-library').showPlan(s.hull+' recommended fitting',quote.missing);return;}if(!quote.affordable)throw Error('Insufficient ISK for the recommended fitting');if(confirm('Buy the recommended '+s.hull+' fitting at '+quote.station+' for '+quote.cost.toLocaleString()+' ISK? Items already in station are excluded.')){await economyAction('buy-loadout',{hull:s.hull,quote:quote.quote});await refreshEconomy();}});fitting.append(buyFit);card.append(fitting);
   }
   if(!qualified.has(s.hull)){
    action.textContent='View training path';
    action.onclick=()=>state.querySelector('.skill-library').showPlan(s.hull,s.requires);
   }else{
    const reason=!f.docked?'Dock to buy':f.ships.length>=f.shipLimit?'Hangar full':missing>0?'Short '+missing.toLocaleString()+' ISK':'';
    action.disabled=!!reason;action.textContent=reason||'Buy ship…';
    action.onclick=()=>{
     if(confirm('Buy and park '+s.hull+' at '+f.system+' for '+s.price.toLocaleString()+' ISK?'))
      run(async()=>{await economyAction('buy-ship',{hull:s.hull});await refreshEconomy();});
    };
   }
   action.setAttribute('aria-label',s.hull+' · '+action.textContent);card.append(action);cache.set(s.hull,card);fragment.append(card);
  }
  cards.replaceChildren(fragment);cards.scrollTop=draft.scroll||0;
 }
 search.oninput=ready.onchange=sort.onchange=draw;
 hangar.ontoggle=()=>{draft.open=hangar.open;if(hangar.open)draw();};hangar.open=draft.open;
}


function levelTrack(used,max,planned=used){
 const track=el('div');track.className='level-track';track.setAttribute('aria-hidden','true');
 for(let i=0;i<max;i++)track.append(el(i<used?'i':i<planned?'b':'span'));
 return track;
}
function trainingStrip(skills,watch){
 const section=el('section'),active=skills.training;
 section.className='training-strip';
 if(!active){section.append(el('strong','Training idle'),el('span','Pick a skill below to begin.'));
  const browse=el('button','Browse skills');browse.type='button';
  browse.onclick=()=>document.querySelector('.pilot-bridge .skill-link')?.click();
  section.append(browse);return section;}
 const entries=[active,...skills.queue];let due=0;
 const activeOffer=skills.offers.find(x=>x.skill===active.skill),rate=activeOffer?.spPerSecond||0;
 section.append(el('strong',active.skill+' '+active.target),el('span',skills.queue.length+' / '+skills.queueLimit+' queued'));
 const speed=el('span');speed.className='training-rate';speed.append(el('small','TRAINING RATE'),el('strong',rate.toFixed(2)+' SP/s'));section.append(speed);
 if(skills.queue.length)section.append(el('span','Next · '+skills.queue[0].skill+' '+skills.queue[0].target));
 const action=el('button');
 watch(action,now=>{
  due=entries.filter(x=>x.readyAt<=now).length;
  const text=due?'Claim '+due+' completed':'Training · '+remainingTime(active.readyAt-now);
  if(action.textContent!==text)action.textContent=text;
  action.disabled=!due;
  return due<entries.length;
 });
 action.type='button';action.onclick=()=>run(async()=>{if(due)await economyAction('claim-ready-skills',{skill:active.skill,readyAt:active.readyAt});await refreshEconomy();});
 section.append(action,el('small','Queue finishes '+new Date(entries.at(-1).readyAt).toLocaleString()));
 return section;
}

// Career titles derive from settled, pilot-specific totals. Only the pinned goal is local.
const careerPaths=[
 ['mining','Mining','ore units','Claim ship mining cycles.',[100,5000,50000,500000,5000000],['Prospector','Rock Cutter','Strip Miner','Belt Foreman','Mining Magnate'],'Survey belt','.pilot-survey'],
 ['combat','Combat','patrol victories','Earn a solo or fleet patrol bounty.',[1,10,50,250,1000],['Defender','Interceptor','Veteran','Wing Commander','Fleet Marshal'],'Open patrol','.pilot-patrol'],
 ['industry','Industry','jobs delivered','Deliver production, copying, invention or research jobs.',[1,10,50,250,1000],['Apprentice','Technician','Engineer','Foundry Chief','Industrial Tycoon'],'Open workshop','.pilot-industry'],
 ['exploration','Exploration','site recoveries','Claim a site with a nonempty yield.',[1,10,75,300,1500],['Scout','Surveyor','Pathfinder','Cartographer','Deep Space Pioneer'],'Explore sites','.pilot-sites'],
 ['trade','Trading','ISK in direct NPC sales','Sell to NPCs at the station. Gross sales count before tax.',[1000,50000,500000,5000000,50000000],['Vendor','Merchant','Broker','Commodore of Trade','Market Mogul'],'Open trading','.pilot-commerce'],
 ['missions','Contracts','contracts claimed','Collect rewards from issuing agents.',[1,5,25,100,500],['Freelancer','Contractor','Specialist','Envoy','Trusted Agent'],'Visit agents','.pilot-missions']
];
const careerRanks=new Map(),lastCores=new Map();
function liveEncounter(v){
 const box=el('details'),heading=el('summary','Live boss · Shared battle'),stage=el('section'),info=el('p'),stats=el('small'),feedback=el('b'),actions=el('div');
 box.className='community-panel live-encounter';actions.className='battle-actions';
 feedback.setAttribute('role','status');
 function gauge(name){
  const label=el('label'),text=el('span'),bar=el('progress');
  bar.setAttribute('aria-label',name);label.append(text,bar);stage.append(label);
  return (n,max)=>{bar.max=max;bar.value=n;text.textContent=name+' · '+n+' / '+max;};
 }
 const hull=gauge('Boss health'),shield=gauge('Team shield'),power=gauge('Capacitor');
 const difficulty=el('select'),phase=el('p');
 difficulty.setAttribute('aria-label','Raid difficulty');
 for(const name of ['Standard','Veteran','Elite'])difficulty.append(el('option',name));
 difficulty.onchange=()=>{request++;current=null;feedback.textContent='';buttons.forEach(b=>b.disabled=true);update();};
 const commands=[['strike','Strike',4],['expose','Expose',3],['restore','Restore',3]];
 let pending=false,timer,current,request=0;
 const buttons=commands.map(([kind,label,cost])=>{
  const b=el('button',label+' · '+cost+' GJ');b.type='button';b.disabled=true;
  b.onclick=async()=>{
   if(pending||!current)return;
   pending=true;request++;buttons.forEach(x=>x.disabled=true);
   try{
    const result=await economyAction('raid-turn',{pilot:v.pilot,period:current.period,tier:difficulty.selectedIndex,ship:v.flight.activeShip,kind});
    feedback.textContent=result.hit?'Hit · '+result.hit+' damage':'Restored '+result.repair+' shield';
   }catch(error){feedback.textContent=error.message;}
   finally{pending=false;update();}
  };
  actions.append(b);return b;
 });
 async function update(){
  clearTimeout(timer);
  if(!box.open||!box.isConnected||pending)return;
  if(document.hidden){timer=setTimeout(update,2000);return;}
  const token=++request;
  try{
   const b=await economyAction('live-boss',{pilot:v.pilot,tier:difficulty.selectedIndex});
   if(token!==request||!box.isConnected)return;
   current=b;
   heading.textContent='Live boss · '+b.name;
   const multiplier=difficulty.selectedIndex+1;
   phase.textContent=(['','I · Assault','II · Armour halves strikes unless exposed','III · Overload · +10 strike damage at 60+ shield'][b.phase||1])+' · Victory rewards '+multiplier+' core'+(multiplier>1?'s':'')+' and '+20*multiplier+' renown';
   hull(b.hp,b.max);shield(b.shield,100);power(Math.floor(b.power.charge),b.power.cap);
   const wait=b.me.ready-b.now;
   const block=!b.hp?(b.me.damage||b.me.repair?'Victory · Rewards delivered':'Boss defeated'):v.flight.docked?'Undock to join':v.flight.travel||v.readyAt?'Finish travel or mining':wait>0?'Ready in '+remainingTime(wait):'Ready';
   info.textContent=block+' · '+b.participants+' pilots · Reset in '+remainingTime(b.ends-b.now);
   stats.textContent='Your damage '+b.me.damage+' · Repairs '+b.me.repair+(b.exposed>b.now?' · Double strike '+remainingTime(b.exposed-b.now):'');
   buttons.forEach((button,i)=>{button.disabled=block!=='Ready'||b.power.charge<commands[i][2]||(i===2?b.shield===100:!b.shield);});
  }catch(error){feedback.textContent=error.message;buttons.forEach(b=>b.disabled=true);}
  finally{if(token===request&&box.open&&box.isConnected)timer=setTimeout(update,2000);}
 }
 box.ontoggle=()=>{clearTimeout(timer);if(box.open)update();else request++;};
 box.append(heading,difficulty,phase,stage,info,stats,actions,feedback,el('p','Expose doubles team strikes for 10 seconds. Restore shields to keep attacking. Each phase increases retaliation. Each difficulty has a separate shared boss. A new boss appears every 30 minutes.'));
 return box;
}
function stationServices(v,box,watch){
 const s=v.settlements,station=v.flight.system,docked=v.flight.docked;
 for(const [kind,label] of [['hangar','Private hangar'],['workshop','Fabrication workshop']]){
  box.append(el('h4',label));
  if(!s.services.includes(kind)){
   const fee=s.prices[kind].toLocaleString()+' ISK';
   box.append(sharedAction(v,'Install · '+fee,'install-service',{kind,station},()=>('Install '+label+' at '+station+' for '+fee+'?'),!docked||v.wallet<s.prices[kind]));
   continue;
  }
  if(kind==='hangar'){
   box.append(el('small',s.stored.reduce((n,r)=>n+r.amount,0).toLocaleString()+' / 50,000 stored · Withdraw before station use'));
   for(const [action,label,items] of [['hangar-store','Store',v.inventory],['hangar-take','Withdraw',s.stored]]){
    if(!items.length)continue;
    const pick=el('select');pick.setAttribute('aria-label',label+' asset');
    for(const item of items){const option=el('option',item.asset+' × '+item.amount.toLocaleString());option.value=item.asset;pick.append(option);}
    box.append(pick,sharedAction(v,label,action,()=>{
     const quantity=Number(prompt(label+' how many '+pick.value+'?','1'));
     return quantity?{station,asset:pick.value,quantity}:null;
    },a=>label+' '+a.quantity+' '+a.asset+' at '+station+'?',!docked));
   }
  }else{
   if(s.build){
    const clock=el('small');box.append(clock);
    watch(clock,now=>{clock.textContent=s.build.asset+' · '+(now>=s.build.due?'Awaiting settlement':remainingTime(s.build.due-now));return now<s.build.due;});
   }
   const pick=el('select'),desc=el('p');pick.setAttribute('aria-label','Workshop equipment');
   for(const k of Object.keys(s.recipes))pick.append(el('option',k));
   const make=sharedAction(v,'Fabricate · 5 min','fabricate',()=>({station,asset:pick.value}),a=>'Consume the listed materials to build '+a.asset+'?',!docked||!!s.build);
   const recycle=sharedAction(v,'Recycle','recycle',()=>({station,asset:pick.value}),a=>'Destroy one station '+a.asset+' for '+s.recycle[a.asset]+' Scrap?');
   pick.onchange=()=>{
    desc.textContent='Build · '+Object.entries(s.recipes[pick.value]).map(([k,n])=>n+' '+k).join(' · ')+' · 10 Scrap';
    recycle.textContent='Recycle · +'+s.recycle[pick.value]+' Scrap';
    recycle.disabled=!docked||!v.inventory.some(i=>i.asset===pick.value&&i.amount);
   };
   pick.onchange();box.append(pick,desc,make,recycle,el('small','Reforge a recovered modifier for 50 Scrap and 2 cores.'));
   for(const kind of ['laser','barrier','forge']){
    const grade=v.frontier.relic[kind];
    if(grade&&grade<6)box.append(sharedAction(v,'Reforge '+kind+' · '+grade+'% → '+(grade+2)+'%','reforge',{station,kind,grade},()=>('Spend 50 Scrap and 2 cores to improve '+kind+'?'),!docked));
   }
  }
 }
}
function diplomacyPanel(v,box){
 const d=v.settlements.diplomacy;
 box.append(el('h4','Corporation diplomacy'),el('small','One bilateral alliance per corporation. Allies pool regional scores and share control bonuses. Ending a pact restores individual standings.'));
 if(!d){box.append(el('p','Join a corporation to participate.'));return;}
 for(const c of d.corps){
  const row=el('article');row.append(el('strong',c.ticker+' · '+c.name),el('small',c.status));
  if(d.owner){
   const options=c.status==='neutral'?[['offer','Propose alliance']]:c.status==='received'?[['accept','Accept alliance'],['end','Decline']]:[['end',c.status==='allied'?'End alliance':'Withdraw offer']];
   for(const [kind,label] of options)row.append(sharedAction(v,label,'treaty',{kind,target:c.id,corporation:d.id},()=>label+' · '+c.ticker+'?'));
  }
  box.append(row);
 }
}
function socialHub(v){
 const hub=el('details'),chat=el('section'),board=el('section'),log=el('div'),input=el('input'),send=el('button','Send'),notice=el('small'),role=el('select'),posts=el('div');
 hub.className='community-panel social-hub';log.className='chat-log';log.setAttribute('role','log');notice.setAttribute('role','status');
 input.type='text';input.maxLength=300;input.placeholder='Message corporation';input.setAttribute('aria-label',input.placeholder);
 send.type='button';role.setAttribute('aria-label','Recruitment activity');
 chat.append(el('h4','Corporation chat'),log,input,send);
 board.append(el('h4','Fleet recruitment'),role,posts);
 hub.append(el('summary','Social hub · Chat and recruitment'),notice,chat,board);
 let timer,data,revision=0,sending=false;
 function command(text,action,args){
  const b=el('button',text);b.type='button';b.onclick=()=>write(action,args);return b;
 }
 async function write(action,args){
  if(sending)return;
  sending=true;notice.textContent='';
  try{
   await economyAction(action,{pilot:v.pilot,...args});
   if(action==='chat-send')input.value='';
   notice.textContent=action==='fleet-invite'?'Invitation sent':'Updated';
  }catch(error){notice.textContent=error.message;}
  finally{sending=false;refresh();}
 }
 send.onclick=()=>{if(data?.corp&&input.value.trim())write('chat-send',{corporation:data.corp,message:input.value.trim()});};
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();send.click();}};
 async function refresh(){
  clearTimeout(timer);if(!hub.open||!hub.isConnected)return;
  if(document.hidden){timer=setTimeout(refresh,4000);return;}
  const token=++revision;
  try{
   const next=await economyAction('social-hub',{pilot:v.pilot});
   if(token!==revision||!hub.open)return;
   if(!data||next.corp!==data.corp||next.messages.at(-1)?.seq!==data.messages.at(-1)?.seq){
    if(next.corp!==data?.corp)input.value='';
    input.disabled=send.disabled=!next.corp;
    log.replaceChildren();
    if(!next.messages.length)log.append(el('p',next.corp?'No messages yet.':'Join a corporation to chat.'));
    for(const m of next.messages){
     const row=el('p');row.append(el('small',m.name+' · '+new Date(m.posted).toLocaleTimeString()),el('span',m.body));log.append(row);
    }
    log.scrollTop=log.scrollHeight;
   }
   if(!role.children.length)for(const name of next.roles)role.append(el('option',name));
   role.hidden=!next.leader;
   if(!data||JSON.stringify([data.posts,data.requests,data.leader,data.joined])!==JSON.stringify([next.posts,next.requests,next.leader,next.joined])){
    posts.replaceChildren();
    if(next.leader){
     const post=el('button','Recruit for one hour');post.type='button';
     post.onclick=()=>write('recruit-post',{fleet:next.leader,kind:role.value});posts.append(post);
     for(const x of next.requests)posts.append(el('strong',x.name),command('Invite','fleet-invite',{fleet:next.leader,target:x.id}),command('Decline application','recruit-decline',{fleet:next.leader,target:x.id}));
    }else posts.append(el('small','Use Fleets to create a group or accept an invitation.'));
    if(!next.posts.length)posts.append(el('p','No active listings.'));
    for(const x of next.posts){
     const row=el('article');row.append(el('strong',x.name+' · '+x.role),el('small',x.captain+' · '+x.system+' · '+x.members+'/8 · Until '+new Date(x.expires).toLocaleTimeString()));
     if(next.leader===x.fleet)row.append(command('Close listing','recruit-close',{fleet:x.fleet}));
     else if(!next.joined)row.append(x.applied?el('b','Applied'):x.members>=8?el('b','Full'):command('Apply to fleet','recruit-apply',{fleet:x.fleet}));
     posts.append(row);
    }
   }
   data=next;
  }catch(e){notice.textContent=e.message;}
  finally{if(token===revision&&hub.open&&hub.isConnected)timer=setTimeout(refresh,4000);}
 }
 hub.ontoggle=()=>{clearTimeout(timer);revision++;if(hub.open)refresh();};
 return hub;
}
function advancedStation(v,base,watch){
 const d=v.development,b=d.base,station=v.flight.system,away=!v.flight.docked;
 base.append(el('h4','Station level '+b.level));
 if(b.ready){
  const time=el('small');base.append(time);watch(time,now=>{time.textContent=now<b.ready?'Construction · '+remainingTime(b.ready-now):'Construction complete · Refresh';return now<b.ready;});
 }else if(b.level<3){
  const price=(25000*b.level).toLocaleString()+' ISK';
  base.append(sharedAction(v,'Upgrade · '+price+' · '+10*b.level+' min','base-upgrade',{station,grade:b.level},()=>('Start construction for '+price+'?'),away));
 }
 base.append(el('small','Powered upgrades shorten local manufacturing by 5% per level above one. No automatic charges.'));
 if(b.powered)base.append(el('b','Power until '+new Date(b.paid).toLocaleString()));
 else if(b.level>1&&!b.ready)base.append(sharedAction(v,'Power for 24 hours · 2,000 ISK','base-power',{station,grade:b.level},()=>('Prepay 2,000 ISK for one day of accelerated manufacturing?'),away));
}
function equipmentSets(v,box){
 const d=v.development;
 box.append(el('p','Craft both parts at your workshop. Each part consumes the listed station item and 2 salvage cores. One set can be active.'));
 for(const [kind,set] of Object.entries(d.sets)){
  const card=el('article');card.append(el('strong',kind),el('small',set.effect));
  const built=d.parts.filter(p=>p.name===kind);
  for(const asset of set.items)card.append(built.some(p=>p.part===asset)?el('span','✓ '+asset):sharedAction(v,'Craft · '+asset,'set-craft',{station:v.flight.system,kind,asset},()=>('Consume one '+asset+' and 2 cores?'),!v.flight.docked||!v.settlements.services.includes('workshop')));
  if(built.length===2)card.append(d.active===kind?el('b','Equipped'):sharedAction(v,'Equip '+kind,'set-equip',{station:v.flight.system,kind},()=>('Switch to '+kind+'?'),!v.flight.docked));
  box.append(card);
 }
}
function frontierPanels(v,watch){
 const f=v.flight,x=v.frontier,hub=el('div'),station=f.system;
 const local=x.bases.find(b=>b.station===station);
 const panel=(name)=>{
  const box=el('details');box.className='community-panel frontier-panel';box.append(el('summary',name));hub.append(box);return box;
 };
 function choice(label,values){
  const field=el('select');field.setAttribute('aria-label',label);
  for(const value of values)field.append(el('option',String(value)));
  return field;
 }
 const meter=(value,max,name)=>{
  const bar=el('progress');bar.max=max;bar.value=value;bar.setAttribute('aria-label',name);return bar;
 };
 if(v.settlements)hub.append(liveEncounter(v));
 const {boss,influence,relic}=x;
 const raid=panel('Universe raid · '+boss.name+' · '+Math.max(0,boss.life-boss.total)+' HP');
 const timer=el('small'),done=boss.total>=boss.life;
 const join=sharedAction(v,'Join raid','enlist',{period:boss.day},()=>('Join the assault on '+boss.name+'?'),done);
 raid.append(el('strong',boss.pilots+' enlisted · Your damage '+(boss.mine||0)),meter(boss.life-boss.total,boss.life,'Boss health'),
  el('p','Enlist and win bounty patrols anywhere. Each victory deals 2 damage plus 1 per additional enlisted pilot, up to 5. Defeat the boss for 2 cores and 50 renown per contributor.'),timer);
 if(done)raid.append(el('b',boss.mine?'Victory · Reward delivered':'Boss defeated'));
 else if(boss.mine===null)raid.append(join);
 else raid.append(el('b','Enlisted · Win a solo or fleet patrol to strike'));
 watch(timer,now=>{timer.textContent=now>=boss.ends?'Raid ended · Refresh': 'Daily reset in '+remainingTime(boss.ends-now);if(now>=boss.ends)join.disabled=true;return now<boss.ends;});
 const base=panel('Outposts · '+x.bases.length+' owned · '+station);
 base.append(el('strong',local?'Your station · '+station:'Build a personal station at '+station),
  el('p','An outpost unlocks a freight relay and a local ore extractor. Installations are permanent. Dock here to build.'));
 for(const [key,name] of [['outpost','Outpost'],['relay','Freight relay'],['extractor','Extractor · +5% local laser yield']]){
  if(!local&&key!=='outpost')continue;
  if(local&&(key==='outpost'||local[key])){base.append(el('small',name+' · Online'));continue;}
  const cost=x.prices[key].toLocaleString()+' ISK';
  base.append(sharedAction(v,name+' · '+cost,'construct',{station,kind:key},()=>('Spend '+cost+' on '+name+' in '+station+'?'),!f.docked||v.wallet<x.prices[key]));
 }
 for(const b of x.bases.filter(b=>b!==local))base.append(el('small',b.station+(b.relay?' · Relay':'')+(b.extractor?' · Extractor':'')));
 if(local&&v.development)advancedStation(v,base,watch);
 if(local&&v.settlements)stationServices(v,base,watch);
 const zone=panel('Regional control · '+influence.region+' · '+(influence.holder?influence.list[0].ticker:'Contested'));
 zone.append(el('p','Mining collections and industrial deliveries earn 1 influence each. Patrol victories earn 3. The sole leader with 10 or more earns +3% regional ore laser yield. Resets Monday UTC.'));
 for(const row of influence.list)zone.append(el('strong',row.ticker+' · '+row.points),meter(row.points,Math.max(10,influence.list[0].points),row.ticker+' influence'));
 if(!influence.list.length)zone.append(el('small','No corporation has scored here this week.'));
 if(v.settlements)diplomacyPanel(v,zone);
 const mods=panel('Recovered modifiers · '+(relic.chosen||'None equipped'));
 mods.append(el('p','Every patrol victory rolls for a modifier. A drop is guaranteed by the eighth win. Keep the highest rarity per type. Equip one while docked.'));
 for(const [kind,label] of [['laser','Ore laser yield'],['forge','Manufacturing speed'],['barrier','Shield capacity']]){
  const power=relic[kind],rarity={2:'Rare',4:'Epic',6:'Legendary'}[power];
  if(!power){mods.append(el('small',label+' · Undiscovered'));continue;}
  const text=rarity+' · '+label+' '+power+'%';
  mods.append(sharedAction(v,(relic.chosen===kind?'Equipped · ':'Equip · ')+text,'attune',{station,kind},()=>('Replace your active modifier with '+text+'?'),!f.docked||relic.chosen===kind));
 }
 if(v.development){
  const sets=el('details');sets.className='community-panel';sets.append(el('summary','Rare equipment sets · '+(v.development.active||'None equipped')));equipmentSets(v,sets);hub.append(sets);
 }
 const queues=panel('Automation · '+x.queue.length+' active');
 queues.append(el('p','Queues settle every 30 seconds and catch up on restart. Refresh to see results.'));
 const chain=v.development?.chain;
 if(chain){
  queues.append(el('h4','Production chain · '+chain.status),el('small',chain.station+' · '+chain.spent.toLocaleString()+' ISK spent · '+chain.plan.length+' remaining'));
  for(const step of chain.plan)queues.append(el('span',step.quantity+' × '+step.asset));
  if(chain.status==='active')queues.append(sharedAction(v,'Stop production chain','chain-stop',{target:chain.job},()=>('Stop automation? Purchased goods and installed jobs remain.')));
 }
 const refresh=el('button','Refresh operations');refresh.type='button';refresh.onclick=()=>run(()=>refreshEconomy());queues.append(refresh);
 for(const q of x.queue){
  const card=el('article'),clock=el('small'),cargo=q.payload;
  card.append(el('strong',q.kind==='freight'?cargo.units+' '+cargo.asset+' · '+q.station+' → '+cargo.to:q.kind+' · '+q.remaining+' remaining'),clock,
   sharedAction(v,'Stop '+q.kind,'stop-queue',{target:q.id},()=>q.kind==='freight'?'Return the minerals to origin? Dispatch fees are spent.':'Stop automatic settlement? Existing cycles and installed jobs remain.'));
  watch(clock,now=>{clock.textContent=now<q.due?'Next in '+remainingTime(q.due-now):'Due · Refresh operations';return now<q.due;});
  queues.append(card);
 }
 for(const row of x.recent)queues.append(el('small',row.kind+' · '+row.station+' · '+row.status));
 const cycles=choice('Automatic mining collections',[1,3,5,10,20]);
 queues.append(el('h4','Mining'),el('small','Start a ship cycle, then choose how many collections to run on that asteroid. Stops on depletion or insufficient hold space.'),cycles,
  sharedAction(v,'Queue mining','mine-queue',()=>({quantity:Number(cycles.value),period:v.readyAt}),a=>'Collect up to '+a.quantity+' mining cycles including the current one?',!v.readyAt||x.queue.some(q=>q.kind==='mining')));
 const jobs=f.industry.jobs.filter(j=>j.kind==='manufacture'&&j.station===station);
 queues.append(el('h4','Manufacturing'),el('small','Install jobs in Industry. Remain docked here for automatic delivery. Research and invention stay manual.'),
  sharedAction(v,'Auto-deliver '+jobs.length+' manufacturing jobs','factory-queue',{station},()=>('Deliver installed production jobs automatically at '+station+'?'),!f.docked||!jobs.length||x.queue.some(q=>q.kind==='factory')));
 queues.append(el('h4','Logistics'));
 if(local?.relay){
  const item=choice('Shipment mineral',x.materials),dest=choice('Shipment station',f.links.filter(k=>v.commerce.destinations.includes(k))),amount=el('input');
  amount.type='number';amount.min=1;amount.max=10000;amount.placeholder='Units · 1 to 10,000';amount.setAttribute('aria-label','Shipment units');
  queues.append(el('small','Five minutes per dispatch, up to five queued. Stock is reserved immediately. Cancellation returns minerals only.'),item,dest,amount,
   sharedAction(v,'Dispatch · 500 ISK','dispatch',()=>({station,asset:item.value,destination:dest.value,quantity:amount.valueAsNumber}),a=>'Pay 500 ISK to send '+a.quantity+' '+a.asset+' to '+a.destination+'?',!f.docked||!dest.value));
 }else queues.append(el('small','Build a local freight relay to dispatch minerals to adjacent stations.'));
 return hub;
}
function pilotLife(v,paths,watch,track){
 const life=v.life,box=el('div'),profile=el('details'),board=el('details'),grid=el('div');
 box.className='pilot-life';grid.className='objective-grid';
 const {renown,earned,report}=life;
 const crest=renown>=1000?'Gold':renown>=300?'Silver':renown>=100?'Bronze':'Cadet';
 profile.append(el('summary','Pilot profile · '+crest+' · '+renown.toLocaleString()+' renown'));
 const settings=el('div');settings.className='profile-settings';
 function field(name,initial,entries){
  const label=el('label'),select=el('select');label.append(el('span',name),select);
  for(const [id,text] of [['','None'],...entries]){
   const option=el('option',text);option.value=id;select.append(option);
  }
  select.value=initial||'';settings.append(label);return select;
 }
 const title=field('Pilot title',life.title,earned.map(id=>[id,careerTitle(id)]));
 const spec=field('Specialisation',life.specialty,paths.filter(x=>earned.includes(x.id+':0')).map(x=>[x.id,x.name]));
 const save=el('button','Save profile');save.type='button';
 save.onclick=()=>run(async()=>{
  await economyAction('save-profile',{pilot:v.pilot,title:title.value||null,specialty:spec.value||null});
  await refreshEconomy();
 });
 settings.append(save);
 profile.append(el('strong',v.name+' · '+v.flight.hull+' · '+v.flight.system),settings,
  el('p','Each achievement earns 20 renown and unlocks a title. Reach rank one to specialise. '+(life.practised?'Specialist bonus earned today.':'Make progress in your speciality for 5 extra renown once per UTC day.')),
  el('small','Insignia · Bronze 100 · Silver 300 · Gold 1,000'));
 const complete=life.objectives.filter(w=>w.total>=w.target&&w.personal).length;
 board.append(el('summary','Objectives and universe event · '+complete+' / '+life.objectives.length+' rewarded'),grid);
 for(const w of life.objectives){
  const path=paths.find(x=>x.id===w.track),card=el('article'),bar=el('progress'),time=el('small'),go=el('button',path.action);
  const won=w.total>=w.target&&w.personal>0;
  bar.max=w.target;bar.value=w.total;bar.setAttribute('aria-label',w.name+' progress');
  card.append(el('small',w.kind==='Universe'?'Shared event · '+w.pilots+(w.pilots===1?' pilot':' pilots'):w.name),el('strong',w.kind==='Universe'?w.name:path.name),
   el('span',w.total.toLocaleString()+' / '+w.target.toLocaleString()+' '+path.unit),bar);
  if(w.kind==='Universe')card.append(el('span','Your contribution · '+w.personal.toLocaleString()),
   el('small',(w.total>=w.target?'Active until reset':'Complete to unlock until reset')+' · +10% ore laser yield and +25 percentage points of NPC capacity for local ore.'));
  card.append(el('small',path.hint),el('b',(won?'✓ Earned ':'Reward · ')+w.points+' renown'),time);
  go.type='button';go.onclick=()=>track(path);card.append(go);grid.append(card);
  watch(time,now=>{
   time.textContent=now>=w.ends?'Ended · Refresh objectives':'Ends in '+remainingTime(w.ends-now);
   return now<w.ends;
  });
 }
 const refresh=el('button','Refresh objectives');refresh.type='button';refresh.onclick=()=>run(()=>refreshEconomy());
 board.append(el('p','UTC resets daily at midnight, weekly on Monday and every six hours for shared events. All contributors earn the event reward when the goal is met. Rewards settle automatically.'),refresh);
 box.append(profile,board);if(v.frontier)box.append(frontierPanels(v,watch));if(v.community)box.append(careerDirectory(v,paths));
 if(report){
  const count=(n,name)=>n+' '+name+(n===1?'':'s');
  const log=el('details'),net=(report.net>0?'+':'')+report.net.toLocaleString()+' ISK';
  log.append(el('summary','Last absence · '+remainingTime(report.to-report.from)+' · '+net),
   el('p',new Date(report.from).toLocaleString()+' – '+new Date(report.to).toLocaleString()),
   el('p','Net wallet change · '+net+' including '+report.proceeds.toLocaleString()+' ISK from standing NPC sales after tax.'),
   el('p',count(report.fills,'NPC order fill')+' · '+count(report.jobs,'job')+' ready · '+count(report.skills,'training level')+' ready'));
  box.prepend(log);
 }
 return box;
}
function careerTitle(id){
 const [track,index]=id.split(':');return careerPaths.find(x=>x[0]===track)?.[5][index]||'';
}
function commandCentre(v,state,bridge,watch){
 const centre=el('section'),heading=el('div'),focus=el('div'),catalog=el('details'),grid=el('div');
 centre.className='career-centre';heading.className='career-heading';focus.className='career-focus';grid.className='career-grid';
 const key='eve-career:'+v.pilot;
 let selected;
 try{selected=localStorage.getItem(key);}catch{}
 const paths=careerPaths.map(([id,name,unit,hint,goals,titles,action,selector])=>{
  const value=v.careers?.[id]||0,rank=goals.filter(n=>value>=n).length;
  return {id,name,unit,hint,goals,titles,action,selector,value,rank};
 });
 const earned=paths.reduce((n,x)=>n+x.rank,0);
 heading.append(el('strong','Command centre'),el('small',earned+' / '+paths.length*5+' achievements'));
 catalog.append(el('summary','Career paths and achievements'),grid);
 centre.append(heading,focus,catalog);
 if(v.community){
  const cores=v.community.gear.cores,previousCount=lastCores.get(v.pilot);
  lastCores.set(v.pilot,cores);
  if(cores>previousCount){
   const notice=el('p','★ Patrol salvage · +'+(cores-previousCount)+(cores-previousCount===1?' core':' cores')+' · Open Fitting to upgrade your mining crystal.');
   notice.className='career-news';notice.setAttribute('role','status');heading.after(notice);
  }
 }
 const previous=careerRanks.get(v.pilot);
 if(previous){
  const unlocked=paths.flatMap((path,i)=>path.titles.slice(previous[i],path.rank));
  if(unlocked.length){
   const news=el('p','★ Earned · '+unlocked.join(' · '));
   news.className='career-news';news.setAttribute('role','status');heading.after(news);
  }
 }
 careerRanks.set(v.pilot,paths.map(path=>path.rank));
 const buttons=new Map();
 function pin(path){
  const {name,rank,titles,value,unit,goals,action,selector}=path;
  const target=goals[rank],meter=el('progress'),info=el('div'),go=el('button',action);
  info.append(el('small',name+' · '+(titles[rank-1]||'Unranked')),el('strong',target?'Next · '+titles[rank]:'Career mastered'));
  meter.max=target||goals.at(-1);meter.value=value;meter.setAttribute('aria-label',name+' career progress');
  info.append(meter,el('span',value.toLocaleString()+(target?' / '+target.toLocaleString():'')+' '+unit));
  const f=v.flight,first=rank===0;
  const launch=path.id==='mining'&&f.docked&&!f.travel;
  const instructions={
   mining:f.travel?'Complete your jump before mining.':launch?'Undock, select a rock in Asteroid survey, then start a cycle.':v.readyAt?'Claim your ore when the timer ends. Dock to unload and trade.':'Select a rock with remaining ore. Start a cycle and claim it when ready.',
   combat:'Fit a compatible weapon or deploy a combat drone. Undock and finish a patrol.',
   industry:'Choose a recipe, check missing materials and install a job. Return to deliver it.',
   exploration:'Fit a probe launcher and load probes. Undock, scan a site and recover its yield.',
   trade:'Dock with stock at this station. Compare the NPC bid and available volume before selling.',
   missions:'Accept an agent contract. Complete each objective and return to claim the reward.'
  };
  info.append(el('small',(first?'First milestone · ':target?(target-value).toLocaleString()+' '+unit+' to go · ':'')+instructions[path.id]));
  if(launch){
   const find=el('button','Find undock controls');find.type='button';info.append(find);find.onclick=()=>{
   const control=launch&&state.querySelector('[data-flight-action="undock"]');
   if(control){control.focus({preventScroll:true});control.scrollIntoView({block:'center'});return;}
   };
  }
  go.type='button';go.onclick=()=>{
   const shortcut=bridge.querySelector('[data-section="'+selector+'"]');
   if(shortcut)return shortcut.click();
   const survey=state.querySelector(selector);
   if(survey){survey.focus();survey.scrollIntoView({block:'start'});}
   else bridge.querySelector('[data-section=".flight-routes"]').click();
  };
  focus.replaceChildren(info,go);
  for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===path.id));
 }
 for(const path of paths){
  const card=el('article'),pick=el('button','Track '+path.name),list=el('ol');
  pick.type='button';pick.onclick=()=>{
   try{localStorage.setItem(key,path.id);}catch{}
   pin(path);focus.scrollIntoView({block:'nearest'});
  };
  buttons.set(path.id,pick);
  path.titles.forEach((title,i)=>{
   const row=el('li'),won=i<path.rank;
   row.append(el('span',(won?'✓ ':'')+title),el('b',path.goals[i].toLocaleString()));
   if(won)row.className='earned';
   list.append(row);
  });
  const singular={mining:'ore unit',combat:'patrol victory',industry:'job delivered',exploration:'site recovery',missions:'contract claimed'};
  const unit=path.value===1?singular[path.id]||path.unit:path.unit;
  card.append(el('strong',path.name+' · '+path.rank+'/5'),el('small',path.value.toLocaleString()+' '+unit),el('p',path.hint),list,pick);
  grid.append(card);
 }
 if(v.life)centre.append(pilotLife(v,paths,watch,path=>{buttons.get(path.id).click();focus.querySelector('button').click();}));
 pin(paths.find(x=>x.id===selected)||paths.find(x=>x.rank<5)||paths[0]);
 return centre;
}
// Lay out the fixed gate graph once per open map. Live counts never move the nodes.
function gateLayout(systems){
 const nodes=new Map(systems.map(({name},i)=>[name,{x:420+260*Math.cos(i*2.4),y:265+180*Math.sin(i*2.4)}]));
 const edges=systems.flatMap(s=>s.links.filter(k=>nodes.has(k)&&k>s.name).map(k=>[s.name,k]));
 const points=[...nodes.values()];
 for(let step=0;step<240;step++){
  for(const p of points){p.dx=(420-p.x)*.012;p.dy=(265-p.y)*.014;}
  function push(p,q,link){
   const dx=q.x-p.x,dy=q.y-p.y,d=Math.max(.01,Math.hypot(dx,dy));
   const force=(link?(d-70)*.05:-Math.min(20,950/(d*d)+Math.max(0,56-d)*.2))/d;
   p.dx+=dx*force;p.dy+=dy*force;q.dx-=dx*force;q.dy-=dy*force;
  }
  points.forEach((p,i)=>{for(let j=i+1;j<points.length;j++)push(p,points[j],false);});
  for(const [a,b] of edges)push(nodes.get(a),nodes.get(b),true);
  for(const p of points){p.x+=p.dx;p.y+=p.dy;}
 }
 for(const [axis,size] of [['x',760],['y',445]]){
  const vals=points.map(p=>p[axis]),min=Math.min(...vals),span=Math.max(1,Math.max(...vals)-min);
  for(const p of points)p[axis]=40+(p[axis]-min)*size/span;
 }
 return {nodes,edges};
}
function universeMap(v,bridge){
 const panel=el('details'),tools=el('div'),select=el('select'),status=el('small'),viewport=el('div'),detail=el('article');
 panel.className='stellar-map';tools.className='profile-settings';viewport.className='starfield';
 const origin=v.flight.system;
 let data,layout,timer,busy=false;
 function centreDestination(){
  const point=layout?.nodes.get(select.value);
  if(!point||!panel.open||!viewport.clientWidth)return;
  viewport.scrollLeft=point.x*viewport.scrollWidth/840-viewport.clientWidth/2;
  viewport.scrollTop=point.y*viewport.scrollHeight/525-viewport.clientHeight/2;
 }
 const resize=new ResizeObserver(centreDestination);
 select.setAttribute('aria-label','Map destination');
 function svg(name,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',name);
  for(const [k,val] of Object.entries(attrs))node.setAttribute(k,val);
  return node;
 }
 function draw(){
  const systems=new Map(data.systems.map(s=>[s.name,s])),target=systems.get(select.value);
  if(!target)return;
  const routes=new Map([[origin,[origin]]]);
  for(const [name,path] of routes)for(const k of systems.get(name)?.links||[])if(!routes.has(k))routes.set(k,[...path,k]);
  const path=routes.get(target.name)||[];
  const chart=svg('svg',{viewBox:'0 0 840 525',role:'img','aria-label':'Station gates from '+origin+' to '+target.name});
  const colors=s=>s.invasion?'#ff8e80':s.discovery?'#63e4b4':'#86c7ff';
  for(const [a,b] of layout.edges){
   const p=layout.nodes.get(a),q=layout.nodes.get(b);
   const route=path.includes(a)&&path.includes(b)&&Math.abs(path.indexOf(a)-path.indexOf(b))===1;
   chart.append(svg('line',{x1:p.x,x2:q.x,y1:p.y,y2:q.y,stroke:route?'#ffce70':'#2a4863','stroke-width':route?3:1.5}));
  }
  for(const s of systems.values()){
   const {x,y}=layout.nodes.get(s.name),color=colors(s),chosen=s.name===target.name;
   const group=svg('g',{transform:'translate('+x+' '+y+')'});
   const title=svg('title',{});title.textContent=s.name+' · '+s.pilots+' recent pilots';group.append(title);
   group.append(svg('circle',{r:17,fill:'transparent'}));
   if(chosen||s.name===origin)group.append(svg('circle',{r:14,fill:'none',stroke:chosen?'#ffce70':'white','stroke-width':2}));
   group.append(svg('circle',{r:5+Math.min(6,s.pilots),fill:color,stroke:'#071522'}));
   if(s.fights||s.orders)group.append(svg('circle',{cx:8,cy:-8,r:3,fill:s.fights?'#ff6464':'#ffce70'}));
   if(chosen||path.includes(s.name)||s.name===origin||s.pilots){
    const text=svg('text',{y:26,'text-anchor':'middle',fill:'#edf9ff'});text.textContent=s.name;group.append(text);
   }
   group.onclick=()=>{select.value=s.name;draw();};chart.append(group);
  }
  const changed=viewport.dataset.selected!==target.name;
  viewport.dataset.selected=target.name;viewport.replaceChildren(chart);
  if(changed)centreDestination();
  const info=target.invasion?'Pirate invasion · Repel in Patrol':target.discovery?'Resource discovery · '+target.remaining+' caches · Visit Asteroid survey':'No active regional event';
  detail.replaceChildren(el('strong',target.name+' · '+target.region+' · '+target.sec.toFixed(1)+' security'),el('span',target.ore+' · '+info),el('span','Regional control · '+(target.controller||'Contested')),
   el('span',target.pilots+' recent pilots · '+target.fights+' patrols · '+target.orders+' open orders'),
   el('b',path.length?(path.length-1)+(path.length===2?' jump · ':' jumps · ')+path.join(' → '):'No station gate route from '+origin));
  if(path.length>1){
   const jump=el('button','Navigation · '+path[1]);jump.type='button';
   jump.onclick=()=>{bridge.querySelector('[data-section=".flight-routes"]').click();const search=document.querySelector('.flight-routes input');if(search){search.value=path[1];search.oninput();}};
   detail.append(jump);
  }
  const raid=data.systems.find(s=>s.invasion),find=data.systems.find(s=>s.discovery);
  status.textContent='Updated '+new Date(data.now).toLocaleTimeString()+' · Invasion in '+(raid?.region||'—')+' · Discovery in '+(find?.region||'—')+' · Rotation '+new Date(target.ends).toLocaleTimeString();
 }
 async function update(){
  if(busy||!panel.open||!panel.isConnected)return;
  if(document.hidden){timer=setTimeout(update,5000);return;}
  busy=true;
  try{
   data=await economyAction('universe-map',{pilot:v.pilot});
   if(!layout){
    layout=gateLayout(data.systems);
    for(const s of [...data.systems].sort((a,b)=>a.name.localeCompare(b.name)))select.append(el('option',s.name));
    if(layout.nodes.has(origin))select.value=origin;
   }
   draw();
  }catch(e){status.textContent='Map unavailable · '+e.message;}
  finally{busy=false;clearTimeout(timer);if(panel.open&&panel.isConnected)timer=setTimeout(update,15000);}
 }
 const refresh=el('button','Refresh map');refresh.type='button';refresh.onclick=update;
 select.onchange=draw;tools.append(select,refresh);
 panel.append(el('summary','Universe map · '+origin),tools,status,detail,viewport,
  el('small','Station gates · Red invasion · Green discovery · Blue calm · Dots indicate patrols or orders. Larger systems show more pilots seen in five minutes. Refreshes every 15 seconds.'));
 panel.ontoggle=()=>{clearTimeout(timer);resize.disconnect();if(panel.open){resize.observe(viewport);update();}};
 return panel;
}
function marketPulse(v){
 const box=el('details'),body=el('div'),status=el('p');
 box.className='market-pulse';status.setAttribute('role','status');
 box.append(el('summary','Market pulse · Long-term trends'),status,body);
 let busy=false;
 box.ontoggle=async()=>{
  if(!box.open||busy)return;
  busy=true;body.replaceChildren();status.textContent='Checking settled trades…';
  try{
   const {day,series,longSeries,supply,flows}=await economyAction('economy-pulse',{pilot:v.pilot});
   status.textContent='Updated '+new Date(day*86400000).toISOString().slice(0,10)+' UTC. Each period compares matched stations and traded materials.';
   const horizons=[['7 day',series],['30 day',longSeries?.[0]||[]],['90 day',longSeries?.[1]||[]]];
   for(const [label,values] of horizons)values.forEach(({materials,percent},i)=>{
    const card=el('article');
    card.append(el('small',(i?'NPC':'Player')+' · '+label),el('strong',percent==null?'Insufficient history':(percent>0?'+':'')+percent+'%'),el('span',materials+' / 5 materials matched'));
    body.append(card);
   });
   const metrics=el('article');metrics.className='market-pulse-supply';
   const change=x=>x?((x.percent>0?'+':'')+x.percent+'% over '+x.days+' sampled days'):'No baseline yet';
   metrics.append(el('small','Shared ISK supply'),el('strong',supply.isk.toLocaleString()+' ISK'),el('span','30 days · '+change(supply.change30)),el('span','90 days · '+change(supply.change90)));
   metrics.append(el('span','NPC market issued '+flows.npc_market_issued.toLocaleString()+' · removed '+flows.npc_market_removed.toLocaleString()+' ISK in 30 days'),el('span','Patrol bounties '+flows.patrol_bounties.toLocaleString()+' ISK in 30 days'),el('span','Mission rewards '+flows.mission_rewards.toLocaleString()+' ISK in 30 days · '+supply.samples+' daily supply samples'));
   body.append(metrics,el('small','Material prices use Veldspar, Scordite, Tritanium, Pyerite and Mexallon. NPC bid reductions respond to sustained money supply growth above 10% per 30-day sample, capped at 15 percentage points. The signal is an index, and thin trading can distort it.'));
  }catch(e){status.textContent='Prices unavailable. Close and reopen to retry.';}
  finally{busy=false;}
 };
 return box;
}
function pilotBridge(v,state,watch){
 const f=v.flight,bridge=el('section'),banner=el('div'),identity=el('div'),funds=el('div');
 bridge.className='pilot-bridge';banner.className='bridge-banner';
 const orbit=el('div');orbit.className='bridge-orbit';orbit.setAttribute('aria-hidden','true');
 identity.append(el('small',(f.docked?'Docked':'In space')+' / '+f.system),el('h3',v.name),el('span',f.hull+' · '+v.station));
 funds.append(el('small','Available funds'),el('strong',v.wallet.toLocaleString()+' ISK'));
 identity.append(el('small','Gate travel · '+f.travelMs/1000+' s per jump'));
 if(v.life?.title)identity.append(el('b','★ '+careerTitle(v.life.title)));
 banner.append(orbit,identity,funds);
 const capacity=el('div');capacity.className='bridge-holds';
 for(const [name,hold] of [['Cargo',f.holds.cargo],['Ore hold',f.holds.ore]]){
  const group=el('label'),bar=el('progress');
  bar.max=Math.max(1,hold.max);bar.value=hold.used;
  bar.setAttribute('aria-label',name+' used');
  if(!hold.max){group.append(el('span',name+' · Not fitted'));capacity.append(group);continue;}
  group.append(el('span',name+' · '+hold.used.toLocaleString()+' / '+hold.max.toLocaleString()+' m³'),bar);
  capacity.append(group);
 }
 const nav=el('nav');nav.setAttribute('aria-label','Pilot shortcuts');
 for(const [group,links] of [
  ['Pilot',[['Academy','.academy'],['Skill library','.skill-library'],['Queue','.pilot-queue'],['Navigation','.flight-routes']]],
  ['Hangar',[['Ships','.pilot-ships'],['Inventory','.pilot-stock'],['Fitting','.pilot-fit'],['Drones','.pilot-drones']]],
  ['Operations',[['Missions','.pilot-missions'],['Patrol','.pilot-patrol'],['Sites','.pilot-sites'],['Fleets','.pilot-fleets']]],
  ['Economy',[['Industry','.pilot-industry'],['Trade','.pilot-commerce'],['Prices','.regional-market'],['Treasury','.pilot-treasury']]]
 ]){
  const block=el('div');block.append(el('small',group));nav.append(block);
  for(const [label,selector] of links){
  const button=el('button',label);button.type='button';
  button.onclick=()=>{
   const target=state.querySelector(selector);if(!target)return;
   for(let node=target;node&&node!==state;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
   for(const sibling of nav.querySelectorAll('button'))sibling.removeAttribute('aria-current');
   button.setAttribute('aria-current','location');
   const focus=target.querySelector('summary,h3')||target;
   if(focus.tagName!=='SUMMARY')focus.tabIndex=-1;
   focus.focus({preventScroll:true});target.scrollIntoView({block:'start'});
  };
   button.dataset.section=selector;
   if(selector==='.skill-library')button.className='skill-link';
   block.append(button);
  }
 }
 bridge.append(banner,capacity,commandCentre(v,state,bridge,watch),marketPulse(v),universeMap(v,bridge),socialHub(v),nav);
 return bridge;
}

const creditYear=document.getElementById('copyright-year');if(creditYear)creditYear.textContent=String(new Date().getFullYear());
