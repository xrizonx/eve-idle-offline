'use strict';
// Published type IDs and names from CCP SDE 3820848. Ranks and effects are local.
const groups=require('./published-skills.json');
const rules={
 'Planet Management':['production','Command Center Upgrades'],
 'Spaceship Command':['travel','Spaceship Command'],
 Gunnery:['damage','Gunnery'], Missiles:['damage','Missiles'],
 'Fleet Support':['defense','Fleet Command'], Social:['market','Social'],
 'Corporation Management':['market','Corporation Management'],
 'Structure Management':['production','Industry'],
 'Resource Processing':['mining','Mining'], Armor:['defense','Armor Repair'],
 Production:['production','Industry'], 'Neural Enhancement':['training','Science'],
 Science:['production','Science'], Engineering:['defense','Engineering'],
 Shields:['defense','Shield Operation'],Targeting:['damage','Targeting'],
 'Electronic Systems':['defense','Electronic Warfare'], Drones:['damage','Drones'],
 Trade:['market','Trade'], Navigation:['travel','Navigation'],
 Scanning:['travel','Astrometrics'], Rigging:['defense','Engineering'],
 Subsystems:['defense','Advanced Hulls'], Sequencing:['production','Science']
};
const labels={production:'manufacturing time reduction',damage:'base damage',defense:'incoming damage reduction',
 mining:'ore laser yield',training:'training speed',market:'NPC spread reduction',travel:'travel time reduction',cargo:'cargo capacity'};
const tracks={production:'Industry',damage:'Combat',defense:'Engineering',cargo:'Ships',travel:'Ships',market:'Support',training:'Core',mining:'Mining'};
const pools={};
const processingSkills={
 Veldspar:'Simple Ore Processing',Scordite:'Simple Ore Processing',Pyroxeres:'Coherent Ore Processing',
 Hedbergite:'Variegated Ore Processing',Arkonor:'Complex Ore Processing',
 'Blue Ice':'Ice Processing','White Glaze':'Ice Processing'
};
function processingBonus(levels,asset,gas=false){
 const skill=gas?'Gas Decompression Efficiency':processingSkills[asset];
 const percent=(gas?0:2*(levels.Reprocessing||0))+3*(levels[skill]||0);
 return {skill,percent};
}
// Integer percentages avoid losing a unit to floating point at whole batch boundaries.
function refinedUnits(base,quantity,level,percent){
 return Math.floor(base*quantity*(10+level)*(100+percent)/1000);
}
const {raceIDs}=require('./ship-roadmap.json');
// ME and TE use the ten-step offline scale. Shared research advances two steps per level.
function manufacturing(levels,recipe,runs,me,te,construction){
 const material=100-3*(levels['Material Efficiency']||0);
 const reserved=Object.fromEntries(Object.entries(recipe).map(([asset,n])=>
  [asset,Math.max(1,Math.ceil(n*material*(100-me)/10000))*runs]));
 const work=Math.max(20,100-5*(levels.Industry||0)-3*(levels['Production Management']||0)-2*(levels.Research||0));
 const duration=Math.ceil(600*runs*work*(1-(construction?.percent||0)/100)*
  (1-bonus(levels,'production'))*(1-.03*(levels['Advanced Industry']||0))*(1-.02*te));
 return {reserved,duration};
}
function construction(levels,name,h){
 if(!h)return null;
 const group=h.shipClass||name;
 const capital=/Titan|Supercarrier|Carrier|Dreadnought|Force Auxiliary|Capital Industrial/.test(group);
 const industrial=h.role==='mine'||h.role==='transport';
 const size={small:'Small',medium:'Medium',large:'Large'}[h.weaponSize];
 const skills=[capital?'Capital Ship Construction':'Advanced '+(industrial?'Industrial':size)+' Ship Construction'];
 if(capital&&/Titan|Supercarrier|Lancer|Command Carrier/.test(group))skills.push('Advanced Capital Ship Construction');
 const race=h.requires?.['Upwell Hauler']||h.requires?.['Upwell Freighter']?'Upwell':({1:'Caldari',2:'Minmatar',4:'Amarr',8:'Gallente'})[raceIDs[name]];
 if(race)skills.push(race+' Starship Engineering');
 if(raceIDs[name]===135)skills.push('Triglavian Quantum Engineering');
 return {skills,percent:skills.reduce((n,k)=>n+2*(levels[k]||0),0)};
}
const specialEffects={
 'Capital Ship Construction':'−2% capital hull manufacturing time',
 'Advanced Capital Ship Construction':'−2% titan, supercarrier, lancer and command carrier manufacturing time',
 'Triglavian Quantum Engineering':'−2% Triglavian ship manufacturing time',

 'Gas Cloud Harvesting':'+1 gas unit per fitted harvester before hull bonuses',
 'Gas Decompression Efficiency':'+3% shared condensate output',
 Reprocessing:'+2% ore and ice refining yield',

 'Drone Navigation':'+5% independent combat drone speed',
 'Drone Sharpshooting':'+5% independent drone optimal range',
 'Drone Avionics':'+2 km independent drone control range',
 'Advanced Drone Avionics':'+1 km independent drone control range',
 'Mining Drone Specialization':'+5% mining drone yield',
 'Repair Drone Operation':'+5% allied drone repair amount',
 'Salvage Drone Operation':'+5% drone salvage power and +2 percentage points to recovery chance',
 'Salvage Drone Specialization':'+3% drone salvage power and +1 percentage point to recovery chance',
 'Sentry Drone Interfacing':'+5% sentry drone damage'
};
for(const size of ['Small','Medium','Large','Industrial'])specialEffects['Advanced '+size+' Ship Construction']='−2% '+size.toLowerCase()+' non-capital hull manufacturing time';
for(const race of ['Caldari','Minmatar','Amarr','Gallente','Upwell'])specialEffects[race+' Starship Engineering']='−2% '+race+' ship manufacturing time';
for(const skill of new Set(Object.values(processingSkills))){
 const assets=Object.keys(processingSkills).filter(k=>processingSkills[k]===skill);
 specialEffects[skill]='+3% refining yield for '+assets.join(', ');
}
for(const size of ['Light','Medium','Heavy'])specialEffects[size+' Drone Operation']='+5% '+size.toLowerCase()+' mobile combat drone damage';
const racialDrones={Amarr:['Acolyte','Infiltrator','Praetor'],Caldari:['Hornet','Vespa','Wasp'],
 Gallente:['Hobgoblin','Hammerhead','Ogre'],Minmatar:['Warrior','Valkyrie','Berserker']};
for(const [race,names] of Object.entries(racialDrones))specialEffects[race+' Drone Specialization']='+3% damage for '+names.join(', ');
const miningDroneFactor=levels=>1+.05*(levels['Mining Drone Specialization']||0);
function droneFactor(levels,name,d){
 if(d.yield)return miningDroneFactor(levels);
 if(d.salvage)return 1+.05*(levels['Salvage Drone Operation']||0)+.03*(levels['Salvage Drone Specialization']||0);
 if(d.supportAmount)return 1+.05*(levels['Repair Drone Operation']||0);
 if(!d.dps)return 1;
 if(d.sentry)return 1+.05*(levels['Sentry Drone Interfacing']||0);
 const size=d.bandwidth>=25?'Heavy':d.bandwidth>=10?'Medium':'Light';
 let factor=1+.05*(levels[size+' Drone Operation']||0);
 for(const [race,names] of Object.entries(racialDrones)){
  if(names.includes(name.split(' ')[0]))factor+=.03*(levels[race+' Drone Specialization']||0);
 }
 return factor;
}
function install(skills){
 for(const [group,entries] of Object.entries(groups)){
  for(const [typeID,name] of entries){
   if(Object.hasOwn(skills,name)){Object.assign(skills[name],{typeID,publishedGroup:group});continue;}
   let [effect,base]=rules[group];
   if(/Mining Drone|Mining Foreman|Mining Director|Mining Laser/.test(name))effect='mining';
   else if(/Freighter|Industrial Ships|Hauler|Cargo/.test(name))effect='cargo';
   else if(/Repair Drone|Drone Durability|Shield|Armor/.test(name))effect='defense';
   else if(/Offensive Systems/.test(name))effect='damage';
   else if(/Propulsion Systems/.test(name))effect='travel';
   const rank=/Titan|Capital|Dreadnought|Carrier/.test(name)?5:/Advanced|Specialization|Strategic|Mastery|Large/.test(name)?3:2;
   (pools[effect]??=[]).push(name);
   skills[name]={typeID,publishedGroup:group,category:group,track:tracks[effect],rank,effect,requires:{[base]:rank-1},
    description:(specialEffects[name]?specialEffects[name]+' per level. ':'')+'Each level adds 1 point to '+labels[effect]+'. Shared bonus = 25% × points / (100 + points).'};
  }
 }
}
function bonus(levels,effect,extra=0){
 let points=extra;
 for(const k of pools[effect]||[])points+=levels[k]||0;
 return .25*points/(100+points);
}
function preview(levels,skill,key){
 if(!skill.effect)return '';
 const percent=n=>(100*bonus(levels,skill.effect,n)).toFixed(3)+'%';
 return 'Total '+labels[skill.effect]+' '+percent(0)+((levels[key]||0)<5?' → '+percent(1):' · Max level');
}
module.exports={manufacturing,construction,processingBonus,refinedUnits,miningDroneFactor,droneFactor,install,bonus,labels,preview};
