'use strict';
// Exact-name candidates; effective fitting/economy attributes are offline balance.
const probe='Combat Scanner Probe I',launcher='Expanded Probe Launcher I';
const modules={[launcher]:['high',55,4,{Astrometrics:2},'probeLauncher',1]};
const items={[launcher]:{price:48000,vol:5},[probe]:{price:900,vol:.1}};
const recipes={[launcher]:{Tritanium:600,Pyerite:90,Mexallon:30},[probe]:{Tritanium:20,Pyerite:3}};
module.exports={probe,launcher,modules,items,recipes};
