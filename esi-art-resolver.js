'use strict';
// Shared ESI resolver. Keep the individual cache formats for compatibility.
const {readTable}=require('./Import-EVE-Assets');
const path=require('node:path');
const endpoint='https://esi.evetech.net/universe/ids';
const headers={'Content-Type':'application/json','Accept':'application/json','Accept-Language':'en','X-Compatibility-Date':'2026-11-19','User-Agent':'EvE-Idle/0.3E.1 artwork importer'};
async function readBounded(res,max){let n=0;const chunks=[];for await(const chunk of res.body||[]){n+=chunk.length;if(n>max)throw Error('ESI response exceeds byte limit');chunks.push(Buffer.from(chunk));}return Buffer.concat(chunks).toString('utf8');}
async function resolve(names,{logger=console,sdeDir=process.env.EVE_IDLE_SDE_DIR||process.env.CAPSULEER_SDE_DIR}={}){
 const unique=[...new Set(names)],wanted=new Set(unique),maps={inventory_types:new Map(),factions:new Map()},failures=new Map();
 const add=(cat,name,id)=>{if(!wanted.has(name)||!Number.isSafeInteger(id)||id<=0)return;const m=maps[cat];if(m.has(name)&&m.get(name)!==id)m.set(name,null);else if(!m.has(name))m.set(name,id);};
 if(sdeDir){try{await readTable(path.join(sdeDir,'types.jsonl'),'typeID',r=>add('inventory_types',typeof r.name==='string'?r.name:r.name?.en,r.typeID));logger.log('Local SDE exact-name candidates: '+maps.inventory_types.size);}catch(e){maps.inventory_types.clear();logger.error('Local SDE lookup unavailable: '+e.message);}}
 // Bounded batches; a failed batch does not discard successful lookups. No retry storm on DNS/rate limit.
 const unresolved=unique.filter(n=>!maps.inventory_types.get(n));let halt=null;
 for(let i=0;i<unresolved.length;i+=40){const batch=unresolved.slice(i,i+40);if(halt){for(const n of batch)failures.set(n,halt);continue;}try{const r=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(batch),signal:AbortSignal.timeout(20000)});if(!r.ok){let detail='';try{detail=(await readBounded(r,8192)).replace(/[\x00-\x1f\x7f]/g,' ').slice(0,1000);}catch{}const err=Error('HTTP '+r.status+' '+endpoint+(detail?' — '+detail:''));if([401,403,420,429].includes(r.status)||r.status>=500)halt=err.message;throw err;}const data=JSON.parse(await readBounded(r,1024*1024));for(const cat of Object.keys(maps)){if(data[cat]!==undefined&&!Array.isArray(data[cat]))throw Error('Invalid ESI '+cat+' response');for(const x of data[cat]||[])add(cat,x.name,x.id);}}catch(e){const msg=e.message+(e.cause?.code?' ('+e.cause.code+')':'');if(e.cause?.code||e.name==='TimeoutError')halt=msg;logger.error('ESI name lookup failed ('+batch.length+' names): '+msg);for(const n of batch)failures.set(n,msg);}}
 return {...Object.fromEntries(Object.entries(maps).map(([cat,m])=>[cat,[...m].filter(([,id])=>id).map(([name,id])=>({name,id}))])),failures};
}
module.exports={resolve,endpoint,headers};
