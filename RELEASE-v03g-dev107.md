# EvE-Idle v0.3G-dev107 — Territorial control and industry baseline

- Corporation territorial campaigns in station-bearing low/null-security systems; high-security and wormholes excluded. Start docked at the eligible station, spend 5,000 corporate ISK, defeat three ordinary local pirates within 600 simulation seconds, dock and claim. One pending campaign; at most four holdings. No credit for civilian kills, off-system kills, mission-site combat or other unrelated activities.
- After 1,800 simulation seconds of control, hostile pressure opens a 600-second defense window. Defeat two ordinary local pirates and dock to secure, otherwise control is lost. Cancel or relinquish locally; fees are not refunded. Corporation dissolution is blocked while territories/campaign exist. No exclusive access, sovereignty tax, passive income or simulated rival fleets. Existing combat rewards unchanged.
- Mining sortie cost now max(1,000 ISK, ceil(250 × local ore reference price / 3)). Jita 1,000; Perimeter 2,334; Urlen 4,584. Output remains at most 250 physical ore per 60 simulation seconds, with finite deposits and no automatic recurrence.
- Integrated corporate extraction → station transfer → refining → fueled manufacturing → delivery → market sale tested. Known cost provenance across corporate transfers remains unimplemented.
- Modern territorial command panel uses existing animation and reduced-motion styles. No added recurring timers, polling, dependencies or routine disk writes. New bounded territory metadata. Existing 60-second save interval.
- V1: 14/20 baseline gates implemented, 4 partial, 2 open. No final release qualification claim.

Start with [START-HERE.md](START-HERE.md).
