# Aether portal

A static, responsive engineering portal containing the December 28, 2026 roadmap, every roadmap app with its current state, and rated third-party apps and Counter launch measurements alongside the December 16 M06 evidence. The original Rust runtime remains separate. The portal uses URL hash routes to support deep links without server rewrites, and vanilla HTML/CSS/JS for zero-build deployment.

## Serve

```sh
cd dist
python3 -m http.server 8080
```

## Evidence

Data is drawn from the local Aether repository's AET-118 inventory and graphical evidence, milestone tracker, and historical performance reports. Fixture results show their historical M06 scope. Third-party ratings come from AET-154. Only Perfect is final. The roadmap lists candidates separately from this evidence. The screenshot hero frames actual evidence images in illustrative window chrome, not an actual desktop capture. Original application icons are sourced from 11 locally inspected AOSP APKs, 2 third-party APKs and 94 package-specific entries in the signed F-Droid index. Other icons use the address published by the Google Play listing of the same package. F-Droid and Google Play images load from their own servers when online. A letter stands in for an unknown or failed icon. Five controlled Aether fixtures use the project mark. See `dist/icon-provenance.json` and `refresh_app_icons.py`. Documentation contains English summaries with links to source docs. There are no synthetic benchmark results.

Community reports are prepared locally, can be imported/exported as JSON, and open a GitHub issue draft. GitHub review and submission remain manual, including uploading attachments. The static site does not store a community database, automatically ingest later repository changes, or provide unreleased binaries or video recordings.

Brand assets are the selected Aether icon and Flux mascot, raster exports of the generated identity board.

## Portal checks

Run `node check.mjs` to verify page templates, evidence classifications, filters, homepage demo controls and icon provenance. The overview includes a global portal search and selectable captured probe frames. M06 closed with 5 tasks and 25 criteria verified. The Performance and Evidence pages use batch `20261216-153853-f5779874ca` from AET-118. Keyboard is an additional Input scenario. Observations are single lab runs and do not estimate cold or warm launch percentiles. The tracker covers M00–M16. Each milestone from M07 through M16 combines infrastructure, optimization and ten app candidates.

From the portal directory, run `node check.mjs ../tasks/evidencias/118/m06-f5779874ca.json ../tasks/evidencias/118/inventory.json` to verify the source batch and every external package ID, version, SHA-256 and admission status.

To update the isolated operation measurements from the post-M06 laboratory, run `node update_host_metrics.mjs ../tasks/evidencias/043/host-gates.jsonl`. Pass that JSONL file as the third argument after the M06 and inventory paths in `node check.mjs` to recompute medians and p95. The portal retains the M06 reference revision for its graphical evidence.

The same command reads the seven adjacent public-*.jsonl files. The Counter table contains only supervised sessions with presentation receipts. The linked lab notes include failures and timing boundaries.

## Roadmap apps

From the portal directory run `node update_roadmap.mjs ..`, then `node update_apps.mjs ..`, then `python3 refresh_play_icons.py`, then `python3 refresh_app_icons.py`. The second script holds the state of each laboratory run, with its source in the Aether repository. Edit it when a run changes that state. An app without a run is Planned. The ratings of laboratory runs are provisional and follow the definitions in the Aether README. `refresh_play_icons.py` reads one Google Play listing at a time, only for apps without another icon, and keeps the result in `play-icons.json`. Remove an entry there to read it again. No image is saved.

## Roadmap data

From the portal directory run `node update_roadmap.mjs ..` after the tracker and the issue links have been synchronized. The updater reads the local Aether checkout's MARCOS.md, docs/roadmap/coortes-pos-m06.md, .github/roadmap/titles.tsv and .github/roadmap/issue-links.json. It uses the same English task titles as the issue tracker. Both data files must match. Refresh the asset query strings in dist/index.html when publishing changes.

Run `node check.mjs ../tasks/evidencias/118/m06-f5779874ca.json ../tasks/evidencias/118/inventory.json ../tasks/evidencias/043/host-gates.jsonl ..` to check historical evidence, the issue mapping and the candidate catalogue. The candidate links lead to F-Droid. They do not imply admission or verification.
