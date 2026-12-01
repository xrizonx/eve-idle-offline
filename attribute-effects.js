'use strict';
// Explicit modifier operations; no evaluation of imported Dogma code.
function level(s,key){const n=s.skills?.[key]??0;if(!Number.isInteger(n)||n<0||n>5)throw Error('Invalid modifier skill level');return n;}
function perLevel(s,trait){if(!trait||!Number.isFinite(trait.perLevel)||trait.perLevel<0||trait.perLevel>1)throw Error('Invalid trait');return trait.perLevel*level(s,trait.skill);}
function multiplier(s,trait){return 1+perLevel(s,trait);}
function residualResistance(base,modifier){if(!Number.isFinite(base)||!Number.isFinite(modifier)||base<0||base>1||modifier<0||modifier>1)throw Error('Invalid resistance modifier');return Math.min(.85,1-(1-base)*(1-modifier));}
module.exports={level,perLevel,multiplier,residualResistance};
