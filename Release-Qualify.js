'use strict';
// Optional local qualification runner. Does not start/stop the server, import artwork or touch saves.
const fs=require('node:fs'),path=require('node:path'),H=require('./Release-Health'),P=require('./Release-Preflight'),Recovery=require('./Release-Recovery');
function options(args){let output=path.resolve('release-evidence-'+new Date().toISOString().replace(/[:.]/g,'-'));const health=[];if(args.length%2)throw Error('Use --out-dir DIR --port N [--samples N --interval SECONDS]');for(let i=0;i<args.length;i+=2){if(args[i]==='--out-dir')output=path.resolve(args[i+1]);else if(['--port','--samples','--interval'].includes(args[i]))health.push(args[i],args[i+1]);else throw Error('Unknown option '+args[i]);}return {output,health:H.options([...health,'--out',path.join(output,'health.jsonl')])};}
async function qualify(o){
 fs.mkdirSync(o.output); // exclusive; never overwrite existing evidence
 const write=(name,data)=>fs.writeFileSync(path.join(o.output,name),JSON.stringify(data,null,2)+'\n',{flag:'wx'});
 const initial=await P.preflight();write('preflight-before.json',initial);
 if(!initial.checks.packageIntegrityMet){console.error('Package integrity failed; inspect preflight-before.json. No telemetry collected.');return 1;}
 const recovery=Recovery.run();write('recovery-selftest.json',recovery);if(!recovery.ok){console.error('Isolated recovery self-test failed; no endurance collection.');return 1;}
 if(!initial.checks.allArtCacheValid)console.warn('Artwork cache incomplete; qualification will remain pending unless all assets are verified.');
 console.log('Waiting for current-build server readiness (up to 120 seconds); endurance collection has not started.');
 const readiness=await H.waitReady(o.health);write('readiness.json',readiness);
 if(!readiness.ready){console.error('Server not ready: '+readiness.reason+'. Start the game and use a new evidence folder.');return 1;}
 console.log('Collecting health into '+o.output+'; keep the game running and play representative activities. Ctrl+C ends collection.');
 const code=await H.collect({...o.health,expectedSession:readiness.session});
 const rows=fs.readFileSync(o.health.out,'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
 const final=await P.preflight({health:rows});write('preflight-after.json',final);write('performance-report.json',final.health);
 fs.writeFileSync(path.join(o.output,'MANUAL-ACCEPTANCE.txt'),'PENDING — manual acceptance required\nRecord gameplay workload, launcher, artwork identity, keyboard navigation, animations, physical disk/browser measurements, shutdown/recovery, rights review and defects. Do not include personal save files or access tokens.\n',{flag:'wx'});
 const met=initial.checks.allArtCacheValid&&final.automatedChecksMet&&code===0;
 console.log('Evidence saved to '+o.output+'; automated criteria '+(met?'met':'not met')+'. Manual acceptance is still required.');
 return met?0:1;
}
if(require.main===module){Promise.resolve().then(()=>qualify(options(process.argv.slice(2)))).then(code=>process.exitCode=code,e=>{console.error(e.message);process.exitCode=2;});}
module.exports={options,qualify};
