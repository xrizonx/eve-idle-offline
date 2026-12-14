'use strict';
// Optional one-time Internet setup. No network calls from the game server/browser.
const fs=require('node:fs/promises'),path=require('node:path'),art=require('./ship-art.json');
const {identify,MAX_BYTES}=require('./ship-art-format');
const dir=path.join(__dirname,'public','ship-art');
const slug=k=>k.toLowerCase().replaceAll(' ','-');
async function request(url,options={}){const res=await fetch(url,{...options,signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error('HTTP '+res.status+' '+url);return res;}
async function readImage(res){const declared=Number(res.headers.get('content-length'));if(declared>MAX_BYTES)throw Error('Response exceeds image byte limit');const chunks=[];let size=0;for await(const chunk of res.body){size+=chunk.length;if(size>MAX_BYTES)throw Error('Response exceeds image byte limit');chunks.push(chunk);}return Buffer.concat(chunks,size);}
async function main(){
 await fs.mkdir(dir,{recursive:true});const names=Object.values(art);
 const reply=await require('./esi-art-resolver').resolve(names);
 const ids=new Map((reply.inventory_types||[]).map(x=>[x.name,x.id]));let ok=0;
 for(const [key,name] of Object.entries(art)){
  let tmp;try{
   const id=ids.get(name);if(!Number.isSafeInteger(id)||id<=0)throw Error('No exact ESI type match');
   const res=await request(`https://images.evetech.net/types/${id}/render?size=512`,{headers:{Accept:'image/png, image/jpeg;q=0.9'}});
   const bytes=await readImage(res);let format;try{format=identify(bytes);}catch(e){throw Error(`${e.message}; content-type=${res.headers.get('content-type')||'unknown'}; bytes=${bytes.length}; signature=${bytes.subarray(0,12).toString('hex')}`);}
   const target=path.join(dir,slug(key)+'.'+format.ext);tmp=target+'.'+process.pid+'.tmp';await fs.writeFile(tmp,bytes,{flag:'wx'});await fs.rename(tmp,target);tmp=null;
   // Keep the previous good image until the replacement has been committed.
   await fs.rm(path.join(dir,slug(key)+'.'+(format.ext==='png'?'jpg':'png')),{force:true});
   console.log(`OK ${key} -> ${name} (#${id}) [${format.ext.toUpperCase()} ${format.width}x${format.height}]`);ok++;
  }catch(e){console.error('FAIL '+key+': '+e.message);}finally{if(tmp)await fs.rm(tmp,{force:true}).catch(()=>{});}
 }
 console.log(`${ok}/${names.length} real ship renders downloaded. Restart EvE-Offline-IDLEL3S to load the cache.`);if(ok!==names.length)process.exitCode=1;
}
main().catch(e=>{console.error('Import failed: '+e.message);process.exitCode=1;});
