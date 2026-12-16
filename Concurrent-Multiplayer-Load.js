'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),net=require('node:net'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'eve-multiplayer-load-'));
const timeout=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function availablePort(){const server=net.createServer();await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',e=>e?reject(e):resolve()));const port=server.address().port;await new Promise(resolve=>server.close(resolve));return port;}
async function request(base,route,{cookie,body}={}){const started=performance.now(),response=await fetch(base+route,{method:body?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(body?{'content-type':'application/json',origin:base}: {})},body:body?JSON.stringify(body):undefined});let data;try{data=await response.json();}catch{data={};}return {status:response.status,data,elapsed:performance.now()-started,response};}
async function main(){
 const clients=Number(process.env.LOAD_CLIENTS||32),rounds=Number(process.env.LOAD_ROUNDS||4);
 assert(Number.isSafeInteger(clients)&&clients>=1&&clients<=50,'LOAD_CLIENTS must be from 1 to the 50-client LAN limit');
 assert(Number.isSafeInteger(rounds)&&rounds>0&&rounds<=8&&Math.ceil(clients/8)*rounds<100,'LOAD_ROUNDS must keep per-pilot test sales below 100');
 const port=await availablePort(),base='http://127.0.0.1:'+port,child=spawn(process.execPath,['Account-Gateway.js'],{cwd:__dirname,env:{...process.env,PORT:String(port),EVE_IDLE_DATA_DIR:root,EVE_IDLE_MAX_WORKERS:'1'},stdio:['ignore','pipe','pipe']});
 let output='',failure='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>failure+=x);
 try{
  let ready=false;
  for(let attempt=0;attempt<80;attempt++){
   if(child.exitCode!==null)throw Error('Gateway exited early: '+failure);
   try{const probe=await fetch(base+'/account/session');if(probe.ok){ready=true;break;}}catch{}
   await timeout(125);
  }
  assert(ready,'Gateway did not become ready');
  const pilots=[];
  for(let i=0;i<8;i++){
   const name='LoadPilot'+String(i+1).padStart(2,'0'),registration=await request(base,'/account/register',{body:{username:name,password:'LoadTestPassword!2026'}});
   assert.equal(registration.status,200,JSON.stringify(registration.data));
   const cookie=registration.response.headers.getSetCookie?.()[0]?.split(';')[0]||registration.response.headers.get('set-cookie')?.split(';')[0];
   assert(cookie,'Registration did not return a session cookie');
   const created=await request(base,'/account/create',{cookie,body:{slot:1,name:'Pilot '+(i+1),mode:'shared'}});
   assert.equal(created.status,200,JSON.stringify(created.data));
   const listed=await request(base,'/account/economy',{cookie});assert.equal(listed.status,200);
   pilots.push({cookie,id:listed.data.pilots[0].id});
  }
  const latencies=[],work=Array.from({length:clients},(_,client)=>async()=>{
   const pilot=pilots[client%pilots.length];
   for(let round=0;round<rounds;round++){
    const viewed=await request(base,'/account/economy',{cookie:pilot.cookie,body:{pilot:pilot.id,action:'view',item:'Veldspar'}});
    assert.equal(viewed.status,200,JSON.stringify(viewed.data));latencies.push(viewed.elapsed);
    const quote=viewed.data.commerce.npc;assert(quote&&quote.availableToSell>0,'NPC market volume exhausted during the load run');
    const sold=await request(base,'/account/economy',{cookie:pilot.cookie,body:{pilot:pilot.id,action:'npc-sell',asset:'Veldspar',quantity:1,quote:quote.quote,requestId:'load-'+client+'-'+round+'-request'}});
    assert.equal(sold.status,200,JSON.stringify(sold.data));latencies.push(sold.elapsed);
   }
  });
  const started=performance.now();await Promise.all(work.map(run=>run()));const elapsed=performance.now()-started;
  for(let i=0;i<pilots.length;i++){const pilot=pilots[i],sales=Math.floor((clients-1-i)/pilots.length)+1;const final=await request(base,'/account/economy',{cookie:pilot.cookie,body:{pilot:pilot.id,action:'view',item:'Veldspar'}});assert.equal(final.status,200);assert.equal(final.data.inventory.find(x=>x.asset==='Veldspar')?.amount,100-sales*rounds);}
  latencies.sort((a,b)=>a-b);const p95=latencies[Math.ceil(latencies.length*.95)-1];
  console.log(JSON.stringify({ok:true,pilots:pilots.length,concurrentClients:work.length,roundsPerClient:rounds,requests:latencies.length,elapsedMs:Math.round(elapsed),requestsPerSecond:Math.round(latencies.length/elapsed*1000),medianMs:Number(latencies[Math.floor(latencies.length/2)].toFixed(2)),p95Ms:Number(p95.toFixed(2)),scenario:'authenticated shared-pilot views and atomic NPC sales over the local HTTP gateway',limits:'single local gateway process; eight test accounts; no WAN or long-duration soak'},null,2));
 }finally{
  if(child.exitCode===null){child.kill('SIGTERM');await Promise.race([new Promise(resolve=>child.once('exit',resolve)),timeout(5000)]);if(child.exitCode===null)child.kill('SIGKILL');}
  fs.rmSync(root,{recursive:true,force:true});
 }
}
main().catch(error=>{console.error(error.stack||error.message);process.exitCode=1;});
