# EvE-Idle dev146 — agent handover

**Date:** 2026-12-12  
**Repository:** https://github.com/xrizonx/eve-idle-offline  
**Latest verified local build:** `EvE-Idle-v0.3G-dev146.zip`  
**SHA-256:** `0a46b9277f31f77f555f540144379ecbe0bd4c0fb7578aeeaab722ab2adec528`  
**Archive size:** 834,456 bytes; extracted release manifest covers 213 files.

## Release and GitHub status

The local/library dev146 archive checksum matches a fresh calculation. The extracted `Release-Integrity.js` reports 213/213 packaged files valid.

The GitHub `main` head inspected for this handover was `52666dc5d59c3302f08d44f233f7dc22533b52af`, dated 2026-12-02 04:44:13 UTC, with message “Document dev128–dev129 requirements and shared-world roadmap”. Its parent commit describes dev118 runtime consolidation. Therefore the remote source baseline is behind the local dev146 package. Do not claim dev146 runtime source has been published until all manifest files are reconciled and remote verification passes.

The supplied local publisher `Publish-EvE-Idle-dev146.ps1` is stale: its publication note says Dev145 and its commit message says Dev142. Do not run it unchanged. It also expects the exact old base SHA; inspect the current remote head before any push. Never force-push or add hosted CI/CD.

## Product and technical goal

Deliver an offline-first EVE-inspired single-player/private-LAN game with one authoritative shared SQLite gameplay universe. Preserve Windows-native distribution, Node.js 22.13+, built-in `node:sqlite`, one gateway port (8787), LAN-default startup and loopback-only `--local` mode. No Docker, npm install requirement or hosted CI/CD. Keep CPU/RAM and SSD writes low. SQLite owns authoritative gameplay state; every transfer, escrow, reward, loss and recovery must be atomic and replay-safe.

Do not retire the isolated full simulation until shared feature parity and conservation/crash/recovery qualification are proven. There are no legacy saves currently requiring migration, but do not overwrite user data.

## Current systems

- G01–G03 complete: SQLite persistence, gateway/accounts/LAN, shared custody/escrow/price-time market/restart recovery.
- G04–G10 partial: unified shared world; ships/navigation/cargo; mining; fitting/skills/weapons; industry/agents/exploration; corporation/economy; fleets/combat/loss.
- G11 not started: retire isolated simulation only after G04–G10 parity.
- G12 not started: Windows, physical mobile, concurrent LAN and endurance qualification.
- G13 not complete: full source publication and release documentation.

Implemented shared systems include up to 16 owned hulls, same-station boarding, per-ship physical holds, durable timed gate travel, catalog fitting and skill queues, finite mining belts, assigned mining drone bonuses, ore/ice refining, 627 manufacturing recipes, production/research, packaged ship assembly, bounded NPC vendor, direct trades, corporation treasury/tax/audit, ammunition magazines/reload, practice fire, opt-in NPC patrols, persistent damage/bounty/repair, four level-one agents and basic missions, data/relic sites, ice harvesting, invitation fleets, consent-based coordinated gate travel, opt-in lethal patrols, owner-only wrecks, partial recovery and replacement Corvette.

## Evidence

dev146 recorded: 11/11 wreck direct SQLite tests; 10/10 focused live gateway checks; 193/193 inherited extended HTTP regression checks; 216/216 inherited shared SQLite checks across 15 suites; 8/8 synthetic recovery checks; 171/171 JS syntax checks; 213/213 package integrity. Linux Node 22.16.0. Synthetic fixtures, authenticated sessions, restart/replay/authorization and injected transaction failures were used.

Not yet tested/qualified: native Windows, actual physical mobile browser, real 24-hour endurance, hosted CI/CD. Do not overstate these results.

## Roadmap

1. **dev147 — Insurance/defenses:** inspect loss/wallet/fitting/damage paths; implement explicit insurance quotes/policies/expiry; atomic idempotent payout with loss settlement; shield/armour repair, hardeners/resistance, capacitor and cooldowns; server-authoritative tests.
2. **dev148 — Wormholes/gas:** use real system/site data; persistent wormhole connections and stationless exit/travel; gas sites/harvester/skills/ore-hold custody; interruption/depletion/restart tests.
3. **dev149 — Cooperative fleet combat:** shared encounter identity; member consent/target/readiness; server-side weapon/defense/NPC resolution; atomic reward/loot/bounty/mission settlement; 2–8 account concurrency and recovery tests.
4. **dev150+ — parity:** independent drones, multiple asteroids, module effects, auto reload, EWAR, salvage/loot/clone, full missions/LP, scanning/hacking/Abyssals, advanced industry, NPC order book, corp inventory/budgets, warp/autopilot.
5. **G11:** retire isolated runtime only after G04–G10 parity, conservation, rollback, WAL/crash/restart tests.
6. **G12:** Windows 11, desktop/mobile, actual same-LAN phone, concurrency and endurance/resource benchmarks.
7. **G13:** publish every manifest source file and current goals/docs, verify remote main and downloaded source; no force push/hosted CI.

## Safe agent workflow

1. Read `goal.md`, README, CHANGELOG, ROADMAP, SHARED-ECONOMY and RELEASE-QUALIFICATION.
2. Verify dev146 SHA-256 and run `node Release-Integrity.js`.
3. Work from a copy; run focused tests before edits; use temporary data and a non-conflicting port.
4. Implement a coherent milestone with server-side validation, atomic transactions and idempotent receipts.
5. Run direct SQLite, authenticated HTTP, cross-account, restart, fault-injection and full regression. A timeout is incomplete, not PASS.
6. Update goal.md only with measured evidence. Keep player ZIP clean; keep developer evidence separate.
7. Build ZIP, checksum and verify extracted manifest. Reconcile GitHub source carefully; inspect the publisher before use.
8. Report exact completed items, test environment, blockers and unverified Windows/mobile/endurance work.

## Ready-to-paste continuation prompt

Continue development of xrizonx/eve-idle-offline from the v0.3G-dev146 baseline. Verify the archive SHA-256 and Release-Integrity.js; read goal.md and release docs; inspect GitHub main and reconcile source provenance. Treat dev146 as a development checkpoint, not RC1. Implement dev147 insurance and active defensive/capacitor module effects, then follow the roadmap with actual code and tests. Preserve SQLite authority, port 8787, LAN-default startup, Node 22.13+, no Docker/npm install/hosted CI/CD, low background work/SSD writes and all user data. Keep isolated simulation until G04–G10 parity. Every transfer/reward/loss must be atomic and replay-safe. Run focused/full regression, cross-account, restart, rollback and package-integrity tests. Do not claim Windows/mobile/endurance tests unless actually performed. Update goal.md, build clean player ZIP, checksum, separate evidence and safe publisher. Do not run the stale dev146 publisher unchanged; never force-push. Report exact status and blockers.
