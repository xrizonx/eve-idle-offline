'use strict';
const fs=require('node:fs'),path=require('node:path'),G=require('./game'),S=require('./save-store');
const input=process.argv[2];if(!input){console.error('Usage: node migrate-save.js path/to/pilot.json');process.exit(1)}
const output=path.resolve(input)+'.v6.json';try{const state=G.migrate(S.decode(fs.readFileSync(input,'utf8')));fs.writeFileSync(output,S.encode(state),{flag:'wx'});console.log('Migrated copy written to '+output+'; original unchanged.')}catch(e){console.error(e.message);process.exitCode=1;}
