'use strict';
// Cosmetic catalogue only. No inferred type IDs and no network access during gameplay.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {identify,MAX_BYTES}=require('./ship-art-format');
const moduleAliases={
 'Mining Laser II':'Miner II','Pulse Laser II':'Small Focused Pulse Laser II','Shield Booster':'Small Shield Booster I','Cargo Expander':'Expanded Cargohold I','Strip Miner':'Strip Miner I','Missile Launcher':'Light Missile Launcher I','Drone Controller':'Drone Link Augmentor I','Armor Repairer':'Small Armor Repairer I','Damage Amplifier':'Gyrostabilizer I','Mining Upgrade':'Mining Laser Upgrade I','Afterburner':'1MN Afterburner I','Reinforced Bulkhead':'Reinforced Bulkheads I','Shield Extender':'Medium Shield Extender I','Armor Plate':'200mm Steel Plates I','Damage Control':'Damage Control I','Shield Hardener':'Multispectrum Shield Hardener I','Armor Hardener':'EM Armor Hardener I','Capacitor Battery':'Small Cap Battery I','Capacitor Recharger':'Cap Recharger I','Energy Turret':'Small Focused Beam Laser I','Projectile Turret':'200mm AutoCannon I','Mining Laser I':'Miner I','Deep Core Miner':'Deep Core Mining Laser I','Hybrid Turret':'125mm Railgun I','Heavy Missile Launcher':'Heavy Missile Launcher I','Compact Projectile Turret':'150mm Light AutoCannon I','Large Shield Extender':'Large Shield Extender I','Compact Shield Extender':'Small Shield Extender I','Heavy Armor Plate':'800mm Steel Plates I','Compact Armor Plate':'100mm Steel Plates I','Adaptive Armor Membrane':'Multispectrum Energized Membrane I','Adaptive Shield Matrix':'Multispectrum Shield Hardener I','Large Capacitor Battery':'Large Cap Battery I','Compact Capacitor Recharger':'Cap Recharger I','Expanded Cargo Rack':'Expanded Cargohold II','Microwarpdrive':'5MN Microwarpdrive I','Drone Damage Amplifier':'Drone Damage Amplifier I','Drone Mining Upgrade':'Small Drone Mining Augmentor I','Shield Recharge Rig':'Small Core Defense Field Purger I','Capacitor Recharge Rig':'Small Capacitor Control Circuit I','Backup Sensor Array I':'Signal Amplifier I','Energy Neutralizer I':'Small Energy Neutralizer I'};
const droneAliases={'Mining Drone III':'Mining Drone II','Salvage Drone II':'Salvage Drone I','Light Combat Drone I':'Hobgoblin I','Light Combat Drone II':'Hobgoblin II','Medium Combat Drone I':'Hammerhead I','Medium Combat Drone II':'Hammerhead II','Heavy Combat Drone I':'Ogre I','Heavy Combat Drone II':'Ogre II','Armored Combat Drone':'Acolyte II'};
const filamentTiers=['Tranquil','Calm','Agitated','Fierce','Raging','Chaotic','Cataclysmic'];
function filamentName(key){const m=/^T([0-6]) (Electrical|Firestorm|Exotic|Gamma|Dark) Filament$/.exec(key);return m?`${filamentTiers[Number(m[1])]} ${m[2]} Filament`:null;}
const localOnlyBlueprints=new Set(['Mechanical Parts']);
const itemAliases={'Scrap':'Metal Scraps','Salvage':'Tripped Power Circuit','Relic':'Ancient Coordinates Database'};
const factionArt={guristas:{logo:'Guristas Pirates',ships:['Worm','Gila','Rattlesnake']},angel:{logo:'Angel Cartel',ships:['Dramiel','Cynabal','Machariel']},serpentis:{logo:'Serpentis',ships:['Daredevil','Vigilant','Vindicator']},sansha:{logo:"Sansha's Nation",ships:['Succubus','Phantasm','Nightmare']},blood:{logo:'Blood Raider Covenant',ships:['Cruor','Ashimmu','Bhaalgorn']},rogue:{logo:'Rogue Drones',ships:['Algos','Vexor','Dominix']},mercenary:{ships:['Merlin','Moa','Raven']}};
function shipMappings(G){const aliases=require('./ship-art.json'),named=new Set(Object.values(require('./ship-roadmap.json').groups).flat()),ships={};for(const key of Object.keys(G.SHIPS)){const name=named.has(key)?key:aliases[key];if(typeof name!=='string'||!name.trim())throw Error('Missing artwork mapping for hull: '+key);ships[key]=name;}return ships;}
// No corresponding published type, or no valid render in the December audit.
function localReason(d){
 if(d.group==='ships'&&d.key==='Boobook')return 'Render unavailable';
 if(d.group==='skills'&&['Neural Calibration','Wreck Sorting','Relic Analysis'].includes(d.key))return 'Local skill';
 if(['Gallente Fuel Block','Caldari Fuel Block'].includes(d.key))return 'Local fuel name';
 return null;
}
function descriptors(G){const out=[],ships=shipMappings(G),skill=require('./skill-art').mapping(G.SKILL_DATA),add=(group,key,name,variant='icon',size=64,representative=key!==name,category='types')=>{out.push({group,key,name,variant,size,representative,category});};
 for(const [key,name] of Object.entries(ships))add('ships',key,name,'render',512);
 for(const [key,a] of Object.entries(skill))add('skills',key,a.name,'icon',64,a.representative);
 const itemName=(key,v)=>v.skillbook|| (v.packagedHull?ships[v.packagedHull]||v.packagedHull:v.hull?ships[key]||key:moduleAliases[key]||droneAliases[key]||itemAliases[key]||filamentName(key)||key);
 for(const [key,v] of Object.entries(G.ITEMS))if(!v.customOffline)add('items',key,itemName(key,v),'icon',64,v.skillbook?false:key!==itemName(key,v));
 for(const [key,v] of Object.entries(G.RECIPES)){const item=G.ITEMS[key];if(!item||item.customOffline||item.offlineBlueprint||localOnlyBlueprints.has(key))continue;const name=itemName(key,item)+' Blueprint';add('blueprints',key,name,'bp',64,itemName(key,item)!==key);add('copies',key,name,'bpc',64,itemName(key,item)!==key);}
 for(const [key,a] of Object.entries(factionArt)){if(a.logo)add('factions',key,a.logo,'logo',64,false,'corporations');a.ships.forEach((name,i)=>add('npcs',key+'-'+i,name,'render',512,true));}
 // Invented NPC and item identities always use representative art, never false IDs.
 return out;}
const cacheKey=d=>d.group+':'+d.key;
function filename(d,id,ext,hash){if(!Number.isSafeInteger(id)||id<=0||!['png','jpg'].includes(ext)||! /^[a-f0-9]{64}$/.test(hash))throw Error('Invalid artwork ID or format');return `${d.category}-${id}-${d.variant}-${d.size}-${hash}.${ext}`;}
function matches(d,r){return r&&r.name===d.name&&r.category===d.category&&r.variant===d.variant&&r.size===d.size&&r.representative===d.representative&&Number.isSafeInteger(r.id)&&r.id>0&&['png','jpg'].includes(r.ext)&&typeof r.sha256==='string'&&/^[a-f0-9]{64}$/.test(r.sha256);}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function readManifest(dir){try{const f=path.join(dir,'manifest.json');if(fs.statSync(f).size>1024*1024)throw Error('Artwork manifest too large');const m=JSON.parse(fs.readFileSync(f,'utf8'));return m&&m.version===1&&m.entries&&typeof m.entries==='object'&&!Array.isArray(m.entries)?m.entries:{};}catch{return {};}}
function cached(dir,d,r,checked=new Map()){if(!matches(d,r))return null;const file=filename(d,r.id,r.ext,r.sha256),key=file+':'+r.sha256;if(checked.has(key))return checked.get(key);let result=null;try{const p=path.join(dir,file),st=fs.statSync(p);if(!st.isFile()||st.size>(d.size===64?512*1024:MAX_BYTES))throw Error('Invalid artwork size');const b=fs.readFileSync(p),fmt=identify(b,d.size);if(fmt.ext!==r.ext||sha(b)!==r.sha256)throw Error('Artwork digest or format mismatch');result={file,mime:fmt.mime};}catch{}checked.set(key,result);return result;}
function load(G,dir,register=()=>{}){const entries=readManifest(dir),checked=new Map(),result={};for(const d of descriptors(G)){const r=entries[cacheKey(d)],found=cached(dir,d,r,checked);const out={name:d.name,representative:d.representative,available:!!found};if(found){out.id=r.id;out.url='/official-art/'+found.file;register(out.url,'official-art/'+found.file,found.mime);} (result[d.group]??={})[d.key]=out;}return result;}
module.exports={localReason,filamentName,localOnlyBlueprints,shipMappings,descriptors,cacheKey,filename,matches,sha,readManifest,cached,load};

// Original local symbols are independent of the optional artwork cache.
// Only identifiers in the loaded game catalogue can generate a response.
const families={ships:'SHIPS',skills:'SKILL_DATA',items:'ITEMS',blueprints:'RECIPES',copies:'RECIPES'};
function symbolUrl(group,key){return '/idle-art/'+group+'/'+encodeURIComponent(key)+'.svg';}
function symbols(G){
 const routes=new Map();
 for(const [group,table] of Object.entries(families))for(const key of Object.keys(G[table]))
  routes.set(symbolUrl(group,key),{group,key});
 return routes;
}
function symbol({group,key}){
 const hash=crypto.createHash('sha256').update(group+':'+key).digest();
 const ink=['#8eddff','#84e9cf','#ffc784','#c0b2fa','#f5a791'][hash[0]%5];
 const span=15+hash[1]%14,wing=25+hash[2]%18;
 const glyph={
  ships:'M48 10L'+(48+span)+' 54L'+(48+wing)+' 70L58 63L48 78L38 63L'+(48-wing)+' 70L'+(48-span)+' 54ZM48 24V61M34 57L48 46L62 57',
  skills:'M15 36L48 18L81 36L48 54ZM25 49V62L48 73L71 62V49M80 37V58',
  blueprints:'M25 17H71V73H25ZM35 30H61M35 42H49M35 60L46 49L61 62',
  copies:'M19 28V77H61M30 17H75V66H30ZM40 31H65M40 44H57M40 55H62',
  items:/Gas|Fullerite/.test(key)?'M16 36L32 26L48 36V54L32 64L16 54ZM48 36L64 26L80 36V54L64 64L48 54M32 26V16M64 64V74':
   'M48 14L77 31V60L48 77L19 60V31ZM19 31L48 48L77 31M48 48V77M33 23L62 40'
 };
 const label=key.replace(/^(Offline |Packaged |Skillbook: )/,'').replace(/[^a-z0-9 ]/gi,'').split(' ').filter(Boolean).map(w=>w[0]).join('').slice(0,4).toUpperCase();
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><rect width="96" height="96" rx="10" fill="#091927"/><circle cx="48" cy="45" r="38" fill="none" stroke="'+ink+'" opacity=".23" stroke-dasharray="3 5"/><path d="'+glyph[group]+'" fill="'+ink+'" fill-opacity=".16" stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"/><text x="48" y="91" text-anchor="middle" font-size="12" font-family="monospace" fill="'+ink+'">'+label+' · '+hash.toString('hex',3,5).toUpperCase()+'</text></svg>';
}
function serveSymbols(G){
 const routes=symbols(G);
 return (url,res)=>{
  const entry=routes.get(url);if(!entry)return false;
  res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'private, max-age=86400','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"});
  res.end(symbol(entry));return true;
 };
}
Object.assign(module.exports,{symbols,symbol,serveSymbols,symbolUrl});
