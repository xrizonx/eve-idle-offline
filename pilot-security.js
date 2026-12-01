'use strict';
// Optional offline security reputation. Integer hundredths avoid floating-point drift.
const penalties=Object.freeze({Miner:35,Hauler:50,Merchant:75});
const clamp=n=>Math.max(-1000,Math.min(500,n));
function enable(s){if(!s.docked||s.travel||s.activity!=='idle'||s.pilotSecurity)throw Error('Dock while idle to enable pilot security rating once');s.pilotSecurity={version:1,score:0,civilianKills:0,pirateKills:0};}
// Custom station-access rules; gates remain open so pilots can recover in low-sec.
function enableEnforcement(s){const p=s.pilotSecurity;if(!s.docked||s.travel||s.activity!=='idle'||p?.version!==1)throw Error('Dock while idle with pilot security enabled to activate station enforcement once');p.version=2;}
function minimumScore(sec){if(!Number.isFinite(sec)||sec<.5)return null;return -200-50*(10-Math.round(sec*10));}
function dockingReason(s,systems,system=s.system){const p=s.pilotSecurity,d=systems[system];if(p?.version!==2||!d?.station)return null;const min=minimumScore(d.sec);if(min===null||p.score>=min)return null;return `Station access denied: security ${(p.score/100).toFixed(2)}; ${system} requires ${(min/100).toFixed(2)} or higher. Gates remain open.`;}
function civilian(s,role,sec){const p=s.pilotSecurity;if(!p||sec<=0||sec>=.5||!Object.hasOwn(penalties,role))return null;p.score=clamp(p.score-penalties[role]);p.civilianKills=Math.min(Number.MAX_SAFE_INTEGER,p.civilianKills+1);return p.score;}
function pirate(s,sec){const p=s.pilotSecurity;if(!p||sec<=0||sec>=.5)return null;p.score=clamp(p.score+5);p.pirateKills=Math.min(Number.MAX_SAFE_INTEGER,p.pirateKills+1);return p.score;}
function validate(s){const p=s.pilotSecurity;if(p===undefined)return;if(!p||Object.keys(p).sort().join(',')!=='civilianKills,pirateKills,score,version'||![1,2].includes(p.version)||!Number.isInteger(p.score)||p.score< -1000||p.score>500||!Number.isSafeInteger(p.civilianKills)||p.civilianKills<0||!Number.isSafeInteger(p.pirateKills)||p.pirateKills<0||p.score<Math.max(-1000,-75*p.civilianKills)||p.score>Math.min(500,5*p.pirateKills)||p.civilianKills+p.pirateKills>s.stats.kills)throw Error('Invalid pilot security rating');}
module.exports={enable,enableEnforcement,minimumScore,dockingReason,civilian,pirate,validate,penalties};
