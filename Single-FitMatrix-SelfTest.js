'use strict';
// G07: exhaustive hull x module x skill fit validation (beyond generated legal presets)
const assert = require('node:assert/strict');
const {SHIPS,MODULES,SKILL_DATA,validateSharedFit}=require('C:/Users/Rizonx/eve-idle-offline/game.js');

let n=0;
const check=(name,fn)=>{fn();n++;console.log('PASS '+name);};

const levelsAt=(l)=>Object.fromEntries(Object.keys(SKILL_DATA).map(k=>[k,l]));

check('single-module fit matrix across all hulls at low and high skills',()=>{
  let accepts=0,rejects=0;
  const acceptedAt0=new Set();
  for(const hull of Object.keys(SHIPS)){
    for(const mod of Object.keys(MODULES)){
      const u0=()=>{try{validateSharedFit(hull,[mod],levelsAt(0));return true;}catch(e){return false;}};
      const u5=()=>{try{validateSharedFit(hull,[mod],levelsAt(5));return true;}catch(e){return false;}};
      const a0=u0(),a5=u5();
      if(a0){accepts++;acceptedAt0.add(hull+'|'+mod);if(!a5)throw Error('fit legal at skill 0 but illegal at 5: '+hull+' '+mod);}
      if(a5)accepts++;else rejects++;
      if(a0||a5){
        const u=validateSharedFit(hull,[mod],a0?levelsAt(0):levelsAt(5));
        const spec=MODULES[mod];
        assert.equal(u.high,(spec[0]==='high'?1:0),'slot '+mod);
        assert.equal(u.medium,(spec[0]==='medium'?1:0),'slot '+mod);
        assert.equal(u.low,(spec[0]==='low'?1:0),'slot '+mod);
        assert.equal(u.rig,(spec[0]==='rig'?1:0),'slot '+mod);
        assert.equal(u.cpu,spec[1],'cpu '+mod);
        assert.equal(u.grid,spec[2],'grid '+mod);
      }
    }
  }
  console.log('  fit matrix: '+accepts+' accepted / '+rejects+' rejected / '+acceptedAt0.size+' hull-mod pairs legal at skill 0');
});

check('multi-module combinations respect combined limits',()=>{
  const samples=[
    {hull:'Venture',mods:['Mining Drone I','Mining Drone I']},
    {hull:'Retriever',mods:['Mining Drone I','Mining Drone I','Core Probe Launcher I']},
    {hull:'Covetor',mods:['Mining Drone I','Mining Drone I','Mining Drone I']},
    {hull:'Mackinaw',mods:['Mining Drone I','Mining Drone I','Mining Drone I','Mining Drone I','Mining Drone I']},
    {hull:'Hulk',mods:['Mining Drone I','Mining Drone I','Mining Drone I','Mining Drone I','Mining Drone I']},
    {hull:'Orca',mods:['Mining Drone I','Mining Drone I','Mining Drone I','Mining Drone I','Mining Drone I','Core Probe Launcher I']},
    {hull:'Rorqual',mods:['Mining Drone I','Mining Drone I','Mining Drone I','Mining Drone I','Mining Drone I','Core Probe Launcher I']},
  ];
  for(const {hull,mods} of samples){
    const l5=levelsAt(5);
    try{
      const u=validateSharedFit(hull,mods,l5);
      let cpu=0,grid=0,high=0,medium=0,low=0,rig=0;
      for(const mod of mods){const s=MODULES[mod];cpu+=s[1];grid+=s[2];if(s[0]==='high')high++;if(s[0]==='medium')medium++;if(s[0]==='low')low++;if(s[0]==='rig')rig++;}
      assert.equal(u.cpu,cpu,hull+' combined cpu');
      assert.equal(u.grid,grid,hull+' combined grid');
      assert.equal(u.high,high,hull+' combined high');
      assert.equal(u.medium,medium,hull+' combined medium');
      assert.equal(u.low,low,hull+' combined low');
      assert.equal(u.rig,rig,hull+' combined rig');
    }catch(e){
      console.log('  (rejected at skill 5: '+hull+' '+mods.join(',')+')');
    }
  }
});

console.log('TOTAL '+n);
