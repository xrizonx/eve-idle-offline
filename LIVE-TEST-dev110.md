# Dev110 Windows acceptance checklist (not yet executed)

1. Extract to fresh folder, use Node.js 22+ and Start-EvE-Idle.cmd. Verify DEV110 header and clean startup.
2. Enable advanced market; buy known ore, transfer to another ship/hold, travel and bulk unload. Check tracked hold cost plus remaining station cost. Sell directly from cargo; verify cost and after-tax proceeds. Restart mid-transfer.
3. Mine ore or ice; unload and verify personal mining direct acquisition cost is zero; ensure mixed unknown stock remains uncosted and purchased+mined known mixtures preserve cost. Test onboard and station refining.
4. Run corporation, sovereignty, living universe, manufacturing, multi-shipment, skills, fitting and combat smoke tests.
5. Import 1,813 artwork targets; verify actual visuals, keyboard controls, reduced motion and responsive layout.
6. Run Release-Health.js --samples 1441 --interval 60 --out release-health.jsonl separately; record Windows CPU, RAM and physical disk activity and browser responsiveness during representative gameplay. Shut down gracefully, restart, recover a copied damaged save. Do not overwrite the only save.
7. Review third-party artwork and distribution rights before public release.
