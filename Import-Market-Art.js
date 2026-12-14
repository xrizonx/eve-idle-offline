'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const {mapping}=require('./market-art'),{identify}=require('./ship-art-format');
const {ITEMS,MODULES}=require('./game');
const max=512*1024, dir=path.join(__dirname,'public','market-art');
async function request(url,opts={}){const res=await fetch(url,{...opts,signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error('HTTP '+res.status+' '+url);return res;}
async function bytes(res){if(Number(res.headers.get('content-length'))>max)throw Error('Response too large');let n=0;const chunks=[];for await(const chunk of res.body){n+=chunk.length;if(n>max)throw Error('Response too large');chunks.push(chunk);}return Buffer.concat(chunks,n);}
async function main(){await fs.mkdir(dir,{recursive:true});const art=mapping(ITEMS,MODULES),names=[...new Set(Object.values(art).map(x=>x.name))];
 const reply=await require('./esi-art-resolver').resolve(names);
 const ids=new Map((reply.inventory_types||[]).map(x=>[x.name,x.id]));let ok=0;const fetched=new Map();
 for(const [key,a] of Object.entries(art)){let tmp;try{const id=ids.get(a.name);if(!Number.isSafeInteger(id)||id<=0)throw Error('No exact ESI type match for '+a.name);
 let image=fetched.get(id);if(!image){const response=await request(`https://images.evetech.net/types/${id}/icon?size=64`,{headers:{Accept:'image/png,image/jpeg;q=0.9'}});const data=await bytes(response);let format;try{format=identify(data,64);}catch(e){throw Error(`${e.message}; content-type=${response.headers.get('content-type')}; bytes=${data.length}`);}image={data,format};fetched.set(id,image);}
 const {data,format}=image,target=path.join(dir,a.slug+'.'+format.ext);tmp=target+'.'+process.pid+'.tmp';await fs.writeFile(tmp,data,{flag:'wx'});await fs.rename(tmp,target);tmp=null;await fs.rm(path.join(dir,a.slug+'.'+(format.ext==='png'?'jpg':'png')),{force:true});ok++;console.log(`OK ${key}: ${a.name} (#${id})${a.representative?' [representative]':''}`);
 }catch(e){console.error(`FAIL ${key}: ${e.message}`);}finally{if(tmp)await fs.rm(tmp,{force:true}).catch(()=>{});}}
 console.log(`${ok}/${Object.keys(art).length} market icons imported. Missing icons use local fallback art. Restart EvE-Offline-IDLEL3S.`);if(ok!==Object.keys(art).length)process.exitCode=1;
}
main().catch(e=>{console.error('Market art import failed: '+e.message+'; existing cache preserved.');process.exitCode=1;});
