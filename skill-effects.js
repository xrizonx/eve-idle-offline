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
    description:'Each level adds 1 point to '+labels[effect]+'. Shared bonus = 25% × points / (100 + points).'};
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
module.exports={install,bonus,labels,preview};
