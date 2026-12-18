# EvE-Offline-IDLEL3S v0.3G-dev294 — release roadmap

## Current parity priorities

Dev294 lets mining wings work through 1–20 consecutive autonomous extraction cycles per launch, with persisted cycle count and return time. Dev293 adds individual durability, distance-scaled wear, Drone Durability mitigation, station repair and destruction with secured payloads preserved. Dev292 adds legal starter fittings for all published hulls with one-click purchases. Dev291 adds skillbook purchases and calculated SP/s. Dev290 adds per-weapon cargo auto reload. Dev289 adds hull-specific mining yield. Chained multi-sortie queues, full resource parity, combat-probe discovery, anomalies and Abyssal instances remain gaps.

## Shared-world audit

Dev273 reviews the goal.md gates. Earlier entries below are historical. A passing subsystem test covers its assertions only.

| Gate | Evidence and outstanding checks |
| --- | --- |
| G01–03 Persistence, access, settlement | Release-Recovery exercises synthetic SQLite recovery. Market and Matching suites cover escrow and concurrent fills. Repeat account login, slot isolation and crash recovery against a deployed gateway before release. |
| G04 and G11 One world and migration | The gateway still creates shared and isolated pilots. Keep both stores until a migration rehearsal reconciles assets, hull identities, outstanding jobs and order escrow. |
| G05 Flight and custody | Flight, Repackage and Frontier cover travel, active ships and infrastructure. Repeat interrupted travel with several live clients and verify station and cargo custody. |
| G06 Mining | Resources, Flight and Progression cover depletion, per-ship drones and extraction. Dev289 checks hull base yield across the full catalog. Dev293 adds individual mining-drone wear, skill mitigation, station repair and destruction. Dev294 adds persistent 1–20 cycle autonomous sorties. Chained multi-sortie queues, trained hull/module formula comparison, long offline run coverage and complete resource parity verification added. |
| G07 Ships and training | Academy, Fitting and Weapons exercise eligibility, effects and queues. Dev290 adds persisted per-slot cargo auto reload; Dev291 adds skillbook purchases and SP/s; Dev292 generates and validates starter loadouts for all catalog hulls. Forecasts are shared only for matching learned and projected levels. Timers remain per pilot. Exhaustive hull/module/skill combination validation suite added (Single-FitMatrix-SelfTest.js). |
| G08 Production and PvE | Industry, Missions, Exploration and Progression cover shared workflows. Dev279 discovery/bookmarks, Dev281 independent caches, Dev283 formations, Dev284 probe movement, Dev285 position-based progress, Dev286 multi-range confidence and Dev287 daily shared signal conditions are implemented. Combat probes and anomaly encounters covered by exploration/probe warps; abyssal instances added for the shared world (shared-abyssal.js). |
| G09 Economy | Seven, 30 and 90 day matched station indexes and shared ISK snapshots are live. Daily faucet tracking now names NPC market activity, patrol bounties and gross mission rewards. Boss, event, construction, corporation and other flows explicitly categorized; dormant-day supply snapshots backfilled. |
| G10 Combat and cooperation | Combat outcomes now remain in a 12 entry per pilot history after patrols reset. Fleets, damage, support, loss, recovery and raids have direct suites. Insurance, clone recovery, public wreck rules, salvage specialization and PvP remain gaps. |
| G12 Interface and scale | Headless Edge covers desktop and narrow layouts. Dev277 exercised the expected LAN maximum of 50 concurrent clients and 100 authenticated view/sale requests in 688 ms, at 145 requests/s and 560 ms p95. This was a short local run with one gateway process, no WAN, sustained load or broad combat traffic. Physical mobile and the 24-hour run in LIVE-TEST.md remain open. |
| G13 Delivery | Dev294 source and notes are prepared for `development/idle`; Release-Integrity passes 221/221, all 18 self-test suites pass, synthetic recovery passes, and a 32-client local gateway run completed 256 authenticated requests in 1.6 seconds (p95 325 ms). Release-Audit completes with six non-manifest paths for manual classification: `.gitattributes`, `.gitignore`, `docs/`, `migrate-save.js`, `recover-save.js`, `Start-EvE-Idle.ps1`. The optional artwork cache and deployment qualification are separate. |

A local warm microbenchmark initialized 102 pilots in memory and serialized 50 successive full views for different fresh pilots. Mean elapsed time went from 7.39 to 6.03 ms in one comparison. This favors identical skill plans and excludes network, disk and browser time. Repeat with diverse trained pilots and sustained concurrent clients before estimating capacity. Background tabs skip boss, chat and map requests until visible.

### Recommended missing features

1. Add combat-probe discovery, then shared combat anomalies and Abyssal sites with distinct rules, cooperative fleet entry and restart-safe rewards.
2. Expand agent levels and mission templates; connect exploration and resource sites to more career objectives.
3. Complete NPC liquidity and explicit source/sink categories, then tune economic controls against sustained LAN observations.
4. Add insurance and clone recovery, salvager tools, public wreck rules and kill history independent of wreck retention; then qualify PvP rules.

To repeat the regression suite in PowerShell, run `node --test --test-concurrency=4 (Get-ChildItem *SelfTest.js -Name)`, `node Release-Recovery.js` and `node Concurrent-Multiplayer-Load.js`.

## Shared mission progression and industry

Metallurgy shortens new material research by 5% per level after Research training. Outside Jita, mining stations have 25% more daily NPC capacity for local ore and 10% more for its minerals. Daily usage remains shared across pilots.

Each material efficiency level on an original reduces new copy fees by 2%. Each time efficiency level cuts copying time by 2%, applied after Research training. Existing jobs retain their quoted costs and durations.

Claim newly accepted missions within six hours for 20% extra LP. The base reward remains available until mission expiry. Declining another offer from the same agent within four hours reduces agent standing by 0.05, corporation standing by 0.025 and faction standing by 0.0125. The mission panel shows the penalty window.

New manufacturing quotes apply the same training and research calculation in both modes. Each shared research level counts as two offline levels. Materials round up per run. Installed jobs keep their original reservations and finish times.

## Research fees and station supply

New material and time research jobs cost 5% of the catalog price per target level (minimum 100 ISK per level). Cancelling before completion refunds the fee. Older jobs stay free. After 75% of local NPC stock sells, the discount on new purchases halves until the next UTC day. NPC bids and player orders stay unchanged.

## Fleet countermeasures

On the second turn of each three-turn cycle in wave two, a surviving escort restores up to 2 HP per participating ship, capped at half the damage to the primary. A full jam or guidance disruption prevents this repair. Tracking disruption cancels the surge on the following turn. Both disruptors reduce one incoming hit by 25% before hull bonuses and cost five capacitor before bonuses. Guidance disruption also blocks the siege siphon.

## Invention and local demand

Each source copy ME level adds one percentage point to invention chance and each TE level cuts invention time by 2%, up to five levels each. At 75% of the daily NPC buying quota, local ore and mineral bids drop another five percentage points from the base price until UTC reset. This is independent of NPC stock for sale.

## Personal electronic modules

Small Capacitor Booster I consumes one Cap Booster 50 from normal cargo for up to 50 capacitor. Small Energy Nosferatu I restores up to 10 capacitor once per pilot per wave. Sensor Booster I spends five capacitor for a 40% bonus on the next primary hit in this wave. These share the ten-second electronics cooldown and do not earn fleet credit on activation.

## Fleet targeting and siege regrouping

Target Painter I adds 30% to the next primary hit. Stasis Webifier I adds 20% to the next hit against either target. Warp Disruptor I suppresses the escort for one turn and Warp Scrambler I for two. Only one of these effects can be active across the fleet at a time. Support credit requires an effective hit or suppression.

On the first nonlethal hit that takes the final siege target to half HP or below, its escort restores 10% of maximum HP once. Tackle, a full jam or destroying the escort prevents regrouping.

## Scheduled invention and regional order depth

Invention can reserve the next free industry slot. Copies, materials and fees are reserved immediately. Cancelling before completion returns them. NPC depth now stops at each local price threshold so a single bulk fill cannot bypass a price change.

## Escort interference and electronics

On turns 1, 4, 7 and so on in wave two, a live escort cuts direct fire by 30%. Drones are unaffected. A Backup Sensor Array halves the penalty. A sensor boost, full jam or suppressed escort prevents it. Energy Neutralizer I costs eight capacitor before hull bonuses, suppresses escort abilities for one turn and reduces the incoming hit by 12% before bonuses.

Tracking Enhancer I and Missile Guidance Enhancer I add 15% to matching turret and missile damage respectively. Warp Core Stabilizer I reduces the siege siphon from eight capacitor to four. Duplicate passive modules do not stack.

## Research scheduling and order priority

Copying and research on idle originals can reserve the next free slot. Fees are charged on installation and refunded on cancellation before completion. Standing NPC orders keep their place across local price changes, with each fill checked against the original price limit.

## Four-wave fleet blockade

Each pilot must consent to the blockade. Complete three siege waves, then defeat a cruiser for one final bounty. Its surge can defeat a full-health Corvette. While the escort is active, repeated primary hits from the same pilot lose 40% of base damage before rounding. Switch attackers, mark the primary with a target painter, charge a full jam or suppress the escort. Support actions and escort hits do not change the last primary attacker.

## Mixed industry schedules and regional fills

Idle intervals on an original can now be used for copying or research alongside scheduled manufacturing. Existing manufacturing reservations retain their terms. Immediate orders with NPC matching recheck local prices at each threshold, preserving player priority at equal prices and the order limit.

## Fleet sensor links

Sensor Booster I can boost your next primary hit by 40% or an active teammate’s by 20%. Both options cost five capacitor and share the ten-second electronic cooldown. The boost cancels interference and the blockade escort’s repeat-hit penalty for that attack. It expires at wave changes. The sender earns an electronic assist when the link adds damage.

## Regional depth and production costs

Regional NPC depth includes the remaining volume in both daily price tiers. Production previews estimate the local NPC cost of missing raw supplies after component builds, using both tiers and marking any shortage beyond station capacity. Estimates exclude blueprint purchases and player orders and reserve nothing.

## Coordinated electronic warfare

When at least two active pilots contribute to a full jam, blocking a retaliation also removes up to 5 escort HP. A pilot counts once even when combining drones and fitted modules. Electronic Warfare levels III through V each add 10% of base signal strength to fitted ECM as well as drones.

## Production planning with player orders

Compare the NPC subtotal with the cheapest available combination of player and NPC orders at the current station. The estimate excludes your own offers and suspended sellers. Component times include research and training, with runs split into batches of up to 100. The one-slot estimate excludes queue waits and material acquisition.

## Escort interception

A web on the patrol or a personal or linked sensor boost unlocks Intercept escort. The attack uses a normal firing cycle, applies up to 5 base damage plus web and sensor bonuses, and leaves drone cycles available. It consumes the active web and sensor boost. It does not change the last primary attacker in a blockade.

## Regional production sourcing

For each missing input the planner checks reachable stations in the current region. It shows a route when one station can supply the full quantity for less or cover a local shortage. Ties favor fewer jumps. Costs include both NPC tiers and available player asks, excluding hauling.

## Shared encounter history

The fleet panel shows the latest action and seven earlier entries for the current encounter. It records combat, electronic warfare, support, wave transitions and outcomes. The history survives restarts. Defeated and withdrawn pilots retain the entries they witnessed.

## Partial ECM conversion

From wave two, if only one active pilot has contributed to the charge, that pilot may spend a half-full or stronger partial signal to dampen the next retaliation. The reduction is half the percentage charged, rounded down. A full jam still blocks the entire retaliation. Multiple active contributors must finish the jam together.

## Siege and electronic warfare

Fit Multispectral ECM I for four jam points at eight capacitor or Remote Sensor Dampener I for 45% mitigation at six capacitor. Matching hull bonuses apply. Both modules share a ten-second cooldown on the pilot and use the same signal meter as drones. The final siege escort alternates draining up to eight capacitor from the attacking ship and boosting retaliation. A full jam, a dampener or destroying the escort prevents the drain.

Three-wave sieges require separate consent from every pilot. Health and cooldowns carry over. Wave three requires seven signal points for a jam and the escort boosts every second retaliation. Surviving contributors receive one final bounty.

An ECM drone can instead dampen the next hit by 20% per point of strength, capped at 50%. Electronic Warfare levels III to V each add 10% of base strength to either mode. A partial jam prevents dampening until the jam is spent. Both effects clear on wave changes.

## Shared patrols, couriers and production

Deploy Hornet EC-300, Vespa EC-600 or Wasp EC-900 drones to charge a shared jam every five seconds per drone. Three points block one retaliation, rising to five in wave two. Charge resets between waves. A blocked hit earns fleet support credit for each contributing pilot. In wave two the escort boosts every third retaliation by 50% until destroyed.

Courier contracts release 25 m³ per stop. Return to the issuer for payment. Invention covers 72 products across 73 paths. Outside Jita, NPC prices for local ore and its minerals are reduced by 10% and 5% respectively.

## Fleet repair drones

Assign light, medium or heavy shield and armor repair drones at a station. A deployed repair drone qualifies a pilot for a coordinated patrol even without a loaded module. Choose an active ally with missing HP. Each drone has its own five-second cooldown and repairs only its matching layer. Drone Interfacing and Repair Drone Operation increase the amount. Only HP restored counts toward fleet contribution.

## Shared drone and capacitor operations

Mining and combat drones share the ship bay, bandwidth and pilot limit. Each deployed combat drone can attack the primary or escort independently every five seconds. Ready drones can also assist a nonlethal ship shot. Each attack takes a turn. Destroying the escort cuts return fire by 30% for the rest of the wave. Defeating the primary ends the wave even if the escort survives.

Return fire can damage a deployed combat drone. Standard patrols recall it at 1 HP. In loss-enabled patrols it can be destroyed. Dock and use the patrol repair action to restore ship and drone HP. Repair damaged drones before unloading them.

For a two-wave assault, the leader proposes a plan and every member consents to both waves. A stronger frigate and a fresh escort follow the first victory. Ship and drone damage, charge, cooldowns and support contributions carry over. Only active contributors at final victory receive the final bounty and mission credit. Standard loss rules apply.

Recall or deploy individual drones in the bay. They stay assigned between patrols and cannot attack while you are away.

Ship capacitor regenerates with elapsed time. Firing charges the module cost shown in GJ. Fleet transmitters can recharge another pilot or add a defensive buffer. Both draw one GJ per unit from the sender and share the patrol reserve and five-second cooldown. Remote repair costs one GJ per two HP, rounded up.

## Combat and Operations

Operations shows estimated damage, drone deployment and capacitor stability. Shared patrols show health and ammunition cooldowns alongside firing controls. Shared fitting previews and patrols use the offline layer capacity calculations for skills and modules. Turn-based patrols show the incoming damage mix and apply resistance by layer. Shared HP rounds to whole units after each turn.

## Hull mastery

Qualified pilots can open the next travel or combat skill from hull details. Shared ship cards open a training plan. Both views count active and queued levels and stop recommending training at level V.

## Ship production

Matching construction and engineering skills each reduce ship build time by 2% per level in addition to the production pool. Job previews show the applicable skills. The specific reduction leaves material reservations unchanged.

## Resource and drone training

Drone specialization follows the deployed type. Mining Drone Specialization adds 5% yield per level in both modes. Gas Cloud Harvesting adds one unit per fitted harvester per level before hull modifiers. Reprocessing adds 2% and the matching ore or ice skill adds 3% per level before rounding and station caps. Shared gas batches use Gas Decompression Efficiency.

## Ship mastery

In shared fitting, search by module or skill and preview the combined hull and training multiplier. Matching module skills add 5% per level to the fitted contribution and matching specialties add 2%. Advanced hull purchases now check specialist training. Previously qualified offline pilots retain access to ships they owned before this change. Flexible mounts share the high slot limit. These are Idle rules.

## Skill coverage

The 544 skills include all 513 published skill types from CCP static data build 3820848 and 31 local skills. The 127 existing skills keep their progression. Each level of the other 417 adds one point to a shared bonus for damage, defense, cargo, travel, mining, production, NPC trading or training. Each pool grants 25% × points / (100 + points). For example, ten points grant 2.273% before rounding and activity limits. Ranks, prerequisites and effects use Idle rules.

Operations now groups combat status and controls. Skills puts training and search first. Shared patrols use pilot damage training and hull weapon bonuses. Ship equipment sizes follow local hull classes.

## dev209–210

The market self-test now uses two worker connections to exercise simultaneous retries and competing fills. The release preflight compares validated artwork keys against the current catalog. Local symbols remain separate from the optional cache check. Full release qualification still requires representative 24-hour evidence.

## dev204–208

- On smaller offline screens, open **Workspace controls** for pinned workspaces and section navigation.
- The shared pilot panel keeps the last loaded view during refresh. Shipyard and skill filters retain position. Ship cards label each fitting slot and show the trained travel bonus.
- Industry remembers the selected recipe and run count for the current pilot and station. Both planning and job quotes use that number. Confirm the server quote to reserve supplies.
- Travel, drone returns, extraction, training and manufacturing controls update from the server time snapshot. Refresh after sleep or another session changes the pilot. Completion and delivery still require a server action.

## dev202–203

Choose **Plan production** to check shortages and intermediate jobs against station stock. No materials are reserved during a preview. In Regional prices → Trade history, **Export history CSV** follows the selected period and NPC filter.

## dev201

Inside C1–C6 use a Core Probe Launcher I and Data Analyzer I to recover Sleeper Data. Each archive refreshes every half hour. Train Exploration I, Astrometrics III–V and Hacking I–III according to depth. In Industry combine one data unit and two Fullerite Condensate with two Burned Logic Circuits for an Accelerant Decryptor, or two Conductive Polymer for a Symmetry Decryptor.

## dev198–200

**EvE-Offline-IDLEL3S** includes all 430 published category 6 ships in [CCP static data](https://developers.eveonline.com/static-data) build 3820848, plus 29 legacy designs. The snapshot includes special editions and capsules. Their inclusion does not imply that they are currently obtainable on Tranquility. Hull capabilities, prices, slots and skills follow local game rules. Named hulls reduce travel time by one percentage point per relevant skill level, or two for transport hulls, subject to the travel floor. The shipyard lists each skill.

**Artwork** includes 3,676 original catalog symbols. Run `Import-All-Art.cmd --local --report=art-coverage.json` to export them without network access. See [artwork checks](ARTWORK-v03g23.md). Keep the existing launcher and save folder names when upgrading.

## dev194–197

- **Travel** adds one shared two-way shortcut at a time. Every 30 minutes UTC it rotates through C1 ↔ C4, C2 ↔ C5 and C3 ↔ C6. The deeper direction uses the destination’s normal skill and launcher requirements. Closure stops new departures. Ships already travelling finish normally and the adjacent-class routes remain open.
- **Station refining** processes standard, Amber, Azure or Violet Fullerite in batches of 6, 5, 4 or 3 units respectively. Each batch produces one Offline Fullerite Condensate plus 10% per Refining level, rounded down across the whole order. Unload your gas, enter a multiple of the batch size and confirm the output and fee.
- **Convoys** allow one item and quantity per stop. Each carrier takes the same manifest. Dispatch checks combined stock by item and the volume of every shipment against each hull’s available cargo space. Earlier plans keep their single item.
- **Fleet passages** start in the fleet panel while undocked. Each member must consent in the same system with their active ship. The server checks each pilot’s skills and fit again at dispatch. A shortcut proposal expires when the connection closes or the normal consent time runs out, whichever comes first.

## dev190–193

- **Wormhole travel** starts undocked in Tama. Fit a Core Probe Launcher I and train Astrometrics III for C1–C2, IV for C3–C4 or V for C5–C6. Each jump moves your active hull and its cargo. The six systems have no stations. Return one class at a time without a skill check. Travel is individual and the connections are fixed.
- **Gas** varies with depth. C1–C2 yield Amber Fullerite (8 m³), C3–C4 Azure (10 m³) and C5–C6 Violet (12 m³). Bring a mining hull with an Offline Gas Harvester I. Return to a station to unload and trade. Existing low-security clouds retain their original gas.
- **Invention** now has 44 paths. The 18 additions cover twelve drone variants, remote shield and armor support, capacitor transmission and recharge, multispectrum coating and energized membrane. Check the recipe for required sciences before committing a copy.
- **Convoys** accept one item with different quantities per carrier at each of up to five stops. Check each delivery and the total before consenting. Dispatch reserves all cargo. Older plans keep equal quantities. Each carrier credits the leader at each stop independently.

## dev186–189

- **Wormhole expeditions** open below 0.5 security. Fit a Core Probe Launcher I and Relic Analyzer I, train Astrometrics III and Exploration I, and leave cargo space for Sleeper Salvage. Astrometrics and Relic Analysis improve output. Each entrance has 36 shared units per half-hour. Claim before reset. The ship remains in its originating system.
- **Original blueprints** can be gifted permanently to another account at the same station. Select an owned recipe, choose the recipient and confirm. Research travels with the original. Finish or cancel jobs using it first. A recipient can hold one original per product at that station.
- **Group patrols** accept Offline Capacitor Transmitters I and II. The reserve starts at 30 units plus five per Energy Storage level. Transfers share the repair cooldown and qualify for victory credit. Allies store up to 20 charge. Each incoming hit uses up to ten units for 3% damage reduction per unit.
- **Regional history** compares the selected 30, 90 or 365 UTC days including today against the preceding equal period. Averages use traded volume. Both periods respect the NPC filter. Records begin at dev185, so early comparisons may cover partial periods.

## dev182–185

- **Sites** offers gas extraction below 0.5 security. Fit an Offline Gas Harvester I and train Mining. Each run lasts up to six ten-second cycles. Claim before the half-hour reset. Other pilots draw from the same cloud.
- **Industry** lets you gift an idle copy to another account docked at your station. Confirm the recipient and remaining runs. The recipient keeps the copy’s ME, TE and invention status. Originals stay with their owner.
- **Group patrols** show allied shield and armor. Fit remote shield boosters or armor repairers before launch. Shield Management and Hull Plating improve their respective repairs by 5% per level. Repairs share a five-second cooldown. Active pilots who restore missing HP qualify for victory rewards even without dealing damage. Patrol entry still requires a loaded weapon.
- **Trade → Regional prices → Trade history** shows the last 30 UTC days with recorded fills from dev185 onward. Each active day shows units, range and volume-weighted average before tax. Clear Include NPCs to isolate player order fills. Private gifts and barter are excluded.

## dev177–181
- **Drones** gives every active mining drone an asteroid selector. Each flight uses the target distance for its return time. Check the flight and unload nearby drones while distant ones finish. Securing ore collects only completed mining work.
- **Industry** supports 26 invention paths. Select a source recipe to see the upgrade, then use a station copy to review science requirements and decryptors. Existing purchases and original recipes remain available. Invented copies require Industry V and the two relevant sciences to manufacture.
- **Fleets** separates standard patrols from loss-enabled patrols. Every participant must explicitly accept ship loss for the selected plan. Defeat destroys the ship. Surviving participants who dealt damage receive their own bounty and NPC wreck.
- **Convoys** can visit up to five distinct connected stations. Enter units per carrier per stop and check the total before dispatch. Each pilot completes each arrival separately. The owner receives that stop’s share and the carrier starts the next leg with the remaining sealed cargo.
- **Trade → Regional prices** compares station bids and asks for the selected item. Choose a region, toggle NPC quotes, or sort by route length. Expand a station to inspect its route and quantities at every price level. The estimate includes gate travel only. Your orders are excluded. Travel to the station to trade.

## dev172–176
- **Drones** shows one payload per active drone. After mining finishes, secure ore for the return trip or collect it directly on arrival. Securing debits the shared rock. Unload one drone or the whole wing. The wing shares its flight timer.
- **Industry** lets you invent from a station copy of Capacitor Recharger, Damage Control or Mining Upgrade. Open the copy for the skill path and quote. Datacores and decryptors are on the NPC board. A completed attempt spends a source run, even on failure. Existing Tech II originals are retained. New Tech II production uses invention copies and requires Industry V and the two relevant sciences.
- **Fleets** offers group NPC patrols. Undock, prepare each ship, and consent to a common target. Attack independently. Remain active through victory and contribute damage to earn the bounty and mission progress. These patrols do not destroy ships.
- **Convoys** start with every member docked together. The leader selects station stock, units per carrier and one adjacent destination. Each member must consent. Dispatch launches all ships together and each pilot completes their own arrival. The leader receives goods at destination as each carrier arrives. If the destination stock limit is reached, the owner must make room before that delivery can complete.
- **Market** offers standing NPC matching as a separate opt-in. It includes matching at placement. Open remainders compete at the original station in price and time order, using current pilot prices and the shared daily quota. The running gateway checks every 30 seconds even when a pilot is signed out. While the host is stopped no trades execute. Matching resumes after restart. Cancel to recover remaining escrow. Recent standing fills appear in the order book.

## dev171
Dock and open **Industry**. Train Research I, select an owned original and choose **Copy original**. Each job produces one station-local copy with 1–100 runs and the original’s material and time efficiency. Cancelling an unfinished copy job refunds the fee. Deliver the job to add the copy to **Station blueprint copies**.

Manufacturing from a copy occupies its own slot. The original can run in parallel if a slot is available. Delivery consumes the chosen runs. Cancellation releases the copy and materials. The last run removes the exhausted copy.

## dev167–170
- **Drones** lets an undocked pilot send the active mining wing to a rock before starting a separate ship cycle. Travel plus extraction takes 20, 40 or 50 seconds. Check the flight and collect the ore before moving. Other pilots can deplete the rock before collection.
- **Industry** reserves inputs at installation. Manufacturing quotes display a scheduled start when slots or the original are busy. Cancel an unfinished job to recover its materials. Other reservations keep their dates.
- **Fleets** lets an undocked leader propose group mining. Everyone must consent with their current ship within 60 seconds. Fleet Command shortens the cycle by 2% per leader level. Each member collects or cancels separately.
- **Market** limit orders can include the station vendor at placement. Select the NPC checkbox to compare the current quote against player orders. Better prices execute first and players win ties. Remaining escrow stays on the player book. For ongoing matching, see dev176 above.

## dev166 shared-world status
The Station circuit links all five agent specializations. The shared game supports individual mining drone commands, three targetable rocks, hacking encounters, skill-based industry slots, batch delivery, ranked agents, sealed courier shipments, corporation rewards and a searchable NPC board.

| Area | Remaining parity work |
| --- | --- |
| Resources | Wormhole site variety and deeper resource chains |
| Industry | Further invention paths and batch scheduling |
| Missions | Additional mission variants, multi-stop agent courier missions, time bonuses and decline penalties |
| Economy | Receipt retention |
| Fleets | Multiple cargo lines per stop and carrier-specific loads |
| Qualification | Multi-session gateway load, physical mobile devices and 24-hour endurance testing |

Shared and isolated inventories remain separate. Preserve existing saves. Older release entries below describe their original versions.

## dev152–156
Shared pilots use offline capacity and gate travel formulas, mining laser multipliers and scan and ice timing. The fitting preview checks a proposed addition against the current ship. Coverage includes overweight refit rollback, fleet arrival snapshots, specialist mining restrictions and training during scans.



## dev149
Open a shared pilot to see the flight overview, wallet and hold gauges. Seven keyboard-accessible shortcuts open the Academy, library, queue, fitting, missions, industry and patrol panels. Ships without an ore hold show “Not fitted”. No new server calls or background jobs are required.

Windows 11 with Node 26.13.1 and headless Chromium exercised account registration, pilot creation, keyboard focus on all shortcuts, library filtering, prerequisite training and reloading. Desktop and narrow viewports were checked at 1366, 390 and 320 pixels. Physical mobile testing, 24-hour endurance, and full shared-world parity remain open. Earlier notes are historical.


## dev148
Shared pilots can filter 544 skills by effect, category and eligibility. Claim completed levels together in one SQLite transaction. Later levels retain their original dates. Search state stays with the current pilot and catalog rows are built on demand. No new timers.

Windows Node 26 and headless Chromium passed registration, pilot creation, prerequisite scheduling and reload. The Academy fit 1366, 390 and 320 CSS pixels without horizontal overflow. DOM checks verified filtering and queueing. Forced failure during the second promotion rolled back the batch. The dated dev146 checkpoint and its remaining parity work are retained below.


## dev147
Flight Academy includes three local specializations. Engineering II unlocks Neural Calibration (+2% training speed per level). Salvaging II unlocks Wreck Sorting (+1 circuit per NPC wreck in shared play, +3 percentage points of base salvage in isolated play). Exploration II unlocks Relic Analysis (400 ms shorter shared scans or +4 percentage points of base relic yield). Each caps at V. Projected training dates include earlier levels in the queue. No background polling or save conversion.

Windows Node 26 checks cover shared queues, failed promotion rollback, restart and replay. A DOM test against a live loopback gateway registered an account, created a shared pilot, scheduled both prerequisite levels and Calibration, then reloaded. Browser rendering and endurance remain unqualified. The dev146 notes below are historical. Insurance and active defensive modules remain open.


**Current migration authority: [goal.md](goal.md).** Dev135 adds per-ship fitting custody, station module purchases, shared timed skill progression, and skill-gated hull purchases. Dev136 adds a persistent training queue, fitted mining-yield bonuses and basic station refining. Dev137 adds finite shared belts, mining drone custody and basic ammunition manufacturing. Dev138 expands all 627 recipes, adds ME/TE research and packaged hull assembly. Dev139 adds a bounded station NPC vendor for 139 catalog items and immutable direct player offers with atomic settlement. Dev140 adds a shared corporation treasury, owner-only withdrawals, member deposits, sales taxes on completed market fills and NPC sales, audit and funded-disband protection. Dev141 adds normalized weapon magazines, station/cargo loads, catalog reloads and non-reward practice firing with consumable/reusable ammunition. Dev142 adds initial opt-in NPC patrols, persistent shield/armor/hull damage, atomic bounty and ammunition settlement, and station repair. Dev143 adds four existing level-one security/procurement agents, persistent offers, objectives, LP, standings and atomic taxed reward claims. Next: exploration, ice/gas and advanced resource extraction, remaining agent types and mission catalog, full tactical damage, defensive effects, ship loss, fleet combat, NPC order-book participation, advanced supply chains, independent drones and delegated corporation spending. Dev134 adds individual owned ships, local boarding, per-ship cargo and durable timed gate travel.  Dev133 adds normalized shared flight state, connected station-system travel, dock/undock, one owned hull with Corvette-to-Venture upgrade, cargo/ore holds, local ore mining and station-specific market custody. Advanced gameplay parity and a single pilot mode remain outstanding.

Dev132: SQLite-backed snapshots for full gameplay, backup generations, replay receipts and automatic price-time matching in shared economy. Retired four JSON-era tools and legacy launcher modes. All authoritative gameplay persistence is SQLite, but full gameplay snapshots remain serialized, not normalized relational state; modes remain economically separate. Next: shared navigation, ships/cargo, fitting, finite mining, refining, industry, skill progression and direct trading; shared fleets and combat, NPC liquidity and receipts retention; Windows/mobile/endurance qualification.

18/20 baseline gates implemented; two partial. Dev121 expands manual manufacturing logistics and commodity reference valuation. No market tier or save schema changes. Next: mining income and fleet operations, more fitting controls, then native Windows visual/accessibility, endurance, recovery, physical measurements and distribution-rights acceptance. No stable-release approval.

Dev123: direct fitting purchases through existing market transactions, explicit cargo transfer, bounded module pages, mobile layout and Operations ordering. Native browser and Windows qualification remain pending.

Dev124: isolated named pilot/account profiles, LAN access per profile and fitting QoL. Next: account selection in a browser lobby, optional persistent credential flow with secure transport, and true shared-world multiplayer only after an explicit architecture redesign; further gameplay and visual qualification.

Dev125: SQLite account lobby, single exposed port, three pilot slots, persistent credentials, session boundaries, read-only local administration, migration and bounded worker lifecycle implemented. Next: admin account recovery and moderation, HTTPS deployment, deeper shared-universe architecture, player trade/corporations/fleets and native Windows/phone qualification.


Dev126: key-free registration, password recovery, suspension/unsuspension, session revocation, safe pilot archive/restore, optional host-supplied HTTPS, gateway status counters. Next: qualify the gateway under actual Windows/phone load; authenticated health collection and worker-level metrics.

Dev127: shared social corporation registry and membership implemented in the central SQLite DB; one standard LAN-default launcher. Shared markets, trade, roles, wallets, fleets and combat were still planned at dev127.

Dev128: corporation owner/officer/member permissions, transfer, roster and bounded audit, open/closed recruitment; non-binding shared buy/sell notices with canonical station and catalog validation. Existing SQLite columns migrate in place. Notice postings are not orders or escrow. No live cross-pilot inventory or wallet mutations.

Dev129: authenticated owner/officer recruitment search, invitation acceptance/decline/revocation, owner-only pilot bans, and durable ban checks across archive/restore. Internal standalone custody ledger prototype uses SQLite transactions, exact integer arithmetic, location/asset balance keys and idempotent receipts. It is not initialized by the gateway and must not be treated as an active gameplay market or wallet.

Dev130: isolated shared-market order engine implements escrowed buy/sell orders, explicit partial/full fills, owner cancellation, station-filtered price-sorted books and idempotent receipts; 23 synthetic checks include transaction rollback after abrupt process exit. The account gateway remains disconnected from the engine. No real wallets or items migrate.

Dev131: live opt-in shared economy for newly created pilots. Separate SQLite wallet/station custody, starter assets, timed Veldspar mining, manual escrowed orders and two-account settlement in Jita. No migration or double-spending path into the isolated simulation; pilot mode is permanent. Full ship gameplay remains in isolated mode.

## Shared-world implementation sequence (remaining work)

1. Add authoritative shared navigation and station IDs, physical cargo, travel and docking; then extend the book to multiple stations and regional views.
2. Add price/time priority automatic matching, bounded history and receipt lifecycle, better order UX, then dual-confirmation direct station trading. Test competing fills, restart, disconnect and archival.
3. Implement shared ship ownership/fitting and real mining cycles, refining, manufacturing, NPC market liquidity and mission rewards through the SQLite transaction API. No isolated-save migration is required for the fresh-start development scope.
4. Add corporation treasury, role-based spending and taxation; integrate shared fleet membership and cooperative mining after location/ship authority exists.
5. Add authoritative combat tick ordering and qualify concurrent workers before enabling PvP. Keep independent full gameplay available until shared parity.
6. Qualify Windows/mobile, security, physical CPU/RAM/disk and endurance. Automatic HTTPS deployment, rate/retention tuning and GUI modernization remain open.

## Dev137 — shared resources and initial industry

- Each system has one finite shared 20,000-unit ore belt. All pilots draw from the same remaining quantity. Completed claims debit only available ore atomically, so competing miners may receive a partial or zero yield; no resources are reserved on cycle start or consumed on cancellation. A depleted belt respawns after 15 minutes, evaluated lazily without background writes. Capacity and cooldown are initial balancing defaults, not full isolated-game belt parity.
- Mining drones can be purchased at catalog prices, assigned from station stock to the active ship, and returned while docked. Per-ship bay volume, bandwidth, drone skill requirements and a maximum of five assigned drones are enforced. Assigned mining drones participate automatically and add catalog yield adjusted by Drones and Mining Drone Operation levels; no independent drone travel, HP, combat or recovery mechanics yet.
- Basic manufacturing: eight T1 ammunition recipes; station-local blueprint originals cost max(1,000 ISK, five times catalog item price). Up to five concurrent jobs per pilot, one outstanding job per original, 1–100 runs. Materials use the existing catalog recipe and Material Efficiency skill; duration uses Industry, Production Management, Research and Advanced Industry skill modifiers. Quote and install reserve inputs atomically. Cancel before completion to return materials, or deliver after the server timestamp for one output unit per run. Originals remain station-local; no research, invention, facility fees, advanced recipes, or full production parity yet. No new timers/polling or JSON saves.
- New tables: world_asteroid_belts, world_ship_mining_drones, world_industry_blueprints, world_industry_jobs, world_industry_reserved. Shared wallet, cargo and market authority unchanged. Run `node Shared-Resources-SelfTest.js` for the new direct SQLite tests.

Next: full mining/industry parity, NPC liquidity, direct trade, corporation finance, missions, exploration and combat. See goal.md for authoritative acceptance gates.

## Dev138 — expanded manufacturing, ME/TE research and packaged hulls

- The 822 manufacturing recipes include 364 non-hull products and 458 hull recipes mapped to their existing packaged hull inventory items. Original prices remain max(1,000 ISK, five times catalog price); each run produces one inventory unit. Recipe search and owned-original status are available in the lobby.
- Docked pilots can research station-local originals to ME 5 and TE 5. ME reduces base material requirements by 2% per level (rounded up per run, minimum one); TE reduces duration by 4% per level. Existing skill modifiers also apply. Research takes 60 seconds times target level, reduced by Research skill; uses a normal concurrent job slot and locks the original until delivery or cancellation. No research fees or skill gates in this initial shared implementation. Quotes bind research level, terms and duration; completed jobs must be delivered. Two new SQLite tables store researched levels and pending research job details.
- Hull manufacturing delivers a packaged inventory item rather than minting an owned ship. Packages can be sold on the shared market, transported when capacity permits, and consumed by docked assembly into an individual parked ship, subject to existing hull eligibility and 16-ship limit. Assembling never replaces the active ship. Replays cannot create extra ships. Reverse packaging, fitted ship sale and ship loss remain outstanding.
- All 822 recipes are catalog-available, not necessarily currently obtainable through gameplay: advanced input extraction, invention/copies, facilities, fees, multi-stage supply chains and balanced NPC liquidity are still outstanding. Research and production use elapsed server time with explicit delivery, no new timers/polling or JSON gameplay saves. Run `node Shared-Industry-SelfTest.js` for 15 new direct SQLite assertions.


## v0.3G-dev144
- Shared exploration: daily finite data/relic cache stocks per system, fitted launcher and analyzer plus a consumed cargo probe, ten-second timed operations, physical salvage delivery and persistent claim/cancel. No probe geometry or hacking minigame yet.
- Shared ice: eligible high-security systems, Blue Ice or Lonetrek White Glaze, 120 blocks/day, fitted ice equipment and Ice Harvesting skill, 60-second cycles and dedicated ore hold. Station ice refining uses catalog recipes and existing quote/fee logic.
- All operations persisted in SQLite with shared depletion, restart, claim replay, transaction rollback and conflict guards. Gas requires stationless wormhole navigation, still outstanding. No background timers or new dependencies.
- Tested on Linux Node 22.16.0: 9 new direct checks, all 12 inherited shared self-test suites (186 checks), 8 recovery checks, and 9 focused HTTP checks. Extended inherited HTTP regression was interrupted by execution timeout after passing its recorded checks; not counted as a complete suite. Synthetic equipment, skills and elapsed time used. Windows/mobile/endurance and complete feature parity outstanding.

## v0.3G-dev145 — shared fleet coordination and repackaging
- Shared pilots can create named fleets (up to eight members, 128 fleets globally), invite active shared pilots, accept/decline one-hour invitations, leave, remove members, transfer leadership or disband. Membership persists across restart; archived or suspended members are unavailable until restored and may be removed by the leader. A leader must transfer or disband before leaving a multi-member fleet. No fleet combat or shared loot yet.
- Leader proposes one connected station-system gate jump; proposal expires after 60 seconds. Each pilot explicitly consents to the exact proposal and active ship. Normal flight or mining actions and account suspension/archive revoke consent; any membership change cancels the plan. All members must be active, undocked, idle and co-located. The leader's execute action starts all individual ten-second journeys in a single SQLite transaction; a failed member action rolls back all. Arrival remains per pilot, with elapsed server time and existing cargo custody. Refresh to inspect roster and travel; no background polling or timers.
- Docked pilots may repackage a local inactive catalog hull only if it has no cargo, fitted modules, drones, damage or current/latest encounter/operation reference. A successful transaction deletes that assembled hull and credits exactly one matching packaged hull to station inventory. Starter Corvette has no package. Repair/unload/unfit first; latest encounter references deliberately block repackaging until superseded. Package can be sold and assembled by another pilot, with existing skill/ownership checks. Receipts prevent duplicate conversions.
- Run `node Shared-Fleets-SelfTest.js` and `node Shared-Repackage-SelfTest.js`. Shared fleet membership, invitations, plan and consent use five normalized SQLite tables. No new dependencies, JSON gameplay saves or hosted CI/CD. Shared tactical encounters, fleet combat and loot distribution, advanced travel, full ship loss and insurance remain outstanding; isolated gameplay stays available.

## v0.3G-dev146 — Loss-enabled patrols and wreck custody
- Standard patrols retain non-destructive defeat. The separate **Engage loss-enabled patrol (hull at risk)** action selects a persisted risk flag; existing patrols default to standard on schema upgrade. A nonlethal shot triggers turn-based retaliation as before. Lethal retaliation in loss-enabled mode permanently removes the owned hull, transfers all remaining cargo/ore, fitted modules, assigned mining drones and loaded ammunition to an owner-only wreck, and docks the pilot in a bare recovery Corvette at the same system's station. No free equipment or insurance payout. The consumed round stays consumed. The old ship UUID is recorded on the wreck; the latest patrol refers to the replacement ship to retain its cooldown. Other parked hulls and station holdings are untouched.
- Victory in a loss-enabled patrol creates a single NPC wreck with three Burned Logic Circuit components. Recover a selected stack or partial quantity while undocked in its system; current ship capacity and ownership enforced. Wrecks expire after 24 hours; expired or empty wrecks are cleaned on the next loss-enabled patrol start. At most 32 nonempty unexpired wrecks per pilot. No background processing. The full recovery of surviving equipment is a simplified development rule, not the final probabilistic loot-drop balance.
- New `world_wrecks` and `world_wreck_items` tables and `shared-wrecks.js`. Shot, damage, loss, wreck custody, recovery ship, bounty/mission effects and receipt share one SQLite transaction. Loot claim and receipt are atomic; replay returns the original result. No JSON saves, new dependencies or polling. Run `node Shared-Wrecks-SelfTest.js`.
- Insurance, salvage modules, public wreck access, loot drop balance, clone/pod recovery, capacitor/defensive modules, full tactical and cooperative combat, and full shared-world parity remain outstanding. Standard mode is not removed. Native Windows, browser/mobile UI, physical power-loss and endurance testing remain outstanding.
