'use strict';
// Station-operated batch service. Fuel is committed at installation, not reserved.
const FUELS=Object.freeze(['Gallente Fuel Block','Caldari Fuel Block']);
const FACTOR=.75, blocks=runs=>Math.ceil(runs/10);
function enabled(s,facilities,system=s.system){return s.market?.version>=56&&Object.hasOwn(facilities,system);}
function options(s,facilities,runs,terms){if(!enabled(s,facilities))return [];const inv=s.stations[s.system]||{};return FUELS.map(item=>({item,blocks:blocks(runs),available:Math.max(0,(inv[item]||0)-(terms.reserved[item]||0)),duration:terms.duration*FACTOR}));}
function select(s,facilities,runs,terms,item){if(!enabled(s,facilities))throw Error('Fuel-powered workshop requires Tier 56 and a supported station');if(!FUELS.includes(item))throw Error('Invalid workshop fuel');const q=options(s,facilities,runs,terms).find(x=>x.item===item);if(q.available<q.blocks)throw Error('Insufficient workshop fuel');return {item,blocks:q.blocks,baseDuration:terms.duration};}
function validate(s,j,facilities){const f=j.fuelService;if(f===undefined)return;if(!f||Object.keys(f).sort().join(',')!=='baseDuration,blocks,item'||j.kind!=='manufacture'||!enabled(s,facilities,j.origin)||!FUELS.includes(f.item)||f.blocks!==blocks(j.runs)||!Number.isFinite(f.baseDuration)||f.baseDuration<=0||Math.abs(j.duration-f.baseDuration*FACTOR)>1e-8)throw Error('Invalid fuel-powered job');}
function view(s,facilities){if(!(s.market?.version>=56))return null;const inv=s.stations[s.system]||{},jobs=s.jobs.filter(j=>j.origin===s.system&&j.fuelService);return {available:enabled(s,facilities),docked:s.docked&&!s.travel,factor:FACTOR,stock:FUELS.map(item=>({item,quantity:inv[item]||0})),active:jobs.filter(j=>j.state==='active').length,queued:jobs.filter(j=>j.state==='queued').length,ready:jobs.filter(j=>j.state==='ready').length,committed:jobs.reduce((n,j)=>n+j.fuelService.blocks,0)};}
module.exports={FACTOR,options,select,validate,view};
