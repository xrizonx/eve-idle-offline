# Dev115 — release qualification and HTTP diagnostics

Feature freeze retained; no changes to game rules, economic prices, save schema, artwork importer or 60-second routine persistence. Baseline dev114 ZIP SHA-256 verified before changes.

## Actual preliminary Windows evidence
The uploaded dev114 health.jsonl contains 12 successful samples and one initial failed connection. The collector was stopped; elapsed between successful samples is 664.48 seconds. Native Windows Node v26.13.1, stable server session, no new game/save errors, and 11 additional save commits. HTTP error counter increased by 3 between samples 8 and 9; the old format does not identify HTTP statuses or endpoints. Seven idle, three exploration, one combat and one salvage activity sample; no active jobs or missions. This is preliminary evidence only, not a representative 24-hour run. No raw telemetry from the user's machine is distributed in the player build.

## Dev115 changes
- HTTP error diagnostics split ordinary 4xx rejections from non-deferred 5xx server failures. Fixed counters by status and route category; at most 32 recent entries (timestamp, sequence, status, fixed route category). No raw URLs, query strings, request bodies, tokens, pilot names, or save content. Expected catch-up 503 responses remain tracked separately by the existing deferred counter and excluded from HTTP error totals.
- Settings health panel shows both counts and last five recent responses on manual refresh; no new polling. Older telemetry uses an explicit unavailable label.
- The optional Release-Qualify runner waits up to 120 seconds for the current-build server, ready simulation and initialized CPU/event-loop metrics before starting collection. Readiness evidence is saved separately. Wrong build or failed catch-up aborts; timeout does not silently claim qualification. Direct Release-Health retains its diagnostic behavior, including counting initial connection failures.
- Collector retains fixed diagnostic metadata and active research/encounter samples. Report validates counter consistency, rejects new non-deferred HTTP 5xx failures and summarizes observed activity and jobs/missions/research/encounters. 4xx responses are reported for manual review rather than automatically treated as crashes. Snapshots do not prove uninterrupted representative gameplay. Older dev114 files cannot qualify dev115.
- No additional server timers, background polling, dependencies, routine disk writes or persistent save fields. Diagnostic data is held only in memory; optional evidence collection writes its own JSONL.

## Acceptance
18/20 baseline gates implemented (90% by equal gate count). V1-14 remains partial, V1-20 moves from open to partial on actual dev114 preliminary Windows evidence. No gate completed on the basis of that short run. Actual dev115 Windows rendering, live artwork, representative 24-hour telemetry, physical disk/browser measurements, recovery and distribution-rights review remain required. No public/stable release approval. Linux Node 22.16.0 tests are not Windows certification.
