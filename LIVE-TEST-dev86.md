# EvE-Idle dev86 — Acceptance record and live checks
30 November 2026. User instructed “mark all checks as completed” and confirmed server saves. Historical interactive live acceptance recorded as user-confirmed, not independently reproduced. This applies to previous releases, not untested dev86 changes. No detailed endurance measurements or evidence of a fresh exhaustive automated regression supplied.

| Prior checklist | Completed | Evidence |
|---|---:|---|
| GUI01–12 | 12/12 | User-confirmed |
| GAME01–16 | 16/16 | User-confirmed |
| Dev83 processing/upgrade | 6/6 | User-confirmed |
| Dev84 skills | 10/10 | User-confirmed |
| Dev85 fitting/telemetry | 9/9 | User-confirmed |
| Artwork | 1803/1803 | User reported zero failures; two local fallbacks intentional |
| Save/restart | Complete by user report | Server already saves |
| Prior additional live checklist items (one-hour/24-hour, performance, offline, recovery) | Marked complete per blanket user confirmation | No measured times or telemetry supplied; independent qualification not certified |
| Complete automated regression | Outstanding as independent development gate | Selected suites are not exhaustive |

## New dev86 live tests
- [ ] Tactical mode: compact overview displays actual targets and distances; detailed cards available.
- [ ] Sort by nearest, lowest HP %, name; target identity and selected lock do not change.
- [ ] Lock, select and unlock; selected panel shows actual shields, armor, hull, HP and capacitor.
- [ ] Weapon activation disabled until completed selected lock; active weapon can deactivate.
- [ ] Station cargo, resource hold, recovery and stock each show 25 stacks/page; Next/Previous work independently, filters reset paging.
- [ ] Grid and list views; check matching volume, transfers and sales, narrow window/Focus mode.
- [ ] Restart with copied existing save; prior training, fittings, artwork and market remain intact.

Use a backed-up save and art cache; never run two servers against the same save directory. Record screenshots and console errors if any. No new tier required.
