# EvE-Offline-IDLEL3S artwork setup

## Original symbols and offline export

The game serves its own geometric badges for 459 hulls, 127 skills, 1,446 items and 822 recipes each for originals and copies. They are available without installing art. Use `Import-All-Art.cmd --local --report=art-coverage.json` for an offline export. The file `public/official-art/idle-symbols.json` maps each of the 3,676 local routes to SVG markup. The game produces these symbols directly from the catalog and never executes exported files. Supported existing cache images take precedence in the offline client.

## Endpoint audit, December 2026

The dev200 audit matched 1,112 distinct live ESI names against CCP metadata and verified HTTP 200 image response headers for all 1,724 unique endpoints retained in the candidate set. A header response does not establish image integrity. The local cache checker verifies file size, signature, dimensions and hashes independently. Boobook's 512px render returned HTTP 400. It uses an original badge, as do three local skills and the locally named Gallente and Caldari fuel products. The report distinguishes original-only entries from cache failures. Header results can change.

## Existing cache

Only `Import-All-Art.cmd` is needed for optional online art installation. Stop the game, copy any previous validated caches (`public/official-art`, `public/ship-art`, `public/skill-art`, `public/module-art`, `public/market-art`) into a fresh installation, then double-click the batch file. Restart the game afterwards. It writes `art-coverage.json` beside the launcher. Existing cached images and bundled local placeholders are retained; no artwork is required for offline play. The old separate `.cmd` files are removed in the new ZIP. An in-place overlay would leave old files behind, so use a fresh folder.

## Commands

- `Import-All-Art.cmd` downloads all missing supported artwork and writes a coverage report.
- `Import-All-Art.cmd --probe` checks real ESI exact-name resolution and five image variants; uses CCP-documented sample IDs for independent image connectivity diagnosis if ESI lookup fails. Diagnostic IDs never replace real game mappings.
- `Import-All-Art.cmd --check --report=art-coverage.json` verifies the local cache without network.
- `Import-All-Art.cmd --refresh --report=art-coverage.json` attempts to refresh all mapped art while retaining valid previous files on failure.
- Optional `--only=ships|skills|items|blueprints|copies|factions|npcs|exploration` selects one subset, not required for the default import.

Official API reference: https://developers.eveonline.com/docs/services/image-server/ and https://docs.esi.evetech.net/docs/image_server.html . Name resolution uses POST `https://esi.evetech.net/universe/ids`, `X-Compatibility-Date: 2026-11-19`, and English names. The endpoint remains available according to https://developers.eveonline.com/blog/the-sde-over-http-static-data-dynamically . A staged local SDE `types.jsonl` can also be supplied via `CAPSULEER_SDE_DIR`. Direct probe uses current name results, or documented sample IDs 587, 3082, 11568 and 500001 for diagnosis only.

## Game contract

2,385 remote candidates cover 458 ships, 124 skills, 1,372 item icons, 202 originals, 202 copies, six faction logos and 21 NPC entries. These are lookup candidates, not verified retail IDs or a promise of full CDN coverage. Some names/variations can be unresolved or unavailable. Custom offline content uses game fallback graphics. Bundled UI SVGs and map graphics are not downloaded. Ship/NPC renders use `types/ID/render?size=512`; type icons and blueprints use `types/ID/{icon,bp,bpc}?size=64`; faction IDs use `corporations/ID/logo?size=64`. No external asset fetch during gameplay. The server validates manifest records, image dimensions/signatures/checksums, and exposes only registered local paths under `/official-art/`. Warm cache and check mode use no network. Legacy art caches are still supported as fallbacks. The importer does not modify game data or saves. Three bounded workers, deduplicated URLs, 20-second request timeouts and an outage circuit breaker. Existing valid images survive failures; reports distinguish unresolved and invalid/missing images.

## Verification limits

The historical dev23 mocked import covered 1265 entries and 993 unique URLs; the actual local HTTP server served exact validated PNG bytes with correct MIME and refused unknown files. DNS blocked both ESI and all five live image probes in this environment (`EAI_AGAIN`), so live official download coverage and Windows CMD execution still need testing. Run `--probe` on your PC before importing if connectivity is uncertain. No retail artwork is bundled as a result of this test.

Reference-data imports are separate, optional and available as `node Import-EVE-Assets.js help`; the PowerShell reference-only manager remains available. No mandatory Internet, authentication, Docker or CI/CD.

## Dev46
The unified importer derives exact-name ship descriptors from the current game catalog and named roadmap, preserving explicit representative aliases for legacy hulls. With internet access, run `Import-All-Art.cmd` to fetch missing artwork; `Import-All-Art.cmd --only=ships --report=ship-art-coverage.json` limits setup to hull renders. `--check` is offline and reports missing cache entries without downloading. Old valid files are retained. Live service availability is not guaranteed; mocked tests passed.
