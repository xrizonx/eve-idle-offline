'use strict';
// Independently balanced exploration values; exact retail names for artwork lookup.
const probe='Core Scanner Probe I';
const modules={ 'Core Probe Launcher I':['high',15,2,{Astrometrics:1},'probeLauncher',1], 'Data Analyzer I':['medium',12,2,{Exploration:1},'dataAnalyzer',1], 'Relic Analyzer I':['medium',12,2,{Exploration:1},'relicAnalyzer',1] };
const items={[probe]:{price:400,vol:.1},...Object.fromEntries(Object.keys(modules).map(k=>[k,{price:18000,vol:5}]))};
const recipes={[probe]:{Tritanium:12,Pyerite:2},'Core Probe Launcher I':{Tritanium:300,Pyerite:40,Mexallon:10},'Data Analyzer I':{Tritanium:250,Pyerite:40,'Burned Logic Circuit':2},'Relic Analyzer I':{Tritanium:250,Pyerite:40,'Armor Plates':2}};
module.exports={probe,modules,items,recipes};
