'use strict';
// Never replaces the primary. Review candidate and restore manually while server is stopped.
const fs=require('node:fs'),G=require('./game'),S=require('./save-store');
const [source,out]=process.argv.slice(2);if(!source||!out){console.error('Usage: node recover-save.js path/to/pilot.json.bak path/to/recovered.json');process.exit(1)}
try{const s=G.migrate(S.decode(fs.readFileSync(source,'utf8')));fs.writeFileSync(out,S.encode(s),{flag:'wx'});console.log('Validated recovery copy: '+out+' (original unchanged)');}catch(e){console.error('Recovery refused: '+e.message);process.exitCode=1;}
