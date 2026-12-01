# EvE-Idle dev87 — live acceptance
30 November 2026. Historical acceptance unchanged: original 28/28, dev83 6/6, dev84 10/10 and dev85 9/9 by user confirmation; official artwork 1803/1803 with two intentional local-only fallbacks. Prior save operation confirmed. Independent full automated regression and measured endurance/performance qualification remain outstanding. Dev86's seven new checks were not individually confirmed in the latest request; see LIVE-TEST-dev86.md.

## New dev87 checks (pending Windows live test)
- [ ] Open Notifications in the header; check the empty state, filters and Close/Escape.
- [ ] Complete a skill and verify the name, level and completion history. Open Skills from Notifications.
- [ ] Complete an industry job; verify the ready count increases, and delivery reduces it. Ready counts include other stations; delivery still requires the correct station.
- [ ] Disconnect/restart the server; notification data becomes unavailable, then reconnects without losing completed skill or ready-job records. No notification action alters the save.
- [ ] Open Market, select a commodity, refresh its order book; verify best NPC bid/ask, spread, sorted buy/sell orders, and independent paging where more than 25 orders exist. Refresh when stale; actual quote still required.
- [ ] Execute trades and check 7/30/90 simulation-day history, weighted execution price, actual volume, period low/high, chart/table view and empty intervals.
- [ ] Reload browser; history range/view and tactical overview layout/sort are retained locally. Test narrow layout and Focus mode.
- [ ] Restart from backed-up existing save; verify previously accepted training, fitting, mining, industry, inventory and artwork.

Report screenshots, F12 console errors and any incorrect totals. Test against a copied save/art cache; do not share one save directory between running servers. No new market tier required.
