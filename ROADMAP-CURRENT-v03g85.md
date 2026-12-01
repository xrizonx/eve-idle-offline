> Historical dev85 record; superseded by LIVE-TEST-dev86.md and ROADMAP-CURRENT-v03g86.md.

# EvE-Idle v0.3G-dev85 — Fitting and flight telemetry GUI
Development checkpoint, not RC1. Market Tier 54 and all gameplay/save/artwork source unchanged. Original named catalog 233/233; total named 237, playable 266, modules 202, goods 751, recipes 625, skills 124, drones 53.

## Dev85 delivered
- Circular slot overview with hull art, high/medium/low/rig positions, occupied module inspection and labelled fallback for fitting containers under 390px. Existing fit/unfit/drag/preview controls remain in detailed slots.
- Module library name search (Search/Enter), slot and cargo-only filters, reset and result count.
- Circular defense readouts in fitting, separate cargo/resource meters in Activities, actual ice-cycle progress and weapon-state styling. CSS hover transitions respect reduced motion; no new timers or polls. Full redraws may limit continuous gauge animation.
- 20 selected suites passed; 118 shipped JS syntax checks passed. One historic version assertion updated, isolated fitting VM fixture supplied portrait stub. Real browser layout, Windows dev85, full regression and endurance still pending.
- Dev84 user-confirmed interactive checks: real-time training, pause/resume and simulation speed (3/10). Prior GUI 12/12, formal acceptance 19/28 and artwork 1803/1803 retained as historical user evidence.

## Next
Client-like combat overview and target controls; inventory grid/list improvements; event notifications with bounded state; market depth visualizations; then advanced industry (ice compression, fuel blocks, production economics). Preserve 60-second routine saves, larger mining holds, branding, no hosted CI/CD or Docker.

## Previous roadmap (historical)
# EvE-Idle v0.3G-dev84 — Current roadmap
Development checkpoint with user-confirmed GUI acceptance, not RC1. Original curated named ship catalog is complete (233/233); not overall game completion.

| Content | Current | Original target |
|---|---:|---:|
| Curated named ships | 233 | 233 |
| All named ships | 237 | — |
| Total playable hulls | 266 | — |
| Fitting modules | 202 | 200 |
| Regional market goods | 751 | 600 |
| Manufacturing recipes | 625 | 450 |
| Drones | 53 | 50 |
| Known-space systems | 50 | 50 |
| Wormhole systems | 6 | 6 |

124 skills, 35 physical Abyssal filaments, 1,805 art descriptors. Tier 54: Porpoise/Orca physical mining drone wings, dedicated mining holds and skill scaling, drone-only automation, read-only loaded-wing distance forecast and fitting suggestions. Multi-ship fleet boosts, industrial cores, fleet hangars, maintenance bays and in-space compression deferred. Existing Tier 53 catalogs and saves retained. No new timers, dependencies or persistent fields.

Dev82: GUI-focused checkpoint with no new content, market tier or save schema. Focus mode, task-based search, nested section jump, disclosure retention, connection indicator, resource sort fix and paginated legacy shipyard. Windows live-test checklist included.

Next: bounded industrial support with actual independently owned/targetable NPC assets and custody; resource compression and regional ice varieties; realized mining profitability tracking; fuel manufacturing and advanced industry foundations. Continue advanced Abyssal range/locks/missile flights, independently targetable NPC escorts, support drones, and full 0.3G release qualification before integrated 0.4. 0.3H advanced industry, 0.3I economy, 0.3J corporations, 0.3K sovereignty, 0.3L living universe remain planned. Windows launch and browser GUI checks passed by user report (GUI01–12). Exact runtime/browser versions and resolutions exercised were not supplied. Nine gameplay smoke tests, offline artwork operation, complete fresh regression and one-hour/target 24-hour endurance remain pending.

Preserve offline Windows-native launch, art/branding, 500 wrecks/system, 500 kill history, two-hour expiry, separate loot/salvage, 25-row pagination, 60-second routine persistence, atomic saves, originals and rollback. No Docker or hosted CI/CD. Back up dev80 saves and art before upgrading; use pre-Tier-54 save for rollback.

Use a copy of the dev81 save for dev82 testing; do not share a live data directory between servers. GUI acceptance is user-confirmed for the tested environment; exact platform qualification and performance details remain to be recorded.


## Live acceptance update — 30 November 2026

Baseline is dev84 / Market Tier 54; GUI-only code changes, unchanged server/game engine and save schema. User confirmed all GUI checks passed (12 checked items in the prior interactive checklist). Artwork import partial failure diagnosed; repair 1 live re-test passed. See `LIVE-TEST-dev84.md` for the row-by-row record.

| Qualification area | Status |
|---|---|
| Original curated hull catalog | 233/233 complete; 237 named hulls including extensions |
| GUI live acceptance | 12/12 user-confirmed |
| Formal live gameplay smoke tests | 7/16 individually confirmed; 9 pending |
| Formal GUI + gameplay rows | 19/28 (67.9%); not overall completion |
| Selected dev82 automated regression | 22/22 passed (historical dev82 evidence) |
| Shipped JS syntax / clean extraction | 117/117 and 6/6 (historical dev82 evidence) |
| Complete fresh regression | Pending |
| Exact Windows/Node/browser versions and tested resolutions | Pending record |
| One-hour live workload / target 24-hour endurance | Pending |
| Live artwork import and offline operation | Repair 1 integrated; user-confirmed 1803/1803, zero failures; offline operation not separately confirmed |
| RC1 qualification | Pending |

## Path to completion

| Phase | Current status / remaining acceptance |
|---|---|
| 0.1–0.2.5 Foundations | Implemented; integrated save/migration and release validation outstanding |
| 0.3A/B Agents and missions | Implemented foundation; broader balance and representative playthroughs outstanding |
| 0.3C Combat | Implemented foundation; independent support, spatial coordination and balance outstanding |
| 0.3D Exploration | Implemented foundation; broader detection/stealth, sites and provenance outstanding |
| 0.3E Industry/Abyssal | Implemented foundation; advanced spatial Abyssal and industrial mechanics outstanding |
| 0.3F Geography | Original system targets met (50 known-space + 6 wormhole); regional balance outstanding |
| 0.3G Integration (current) | Original hull catalog complete; GUI acceptance passed; remaining gameplay qualification and integration gaps |
| 0.3H Advanced industry | Planned: compression, regional ice, fuel, advanced production chains and conservation |
| 0.3I Advanced economy | Planned: deeper supply chains, merchant contracts and physical settlement |
| 0.3J Corporations | Planned: membership, roles, wallets, hangars and faction warfare |
| 0.3K Sovereignty | Planned: territory, infrastructure and NPC conflicts |
| 0.3L Living universe | Planned: persistent independent NPCs, fleets, routing and economic interactions |
| 0.4 Integrated milestone | Planned: integrated balance, full regression, recovery and platform/endurance acceptance |

Next dev83: proceed with resource compression and regional ice/fuel foundations in tested batches, preserve the GUI acceptance baseline, and resolve any newly reported live gameplay issues before RC1. No overall game-completion percentage is assigned because the remaining phases are not weighted or fully specified.

### Resolved defect ART01
Some artwork items fail on the user’s live installation. Diagnostic add-on captures local cache coverage before/after, service probe outcomes and per-item failures. Logs identify 128 PNG IEND validation failures and 37 unresolved names. Repair 1 corrects 35 filament aliases, separates 2 local-only Mechanical Parts blueprint descriptors and normalizes trailing bytes after a structurally valid IEND. Actual response bytes not supplied; user subsequently confirmed successful live re-import. Performance monitoring checked by user, numerical telemetry pending. Preserve the original dev82 player ZIP.

### ART01 repair 1 — 30 November 2026
Windows Node v26.13.1 confirmed in diagnostic. Coverage 1640/1805, service probes 5/5, exact-name probes 4/4. Target 1803 official entries plus two intentionally local-only blueprint entries. Mocked replay passed 1640 preserved + 163 recovered; no network calls on repeat; corrupt/truncated files rejected. ART01 resolved by user-confirmed live re-test. Formal acceptance remains 19/28.

## Dev83 — industrial processing and artwork acceptance

- User confirmed `1803/1803 cache entries available` and `0 failed this attempt`. Close ART01; mappings repaired for reported issues, Windows importer re-test passed. Two Mechanical Parts blueprint variants use local fallbacks. 1805 descriptors overall, 1803 official targets.
- Integrated Fix 1 in source; original dev82 archive retained.
- Added inline read-only station processing quote, volume saved, indicative net value and fee, explicit confirmation with current fee/output/station validation, and whole-block ice refining selection at Tier 52+. Existing five ore compression recipes remain 100:1 by volume.
- Tier 54, save schema and content counts unchanged. No new timers or dependencies.
- 20/20 selected Linux Node 22.16.0 suites passed, including HTTP duplicate replay across restart, all five ore recipes, UI and mocked full artwork import. Historical version-label and official descriptor count assertions updated.
- Prior GUI acceptance 12/12, gameplay 7/16, formal 19/28 retained as historical user acceptance. Dev83 changes need live verification. Complete regression, offline test, endurance and quantitative telemetry remain pending.
- Next: regional ice and physical ice compression with tier-gated catalog and migration, fuel block manufacturing, profitability and industry automation. Remain in 0.3G integration toward 0.3H; not RC1.

## Dev84 GUI checkpoint
Persistent top-bar training progress, active skill/target Roman level, remaining wall-clock training estimate at selected speed, queue count and paused/disconnected/empty states. Numbered queue, compact library, skillbook-required filter, reset, next-level estimates and recent training history; CSS transitions with reduced-motion support. No new content or market tier. Existing simulation and persistence unchanged. Prior dev82 user acceptance (19/28) and artwork pass (1803/1803) remain historical evidence, new SK84-01–10 checks pending. Next: address live UI findings, then regional ice, physical compression, fuel production and advanced industry.
