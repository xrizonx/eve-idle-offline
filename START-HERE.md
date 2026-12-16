# EvE-Idle — fresh-pilot release guide (dev140)

## Install and launch on Windows

1. Install Windows x64 Node.js 22.13 or newer (prefer a supported LTS). Run `node --version` in PowerShell. The launcher requires built-in node:sqlite; the game has no npm dependency installation or Docker requirement.
2. Extract the entire ZIP into a new writable folder (not Program Files, not inside the ZIP). Open that folder.
3. Optional online step: run `Import-All-Art.cmd` to download official artwork. Current target is 1,813 entries. Existing valid cached art can be retained; artwork can also use local fallbacks. After importing, restart the server to refresh its art catalogue.
4. Double-click `Start-EvE-Idle.cmd`. Open the local address printed in the console (default http://127.0.0.1:8787). Keep the console open. The default is the private LAN account lobby; use `Start-EvE-Idle.cmd --local` to bind to loopback only. Register and create a pilot. Choose Isolated full gameplay for the following flight guide, or Shared economy (experimental) for real shared station market trading, ships, fitting and skills. Shared mode is permanent.
5. Click **Flight guide** in the header. The five objectives follow actual pilot records, not a separate quest or rewards system. A fresh pilot begins in space in a Frigate with a Venture and Corvette at Jita.

## Shared-economy first session

Create two new shared pilots on different accounts, open Shared economy, place a sell order for Veldspar, and use the second account to fill it. The owner can cancel remaining escrow. Undock, start a mining cycle and claim local ore after 60 seconds. Dock and unload to station stock. Travel to Perimeter through a connected gate (ten seconds), refresh and complete arrival, dock and trade at that station. In Owned ships, buy a Venture and board it while docked at its station to gain the dedicated ore hold. The old ship remains parked with its cargo. Open Ship fitting to buy and fit modules; train Mining and queue further levels. Fitted mining-yield modules and skills increase the 100-unit base cycle. Dock, unload and use Station ore refining to inspect fees and outputs before committing. The Mining drone bay supports assigned mining drones and the Manufacturing panel supports eight basic ammunition recipes with station-local originals and timed jobs. Shared combat, weapon ammunition loading, independent drone flights and advanced manufacturing remain outstanding.

## First session (isolated mode)

- Skills: queue Trade I and Mining I. Settings can accelerate simulation speed, if desired. Training can run while you mine.
- Dock via the quickbar. Hangar → Fleet: board Venture. Undock, go to Activities (Operations), start Mining. Stop and dock after ore enters the dedicated resource hold.
- Hangar → Unload resource hold. Station stock is separate from ship inventory. With Trade I trained, sell a small stack from Station (legacy) or Market (advanced market); inspect the quote first. Do not confuse asset valuation with realized income.
- Systems (Navigation): pick a linked high-security destination, e.g. Perimeter from Jita. Stop other operations and recall drones first; wait for travel to complete and dock.
- Optional: explore Fitting, Missions, Industry, Blueprints, Exploration. Read warnings before combat or wormhole travel. Advanced market expansions are opt-in and sequential through Tier 56. Basic first-flight objectives do not need them.

## Settings and troubleshooting

- Use Settings for server health, time acceleration, simulation configuration and UI scale/reduced motion. Use Alt+K to find workspaces; Focus and Menu are presentation-only controls.
- If Node is missing or outdated, install Node 22+ and open a new terminal. `Get-Command node.exe` and `node --version` identify the executable. If PowerShell execution policy prevents launching, use the CMD launcher; do not change system security policy unnecessarily.
- If port 8787 is occupied, stop the previous EvE-Idle instance first. To use a different port in PowerShell: `$env:PORT='8788'; .\Start-EvE-Idle.cmd`. Use the displayed URL. Do not run two servers on the same save directory.
- If disconnected, check the server console and wait for reconnection/catch-up. Do not repeat an uncertain transaction before checking updated state. Catch-up may temporarily block commands.
- If art is missing, close the server, rerun `Import-All-Art.cmd`, inspect its output, and restart. `Diagnose-Artwork.cmd` is available for troubleshooting. Offline placeholders are intentional when art is unavailable.
- Shut down with Ctrl+C; wait for exit before copying files. Routine persistence is 60 seconds, not every action. Pilot snapshots live in `data\sqlite-pilots\<UUID>\pilot.sqlite` and account/shared-world data in `data\profiles.sqlite`. Fresh install: use a separate empty data directory; don't delete an existing pilot blindly.

## Backup and recovery

Stop the server first. Copy the entire data directory to a separate folder. In PowerShell, from the game directory:

```powershell
node backup-manager.js list "data/sqlite-pilots/PILOT_UUID"
node backup-manager.js restore "data/sqlite-pilots/PILOT_UUID" backup --confirm
```

Replace PILOT_UUID with the actual pilot directory. Restore requires all corresponding workers stopped; the previous primary is retained in the preRestore row. Copy the complete stopped data directory to independent storage before recovery. For a standalone development pilot, use its configured data directory. Snapshot slots protect logical state, not destruction of the database file. No legacy JSON import is supported in this fresh-start build.

## Release qualification (optional, separate from gameplay)

With the server running, open another PowerShell window in the game directory:

```powershell
node Release-Health.js --samples 1441 --interval 60 --out release-health.jsonl
```

This collects roughly 24 hours of read-only health samples at one-minute intervals. No new server background timers or save writes are added. Use a new report filename for each run. For a short connectivity test use `--samples 2 --interval 1 --out health-smoke.jsonl`. Use `--port 8788` if you changed the game port. Ctrl+C stops the collector without stopping the game. Report records include failures, detected counter resets, server process CPU, RSS/heap, event-loop latency, save count and logical save payload writes. These are not physical disk or browser GPU measurements. In Windows Resource Monitor record actual disk writes and browser CPU/GPU alongside representative play, and note visual stutter, crashes, responsiveness, and recovery outcomes. No numerical performance ceiling has been approved yet; compare against baseline and investigate regressions. A collector run by itself is not a release pass.

## Release scope

Dev132 is a development candidate, not v1.0. Consult `V1-RELEASE-TRACKER.md` and `LIVE-TEST.md`. The remaining features and qualification gates have not been silently removed. Unofficial fan project; artwork rights remain with their respective owners. Distribution rights and third-party notices must be reviewed before public release.

## Territorial control
Create and fund a corporation at its high-security headquarters. Fly a suitable combat ship to an eligible low/null-security station; open Corporation → Territorial command. Start a campaign, defeat three ordinary local pirates, dock and claim before the timer expires. Return and defend during the hostile-pressure window or relinquish control. No claim grants ISK or restricts station access.

## Living universe
Dock idle, open Universe and enable regional events. Enable NPC market simulation/activity and optional belt threats separately to experience their effects. High-security and wormhole systems are not affected. Event timing uses simulation time.


## Current release qualification

Before running, verify the ZIP checksum and `node Release-Integrity.js`. Import artwork and start `node server.js` (standalone SQLite loopback development API; stop the lobby first). Then use `node Release-Qualify.js --out-dir release-evidence-dev132` in a separate PowerShell window for the optional 24-hour health run and consolidated reports. It never overwrites an existing evidence directory; add `--port` if needed. See `LIVE-TEST.md`. The runner includes the isolated `Release-Recovery.js` SQLite self-test; it does not open your pilot saves. Automated checks are not release approval.

## Safe maintenance

Run `node Release-Audit.js` before upgrading. It verifies the package, lists unexpected files for manual review and separately identifies common local data/cache/evidence paths. It does not follow extra symbolic links or delete files. A nonzero exit means integrity failed, the scan was incomplete, or unexpected entries need review. Use a fresh extraction, not an in-place overwrite.

## Dev120 asset finder

Use Personal assets to locate commodity stacks, including remote station stock and inactive ship holds. Choose Plan route to open Navigation with a destination selected, then review your security constraints and explicitly quote/start a route. No automatic travel or transfer occurs. The Overview checklist links to workspaces without executing commands.

## Play on a phone

Start the standard `Start-EvE-Idle.cmd`, open the printed private LAN URL on the phone, and register or sign in. No app installation required. Use a trusted network only, or configure trusted HTTPS.

## Dev126 single-port lobby

Run `Start-EvE-Idle.cmd --local` (local) or `Start-EvE-Idle.cmd` (trusted LAN). Register directly with a username and password; no invitation is needed, create up to three pilot slots, and sign in again with your persistent credentials. All devices use the same gateway address and port. Use Pilot lobby to switch slots; old game tabs cannot control a newly selected pilot. Change password in the lobby to revoke other sessions. See README for limits, SQLite storage and backup instructions. Shared markets and corporations are implemented; shared flight remains outstanding. Release-health tooling targets standalone loopback SQLite gameplay, not the authenticated lobby.


### Host administration and TLS (dev127)

Open the loopback lobby on the host, expand Host administration, enter the current console administration key and choose an action. Reset a password only after verifying the owner's identity through a separate trusted channel; the temporary password should be changed by the owner. Suspend blocks sign-in and revokes active sessions; unsuspend restores access. The status response reports gateway uptime, request count, authentication failures, pending hashes, gateway RAM and workers (not total worker RAM).

To enable HTTPS with an existing trusted certificate and key, in PowerShell (use real paths outside the game directory):

```powershell
$env:EVE_IDLE_TLS_CERT = 'C:\certificates\eve-idle.pem'
$env:EVE_IDLE_TLS_KEY = 'C:\certificates\eve-idle-key.pem'
.\Start-EvE-Idle.cmd
```

Use the printed HTTPS URL. The certificate needs the matching IP/hostname in its subject alternative names and must be trusted by each client. No automatic certificate issuance is included. Do not ignore certificate warnings or expose the LAN server to the internet. Unset both variables and restart to return to trusted-LAN HTTP. Back up data with all servers stopped.


## Shared lobby features (dev129)

Select Shared corporations in the lobby. Choose your acting pilot, then a member and action; leadership transfer and disband require the exact ticker. Owners may close recruitment to prevent immediate rejoining. Officers may remove ordinary members but cannot promote, remove owners/officers or transfer leadership. Use the member roster and recent activity to review changes. Open Shared trade notice board, select pilot and station, enter a catalog item, quantity and indicative price, then post. Filter by region, system or item, or cancel your own notice. No ISK or items change hands; these are advertisements, not orders. Back up the entire data directory before upgrading; old membership is preserved and new columns default to ordinary member/open recruitment (owner is derived from existing owner ID).

## Dev137 — shared resources and initial industry

- Each system has one finite shared 20,000-unit ore belt. All pilots draw from the same remaining quantity. Completed claims debit only available ore atomically, so competing miners may receive a partial or zero yield; no resources are reserved on cycle start or consumed on cancellation. A depleted belt respawns after 15 minutes, evaluated lazily without background writes. Capacity and cooldown are initial balancing defaults, not full isolated-game belt parity.
- Mining drones can be purchased at catalog prices, assigned from station stock to the active ship, and returned while docked. Per-ship bay volume, bandwidth, drone skill requirements and a maximum of five assigned drones are enforced. Assigned mining drones participate automatically and add catalog yield adjusted by Drones and Mining Drone Operation levels; no independent drone travel, HP, combat or recovery mechanics yet.
- Basic manufacturing: eight T1 ammunition recipes; station-local blueprint originals cost max(1,000 ISK, five times catalog item price). Up to five concurrent jobs per pilot, one outstanding job per original, 1–100 runs. Materials use the existing catalog recipe and Material Efficiency skill; duration uses Industry, Production Management, Research and Advanced Industry skill modifiers. Quote and install reserve inputs atomically. Cancel before completion to return materials, or deliver after the server timestamp for one output unit per run. Originals remain station-local; no research, invention, facility fees, advanced recipes, or full production parity yet. No new timers/polling or JSON saves.
- New tables: world_asteroid_belts, world_ship_mining_drones, world_industry_blueprints, world_industry_jobs, world_industry_reserved. Shared wallet, cargo and market authority unchanged. Run `node Shared-Resources-SelfTest.js` for the new direct SQLite tests.

## Dev138 — expanded manufacturing, ME/TE research and packaged hulls

- All 627 canonical manufacturing recipes are exposed: 362 non-hull products and 265 hull recipes mapped to their existing packaged hull inventory items. Original prices remain max(1,000 ISK, five times catalog price); each run produces one inventory unit. Recipe search and owned-original status are available in the lobby.
- Docked pilots can research station-local originals to ME 5 and TE 5. ME reduces base material requirements by 2% per level (rounded up per run, minimum one); TE reduces duration by 4% per level. Existing skill modifiers also apply. Research takes 60 seconds times target level, reduced by Research skill; uses a normal concurrent job slot and locks the original until delivery or cancellation. No research fees or skill gates in this initial shared implementation. Quotes bind research level, terms and duration; completed jobs must be delivered. Two new SQLite tables store researched levels and pending research job details.
- Hull manufacturing delivers a packaged inventory item rather than minting an owned ship. Packages can be sold on the shared market, transported when capacity permits, and consumed by docked assembly into an individual parked ship, subject to existing hull eligibility and 16-ship limit. Assembling never replaces the active ship. Replays cannot create extra ships. Reverse packaging, fitted ship sale and ship loss remain outstanding.
- All 627 recipes are catalog-available, not necessarily currently obtainable through gameplay: advanced input extraction, invention/copies, facilities, fees, multi-stage supply chains and balanced NPC liquidity are still outstanding. Research and production use elapsed server time with explicit delivery, no new timers/polling or JSON gameplay saves. Run `node Shared-Industry-SelfTest.js` for 15 new direct SQLite assertions.

### Dev139 shared station commerce

In shared mode select an item in the market, refresh and expand **Station NPC supply & direct trade**. Buy or sell to the quota-limited vendor using the confirmed quote. For direct trade both pilots must be docked at the same station on different accounts. Send a confirmed offer; recipient refreshes the panel and accepts or declines. Offers do not reserve stock.
