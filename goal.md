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
- [ ] G05 Ship ownership, navigation, physical cargo and docking parity. Dev134: up to 16 owned hulls, docked same-station boarding, individual physical holds, connected station-system jumps with durable ten-second travel, dock/undock, and location-specific stock transfers. Dev138 adds manufacturing and assembly of catalog packaged hulls with skill/ownership restrictions; Dev145 adds guarded reverse packaging of clean local parked catalog hulls; Dev146 adds opt-in lethal patrols, hull removal and empty replacement Corvette; full acquisition rules, warp and route parity, safety rules, encounter-linked packaging and complete loss/insurance parity remain outstanding.
- [ ] G06 Shared mining parity: Dev133 mines system ore into physical holds; Dev136: fitted mining-yield and skill bonuses, persisted planned cycle quantity and capacity/replay validation implemented; dev137 adds finite system belts, depletion/respawn and per-ship mining drone bonuses; hull-specific yields, multiple asteroid targets, independent drone mechanics and automation outstanding.
- [ ] G07 Shared fitting, ship acquisition, ammunition, skill requirements, ship progression and training. Dev135: normalized module custody, canonical fitting and hull requirements, station module purchases, single persistent training timer with explicit claim, and skill-based fitting budgets and hull access implemented. Dev136: persistent ten-entry waiting training queue, projected prerequisites, scheduled promotion and mining-yield effects implemented. Dev137 adds mining drone custody and cycle bonuses; dev141 adds per-slot magazines, canonical compatibility, station/cargo loading, docked unloading, persistent reload/cooldown and practice consumption. Other module activation/effects, automatic reload, groups, independent/combat drones, attributes and full skill parity outstanding.
- [ ] G08 Shared refining, manufacturing, industry queues, agents, missions, exploration and all existing gameplay feature parity. Dev136: basic ordinary-ore station refining, skill output bonus and transactional catalog-fee quote implemented; Dev137 adds eight basic ammo recipes, local blueprint originals and five concurrent manufacturing jobs with transactional reserves/delivery; Dev138 exposes all 627 existing recipes (362 ordinary outputs, 265 packaged hulls), ME/TE research and packaged ship assembly. Dev143 adds four level-one agents, security/procurement objectives and durable taxed rewards, LP and standing. Dev144 adds initial shared data/relic sites and ice harvesting/refining. Input supply chains, research/copy/invention parity, fees/facilities, gas, full agent/mission and exploration parity outstanding.
  - [x] Dev279 shared daily data/relic signatures publish to pilots in-system; pilot bookmarks persist across restart and daily turnover, with owner-only removal and a 50-bookmark cap.
  - [x] Dev281 each recovered scan creates an independent one-use cache signature; up to three data and three relic signatures can be found per system per UTC day. Existing signatures/bookmarks migrate without losing saved marks.
  - [x] Dev283 shared scans support spread, pinpoint and wide probe formations with skill/module-based scan strength, deviation estimates and persisted scan terms.
  - [x] Dev284 pilots can reposition a saved eight-probe formation in a bounded two-dimensional scan area using quarter-unit steps, with receipt replay and persistent coordinates.
  - [x] Dev285 probe alignment controls scan progress; each scan returns a tighter estimated area, the hidden target stays server-side, and probe recovery requires 100% resolution.
  - [x] Dev286 multi-range scans offer 32, 16, 8, 4, 2 and 1 AU ranges; narrower ranges and scan strength raise confidence, relic signatures are harder to resolve, and the best estimated radius is retained across later scans.
  - [x] Dev287 each system shares a deterministic UTC-day signal condition; clear windows, ionized fields and relic echoes rotate daily and change scan confidence without background jobs.
  - [ ] Next exploration step: combat probe discovery and anomaly encounters.
- [ ] G09 Shared corporation treasury, direct trade, taxation and NPC market liquidity. Dev139: bounded NPC station supply/purchase for 139 catalog materials and immutable single-asset-per-side direct station trades with dual confirmation and atomic settlement implemented. Dev140 adds transactional corporation treasury, member deposits, owner-only withdrawals and sales-tax changes, sale taxation, audit and funded-disband protection. Dev143 adds agent reward taxation. Delegated spending/budgets, bounty tax policy, complete NPC trader/order-book liquidity, multi-stack trades and economic balancing outstanding.
- [ ] G10 Shared fleets, encounter state, combat, loss and recovery; deterministic server authority and anti-duplication tests. Dev142 adds opt-in per-pilot tier-one NPC patrols, persistent layered damage, transactional weapon shots and one-time bounty, non-destructive defeat, retreat and docked repair. Dev145 adds invitation-based fleets, leader controls and consent-bound atomic coordinated gate departure. Dev146 adds opt-in hull loss, owner-only persistent wrecks, partial cargo recovery, NPC salvage component drops and atomic replacement hull creation. Full tactical combat, defensive effects, insurance, salvage modules, loot balancing, shared fleet encounters and PvP remain outstanding.
- [ ] G11 Retire isolated simulation and snapshot store only after parity and conservation/transaction/crash tests. Preserve static catalogs and artwork.
- [ ] G12 Full desktop/mobile GUI acceptance, Windows-native test, concurrent LAN load and 24h endurance with resource measurements.
- [ ] G13 Full source publication to GitHub, package manifest verified and release documentation current; no hosted CI/CD.

## Development order
1. Shared multiple hulls, active selection and basic timed travel delivered; basic fitting/training delivered; basic queued training, mining yield and refining delivered; dev137 finite belts, assigned mining drones and basic manufacturing delivered; dev138 catalog manufacturing, basic research and packaged hull assembly delivered; dev139 bounded NPC vendor and direct trade delivered; dev140 treasury and basic sale taxation delivered; dev141 ammunition custody and practice firing delivered; dev142 basic NPC patrols, damage, bounty and repair delivered; dev143 initial agents and missions delivered; next add exploration and advanced extraction, remaining agents/mission types, full combat effects, loss/recovery, NPC order-book liquidity and fill advanced material supply gaps, and complete independent drone/asteroid mechanics, ammunition and other module effects, then remaining ship acquisition and travel parity. Reuse existing catalog and formulas, do not duplicate spendable balances.
2. Port industry and agents/mission progression, NPC market supply, direct trade and corporation finance. Use transactional ownership and idempotent request receipts.
3. Port fleets, combat, exploration, Abyssals and remaining features; compare actual behavior against the isolated simulation.
4. Qualify full feature parity, then remove superseded paths, consolidate lobby and game UI, run complete acceptance and publish.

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
- [ ] G07: Auto reload, weapon groups, capacitor/heat, defensive/EWAR effects, combat drones, attributes and full skill parity.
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
