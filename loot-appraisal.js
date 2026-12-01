'use strict';
// Read-only liquidation estimates. Aggregate a basket before consuming finite bid depth;
// individual wrecks must not each claim the same available buy order.
const Market=require('./market');
function basket(s,stock,items,systems,price){
 const lines=[];let units=0,quoted=0,gross=0,tax=0,net=0;
 for(const [item,qty] of Object.entries(stock||{})){
  if(!Number.isSafeInteger(qty)||qty<=0||!Object.hasOwn(items,item))continue;
  let a;
  if(systems[s.system]?.wormholeClass)a={available:false,reason:'No local station market'};
  else if(s.market)a=Market.appraisal(s,item,qty,'sell');
  else if(items[item].hull||items[item].packagedHull||items[item].abyssalFilament)a={available:false,reason:'Not a legacy commodity'};
  else {const value=price(s,item,false)*qty;a=Number.isSafeInteger(value)?{available:true,quantity:qty,gross:value,tax:0,net:value}:{available:false,reason:'Value limit'};}
  const line={item,qty,quoted:a.quantity||0,gross:a.gross||0,tax:a.tax||0,net:a.net||0,reason:a.available?null:a.reason};
  if(![units+qty,quoted+line.quoted,gross+line.gross,tax+line.tax,net+line.net].every(Number.isSafeInteger))return {system:s.system,revision:s.market?.revision??null,mode:s.market?'market':'legacy',complete:false,overflow:true,lines:[]};
  lines.push(line);units+=qty;quoted+=line.quoted;gross+=line.gross;tax+=line.tax;net+=line.net;
 }
 return {system:s.system,revision:s.market?.revision??null,mode:s.market?'market':'legacy',units,quoted,gross,tax,net,complete:units===quoted,lines:lines.sort((a,b)=>b.net-a.net||a.item.localeCompare(b.item))};
}
const compact=q=>({...q,lineCount:q.lines.length,lines:q.lines.slice(0,5)});
function view(s,items,systems,price){const stock=Object.create(null);for(const w of s.wreckRecords[s.system]||[]){if(w.site!==s.site||w.expires<=s.last)continue;for(const [k,n] of [['Scrap',w.loot],...Object.entries(w.extraLoot||{})])if(n>0)stock[k]=(stock[k]||0)+n;}
 return {wrecks:compact(basket(s,stock,items,systems,price)),cargo:compact(basket(s,s.inventory,items,systems,price)),station:compact(basket(s,s.stations[s.system],items,systems,price))};
}
module.exports={basket,view};
