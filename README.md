# EvE-Offline-IDLEL3S — v0.3G-dev274

## Multiplayer load check

Run `node Concurrent-Multiplayer-Load.js` to start an isolated local gateway, create temporary shared pilots, and send authenticated requests from 32 concurrent clients. The test deletes only its temporary profile directory when it exits. Results cover one local process and a short view and NPC trading workload. Use `LIVE-TEST.md` for the separate sustained server qualification.

## First flight

In a shared pilot's Command centre, open Career paths and achievements and track a career. For mining, use Find undock controls, undock and follow Survey belt. Start a cycle, claim the ore and dock. Move your ore to station stock, then open Trade to check the bid before selling. The Academy and Queue shortcuts let you train while working on the next title. Market pulse compares 7, 30 and 90 day material prices and shared ISK supply. See [the parity review](ROADMAP.md#shared-world-audit) for test coverage and limitations.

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

## dev157–166
Open **Missions** on a shared pilot to follow the Station circuit. Claim the five assignments in order. Earlier qualifying claims count. Other missions do not reset the circuit. Each stage pays its normal ISK, standing and loyalty points.

| Station | Assignment | How to complete it |
| --- | --- | --- |
| Jita | Security | Win five local patrols. |
| Perimeter | Procurement | Deliver 80 Scordite from station inventory. |
| New Caldari | Distribution | Accept with 25 m³ free, deliver the sealed shipment in the same ship and return for payment. |
| Urlen | Exploration | Claim six data or relic caches. Reveal connected nodes, use utility repairs and defeat each core. |
| Tama | Salvage | Fully loot six NPC wrecks from risk patrols. Ship loss is possible. |

**Drones** recalls and deploys individual mining drones between cycles. **Asteroid survey** selects one of three shared rocks. **Sites** opens the hacking grid after scanning. **Industry** uses one to thirteen slots based on skills. Existing jobs can finish above the new limit.

Use **Trade** for station NPC bids and asks. Vendor stock and demand are shared, prices reflect your skills, and quotas reset at UTC midnight. Check **Missions** while docked to spend corporation LP. Hull rewards arrive packaged and must be assembled locally.

## dev152–156
Dock and open **Fitting**. Select a module and choose **Preview fit** to check hull restrictions, CPU, power grid, cargo capacity and jump time without spending ISK. A training path appears for missing skills. The server checks the actual fit again at installation.

Shared pilots now get skill and module bonuses to cargo capacity, gate travel, ore mining, scanning and ice harvesting. Fleet members can arrive at different times. **Sites** lists the equipment, skills and probe stock for each activity. Mining still uses the shared 100-unit base and the shared world still has separate inventory from isolated play.

## dev151
Select a shared pilot and open **Ships**. Search by name or role, compare base cargo and ore holds, or tick **Qualified** to see the ships you can fly. Dock to buy a ship. The shipyard shows how much more ISK you need if funds are short.

Choose **View training path** on a locked ship or skill. Train the prerequisites from the top down. Scheduled levels count toward the plan. Claim completed training before buying a ship. **Clear filters** returns to the full skill library.

## dev149
Open a shared pilot to see the flight overview, wallet and hold gauges. Seven keyboard-accessible shortcuts open the Academy, library, queue, fitting, missions, industry and patrol panels. Ships without an ore hold show “Not fitted”. No new server calls or background jobs are required.

Windows 11 with Node 26.13.1 and headless Chromium exercised account registration, pilot creation, keyboard focus on all shortcuts, library filtering, prerequisite training and reloading. Desktop and narrow viewports were checked at 1366, 390 and 320 pixels. Physical mobile testing, 24-hour endurance, and full shared-world parity remain open. Earlier notes are historical.


## dev148
Shared pilots can filter 544 skills by effect, category and eligibility. Claim completed levels together in one SQLite transaction. Later levels retain their original dates. Search state stays with the current pilot and catalog rows are built on demand. No new timers.

Windows Node 26 and headless Chromium passed registration, pilot creation, prerequisite scheduling and reload. The Academy fit 1366, 390 and 320 CSS pixels without horizontal overflow. DOM checks verified filtering and queueing. Forced failure during the second promotion rolled back the batch. The dated dev146 checkpoint and its remaining parity work are retained below.


## dev147
Flight Academy includes three local specializations. Engineering II unlocks Neural Calibration (+2% training speed per level). Salvaging II unlocks Wreck Sorting (+1 circuit per NPC wreck in shared play, +3 percentage points of base salvage in isolated play). Exploration II unlocks Relic Analysis (400 ms shorter shared scans or +4 percentage points of base relic yield). Each caps at V. Projected training dates include earlier levels in the queue. No background polling or save conversion.

Windows Node 26 checks cover shared queues, failed promotion rollback, restart and replay. A DOM test against a live loopback gateway registered an account, created a shared pilot, scheduled both prerequisite levels and Calibration, then reloaded. Browser rendering and endurance remain unqualified. The dev146 notes below are historical. Insurance and active defensive modules remain open.


Windows-native, offline and private-LAN EVE-inspired fan project. Copyright 2026 [Level 3 Solutions](https://www.facebook.com/profile.php?id=61590414167510). EVE artwork and related intellectual property belong to CCP Games.

## Dev145: shared fleets and safe ship repackaging

Double-click **Start-EvE-Idle.cmd** for private LAN account hosting on port 8787 (or configured PORT). Use `--local` for loopback-only accounts. Legacy JSON launch and import modes have been retired for the fresh-start release. LAN mode requires a private IPv4 interface; use local mode if unavailable. Allow Windows Firewall private networks only. No port forwarding.

In the lobby, open **Shared corporations** to create or join a persistent open-membership corporation with one of your pilots. Membership is shared across accounts, one corporation per pilot, up to 32 members per corporation; archived pilots retain membership. Owners may disband only after other members leave and the treasury is empty, with exact ticker confirmation. Owners can transfer leadership (exact ticker confirmation), promote/demote officers, remove members and close/reopen recruitment. Officers can remove ordinary members only. Owners and officers can search for unaffiliated active pilots by name and send or revoke 24-hour invitations (32 pending per corporation). Invited pilots may accept even when recruitment is closed or decline. Owners can ban current members (removes membership immediately) and unban them; bans are per pilot UUID and survive archive/restore, with a maximum of 128 per corporation. Officers cannot ban or unban. No account usernames are exposed by recruitment search. Active corporation members can see their roster and the latest 20 audit entries (100 retained per corporation). Archived members remain on rosters. Corporation membership now integrates with shared-mode wallets through treasury deposits, owner withdrawals and configurable sales taxation. NPC corporations, isolated-mode wallets and combat remain separate.

## Shared economy — experimental playable mode

Create a **new** pilot and select **Shared economy (experimental)** in the lobby. Starts docked at Jita with a Corvette, 100,000 ISK and 100 Veldspar. Open **Shared universe — flight and market**. Undock, initiate a ten-second jump along catalog gate links between station systems, refresh the travel status and complete arrival, then dock to load or unload physical cargo or trade. Open Owned ships to buy an eligible hull at the catalog price and board a ship parked at the current station. Each pilot may own 16 ships; cargo remains attached to its individual hull. The starter ship is retained. The Venture has a 5,000 m³ dedicated ore hold in addition to 700 m³ cargo. Start a 60-second mining cycle while undocked; claim the quoted local system ore yield (100 base units plus equipped and trained yield bonuses) into the appropriate hold, dock and unload for trading. Cancel a pending cycle before travel. Matching, escrow, cancellation and receipts remain transactional. Station stocks and orders stay at their original locations. Open Ship fitting to purchase a catalog module at its listed price into local station inventory, fit it to the active docked ship, or unfit it back to station stock. Slots, CPU, grid, hull and skill restrictions use the existing game fitting rules. Skill training uses persistent server timestamps; choose one eligible skill and queue up to ten additional levels, refresh and claim completed levels in order, or cancel the active task and clear the queue. Training unlocks eligible hulls and improves fitting CPU/grid budgets. Basic mining yield bonuses and station ore refining use canonical recipes and a catalog-reference service fee. Dev137 adds a finite 20,000-unit belt per system with a 15-minute depletion cooldown and per-ship mining drone custody. Dev138 exposes 627 catalog recipes, ME/TE research and packaged hull manufacturing and assembly. Dev141 adds shared weapon magazines, station and cargo ammunition loading, elapsed reload/cooldown and non-reward practice firing. Dev142 adds opt-in per-pilot NPC patrol combat with persistent damage and bounties. Dev143 adds four level-one shared agents, security and ore procurement missions, loyalty points, basic standings and corporation mission-reward tax. Dev144 adds initial exploration and ice; dev145 adds consent-bound fleets and clean parked-ship repackaging. Other module activation/effects, combat drone flights, advanced travel, fleet/PvP combat and full manufacturing parity are not yet shared. See [goal.md](goal.md) for full migration acceptance gates.

Choose **Isolated full gameplay** for the existing complete offline flight simulation. The two modes never exchange money or inventory. All pilots may use the shared social corporation directory and non-binding trade board. `node Shared-Market-SelfTest.js` still tests the underlying isolated market engine with synthetic data. See [SHARED-ECONOMY.md](SHARED-ECONOMY.md).

## Shared weapon magazines (dev141)

Fit a compatible weapon using Ship fitting, obtain ammunition through the existing station stock, market or manufacturing paths, and open **Weapon magazines**. The original weapon runtime defines 82 catalog-compatible weapons and 76 ammunition types, with family/size/subtype and magazine capacity checks. Load from station while docked, or from physical ship cargo while docked or undocked. A load reserves ammunition immediately and completes after the catalog reload interval. Refresh to see readiness. Unload to station only while docked after reload/cooldown; loaded weapons cannot be unfitted. Undock to practice-fire one shot against a non-reward abstract target; ordinary ammunition is consumed, reusable crystals are retained, and a five-second practice cooldown applies. This is not NPC combat, PvP or a tactical damage simulation. No new polling or timers. Run `node Shared-Weapons-SelfTest.js` for focused tests.

## Corporation treasury (shared economy)

Open **Corporation treasury** in the shared universe interface after joining a corporation. All active shared members can deposit whole ISK and view the balance and latest 30 finance audit records. Only the current owner can withdraw or set a sales tax from 0–20% (0.01% increments). Default zero. The tax applies per completed player-market fill (automatic or manual) and NPC sale to the seller's current corporation, rounded down to whole ISK. Dev143 additionally taxes claimed gross agent mission rewards at the same current corporation rate. Patrol bounties, deposits, refunds, purchases and direct trades are exempt. Isolated pilots have no access to these shared assets. Empty the treasury before disbanding; if the owner is an isolated or archived pilot, restore or transfer leadership to an active shared pilot before withdrawing. Finance audit records are retained; retention and delegated spending remain planned. Run `node Shared-Treasury-SelfTest.js` for synthetic transaction tests.

## Station NPC supply and direct player trade

Choose a manufacturing input or ordinary ore in the shared market item field and refresh. Open **Station NPC supply & direct trade**. The NPC vendor supports 139 catalog items (including minerals), excluding packaged hulls. Whole-ISK NPC sell price is ceil(150% of catalog reference); purchase price is max(1, floor(50%)). Each item at each station has independent daily purchase and sale quotas of min(10,000, max(1, floor(2,500,000 / NPC sell price))) units, reset at UTC midnight. Quotas are shared across pilots and applied lazily. This is a bounded explicit material source/ISK sink and material sink/ISK source, not an NPC order-book maker; existing vendor paths are unchanged. It is not a complete balanced NPC economy.

Select another account's docked shared pilot at the same station, enter one offered asset and one requested asset (catalog inventory or ISK), confirm the immutable offer, and let the recipient accept or decline. Offers expire after one hour; no assets are reserved before acceptance. At settlement both parties must still be active, docked at the same station and have all stated assets. One atomic SQLite transaction transfers both legs and writes the receipt. No cross-mode trades, same-account trades, ship-in-space transfers or gifts. Eight outgoing and 32 incoming pending offers per pilot; 1,024 per server. Refresh manually to see new offers. Run `node Shared-Commerce-SelfTest.js` for the new self-tests.

## Shared trade notice board

Open the board in the lobby to post buy/sell interest for a catalog item at a known station system; filter by item, system or region. Each pilot can post up to eight distinct notices, 256 per host; quantity 1–1,000,000 and indicative unit price 1–1,000,000,000 whole ISK. Notices expire after 24 hours, are hidden for archived pilots and suspended accounts, and can be cancelled only by their owner. Expired rows are removed on subsequent valid notice mutations. A restored pilot's unexpired notices become visible again. **These are non-binding advertisements only**: no matching, reservation, custody or wallet debit/credit; no ownership or location verification. No new polling, timers or routine game save writes. The gateway lazily loads the existing game catalog to validate and populate the board.

## Single-port account lobby

- Local: `Start-EvE-Idle.cmd --local`. Private LAN: `Start-EvE-Idle.cmd`. Use Node.js 22.13+ with built-in `node:sqlite` (tested on 22.16); no npm install required. Default address `http://127.0.0.1:8787/lobby`. Phone players use the LAN URL printed by the host. Everyone uses the same external port.
- Register directly from the browser with your own username and password (no invitation or registration key). Create up to three pilots, pick a slot, and switch using Pilot lobby. Account and pilot metadata and salted scrypt password hashes live in `data/profiles.sqlite`. Sessions are temporary, same-origin protected, and revoked on restart or password change. Registration retains the 128-account cap, the existing per-IP authentication-attempt limit (eight per minute) and four concurrent password hashes. The separate console administration key is required for host-only status, password recovery and account suspension; it is never required for signup.
- Isolated pilots have independent SQLite state snapshots and backup generations in `data/sqlite-pilots/<UUID>/pilot.sqlite`. The gateway starts one private loopback worker per active pilot, default maximum eight (set `EVE_IDLE_MAX_WORKERS` 1–32 before launching). Workers save and stop after five minutes without requests (sweep every 30 seconds). All clients connect to the one gateway port; private ephemeral worker ports are not exposed to LAN. Inactive pilots advance under existing offline catch-up rules. Shared-economy pilots have exclusively SQLite custody and no simulation worker; they use live station markets and basic shared flight. Advanced flight gameplay and combat remain isolated.
- HTTP is unencrypted by default. Optional HTTPS on the same gateway port: configure `EVE_IDLE_TLS_CERT` and `EVE_IDLE_TLS_KEY` with host-provided PEM certificate and private key paths before launch. The certificate must cover the address clients use and be trusted by their browsers. HTTPS adds Secure session cookies. No public port forwarding. Back up the entire data directory with all processes stopped (including SQLite sidecars if present). Keep the OS user data directory private.
- Browser-local themes (Default, Midnight, Contrast), collapsible mining intelligence and disclosure state retention; critical operation controls remain visible. Existing fitting favourites, direct purchases and restock tools retained. See [START-HERE.md](START-HERE.md).

- Archive a pilot by typing its exact name in the lobby. A running pilot must save and stop first; retry after the status message. Archiving frees its slot without deleting its save or backups. Restore to an empty slot from Archived pilots; at most 30 archived pilots per account. The host can reset passwords and suspend/unsuspend accounts from loopback using the administration key. A reset or suspension revokes sessions; suspension stops the account’s workers. Existing SQLite databases gain the new tables/column at startup. Back up the data directory before upgrading; do not downgrade the database without restoring a dev125 backup.

## Start playing

- Install Node.js 22.13 or newer; no npm installation, Docker or hosted CI/CD is required.
- Extract the complete build into a fresh writable folder. Optional artwork: run `Import-All-Art.cmd` before starting; the game also works offline with placeholders.
- Launch `Start-EvE-Idle.cmd` and open the loopback address printed in the console. See [START-HERE.md](START-HERE.md) for first-flight instructions, safe upgrades and recovery.
- Verify the package with `node Release-Integrity.js`. Run `node Release-Qualify.js --out-dir release-evidence-dev132` after launching `node server.js` for optional standalone loopback 24-hour qualification.

## Dev120 gameplay interface

- Open **Personal assets** from the Economy navigation group or search for “remote stock” with Alt+K. Search across stations, ship holds and recovery storage; sort, paginate, or hand a destination to Navigation without starting travel.
- Open **Overview** for a context-sensitive operations checklist. All suggestions are read-only; existing commands remain authoritative.
- The dev119 package audit remains available with `node Release-Audit.js`.

## Dev121 industry and asset intelligence

- Preview a local manufacturing batch to see shortages, remote station coverage and remaining unsourced inputs. Find station stock opens the existing asset workspace without moving anything.
- Personal assets now includes a current-system NPC best-bid reference, price coverage and value sorting. This is not a liquidation quote: no depth, taxes or transport included.
- Refreshed card hierarchy, asset table readability and responsive planner. No new timers, dependencies or save changes.

## Dev123 fitting and operations

- Fitting now offers local module, drone, ammunition, charge and probe purchases. Buy into station stock, use Load 1 to move equipment into cargo, then fit or deploy explicitly. The advanced market confirms the authoritative quote; legacy prices are estimates until the server processes the purchase. Trade I and docking are required.
- The module library renders 24 entries per page, with existing filters, explicit availability and stock counts. Comparison results are near the active rack; an explicit successful preview focuses the result.
- Normal Operations appear before inactive Abyssals; active Abyssal controls retain priority. No new timers, server polling, save schema or routine disk writes.

## Current documentation

- [CHANGELOG.md](CHANGELOG.md) — full historical patch notes.
- [ROADMAP.md](ROADMAP.md) and [V1-RELEASE-TRACKER.md](V1-RELEASE-TRACKER.md) — current development status.
- [LIVE-TEST.md](LIVE-TEST.md) and [RELEASE-QUALIFICATION.md](RELEASE-QUALIFICATION.md) — current acceptance requirements and evidence scope.
- [ARTWORK-v03g23.md](ARTWORK-v03g23.md) — artwork commands and current catalog coverage.

Dev119 adds a read-only package audit for obsolete or unexpected files. Run `node Release-Audit.js` to check the active distribution. It never deletes anything; unknown paths require manual review. Historical versioned documents and the former README are preserved in the dev117 archive and Git history. Gameplay, assets, optional importers and recovery tools remain intact. Do not commit pilot saves, downloaded artwork, local configuration, diagnostics, telemetry or build archives.

18/20 baseline acceptance gates implemented (90% by gate count); two partial. Actual Windows endurance, artwork, visual/accessibility, physical disk and recovery checks and distribution-rights review remain required. This is not stable v1.0.


## SQLite-only gameplay persistence

All authoritative server-side gameplay saves now reside in SQLite: accounts, corporations, shared custody and orders in `data/profiles.sqlite`; isolated full-game pilot snapshots and replay receipts in `data/sqlite-pilots/<UUID>/pilot.sqlite`. Each isolated snapshot uses a checksummed serialized state payload in a database row; it is not a separate JSON save file. WAL and FULL synchronous commits protect each snapshot and its backup slots. Routine isolated saves remain at least 60 seconds apart (default 60 seconds), with startup and shutdown saves; acknowledged actions since the last durable snapshot can still be lost in an abrupt interruption. Shared economy mutations commit immediately. Offline backup: stop every server and copy the complete data directory, including any SQLite sidecars; snapshot slots are not an independent backup of a damaged database file. Static JSON catalogs, local browser settings, transient lock metadata and diagnostic exports are not authoritative server saves. `node server.js` is retained for standalone loopback development and qualification only; the standard launcher starts the account gateway. No JSON migration is provided because this release assumes no existing saves. Never overwrite an older save installation.

Run `node Release-Recovery.js`, `node Shared-Market-SelfTest.js`, and `node Shared-Matching-SelfTest.js` for isolated recovery, market and automatic matching tests. Full flight, fitting, industry and combat remain playable in isolated SQLite mode; integration into the shared universe is not complete.

## Dev137 — shared resources and initial industry

- Each system has one finite shared 20,000-unit ore belt. All pilots draw from the same remaining quantity. Completed claims debit only available ore atomically, so competing miners may receive a partial or zero yield; no resources are reserved on cycle start or consumed on cancellation. A depleted belt respawns after 15 minutes, evaluated lazily without background writes. Capacity and cooldown are initial balancing defaults, not full isolated-game belt parity.
- Mining drones can be purchased at catalog prices, assigned from station stock to the active ship, and returned while docked. Per-ship bay volume, bandwidth, drone skill requirements and a maximum of five assigned drones are enforced. Assigned mining drones participate automatically and add catalog yield adjusted by Drones and Mining Drone Operation levels; no independent drone travel, HP, combat or recovery mechanics yet.
- Basic manufacturing: eight T1 ammunition recipes; station-local blueprint originals cost max(1,000 ISK, five times catalog item price). Up to five concurrent jobs per pilot, one outstanding job per original, 1–100 runs. Materials use the existing catalog recipe and Material Efficiency skill; duration uses Industry, Production Management, Research and Advanced Industry skill modifiers. Quote and install reserve inputs atomically. Cancel before completion to return materials, or deliver after the server timestamp for one output unit per run. Originals remain station-local; no research, invention, facility fees, advanced recipes, or full production parity yet. No new timers/polling or JSON saves.
- New tables: world_asteroid_belts, world_ship_mining_drones, world_industry_blueprints, world_industry_jobs, world_industry_reserved. Shared wallet, cargo and market authority unchanged. Run `node Shared-Resources-SelfTest.js` for the new direct SQLite tests.

## Dev138 — expanded manufacturing, ME/TE research and packaged hulls

- The 822 manufacturing recipes include 364 non-hull products and 458 hull recipes mapped to their existing packaged hull inventory items. Original prices remain max(1,000 ISK, five times catalog price); each run produces one inventory unit. Recipe search and owned-original status are available in the lobby.
- Docked pilots can research station-local originals to ME 5 and TE 5. ME reduces base material requirements by 2% per level (rounded up per run, minimum one); TE reduces duration by 4% per level. Existing skill modifiers also apply. Research takes 60 seconds times target level, reduced by Research skill; uses a normal concurrent job slot and locks the original until delivery or cancellation. No research fees or skill gates in this initial shared implementation. Quotes bind research level, terms and duration; completed jobs must be delivered. Two new SQLite tables store researched levels and pending research job details.
- Hull manufacturing delivers a packaged inventory item rather than minting an owned ship. Packages can be sold on the shared market, transported when capacity permits, and consumed by docked assembly into an individual parked ship, subject to existing hull eligibility and 16-ship limit. Assembling never replaces the active ship. Replays cannot create extra ships. Reverse packaging, fitted ship sale and ship loss remain outstanding.
- All 822 recipes are catalog-available, not necessarily currently obtainable through gameplay: advanced input extraction, invention/copies, facilities, fees, multi-stage supply chains and balanced NPC liquidity are still outstanding. Research and production use elapsed server time with explicit delivery, no new timers/polling or JSON gameplay saves. Run `node Shared-Industry-SelfTest.js` for 15 new direct SQLite assertions.

## Dev142 shared NPC patrols

For a shared-mode pilot, fit a compatible weapon, load ammunition, wait for reload, undock and open **NPC patrol**. Engage an opt-in tier-one patrol in a system with a canonical faction patrol. Click **Fire at patrol** in Weapon magazines; each accepted shot consumes ordinary ammunition, retains reusable crystals and uses the existing five-second cooldown. Damage is calculated server-side from hull DPS, fitted weapon modifier, ammunition damage/profile and canonical NPC faction resistance. This is an initial turn-based balance, not the full tactical damage model. An NPC retaliates after each nonlethal shot, consuming shields, then armor, then hull. Defeat leaves one hull HP and ends the encounter; no ship destruction yet. There is no offline damage or background combat loop. Victory awards the canonical tier-one bounty once (currently 180 ISK), with a two-minute per-pilot patrol cooldown after victory, defeat or voluntary retreat. Bounties are not yet corporation-taxed. During combat, docking, jumping, practice firing and mining are blocked; cargo reload is allowed. Retreat before docking. Dock to repair all damage at one ISK per missing HP, with explicit price validation. Damage is tied to the physical ship; encounters are private to the pilot, not cooperative contested sites. NPC loot, salvage, active defenses, capacitor, targeting, ship loss, advanced mission content and fleets are still outstanding.

`world_ship_damage` and `world_npc_patrols` store persistent authoritative state; each shot, magazine debit, damage or bounty and receipt commit in one transaction. `node Shared-Combat-SelfTest.js` tests synthetic combat, rollback, restart, replay and repairs.

## Dev143 shared agents and missions

Open **Agents and missions** inside the shared-universe lobby while docked. Four existing level-one agents are supported: Jita and Nourvukaiken security agents; Perimeter and Frontier mining-procurement agents. Request an offer, then explicitly accept or decline. Offers and accepted missions each expire after 24 hours; return to the issuing station to claim, abandon or close an expired mission. Only one current offer or mission per pilot. Terminal missions impose a 60-second same-agent cooldown. A security mission requires five successful local NPC patrol victories; retreat and defeat do not count, and a replayed shot cannot increment progress again. A procurement mission consumes 80 units of the issuing system's ore from station inventory (purchased ore is valid). Gross mission rewards use the existing base agent rates: 5,000 ISK security, 2,500 ISK procurement, 25 NPC corporation LP and +0.10 agent standing per completion, capped at 10.00. Current corporation tax applies to gross mission ISK only; ordinary patrol bounties are still untaxed. All reward, LP, standing, tax audit, mission state and receipt writes commit together. Mission expiry is evaluated on demand; no new background writes or polling. This is an initial agent subset, not the complete mission catalog: higher levels, distribution, exploration, salvage, richer standings/LP store and mission-specific encounters remain outstanding. Run `node Shared-Missions-SelfTest.js` for synthetic end-to-end checks.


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
