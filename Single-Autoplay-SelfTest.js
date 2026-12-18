'use strict';
// Auto-play behavior verification for eve-idle-offline game.js
const assert = require('node:assert/strict');
const g = require('./game.js');

let n = 0;
const check = (name, fn) => { fn(); n++; console.log('PASS ' + name); };

check('autoMine starts with mining module fitted', () => {
  const s = g.fresh();
  g.act(s, { type: 'settings', config: { autoMine: true } });
  assert.equal(s.settings.autoMine, true);
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'idle', 'no modules -> stays idle');
  s.modules.push('Strip Miner');
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'mine');
});

check('autoCombat outranks autoMine and spawns enemy', () => {
  const s = g.fresh();
  g.act(s, { type: 'settings', config: { autoCombat: true, autoMine: true } });
  s.modules.push('Pulse Laser II', 'Strip Miner');
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'combat');
  assert.equal(s.enemy.name, 'Pirate patrol');
});

check('module gate: toggles on without valid modules stays idle', () => {
  const s = g.fresh();
  g.act(s, { type: 'settings', config: { autoCombat: true, autoMine: true, autoSalvage: true, autoExplore: true } });
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'idle');
});

check('autoExplore starts with probe launcher fitted', () => {
  const s = g.fresh();
  g.act(s, { type: 'settings', config: { autoExplore: true } });
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'idle');
  s.modules.push('Core Probe Launcher I');
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'explore');
});

check('autoSalvage starts with salvageable wreck in system', () => {
  const s = g.fresh();
  g.act(s, { type: 'settings', config: { autoSalvage: true } });
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'idle');
  s.wreckRecords = s.wreckRecords || {};
  s.wreckRecords[s.system] = [{ id: 1, source: 'test', site: s.system, created: Date.now(), expires: Date.now() + 3600000, salvage: true }];
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'salvage');
});

check('toggles can be switched off', () => {
  const s = g.fresh();
  g.act(s, { type: 'settings', config: { autoMine: true } });
  s.modules.push('Strip Miner');
  g.advance(s,s.last+2000);
  assert.equal(s.activity, 'mine');
  g.act(s, { type: 'settings', config: { autoMine: false } });
  const s2 = g.fresh();
  g.act(s2, { type: 'settings', config: { autoMine: false } });
  s2.modules.push('Strip Miner');
  g.advance(s2,s2.last+2000);
  assert.equal(s2.activity, 'idle', 'toggle off -> no auto-start');
});

check('invalid toggle value rejected', () => {
  const s = g.fresh();
  assert.throws(() => g.act(s, { type: 'settings', config: { autoMine: 'yes' } }));
  assert.throws(() => g.act(s, { type: 'settings', config: { autoCombat: 1 } }));
});

check('autoRenewInsurance renews expired policy only (docked)', () => {
  const s = g.fresh();
  const before = s.isk;
  g.act(s, { type: 'settings', config: { autoRenewInsurance: true } });
  s.docked = true; // renewal is a station service
  s.insured.Frigate = 'standard';
  s.insuredExpiry.Frigate = Date.now() - 1000; // expired
  const ventureExpiry = s.insuredExpiry.Venture;
  g.advance(s,s.last+2000);
  assert.ok(s.insuredExpiry.Frigate > Date.now(), 'expired policy renewed');
  assert.equal(s.insuredExpiry.Venture, ventureExpiry, 'active policy untouched');
  assert.ok(s.isk < before, 'premium debited');
});

console.log('TOTAL ' + n);
