# Dev117 — copyright link and qualification hardening

Dev116 ZIP checksum and all 288 internal manifest entries verified. Feature freeze retained.

## Changes
- The visible Level 3 Solutions copyright name links to https://www.facebook.com/profile.php?id=61590414167510 . It uses a native anchor, opens in a separate tab, has an accessible name including the new-tab behavior, uses `noopener noreferrer` and `referrerpolicy="no-referrer"`, and is underlined with existing keyboard focus styling. The copyright year remains dynamic. The EVE artwork attribution to CCP Games and responsive in-flow footer remain intact. No Facebook embed, tracker, preconnect or external resource was added; opening the link requires internet access but playing the game does not.
- Release-Report now checks individual wall-clock versus monotonic sample intervals (10-second tolerance), and successive successful sample server uptime versus monotonic intervals (15-second tolerance), in addition to the existing end-to-end checks. Compensating jumps that leave endpoints unchanged can no longer satisfy the clock test. Genuine long pauses or clock adjustments may require a fresh uninterrupted qualification run; they are not automatically evidence of game failure.
- Current-build labels and telemetry identity updated. No gameplay engine, market, save schema, importer or client application logic changes. No new dependencies, game timers, routine writes or polling.

## Acceptance
18/20 baseline gates implemented, two partial (90% by equal gate count). Dev114 short Windows run remains historical preliminary evidence. Actual dev117 Windows launch, artwork, visual/accessibility checks including the link, physical measurements, representative 24-hour telemetry, live recovery, and distribution-rights review remain pending. No claim that the destination Facebook page was independently verified or loaded, nor that a copyright link establishes rights to third-party assets.

## Current build test evidence
- 55/55 selected suites, 130 PASS statements, 135 shipped JavaScript syntax checks, 12/12 clean extraction checks, 291/291 manifested file hashes. Footer and per-interval clock tests pass. Dev116 full 192-suite run remains historical; no full regression rerun claimed for dev117.
- Linux Node.js 22.16.0. Static/VM/HTTP tests, not live Windows rendering or actual Facebook navigation. No new Windows performance claim.
