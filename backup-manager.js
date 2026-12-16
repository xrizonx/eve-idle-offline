'use strict';
const fs=require('node:fs'),path=require('node:path'),S=require('./save-store'),L=require('./save-lock');
function inspect(dir){if(!fs.existsSync(path.join(dir,'pilot.sqlite')))return ['primary','backup','previous','preRestore'].map(slot=>({slot,valid:false,reason:'missing'}));const db=S.open(dir);try{return S.inspect(db);}finally{db.close();}}
function restore(dir,slot){const unlock=L.acquire(dir);let db;try{if(!fs.existsSync(path.join(dir,'pilot.sqlite')))throw Error('Pilot database missing');db=S.open(dir);return S.restore(db,slot);}finally{db?.close();unlock();}}
if(require.main===module){const [cmd,dir,slot,confirmation]=process.argv.slice(2);try{if(!dir)throw Error('Usage: node backup-manager.js list DATA_DIR | restore DATA_DIR backup|previous|preRestore --confirm');if(cmd==='list')console.log(JSON.stringify(inspect(dir),null,2));else if(cmd==='restore'&&confirmation==='--confirm')console.log(JSON.stringify(restore(dir,slot)));else throw Error('Restore requires explicit --confirm with server stopped');}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={inspect,restore};
