'use strict';
// Named, isolated local profiles. A profile is one simulation and one pilot.
const fs=require('node:fs'),path=require('node:path');
const rootDir=()=>path.resolve(process.env.EVE_IDLE_DATA_DIR||process.env.CAPSULEER_DATA_DIR||path.join(__dirname,'data'));
function accountName(name){if(typeof name!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/.test(name)||/^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i.test(name))throw Error('Account name: 1–32 letters, numbers, underscores or hyphens; no reserved names.');return name;}
function pilotName(name){if(typeof name!=='string'||name!==name.trim()||name.length<1||name.length>40||/[\p{Cc}\p{Cf}]/u.test(name))throw Error('Pilot name: 1–40 visible characters, without leading/trailing spaces.');return name;}
module.exports={rootDir,accountName,pilotName};
