> Historical dev85 record; superseded by LIVE-TEST-dev86.md and ROADMAP-CURRENT-v03g86.md.

# EvE-Idle dev84 — Windows live-test checklist

**Development checkpoint, not RC1.** Record PASS / FAIL / NOT TESTED; a screen opening is not proof that its gameplay works. Test with a disposable copy of your dev81 data, not your only save. No new market tier (54 remains current). Never restore a backup while the game is running.

## Live-test status — 30 November 2026

**User-reported: GUI01–GUI12 passed (12/12).** All 12 items in the GUI section of the interactive checklist were checked, and the user reported that testing had passed thus far. Artwork import repair passed live on Windows Node.js 26.13.1: 1803/1803 official cache entries, zero failures. Two local fallback descriptors are intentional. Exact Windows/Node/browser versions, screen resolutions actually exercised, screenshots and telemetry were not supplied; this is user acceptance evidence, not independently reproduced testing.

**Progress:** 19/28 formal GUI + gameplay rows confirmed (67.9%); GUI 12/12, gameplay 7/16 individually confirmed. Endurance, live artwork/offline operation and the complete fresh regression are tracked separately and are not certified by this report. Pending means not individually confirmed, not failed.

## 0. Setup and rollback

- Stop dev83 with Ctrl+C and wait for exit. Back up its entire `data` directory (or your custom `EVE_IDLE_DATA_DIR`) and `public` artwork cache separately. Keep the original dev83 archive.
- Extract dev84 into a new folder. Copy your backed-up data into the new folder only, or use a separate test path. Do not point two servers at the same data directory. Fresh pilot tests can use an empty directory.
- In PowerShell in the dev84 directory: `node --version` (record exact output). Run `Start-EvE-Idle.cmd` normally. Default URL `http://127.0.0.1:8787`. To explicitly isolate a fresh test, run `$env:EVE_IDLE_DATA_DIR = Join-Path $PWD 'data-live-test'; $env:PORT='18784'; node server.js` then open `http://127.0.0.1:18784`.
- Record Windows version, browser/version, screen resolution, Windows scaling, browser zoom, Node version and pilot's enabled market tier. Open F12 Console; capture any red JavaScript errors, not just benign missing optional artwork.

## 1. GUI — prior dev82 user acceptance, recheck on dev84

| ID | Test | Expected | Result |
|---|---|---|---|
| GUI01 | Fresh launch and existing save launch | Logo, DEV84 tag, wallet, active ship, system, dock state and correct holds display; connection says Local server online | PASS (user-confirmed) |
| GUI02 | At 1920×1080, 2560×1440, 3840×2160 (where available), and narrow 390×844 via browser device emulation; check 100% and 125% zoom | No full-page horizontal scrolling or overlapping footer/header. Local tables and shortcut strips may scroll horizontally. | PASS (user-confirmed) |
| GUI03 | Open all 17 workspaces, including Overview, Activities, Hangar, Ship catalog, Fitting, Drones, Skills, Station, Market, Industry, Blueprints, Missions, Systems, Exploration, Statistics, Achievements, Settings | No blank workspace, exception, clipped controls or inaccessible actions | PASS (user-confirmed) |
| GUI04 | Click Focus in header, then turn off; reload with Focus on and turn off again | Nav and log hide; quickbar, Find workspace, wallet and Dock/Undock remain. Preference persists; exit restores previous nav/log choice. | PASS (user-confirmed) |
| GUI05 | Alt+K search `ice`, `compression`, `cargo`, `probe`, `training`; Enter first result, Escape to close | Relevant workspace found, keyboard works, no gameplay action issued | PASS (user-confirmed) |
| GUI06 | Jump to section on Activities, Fitting, Ship catalog and Industry; keep select open through a refresh | Target heading receives focus; not hidden under sticky header; select not reset by refresh | PASS (user-confirmed) |
| GUI07 | Set compact/expanded rail, log visibility, scale 90/100/125/140%, nav width, reduced motion, compact telemetry, and pin/unpin | Controls apply and persist after reload; responsive at narrow width; copyright in flow | PASS (user-confirmed) |
| GUI08 | Customize quickbar (hide/show, restore defaults), use shortcuts; horizontally scroll on narrow screen | Dock/Undock always visible, all remaining shortcuts usable; Loot/Salvage shortcuts navigate rather than automatically act | PASS (user-confirmed) |
| GUI09 | Ship catalog filters and compare: mine role, owned only, current market, resource hold and base mining sort; reset | Mining holds sorted descending; mining yield sorted descending; no price-sort fallback; compare at most four; reset works | PASS (user-confirmed) |
| GUI10 | Market → Jump to NPC shipyard; search `Orca`, clear, next/previous; no-match query | 25 rows maximum, 266 total hulls when unfiltered, 11 pages, no blank/duplicate page, correct hull result | PASS (user-confirmed) |
| GUI11 | Expand a Market category, wait several refreshes; change quantity/filter/hauling settings while updates occur | Expanded category stays open across same-workspace refresh; drafts stay intact; stale hauling preview invalidates | PASS (user-confirmed) |
| GUI12 | Stop server while browser open; restart same test directory | Disconnected then Local server online; controls recover. Do not blindly retry uncertain purchases. | PASS (user-confirmed) |

## 2. Gameplay smoke tests — use fitted, qualified ships

| ID | Test | Expected | Result |
|---|---|---|---|
| GAME01 | Dock/undock, gate travel and board another owned ship | Correct location and custody; no lost modules/items | PASS (user-confirmed) |
| GAME02 | Train skill, buy/inject missing book, hull training shopping preview | Queue and skills persist, preview spends no ISK | PASS (user-confirmed) |
| GAME03 | Fitting sandbox, recommendation, buy/apply fit, load/reload ammo and saved fitting | Preview read-only; real changes require explicit confirmation and valid skills/resources | PASS (user-confirmed) |
| GAME04 | Venture mine with full general cargo but free mining hold; fill hold and unload | Ore goes only into dedicated hold; capacity enforced; station receives exactly unloaded units | PASS (user-confirmed) |
| GAME05 | Local ore automation in 0.8+ system; deplete rock, change asteroid, dock/unload, pause/resume | Finite ore conserved; no unnecessary trip while another rock available; configured trip/time limits honored | PASS (user-confirmed) |
| GAME06 | Perseverance or Endurance with Ice Mining Laser I, qualified skill; mine, stop/restart mid-cycle | Only whole 1,000 m³ blocks extracted, no overflow/duplication; unload and refine output | Pending confirmation |
| GAME07 | Prospect gas harvesting in a discovered gas pocket; select resource hold; monitor Sleeper activity | Gas enters selected hold only, bonus applied, finite pocket depletes by delivered quantity | Pending confirmation |
| GAME08 | Porpoise or Orca with eligible mining drones, no mining lasers; start drone-only automation; save midflight | Drones reserve free capacity, return physical ore, resume without duplicates, recall before docking | Pending confirmation |
| GAME09 | Local resource survey, raw vs refined forecast; refine a known batch | Read-only preview, actual fee/output consistent with quote, no material creation | Pending confirmation |
| GAME10 | Buy/sell a small commodity, inspect wallet journal, place/cancel order, restart | ISK and stock conservation, orders persist; no duplicate transaction | PASS (user-confirmed) |
| GAME11 | Manufacturing, job delivery, cancel one queued job, PI, compression, hauling preview/confirm | Correct input reservations/returns and physical output, no stale-quote execution; transfer goods once | Pending confirmation |
| GAME12 | Belt combat + agent security mission; fit ammo and repair/EWAR; drone launch/recall | Damage and capacitor consumption, targeting, enemy death, bounty and wrecks behave correctly | Pending confirmation |
| GAME13 | Separate Loot and Salvage after combat, inspect 25-row pagination; leave/return to system | Combat stops, conventional drones recall; no automatic combat restart; overflow remains in wreck; two-hour expiry and 500 limit preserved | PASS (user-confirmed) |
| GAME14 | Exploration launch/analyze/recover probes; scan and hack data/relic; wormhole travel | Physical probes conserved, coherent progress and exit; stationless restrictions correct | Pending confirmation |
| GAME15 | Abyssal T0/T1 suitable ship, physical filament, target selection, clear 3 rooms and exit | Correct consumption, deadline, reward once, no duplication on reload; unsupported spatial mechanics not claimed | Pending confirmation |
| GAME16 | NPC merchant/travel/convoy optional tiers, high/low/null security restrictions | Scheduled trade physical cargo, wallet changes coherent; no free bounty or false custody | Pending confirmation |

## 3. Endurance / performance

- **One-hour live test:** run one automation or skill-training workload; record start, 15, 30 and 60-minute Settings → Refresh telemetry (process CPU, RAM, heap, save commits, write payload, simulation errors, save errors). Use Task Manager and Resource Monitor for Node and browser; process CPU may be normalized differently than Task Manager.
- **Overnight target (24 h):** use a disposable save, bounded high-sec mining plan plus skill queue/industry jobs. Record start/end, after reconnect, and any stalls or crashes. Watch for monotonically growing RAM, high disk writes, repeated errors or unexplained changes in cargo/ISK. Do not expect unlimited mining once a configured plan stops or deposits deplete.
- Routine persistence should not occur more often than 60 seconds; critical transactions and graceful shutdown may save separately. Do not use raw process writes as a count of routine save commits.
- Ctrl+C, confirm clean shutdown, restart and check pilot, wallet, jobs, cargo, active ship, market tier, mining plan and drones. Test offline catch-up with a short closed interval, then inspect results. Corruption/restore only on a throwaway copy; never corrupt your real save. Restore using documented recovery tools while server stopped.
- Optional `Import-All-Art.cmd` with network available: confirm existing valid cache reused, exact-name hull artwork (Prospect, Endurance, Orca, Porpoise), placeholders if offline. Close network connection and confirm game still works. Live artwork re-import after Fix 1: 1803/1803, zero failed (user confirmed). Offline operation is not separately confirmed. Performance monitoring was checked by the user, but no measurements or thresholds were provided. One-hour and 24-hour endurance and backup/offline catch-up remain pending.

## 4. Report back

Copy completed rows or send screenshots, `node --version`, browser/version, resolution/zoom/scaling, time of issue, workspace, active hull and fit, expected vs actual behavior, repeatability, exact browser console error and relevant server terminal lines. For save or market failures, include a sanitized copy of the disposable test save if you are comfortable sharing it; do not send credentials. Report any untested rows explicitly. Keep original data and art safe. Prioritize GUI01–12, GAME04–08, GAME10–13, then longer tests.

## 5. Latest release qualification update

| ID | Verification | Status |
|---|---|---|
| END01 | One-hour continuous gameplay | Pending |
| END02 | 24-hour endurance | Pending |
| PERF01 | CPU, RAM and disk-write monitoring | User checked; quantitative results pending |
| ART01 | Live official artwork import | PASS — user-confirmed 1803/1803 official cache entries, zero failures |
| ART02 | Offline operation | Not separately confirmed (previous combined checkbox checked) |
| SAVE01 | Save recovery and offline catch-up | Pending |
| REG01 | Complete fresh automated regression | Pending |

Diagnostic tools are integrated; rerun if new issues arise. Do not delete valid cached images or overwrite saves.

## Dev83 new live checks (pending)

- [ ] Industry: load 100+ Veldspar at Jita station, preview compression, confirm only after reviewing fee and volume; 100 units become 100 compressed units at 1% volume.
- [ ] Change resource/quantity after preview: confirmation disappears. Preview again.
- [ ] Refine a batch of compressed ore and verify outputs and wallet.
- [ ] Tier 52+: preview whole-block Blue Ice refining at a supported station; compression not offered.
- [ ] Restart with existing cache, run Import-All-Art.cmd if desired; expect 1803/1803 and zero failed. Local-only blueprint fallbacks remain.

Historical formal acceptance: GUI 12/12 + gameplay 7/16 = 19/28; new dev83 checks are separate, not automatically passed.

## Dev84 live checks — partial user confirmation

| ID | Test | Expected | Result |
|---|---|---|---|
| SK84-01 | Click top-bar training shortcut with empty queue and with a skill active | Opens Skills, selects active skill if present; remains present when optional quickbar shortcuts hidden | Pending |
| SK84-02 | Queue Mining I, Mining II and Navigation I | Roman levels and correct numbering; current skill highlighted; queue capacity and duration update | Pending |
| SK84-03 | Watch bar from another workspace at 1x, then 5x/10x speed | Progress updates through normal 1.5s refresh; remaining estimate tracks simulation speed; no invented completion | PASS — progress and simulation speed user-confirmed |
| SK84-04 | Pause training for 10 seconds and resume | Percentage and estimate freeze while paused; resume uses real server state | PASS — user-confirmed |
| SK84-05 | Allow short training to finish | Next queued skill becomes active, previous level appears in Recent training; no duplicate SP | Pending |
| SK84-06 | Reorder non-active queue entries and cancel; test locked prerequisites | Existing rules enforce dependencies and protect active entry from reordering | Pending |
| SK84-07 | Search skills; filter by category/status/skillbook required; Reset filters | Matching rows and five-level indicators; dependency view, skillbook and queue controls work | Pending |
| SK84-08 | 1080p/1440p/4K and narrow screen, 100/125% zoom, Focus, reduced motion | No clipped controls or body overflow; narrow layout stacks; progress/hover motion disabled by preference | Pending |
| SK84-09 | Stop server, restart with training queue; check offline/sync state | Top-bar shows disconnected/synchronizing without fake advancement; reconnect reflects saved/catch-up progress | Pending |
| SK84-10 | Restart with existing cache and inspect skill icons | Existing valid art retained, Import-All-Art still reports 1803/1803 if run with populated cache | Pending |

Dev84 automated tests cover server-derived progress and display logic, not real Windows browser layouts. Chromium navigation to localhost was blocked by administrator policy.

## Dev84 interactive results carried forward
Three of ten original interactive items were checked: real-time progress, pause/resume and simulation speed. Other seven remain pending, including completion rollover. The detailed SK84-03 row combines two interactive items.

## Dev85 new live checks (pending)
| ID | Test | Expected | Result |
|---|---|---|---|
| FIT85-01 | Open Fitting on a frigate and a high-slot battleship | Correct circular rack counts and actual hull art; no overlap | Pending |
| FIT85-02 | Click a filled ring slot | Existing module information opens; no equipment moved | Pending |
| FIT85-03 | Fit, drag to a compatible detailed empty slot, remove, preview | Existing server validation and inventory conservation | Pending |
| FIT85-04 | Filter modules by name (Search/Enter), slot and In cargo only, then Reset | Correct matching module count and controls remain usable | Pending |
| FIT85-05 | Take damage and recharge capacitor | Shield, armor, hull and capacitor percentages agree with authoritative values | Pending |
| FIT85-06 | Observe weapon reload/cycle states | Existing ammunition and remaining-time data displayed | Pending |
| FIT85-07 | Mine ore and ice, fill general cargo, unload separately | Independent resource/cargo meters and actual ice elapsed cycle shown | Pending |
| FIT85-08 | 1080p/1440p/4K, narrow window, Focus mode, keyboard and reduced motion | Ring switches to labelled racks in narrow fitting container; no clipping; usable controls | Pending |
| FIT85-09 | Restart with active training, existing fit and art cache | Dev84 indicator, saves and artwork retained | Pending |

No full Windows browser test or endurance qualification in dev85.
