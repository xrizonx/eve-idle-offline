'use strict';
// Optional v4 market additions. Named salvage is single-material per new faction patrol wreck.
const materials=Object.freeze({'Armor Plates':{price:540,vol:1},'Burned Logic Circuit':{price:460,vol:1},'Tripped Power Circuit':{price:420,vol:1},'Malfunctioning Shield Emitter':{price:500,vol:1}});
const modules=Object.freeze({'Drone Link Augmentor I':['high',18,8,{Drones:3},'droneRange',15],'Drone Navigation Computer I':['medium',16,10,{Drones:2},'droneSpeed',.25],'Omnidirectional Tracking Enhancer I':['low',14,8,{'Drone Interfacing':1},'droneTracking',.2]});
const recipes=Object.freeze({'Drone Link Augmentor I':{Tritanium:500,Pyerite:70,'Burned Logic Circuit':6,'Tripped Power Circuit':4},'Drone Navigation Computer I':{Tritanium:500,Pyerite:80,'Malfunctioning Shield Emitter':5,'Tripped Power Circuit':5},'Omnidirectional Tracking Enhancer I':{Tritanium:550,Pyerite:100,'Armor Plates':6,'Burned Logic Circuit':4}});
const factionSalvage=Object.freeze({guristas:'Malfunctioning Shield Emitter',angel:'Tripped Power Circuit',serpentis:'Armor Plates',sansha:'Burned Logic Circuit',blood:'Armor Plates',rogue:'Burned Logic Circuit',mercenary:'Tripped Power Circuit',sleeper:'Offline Sleeper Salvage'});
module.exports={materials,modules,recipes,factionSalvage};
