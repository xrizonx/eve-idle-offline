# EvE-Idle Offline

Independent offline EVE-inspired fan project. Copyright 2026 [Level 3 Solutions](https://www.facebook.com/profile.php?id=61590414167510). EVE artwork and related intellectual property belong to CCP Games.

## Current development checkpoint: v0.3G-dev117

**Source import pending.** This initial commit records the release status; it is not yet the complete playable source tree. The verified dev117 archive is the source of truth for the initial import.

18/20 baseline v1.0 acceptance gates implemented (90% by gate count). Feature freeze is active. Live artwork, Windows visual/accessibility acceptance, representative 24-hour endurance, physical resource measurements, recovery and distribution-rights review remain pending.

Target: native Windows, Node.js 22+, local-only gameplay, no Docker or hosted CI/CD. When the source is imported, use `Import-All-Art.cmd` (optional online artwork acquisition) and `Start-EvE-Idle.cmd`. Never commit personal pilot saves, downloaded artwork caches, access tokens or private telemetry.

See [dev117 patch notes](docs/releases/dev117.md) and the full `CHANGELOG.md` after the verified source import. This is a development candidate, not a stable v1.0 release.
