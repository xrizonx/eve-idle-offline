# dev149 — release qualification scope

## dev149
Open a shared pilot to see the flight overview, wallet and hold gauges. Seven keyboard-accessible shortcuts open the Academy, library, queue, fitting, missions, industry and patrol panels. Ships without an ore hold show “Not fitted”. No new server calls or background jobs are required.

Windows 11 with Node 26.13.1 and headless Chromium exercised account registration, pilot creation, keyboard focus on all shortcuts, library filtering, prerequisite training and reloading. Desktop and narrow viewports were checked at 1366, 390 and 320 pixels. Physical mobile testing, 24-hour endurance, and full shared-world parity remain open. Earlier notes are historical.


## dev148
Shared pilots can filter 127 skills by effect, category and eligibility. Claim completed levels together in one SQLite transaction. Later levels retain their original dates. Search state stays with the current pilot and catalog rows are built on demand. No new timers.

Windows Node 26 and headless Chromium passed registration, pilot creation, prerequisite scheduling and reload. The Academy fit 1366, 390 and 320 CSS pixels without horizontal overflow. DOM checks verified filtering and queueing. Forced failure during the second promotion rolled back the batch. The dated dev146 checkpoint and its remaining parity work are retained below.


## dev147
Flight Academy brings the catalog to 127 skills. Engineering II unlocks Neural Calibration (+2% training speed per level). Salvaging II unlocks Wreck Sorting (+1 circuit per NPC wreck in shared play, +3 percentage points of base salvage in isolated play). Exploration II unlocks Relic Analysis (400 ms shorter shared scans or +4 percentage points of base relic yield). Each caps at V. Projected training dates include earlier levels in the queue. No background polling or save conversion.

Windows Node 26 checks cover shared queues, failed promotion rollback, restart and replay. A DOM test against a live loopback gateway registered an account, created a shared pilot, scheduled both prerequisite levels and Calibration, then reloaded. Browser rendering and endurance remain unqualified. The dev146 notes below are historical. Insurance and active defensive modules remain open.


Development checkpoint, not stable release. Gateway integration, migration, standalone SQLite checks, syntax and package integrity are separate from Windows endurance, browser accessibility and physical network acceptance. The release health and qualification tools target the standalone SQLite server; authenticated gateway health needs its own qualification harness. Baseline 18/20 gates are historical and are not evidence of multiplayer readiness. See LIVE-TEST.md.

Dev126 adds account administration and archive/restore checks plus TLS transport tests. Test certificates are synthetic; real certificate trust and native browser/device verification remain outstanding.

Dev129 adds corporation recruitment/ban integration checks and isolated SQLite ledger unit tests. The ledger is not wired into the live game; crash-safe cross-store migration, real market settlement, native Windows/mobile GUI and endurance are not qualified.

Dev130 adds isolated shared-market escrow, explicit fills, cancellation and process-exit rollback tests. These do not qualify live custody migration, automatic matching or shared multiplayer gameplay.

Dev138 expands shared manufacturing to 627 catalog recipes and adds persistent ME/TE research and packaged hull assembly. The new 15 direct SQLite and 115 HTTP checks passed using synthetic funds/materials and simulated elapsed production/research; full economic parity and native Windows/mobile/endurance qualification remain outstanding.

Dev139 adds 17 direct SQLite commerce checks and 132 HTTP checks (115 inherited plus 17 new), including atomic direct settlement, injected SQL failure rollback, expiry, shared NPC quotas and restart. NPC economy balancing and native GUI/endurance qualification remain outstanding.

## v0.3G-dev145 — shared fleet coordination and repackaging
- Shared pilots can create named fleets (up to eight members, 128 fleets globally), invite active shared pilots, accept/decline one-hour invitations, leave, remove members, transfer leadership or disband. Membership persists across restart; archived or suspended members are unavailable until restored and may be removed by the leader. A leader must transfer or disband before leaving a multi-member fleet. No fleet combat or shared loot yet.
- Leader proposes one connected station-system gate jump; proposal expires after 60 seconds. Each pilot explicitly consents to the exact proposal and active ship. Normal flight or mining actions and account suspension/archive revoke consent; any membership change cancels the plan. All members must be active, undocked, idle and co-located. The leader's execute action starts all individual ten-second journeys in a single SQLite transaction; a failed member action rolls back all. Arrival remains per pilot, with elapsed server time and existing cargo custody. Refresh to inspect roster and travel; no background polling or timers.
- Docked pilots may repackage a local inactive catalog hull only if it has no cargo, fitted modules, drones, damage or current/latest encounter/operation reference. A successful transaction deletes that assembled hull and credits exactly one matching packaged hull to station inventory. Starter Corvette has no package. Repair/unload/unfit first; latest encounter references deliberately block repackaging until superseded. Package can be sold and assembled by another pilot, with existing skill/ownership checks. Receipts prevent duplicate conversions.
- Run `node Shared-Fleets-SelfTest.js` and `node Shared-Repackage-SelfTest.js`. Shared fleet membership, invitations, plan and consent use five normalized SQLite tables. No new dependencies, JSON gameplay saves or hosted CI/CD. Shared tactical encounters, fleet combat and loot distribution, advanced travel, full ship loss and insurance remain outstanding; isolated gameplay stays available.

Dev145 evidence: 216 direct SQLite shared-system checks (21 new), 193 inherited HTTP regression checks, 17 focused fleet HTTP checks, seven focused repackaging HTTP checks and eight synthetic SQLite recovery checks passed under Linux Node 22.16.0. Actual timed fleet travel and restart tested; no native Windows/mobile visual or endurance qualification. See goal.md for unresolved acceptance gates.

## v0.3G-dev146 — Loss-enabled patrols and wreck custody
- Standard patrols retain non-destructive defeat. The separate **Engage loss-enabled patrol (hull at risk)** action selects a persisted risk flag; existing patrols default to standard on schema upgrade. A nonlethal shot triggers turn-based retaliation as before. Lethal retaliation in loss-enabled mode permanently removes the owned hull, transfers all remaining cargo/ore, fitted modules, assigned mining drones and loaded ammunition to an owner-only wreck, and docks the pilot in a bare recovery Corvette at the same system's station. No free equipment or insurance payout. The consumed round stays consumed. The old ship UUID is recorded on the wreck; the latest patrol refers to the replacement ship to retain its cooldown. Other parked hulls and station holdings are untouched.
- Victory in a loss-enabled patrol creates a single NPC wreck with three Burned Logic Circuit components. Recover a selected stack or partial quantity while undocked in its system; current ship capacity and ownership enforced. Wrecks expire after 24 hours; expired or empty wrecks are cleaned on the next loss-enabled patrol start. At most 32 nonempty unexpired wrecks per pilot. No background processing. The full recovery of surviving equipment is a simplified development rule, not the final probabilistic loot-drop balance.
- New `world_wrecks` and `world_wreck_items` tables and `shared-wrecks.js`. Shot, damage, loss, wreck custody, recovery ship, bounty/mission effects and receipt share one SQLite transaction. Loot claim and receipt are atomic; replay returns the original result. No JSON saves, new dependencies or polling. Run `node Shared-Wrecks-SelfTest.js`.
- Insurance, salvage modules, public wreck access, loot drop balance, clone/pod recovery, capacitor/defensive modules, full tactical and cooperative combat, and full shared-world parity remain outstanding. Standard mode is not removed. Native Windows, browser/mobile UI, physical power-loss and endurance testing remain outstanding.

Dev146 evidence: 11/11 wreck self-tests, 10/10 focused HTTP checks, 193/193 inherited HTTP regression checks, 216/216 inherited shared SQLite checks, and 8/8 recovery checks. Synthetic damage, ammunition and cooldown fixtures; actual authenticated sessions and restart. See goal.md.
