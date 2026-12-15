'use strict';
// Optional offline evidence collector. Does not launch the server, import assets or open pilot data.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const I=require('./Import-Official-Art'),R=require('./Release-Report'),Integrity=require('./Release-Integrity');
function validArtCoverage(art){
 const A=require('./official-art'),G=require('./game');
 const expected=new Set(A.descriptors(G).filter(d=>!A.localReason(d)).map(A.cacheKey));
 if(!expected.size||art.total!==expected.size||art.available!==art.total||art.coverage.length!==art.total)return false;
 for(const row of art.coverage){
  if(row.status!=='valid-cache'||!expected.delete(A.cacheKey(row)))return false;
 }
 return expected.size===0;
}
async function preflight({dir=path.join(__dirname,'public','official-art'),health=null}={}){
 const art=await I.run({dir,check:true,logger:{log(){},warn(){},error(){}}});
 const report=health===null?null:R.summarize(health),integrity=Integrity.verify();
 const checks={packageIntegrityMet:integrity.ok,nodeSupported:Number(process.versions.node.split('.')[0])>=22,nativeWindows:process.platform==='win32',allArtCacheValid:validArtCoverage(art),healthCriteriaMet:report?.telemetryCriteriaMet===true};
 return {build:'0.3G-dev273',checkedAt:new Date().toISOString(),platform:process.platform,architecture:process.arch,node:process.version,logicalCPUs:os.cpus().length,totalMemoryBytes:os.totalmem(),checks,integrity,art:{available:art.available,total:art.total,byGroup:art.byGroup,localOnly:art.localOnly,missing:art.coverage.filter(x=>x.status!=='valid-cache')},health:report,automatedChecksMet:Object.values(checks).every(Boolean),manualAcceptanceRequired:['Verify native launcher and actual gameplay, keyboard navigation, dialog focus, responsive layout, reduced motion, and artwork identity.','Measure physical disk writes and browser responsiveness; review representative 24-hour workload.','Verify safe restart and recovery on a copy. Review third-party distribution rights.'],releaseApproved:false};
}
if(require.main===module){(async()=>{if(process.argv.length>3)throw Error('Usage: node Release-Preflight.js [release-health.jsonl]');const health=process.argv[2]?fs.readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse):null;const report=await preflight({health});console.log(JSON.stringify(report,null,2));process.exitCode=report.automatedChecksMet?0:1;})().catch(e=>{console.error(e.message);process.exitCode=2;});}
module.exports={preflight,validArtCoverage};
