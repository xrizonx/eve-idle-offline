# EvE-Idle — fresh-pilot release guide (dev117)

## Install and launch on Windows

1. Install Windows x64 Node.js 22 or newer (prefer a supported LTS). Run `node --version` in PowerShell. The launchers require major version 22 or greater; the game has no npm dependency installation or Docker requirement.
2. Extract the entire ZIP into a new writable folder (not Program Files, not inside the ZIP). Open that folder.
3. Optional online step: run `Import-All-Art.cmd` to download official artwork. Current target is 1,813 entries. Existing valid cached art can be retained; artwork can also use local fallbacks. After importing, restart the server to refresh its art catalogue.
4. Double-click `Start-EvE-Idle.cmd` or run `powershell -NoProfile -File .\Start-EvE-Idle.ps1`. Open the local address printed in the console (default http://127.0.0.1:8787). Keep the console open. The server binds to loopback, not a public multiplayer service.
5. Click **Flight guide** in the header. The five objectives follow actual pilot records, not a separate quest or rewards system. A fresh pilot begins in space in a Frigate with a Venture and Corvette at Jita.

## First session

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
- Shut down with Ctrl+C; wait for exit before copying files. Routine persistence is 60 seconds, not every action. Default data location is `data\pilot.json` unless `EVE_IDLE_DATA_DIR` is set. Fresh install: use a separate empty data directory; don't delete an existing pilot blindly.

## Backup and recovery

Stop the server first. Copy the entire data directory to a separate folder. In PowerShell, from the game directory:

```powershell
node backup-manager.js list data
node recover-save.js data/pilot.json.bak data/recovered.json
```

The second command creates a validated recovery copy and refuses to overwrite an existing destination. Inspect it before restoring. Alternatively the existing backup manager can restore a chosen valid slot after explicit confirmation: `node backup-manager.js restore data backup --confirm`. It preserves the old primary as `.pre-restore`. If using a custom data directory, substitute that path. Do not delete or replace a corrupted save until a recovery copy has been verified. Keep a copy outside the game folder.

## Release qualification (optional, separate from gameplay)

With the server running, open another PowerShell window in the game directory:

```powershell
node Release-Health.js --samples 1441 --interval 60 --out release-health.jsonl
```

This collects roughly 24 hours of read-only health samples at one-minute intervals. No new server background timers or save writes are added. Use a new report filename for each run. For a short connectivity test use `--samples 2 --interval 1 --out health-smoke.jsonl`. Use `--port 8788` if you changed the game port. Ctrl+C stops the collector without stopping the game. Report records include failures, detected counter resets, server process CPU, RSS/heap, event-loop latency, save count and logical save payload writes. These are not physical disk or browser GPU measurements. In Windows Resource Monitor record actual disk writes and browser CPU/GPU alongside representative play, and note visual stutter, crashes, responsiveness, and recovery outcomes. No numerical performance ceiling has been approved yet; compare against baseline and investigate regressions. A collector run by itself is not a release pass.

## Release scope

Dev104 is a development candidate, not v1.0. Consult `V1-RELEASE-TRACKER.md` and `LIVE-TEST-dev104.md`. The remaining features and qualification gates have not been silently removed. Unofficial fan project; artwork rights remain with their respective owners. Distribution rights and third-party notices must be reviewed before public release.

## Territorial control
Create and fund a corporation at its high-security headquarters. Fly a suitable combat ship to an eligible low/null-security station; open Corporation → Territorial command. Start a campaign, defeat three ordinary local pirates, dock and claim before the timer expires. Return and defend during the hostile-pressure window or relinquish control. No claim grants ISK or restricts station access.

## Living universe
Dock idle, open Universe and enable regional events. Enable NPC market simulation/activity and optional belt threats separately to experience their effects. High-security and wormhole systems are not affected. Event timing uses simulation time.


## Dev114 release qualification

Before running, verify the ZIP checksum and `node Release-Integrity.js`. Import artwork and start the game normally. Then use `node Release-Qualify.js --out-dir release-evidence-dev117` in a separate PowerShell window for the optional 24-hour health run and consolidated reports. It never overwrites an existing evidence directory; add `--port` if needed. See `LIVE-TEST-dev117.md`. The runner includes the isolated `Release-Recovery.js` filesystem self-test; it does not open your pilot saves. Automated checks are not release approval.
