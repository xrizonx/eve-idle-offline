# Dev89 — Offline market balance audit

Scope: freshly seeded Tier 54 Jita fixture with Trade V, default settings; before = actual dev88 source fixture, after = dev89 fixture. No live user save or retail EVE market data supplied. Values are in-game ISK and are not current real EVE Online prices. NPC bids and asks are real simulation orders. Net prices include actual tax and per-execution rounding. No external API required.

- 751/751 commodities audited: immediate one-unit NPC purchase followed by sale at the same snapshot is loss-making in every case. This does not prove all multi-step or cross-region routes are arbitrage-free.
- 53 identified direct wreck loot/salvage commodities audited: their seeded net sale prices are unchanged. The set covers legacy scrap, salvage, minerals, relics, faction loot and commander drops, named salvage, Sleeper data and salvage. Other sources such as exploration loot, merchant manifests and mission rewards may include other goods.
- 625 manufacturing recipes screened using one-run unresearched material quantities and best unit asks; 390 have enough seeded input liquidity for an entire run. The others are nominal comparisons only. Manufacturing skills, research, blueprint acquisition, build time, logistics and realized market liquidity affect actual profitability. The input opportunity-cost column is approximate, using one-unit net bid multiplied by quantity, not a guaranteed liquidation quote.
- Eight custom offline rigs repriced from reference 85,000 to 10,000 ISK. In the fixture each changes from 89,238 to 10,498 ISK net against 6,942 ISK nominal/available input replacement cost (12.85x to 1.51x). Reference prices are deliberately chosen offline balancing values; no retail price parity claimed.
- Existing advanced market orders, history, player escrow and saves are unchanged at migration. NPC rig midpoint capped to 125% of revised regional reference on ordinary daily rotation or deferred refresh; historical trades remain intact. Freshly seeded markets use new reference immediately. No other commodity reference prices changed.
- 27 recipes still exceed 3x nominal input costs (35 before). Some may be legitimate due to skills, invention, time or scarce liquidity; review separately before repricing. The audit is a screening report, not an assertion that the entire economy is balanced.

## Loot sale examples (one unit, Jita)
| Commodity | NPC purchase cost | Net NPC sale | Prior net sale |
|---|---:|---:|---:|
| Alloyed Tritanium Bar | 991 | 835 | 835 |
| Antimatter Charge S | 13 | 10 | 10 |
| Armor Plates | 585 | 491 | 491 |
| Broken Drone Transceiver | 846 | 711 | 711 |
| Burned Logic Circuit | 499 | 420 | 420 |
| Charred Micro Circuit | 542 | 455 | 455 |
| Conductive Polymer | 1,058 | 890 | 890 |
| Contaminated Lorentz Fluid | 952 | 801 | 801 |
| Contaminated Nanite Compound | 899 | 757 | 757 |
| Damaged Artificial Neural Network | 740 | 622 | 622 |
| Defective Current Pump | 1,123 | 945 | 945 |
| EMP S | 12 | 9 | 9 |
| Fried Interface Circuit | 833 | 701 | 701 |
| Fusion S | 12 | 9 | 9 |
| Inferno Light Missile | 20 | 15 | 15 |
| Isogen | 163 | 136 | 136 |
| Lead Charge S | 10 | 7 | 7 |
| Malfunctioning Shield Emitter | 542 | 455 | 455 |
| Megacyte | 487 | 410 | 410 |
| Melted Capacitor Console | 1,216 | 1,024 | 1,024 |
| Mexallon | 82 | 67 | 67 |
| Multifrequency S | 1,299 | 1,095 | 1,095 |
| Offline Faction 125mm Railgun | 168,031 | 141,663 | 141,663 |
| Offline Faction 150mm Light AutoCannon | 130,808 | 110,281 | 110,281 |
| Offline Faction 250mm Railgun | 441,210 | 371,975 | 371,975 |
| Offline Faction 425mm AutoCannon | 329,981 | 278,200 | 278,200 |
| Offline Faction 425mm Railgun | 571,740 | 482,024 | 482,024 |
| Offline Faction 800mm Repeating Cannon | 607,188 | 511,909 | 511,909 |
| Offline Faction Cruise Missile Launcher | 472,465 | 398,327 | 398,327 |
| Offline Faction Dual Light Pulse Laser | 116,063 | 97,850 | 97,850 |
| Offline Faction Focused Medium Beam Laser | 328,490 | 276,944 | 276,944 |
| Offline Faction Heavy Missile Launcher | 400,348 | 337,527 | 337,527 |
| Offline Faction Heavy Pulse Laser | 345,955 | 291,668 | 291,668 |
| Offline Faction Light Missile Launcher | 159,126 | 134,154 | 134,154 |
| Offline Faction Mega Beam Laser | 463,759 | 390,986 | 390,986 |
| Offline Faction Mega Pulse Laser | 420,619 | 354,615 | 354,615 |
| Offline Faction Small Focused Beam Laser | 125,107 | 105,474 | 105,474 |
| Offline Sleeper Data | 27,071 | 22,823 | 22,823 |
| Offline Sleeper Salvage | 3,790 | 3,195 | 3,195 |
| Pyerite | 26 | 21 | 21 |
| Radio S | 1,191 | 1,003 | 1,003 |
| Relic | 1,191 | 1,003 | 1,003 |
| Salvage | 347 | 291 | 291 |
| Scorched Telemetry Processor | 1,018 | 857 | 857 |
| Scourge Light Missile | 20 | 15 | 15 |
| Scrap | 98 | 81 | 81 |
| Smashed Trigger Unit | 1,176 | 991 | 991 |
| Standard S | 1,083 | 912 | 912 |
| Tangled Power Conduit | 939 | 790 | 790 |
| Thruster Console | 1,189 | 1,002 | 1,002 |
| Tripped Power Circuit | 455 | 383 | 383 |
| Tritanium | 10 | 7 | 7 |
| Ward Console | 1,322 | 1,113 | 1,113 |

## Remaining manufacturing outliers (nominal, one run)
| Recipe | Nominal inputs | Net output | Ratio | Entire input batch available |
|---|---:|---:|---:|---|
| Damage Control II | 50,226 | 228,230 | 4.54x | Yes |
| Expanded Probe Launcher I | 10,800 | 43,819 | 4.06x | Yes |
| Bhaalgorn | 16,548,411 | 61,348,572 | 3.71x | Yes |
| Cap Recharger II | 42,134 | 155,197 | 3.68x | Yes |
| Sacrilege | 3,878,000 | 14,241,632 | 3.67x | No |
| Eagle | 3,878,000 | 14,241,632 | 3.67x | No |
| Ishtar | 3,878,000 | 14,241,632 | 3.67x | No |
| Muninn | 3,878,000 | 14,241,632 | 3.67x | No |
| Nightmare | 16,548,411 | 60,764,300 | 3.67x | Yes |
| Phantasm | 5,405,332 | 19,748,397 | 3.65x | Yes |
| Data Analyzer I | 4,538 | 16,431 | 3.62x | Yes |
| Scan Rangefinding Array I | 6,700 | 23,735 | 3.54x | Yes |
| Scan Pinpointing Array I | 6,700 | 23,735 | 3.54x | Yes |
| Scan Acquisition Array I | 6,700 | 23,735 | 3.54x | Yes |
| Relic Analyzer I | 4,710 | 16,431 | 3.49x | Yes |
| Core Probe Launcher I | 4,860 | 16,431 | 3.38x | Yes |
| Stratios | 4,729,640 | 15,950,628 | 3.37x | Yes |
| Vindicator | 14,469,358 | 47,910,313 | 3.31x | Yes |
| Machariel | 17,761,192 | 58,427,211 | 3.29x | Yes |
| Cynabal | 5,799,486 | 18,988,844 | 3.27x | Yes |
| Astero | 799,357 | 2,607,313 | 3.26x | Yes |
| Dramiel | 974,236 | 3,103,945 | 3.19x | Yes |
| Offline Remote Shield Booster I | 13,786 | 43,819 | 3.18x | Yes |
| Offline Remote Armor Repairer I | 13,786 | 43,819 | 3.18x | Yes |
| Offline Capacitor Transmitter I | 13,786 | 43,819 | 3.18x | Yes |
| Barghest | 19,147,227 | 60,764,300 | 3.17x | Yes |
| Orthrus | 6,249,948 | 19,748,397 | 3.16x | Yes |

## Next balance gate
Review high-ratio recipes and low-return products against actual saved market snapshots and time/skill/blueprint costs. Avoid changing legitimate loot payouts indiscriminately. The accompanying developer evidence contains the complete 751-item and 625-recipe audit JSON and reproducible audit script.
