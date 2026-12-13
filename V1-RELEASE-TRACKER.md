# EvE-Idle — v1.0 release tracker (dev132 update; dev99 baseline retained)

Proposed scope: a complete, stable Windows-native single-player offline EVE-inspired game, not retail EVE parity or a public multiplayer server. The existing roadmap through v0.4 is retained; v0.4 is an integrated milestone, not v1.0. This tracker is a proposed definition of done introduced at dev99 and should be updated with evidence each release. It is not a schedule or an estimate of labor remaining.

## Current score

18 of 20 gates meet their baseline implementation criteria (90% by equal gate count). Two are partial; none is wholly open. A baseline gate marked implemented is not a claim of final cross-feature Windows qualification. Final v1 requires all 20 gates accepted, including the integrated qualification gates. All gates are counted equally; remaining gates differ substantially in effort. Historical confirmations are retained, not treated as current-build live tests.

| ID | Gate | Status | Acceptance criterion / remaining work |
|---|---|---|---|
| V1-01 | Original content catalogue | Implemented | 233 original curated hulls; 266 total playable hulls and original content targets achieved. |
| V1-02 | Core pilot and progression | Implemented | Pilot, travel, dock/undock, skill training and basic progression playable. |
| V1-03 | Combat and PvE | Implemented | Baseline combat, agents/missions, loot, salvage and encounter mechanics present. |
| V1-04 | Resource gameplay | Implemented | Finite ore, ice, gas, drones, mining holds, processing and mining automation present. |
| V1-05 | Fitting and ship management | Implemented | Slot/fitting, inventories, specialized holds and training restrictions present. |
| V1-06 | Basic economy | Implemented | Tier 56 finite market orders, taxes, escrow, history and liquidation present. |
| V1-07 | Basic industry | Implemented | Blueprints, research, manufacturing, planetary production, fuel recipes and powered jobs present. |
| V1-08 | Logistics | Implemented | Physical cargo transfers, hauling automation and route forecasts present. |
| V1-09 | Core GUI workspaces | Implemented | Activities, market, industry, fitting, skills and navigation available; modern layout and reduced-motion support present. |
| V1-10 | Persistence baseline | Implemented | SQLite snapshots, startup, save, restart, corruption refusal and recovery pass on Linux test runtime. Windows release checks separate. |
| V1-11 | Advanced industrial execution | Implemented | Dev101: opt-in priority-ordered local manufacturing chains execute using physically delivered intermediate goods. Three-stage component-to-hull chain, no unnecessary procurement, save/reload and HTTP replay tested. Dev102: explicitly authorized physical cross-station supply shipments from remote station stock can resume a local downstream plan after actual delivery and a fresh material check. Partial deliveries stop safely. Dev105: bounded, explicitly authorized sequences of up to eight physical shipments for the same next batch, with fresh shortage checks, no purchases during shipping, pause and exhaustion protection. Multi-station/multi-commodity production tested. Dev106: independent paid mining sorties consume shared finite local deposits and deliver to a corporate hangar even when the pilot travels. Dev107: actual corporate finite ore extraction, station transfer, refining, fuel-powered manufacturing, reload, delivery and market sale tested as one integrated workflow. Mining fees scale with local ore reference value, verified at Jita, Perimeter and Urlen. Baseline advanced-industry gate implemented; broader economic and Windows qualification remain separate. |
| V1-12 | Economic balance | Implemented | Dev100: 15 hull price outliers corrected; zero of 627 exceed 3x nominal input cost in seeded Jita. Seven seeded markets pass 5,299 immediate resale checks. Dev105: after Tier 56 Jita order rotation, finite mineral ask capacity covers each of the four nominal heavy assault recipes individually; no forced book rewrite or price or bid-depth increase. After one rotation, 11,575 complete NPC same-system comparisons at 1, 10, 100 and 1,000 units were nonprofitable; 9,621 lacked complete depth. Dev108: 14 simulated Tier 56 market rotations with regional events, NPC vessels and merchant navigation enabled, daily save validation and 48,448 complete nonprofitable one-unit same-system comparisons; 25,738 unavailable. Dev109: 265 packaged hull types, 5,565 seeded acquisition-plus-insurance quote comparisons across seven markets and three tiers; all lose ISK on destruction. Dev110: actual purchased Astero insured loss in all three tiers verifies one payout and removal of destroyed cargo cost records. Dev111: 112 full-depth invention scenarios; three real failed/successful invention-to-sale chains; 627 blueprint economics rows, 333 full-depth five-run baskets; 729 complete max-ME material/insurance quote comparisons all negative on destruction. Three regional snapshots: 20,520 high-security complete and 51,300 higher-risk complete, 2,347 positive higher-risk comparisons; 23,562 unavailable. Actual regional trade and default mining, courier and combat income tested. Baseline economic review criterion implemented; not proof of every possible strategy or lifetime profitability. |
| V1-13 | Economic provenance | Implemented | Dev100: verified station compression cost and fees carried to sales; partial raw refining consumption retains remaining known raw cost. Dev103: multi-output station refining allocates verified input and fee costs by relative output reference value; actual taxed sales, reload and compression-to-refining chains tested. Dev108: verified corporate mining sortie fees and known shared-hangar transfer costs are conserved through partial transfers, sale and refining/manufacturing. Dev109: isolated automated hauling batches retain acquisition cost through reload, delivery and sale; new posted market orders preserve reserved cost, allocate broker/relisting fees to executed fills, and return unfilled stock cost on cancellation or expiry. Dev110: ordinary manual transfers among active/inactive cargo and specialized holds, interstation travel, bulk unload, direct cargo sales and baskets, personal ore and ice extraction and onboard refining verified. Explicit direct-cost scope: advanced-market known acquisition, direct processing/manufacturing fees, executed order fees and paid corporate sorties; personal extraction has zero direct acquisition cost, not zero total expense. No claim of full accounting for loot, legacy stock, fitted assets/ammunition, blueprint capital/research/invention, labor, insurance, repairs, unsuccessful sortie fees, or lifetime profit. Unknown mixes and unsupported transformations remain uncosted; bounded ledgers may evict old records. This meets original dev99 acceptance criterion (explicitly constrain accounting scope). |
| V1-14 | Art and presentation qualification | Partial | Previously 1,803 live-confirmed imports; verify 1,813 current targets, all ten new entries, layout, accessibility and animation behavior. |
| V1-15 | Corporations | Implemented | Dev106: one offline player-led corporation, NPC roster with miner/reserve roles, treasury and shared station hangar, finite paid mining contracts, permission checks, dissolution, replay and reload tests. Baseline single-player scope only; integrated and Windows qualification remain separate. |
| V1-16 | Sovereignty | Implemented | Dev107: bounded offline corporation influence over eligible low/null-security station systems, paid local campaigns, actual pirate victories, explicit claim, hostile pressure and defense, expiry/loss/relinquishment, dissolution guard, save/reload and HTTP replay tested. No retail sovereignty parity, exclusive station/gate access, passive ISK or independently simulated rival fleets. |
| V1-17 | Living universe | Implemented | Dev108: opt-in deterministic 25-simulation-minute rotating regional advisories affect real NPC miner and convoy dispatch and optional belt encounter probabilities in eligible low/null-sec systems. In-flight cargo settles normally; no passive ISK or artificial resources. Actual market and patrol processor tests, simulation clock, persistence and HTTP replay pass. Combined with existing independent NPC market traffic and territorial conflict, this meets the bounded offline baseline; independent rival fleet AI and broader integration are not claimed. |
| V1-18 | Release onboarding and UX | Implemented | Dev104: state-derived five-objective Flight guide, workspace links, recovery guidance, Windows launcher version checks, START-HERE.md and actual fresh-pilot progression / reload tests. Existing settings retained. Windows visual and launcher execution acceptance is still V1-14/20. |
| V1-19 | Integrated functional qualification | Implemented | Dev104: 154 current/repaired suites pass; 7 archived-only tests failed to load missing fixtures or arguments (not qualified). 160 initial suites run, 119 passed, 41 failed; 42 reruns including two dev104 tests all pass. Remaining: explicit end-to-end qualification across all features, security/invariant review and blocker triage. Dev109: 46 selected suites pass including HTTP local origin, host, token, content type, body size and property validation plus replay; full historical and cross-feature qualification remain open. Do not count historical tests as passing. | Dev111: 184/184 supported executed suites and 819 PASS statements, including genuine fresh-pilot training/mining, 56 market tiers, NPC activity, independent corporation mining during travel, processing/manufacture/sale and reload. Current security boundary, replay, save/invariant and feature regressions pass; eight archived migration/source scripts remain outside fresh-start scope. Baseline integrated qualification implemented, native Windows acceptance separate; not a comprehensive security certification.
| V1-20 | Windows performance and release | Partial | Dev104 optional Release-Health.js collector implemented and short-tested; fresh Windows-native install, artwork import, responsive GUI, at least 24-hour representative endurance run with CPU/RAM/disk measurements, clean stop/restart and recovery; no unresolved critical/high severity defects. | Dev111 adds optional offline Release-Report.js; synthetic checks and real short-run rejection tested, full native telemetry not collected.

## Proposed release sequence (not a time commitment)

- dev100: hull price balance and station compression cost provenance implemented; advanced industry qualification remains open. Dev101+: multi-stage industrial execution and release onboarding; qualify v0.3H before advancing the milestone.
- v0.3I: advanced economy, regional market balance, provenance and long-running economy checks.
- v0.3J: offline corporation foundation and gameplay.
- v0.3K: territorial control / sovereignty.
- v0.3L: living-universe integration.
- v0.4: integrated gameplay milestone and end-to-end fresh-pilot scenarios.
- Post-v0.4 alpha/beta: onboarding, complete test inventory, Windows native validation, measured performance, defect closure and release candidate.
- v1.0: all accepted gates; stable installer/archive, docs, release notes, rollback/recovery and no unresolved critical/high-severity defects.

Performance qualification target: use the intended Windows Ryzen 9 5900X / 64 GB host, collect per-process CPU, RAM, disk writes and responsiveness under representative gameplay and offline catch-up. Establish measurable ceilings from a baseline before accepting performance. No benchmark results or completion dates are implied. Maintain no Docker, no hosted CI/CD, fresh-pilot-first development, bounded state and existing routine 60-second persistence.

## Dev100 change record

No additional acceptance gate fully closed; 10 implemented, 4 partial, 6 open (50% by count). Price outliers decreased from 15 to zero in the defined seeded audit; compression cost attribution implemented. These are concrete sub-gate improvements, not completion of the larger economic gates. The proposed scope and gate definitions remain unchanged.

## Dev101 change record

No gate newly closed; 10 implemented, 4 partial, 6 open (50% by count). Local staged production executed successfully; no claim of automated cross-station delivery, reserved future output, or independent mining fleet implementation. Seeded regional and processing regressions passed.

## Dev102 change record

No gate newly closed; 10 implemented, 4 partial, 6 open (50% by count). Cross-station supply execution now works for individual explicitly authorized shipments, including physical pickup, delivery, plan resumption, restart and replay protection. It does not autonomously chain multiple shipments or purchase missing stock. Regional and processing audit regressions passed.

## Dev103 change record

No gate newly closed; 10 implemented, 4 partial, 6 open (50% by count). V1-13 advances through multi-output refining cost conservation and preview; unknown inputs and unknown-stock mixtures remain uncosted. No general cargo provenance or mining cost attribution is claimed. Regional and processing market regression checks passed.

## Dev104 change record — release-first

V1-18 baseline implementation complete; V1-19 moves from open to partial. 11 implemented, 5 partial, 4 open (55% by count). Keep the 20 gate definitions unchanged. 154 current/adjusted suites passed; seven historical scripts could not run because required archived sources/arguments were absent. This is not an exhaustive integration pass. Synthetic mocked artwork 1,813/1,813 passed; not actual live downloads. No Windows-native execution or 24-hour measurement yet. Keep v0.3G candidate feature-frozen for qualification; do not call it a stable v1 or silently remove corporations, sovereignty, living universe, advanced industry or economic requirements. Before public distribution review third-party assets, licensing and notices. Next close the remaining required gameplay scope and qualification gates; avoid decorative or optional additions unrelated to a release gate.

## Dev105 change record — industry and economy blocker closure

Two required subtasks closed: bounded multi-shipment coordination (V1-11) and the identified four heavy assault nominal material-depth deficiencies after Tier 56 Jita daily rotation (V1-12). Full gates remain partial. No gate promoted: 11 implemented, 5 partial, 4 open (55% by count). 49 selected suites pass (128 PASS statements), including new physical multi-commodity shipment, paused/exhausted/invalid authorization, reload/replay, and post-rotation bulk market tests. Dev104's wider 154/161 results are historical, not a current full run. Windows and artwork/endurance gates remain outstanding. Prioritize independent mining support, remaining economic provenance, corporations, sovereignty and living universe; no decorative scope expansion. Fresh-pilot-first; retain normal persistence.

## Dev106 change record

V1-15 baseline implementation promoted to implemented; V1-11 advances but remains partial. 12 implemented, 5 partial, 3 open (60% by equal gate count). Corporate mining is a timed contract abstraction, not individually simulated NPC ship flight or fleet AI. Targeted corporation gameplay, HTTP restart/replay, and GUI markup tests passed; wider regression did not finish within the available test window. Windows and final qualification remain outstanding.

## Dev107 change record

V1-11 and V1-16 baseline implementation promoted: 14 implemented, 4 partial, 2 open (70% by equal gate count). Actual combat-driven sovereignty and defense/loss are implemented; broader living-universe NPC simulation remains open. Regional mining contract fee scaled to one third of maximum reference ore value (minimum 1,000 ISK); Jita unchanged. Integrated corporate ore-to-powered-production-to-sale test passed. 37 selected suites pass (91 PASS statements), plus one new industry integration suite (2 PASS statements); affected corporation and territory suites rerun successfully after final fee adjustment. Prior dev106 timed-out gameplay suites all passed in this selection. Full economic provenance, dynamic economic balance, visual/art qualification, integrated release qualification, living universe and Windows performance remain outstanding. No Windows execution or live art claim.

## Dev108 change record

V1-17 baseline implemented; 15 implemented, 4 partial, 1 open (75% by gate count). Corporate mining and shared hangar cost provenance and 14-day market simulation advance V1-12 and V1-13 without closing them. Windows, art, broader integrated qualification and final release acceptance remain outstanding.

## Dev109 change record

15 implemented, 4 partial, 1 open (75% by equal gate count). Automated hauling and posted order cost provenance advance V1-13; insurance quote audit advances V1-12; targeted HTTP boundary and replay tests advance V1-19. No new gate closed. Fresh-pilot-first, manual cargo/mining cost and actual Windows/art/endurance qualification outstanding.

## Dev110 change record

V1-13 baseline promoted under original explicitly bounded accounting criterion; 16 implemented, 3 partial, 1 open (80% by equal gate count). Manual and personal extraction cost attribution and actual insured-loss tests pass; no claim of total operating profit, lifetime reporting, or complete balance. Fresh-pilot scope retained.

Current-build regression: 178/178 executed suites, 803 PASS statements; eight archived-source scripts excluded from fresh-pilot scope and four helper scripts not executable tests. Twenty-one outdated version header assertions corrected and rerun, original logs preserved. Seven clean-extraction checks pass. V1-19 remains partial pending final integrated acceptance.

## Dev111 change record

V1-12 and V1-19 baseline implemented: 18 implemented, 1 partial, 1 open (90% by equally counted gates). 184 supported suites / 819 PASS statements, 131 syntax checks, eight clean extraction checks. The project now enters a feature-freeze candidate stage. V1-14 and V1-20 still require live Windows/art/visual/accessibility/24-hour telemetry and distribution-rights review. No stable-release claim or expansion of v1 scope.

## Dev112 change record

18 implemented, 1 partial, 1 open (90% by equally counted gates). V1-14 advances through keyboard focus restoration and read-only cache verification; actual browser navigation was blocked by environment policy and actual art was not imported. V1-20 advances through launcher exit-code handling, build-bound telemetry validation and offline preflight; native Windows/endurance/manual acceptance remain open. 48 selected suites / 106 PASS statements; 132 syntax checks. Dev111 full-suite results remain historical. Feature freeze retained; no game logic or save format changes.

## Dev113 change record

18 implemented, 1 partial, 1 open (90% by equally counted gates). V1-20 advances through package-integrity verification, process-session identity, monotonic-clock checks and consolidated evidence collection. No gate promoted; actual Windows, artwork, accessibility, endurance and rights evidence still required. Feature freeze retained; only server health metadata changed in the server, no game logic or save format changes.

Current dev113: 49 selected suites / 110 PASS statements, 134 syntax checks, 12 clean extraction checks, all 277 manifested package files verified. Mock art and synthetic telemetry are not live Windows evidence.

## Dev114 change record

18 implemented, 1 partial, 1 open (90% by gate count). V1-14 advances through fixing the CSP blocking inline dynamic fitting and progress styles. V1-20 advances through bounded lazy legacy artwork delivery, static ETags and CPU sampling baseline correction. Synthetic benchmark and current-build tests are not live Windows acceptance. No gate promoted. No new gameplay or save schema. Feature freeze retained.

## Dev115 change record

18 implemented, 2 partial, 0 open (90% by equally counted gates). Actual dev114 Windows Node 26.13.1 short run: 12 successful samples, 1 failed initial connection, 664.48 seconds between successful samples, no restart or new game/save errors, 3 unclassified HTTP errors. V1-20 advances to partial; no gate promoted to complete. Dev115 adds bounded, privacy-minimal HTTP status/route diagnostics, existing health panel display, readiness-gated qualification and report validation. Full native endurance and presentation acceptance remain mandatory.

## Dev116 change record

18 implemented, 2 partial, 0 open (90% by equal gate count). Action response construction now precedes publishing state and request receipt; targeted internal failures return HTTP 500 with diagnostic counters. Fault-injection confirms no uncommitted action or receipt survives a failed response build, and retry/replay succeed. Seven isolated recovery checks use actual persistence, locking and backup routines; qualification runner saves their evidence before sampling. Readiness-to-first-sample session mismatch rejects the run. No gameplay scope expansion, no new gate promoted. Actual Windows endurance, visual/artwork and distribution-rights acceptance remain required.

## Dev117 change record

18 implemented, 2 partial, 0 open (90% by equal gate count). Linked Level 3 Solutions copyright name to the requested Facebook URL with isolated new-tab navigation, no referrer, visible keyboard focus and original CCP attribution retained. Strengthened per-interval telemetry clock agreement; targeted synthetic checks reject transient clock anomalies even when endpoints match. No gate promoted. Actual current-build Windows, artwork, visual, endurance and distribution-rights acceptance remain required.

## Dev118 change record

Documentation and package cleanup only. All historical evidence is preserved in prior archives and Git history. No gate status changes; 18/20 implemented, two partial.

## Dev119 change record
Read-only package audit added; acceptance gate count unchanged. No new gameplay or save schema changes.

Dev130: isolated market escrow and settlement prototype qualified in synthetic tests only; no change to baseline gate counts or live multiplayer readiness.
