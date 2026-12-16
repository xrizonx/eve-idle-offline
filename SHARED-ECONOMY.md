# Shared economy — dev294

## Dev294 autonomous mining sorties

Mining-wing launches accept 1–20 consecutive extraction cycles. The selected asteroid targets, cycle count and return schedule persist in SQLite; drones stay at the site for ten seconds per cycle between travel legs, then return with the combined ore. Cargo capacity and shared asteroid stock remain enforced, and each drone accumulates wear for every cycle before damage/destruction is settled with its secured payload. Receipt replay cannot alter or duplicate the queued cycle count. A chained queue of separate future sorties remains open.

## Dev293 mining-drone durability

Each installed mining drone has its own persisted hit points. A completed return causes wear based on its outbound travel distance; each Drone Durability level reduces wear by 8%, with at least one HP lost per trip. The operation records wear or destruction in the secured payload row, and the payload remains collectible even if its drone is destroyed on return. Damaged mining drones contribute to the dock repair quote and are restored with the other ship and combat-drone repairs. Existing grouped drone inventories are backfilled into individual full-health records on startup.

## Dev292 hull starter fittings

Each published hull receives a deterministic role-aware starter fitting assembled from catalog modules and validated against that hull's slot, CPU, power-grid and weapon-size restrictions using the complete skill ceiling. The shipyard lists the modules, estimates only items absent from local station stock, and shows a training-plan link for any missing hull or module skill. `fit-bundle-quote` binds the hull, station, selected modules, local stock, skill levels and prices. `buy-loadout` checks the quote again and debits ISK plus credits all missing modules in one receipt transaction; it does not fit modules onto a ship automatically.

## Dev291 skill-library purchases and training rate

The skill library links all 38 skills with catalog skillbook assets to a one-click station purchase. The panel fetches the live NPC board quote at the selected station, then settles through the standard `npc-buy` transaction, so price changes, stock limits, wallet balance and receipt replay are validated by the server. Purchased books enter station inventory. Skills without a matching catalog book show no purchase control. Training cards and the active training strip show the per-skill SP/s calculated from the shared training formula and current training modifiers.

## Dev290 per-slot automatic weapon reload

Weapon magazines can independently enable automatic reload from their ship's cargo hold. After a non-reusable magazine's last round is consumed, the same combat transaction loads up to one magazine from physically owned cargo, debits that cargo, and records the normal reload and cooldown timestamps. Reusable crystals are not consumed and therefore do not trigger reload. No ammo is created and station stock is never used while undocked. The setting, magazine, cargo debit, and action receipt persist across restart and replay. The Weapons panel exposes the per-slot toggle.

## Dev289 hull-specific mining throughput

Shared mining now starts from the selected hull’s catalog yield, scaled relative to the starter Corvette so that the Corvette retains its 100-unit shared-cycle baseline. Mining skills, hull role modifiers, fitted yield modules, career bonuses and mining drones apply after that base. The quoted cycle quantity stays locked through completion and restart. A catalog-wide self-test checks the baseline for every published hull; full comparison of trained/module combinations against isolated simulation remains open.

## Dev287 daily shared exploration conditions

Each system exposes one signal condition derived from the system and current UTC day, so pilots in the same system see the same condition. Clear Signal Window improves scan strength by 15%, Ionized Field reduces it by 20%, and Relic Echo improves relic scan strength by 25%. Conditions rotate daily without background jobs or writes; scan confidence applies the condition multiplier server-side. Conditions are informational and operational effects only; they do not alter market or resource stock.

## Dev286 multi-range shared exploration

Data and relic signatures support 32, 16, 8, 4, 2 and 1 AU probe scans. Scan confidence accounts for scan strength, deviation, range and signal difficulty; narrower ranges improve both confidence and estimate precision. Each operation retains its best radius and confidence so a later broad scan cannot undo tighter convergence. The actual target coordinates remain private to the server. Probe custody and scan progress continue to persist through the shared SQLite transaction and receipt flow.

## Long-term economy pulse

The authenticated economy-pulse action returns 7, 30 and 90 day matched price indexes for player and NPC trades. Each window compares its latest period with the preceding equal-length period. A material counts when the same station has volume in both windows. Station volume-weighted price ratios are averaged geometrically by material, then across materials. Fewer than three matched materials gives a null index. The five tracked materials are Veldspar, Scordite, Tritanium, Pyerite and Mexallon.

Shared ISK supply sums every ISK balance in the shared ledger, including escrow and corporation accounts. A daily supply snapshot is taken on the first shared market quote or economy-pulse query of an active UTC day. The view reports change against the most recent sample at least 30 or 90 days old and the last 90 sampled days. Dormant days have no sample. Daily flows separately record NPC market ISK issued and removed, patrol bounties, and gross mission rewards before corporation tax. Other issuance and removal categories remain unclassified in the flow breakdown, though their balances are included in the supply total.

When measured supply has grown more than 10% against the 30 day snapshot, NPC payouts for player sales fall by 0.5 percentage points per additional percentage point of growth, up to 15 points. This is a bounded balancing response with integer ISK quotes. NPC purchase prices, player orders, mission and boss awards, taxes and corporation transfers are unaffected. The change is shown in the NPC bid quote. Price indexes are sensitive to sparse or coordinated trading, and the control only observes one world supply measure. Review trends and transaction volume over time before changing thresholds.

After NPC purchases reach 75% of local refined mineral quota, the bid discount increases from 5 to 13 percentage points. The first tranche, raw ore, hub prices, taxes and player trades are unchanged. Integer rounding can leave low-value bids unchanged.

## Shared exploration discoveries

Recovering a completed data or relic scan publishes one independent, single-use cache signature for that class. Each system supports up to three discoveries of each class per UTC day. Every pilot in the system can see the signatures and discoverer, and each cache has its own atomic claim state. Pilots may save up to 50 named bookmarks; bookmarks persist across daily turnover and restart. A pilot can remove only their own bookmark. Dev279 signatures and bookmarks migrate forward.

Data/relic scans support **spread**, **pinpoint** and **wide** formations. Pinpoint raises estimated strength and lowers deviation while taking longer; wide reduces strength and elapsed time with less precision; spread is the baseline. Astrometrics, Astrometric Rangefinding, Astrometric Pinpointing and fitted scan modules affect estimates. The selected terms persist with the pending scan and published signature. Dev286 adds selectable scan ranges and confidence convergence.

While a data/relic scan is pending, pilots can move the saved formation center within ±20 scan units in quarter-unit steps. Coordinates persist and movement requests are replay-safe. Each scan computes progress from target distance, formation strength, deviation and the current signal condition. Closer positions resolve more signal; the estimate radius shrinks as progress advances and retains the best radius across range changes. The target coordinates are never returned to clients, and probes can only be recovered at 100% resolution.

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

## dev166
Shared belts preserve a 20,000-unit total split into 4,500, 6,500 and 9,000 units. Older saves allocate remaining stock nearest first. Individual mining drones can stand by between cycles. New scans use server-side move history and masked nodes. Pre-upgrade scans retain their original claim terms.

Industry, mission, courier, loyalty and trading actions use the shared flight transaction and receipt boundary. The NPC vendor remains separate from the player order book. Level-one through level-five missions use station-specific objectives and effective standings. The Station circuit reads ordered claims and never duplicates payouts.

## dev149
Open a shared pilot to see the flight overview, wallet and hold gauges. Seven keyboard-accessible shortcuts open the Academy, library, queue, fitting, missions, industry and patrol panels. Ships without an ore hold show “Not fitted”. No new server calls or background jobs are required.

Windows 11 with Node 26.13.1 and headless Chromium exercised account registration, pilot creation, keyboard focus on all shortcuts, library filtering, prerequisite training and reloading. Desktop and narrow viewports were checked at 1366, 390 and 320 pixels. Physical mobile testing, 24-hour endurance, and full shared-world parity remain open. Earlier notes are historical.


## dev148
Shared pilots can filter 544 skills by effect, category and eligibility. Claim completed levels together in one SQLite transaction. Later levels retain their original dates. Search state stays with the current pilot and catalog rows are built on demand. No new timers.

Windows Node 26 and headless Chromium passed registration, pilot creation, prerequisite scheduling and reload. The Academy fit 1366, 390 and 320 CSS pixels without horizontal overflow. DOM checks verified filtering and queueing. Forced failure during the second promotion rolled back the batch. The dated dev146 checkpoint and its remaining parity work are retained below.


## dev147
Flight Academy includes three local specializations. Engineering II unlocks Neural Calibration (+2% training speed per level). Salvaging II unlocks Wreck Sorting (+1 circuit per NPC wreck in shared play, +3 percentage points of base salvage in isolated play). Exploration II unlocks Relic Analysis (400 ms shorter shared scans or +4 percentage points of base relic yield). Each caps at V. Projected training dates include earlier levels in the queue. No background polling or save conversion.

Windows Node 26 checks cover shared queues, failed promotion rollback, restart and replay. A DOM test against a live loopback gateway registered an account, created a shared pilot, scheduled both prerequisite levels and Calibration, then reloaded. Browser rendering and endurance remain unqualified. The dev146 notes below are historical. Insurance and active defensive modules remain open.


New pilots may choose an exclusive shared mode. SQLite is sole authority for shared assets; no separate wallet, save import, mode switch or flight worker. Pilot creation, initial custody and starter grant commit in one transaction. The gateway exposes authenticated account/economy operations on the existing single port, with pilot UUID ownership and same-origin validation. All pilots start docked at Jita in a Corvette with 100,000 ISK and 100 Veldspar. `world_flight_pilots`, `world_owned_ships` and `world_ship_cargo` persist active hull, docking, travel, ship location and physical inventory; the ledger remains sole authority for station stock and wallets. Docked players can transfer stock, trade, or buy eligible hulls based on trained skills (including Venture at 45,000 ISK), up to 16 per pilot. Board an owned hull only while docked at its parked station; cargo remains with the ship. Undocked players can initiate ten-second jumps along catalog-connected station systems, then explicitly complete arrival after server time has elapsed, or start a 60-second cycle for local ore (100 base units plus mining equipment and skill bonuses). Claims enter cargo or the dedicated ore hold; a pending cycle blocks travel/docking until claimed or cancelled. Transfers validate catalog volume and available hold space and commit with scoped replay receipts. No continuous flight or mining job, no automatic claim. Travel persists across restart; actions including mining and docking are blocked until arrival. Dev133 single-hull experimental tables upgrade transactionally to per-ship custody, preserving balances and cargo.

Buy and sell orders reserve real shared custody; compatible orders match automatically at the older resting order price, then explicit fills settle any remaining orders atomically and cancellation releases remaining escrow. Prices are whole ISK. Request IDs are scoped by pilot and hashed; repeated identical requests replay receipts and conflicting requests fail. Market, mining and flight receipt namespaces cannot be reused for another action. Orders belonging to archived or suspended pilots are unavailable until the pilot/account returns. They are not deleted; cancellation remains available after restoration. Limits: 16 open orders per pilot, 1,024 server-wide, 1–1,000,000 units, 1–1,000,000,000 ISK/unit. Book displays up to 48 orders for one item; own open orders up to 16. Closed orders and durable receipts accumulate; retention/backup sizing is still an outstanding design task. If a browser loses the response, refresh and inspect state before submitting again; the UI does not persist request IDs across reloads.

No existing save migration is required for this fresh-start scope. Isolated pilots retain full flight gameplay; shared pilots cannot spend isolated assets. Do not launch a shared pilot save with standalone tools or manually edit custody. Back up the entire data folder with the server stopped.

Next: remaining shared module activation, ammunition, drones, finite belts, expanded ship acquisition and travel parity; direct player trades; ship-backed mining/refining/manufacturing and mission rewards; corporation treasury/taxes; shared fleets and combat. Developer self-tests `node Shared-Market-SelfTest.js` and `node Shared-Matching-SelfTest.js` test synthetic rollback and price-time matching; it does not exercise live credentials. Live gateway tests use temporary accounts and verify two-sided custody and persistence. Windows/mobile and sustained concurrent workload remain unqualified.

Matching occurs synchronously during order placement in one transaction. An incoming buy receives any price improvement as an immediate escrow refund; unfilled quantity remains at its limit price. Archived/suspended makers and self-orders are excluded; restoration does not run a background matching sweep. Priority is persisted as a monotonically assigned integer. Existing shared database schema gets priority values from existing row order. No background market loop.

## Dev135 fitting and progression

`world_ship_modules`, `world_pilot_skills` and `world_pilot_training` store per-hull modules, trained levels and one pending training task. Station vendor purchases use fixed catalog prices, not player order matching, and debit shared ISK and credit station stock atomically. Fitting consumes station stock; unfit returns it, requiring the current active ship ID and exact slot. Fitting validation reuses the full-game hull, slot, CPU, power-grid and hardpoint rules, including skill-dependent capacities. Dev135 introduced custody; dev136 enables mining yield effects only. Other effects and ammunition remain outstanding. Training durations are rank-based at fixed base rate (300 * rank * 5.6^currentLevel seconds), levels I–V, with catalog prerequisites. Claim or cancel explicitly; dev136 adds a ten-entry waiting queue. Attribute rate adjustments remain outstanding. Travel and pending mining currently block these actions. No new background timers. Run `node Shared-Fitting-SelfTest.js` for 19 synthetic integration assertions.

## Dev136 training, extraction and refining

`world_pilot_training_queue` stores up to ten waiting levels plus one active training task. Prerequisites are checked against projected preceding levels; ready timestamps are scheduled server-side and survive restart. Claim levels in order; the next task retains its scheduled timestamp even if the previous one is claimed late. Clear waiting levels without cancelling the active task; cancelling active training clears dependent queued work. Existing explicit claim and no-background-timer behavior remain.

Mining uses a simplified 100-unit base with additive catalog `yield` module bonuses and 5%/3%/4% per level of Mining/Mining Upgrades/Deep Core Mining. The yield is persisted at cycle start (`cycle_quantity`); capacity checks and claims use that amount. Old pending experimental cycles default to 100 units. At dev136 finite belts and drone cycles were still outstanding; dev137 adds the bounded system belt and automatically participating assigned mining drones described below. Hull-specific yield parity and automation remain outstanding.

Basic station ore refining reuses five ordinary-ore recipes and Refining skill (+10% output/level). Quote fees use fixed catalog reference prices: positive output/input spread plus rounded-up 3% of output reference value. This differs from full-game live price quotes. Confirmed quotes are bound to station, ore, quantity, outputs, fee and skill; transaction atomically debits station ore and wallet and credits minerals to station stock. Repeat request IDs replay the receipt; mismatched quotes and insufficient assets fail. Ice/gas, facility modifiers and full industrial parity remain pending.

Run `node Shared-Progression-SelfTest.js` for 13 synthetic SQLite checks.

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

## Dev139 — bounded NPC supply and direct station trade

`world_npc_vendor_usage` tracks per-station/per-item UTC-day volume, using lazy reset. 139 catalog inputs/minerals/ordinary ores; no packaged hulls. NPC sells at ceil(1.5× reference price), buys at max(1, floor(0.5× reference price)). Each side has its own daily quota: max(1, min(10000, floor(2500000 / NPC sell price))). NPC actions atomically debit and credit the pilot's station stock and global ISK with usage and request receipt; prices are not live order prices. NPC supply and purchases deliberately create/remove assets and currency, unlike conserving player trades. No background replenishment, simulated market maker or full supply-chain/economic balance qualification.

`world_direct_trades` stores immutable one-item-per-side offers, participant IDs, station, expiry and status. ISK or one catalog inventory asset per side; different assets, distinct accounts, both active/docked at that station. Offers expire after one hour and do not reserve funds; acceptance revalidates both sides and performs exact two-leg ledger transfer, status and receipt in a single outer SQLite transaction. Sender cancellation/recipient decline do not mutate balances. Max 8 outgoing, 32 incoming and 1024 pending host-wide; expired rows hidden and marked on later offer creation. Completed rows and receipts remain durable; retention design is still required. No automatic trading, multi-stack bundles, mail notifications or corporation treasury.

Run `node Shared-Commerce-SelfTest.js`. Tests include simulated SQL failure during settlement, restart, competing station quotas, replay and permission checks.

## Dev140 corporation treasury

`world_corp_finance` links a corporation UUID to a reserved `corp-treasury-<UUID>` ledger custody account and a 0–2000 basis-point rate. The existing ledger schema represents this reserved custody as `escrow`; it is not a market order and cannot be used by normal market actions. All active shared members may deposit; only the current owner can withdraw to their own shared wallet or change tax. The server checks the current membership and corporation UUID on every new request. Leadership transfer immediately changes authority. A database trigger prevents disband while custody has funds. Empty custody accounts and immutable finance audit records survive disband for transaction traceability. The latest 30 audit entries are visible to members; long-term retention/maintenance is not implemented.

Tax is floored to whole ISK per actual sale settlement, using current seller membership and rate at settlement, not order creation. Automatic market matching, manual fills and NPC sales apply it in the same transaction as settlement and audit. Direct barter, purchases, transfers and escrow refunds are exempt. Small fills may round to zero. Dev143 applies the same tax rate to claimed agent mission rewards; ordinary patrol bounties remain exempt. NPC sales are explicit ISK sources; the seller and treasury jointly receive exactly gross proceeds. No extra timers or polling. Delegated spending, budgets, corporation assets, bounty taxation policy and full market balancing remain outstanding.

`node Shared-Treasury-SelfTest.js` exercises permissions, rollback, persistence, taxes, replay, leadership transfer, funded-disband protection and conservation.

## Dev141 weapon custody

`world_weapon_magazines` references each fitted module slot, with stored ammunition, quantity and elapsed-time reload/cooldown. Loading from station or cargo debits the source in the same transaction; docked unload credits station inventory. Practice fire consumes one ordinary round or retains a reusable crystal and sets a five-second cooldown. Dev290 adds optional per-slot auto reload from physical cargo after the final ordinary round is consumed. Practice fire grants no damage or reward; the separate dev142 NPC patrol action supports basic damage, bounties and repair. Weapon grouping, remaining cap/heat parity and fleet combat remain outstanding. No independent background timer.

## Dev142 shared NPC patrols

For a shared-mode pilot, fit a compatible weapon, load ammunition, wait for reload, undock and open **NPC patrol**. Engage an opt-in tier-one patrol in a system with a canonical faction patrol. Click **Fire at patrol** in Weapon magazines; each accepted shot consumes ordinary ammunition, retains reusable crystals and uses the existing five-second cooldown. Damage is calculated server-side from hull DPS, fitted weapon modifier, ammunition damage/profile and canonical NPC faction resistance. This is an initial turn-based balance, not the full tactical damage model. An NPC retaliates after each nonlethal shot, consuming shields, then armor, then hull. Defeat leaves one hull HP and ends the encounter; no ship destruction yet. There is no offline damage or background combat loop. Victory awards the canonical tier-one bounty once (currently 180 ISK), with a two-minute per-pilot patrol cooldown after victory, defeat or voluntary retreat. Bounties are not yet corporation-taxed. During combat, docking, jumping, practice firing and mining are blocked; cargo reload is allowed. Retreat before docking. Dock to repair all damage at one ISK per missing HP, with explicit price validation. Damage is tied to the physical ship; encounters are private to the pilot, not cooperative contested sites. NPC loot, salvage, active defenses, capacitor, targeting, ship loss, advanced mission content and fleets are still outstanding.

`world_ship_damage` and `world_npc_patrols` store persistent authoritative state; each shot, magazine debit, damage or bounty and receipt commit in one transaction. `node Shared-Combat-SelfTest.js` tests synthetic combat, rollback, restart, replay and repairs.

## Dev143 mission custody

`world_agent_missions` holds a server-defined immutable reward/objective snapshot, one current offered/active row per pilot, and terminal history. The client supplies only a catalog agent ID or current mission UUID, never quantities, rewards or progression. `world_agent_progress` stores completion counts and simplified standing in hundredths; `world_agent_lp` stores NPC corporation LP. A security victory increments only a current unexpired local objective, inside the same transaction as the shot, bounty and receipt. Procurement claims debit station stock. Reward claims atomically credit net player ISK, current corporation tax, LP and standing; a `mission-tax` audit record identifies the transfer. Reward minting and ore removal are explicit NPC economy sources/sinks. Replays return the original receipt, conflicting inputs reject. No background processing. History is displayed up to 20 rows; durable records and receipts are retained pending a general retention design. Four level-one agents are supported; distribution, exploration, salvage, higher-level eligibility, full standing effects, LP store and bounty tax remain outstanding.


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

## Pilot careers (dev266)

The shared command centre awards five cosmetic titles per path. Pinning a path is a per-pilot browser preference. Totals persist in the shared database. They count ore claimed from ship cycles, bounty-eligible patrol victories, delivered jobs including research and invention attempts, nonempty exploration claims, gross direct NPC sales and claimed agent contracts. Order fills, private trades and drone-only mining are outside these counters.

The first startup imports eligible receipts once. Historical group combat can identify only the finishing pilot. New victories credit all bounty recipients, including support pilots. No additional currency or items are issued.

## Profiles and activity (dev267)

Earned titles and specialisations are saved per pilot. Each rank is worth 20 renown. The first qualifying action in the selected speciality grants five renown once per UTC day across all switches. Cosmetic insignia unlock at 100, 300 and 1,000. Daily and Monday weekly goals rotate across careers. Shared drives rotate every six hours. Threshold rewards settle with the credited action, including late event participants. Legacy receipts do not contribute to timed objectives.

A gap of at least five minutes between shared pilot views generates a persistent last-absence snapshot. Net ISK includes all wallet movements. Standing NPC sales are itemised after tax. Job and skill counts include pending completions due during the interval. This is a view interval, not a logout detector.

## Community systems (dev268)

A successful six-hour drive increases ore laser output by 10% and adds 25 percentage points to the local ore NPC volume quota until the window closes. Active ship cycles retain their planned quantity. Members can consume Jita minerals to construct one permanent corporation array for an additional 5% while members. Disbanding ends the project. Eligible combat victories roll a 10% core drop with a guarantee by the tenth win. Pilot-bound crystal grades cost 1, 2 and 4 cores and add two percentage points each. These bonuses add together before rounding and exclude drones.

Material contracts reserve the full ISK reward at posting. Another account supplies the entire quantity at the station, even if the issuer is offline. The issuer can cancel before fulfilment. Opt-in rankings list the top 25 active published pilots per career and expose only display names, title, specialisation and career totals.

## Shared equipment, infrastructure and regional operations (dev269)

Pilot-bound weapon, shield and combat drone quality grants 5% per grade. Industrial quality reduces manufacturing time by 2% per grade. Refinement costs 1, 2 and 4 salvage cores per track. The Jita shipyard reduces hull manufacturing time by 10 percentage points, the research laboratory shortens new ME and TE jobs by 10%, and a warehouse stores up to 100,000 project minerals. Members deposit and the owner retrieves. Empty it before disbanding.

A courier issuer reserves goods and ISK. Pickup reserves physical space on one ship for 24 hours, blocking loss patrols and ship changes. Deliver at the chosen station before expiry. After expiry the issuer can reclaim both goods and reward. Material exchanges settle both sides at the original station. Contracts use NPC-stocked items.

The universe map shows the 50 station systems, static gates, open orders and recent pilot and patrol counts. It polls every 15 seconds while open. Temporary wormholes remain in navigation. Regional events rotate every three hours. Invasion patrols are optional solo battles with 50% more enemy health, 20% more damage and double bounty. A discovery has 20 caches of 10 local ore each per system, limited to one per pilot per window.

## Frontier operations (dev270)

Build personal outposts at existing stations for 50,000 ISK. Local extractors cost 30,000 and add 5% ore laser yield. Freight relays cost 20,000 and send project minerals to adjacent stations. Each shipment reserves stock and charges 500 ISK. Cancellation returns the stock only. Up to five dispatches are scheduled five minutes apart.

Logged-in and offline pilots use the same 30-second gateway sweep. Mining automation starts on an existing cycle and attempts up to 20 collections on that rock while the hold permits. Factory automation delivers installed manufacturing jobs while docked at the original station. Stopping automation leaves pending cycles and jobs in place. Starting with dev271, the gateway catches up elapsed queued cycles on restart.

Corporations earn one regional point per successful ship collection and industrial delivery action and three per bounty patrol victory. A sole leader at ten points gains 3% regional ore laser yield. Influence resets Monday UTC. Patrol victories can drop a rare, epic or legendary equipment modifier. The best of each kind is kept and one can be equipped at a time.

Enlist daily to pool patrol victories against the universe boss. Its 30 HP are shared. Each victory deals 2–5 damage depending on enlistment. On defeat, contributing pilots receive two salvage cores and 50 renown. Joining without contributing earns no payout. Raid progress resets at midnight UTC.

## Live encounters and settlements (dev271)

The direct boss battle is separate from the daily patrol objective. The server rotates a 600 HP encounter every 30 minutes. Undocked pilots share a team shield and spend ship capacitor. Expose opens a 10-second double-strike window. Restore allows further strikes. Direct turns have a four-second per-pilot cooldown. Damage and restoration both qualify for one salvage core and 20 renown on victory. The open battle panel polls every two seconds.

On startup the account gateway processes elapsed mining collections at their planned minute intervals, reserved deliveries, freight and workshop builds. Catch-up is bounded to 20 passes of up to 100 due queues. Normal sweeps continue every 30 seconds. Rewards and influence settle at processing time. There is no unqueued mining or simulated player combat while stopped.

An outpost can install a private 50,000-unit hangar and a fabrication workshop. Workshops reserve recipe inputs plus 10 Scrap for a five-minute build. Recycling consumes one unfitted station item. Reforging costs 50 Scrap and two cores per rarity step. Alliance offers require approval by the other corporation owner. Each corporation may have one ally. Regional influence stays with the earning corporation and is pooled only while allied.

## Boss tiers, industry and social hub (dev272)

Standard, Veteran and Elite raids have separate health pools of 600, 1,200 and 1,800. Each tier increases shield pressure and awards one, two or three cores and 20, 40 or 60 renown. Armour in phase two halves unexposed strikes. Phase three rewards keeping team shields at 60 or higher.

From Industry, preview the chain before approving a spending cap. The server purchases missing raw materials from local NPCs in one transaction and installs the first job. Up to 20 jobs run serially, subject to blueprint ownership, skills, available materials and slots. Only installed jobs reserve inputs. Stay docked. On a blocked next step the current job remains available for manual delivery. Stopping automation leaves purchases and installed work intact.

Outposts can upgrade twice for 25,000 and 50,000 ISK over 10 and 20 minutes. Power costs 2,000 ISK per prepaid day with no automatic renewal. Powered levels reduce manufacturing time by 5% each above level one. Workshop sets require two crafted parts, each consuming its listed station item and two cores. Equip one complete set at a time.

Corporation chat displays the last 40 messages and retains 100 per corporation. Messages are plain text up to 300 characters, with a two-second interval. Public recruitment posts expire after one hour. Applicants require a normal fleet invitation and acceptance. Only leaders manage listings.
