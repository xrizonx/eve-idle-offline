# Goal: one authoritative shared EvE-Idle gameplay universe

## dev166
See [the current roadmap](ROADMAP.md) for shared-world progress and remaining gaps. The two save modes remain separate.

## dev149
Open a shared pilot to see the flight overview, wallet and hold gauges. Seven keyboard-accessible shortcuts open the Academy, library, queue, fitting, missions, industry and patrol panels. Ships without an ore hold show “Not fitted”. No new server calls or background jobs are required.

Windows 11 with Node 26.13.1 and headless Chromium exercised account registration, pilot creation, keyboard focus on all shortcuts, library filtering, prerequisite training and reloading. Desktop and narrow viewports were checked at 1366, 390 and 320 pixels. Physical mobile testing, 24-hour endurance, and full shared-world parity remain open. Earlier notes are historical.


## dev148
Shared pilots can filter 127 skills by effect, category and eligibility. Claim completed levels together in one SQLite transaction. Later levels retain their original dates. Search state stays with the current pilot and catalog rows are built on demand. No new timers.

Windows Node 26 and headless Chromium passed registration, pilot creation, prerequisite scheduling and reload. The Academy fit 1366, 390 and 320 CSS pixels without horizontal overflow. DOM checks verified filtering and queueing. Forced failure during the second promotion rolled back the batch. The dated dev146 checkpoint and its remaining parity work are retained below.


## dev147
Flight Academy brings the catalog to 127 skills. Engineering II unlocks Neural Calibration (+2% training speed per level). Salvaging II unlocks Wreck Sorting (+1 circuit per NPC wreck in shared play, +3 percentage points of base salvage in isolated play). Exploration II unlocks Relic Analysis (400 ms shorter shared scans or +4 percentage points of base relic yield). Each caps at V. Projected training dates include earlier levels in the queue. No background polling or save conversion.

Windows Node 26 checks cover shared queues, failed promotion rollback, restart and replay. A DOM test against a live loopback gateway registered an account, created a shared pilot, scheduled both prerequisite levels and Calibration, then reloaded. Browser rendering and endurance remain unqualified. The dev146 notes below are historical. Insurance and active defensive modules remain open.


This is the persistent development checklist. Update it after each build using actual test evidence. Do not equate SQLite snapshot storage with unified gameplay or mark a system complete until its shared implementation has feature parity. There are no user saves requiring migration from the old system. Do not delete the full simulation until its replacement is qualified.

## Acceptance gates
- [x] G01 All authoritative server gameplay persistence in SQLite (dev132); no JSON gameplay save files.
- [x] G02 Single LAN-default gateway, account authentication, three pilot slots, session isolation and open registration.
- [x] G03 Shared custody, escrow, atomic price-time market matching and restart recovery (dev132).
- [ ] G04 One authoritative normalized shared world and one pilot mode. Dev134: normalized owned ships and per-ship custody join the shared flight and market tables; isolated full simulation remains.
- [ ] G05 Ship ownership, navigation, physical cargo and docking parity. Up to 16 owned hulls, same-station boarding, individual holds, connected gate travel, local station custody, packaged hull manufacture/assembly, guarded repackaging and loss-enabled patrol wreck recovery exist. Warp/autopilot and broader route/safety parity, complete hull acquisition and transfer rules, encounter-linked packaging and insurance/recovery parity remain outstanding.
- [ ] G06 Shared mining parity. Finite shared belts, selected asteroid targets, physical holds, per-ship mining drones, independent drone targeting, cooperative mining and resource extraction are implemented in subsets. Dev289 scales shared cycle base yield by each catalog hull’s yield while preserving the Corvette’s 100-unit baseline. Dev293 adds individual mining-drone hit points, distance-based return wear, Drone Durability mitigation, station repairs and destruction with payload records. Dev294 supports up to 20 autonomous extraction cycles in one persistent sortie. Remaining work includes chained multi-sortie queues, full skill/module formula comparison and complete asteroid/resource parity.
- [ ] G07 Shared fitting, skills and equipment parity. Catalog training, prerequisites, queues, skillbook purchasing from the library, calculated SP/s display, hull-specific recommended loadouts with one-click purchases and skill training paths, fitting restrictions, ammunition custody, per-slot cargo automatic reload, capacitor use, defensive/EWAR effects and independent combat-drone targeting have shared implementations. Remaining work is full skill-effect parity against isolated play, attribute/implant effects, weapon groups, additional module activations and specialist drone roles.
- [ ] G08 Shared industry, missions and exploration parity. The shared game includes the current manufacturing/research/copy/invention paths, 822 catalog recipes, production queues, ice/gas and wormhole extraction, four level-one agents, courier/salvage progression and Dev279–287 signature scanning. Remaining work includes higher agent levels and broader mission templates, combat-probe discovery, shared combat anomalies and Abyssal sites, full facility/economic parity and further resource supply chains.
  - [x] Dev279 shared daily data/relic signatures publish to pilots in-system; pilot bookmarks persist across restart and daily turnover, with owner-only removal and a 50-bookmark cap.
  - [x] Dev281 each recovered scan creates an independent one-use cache signature; up to three data and three relic signatures can be found per system per UTC day. Existing signatures/bookmarks migrate without losing saved marks.
  - [x] Dev283 shared scans support spread, pinpoint and wide probe formations with skill/module-based scan strength, deviation estimates and persisted scan terms.
  - [x] Dev284 pilots can reposition a saved eight-probe formation in a bounded two-dimensional scan area using quarter-unit steps, with receipt replay and persistent coordinates.
  - [x] Dev285 probe alignment controls scan progress; each scan returns a tighter estimated area, the hidden target stays server-side, and probe recovery requires 100% resolution.
  - [x] Dev286 multi-range scans offer 32, 16, 8, 4, 2 and 1 AU ranges; narrower ranges and scan strength raise confidence, relic signatures are harder to resolve, and the best estimated radius is retained across later scans.
  - [x] Dev287 each system shares a deterministic UTC-day signal condition; clear windows, ionized fields and relic echoes rotate daily and change scan confidence without background jobs.
  - [ ] Next exploration step: combat probe discovery and anomaly encounters.
- [x] Dev289 shared mining cycle base yield now scales with each catalog hull’s yield relative to the starter Corvette; existing skills, fitted equipment and drone bonuses continue to apply. The catalog-wide self-test checks every published hull.
- [x] Dev290 per-weapon automatic reload can be enabled in the weapon panel. When a non-reusable magazine empties, it transfers up to one magazine from that ship’s physical cargo atomically; the normal reload/cooldown and receipt protections apply, and settings survive restart.
- [x] Dev291 skill library exposes station-local purchase buttons for all 38 catalog-linked skillbooks; purchases use the current NPC quote and receipt settlement. Active training and individual skill cards display the calculated rate in SP/s, styled to match the academy console.
- [x] Dev292 every published ship hull has a legal starter fitting generated from its role, slots, weapon size and defenses. Shipyard cards show the fitting and missing skills; one quote-bound transaction purchases missing modules when the pilot qualifies for the hull and every module.
- [x] Dev293 mining drones now have individual persisted durability; longer returns cause more wear, Drone Durability mitigates it, dock repair restores hit points, and exhausted drones are destroyed after their secured payload is resolved.
- [x] Dev294 mining wings can be launched for 1–20 consecutive autonomous extraction cycles; return time, wear, selected targets and cycle count persist and are receipt-bound.
- [ ] G09 Shared corporation finance, contracts and regional economy. Treasury, roles, taxation, player contracts, regional price history, shared NPC orders and inflation monitoring are implemented in subsets. Remaining work includes delegated spending/storage controls, fuller NPC order-book liquidity, multi-stack transactions, comprehensive faucet/sink categories and long-term balancing based on live data.
- [ ] G10 Shared combat, fleets, loss and recovery. Persistent patrols, combat drones, layered damage, capacitor/EWAR, consent-based fleets, cooperative mining, multi-phase bosses/raids, wrecks and partial recovery have shared implementations. Remaining work includes insurance and clone/pod recovery, salvager tools, public wreck rules, kill history independent of wreck retention, PvP rules and broader tactical parity.
- [ ] G11 Retire isolated simulation and snapshot store only after parity and conservation/transaction/crash tests. Preserve static catalogs and artwork.
- [ ] G12 Complete interface and deployment qualification. Windows desktop/headless browser checks and a short 50-client LAN benchmark exist; physical mobile/accessibility review, sustained concurrent load, 24-hour endurance and recovery on a representative installation remain open.
- [x] G13 Development source is synced to GitHub on `development/idle`, release notes are current and package integrity passes 221/221 files on Dev294. All 18 self-test suites, synthetic recovery checks and a 32-client LAN workload passed this cycle. No hosted CI/CD is configured.

## Development order
1. Finish shared exploration access: combat-probe discovery, then anomaly encounters and Abyssal entry.
2. Close remaining agent and mission-template gaps while validating facility fees and resource supply chains.
3. Audit skill/module effects against the isolated simulation; fill hull-acquisition, travel, recovery and PvP gaps.
4. Complete economy source/sink classification, NPC liquidity and long-term balancing using sustained LAN data.
5. Qualify parity and recovery, then plan any save-mode consolidation only after asset conversion and conservation rehearsals pass.

## Invariants
- No hosted CI/CD; Windows-native Node 22.13+; one LAN port, local mode available; keep existing 60-second isolated routine save cadence until retired.
- SQLite authoritative shared assets; no duplicate ownership, negative balances, or client-controlled completion timestamps. Every transfer atomically debits and credits; receipt replay does not mutate twice.
- Server-side authentication, ownership and capacity validation; no background polling added without measured justification. Do not claim Windows or physical mobile testing from Linux tests.
- Existing game systems retained until actual shared replacements. Static catalogs, diagnostic exports and browser preferences may use JSON; no authoritative JSON saves.

## Dev133 evidence
- Shared flight direct SQLite self-test: 18/18. Live gateway HTTP regression adapted to physical mining: 54/54 (two accounts, market settlement, restart, cargo, station isolation). Market self-test 23/23; matching self-test 10/10. Linux Node 22.16.0. Real mining timer, browser visual and Windows checks remain outstanding.

## Dev134 evidence
- Flight self-test 23/23; live gateway HTTP 61/61 including actual ten-second travel with restart, same-station boarding, foreign/remote ship rejection and parked cargo preservation. Market 23/23; matching 10/10. Actual dev133 schema upgrade preserved stock, cargo, replay receipts and foreign-key integrity; SQLite recovery passed. Linux Node 22.16.0. G04/G05/G06 remain partial; next G07 fitting and training. No Windows/mobile visual or full endurance qualification.

## Dev135 evidence
- Shared fitting self-test 19/19; live gateway 72/72 (61 inherited plus 11 fitting/training assertions). Flight 23/23, market 23/23, matching 10/10, SQLite recovery passed on Linux Node 22.16.0. Training completion used simulated elapsed time; restart persistence and early-claim rejection tested. G07 now partial; module effects, ammunition, drones, training queue and skills parity remain outstanding. G04/G05/G06 stay partial. No Windows/mobile visual or endurance testing.

## Dev136 migration sub-checklist
- [x] G06: Apply catalog mining-yield module and three skill bonuses; persist cycle yield and enforce capacity and receipt replay.
- [x] G06: Finite belts, depletion/respawn and assigned mining drones (dev137).
- [ ] G06: Hull-specific yield, independent drones, automation and full extraction parity.
- [x] G07: Persist ten waiting training levels, projected prerequisites, absolute scheduled timestamps, claim/promote, clear and cancel.
- [ ] G07: Remaining module activation/effects, ammunition, drone custody/deployment, attributes/implants and full skill bonuses.
- [x] G08: Basic station refining of ordinary ore; catalog recipe output and Refining bonus, explicit quote, atomic ore/ISK debit and mineral credit, replay protection.
- [ ] G08: Advanced refining/facility economics, compression, ice/gas, manufacturing, production queues, agents, missions and exploration.

## Dev136 evidence
- 13/13 progression SQLite self-tests, 84/84 live gateway HTTP checks (72 inherited plus 12 new), 19/19 fitting, 23/23 flight, 23/23 market and 10/10 matching on Linux Node 22.16.0. Training and mining completion used simulated elapsed time. The queue and yield persist through database reopen; HTTP queue persists across gateway restart. G08 advances to partial; G06/G07 remain partial. No Windows/mobile visual, full historical regression or endurance qualification.

## Dev137 migration sub-checklist
- [x] G06: Shared finite belt stock per system, competing claims, partial/zero yield, cooldown and lazy respawn; no background writes.
- [x] G06/G07: Per-hull mining drone purchase, station-to-bay custody, skill/volume/bandwidth validation and catalog yield bonuses.
- [ ] G06/G07: Multiple asteroid targets, hull-specific yields, independent drone flight, durability, combat drones, automation, ammunition loading and remaining effects.
- [x] G08: Eight basic T1 ammo recipes, station-local originals, persistent five-job queue, input reservation, cancellation, delivery, skill modifiers and replay protection.
- [x] G08: All existing manufacturing recipes and basic ME/TE original research (dev138).
- [ ] G08: Full blueprint acquisition, research/copy/invention parity, facility fees, ice/gas/compression, missions and exploration.

## Dev137 evidence
- 16/16 new direct SQLite checks and 103/103 live HTTP checks (84 inherited plus 19 new), Linux Node 22.16.0. A stale second-account session in the test was corrected by reauthenticating after restart; the unauthorized cross-account job cancellation check passed. Tests cover competing claims, zero-yield replay, lazy respawn, drone custody, blueprint and job transactions, restart and delivery. Training/mining/manufacturing completion tested with simulated elapsed time. G06/G07/G08 remain partial, not complete. No Windows/mobile visual or full endurance qualification. No hosted CI/CD.

## Dev138 migration sub-checklist
- [x] G08: Expose 627 canonical catalog recipes, including 265 packaged hull outputs; searchable recipe UI and existing station-local originals and job limits.
- [x] G08: Persistent ME/TE level 0–5 research, quote binding, original lock, research cancellation and delivery, material/time modifiers and restart/replay protection.
- [x] G05/G08: Manufactured hulls enter station stock as packaged items; shared-market custody and docked, skill-gated, replay-safe assembly into parked ships.
- [ ] G05/G08: Reverse packaging, assembled hull loss/transfer, full facility and skill requirements, blueprint copying/invention, advanced material supply and economy balancing.
- [x] G09: Initial bounded NPC supply and direct station trade (dev139).
- [ ] G09: Corporation treasury/taxes and complete NPC liquidity.

## Dev138 evidence
- 15/15 new industry SQLite self-tests and 115/115 live HTTP checks (103 inherited plus 12 new), Linux Node 22.16.0. Tests use synthetic funds/materials and simulated elapsed production/research, not full supply-chain balance or real-time endurance. Cross-account package trading and assembly tested in direct SQLite test. G04–G08 remain partial, G01–G03 complete; G09–G13 outstanding. No Windows/mobile visual qualification or hosted CI/CD.

## Dev139 migration sub-checklist
- [x] G09: Catalog-based station NPC vendor for 139 inputs and ordinary ores/minerals, atomic quote-based buy/sell, persistent shared daily quotas and lazy reset.
- [x] G09: Immutable direct station trade offer, recipient accept/decline, sender cancel, expiry, same-station docked and cross-account validation.
- [x] G09: Atomic two-sided custody, insufficient asset rollback, replay-safe receipts, restart persistence and unauthorized access tests.
- [ ] G09: Corporation treasury, roles, spending controls, taxes and audit; NPC order-book market makers, advanced material availability, multi-stack trades, balancing and storage retention.
- [ ] G07/G10: Ammunition, active module effects, shared combat and fleets.

## Dev139 evidence
- 17/17 new commerce SQLite self-tests; 132/132 live HTTP checks (115 inherited plus 17 new); all seven inherited shared system self-tests passed. Synthetic SQL settlement failure proved rollback of both balances and status. Direct trade and NPC quotas survived gateway restart. Linux Node 22.16.0. The initial test exposed that Megacyte was not a manufacturing input; vendor coverage explicitly includes catalog minerals. No Windows/mobile visual or full endurance qualification; no hosted CI/CD. G09 advances to partial, G01–G03 complete, G04–G09 partial, G10–G13 outstanding.

## Dev140 migration sub-checklist
- [x] G09: Corporation-specific ledger custody; member deposits, owner-only withdrawals, current membership/role checks and replay receipts.
- [x] G09: Owner-only 0–20% sales tax, atomic tax on completed automatic/manual player-market fills and NPC sales; buyer price/refunds unchanged.
- [x] G09: Durable finance audit, restart persistence, leadership transfer, former-member and suspended-account protection, funded-disband prevention.
- [ ] G09: Delegated treasury roles/budgets, corporation inventory, mission tax, multi-stack trades, NPC order-book participation, retention and economic balancing.
- [ ] G07/G10: Ammunition loading and custody, module activation, NPC combat encounters, loss and recovery.

## Dev140 evidence
- 15/15 new treasury self-tests; 148/148 live HTTP checks (132 inherited plus 16 new); all eight inherited shared self-tests passed. Tests cover conservation, sale tax, price-improvement refunds, current owner permissions, disband guard, restart and replay. Forced finance-audit failure rolls back market settlement. Linux Node 22.16.0. G09 remains partial, G01–G03 complete, G04–G09 partial, G10–G13 outstanding. No native Windows/mobile visual, endurance or hosted CI/CD. Next prioritize ammunition and combat module custody/effects to move G07/G10 forward.

## Dev141 migration sub-checklist
- [x] G07: Canonical ammo family/size/subtype and capacity validation per fitted slot, physical load from station or ship cargo, docked unload.
- [x] G07: Persistent catalog reload timer, practice-fire cooldown, ordinary ammo consumption and reusable crystals, replay safety and loaded-module unfit protection.
- [x] G07: Live lobby weapon magazine controls, active-hull checks and transaction rollback.
- [x] G07: Per-slot automatic cargo reload with persisted setting, atomic cargo debit, standard reload/cooldown and receipt replay protection (dev290).
- [ ] G07: Weapon groups, capacitor/heat parity, remaining defensive/EWAR activations, attributes/implants, combat drones and full skill parity.
- [ ] G10: Actual shared NPC encounters, tactical damage, ship loss, loot, rewards, repair, fleets and PvP rules. Practice firing is a non-reward prerequisite only.

## Dev141 evidence
- 14/14 weapon custody SQLite self-tests; 163/163 live HTTP checks (148 inherited plus 15 new); nine inherited shared-system self-tests passed. Actual gateway restart during timed reload and elapsed reload/cooldown, station/cargo conservation, reusable crystals, cross-account denial, slot ownership, duplicate receipts and injected write-failure rollback tested. Linux Node 22.16.0; weapon test setup used synthetic equipment and skills. G07 remains partial; G10 prerequisites delivered but its actual combat/fleet acceptance gate remains outstanding. G01–G03 complete, G04–G09 partial, G10–G13 outstanding. No native Windows/mobile visual, endurance or hosted CI/CD. Next prioritize shared NPC encounters with transactional ammo consumption and damage, defensive effects, loot and rewards.

## Dev142 migration sub-checklist
- [x] G10: Persistent per-pilot NPC patrol, canonical tier-one faction target, two-minute cooldown and server-side encounter/ship binding.
- [x] G10: Server-calculated weapon damage and turn-based retaliation, persistent per-ship shield/armor/hull damage, atomic ammo/damage/bounty/receipt settlement and rollback.
- [x] G10: Authenticated lobby patrol actions, non-destructive defeat and retreat, docked repair quote, no idle/offline combat or new background writes.
- [ ] G10: Full tactical damage, active defensive modules, capacitor, EWAR, auto reload, combat drones, ship loss, insurance, loot/salvage, missions, fleets and PvP.
- [ ] G09: Mission/bounty taxation and full NPC economy.

## Dev142 evidence
- 10/10 new direct SQLite combat checks, 173/173 live HTTP checks (163 inherited plus 10 new), ten inherited shared-system self-tests and 8/8 SQLite recovery checks passed; tests cover restart, replay, rollback, victory, repair, retreat and defeat. Linux Node 22.16.0; combat cooldown simulated in direct and new HTTP tests; actual gateway restart preserves combat. A stale second-account session in the initial HTTP run was corrected by reauthenticating before testing foreign fire. G10 advances to partial. G01–G03 complete, G04–G10 partial, G11–G13 outstanding. Native Windows/mobile, historical isolated feature parity, economic balancing and endurance remain outstanding. No hosted CI/CD.

## Dev143 migration sub-checklist
- [x] G08: Four canonical level-one agents in Jita, Nourvukaiken, Perimeter and Frontier; persistent offer/accept/decline/abandon/expiry and cooldown.
- [x] G08/G10: Security objective progress tied to actual local patrol victory commits, not client assertions, no progress for retreat/defeat or replay.
- [x] G08: Procurement claims consume 80 units of local station ore, may use purchased ore; 25 LP, basic +0.10 standing and canonical reward persisted atomically.
- [x] G09: Current corporation tax on claimed mission rewards with dedicated audit, replay and rollback protection.
- [ ] G08: Higher agent levels and richer standings, distribution, exploration, salvage, full mission templates, LP store and advanced objectives.
- [ ] G09/G10: Patrol bounty taxation policy, delegated finance, full tactical combat, ship loss, insurance and fleets.
- [ ] Next priority: shared exploration, ice/gas extraction and advanced resource supply, then remaining agent types and combat/fleet parity.

## Dev143 evidence
- 11/11 mission SQLite self-tests, 184/184 live gateway HTTP checks (173 inherited plus 11 new), all 11 inherited shared-system suites (175 checks), and 8/8 SQLite recovery checks passed on Linux Node 22.16.0. Synthetic starting equipment/materials and simulated combat/travel cooldowns used in new tests. Five real server-side patrol wins, receipt replay, local procurement, restart, and injected LP-write failure verified. Initial synthetic fixture omitted archived_pilots and was corrected. G01–G03 complete; G04–G10 partial; G11–G13 outstanding. No Windows/mobile visual or endurance tests; no hosted CI/CD.

## Dev144 migration sub-checklist
- [x] G08: Shared finite data/relic cache stocks; fitted probe launcher/analyzer, physical probe consumption, persistent timed claim/cancel and salvage custody.
- [x] G06/G08: High-security ice deposits with shared daily depletion, fitted harvester and skill checks, physical ice blocks in dedicated ore holds, catalog refining and quote-based settlement.
- [x] G04: SQLite operation and site tables; restart, receipt binding, competing claims, rollover, atomic cargo rollback and overlap guards.
- [ ] G08: Full scanning geometry, probe recovery, hacking, site travel, salvage/wrecks, exploration mission objectives, stationless wormhole travel and gas harvesting.
- [ ] G06: Full ice cycle/hull/skill scaling, multiple individual asteroid targets, independent drones and automation.
- [ ] Next: Shared fleet membership and coordination (G10), then ship destruction/loot and active defensive modules.

## Dev144 evidence
- 9/9 new exploration self-tests; 186/186 inherited shared-system checks across 12 suites; 8/8 SQLite recovery; 9/9 focused HTTP checks. Extended HTTP suite interrupted at execution limit after passing the recorded assertions; no claim of full HTTP regression completion. One inherited progression assertion updated because ice refining is now supported, and an invalid probe refining case was retained. Linux Node 22.16.0; synthetic equipment/skills and simulated elapsed time. G01–G03 complete, G04–G10 partial, G11–G13 outstanding. No native Windows/mobile, full parity or endurance qualification. No hosted CI/CD.

## Dev145 migration sub-checklist
- [x] G10: Persistent invitation-based fleets, member roster, departure, leader transfer, removal and disband, account/ownership checks.
- [x] G10/G05: Expiring destination-specific readiness per member and active hull, revoked on flight/mining actions, suspension/archive or roster changes; coordinated all-or-nothing gate departure, existing durable individual arrival.
- [x] G05: Local parked catalog hull repackaging with strict empty/clean checks, atomic one-package custody, market resale, assembly and replay/rollback tests.
- [ ] G05: Full travel, autopilot, loss and acquisition parity; allow safe repackaging of encounter-linked ships without destroying history or resetting cooldowns.
- [ ] G10: Cooperative encounters, fleet mining boosts, shared combat, loot and bounty distribution, ship destruction, wreck recovery, insurance, capacitor/defensive modules and PvP.
- [ ] Next: Ship destruction/wrecks/insurance/recovery and active module effects; then stationless wormhole navigation and gas. Complete remaining G04–G10 parity before retiring isolated simulation (G11). G12 requires actual native Windows/mobile/endurance tests, G13 complete source publication.

## Dev145 evidence
- Linux Node 22.16.0: 14/14 fleet and 7/7 repackaging direct SQLite checks, 195/195 inherited shared checks across 13 suites, 193/193 extended HTTP regression (completed, including previously interrupted exploration checks), 17/17 focused fleet HTTP and 7/7 focused repackaging HTTP checks; 8/8 SQLite recovery checks. Fleet HTTP includes three accounts, restart before departure and during a real ten-second journey, stale consent and ownership checks. Injected second-member travel write and packaged-hull credit failures roll back all effects. Repackage checks include cross-account sale and assembly, restart and replay. Other legacy test timers use simulated elapsed time, and some fixtures seed equipment/materials. G01–G03 complete; G04–G10 partial; G11–G13 outstanding. No Windows/mobile visual or 24h endurance qualification, no hosted CI/CD, no source publication performed.

## Dev146 migration sub-checklist
- [x] G05/G10: Explicit loss-enabled patrol selection with persistent risk flag, legacy standard patrol preserved; lethal retaliation removes the original hull and creates a bare recovery Corvette.
- [x] G10: Persistent NPC and ship wreck custody, remaining physical equipment/cargo aggregation, 24-hour owner-only recovery, partial stack and capacity checks, receipt replay and expiry.
- [x] G10: Atomic destruction and loot rollback, cross-account denial, restart persistence, integrity and foreign key checks.
- [ ] G10: Insurance policies/payouts, pod/clone mechanics, chance-based loot drops, salvager modules, public loot rules, persistent kill history independent of wreck retention, cooperative encounters and bounty distribution, defensive modules and PvP.
- [ ] Next: insurance and active defensive effects, then stationless wormhole navigation and gas extraction. Do not retire isolated mode until G04–G10 reach parity. G12 and G13 remain outstanding.

## Dev146 evidence
- Linux Node 22.16.0: 11/11 new wreck direct SQLite checks, 10/10 focused live gateway checks, 193/193 inherited extended HTTP regression checks, all 15 inherited shared-system suites (216 checks) and 8/8 synthetic SQLite recovery checks passed. Direct tests seed equipment and set damage/cooldown to exercise lethal outcomes; actual account sessions, restart and receipt replay verified. A synthetic assertion initially compared SQLite null-prototype rows with plain objects and was corrected; a dev145 fixture now explicitly names its insert columns. Injected hull deletion and cargo write failures roll back. Full native Windows/mobile/browser and 24-hour endurance qualification not performed. No hosted CI/CD or direct GitHub publication. G01–G03 complete, G04–G10 partial, G11–G13 outstanding.

## Dev149 verification
Windows Node 26.13.1 passed all 17 shared suites (235 PASS lines), 8 synthetic recovery checks, and Chromium account, training, shortcut and reload checks. Isolated training matched a simulated offline interval and 895 one-second steps.
## Dev274 parity notes

Shared data and relic scans now deploy eight physical Core Scanner Probes and require recovery before hacking or claiming. Patrol outcomes are retained independently of the active patrol row. Shared material indexes cover 7, 30 and 90 day windows, with daily ISK supply samples and bounded NPC payout adjustments under sustained supply growth. See ROADMAP.md for measured load coverage and remaining parity gaps.
