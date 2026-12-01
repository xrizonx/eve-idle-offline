# Dev99 seeded market balance audit

All 757 Tier 56 Jita goods and 627 manufacturing recipes audited at Trade V. One-unit NPC purchase and immediate NPC resale produces a loss for every good. All 21 tested purchase/process/resale routes remain nonprofitable after fees. All 745 unadjusted commodity quotes match dev98 exactly in the seeded test, including prior loot, salvage, ice, fuel and rig prices. Reference prices for 12 manufacturing modules reduced to target approximately 2x after-tax nominal input purchase cost before skills, blueprint costs and efficiency. This is a balance policy for the offline game, not retail EVE pricing. The actual dynamic market, regional depth, quantity, NPC rotation and optimized manufacturing differ. NPC quote refresh happens at normal order rotation; existing live order books not overwritten at load. Legacy-save compatibility not qualified, per fresh-pilot priority.

| Module | Old net sale | New net sale | Old ratio | New ratio |
|---|---:|---:|---:|---:|
| Cap Recharger II | 155,197 | 84,262 | 3.68x | 2.00x |
| Core Probe Launcher I | 16,431 | 9,676 | 3.38x | 1.99x |
| Damage Control II | 228,230 | 100,421 | 4.54x | 2.00x |
| Data Analyzer I | 16,431 | 9,037 | 3.62x | 1.99x |
| Expanded Probe Launcher I | 43,819 | 21,544 | 4.06x | 1.99x |
| Offline Capacitor Transmitter I | 43,819 | 27,569 | 3.18x | 2.00x |
| Offline Remote Armor Repairer I | 43,819 | 27,569 | 3.18x | 2.00x |
| Offline Remote Shield Booster I | 43,819 | 27,569 | 3.18x | 2.00x |
| Relic Analyzer I | 16,431 | 9,403 | 3.49x | 2.00x |
| Scan Acquisition Array I | 23,735 | 13,327 | 3.54x | 1.99x |
| Scan Pinpointing Array I | 23,735 | 13,327 | 3.54x | 1.99x |
| Scan Rangefinding Array I | 23,735 | 13,327 | 3.54x | 1.99x |

## Remaining 15 hull outliers

Preserved hull prices and recipes: changes affect ship acquisition, hull economics, insurance and supply depth. Four recipes have insufficient seeded NPC material liquidity for a full batch. Review before further adjustments.

| Hull | Nominal ratio | Full material depth |
|---|---:|---|
| Bhaalgorn | 3.71x | Available |
| Sacrilege | 3.67x | Insufficient |
| Eagle | 3.67x | Insufficient |
| Ishtar | 3.67x | Insufficient |
| Muninn | 3.67x | Insufficient |
| Nightmare | 3.67x | Available |
| Phantasm | 3.65x | Available |
| Stratios | 3.37x | Available |
| Vindicator | 3.31x | Available |
| Machariel | 3.29x | Available |
| Cynabal | 3.27x | Available |
| Astero | 3.26x | Available |
| Dramiel | 3.19x | Available |
| Barghest | 3.17x | Available |
| Orthrus | 3.16x | Available |
