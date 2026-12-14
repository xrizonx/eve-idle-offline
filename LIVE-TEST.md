# EvE-Offline-IDLEL3S — Windows acceptance checklist

1. Extract to a fresh writable directory. Verify with `node Release-Integrity.js`. Import official artwork using `Import-All-Art.cmd` (online); start or restart using `node server.js` for standalone qualification (stop the lobby first).
2. Optional quick recovery check: `node Release-Recovery.js`. This uses a synthetic pilot in its own scratch directory, not your real saves. The full runner repeats it automatically.
3. In another PowerShell window in the game directory run `node Release-Qualify.js --out-dir release-evidence-dev209`. The runner performs integrity/artwork preflight and isolated filesystem recovery, then waits for readiness before timing. Use `--port N` for a custom port. Do not stop the server or collector until the full run finishes.
4. Exercise exploration/combat, mining, market, production jobs, corporation and automated hauling as representative of your play; record workload manually. In Settings, review HTTP status/route diagnostics if errors occur. Ordinary client rejections are not crashes; report reproducible server failures.
5. Verify all current remote artwork targets listed by Release-Preflight.js, circular fitting/progress styles, responsive layout at 1080p/1440p/4K and narrow widths, keyboard focus, reduced motion, browser responsiveness. Measure physical disk activity separately (logical save payload is not physical I/O).
6. Verify graceful native Windows shutdown and restart and recovery on a copy of the save directory. The isolated recovery test is not a substitute for live-server testing. Review third-party distribution rights before public distribution.
7. ZIP the evidence folder (readiness, recovery self-test, preflight reports, health JSONL, performance report, manual acceptance). Exclude pilot saves, tokens and unrelated personal files. Short diagnostic: `node Release-Qualify.js --out-dir quick-dev124 --samples 2 --interval 1` cannot qualify the release.

8. Tab to the Level 3 Solutions footer link, verify its visible focus and exact destination, and activate it with Enter. Confirm it opens a separate tab without replacing the game. Confirm offline gameplay remains usable without visiting the link. Confirm dynamic copyright year and CCP artwork attribution remain visible at narrow widths.

### Dev120 interface acceptance (manual Windows browser)
- Find a known item in the active hold, another ship and a remote station. Confirm no duplicates, correct quantity/volume and pagination.
- Filter recovery storage and choose a remote destination: Navigation must open without starting travel.
- Check the Overview checklist with a paused/empty training queue, near-full hold and ready jobs. Confirm no game action runs on opening a workspace.

### Dev121 acceptance

- Quote an owned local blueprint with shortages; compare local/remote stocks and use Find station stock. Verify no movement or spending.
- Open Personal assets; compare value sorting and priced/unpriced totals to local NPC bids. Missing books must remain unpriced.
- At narrow and wide widths check keyboard navigation, scrollable tables, readable focus and reduced motion.

## Dev123 manual fitting / mobile acceptance
- Dock with Trade I, open Fitting, buy a module using the displayed quote, check station inventory and wallet, Load 1, then Fit. Repeat with a drone or charge; cancel one quote and confirm no change. Check out-of-stock, insufficient ISK, full cargo and undocked controls. Verify search/slot/cargo filters and previous/next pages; preview a module and inspect the comparison. On phone, confirm buttons fit the viewport. Ordinary Operations must precede inactive Abyssals; active instance controls must remain first.

## Named profile manual checks

Create two distinct profiles; verify names and progress stay separate, restart each, and confirm each SQLite primary persists. Connect a physical phone to the common LAN URL; wrong credentials must fail. Test favourite filters, station fitting, saved-fit purchase-only quote and reserve quote (with consumable ammo selected and finite market enabled). Stop all accounts gracefully. Record native Windows and phone browser evidence separately.

Dev126 manual lobby checks: launch local and LAN separately, register without an invitation, sign in on phone and PC, create all three slots, switch pilots and verify independent progress, change password, restart and log in again. Verify stale game tabs return to lobby, password/admin credentials do not appear in browser storage, test themes and collapsing mining intelligence. Run an actual overnight multi-pilot workload and record RAM/CPU/SSD writes; not yet qualified. Do not expose HTTP to the internet.

Dev126 additional checks: self-register without keys; confirm archived pilot names, wait for active worker shutdown then retry archive, restore to an empty slot, verify saves; on host loopback reset a test account password, suspend and unsuspend it, and check other browser sessions are revoked. With a trusted matching certificate configured, verify HTTPS on PC and phone. Never use actual player passwords in test logs.

## Account gateway acceptance (manual)

Start `Start-EvE-Idle.cmd` (default LAN); from a phone and PC register two accounts, create pilots, create and join the same corporation via the lobby. Restart the host and verify membership. Test `--local` separately. Run standalone qualification via `node server.js`, not against the account gateway.


Dev129 LAN acceptance: with two registered accounts, create/join a corporation, promote and demote an officer, close/reopen recruitment, confirm ownership transfer, and check roster/audit visibility. Post and cancel a non-binding trade notice; check region filtering and 24-row pagination on desktop and phone. Confirm no gameplay wallet or inventory changed. Verify server restart retains notices and roles.

### Dev129 acceptance (LAN lobby)
- With recruitment closed, owner/officer searches a pilot by name, sends invitation; recipient can accept or decline; officer can revoke an invitation. Ordinary members cannot invite or inspect pending invites.
- Owner bans a member; verify rejoining fails even after archive/restore to another slot, then unban and rejoin. Owner-only ban controls must reject officers and members.
- Confirm no actual ISK/items are moved by the notice board. Internal custody prototype has no exposed HTTP endpoint.

### Dev130 developer acceptance
- Run `node Shared-Market-SelfTest.js` in the extracted package. Expect 23 passing synthetic checks; no real data access. Verify all market prototypes remain disconnected from the account gateway.

Dev131 manual shared economy: create two shared pilots on separate accounts; verify exclusive mode and starter custody, place/fill/cancel orders, start and claim a real 60-second mining cycle, restart, archive/restore, verify order visibility and balances. Test desktop and phone. These checks do not qualify shared flight or multiplayer combat.

Dev132: verify automatic crossing limit orders, oldest equal-price priority, partial-fill escrow, and cancellation; confirm SQLite snapshot backups and restart recovery, no pilot.json or profile.json save files. Run both market self-tests and Release-Recovery.js.

Dev133 shared flight: verify docked market and undocked navigation; load and unload stock at two stations, verify ore hold capacity, cancel/claim mining before travel, trade at destination, restart and verify hull/location/cargo. Native Windows/mobile and actual 60-second timing remain manual.
