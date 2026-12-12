# EvE-Idle development goals — dev146 baseline

**Baseline:** v0.3G-dev146  
**Prepared:** 2026-12-12  
**Source archive SHA-256:** `0a46b9277f31f77f555f540144379ecbe0bd4c0fb7578aeeaab722ab2adec528`

This is the persistent acceptance checklist. Update it after each build using actual test evidence. Do not equate SQLite snapshot storage with unified gameplay or mark a system complete until the shared implementation has feature parity. Do not delete the isolated full simulation until its replacement is qualified.

## Product invariants

- Windows-native distribution; Node.js 22.13+ using built-in `node:sqlite`.
- One external gateway port, default 8787. LAN-default startup; `--local` forces loopback-only.
- No Docker, no npm install requirement, no hosted CI/CD.
- SQLite is authoritative for server gameplay persistence. Static catalogs, browser preferences and diagnostics may remain JSON; no authoritative JSON saves.
- Every transfer, market fill, reward, loss and recovery must be atomic and replay-safe. No duplicated ISK/items, negative balances, cross-account access or client-controlled completion times.
- Minimize CPU/RAM and SSD writes; avoid unnecessary timers and polling.
- Preserve existing gameplay and user data. No legacy saves currently require migration, but never overwrite a user's data directory.
- Do not claim Windows, physical mobile-browser or endurance qualification from Linux tests.

## Acceptance gates

- [x] **G01 — SQLite persistence:** authoritative gameplay persistence in SQLite; no JSON gameplay save files.
- [x] **G02 — Gateway/accounts/LAN:** single LAN-default gateway, authentication, three pilot slots, session isolation and open registration.
- [x] **G03 — Shared custody/market:** shared custody, escrow, atomic price-time matching and restart recovery.
- [ ] **G04 — Unified shared world:** shared SQLite gameplay and one pilot mode. Shared mode and isolated full simulation still coexist.
- [ ] **G05 — Ships/navigation/cargo:** up to 16 owned hulls, same-station boarding, physical per-ship holds, durable timed gate travel, location-specific stock transfers, packaged hull assembly and guarded reverse packaging. Full warp/route parity, acquisition rules, safety and complete loss/insurance parity remain.
- [ ] **G06 — Mining/resources:** finite shared belts, depletion/respawn, fitted yield and skill bonuses, persisted cycle quantity, assigned mining-drone bonuses and physical ore holds. Independent drones, multiple asteroid targets, hull-specific yield, automation and full ice/gas parity remain.
- [ ] **G07 — Fitting/skills/weapons:** canonical fitting, module custody, skill requirements, persistent training and queue, ammunition magazines, reload/cooldown and practice fire. Active module effects, auto reload, weapon groups, capacitor/heat, defensive/EWAR, combat drones, attributes and full skill parity remain.
- [ ] **G08 — Industry/agents/exploration:** 627 catalog recipes, concurrent production, ME/TE research, packaged ship assembly, four level-one agents, basic security/procurement missions, LP/standing, shared data/relic sites and ice harvesting/refining. Full supply chains, copy/invention, facility economics, full mission catalog, scanning/hacking, wormholes and gas remain.
- [ ] **G09 — Corporation/economy:** bounded NPC vendor, direct single-asset trades, corporation treasury, deposits/owner withdrawals, sales tax and audit. Delegated budgets, corporation inventory, bounty tax policy, full NPC order book, multi-stack trades and economic balancing remain.
- [ ] **G10 — Fleets/combat/loss:** opt-in NPC patrols, persistent layered damage, server-calculated shots, bounties, retreat/repair, invitation fleets and consent-bound gate travel. Dev146 adds opt-in lethal patrols, owner-only wrecks, partial recovery, NPC salvage drops and atomic replacement Corvette. Defensive effects, insurance, salvage modules, loot balancing, shared fleet encounters and PvP remain.
- [ ] **G11 — Retire isolated simulation:** only after G04–G10 parity, conservation, transaction, crash and recovery tests. Preserve static catalogs and artwork.
- [ ] **G12 — Qualification:** Windows-native, desktop/mobile GUI, actual same-LAN phone/browser, concurrent LAN load, 1-hour and target 24-hour endurance with CPU/RAM/SQLite/WAL/SSD measurements.
- [ ] **G13 — Publication:** full source publication, manifest verification and current release documentation on GitHub; no hosted CI/CD.

## Next development roadmap

### dev147 — insurance and defensive modules
1. Inspect existing loss, wallet, fitting, damage, wreck and kill-history paths.
2. Implement explicit insurance quote, purchase, expiry and coverage policy.
3. Settle insurance atomically and idempotently with ship loss and recovery; test uninsured and expired policies.
4. Implement active shield/armour repair, hardeners/resistance, capacitor consumption and cooldowns from canonical module definitions.
5. Add server-authoritative combat, UI and replay/restart/fault-injection coverage.

### dev148 — wormholes and gas
1. Reuse actual system/signature/site data and documented travel rules.
2. Add persistent shared wormhole connections and stationless travel/exit.
3. Add gas sites, harvester fitting/skills, gas-hold custody and extraction cycles.
4. Test expiry/depletion, interruption, loss/recovery and restart.

### dev149 — cooperative fleet combat
1. Add shared fleet encounter identity and member target/readiness/consent.
2. Resolve weapons, ammo, capacitor, defenses and NPC retaliation server-side.
3. Settle damage, loot, bounties, mission progress and receipts atomically.
4. Test 2–8 accounts, simultaneous actions, disconnects, restart, replay and rollback.

### dev150+ — feature parity
- Independent mining/combat drones, multi-asteroid targeting, hull-specific extraction and automation.
- Weapon groups, auto reload, EWAR, capacitor/heat, attributes, full skills and module effects.
- Salvage, probabilistic loot, clone/pod, full agent/mission catalog, LP store, scanning/hacking, gas, wormholes and Abyssals.
- Advanced industry/research/copy/invention, facility fees, full NPC liquidity, multi-stack trade, corporation hangars/budgets, full travel/autopilot.

### G11 — unified engine
Do not retire isolated mode until G04–G10 have feature-by-feature parity. Prove ISK/asset conservation across all transfers/rewards/loss/recovery; pass crash/power-loss/WAL recovery and migration tests; ensure every isolated-only action has a shared replacement or explicit deprecation decision. Then remove obsolete runtime paths while retaining rollback tooling.

### G12/G13 — qualify and publish
Qualify Windows 11 Node 22.13+, real desktop and physical mobile browsers, concurrent private-LAN accounts, 1-hour smoke and target 24-hour endurance. Measure CPU/RAM/SQLite/WAL/SSD writes. Reconcile GitHub source provenance, publish the verified source package, verify remote main and downloaded source. Never force-push or introduce hosted CI/CD.

## dev146 evidence and limits

- 11/11 new wreck direct SQLite self-tests.
- 10/10 focused live gateway checks.
- 193/193 inherited extended HTTP regression checks.
- 216/216 inherited shared SQLite checks across 15 suites.
- 8/8 synthetic SQLite recovery checks.
- 171/171 JavaScript syntax checks.
- 213/213 packaged files passed release-integrity verification.
- Linux Node.js 22.16.0. Synthetic fixtures, authenticated sessions, restart, replay/authorization and injected transaction failures were exercised.
- Not qualified: native Windows acceptance, physical mobile/browser visual testing, actual 24-hour endurance or hosted CI/CD.

**Release state:** dev146 is a development checkpoint, not RC1. The archive checksum above is independently verified. Keep the detailed handover and test evidence with the release bundle.
