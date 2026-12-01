# Dev115 — Windows acceptance checklist

1. Extract to a fresh writable directory. Verify with `node Release-Integrity.js`. Import official artwork using `Import-All-Art.cmd` (online); start or restart using `Start-EvE-Idle.cmd`.
2. In another PowerShell window in the game directory run `node Release-Qualify.js --out-dir release-evidence-dev115`. The runner waits for readiness before timing; use `--port N` for a custom port. Do not stop the collector or server until the full run finishes. If readiness times out, check the console and start a new evidence folder.
3. Exercise ordinary exploration/combat, mining, market, production jobs, corporation and automated hauling as representative of your play; record workload manually, since samples are snapshots. Do not inject test data into your real pilot.
4. Check Settings → server health; refresh telemetry manually. Ordinary rejected actions are not server crashes. Investigate new server failures or recurring client rejections using the status/route diagnostics, console output and reproduction steps.
5. Verify 1,813 actual artwork targets and appearance, circular fitting/progress styles, layouts at 1080p/1440p/4K and narrow widths, keyboard focus, reduced motion and browser responsiveness. Measure physical disk activity separately (logical save payload is not physical I/O).
6. On a copy of the save directory, verify graceful shutdown, restart and recovery. Review third-party distribution rights; public release is not approved automatically.
7. ZIP the evidence folder (readiness, before/after preflight, health JSONL, report, manual acceptance). Do not include pilot saves, tokens or unrelated personal files. Short diagnostic: `node Release-Qualify.js --out-dir quick-dev115 --samples 2 --interval 1` cannot qualify the release.
