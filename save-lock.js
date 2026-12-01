'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os');
// Local filesystem only. Serialize acquisition/reclamation with a short-lived guard.
function acquire(dir){fs.mkdirSync(dir,{recursive:true});dir=fs.realpathSync(dir);const file=path.join(dir,'.capsuleer.lock'),guard=file+'.guard',owner={pid:process.pid,host:os.hostname(),nonce:crypto.randomUUID()};
 try{fs.mkdirSync(guard);}catch(e){if(e.code==='EEXIST')throw Error('Save lock acquisition in progress or interrupted; inspect lock guard with all processes stopped');throw e;}
 try{if(fs.existsSync(file)){let prev;try{prev=JSON.parse(fs.readFileSync(file,'utf8'));}catch{throw Error('Unreadable save lock; manual inspection required');}if(prev.host!==owner.host||!Number.isInteger(prev.pid)||prev.pid<1||typeof prev.nonce!=='string')throw Error('Unknown save lock owner; manual inspection required');let alive=true;try{process.kill(prev.pid,0);}catch(e){if(e.code==='ESRCH')alive=false;else throw Error('Cannot establish save lock owner status');}if(alive)throw Error('Save directory already locked by PID '+prev.pid);fs.unlinkSync(file);}
 fs.writeFileSync(file,JSON.stringify(owner),{flag:'wx',mode:0o600});
 }finally{fs.rmdirSync(guard);}
 let released=false;return ()=>{if(released)return;released=true;try{const current=JSON.parse(fs.readFileSync(file,'utf8'));if(current.nonce===owner.nonce)fs.unlinkSync(file);}catch(e){if(e.code!=='ENOENT')console.error('Save lock cleanup:',e.message);}};
}
module.exports={acquire};
