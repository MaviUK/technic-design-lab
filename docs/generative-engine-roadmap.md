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
| v0.95 — coordinated wheel integration | Install supported stationary wheels, pinned bearing frames, independent stub axles and collar stacks; reallocate contested bays and regenerate body structures from the new mechanical base. | Exact nominal connected inventory, preserved reference and installed wheel allowances, intact unrelated bays, both Mustangs and additional shapes; explicit fallback and no physical claims. |
| v0.96 — parallel steering | Generate keyed steerable front wheel groups and pin-jointed translating tie bar from supported parts; screen the continuous sweep with body and reserved bays. | Exact four-wheel neutral assembly and unchanged rear contacts; both directions at least 8° nominal travel or withhold; recheck body dependencies, neutral export and motion-only display. |
| v0.97 — dual-bearing steering | Search independently pinned secondary vertical bearing supports and one-/two-stud crank configurations while preserving prior studies. | Exact neutral and stationary connectivity, four real kingpin bore contacts, unchanged wheel centres/rear mates, continuous sweep and body retention; honest withholding. |
| v0.98+ — moving mechanisms and assembly integration | Generate steering, suspension, drivetrain, opening panels and mechanisms in reserved/reallocated spaces. Validate travel, motion interactions, retention and dependency/assembly ordering; produce parts inventory and candidate instructions. | Nominal static/dynamic review and reproducible sequence on original prototypes; separate physical test register; require actual physical evidence before certifying any function/buildability. |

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

## v0.89 implementation contract

- `car-scale-model.js`: `plan(profile,wheels,options)` establishes a versioned dimensional plan, independent of any chassis placements or rail geometry. `build(plan)` consumes it to reproduce the current legacy frame without mutating or sharing mutable plan state. `generate` remains the backwards-compatible wrapper. This is the interface future frame candidates will consume.
- `car-shape-hypotheses.js`: `generate(target,plan)` derives axle-based, orientation-aware spatial zones (end decks, raised roof crest and estimated transitions, shoulder, sill, four nominal wheel reservations and possible feature regions). A van need not have a distinct raised cabin. These are geometry landmarks, not semantic segmentation or validated part sites.
- Search six symmetric cross-section families with distinct superellipse powers, upper/lower tapers, body shoulder heights and longitudinal smoothing. Clip geometry to the shared hull and retain the in-hull nominal tyre samples independent of body geometry. Exclude the static tyre reservation from body hypotheses; report missing wheel samples and out-of-bounds nominal tyres, not dynamic clearance.
- `compareField` reprojects proposals against original source constraints. A bounded repair can extend the body to missing end rays only from a contiguous longitudinal patch of at least 1.5 studs in the existing body and within the hull, avoiding wheel reservations. Added samples are limited to 6% of the hull. Scores before and after repair are retained.
- The whole-vehicle preference requires all three observed source masks, adequate source closure, no outside samples, 55–98% retained hull, at most 4 percentage points of primary projection loss and at most 3 points of opposite-end review loss. Within 0.75 points of the best mean primary loss prefer the most distinct geometry. If none qualifies the original hull remains selected. This is a declared heuristic, not true-shape recovery.
- A separate upper-body-only review may be displayed if projected hull coverage above the estimated sill remains at least 96% (side and end) and at least 90% of the missing end rays are below that sill, with overhead evidence preserved. Missing lower rays may represent underbody, tyre silhouettes or shadow; they must not automatically be filled with imaginary body material. Conditional preview never replaces the full target fallback.
- The browser keeps dense fields local. The viewer can show competing wireframe alternatives alone; exported JSON contains only aggregate shape summaries and actual existing LEGO placements/BOM. Search does not feed unvalidated geometry into parts generation.

### Synthetic acceptance fixtures

Five original geometric silhouettes exercised parameter recovery, wheel masks, symmetry, deterministic search and continuous bounded repair. with all three projections present and a duplicate synthetic end review mask, coupe, hatchback and van selected the sculpted family; pickup selected rounded; the low sports-car fixture retained the original visual hull. The van correctly withheld a distinct raised cabin. Missing depth and contradictory end evidence are tested separately. These are constraint fixtures rather than calibrated multi-view photographs. Full recovery from a real sports-car image is still unresolved.

### Private Mustang shape replay

Private reference images remain outside Git. Replay uses the same nine-view assignments, source and scale as v0.88. All three replays produced unchanged placement and BOM hashes (338, 295 and 497 pieces), one connected group and zero nominal issues. In all three, the full-shape selection retains the original visual hull, and the upper-body review selects the sculpted family.

| Reference | Full end IoU (hull → sculpted) | Upper hull side / end coverage | Retained hull samples |
| --- | --- | --- | --- |
| Shelby GT350, white, 56 mm | 97.42% → 84.02% | 99.80% / 100% | 82.96% |
| Mustang fastback, olive, 56 mm | 100% → 89.00% | 99.79% / 100% | 81.61% |
| Mustang fastback, olive, 81.6 mm | 100% → 87.42% | 99.90% / 100% | 84.18% |

The observed full end-view loss fails the declared threshold; missing hull rays cluster below the estimated sill. This is not a detected ground/shadow mask, a true body-shape accuracy score, or permission to remove lower bodywork. The next stage must distinguish underbody, tyres and body evidence and reserve mechanical space independently. Do not choose structural or body placements from the unaccepted candidate.

## v0.90 implementation contract

`car-packaging.js` introduces the package-first bare-frame search. It runs on the same pre-placement dimensional plan and shared visual hull as v0.88–0.89, not on the old mounted chassis or a conditionally accepted upper shape. It remains independent of the legacy model; only future validated stages may consume these alternatives.

- `generate(target,plan,shapeStudy)` compares two spatial packages (front-position engine, rear-position engine) and two structural families (twin-rail ladder, three-rail spine). These are original hypotheses, not a detected drivetrain configuration and not copied proprietary architecture.
- Set a proposed deck plane from the sill estimate. Ten separate search volumes: front upper rack module, rear upper differential module, four upper inboard suspension spaces, transmission/longitudinal tunnel, two symmetric seat spaces, and engine bay. Box sizes are explicit exploratory minima in studs (engine 3 × 3 × 2, seats each 3 × 2 × 3; upper axle region starts at or above the wheel axis). The boxes are not dimensions of verified mechanisms. Every selected box must be inside the sampled shared hull, outside full nominal tyre cylinders with 0.5-stud radial and lateral allowances and disjoint from other selected boxes. Nonfitting volumes retain the requested dimensions and a withholding reason.
- Generate only real supported beam and pin IDs. Search widths, independent end trims, longitudinal span decomposition, four-pin top splices and actual crossmember joints. Spine attachments must use at least two transverse members separated by at least three studs; reserve candidate crossmember anchors before segmenting rails. Bound each family to 36 frame attempts and 12 alternative anchor pairs per attempt; return at most one per family.
- `audit` independently replays nominal placement/connection validation, checks each part envelope against target dimensions and half-stud hull samples, checks exact nominal envelope intrusion against each reserved box/cylinder, requires one connected component, computes exact BOM and enumerates unoccupied real outer-rail round ports. Each accepted frame has at least three transverse members and at least four unused outer-rail ports in each axle neighbourhood. These are candidate support sites, not proven attachment access, strength or calibrated part clearances. No visual-only geometry qualifies.
- Rank complete packages with adequate three-axis source coverage by unused outer-rail port count, separated spine attachment count and piece count; this is a declared exploration heuristic, not a stiffness or mechanical performance score. Existing LEGO parts remain the default. Incomplete/provisional or withheld alternatives never become the preferred package. A separate chassis viewer and `exportFrame` allow inspecting actual bare-frame pieces and exporting a reaudited exact BOM and port list without switching the legacy concept.
- Mechanism bays start at or above nominal axle height; they do not reserve below-axis sweep, establish rack-to-hub motion or wheel articulation, specify a connected driveshaft path/gearbox, or prove that physical modules fit. The actual wheels are not mounted on these candidate frames. Source uncertainty and unmodelled tolerance, load, strength and assembly access remain explicit.

### Synthetic acceptance fixtures

| Fixture | Nominal complete package candidates | Bare frames generated |
| --- | ---: | ---: |
| Coupe | 4 | 4 |
| Hatchback | 4 | 4 |
| Van | 4 | 4 |
| Pickup | 0 | 4 |
| Sports car | 0 | 4 |

Each accepted fixture includes independently synthesised ladder and spine topologies with separate front/rear engine packaging. The pickup tunnel and low sports-car upper axle/engine spaces fail the box gates; any generated frames remain incomplete, not preferred. Test coverage includes deterministic replay, correct orientation, depth withholding, exact nominal BOM, distinct spine parts, actual connection validation, shifted parts entering a reserved transmission volume, static tyre intrusion, outside-target placement, broken crossmember connections, and separate frame export. No real photo class or physical test is implied by these synthetic silhouettes.

### Private Mustang regression on final v0.90

All three same-input v0.89 placement and BOM hashes match exactly, with one connected group and zero nominal issues in each legacy model. Each Mustang package contains ten reserved boxes per engine-position hypothesis and four accepted bare-frame combinations; every generated frame has one nominal connected group, zero nominal issues and zero reserved-space/target conflicts.

| Reference | Legacy pieces (unchanged) | Ladder / spine pieces per package | Preferred bare frame | Unused outer-rail ports on preferred |
| --- | ---: | ---: | --- | ---: |
| Shelby GT350, white, 56 mm | 338 | 26 / 35 | Front engine, spine | 40 |
| Mustang fastback, olive, 56 mm | 295 | 26 / 35 | Front engine, spine | 36 |
| Mustang fastback, olive, 81.6 mm | 497 | 35 / 59 | Front engine, ladder | 48 |

The preference for the larger ladder is a consequence of the declared unused-port heuristic, not measured strength. These results concern ten abstract bays and original bare frames, not ten actually installed mechanisms. In particular, none of the contested v0.89 whole-body alternatives has been promoted by the packaging search. Private photos and dense targets stay outside Git.

## v0.91 implementation contract

- `car-part-portfolio.js`: versioned metadata for the 77 existing source-linked compact definitions, 74 with executable nominal geometry. Derive local bounds/ports/studs/sockets/shafts from the same original nominal placement kernel, rather than treating catalogue names or pictures as fit evidence. Exclude two preview-only entries and one pitch-only entry from selection, including dynamically registered LDraw visuals. Existing source links and model reference releases remain attached; no newly measured moulds or actual per-colour SKUs are certified.
- `fitInBox(partId,box)`: try all 24 proper cardinal orientations and grid-aligned origins, verifying actual transformed envelope bounds. `reviewBays(package)` restricts candidates by functional role, withholds absent/unsupported/nonfitting parts, and reports static component options only. Rack/link cannot be installed by this stage; no executable differential, engine or seat definitions are present, nor do static gears/axles/bushes imply a transmission. Bay review is restricted to the candidate's existing spatial package, not a new topology search.
- `car-part-selection.js`: derive exact unoccupied nominal rail holes by reauditing the selected v0.90 frame. Compare four support families (straight liftarm, flat panel, curved panel, frame) on that fixed frame. Require two vertical 1-stud round bores at least two studs apart on each side and matching reflected geometry and bore patterns; generate two support pieces and four real 2780 pins. Use proper rotations, never invent a mirrored mould. Budget 360 proposals and 12 full audits per family; distribute search across anchor pairs before deeper shape variations. Withhold families with no passing result inside that budget (not proof that none can fit).
- Screen actual nominal cells against the shared sampled hull, full static wheel allowances, reserved mechanical/interior boxes and existing geometry. Reaudit the complete frame-plus-module and require one connected group, no nominal issues or reservation conflicts, and exactly four distinct pins each connecting the intended original rail port and intended new component port. Prefer a candidate only on the preferred complete v0.90 frame; otherwise report provisional/withheld. Rank by sample-based lateral hull gap, anchor separation and deterministic ID tie break; not strength, appearance or calibrated physical clearances.
- `exportStudy` independently verifies the unchanged base, six appended pieces, reflected shapes, exact unique pin/contact identities, full nominal audit and BOM. Export contains no dense hull or source images. UI displays independent candidate studies; the legacy preview, normal export and editor transfer are never replaced by the experimental assembly.
- Synthetic coupe and van package tests accept a liftarm module; sports-car package withholds preference because the frame is incomplete. An explicitly isolated rectangular broad-hull fixture (not a complete vehicle package) exercises successful nominal mounting for all four families, including a genuine stepped curved-panel proxy. Tests include unsupported IDs, mixed bores, 24 rotations, nonfitting box, deterministic replay, mirror geometry, exact inventory, withheld evidence and changed/duplicated pin identity rejection. No physical proof or full skin has been produced.

### Private Mustang regression on v0.91

All three same-input legacy placement and BOM hashes and entire v0.90 packaging summaries match exactly; the normal 338/295/497-piece models each retain one connected group and zero nominal issues.

| Reference | Mirrored free anchor pairs | Nominal accepted attachment families | Preferred support ID | Preferred lateral gap (studs) |
| --- | ---: | --- | --- | ---: |
| Shelby GT350, white, 56 mm | 174 | Liftarm 32523, flat panel 71709 | 71709 | 3.5 |
| Mustang fastback, olive, 56 mm | 139 | Liftarm 32316 | 32316 | 3.5 |
| Mustang fastback, olive, 81.6 mm | 256 | Liftarm 40490, flat panel 71709, frame 39794 | 71709 | 3 |

Each accepted study has six newly placed pieces (two mirrored supports and four exact seated pins), a single connected group and no nominal issues or target/wheel/reserved-space conflicts. Curved panels were withheld on these particular constrained frames, though accepted in the isolated broad-hull fixture. The 19 individual transmission-bay static options on each study are not a gear train. Steering and suspension are withheld for unsupported or nonfitting geometry; differential, engine and seats lack executable models in this portfolio. No physical testing or full-model generation is implied. Private images and dense targets remain outside Git.

## v0.92 implementation contract — coordinated skeletal body generation

The goal remains a complete original model, but this release connects multiple body regions on coordinated independent chassis alternatives; it does not pretend a sparse structure is a complete premium exterior.

- `car-coordinated-body.js` consumes the fixed v0.88 target, v0.90 complete packages and optionally the v0.91 selected attachment. It retains the original bare frame and never modifies the legacy preview or older studies. The two search families use different declared objective weights; surface-led uses the preferred chassis and can reuse its accepted attachment, balanced uses a different complete ladder/spine topology if available. Withhold if the package or three-axis depth review fails.
- Derive all open round bore positions and axes from the actual evolving whole assembly. Match actual proper cardinal orientations and exact reflected geometry/port templates. Generate paired mirrored modules with two pins per support and common symmetric center bridges with two pins to both reflected hosts. Additionally generate reflected braced outriggers: each side comprises two transverse real liftarms, a longitudinal tie, two base pins and two internal brace pins. Every support has two nominal contacts. This is a connected graph constraint, not a strength or rigidity certification.
- Spatial broad-phase buckets only prune exact nominal envelope overlap tests. Check every component and fastener against the shared half-stud hull, padded static wheel cylinders and all reserved mechanism/seat boxes. Require exactly the intended two bore identities for every pin, one connected group, full nominal replay and exact inventory. New modules can depend on earlier modules, not merely on the frame.
- Bound the search to 12 modules per family, 280 proposals and three full candidate audits per step. Diversify proposals by longitudinal third, direction, recipe, part family and anchor station. The guiding objective counts union coverage of new side, overhead, end projection rays and exterior near-boundary samples (upper/side/end, excluding underside-only and padded wheel-reservation samples), weighted toward underserved thirds; a smaller reach term encourages future attachment sites. This is a sparse heuristic, not a render or part-wise sum.
- Independently re-evaluate the full assembly including its frame with `Target.evaluate`. Report actual side, overhead, end and available corroborating-end mask IoU, all-surface proximity, longitudinal breakdown and protrusion samples. The disclosed global score is 65% mean available projection IoU, 25% all-boundary near-surface percentage, and 10% weakest longitudinal-third near-surface percentage. It is neither photo similarity nor a physical score. Separate search exterior-third percentages use the restricted guiding boundary and are not interchangeable with the all-boundary score.
- Build the module dependency graph directly from exact host IDs. For each of up to two candidate repair branches, remove a weak module and all dependent descendants (maximum three removed), explicitly prohibit the same old module geometries and try alternative weights/placements for no more replacements than removed modules. Only the best trial can replace the original; require score increase greater than 0.05 points and no available projection losing more than 0.5 points. Show rejected trials rather than promoting a worse result.
- Preference requires a complete package and adequate three-axis evidence, at least three modules, at least two longitudinal thirds with at least 0.1 percentage point additional restricted exterior coverage versus that chassis, composite improvement above 0.1 points and no outside-hull model samples. Partial results are explicitly not preferred. Candidate comparisons share the target scale but may have different underlying chassis; baseline-to-candidate metrics are always against that candidate's own bare frame.
- `exportStudy` replays the exact frame prefix, module placement sequence, mirrored or centered envelopes, distinct support and pin IDs, internal and earlier-host dependencies, unique exact contact identities, global nominal audit and BOM. No dense grid, source images or physical certification. The separate 3D viewer and JSON download do not replace the legacy model.
- Scope: this is a multi-module structural search, not finished body skin. The supported curved model is a stepped proxy; no general arbitrary-angle joint kernel or calibrated curvature has been added. Wheel arches enforce static exclusion only. Door openings/movement, realistic glazing, working mechanisms, styling features, load and assembly sequencing remain unresolved. The next evaluator should measure the actual candidate assemblies from nine estimated camera poses and target weak regions, before promoting a complete exterior.

### Synthetic acceptance fixtures

Tests build coupe, hatchback and van alternatives on original nominal packages; the low sports car and pickup retain explicit withholding when packaging is incomplete. They verify nested dependencies, reflected braced supports, centered bridges, exact contacts and BOM, target/space replay, deterministic search, accepted and rejected repair trials, bounded proposal counts, unchanged package/attachment summaries, tampered pin and placement rejection, missing parent rejection and missing depth withholding. These are synthetic silhouettes, not physical tests.

### Private Mustang regression on v0.92

All three legacy placement and BOM hashes, complete v0.90 packaging summaries and v0.91 attachment summaries match exactly. All six new candidates independently export their actual placements, exact pin contacts, module dependencies and BOM with one connected group, zero nominal issues, no reservation conflicts and zero model-sample protrusions. The numbers below are for separate skeletal prototypes on their own bare frames, not the legacy exterior models.

| Reference | Legacy pieces (unchanged) | Surface-led / balanced actual pieces | Preferred family | Preferred frame → body composite score | Side / overhead / primary end IoU, preferred |
| --- | ---: | ---: | --- | ---: | --- |
| White Shelby GT350, 56 mm | 338 | 97 / 99 | Balanced | 6.42 → 33.41 | 13.16% → 38.04% / 12.59% → 48.89% / 3.61% → 47.42% |
| Olive Mustang fastback, 56 mm | 295 | 86 / 96 | Balanced | 7.71 → 26.94 | 13.47% → 38.50% / 15.02% → 33.99% / 6.19% → 39.86% |
| Olive Mustang fastback, 81.6 mm | 497 | 101 / 110 | Surface-led | 4.98 → 28.92 | 8.72% → 25.42% / 9.34% → 32.55% / 4.19% → 51.61% |

Each candidate has 12 modules. Preferred results have 10, 9 and 10 dependent modules respectively and 46, 44 and 44 exact new seated pin joints. The large olive Mustang's surface-led study replaces a two-module branch, improving its composite score from 27.25 to 28.92 while respecting the individual projection tolerance. Its two alternatives install the existing curved-panel proxy in addition to flat panels and frames. The smaller candidates use panels, frames, beams and, where permitted, braced outriggers; their non-improving repair attempts are rejected. These improvements are versus each bare frame only, not versus the richer legacy models. In particular the restricted exterior coverage is still uneven, with some longitudinal thirds close to zero. This milestone establishes coordinated structural growth and repair, not a complete body or a physically certified model. Private images and dense targets remain outside Git.

## v0.93 — Nine-angle visual evaluation (implemented)

The source sheet and the generated assemblies are now assessed by an independent rendering/measurement stage, not scored only against their own 3D design field.

- `car-nine-view-evaluation.js` constructs eight surrounding views and an overhead view with a signed front direction and a ground-aligned shared target coordinate frame. Four approximate three-quarter poses choose from 3 × 3 yaw/elevation combinations using the source silhouette aspect and shared target hull alone; a small neutral-angle penalty breaks ambiguities. These are orthographic approximations, not calibrated recovered perspective cameras. Source registration is uniform (width for side/oblique/overhead, height for ends), with horizontal centring, bottom alignment for standing views and centre alignment overhead. No candidate-dependent scaling, camera selection or registration is allowed. Clipped or absent sources/models withhold a score.
- Render only actual nominal placements through `connections.place` with a deterministic 192 × 128 software triangle rasterizer, depth buffer and nominal box/32-segment cylindrical/annular part envelopes. No proposed wheel, target, mechanism or other guide pixels count as parts. The existing legacy model's mount ground offset is respected; exploratory assemblies use the target's ground frame. Colours are diagnostic, not catalogue colour availability, and nominal envelope holes/small features are simplified.
- The five assigned orthogonal views use reviewed source contours (including the existing silhouette recovery; internal holes may be filled). The four obliques use locally isolated source foreground components; no synthetic outline for missing data. Uploaded end images with unknown end labels are withheld, replacement side images conservatively withhold stale opposite/oblique evidence, and reassigned perspective cells are not double-scored. Shadow and reflections can affect extracted masks; generated views are correlated estimates.
- `evaluate` computes pixel-level overlap (intersection over union), coverage, precision, missing/excess counts, 3 × 3 screen-space discrepancy areas, three longitudinal missing-pixel totals from side/overhead, separate straight-on and oblique means, and common-view means with the same set of scored angles for all models. The four obliques were not used as hard 3D constraints; their aspect affects camera selection, so this is not a fully independent calibrated holdout test. These metrics are diagnostic, not a new body-selection gate, a semantic feature correspondence test, a colour comparison, CAD verification or buildability proof.
- A separate comparison selector in the existing review panel displays nine actual part-envelope renders and colour-coded overlap/error rasters (green overlap, orange missing, blue excess). The existing editor, preview choices, model/BOM exports and selection gates remain unchanged. Only compact summaries, not images, raster traces or masks, enter the model JSON. The private reference images remain in local browser memory.

### Regression and next milestone

Synthetic regression tests cover nonidentical poses, front reversal, occlusion independent of triangle submission order for separated faces, fixed framing/size, annular openings, ground offset, unsupported parts, no guide material, common-view clipping, incomplete/unlabelled sources, perspective reassignment, uniform image registration, determinism and non-certification. The original private Mustang workflow exercises both source sheets and two wheel scales; see the benchmark report below. The next milestone (v0.94) will turn view-space error regions into bounded, multi-view-guided module proposals and dependency-aware replacements, retaining the legacy path and existing exact nominal connection/wheel-reservation gates. In particular, front/rear coverage and previously absent wheel installations remain separate hard engineering problems, not something a mask score can certify.

### Private Mustang regression on v0.93

All three replays scored all nine views for all three actual assemblies (81 assembly-view comparisons). Existing placements/BOM hashes, earlier stage summaries and independent body study exports are identical to v0.92. These are mean silhouette IoU figures, not the earlier hull composite, photorealistic likeness or physical fit.

| Reference/scale | Existing model | Surface-led study | Balanced study |
|---|---:|---:|---:|
| White GT350, 56 mm | 338 pieces / 62.11% | 97 pieces / 36.19% | 99 pieces / 40.38% |
| Olive fastback, 56 mm | 295 pieces / 74.00% | 86 pieces / 27.61% | 96 pieces / 39.31% |
| Olive fastback, 81.6 mm | 497 pieces / 72.38% | 101 pieces / 35.73% | 110 pieces / 38.35% |

The balanced study has the larger nine-view mean on all three benchmarks; the existing model remains visually stronger. In particular the large olive fastback had a different v0.92 hull-score preference; visual diagnostics do not silently override that selection. The skeletal body studies still miss much of the front and rear and contain no mounted wheel installations. No target proof or physical certificate is implied.

## v0.94 — Bounded automatic design optimisation (implemented)

The visual review now drives a separate append/repair loop through the genuine connection-constrained body generator. It does not simply choose a higher-scoring legacy model or modify the v0.92 candidates.

### Sources, fixed cameras and scoring

- `car-visual-feedback.js` consumes the same prepared v0.93 camera frames and registered masks (no candidate-dependent zoom, source edits or pose changes). It keeps the original v0.93 diagnostic comparison intact. In an oblique mask only, interior pixels bracketed by observed foreground in both a row and column are recovered as silhouette hypotheses, never outside the observed row/column extents. This addresses specular/background-coloured holes but can also fill a genuine opening.
- Reviewed orthogonal views are weighted 1. Obliques are provisional (weight 0.5 up to 8% recovered area; 0.25 above 8% up to 25%); more than 25% recovery or more than 20% shared-hull pose aspect error gives weight 0. Unregistered/clipped sources are unavailable. These thresholds are deliberately conservative heuristics, not calibrated likelihoods. Withheld but registered obliques still have diagnostic raw and recovered-mask scores. A reviewed side, overhead and assigned front or rear plus at least three weight-1 views are mandatory; an unlabelled replacement end cannot satisfy the gate.
- The adviser computes nine actual part-envelope masks, not reserved wheels, from fixed camera rasters. For additions, exact binary mask union gives a fast screening score; every accepted proposal is re-rendered from its full actual placement array and checked against that union. Side/opposite-side/overhead missing/excess pixels map through the camera to low/middle/high world-X thirds. Combined score weights and per-view confidence are recorded separately from the original visual review and 3D hull score.
- A checkpoint must gain at least 0.15 percentage points in confidence-weighted silhouette IoU, preserve the orthogonal mean, lose no more than 0.35 points in any reviewed orthogonal view or 0.75 in a positively weighted oblique, and not clip any registered view. Independently, it cannot reduce the hull composite or sampled near-surface coverage, may lose at most 0.5 points on any hull projection, and must have zero outside-hull voxels. Lower-confidence withheld angles cannot veto otherwise qualifying changes: their diagnostic scores must be inspected. Never interpret IoU as overall resemblance or mechanical quality.

### Actual connected search

- `car-coordinated-body.js` now reuses the exact v0.92 nominal proposal generator, leaving its deterministic normal search unchanged. Each eligible original body has a separate, fixed-frame optimiser with four growth steps, up to 42 extra pieces and four extra modules, maximum 280 geometric proposals per step, a region-stratified shortlist of up to 16 actual visual evaluations, and up to four full proposal audits. Weak-region feedback prioritises anchor strata; accepted changes are ranked on actual multi-view gain. Proper rotations, catalogue part identities, exact pin contacts, connected groups, static wheel and mechanical-space restrictions and full independent audits are mandatory.
- The repair phase can try two dependency-closed branches of at most two modules each, with bounded regrowth and no identical geometry replay. Each trial must beat the pre-removal state **and** the original baseline; preserve the best original-relative checkpoint, not just the last locally improved candidate. Rejected branches do not alter the source assembly.
- `car-design-optimiser.js` retains non-dominated accepted studies (weighted overlap, hull composite, fewer pieces) and recommends the highest-overlap one within those alternatives. This is a bounded deterministic search, not a global optimum or an unlimited genetic process. The user's current model is not automatically swapped. For every accepted result, an independent re-audited JSON export includes the exact placements/BOM, dependency graph, contacts, camera-score comparison, reference-confidence summary and search trace. Raw source masks and image pixels are never exported. The 3D selection and nine-angle gallery show accepted proposals independently; prior exports and editor transfer are unchanged.
- The current browser orchestration remains synchronous. A worker/cancellable scheduling refactor is still desirable for complex models; the deterministic search budgets bound added work. No physical installation of wheels, steering, suspension or drivetrain is attempted by this stage. Those are absolute engineering constraints to integrate in the next milestone.

### Private Mustang regression on v0.94

These are confidence-weighted silhouette overlap values computed on the same registered source/camera set before and after optimisation, **not** the unweighted unrecovered v0.93 score and not a physical or total likeness rating. The existing model, earlier study summaries, original v0.92 candidate placements and exact inventories, and v0.93 diagnostic scores remained identical on all three replays.

| Reference | Original experimental body | Optimised actual pieces | Weighted IoU before → after | Independent hull composite before → after |
|---|---|---:|---:|---:|
| White GT350 56 mm | surface (97 pieces) | 131 | 41.75% → 46.94% | 32.29 → 35.78 |
| White GT350 56 mm | balanced (99 pieces) | 136 | 44.68% → 48.90% | 33.41 → 35.74 |
| Olive fastback 56 mm | surface (86 pieces) | 104 | 26.03% → 31.26% | 19.28 → 23.70 |
| Olive fastback 56 mm | balanced (96 pieces) | 111 | 38.57% → 41.60% | 26.94 → 29.40 |
| Olive fastback 81.6 mm | surface (101 pieces) | 116 | 36.15% → 41.72% | 28.92 → 33.79 |
| Olive fastback 81.6 mm | balanced (110 pieces) | 134 | 36.62% → 45.06% | 24.44 → 30.78 |

All six independent studies accepted nominal improvements, including one genuine dependency-branch replacement in the olive 56 mm surface-led study. All three references retain both alternatives on the bounded Pareto frontier; balanced is the diagnostic preference on weighted overlap. The white reference has two rear three-quarter masks with over 25% recovered area, so those two stay diagnostic with zero optimisation weight; all four olive obliques are provisional. The front and rear are still underbuilt on several studies; improvements do not imply a finished model. The synthetic van and hatchback exercise different shapes, fallback, exact raster union and re-render equality, deterministic output, confidence, dependency and export tamper rejection. More independent real-photo vehicle types and mechanical integration are next.


## v0.95 — Coordinated wheel, bearing and body integration (implemented)

The new `car-mechanical-integration.js` consumes the same target, selected tyre pair and original v0.90 spatial package. It does not transplant the legacy model or modify the v0.92/v0.94 body placements. Two original mechanical alternatives use the front/rear engine-bay hypotheses (the engines themselves are not installed). Each tries up to 48 wheel layouts, constrained to real 5 × 7 frame orientations, five supported rail widths, a maximum 0.5-stud longitudinal and half-track offset, and 0.25-stud nominal ground offset. The wheel height is on the half-stud grid; the 81.6 mm tyre has a -0.1-stud nominal ground offset. Individual paired mounts can have two round bearing contacts, while narrow models have one: the latter have no axle-bending or bearing strength proof.

### Independent constraints and body regeneration

- The original package audit remains unchanged. The new wheel-aware ladder reserves exact support pin positions before rail slicing and transverse member selection. An alternative integrates the wheel frames into the longitudinal rail ends with two-pin overlap joints on each side, important when moving the rail plane would fall outside the estimated hull. Both use real part placements, not reserved shapes.
- Each accepted assembly contains four documented tyres and concentric matching keyed rims, four separate stub axles, actual inboard/outboard half-bushes and full/half-bush spacers. Each support frame has at least four exact frame-to-rail pin joints, each axle engages the specified one or two round frame bores, the keyed rim and every keyed collar/spacer. Residual nominal stack space must not exceed 0.5 stud, and the axle span must cover the complete stack. There is at least a 0.5-stud inboard tyre-to-bearing margin in the accepted nominal package; both intended and actual static tyre cylinders with 0.5-stud radial/lateral allowances exclude non-wheel structure.
- Only the explicitly generated wheel-stack IDs can enter their own wheel reservations; bearing frames, their specific attachment pins and corresponding axle stacks can consume their assigned axle bay only. Record all consumed bay IDs and occupants. The transmission corridor may be longitudinally shortened around support-frame ends, retains its width/height, must remain at least 3 studs long, and is resampled against the fixed hull. Engine and interior seats are not exempt. Occupied zones are marked as such in export, never labelled as untouched space.
- The new mounted body search reuses the original body proposal and dependency-repair engine with at most eight modules per mechanical candidate. Every added part passes original and installed wheel clearance, remaining full bay constraints, hull and complete nominal C assembly checks. Every original mechanical mate is preserved, and no new contacts on the existing axles are allowed. An added skeletal body must meet the existing minimum module count, improve structural hull coverage across at least two vehicle thirds and have zero outside-hull voxels (the explicit wheel stacks are evaluated separately by their mechanical/bounds audit). Otherwise retain the valid wheel chassis instead of silently promoting weak body growth. This is still bounded synchronous search, not a complete exterior or a global optimum.
- The mounted body and/or bare wheel study has independent 3D selection and nine fixed camera render comparisons on the same source target. Previous v0.93 unrecovered and v0.94 recovered/weighted diagnostic scores are unchanged. Downloads reconstruct the mounted layout independently, verify all contacts, placements, exact quantity BOM, occupied/reallocated bays, and use the shared exact module identity/mirroring/dependency audit to validate added structures. No source masks, images or private reference traces are committed or included in these exports.

### Regression observations

| Private reference | Front-engine-bay study | Rear-engine-bay study | Wheels and nominal bearing contacts per candidate |
|---|---|---|---|
| White GT350, 56 mm | 96 pieces, 8 body modules (44.44% IoU) | 104 pieces, 8 body modules (48.78% IoU) | 4 wheels, 4 round bores |
| Olive fastback, 56 mm | 64-piece wheel chassis; body gate withheld (42.48% IoU) | 105 pieces, 8 body modules (56.97% IoU) | 4 wheels, 4 round bores |
| Olive fastback, 81.6 mm | 131 pieces, 8 body modules (51.29% IoU) | 131 pieces, 8 body modules (51.29% IoU) | 4 wheels, 8 round bores |

IoU here is mean unrecovered fixed-camera silhouette overlap (the v0.93 diagnostic), not the v0.94 weighted recovered-mask measure or physical/detailed likeness. The former placements, inventories, study summaries and v0.93/v0.94 scores remain byte-identical across the three private replays. The smaller white reference needs integrated bearing-frame rail ends; the smaller olive reference uses a stacked 7-wide ladder, with track increased by 0.5 studs relative to the proposed target. The larger olive reference uses a stacked 11-wide ladder and a shortened transmission corridor, with two separated round bearings per wheel. Its two body search outcomes have the same nominal structural score and should not be interpreted as distinct mechanical performance alternatives. The synthetic van and reversed-front hatchback also exercise mounted body growth; a wider van fixture intentionally withholds both layouts because the candidate supports intrude on its reserved engine/interior space. No general fit guarantee is made.

**Next:** wheel-support study is stationary and independent of all other mechanisms. Re-plan the occupied front suspension/steering and rear axle bays using a source-checked real steering knuckle, linkage and suspension vocabulary, generate connected alternatives, and explicitly audit swept motion and interference before adding powered drive. Physical assembly, load, friction/retention and rolling tests remain essential; no physical buildability certification or purchasing integration.


## v0.96 — Parallel steering and continuous motion study (implemented)

### Original mechanism architecture

- The existing v0.95 mounted candidates are inputs, not changed in place. Remove only their front bearing frame(s), dependent attaching pins and front wheel stacks. Require the residual stationary chassis to remain independently connected. Choose actual unoccupied round vertical bearing ports one stud ahead of or behind the original wheel centre. Use existing beams to support the kingpin; there is no invisible joint or substituted wheel.
- Source-linked nominal catalogue addition: [LDraw 6536, James Jessiman, official 2025-09, CC BY 4.0](https://library.ldraw.org/parts/11777). The source has perpendicular round and cross bores one stud apart. We use an original simplified two-cell envelope and mesh, not the LDraw mould mesh. Part names/IDs and nominal geometry are data references rather than claims of physical compatibility. Existing visual-only steering racks and links remain excluded.
- Each vertical 4L axle is keyed to a 6536 carrier, a 60483 steering arm and two half-bushes, and rotates in one stationary round rail bore. Each original tyre/rim/stub-axle and spacer combination is rebuilt for one carrier bearing at the original neutral wheel centre. Rear wheel stack and all retained mates must be unchanged. A whole-width beam connects the two identical cranks using two fully seated frictionless pins. The bar translates through a small XZ arc without yaw; both kingpins yaw by the same angle. This is a manually operated parallel four-bar, not a rack or Ackermann mechanism.
- The bounded 32-layout search enumerates fore/aft pivots, above/below bearing, arm layer, crank direction and tie-bar layer for each engine-bay hypothesis. Require exactly the declared four inter-group joints, all wheel and kingpin contacts, one connected neutral assembly, independently connected fixed chassis and no intrusion into unrelated reserved bays. New mechanisms use target overall neutral length, width and ground/height bounds; unlike the fixed body, the mechanism is not voxel-matched to the estimated exterior. Motion screening includes actual installed parts and remaining unrelated reserved bays, not the unobserved physical clearance of the real vehicle. Front bays occupied by actual steering pieces are explicitly marked. Any earlier shortened transmission corridor is conservatively retained.

### Continuous nominal envelope review

- Only four rigid transform groups exist: stationary model, two mirrored kingpin/carrier/wheel/crank assemblies, and translating tie beam/pins. All neutral cardinal-grid part interfaces are validated by the established connection engine; the only permitted cross-group contacts are the two actual stationary round kingpin bores and the two actual arm pin bores. Non-grid motion poses are display-only; the neutral assembly and complete parts inventory are re-created for download.
- Horizontal rotating boxes bound nominal occupied cells. Wheel cylinders are conservatively enclosed by horizontal 0.5-stud slices (holes are filled for cross-group clearance); vertical bushes use the existing nominal circular outer radius. Same-transform groups retain their audited neutral contact relationships. Vertical intervals which do not overlap need no XZ test. The only cross-group contact exceptions are the individual expected rod/port cells, not entire parts. For each interval, separating-axis or disk/rectangle separation at its midpoint is compared to a conservative bound on displacement of both shapes over the entire interval (maximum horizontal radius times half angle). Inconclusive one-degree intervals are bisected to 0.125°; stop at the first unproved interval, not an extrapolated or claimed physical limit. The search cap is ±25°, and both signs must reach at least 8°. This is a nominal geometric envelope result, not measured running clearance; a blocked interval can be an inflated envelope or an unresolved bound.
- Actual previously generated skeletal body modules are reattached only if all their exact fixed pin contacts remain and every retained mate is preserved. A branch depending on a removed or moving host is omitted; at each accepted branch the original continuous travel must be preserved. No new arbitrary body is pasted over a moving tyre. This gives the steering alternative independent nine-view neutral renders and exact JSON export, not an automatic replacement of the existing model. The UI shows the orange mechanism with an angle slider and explicit travel blockers; all earlier choices remain available.
- The large wheel layout trades its two-bearing front support for one small carrier bearing per wheel. Neither vertical bearing rigidity nor sideways load, tyre deformation, pin friction, retention, rolling clearance, assembly access or joint wear is tested. The current models are skeletal chassis alternatives, not premium supercar exterior designs or physically certified mechanisms.

### Regression gates

`node car-steering-integration.test.cjs` exercises source-linked perpendicular interfaces, a deliberately obstructed sweep, unchanged rear stacks and mates, exact four tyres/rims/BOM, analytical tie/arm closure in both directions, neutral export after pose, tamper rejection, the 32-trial gate and honest fallbacks. A synthetic van and reversed-front hatchback reach a nominal steering candidate; the earlier wide-van and incomplete-reference cases withhold. The private nine-view runner also exercises the real UI slider and verifies that the download remains the exact neutral placement/inventory even after previewing a turn.

### Private steering layout regression

| Private vehicle reference / scale | Front-engine-bay alternative | Rear-engine-bay alternative | Accepted nominal range |
|---|---|---|---|
| White GT350 / 56 mm | 101 pieces, 7 retained body modules | 109 pieces, 7 retained body modules | -15.5° to +15.5° |
| Olive fastback / 56 mm | 72 pieces, no retained body modules | 113 pieces, 8 retained body modules | -9.375° to +9.375° |
| Olive fastback / 81.6 mm | 125 pieces, 6 retained body modules | 125 pieces, 6 retained body modules | -12.5° to +12.5° |

The first white limit is the nominal tie-bar/kingpin clearance bound; the olive limits are tyre/rail clearance bounds. These are continuous nominal screening limits, not verified real-world steering angles. The large model now has six round wheel-bearing contacts rather than eight (two front, four rear). The source geometry, old photo-model placements and inventories are not replaced. The catalogue inventory and steering-bay options now include 6536.

**Next:** improve steering range and physical engineering via stronger multi-bearing wheel carriers/hinges and explicit Ackermann or rack actuation; then add independently validated suspension travel, including the combined steer-and-bump envelope. Incorporate original chassis load-path analysis, assembly access, instructions and physical prototype tests before claiming buildability. Keep BrickLink purchasing on hold.

## v0.97 — Dual-bearing steering and longer crank search (implemented)

- Rebuilds front steering alternatives from the existing mounted chassis. For each original pivot bore, search 3L, 5L and 7L stationary parallel brace liftarms at the adjacent vertical layer; two most-separated available chassis bores must accept actual friction pins. Search both fore/aft pivots, arm layers, crank lengths/directions, tie-bar layers and long-crank orientation with a fixed cap of 384 trials per package hypothesis. A 5L keyed axle passes through the two stationary round bores, the rotating carrier and arm, with two half-bushes. The secondary support is independently pinned; it cannot simply float on the moving kingpin. Exactly eight brace pin-end contacts and six cross-group joints are required.
- [LDraw 71708, Gerald Lasser, official 2024-08, CC BY 4.0](https://library.ldraw.org/parts/26188) establishes the cross bore at the elbow and three parallel round bores. The two-stud crank can move the tie load away from the pivot. Its original simplified conservative 2 × 3 occupied-cell model includes infill; no proprietary mould mesh or set assembly has been reproduced. The existing 60483 one-stud crank remains a search option. Other existing steering and gearing workflows do not depend on the new part.
- Reuse v0.96 bounded continuous-motion screen with nominal target/bay limits. Rank by greatest symmetric neutral travel, then shortlist at most eight equal-best layouts, preserving original stationary body modules only if their exact connections survive and the entire accepted range remains. Rank finalists by retained body module count, then piece count. This deliberately prioritises mechanism feasibility over skeletal body coverage and can miss feasible solutions outside the bounded enumeration and shortlist.
- A separate option, never a replacement: show teal stationary braces, orange steering, named blockers and previous range, independently review nine neutral silhouettes, export revalidated exact placements and BOM, trace each bearing and brace connection. The neutral model/parts inventory must not depend on animated display poses.
- Automated tests exercise van, opposite orientation hatchback and missing-reference outcomes, nominal crank port closure, fixed chassis independence, exact rear contacts and export tampering. Both Mustang reference sheets are replayed privately (original images are not published).
- The vertical kingpin gains two supported bores, but each front stub axle still has one wheel bearing. The nominal clearance method is not a physical tolerance/load/strength audit. No suspension is installed; neither Ackermann geometry nor steering rack, combined bump-and-steer travel, structural performance, assembly sequence or physical buildability has been demonstrated. Next: independently generate suspension mounting/arm geometry and travel before attempting combined motion or drivetrain.

### Private dual-bearing regression

| Reference / wheels | v0.96 nominal sweep | v0.97 front-engine-bay alternative | v0.97 rear-engine-bay alternative |
|---|---|---|---|
| White GT350 / 56 mm | ±15.5° | ±23.875°, 77 pieces, 1 body module | ±23.875°, 97 pieces, 3 modules |
| Olive fastback / 56 mm | ±9.375° | Withheld (clearance/bay/bounds failures) | ±9.375°, 119 pieces, 8 modules |
| Olive fastback / 81.6 mm | ±12.5° | ±12.5°, 131 pieces, 6 modules | ±12.5°, 131 pieces, 6 modules |

All five accepted alternatives have four stationary kingpin bore contacts; the larger olive layouts still have only two front and four rear wheel-axis bearing contacts. The white travel increase is about 54%, at the cost of fewer skeletal body branches (previously seven in each study). The olive travel limit is still controlled by the tyre/rail envelope. Existing placements, exact inventories, target, shape studies, scores, mounted/steering study summaries and earlier export hashes were unchanged on all three replays; only the portfolio and bay-review metadata includes the additional part. The private UI benchmark independently checked new neutral exports after motion preview, with exact BOM, four vertical bearing contacts, eight brace pin-end contacts and nine views. These are digital engineering studies only.
