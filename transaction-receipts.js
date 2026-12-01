'use strict';
const LIMIT=2048;
function load(entries=[]){if(!Array.isArray(entries)||entries.length>LIMIT)throw Error('Invalid transaction receipts');const map=new Map();for(const r of entries){if(!Array.isArray(r)||r.length!==2||typeof r[0]!=='string'||!r[0].length||r[0].length>100||typeof r[1]!=='string'||! /^[a-f0-9]{64}$/.test(r[1])||map.has(r[0]))throw Error('Invalid transaction receipt');map.set(...r);}return map;}
function record(map,id,digest){map.set(id,digest);if(map.size>LIMIT)map.delete(map.keys().next().value);}
// Canonical form permits equivalent JSON property order without changing array order.
function canonical(x){if(Array.isArray(x))return x.map(canonical);if(x&&typeof x==='object')return Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]));return x;}
module.exports={load,record,canonical,LIMIT};
