# Dev128–dev129 development handoff

**Publication status:** This document records the requirements and development notes for the separately packaged dev128/dev129 builds. The main-branch runtime is still dev118 until the full verified source package is published. This documentation commit does not enable features or change the runtime build identity.

## Runtime and operational requirements for the next release

- Windows-native Node.js 22.13+ with built-in node:sqlite (development tests used Node 22.16.0 on Linux). No npm install or Docker required.
- Start-EvE-Idle.cmd defaults to the private LAN account lobby on port 8787 (configurable); --local retains loopback-only mode, and explicit legacy modes preserve the old saves.
- One exposed gateway port, private loopback workers, three pilot slots per account, self-registration without an invitation key, salted scrypt passwords, bounded session and worker lifetimes. Host administration remains loopback-only and keyed.
- Keep the complete data directory backed up with servers stopped; preserve SQLite account metadata, pilot JSON saves, and backup generations. Maintain 60-second routine gameplay save interval. HTTP is trusted-LAN only; optional HTTPS uses a host-supplied trusted certificate and key.
- No hosted CI/CD, force pushes, destructive save migration, or public port forwarding.

## Completed in packaged builds

Dev128: corporation leadership transfer, officer/member permissions, private roster, recruitment control and bounded audit; cross-account non-binding buy/sell trade notices with catalog and station validation, expiry and cancellation.

Dev129: owner/officer recruitment search, invitations with 24-hour expiry, acceptance/decline/revocation, owner-only member bans and unbans. Bans follow pilot UUID across archive and restore. An isolated SQLite custody prototype demonstrates exact integer amounts, location-specific balances, atomic multi-asset transfers, rollback and durable idempotency receipts. The ledger has no live gateway endpoint and does not migrate, mint or move gameplay assets.

Dev129 development checks: 43 recruitment/ban integration assertions, 47 prior shared-world checks, 46 gateway checks, 33 moderation checks, 25 corporation checks, database upgrade checks, and 10 isolated ledger checks passed. Native Windows, physical mobile, real multiplayer market settlement and endurance remain outstanding.

## Remaining implementation sequence

1. Define opt-in authoritative shared-world identity, station IDs, and single-writer ownership. Preserve isolated pilot play and never automatically merge independent wallets or inventories.
2. Implement a durable versioned custody handoff between pilot saves and SQLite, reserve/commit/release states, restart reconciliation, crash-injection tests, conservation checks and replay-safe recovery.
3. Build executable shared regional order books with escrow and atomic fills, then dual-confirmation direct station trade.
4. Add corporation treasury, taxes, role-based spending controls and audit after authoritative custody is qualified.
5. Add authoritative shared fleet membership/location, shared mining and deterministic combat tick ordering; qualify concurrent workers and recovery before enabling PvP.
6. Continue gateway performance monitoring, optional certificate setup, responsive GUI, native Windows/mobile and endurance testing.

Do not describe trade notices or the standalone ledger as functioning player-to-player market settlement. Publish the complete checksum-verified package in a normal fast-forward commit, preserving repository-only metadata and avoiding hosted workflows.
