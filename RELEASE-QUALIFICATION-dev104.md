# Dev104 release qualification and regression triage

Runtime: Linux Node.js 22.16.0, no hosted CI. Dev103 checksum verified. First broad inventory: 160 executable test scripts attempted, excluding four fixture modules. 119 passed, 41 nonzero. The broad run intentionally exposed inherited tests rather than hiding them. Corrections confined to tests: header version expectations, catalogue totals where assertions used the full current catalogue, current UI helper mocks, duplicate fixed HTTP port collision (dev40/dev47), deterministic synthetic 64/512-pixel PNG fixtures for the mocked importer. The first-run logs are retained. No gameplay assertion was removed; older migration/audit tests requiring archived code were not marked successful.

42 rerun suites including new onboarding and health collector tests: all 42 exit 0. Combined latest outcome: 154/161 executable scripts pass (755 PASS statements in successful scripts); 7 unresolved archived-only scripts. These are not claimed as full-suite success. The five archived migration tests require an explicit old source argument; two historical dev89 comparison scripts expect ../old/EvE-Idle and its fixture. Fresh-pilot-only policy does not need them for the current candidate, but they remain unqualified. Full end-to-end release qualification still pending.

- test-v03g77-migration.js: old dev76 game path required.
- test-v03g78-migration.js through test-v03g81-migration.js: archived version directories and fixture helpers required.
- test-v03g89-audit.js and test-v03g89.js: historical dev88 comparison tree required. Current seeded-market tests separately pass 5,299 round trips and 21 processing paths.

Mocked art importer: 1,813/1,813 using synthetic PNGs and mock ESI; no external download or live art validation. Current Windows launcher execution, browser appearance and accessibility testing, 24-hour endurance, physical disk measurements, distribution rights, and broader gameplay integration remain open. Server and gameplay engine are unchanged from dev103. Optional health collector does not start automatically and writes only to its explicitly created report.

All original and rerun logs, combined results, modified test sources and synthetic fixtures are included in the developer evidence ZIP. Source-test count excludes fixture-only scripts. PASS statement count is not a count of individual assertions.
