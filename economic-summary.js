'use strict';
// Bounded retained journals, not inventory provenance or lifetime profit.
function summarize(s){
 const market=s.market?.journal||[],wallet=s.walletJournal?.entries||[];
 const totals={sales:0,purchases:0,tax:0,fees:0,otherIncome:0,otherExpense:0};const by=new Map();
 for(const e of market){const k=e.kind;if(k==='sale')totals.sales+=e.amount;else if(k==='purchase')totals.purchases-=e.amount;else if(k==='sales tax')totals.tax-=e.amount;else if(k==='broker fee'||k==='relisting fee')totals.fees-=e.amount;else continue;
 const r=by.get(e.item)||{item:e.item,sales:0,purchases:0,tax:0,fees:0};if(k==='sale')r.sales+=e.amount;else if(k==='purchase')r.purchases-=e.amount;else if(k==='sales tax')r.tax-=e.amount;else r.fees-=e.amount;by.set(e.item,r);}
 for(const e of wallet){if(e.amount>0)totals.otherIncome+=e.amount;else totals.otherExpense-=e.amount;}
 return {marketEnabled:!!s.market?.journal,walletEnabled:!!s.walletJournal,marketEntries:market.length,walletEntries:wallet.length,marketAtLimit:market.length>=200,walletAtLimit:wallet.length>=200,...totals,marketNet:totals.sales-totals.purchases-totals.tax-totals.fees,walletNet:totals.otherIncome-totals.otherExpense,items:[...by.values()].sort((a,b)=>b.sales-a.sales||a.item.localeCompare(b.item)).slice(0,25)};
}
function productivity(s){const counts=new Map(),history=s.jobHistory||[];for(const j of history){if(j.kind==='manufacture'&&j.status==='delivered')counts.set(j.item,(counts.get(j.item)||0)+j.runs);}return {oreUnits:s.stats.mined||0,iceBlocks:s.iceOps?.harvested||0,manufacturedUnits:s.stats.manufactured||0,retainedJobs:history.length,outputs:[...counts].map(([item,units])=>({item,units})).sort((a,b)=>b.units-a.units||a.item.localeCompare(b.item)).slice(0,25)};}
module.exports={summarize,productivity};
