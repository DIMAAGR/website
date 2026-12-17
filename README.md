# Aether portal

A static, responsive engineering portal containing the December 17, 2026 roadmap and Counter launch measurements alongside the December 16 M06 evidence. The original Rust runtime remains separate. The portal uses URL hash routes to support deep links without server rewrites, and vanilla HTML/CSS/JS for zero-build deployment.

## Serve

```sh
cd dist
python3 -m http.server 8080
```

## Evidence

Data is drawn from the local Aether repository's AET-118 inventory and graphical evidence, milestone tracker, and historical performance reports. Fixture results are controlled and partial in scope; external execution is blocked pending admission. The screenshot hero frames actual evidence images in illustrative window chrome, not an actual desktop capture. Original application icons are sourced from 11 locally inspected AOSP APKs and 15 package-specific entries in the signed F-Droid index. F-Droid images load from the official repository when online; unknown or failed icons are omitted. Five controlled Aether fixtures use the project mark. See `dist/icon-provenance.json` and `refresh_app_icons.py`. Documentation contains English summaries with links to source docs. There are no synthetic benchmark results.

Community reports are prepared locally, can be imported/exported as JSON, and open a GitHub issue draft. GitHub review and submission remain manual, including uploading attachments. The static site does not store a community database, automatically ingest later repository changes, or provide unreleased binaries or video recordings.

Brand assets are the selected Aether icon and Flux mascot, raster exports of the generated identity board.

## Portal checks

Run `node check.mjs` to verify page templates, evidence classifications, filters, homepage demo controls and icon provenance. The overview includes a global portal search and selectable captured probe frames. M06 closed with 5 tasks and 25 criteria verified. The Performance and Evidence pages use batch `20261216-153853-f5779874ca` from AET-118. Keyboard is an additional Input scenario. Observations are single lab runs and do not estimate cold or warm launch percentiles. Post-M06 consolidation is in progress before broader compatibility testing and M07.

From the portal directory, run `node check.mjs ../tasks/evidencias/118/m06-f5779874ca.json ../tasks/evidencias/118/inventory.json` to verify the source batch and every external package ID, version, SHA-256 and admission status.

To update the isolated operation measurements from the post-M06 laboratory, run `node update_host_metrics.mjs ../tasks/evidencias/043/host-gates.jsonl`. Pass that JSONL file as the third argument after the M06 and inventory paths in `node check.mjs` to recompute medians and p95. The portal retains the M06 reference revision for its graphical evidence.

The same command reads the seven adjacent public-*.jsonl files. The Counter table contains only supervised sessions with presentation receipts. The linked lab notes include failures and timing boundaries.
