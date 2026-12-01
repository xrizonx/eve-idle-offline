# EvE-Idle Offline — v0.3G-dev118

Windows-native, single-player offline EVE-inspired fan project. Copyright 2026 [Level 3 Solutions](https://www.facebook.com/profile.php?id=61590414167510). EVE artwork and related intellectual property belong to CCP Games.

## Start playing

- Install Node.js 22 or newer; no npm installation, Docker or hosted CI/CD is required.
- Extract the complete build into a fresh writable folder. Optional artwork: run `Import-All-Art.cmd` before starting; the game also works offline with placeholders.
- Launch `Start-EvE-Idle.cmd` and open the loopback address printed in the console. See [START-HERE.md](START-HERE.md) for first-flight instructions, safe upgrades and recovery.
- Verify the package with `node Release-Integrity.js`. Run `node Release-Qualify.js --out-dir release-evidence-dev118` after launch for optional 24-hour qualification.

## Current documentation

- [CHANGELOG.md](CHANGELOG.md) — full historical patch notes.
- [ROADMAP.md](ROADMAP.md) and [V1-RELEASE-TRACKER.md](V1-RELEASE-TRACKER.md) — current development status.
- [LIVE-TEST.md](LIVE-TEST.md) and [RELEASE-QUALIFICATION.md](RELEASE-QUALIFICATION.md) — current acceptance requirements and evidence scope.
- [ARTWORK-v03g23.md](ARTWORK-v03g23.md) — historical artwork command reference; current target is 1,813 entries.

Dev118 is a documentation and package cleanup only, with the current build identity updated. Historical versioned documents and the former README are preserved in the dev117 archive and Git history. Gameplay, assets, optional importers and recovery tools remain intact. Do not commit pilot saves, downloaded artwork, local configuration, diagnostics, telemetry or build archives.

18/20 baseline acceptance gates implemented (90% by gate count); two partial. Actual Windows endurance, artwork, visual/accessibility, physical disk and recovery checks and distribution-rights review remain required. This is not stable v1.0.
