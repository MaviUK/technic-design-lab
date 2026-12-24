# Generative vehicle engine — architecture audit and roadmap

Baseline: v0.87, draft PR #84, commit `13460bc662201ac084aa817ba8ba60ccbc704fb1`. Production is not the development baseline. This plan concerns original vehicles and general engineering patterns, not reproduction of official premium Technic sets.

## Audit

| Subsystem | Implemented at v0.87 | Gap for whole-vehicle generation |
| --- | --- | --- |
| Reference intake | `car-reference-sheet.js`, `car-reference-review.js`, `car-reference-ui.js` and Netlify reference functions generate/import nine images, recover studio silhouettes, review assignments and check opposite-side/end agreement. | AI-derived views are correlated estimates. No camera calibration, correspondence, depth reconstruction or guaranteed cross-view consistency. Four perspective views are appearance cues. |
| Scale and frame | `car-photo-model.js` extracts side landmarks; `car-scale-model.js` selects scale, tyres, two rails and transverse members; `car-wheel-mount.js` mounts fixed independent stub axles and reserves static arch space. | The chassis is selected before the rest of the vehicle, largely from 2D proportions. No coordinated package for steering, suspension, interior, drive, engine or transmission. |
| Body search | `car-accuracy.js` tries three pre-shell strategies; `car-shell-bodywork.js` and the many cabin, roof, fascia, skin and glazing passes add nominal attached pieces. v0.84–0.86 already compare a bounded cabin alternative and local replay against the fixed chassis. | Most decisions are additive, local, order-dependent and constrained by the initial mounts and 500-piece ceiling. A different chassis and geometry hypothesis cannot compete at the completed-vehicle level. |
| Geometry and comparison | `car-shape-review.js` compares nominal side and plan projections; feature modules sample visible rays and depth for windows, trim, roof and cladding. | No common 3D spatial target or shared three-axis render score. Local proxy scores cannot establish true shape or photographic likeness. |
| Parts and mechanical lab | `parts.js`, `connections.js`, `editor-model.js`; real catalogue and on-demand LDraw previews; original mechanical coupons, gear motion, axial clearance, assembly-sequence reviews. | Most catalogue entries are visual only, not executable connector/collision models. Existing drivetrain/assembly tools are not connected to a generative vehicle architecture; digital checks do not prove real tolerances, loads or assembly. |
| App and delivery | Static browser application, Netlify functions, Supabase catalogue/auth/saved designs, explicit build allowlist and 94 pre-existing test commands. | The orchestration lives in a long UI build handler. Future candidate search must move into deterministic testable modules/workers, with explicit budgets and without modifying production or private files. |

The history from v0.63 to v0.83 focuses on progressively better supported bodywork and v0.84–0.87 introduces local alternatives, but the fundamental shape/chassis dependency remains. Preserve these working generators as a regression baseline and as reusable construction primitives rather than discard them.

## Target architecture

```
Photo / nine reference views
  -> provenance + review + camera hypotheses
  -> shared parametric 3D spatial target (vehicle frame, uncertain envelope,
     region/feature constraints, reserved mechanical volumes)
  -> candidate genomes (wheel package, structural layout, body topology,
     mechanical package, feature and colour assignments)
  -> generator (component modules; real part/connector portfolio)
  -> exact nominal assembly and inventory audit
  -> render at common camera poses, compare to each usable reference
  -> constrained global search / repair / re-generation
  -> ranked feasible candidates, evidence + explicit unresolved constraints
  -> dependency and sequence planner, build instructions, parts inventory
  -> physical prototypes and calibration, separate verified status
```

Use canonical stud coordinates, stable placement IDs and versioned contracts. Retain the baseline on an error, unknown part, uncomparable score, exhausted search budget or unacceptable regression. Do not treat a nominal or visual score as a physical certification. Source photos and extracted dense targets stay local unless a future explicitly authorised design service requires them. Do not commit private benchmark images, dense traces or official instruction drawings. BrickLink purchase functionality is out of scope.

## Milestones and acceptance gates

| Milestone | Deliverable | Gate to advance |
| --- | --- | --- |
| **v0.88 — spatial target** | Shared 3D orthographic visual hull, longitudinal cross-sections, source closure diagnostics, nominal candidate evaluator and optional 3D target guide. Build target after existing scale/rail sizing but before wheel mounting and body/detail selection. | Reproduce existing placement and exact-BOM output on both Mustang sheets; check missing/disagreeing evidence, fixed coordinate frame, bounds, outliers, deterministic tests. No changed selection or physical claims. |
| v0.89 — shape hypotheses | Separate dimensional planning from rail generation and extract a transferable vehicle parameter set (axle, deck, cabin crest/foot, shoulder, arch, roof and feature zones with uncertainty). Generate competing curved/tapered cross-section families against the same target; improve observed projections without assuming unseen contours. | Held-out view closure and parameter recovery on original synthetic coupe, hatchback, van, pickup and sports-car fixtures; report uncertainty and retain fallback. |
| v0.90 — coordinated packaging | Pure whole-vehicle candidate API; modular chassis alternatives with steering/suspension/engine/interior/drive volumes reserved before body generation. Parameterise support and connection sites. | Candidate layouts share fixed scale/source and satisfy independently checked nominal fit, connectivity, wheel and packaging constraints. At least two independently generated viable chassis layouts on multiple body styles, or explicit withholding. |
| v0.91 — geometry-aware part portfolio | Expand source-checked part models with connection axes, orientations, collision proxies, curvature, colour availability and versioned provenance. Distinguish visual-only parts. | Exact connector identities and supported attachments, conservative geometry and collision tests, no fictitious catalogue parts. |
| v0.92 — whole-body search | Co-optimise supported curved/angled body modules, arch clearance, glazing, doors, panels and features across candidates; repair from dependency graph rather than only appending parts. | Completed competing models compared on the same 3D/projection target, with valid nominal connections, exact BOM, bounded runtime, and explained trade-offs. |
| v0.93 — nine pose evaluator | Common orthographic and estimated perspective cameras; render all nine angles consistently, use image masks/feature discrepancies and explicitly mark uncalibrated views. | Evaluate against held-out angles and side/top/end metrics, with known camera and occlusion test cases. Do not equate resemblance to physical fit. |
| v0.94 — iterative search | Multi-objective candidate-ranking/repair engine with deterministic seeds, piece/time budgets, Pareto alternatives, asynchronous UI, reproducible traces, fallback. | Quantified comparison to v0.87 on both Mustangs and multiple body families, no hidden regression in independent constraints. |
| v0.95+ — mechanical and assembly integration | Generate steering, suspension, drivetrain, opening panels and mechanisms in reserved spaces. Validate travel, motion interactions, retention and dependency/assembly ordering; produce parts inventory and candidate instructions. | Nominal static/dynamic review and reproducible sequence on original prototypes; separate physical test register; require actual physical evidence before certifying any function/buildability. |

Versions are engineering milestones, not a promise that premium-set quality arrives at a particular version. Achieving a fully detailed, physically buildable supercar also requires a much richer vetted part/connection model, calibrated geometry, an original structural/mechanism search, and actual prototype testing. Do not lower those gates to improve a cosmetic score.

## v0.88 implementation contract

`car-vehicle-target.js` provides a dependency-light browser/CommonJS interface:

- `reconstruct(scaleLayout, {primaryEnd, secondaryEnd, sideBasis, topBasis, endBasis})` constructs a bounded half-stud visual-hull field by intersecting side height/bottom, overhead width and symmetrised end row/column masks. Every section belongs to the same longitudinal/lateral/vertical coordinate system; the primary end mask constrains a global end projection rather than being copied as a literal bumper at every section. The accepted opposite end is compared but does not over-carve the target. If a depth view is absent, its fallback constraint is labelled assumed and it is not shown as observed projection evidence.
- The target exposes local `grid`, `sections`, `constraints` for later planning and `summary` (compact metadata only). Closure metrics compare reprojected occupied cells to the original scaled input constraints, not a self-comparison. The 90% coverage alert is a review heuristic, not a confidence calibration.
- `evaluate(target, scaleLayout)` compares any nominal candidate sharing the target dimensions. It creates a common aligned sample grid including protruding part extents, uses the existing part connection envelopes, measures per-view coverage and intersection-over-union, counts model envelope samples outside the target and reports proximity to the outer hull by front/middle/rear zones. It does not penalise empty interior volume. Sampling can miss thinner material; radial holes are not represented. Different metrics from the old projection reviewer may report slightly different values. It performs no physical or connection certification and must be used with the existing validators.
- `guides(target, ground)` draws purple transverse wire outlines from sparse slices of the local field. This is a reference overlay; no guide is a part, inventory entry or simulated surface.
- `car-photo-ui.js` captures the field after scale/initial rail sizing, before mounting and the existing detail sequence, scores the completed concept afterwards, and exports only the compact diagnostic. If the target is unavailable, the old generator continues. Compact mode, existing body strategies, source replacement and wheel/BOM/3D-builder transfer stay intact.

The current hull is a maximal silhouette-consistent envelope, not calibrated photogrammetry, a recovered CAD mesh, depth for a particular camera ray, semantics of a vehicle's windows or interior, or a physically real surface. It intentionally uses the existing symmetric plan widths and a scale-normalised end view. It cannot recover concavities, actual hidden surfaces or physical thickness. Treat the boundary proximity metric as guidance only; future weighting should distinguish true exterior evidence, wheel envelopes and mechanical empty space.

## Private repeatable benchmark workflow

Both user-supplied nine-angle Mustang references stay outside the repository. Convert their PNGs to raw RGBA locally (e.g. Pillow `Image.open(path).convert("RGBA").tobytes()`). The opt-in `scripts/benchmark-vehicle-target.cjs sheet.rgba WIDTH HEIGHT wheel-56` exercises the real browser orchestration with a minimal DOM adapter and prints only aggregate metrics, exact placements/BOM hashes and validation status. Repeat for `wheel-81` where applicable. Pass a source file obtained from `git show 13460bc:car-photo-ui.js` as the optional final argument to compare identical current fixtures against v0.87 orchestration. Use the same source view selections, direction, threshold and scale in both. No new AI reference calls or credits are required.

Synthetic varied body profiles (coupe, pickup and van) exercise deterministic target differences; they are not real-image quality benchmarks. Add independently reviewed images for diverse vehicle classes next. Keep physical checks separate.

### Baseline replay on the two recovered Mustang sheets (24 December 2026)

The same input sheet and default view assignments, threshold and automatic wheel landmarks were replayed through v0.87 and v0.88. Placement JSON hashes and BOM JSON hashes matched exactly in all three cases.

| Private reference | Wheel basis | v0.87 parts | v0.88 parts | Connected groups / nominal issues | 3D target grid | New end projection IoU | Outside-hull model samples | Target boundary proximity |
| --- | ---: | ---: | ---: | --- | --- | ---: | ---: | ---: |
| White striped Shelby GT350 | 56 mm | 338 | 338 | 1 / 0 | 72 × 26 × 36 | 70.63% | 18.19% | 43.90% |
| Olive green Mustang fastback | 56 mm | 295 | 295 | 1 / 0 | 70 × 23 × 30 | 78.30% | 12.04% | 50.29% |
| Olive green Mustang fastback | 81.6 mm | 497 | 497 | 1 / 0 | 102 × 33 × 44 | 76.12% | 7.38% | 41.71% |

White-sheet default replay produced 338 parts rather than the historical 482-piece v0.87 report; the exact earlier input/settings difference has not been established, so the recovered sheet/automatic settings should not be treated as identical to that older benchmark. The fair comparison here is exact same-input replay against the actual v0.87 code, with no changes to the model or BOM.

All three targets reprojected side/overhead masks at 100% intersection-over-union under the chosen scale-normalised contour constraints; primary end 97.42%, 100%, 100% and accepted opposite-end 93.05%, 94.04%, 96.06% respectively. These are closure metrics for the approximate input masks, not evidence of reconstruction of the true cars. The new model diagnostics indicate much work remains on the exterior, particularly on the ends and the larger model's target boundary. They are not physical-fit or measured likeness scores.
