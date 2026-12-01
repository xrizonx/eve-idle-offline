# Dev114 release qualification — feature freeze

## Changes

- Corrected the restrictive CSP that blocked in-game inline CSS properties for circular fitting slots and dynamic progress bars. Only style attributes are explicitly allowed; scripts and stylesheet elements remain restricted to same-origin, objects and base elements disallowed. Actual browser rendering still requires live validation.
- Legacy imported ship, skill, module and market image buffers are no longer retained permanently by the server. Startup validates images and records SHA-256, MIME and size limit. Serving performs a bounded read and digest verification, rejects missing, changed or oversized files, and releases the file handle. Official digest-addressed art uses the same bounded serving path. Static resources have strong ETags and conditional GET (no-cache means revalidate, not no-store). Gameplay state remains no-store. Official artwork URLs retain immutable caching. This trades some legacy disk reads and hash computation for lower retained memory; no new disk writes.
- Corrected the CPU sampling baseline to exclude accumulated CPU time before the sampling timestamp. Current-build telemetry identity updated.
- No gameplay, catalogue, prices, save format, routine persistence, importer, app.js or stylesheet changes. No new timers, polling or dependencies.

## Controlled benchmark

Both dev113 and dev114 idle Linux Node.js 22.16.0 processes loaded the same 48 structurally valid synthetic 512×512 PNGs, each enlarged with a 1 MiB text chunk. Total image bytes 50,500,704. A benchmark-only forced GC preceded the single idle sample; the game itself does not use this flag or probe. Both served identical image bytes. Results (MiB):

| Metric | dev113 | dev114 |
|---|---:|---:|
| RSS | 112.02 | 62.48 |
| Retained ArrayBuffers | 48.73 | 0.57 |
| Used JS heap | 16.61 | 16.62 |

This is a synthetic legacy-art workload, not typical artwork sizes, a Windows benchmark, a real-time gameplay performance test or proof of general CPU reduction. Official artwork was already read on demand in dev113. Current-build browser visual validation remains outstanding.

## Acceptance state

18/20 baseline implementation gates (90% by equal gate count). V1-14 and V1-20 still require real Windows artwork, UI, accessibility, representative 24-hour telemetry, physical disk/browser measurements, recovery and rights review. The dev113 ZIP sidecar was not available in this session; its complete 277-entry internal manifest verified before modifications, not an independent publisher authenticity check. No stable/public release approval. The current dev114 archive includes a new checksum.

## Current-build qualification results

- 188/188 completed regression suites: 50 selected plus 138 additional previously supported fresh-pilot suites; 836 PASS statements. Eight archived/migration tests and any other scripts outside these selected lists are not claimed.
- 134/134 production JavaScript syntax checks.
- 12/12 clean extraction smoke checks: package verification, startup, real event activation, collector, report, preflight, evidence generation, overwrite refusal, shutdown/backup, restart/session change, corrupt save refusal, recovery.
- Five additional PASS statements from repeating the new HTTP artwork test in a separately extracted release. These repeat the targeted test and are not counted as new distinct suites. Mocked art import 1,813/1,813. Real clean cache remains empty until imported.
- All 281 manifested files verified in the extracted package. All 278 baseline archive paths retained (four new documents; nine changed files including manifest). No imported art or pilot data in player ZIP.
- Linux Node.js 22.16.0 only. Existing version assertions adjusted for DEV114; no gameplay assertions relaxed. No browser rendering or actual Windows acceptance established.
