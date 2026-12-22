# Technic Design Lab — v0.38 preview (conditional axial bush stacks)
An independent experimental design engine for custom mechanical brick builds, with an eventual goal of producing original photo-to-Technic models.

## Run
Serve this directory over HTTP, for example `python3 -m http.server 3000` and visit `http://localhost:3000`. The engineering tools also work offline, but the cloud catalogue and private accounts require internet access. The browser SDK is pinned to Supabase JS 2.120.1.
 
The configured project uses a public **publishable** key, not a service-role key. Supabase Row Level Security protects each user's inventory, design records and parts lists. The source catalogue and colour/element records are readable by guests and read-only for clients. Never add a secret/service-role key to frontend files.

When hosting, set the actual HTTPS host as the Supabase Authentication Site URL and add its exact redirect URL to the allowed redirect list before testing signup/confirmation. Email confirmation is still controlled by Supabase settings. Production: https://papaya-otter-4fdc06.netlify.app/ (configured authentication site and exact redirect).

## Cloud integration
- Search the complete official BrickLink parts export from 19 December 2026 (97,614 unique entries); browse categories, alternate IDs, recorded weights/dimensions and known colour combinations. Searches use server-side pagination. Original Rebrickable-only IDs remain available by exact ID and in existing designs.
- The BrickLink export contains 215 colour references, 1,232 category definitions and 111,523 part-colour-code rows. Original Rebrickable colour IDs and 9,922 element records remain for saved designs. Identical case-insensitive colour names are matched to existing internal IDs; other named colours get distinct internal IDs. The historic colour key prefix rb: remains stable for saved designs, including newly added colours. The Not Applicable entry has no RGB or selectable colour. Element codes are not a complete colour-availability guarantee.
- Email/password sign-in, signup and sign-out. Personal quantities and notes stored by part and colour, with a distinct unspecified-colour option.
- Save/open/download/delete private gear trains, chassis briefs and connection assemblies. The database creates the saved design and BOM atomically using the caller's access rights. Saved results default to concept-only; there are no generated physical building steps yet.
- The original gear and chassis planners retain their limited calculation models. Supabase geometry metadata also records all 42 editor models and distinguishes nominal connections from visual-only models. Catalogue descriptions and nominal geometry metadata are not physically verified. Generic gear ID 3648 is retained for compatibility and labelled as an alias rather than a canonical source match.

Database migrations under `supabase/migrations/` match the migrations already applied to the configured project. Do not reapply them manually against that live project. The raw official exports live in the non-exposed bricklink_import schema, with source counts and SHA-256 manifest; scripts/promote-bricklink.sql is the validated data promotion, not a standalone reimport. The source files are not committed to Git. BrickLink reuse permission is confirmed by the project owner. Original supplemental data attribution: Rebrickable CSV snapshot mirrored by [CanardConfit/lego-inventory-tool](https://github.com/CanardConfit/lego-inventory-tool/tree/main/data/rebrickable), committed January 23, 2026.

## LDraw model library
- Official LDraw release 2026-11: 12,801 catalogue entries matched using explicit BrickLink metadata or exact unprinted part IDs. 766 ambiguous keyword matches are intentionally omitted; identifiers do not prove physical fit.
- All 12,796 distinct matched LDraw file IDs are candidates for expanded previews. Dependency-complete gzip bundles are built separately against the pinned official archive and checked by the actual browser parser before import to Supabase. The catalogue lists available model IDs from Supabase (with the original 948-model manifest as a fallback); model geometry is fetched only when needed. Models requiring unsupported texture mapping, containing missing/circular references, or exceeding renderer limits retain their source links. The coverage counter reflects stored model IDs, rather than planned imports.
- Original model file headers and licences are preserved within each bundle. Geometry and derivative preview credit: **The LDraw Parts Library**. See https://library.ldraw.org/documentation/licenses-and-legal/legal-information and the individual files' CC BY 2.0, CC BY 4.0 or CC0 terms. To reproduce the verified model bundles, use `python3 scripts/build-ldraw.py --archive /path/to/complete.zip --manifest scripts/ldraw-matched.json --output /path/to/geometry` followed by `node scripts/validate-ldraw.cjs /path/to/geometry`. A supplied archive must match the pinned SHA-256. If the official rolling archive changes, refresh the matching manifest against the new archive before importing. Netlify builds only the application and never downloads the rolling archive, so future website builds do not depend on LDraw download availability.
- The existing placement engine continues using 42 nominal connection models. The LDraw previews do not replace connection geometry, provide physical verification, or simulate movements.
- v0.9 preview: The source-matched catalogue can add its stored LDraw models to the same 3D editor as visual-only pieces. Geometry is converted from 20 LDU per stud and centred around the model bounding box; users can move, rotate, colour, inspect and save these pieces. The saved JSON records exact source model IDs and reloads their source geometry on reopen. Up to 20 visual LDraw parts may be used in one assembly for responsiveness; each source mesh is capped at 25,000 triangles. Their geometry is not used to claim physical attachment, collision-free placement or stability. Unavailable, oversized or unsupported models remain catalogue previews. The 42 original nominal editor models and mechanical checks are unchanged.
- v0.10 preview: Parse **complete, named LDraw Technic hole primitives** from dependency-complete source bundles and retain their transformed candidate centre and cardinal axis. Sources: `connhole.dat`, `beamhole.dat`, `peghole.dat`, `axlehole.dat`, `axl2hole.dat`, `axl3hole.dat` and `axl4hole.dat`. Ignore partial geometry, unrecognised primitive families, skewed, stretched, overlapping/ambiguous source types and non-cardinal axes. Select the **visual LDraw piece first**, then a nominal target part, choose matching round/cross hole types and click **Align preview holes** for a provisional one-stud-offset alignment. This is geometric positioning only, not a connector fit, verified mechanical snap, collision certification or promise of physical retention. Candidate holes never enter the nominal collision or connection validator, which continues to report PREVIEW_ONLY.
- v0.11 preview: Recognise complete LDraw `axle.dat` cross-shaft segments, full `connect.dat` / `connect2.dat` and `confric.dat` / `confric2.dat` pin primitives, and circular sets of standard `tooth8.dat`, `tooth16.dat`, `tooth24.dat`, or `tooth40.dat` spur teeth. Partial perimeter/slot/fraction primitives do not become full connectors. Candidate interfaces have a transformed centre and axis; only complete, roughly cardinal references are included. The editor may propose a pin-to-round-hole, axle-to-cross/round-hole, or standard spur-gear pitch alignment. Profile mismatches are rejected, and any suggested pairing stays visual-only and **PREVIEW_ONLY**: not an actual collision check, mating depth, torque verification, tooth phase, retention check, or physically verified attachment. The new checks do not change the existing 42 nominal engineering models, upload keys, or database schema.
- v0.12 preview: The 3D editor's assembly report now performs a **bounded, broad-phase visual clearance screen** between LDraw triangle envelopes and nominal engineering part envelopes. It reports possible overlaps for manual inspection, without claiming true triangle-solid penetration. A negative result **does not prove fit or clearance**; holes, intended insertion, tolerances, LDraw-to-LDraw pairs, motion and gear phase are not analysed. Work is capped per mesh and per pair for responsiveness, and incomplete scans are marked partial. The existing nominal validator remains unchanged and LDraw pieces remain PREVIEW_ONLY.

## Reusable construction techniques (v0.13 preview)
- The new **Technique library** tab contains four small, **original** engineering examples: two-beam pinned joint, axle through modelled bearings, spur-gear reduction, and a rolling frame. Each is generated from existing offline model coupons and checked by the same nominal connector validator before it can be opened in the 3D editor. Parts and recorded colour data remain editable and exportable.
- A passing nominal software check is not proof of strength, fit, axial retention, friction behaviour, motion or safe physical build. The library labels the validation scope and supports no claims about stress or stability.
- The premium reference study queue lists Bugatti Chiron 42083, Porsche 911 GT3 RS 42056, Lamborghini Sián 42115 and Ferrari Daytona SP3 42143 as potential future research examples only. **No premium set manual has yet been parsed or incorporated into the technique examples.** This keeps provenance explicit and prevents unsupported assertions that the engine has learned from official set instructions.
- Future work may attach permitted, reviewed source-derived subassemblies with a record of model ID, instruction reference, human verification, and permitted reuse rights. The current examples are the project's own baseline.

## Source-backed subassembly study records (v0.14 preview)
- In the **Technique library** tab, paste or choose a **local JSON** file in the `technic-source-study-v1` format. No file leaves your browser and the app does **not** publish, upload, store in Supabase, train a model, or automatically accept imported claims as verified.
- A source record contains a title, engineering focus, a declared source kind (`official-instructions`, `licensed-model`, or `original-design`), creator, set number where applicable, precise book/page/step or model locator, source-use category and notes, **actual placement records**, and an ordered `steps` list whose `add` arrays reference each placement ID exactly once.
- The local inspector validates part IDs and orientation against the **existing nominal-only** engineerable models (1–100 placements), rejects incomplete/duplicate step sequences, derives the BOM from placements, runs nominal connection checks and extracts connection pattern counts, part-family counts and bounds. It **does not** accept incoming "verified" or BOM assertions. Source authenticity, rights, mechanical/physical clearance and reuse status remain `not-independently-verified` or `not-tested`. Every study is `readyForPublicLearning:false`, even if the nominal connection checks pass.
- Choose **Load original worked example** for an original two-beam pinned-joint record with 2 build stages, then inspect it, open the draft in the 3D editor, or download the reviewed *format* as a JSON **draft** (not a vetted/approved learning example).
- For the premium Bugatti/Porsche/Sián/Ferrari study queue, **Download blank study template** creates an incomplete record with the relevant set number but no invented source page, steps or part placements. Blank templates cannot pass inspection until accurate information is supplied. The site **has not** ingested or verified official build manuals.
- Study JSON is limited to 160 KB; only text is displayed from untrusted source metadata. Import does not add permanent catalogue entries, create a server record, upload source pages or grant reproduction rights. Future human reviewers can validate permitted evidence before any public technique-learning dataset is created.

## Progressive step-sequence importer (v0.15 preview)
- The **Technique library → Step-by-step assembly importer** accepts only **manually prepared local JSON** using the `technic-step-sequence-v1` schema. A stage includes an exact book/page/step or original-design locator plus full nominal part placement objects in an `add` list. It does **not** extract part placement geometry from PDF pages, photographs or videos, and does **not** fetch, download or store premium-set instructions.
- The importer strictly checks source description and rights-use category, distinct per-stage locators, consecutive stage numbering, unique placement IDs and the existing nominal part geometry constraints. Limits are 160 KB JSON and 1–100 stages / 1–100 pieces, with a total of 100 placed pieces per study. Incomplete or incorrect manually entered geometry is not silently repaired.
- It converts the ordered placements to a compatible `technic-source-study-v1` record **preserving each stage's source locator**. The app calculates the cumulative assembly, new nominal mates, connected groups, nominal issues at each stage, and the final source-study BOM. Each stage can be opened in the **3D builder**. Early stages may legitimately appear disconnected or unseated; a nominal check is not physical validation.
- The **review worksheet** lets a user record one of *not reviewed*, *compared with source (self-attested)* or *needs correction*, plus personal notes, and download those as a local JSON file. It is never treated as an independent verification, publishing permission, a physical fit test or approval to train on a copyrighted source. Review metadata passed in a source import is ignored.
- Use **Load original two-stage example** to test the workflow. Set 42083 / 42056 / 42115 / 42143 cards provide **blank stage-sequence templates**, with no invented book/page numbers, steps, parts or evidence. No official premium-set instruction contents have yet been studied or imported.
- No database schema changes, no automatic uploads, no model training and no publication of source-derived designs. A human source check, rights review and mechanical confirmation remain necessary before accepting any premium-set patterns into a shared verified library.

## Assisted instruction image annotation (v0.16 preview)
- The **Technique library → Assisted instruction-page annotation** workspace accepts a locally selected PNG, JPEG or WebP page (maximum 12 MB). It scales the image to a maximum of 1,000 display pixels per side. The image pixels stay **in volatile browser memory only**: no cloud upload, no Supabase changes, no transmission, no image data in exported JSON, no permanent storage.
- Click on a plausible LEGO piece in the image. A bounded, seeded **colour-connected region** algorithm can highlight part of the clicked patch. If that is unreliable, it falls back to a tiny manual marker. This is **NOT a part identification model**: colour segmentation can mis-select multiple pieces, part fragments or backgrounds and does not infer a part ID, quantity, orientation, or 3D pose.
- A human **must** choose a modelled nominal part ID, manually enter x/y/z stud coordinates, set the overall original or permitted instruction-source details, and provide a unique page/step locator. Every marker is linked to one placement ID and retained as **unverified** normalised (0–1) rectangle metadata, alongside the local page filename (not the page bytes). Only the original 42 nominal engineering part types are currently candidates; unmodelled parts cannot be invented.
- **Record this stage** performs the same v0.15 nominal checks, then adds the marked placements to a cumulative stage sequence. **Export annotated study JSON** writes a `technic-step-sequence-v1` draft; **Open assembled draft in 3D builder** loads manually entered coordinates. The existing step importer validates annotation ID ownership, counts, bounds and origin labels, and **overrides any asserted verification status** to `unverified-annotation`.
- No OCR, no automatic manual page extraction, no automatic part recognition, no 2D-to-3D reconstruction, no licence/source verification, no physical connection certification, and **no model training**. Premium-set study references are blank until actual permitted material is examined. Every record remains `readyForPublicLearning:false`.
- Region search is bounded for responsiveness and rejects likely paper/background areas. A highlighted patch is evidence of a visual colour area only. Coordinates and mechanical feasibility must be independently checked before using any result to build.

## Tentative part suggestions from nominal 3D shapes (v0.17 preview)
- In **Technique library → Assisted instruction-page annotation**, click a coloured region of a **locally loaded image**. Besides the previous marked region, the new tool can rank up to five **possible part IDs** by comparing its binary occupancy silhouette with reference views generated from the project's **existing nominal engineering meshes**. This is a **limited subset** of the catalogue, not a model trained against the entire BrickLink or LDraw inventory.
- Reference silhouettes are generated on demand from the project's original, approximate nominal part models. Five 2D projections (front, top, side, two diagonals) are rasterised into 28×28 masks. A bounded region mask from the previous local colour segmentation is compared using rotated/mirrored intersection-over-union, plus an aspect-ratio heuristic.
- A score such as `72/100` is only **relative, uncalibrated shape agreement**, **not a probability of correct identification**. The algorithm cannot guarantee correct part number, exact physical scale, Lego mould subtype, colour, orientation, quantity or pose. Occlusion, lighting, perspective, image shading and segmentation errors can produce weak or misleading matches. The engine still does not use full 98k+ catalogue rows or learn from premium manuals.
- Clicking a candidate **only fills the manual part selector**. It does not add parts automatically. The reviewer still confirms the actual piece and manually enters each x/y/z position, source references and stage data; existing checks continue to reject unsupported and preview-only geometry.
- If the user taps a background, outline, or tiny patch and segmentation fails, no ranked suggestions are returned; the manual selector remains available.
- Segmented masks and uploaded images are used only in the browser session. They are **not** included in exported study JSON, sent to a server, or used for model training. Source/rights review and physical verification remain unverified; no automatic publishing. All v0.16 safeguards remain.

## On-demand LDraw visual shape comparison (v0.18 preview)
- In **Technique library → Assisted instruction-page annotation**, first click a region of a **local** image, then optionally enter **1–6 explicit LDraw model IDs** (for example `2780, 10928`) and click **Compare selected LDraw models**.
- The tool checks which of those IDs are available in the project's **existing read-only LDraw model service**, loads up to six named source meshes, converts source coordinates to the editor's nominal stud frame, and compares five rasterised model projections against the selected image region. Very detailed source geometries are bounded/sampled to at most 12,000 triangles per model per view. The existing `LDrawPreview` model loader/cache is reused; no database schema or write operations are required.
- Results show visual-only LDraw candidate IDs, relative silhouette shape-agreement scores, source links to the LDraw Parts Library and static thumbnails. **The shortlist is NOT an exhaustive search of all imported models.** Model IDs must be supplied by the user, and missing/unavailable model IDs produce explicit warnings.
- Source scores remain uncalibrated 2D silhouette heuristics, **not reliable part recognition probabilities**. LDraw reference geometry is **preview only** and cannot be inserted into the nominal-only source-study assembly or counted as a verified connection. Manual part identification, source verification and real-world fit confirmation remain mandatory. The existing nominal suggestions and export pipeline are unchanged.
- Uploaded images, segmented shape masks, and downloaded source geometry are held in browser memory only. No image upload, model training, public manual copying, premium-set extraction or inference of 3D placement has been added.
- Matching is gated behind a user click, so thousands of LDraw bundles are **not** bulk-downloaded or compared on every image click. If the source model service is unavailable, the offline nominal-engineering builder and its suggestions remain usable.

## LDraw part-name discovery for shortlists (v0.19 preview)
- The **Assisted instruction-page annotation** workspace now offers **Find LDraw model IDs by part name**. Type a normal catalogue search such as `Technic axle`, `liftarm`, or `gear` and click **Search parts catalogue for models**. It uses the existing public, read-only `catalogue_page` RPC with a strict 100-result page cap. No additional Supabase tables, keys, write permissions or assets are created.
- Results are filtered to exact LDraw model IDs in the existing availability list and the active 2026-11 geometry release. Each matching catalogue record shows its part name, part ID, LDraw model ID and category. Duplicates, missing models and stale releases are rejected.
- **Add model ID** inserts an ID into the existing v0.18 shortlist, capped at six. It **does not download source geometry** or automatically identify the part. Click **Compare selected LDraw models** separately to retrieve and rank those six models' silhouettes. Only selected models are loaded.
- Search is intentionally **not an exhaustive 8,525-model visual index**: it returns matching model IDs from the *first 100 text-search catalogue rows*. For broad queries, users should narrow the text. Results remain preview-only and cannot be imported as structurally validated placements. Any image, page evidence or source model used for comparisons remains unverified; no image storage or model training is performed.
- The read-only catalogue and LDraw model availability services may be offline; the manual ID entry and local nominal part suggestions remain available in that case.

## First real-image recognition baseline: Bugatti 42083 Book Two (v0.20 preview)
- **Source examined privately:** a user-supplied 322-page PDF of the second Bugatti Chiron 42083 instruction booklet. This is **Book Two**, starting from assembly step 480; it is **not** the gearbox assembly booklet. We visually inspected selected pages and selected five illustrative source cases: PDF/page **9 (steps 481–483)**, **27 (500–503)**, **28 (504–506)**, **29 (507–508)** and **74 (577–580)**. These show beams, pins, axles and frame-like subassemblies.
- The PDF and source-page images are **not in this repository, deploy, database, or model training set**. A private five-page test pack was prepared separately for the user, with a source manifest and unverified labels. The repo includes only short source locators and descriptive metadata, not page graphics or exact replicated instructions.
- The **Assisted instruction-page annotation → Real instruction-page recognition benchmark** panel lets a user load a **local** selected image above, tap a coloured part, choose the corresponding page case, and record the current nominal silhouette suggestions alongside **their own manually checked identification**.
- Ground-truth choices are deliberately narrow: **cannot identify**, **part not modelled by our nominal library**, or an existing specific **nominal** part ID. Unknown and out-of-scope trials are counted separately, **not treated as recognition failures or successes** in the in-scope denominator.
- After every trial, the app recalculates **human-labelled top-1 and top-5 agreement**, displaying the numerator and denominator. If no nominated parts are available, it shows **no measured result** rather than fabricating an accuracy percentage.
- Export is a local JSON file containing only source page, source step note, selected image filename, normalised region rectangle, relative candidate ID/scores and human-entered label. **No PDF pages, image pixels or segmentation masks are exported**. No Supabase changes or server uploads.
- These measures are **not an independently verified accuracy benchmark**: source provenance and rights, visually confirmed part IDs, annotated object segmentation, camera-view bias and exact 3D pose remain to be independently checked. No training or public instruction copying is performed, and these marks are not automatically promoted to a validated shared dataset.
- This is infrastructure for collecting real test evidence. The first true accuracy numbers will only exist after individual ground-truth IDs have been checked against the actual physical/design references and the trial capture has been run.

## Both Bugatti 42083 booklets: 13 private source-reference cases (v0.21 preview)
- **New private source received:** The user uploaded the **308-page Book One** PDF. We rendered and visually checked eight real instruction pages: **PDF page 24 (steps 1–4)** initial pinned structural connector; **35 (21–23)** frame and gearing; **67 (73–75)** shaft/gear transmission; **80 (102)** gearbox layout; **88 (115)** gear meshing diagram; **112 (152)** W16 crankshaft building sequence; **120 (167–169)** W16 crankshaft gearing; **142 (200–202)** Box Two twin liftarm chassis support.
- The eight visually checked Book One cases join the existing **five Book Two cases** (9, 27, 28, 29, 74), giving **13 source-referenced test scenarios** spanning mechanical assemblies and bodywork/structural connections. Page numbers are **1-based PDF page positions**. Source descriptions indicate visible engineering topics only; they are not source-extracted ground-truth element IDs.
- The **Real instruction-page recognition benchmark** now labels its selectable cases **Book One** or **Book Two** and uses a book-specific source locator. The exported JSON stores the source booklet for each local trial and reports **human-labelled top-1/top-5 agreement separately for each booklet**, along with the overall total. Unknown/unmodelled trials are excluded from the denominators, never counted as correct.
- A separate **private Book One ZIP test pack** includes the eight selected page images, a manifest and a disclaimer for testing. It is **not** part of GitHub, the web app, Supabase or any training store. The 308-page PDF is not uploaded to the project servers.
- The existing model still **cannot** automatically infer accurate part IDs, 3D positions or moving drivetrain geometry from those pages. User-entered labels are not independently verified ground truth, and no performance percentage is claimed until individual comparisons are completed.
- Both booklet references are only **private study leads**, not permission to redistribute instruction imagery, to publish source-derived assembly copies or to train an AI on that material. All existing source and rights-review safeguards remain in force.

## Multi-set booklet intake and flexible source-page benchmarks (v0.22 preview)
- In **Technique library → Assisted instruction-page annotation → Local premium-set booklet register**, a reviewer can register a new Technic set number, descriptive set name, booklet label and optional total PDF page count (up to 2,000). Add any specific PDF page number, the printed building steps, an engineering focus and target part categories. The corresponding case becomes selectable immediately in the recognition benchmark.
- The 13 private Bugatti Chiron 42083 sample cases from Book One and Book Two remain preloaded. Additional sets do **not** require hard-coded JavaScript changes. Each manually entered booklet and page is explicitly marked **user-entered-not-inspected / user-entered-not-reviewed**; this action does **not** mean its source PDF was uploaded, analysed or cleared for public distribution.
- Recognition trials now capture both a **set number** and **booklet**, avoiding collisions between different cars' 'Book One'. Reports calculate conditional top-1/top-5 agreement per set/booklet, as well as overall, and preserve the existing human-label limitations and separate unknown/out-of-model counts. The app still recognises only simplified nominal-model candidates, not the complete catalogue.
- **Download booklet register** creates `technic-booklet-registry-v1` JSON with metadata about booklets and nominated test pages. It contains **no PDF/image bytes, geometry, part-label results, training records or user credentials**. The existing **Download benchmark results** exports locally collected trial metadata separately. Both are manual downloads; by default entries exist only in browser session memory, not persistent cloud storage.
- Intake bounds: up to 24 booklets, 240 page cases and 100 recognition trials per session. Booklet duplicates, out-of-range pages, invalid set IDs and duplicate case pages are rejected. No Supabase schemas, service credentials, uploads, training or publication changes.
- The next step after additional premium manuals are supplied is to visually inspect small mechanism-specific page samples, label actual parts with proper reference checks, then evaluate candidate ranking on held-out pages. Registering titles alone does not train an AI or prove a design mechanism.

## Real instruction-page silhouette extraction and fairer trial reporting (v0.23 preview)
- We privately inspected source images from the **user-provided Bugatti Chiron 42083 Book One**: for example Book One PDF page **67**, whose inventory callouts illustrate a **4L axle (step 73)**, a **7L axle (step 75)** and a **red gear (step 75)**. These illustrate a specific input failure of the old click-only segmentation: coloured parts can have multiple rendered shades or dark strokes and a click may isolate only one face, outline or nearby page background. These page images and annotations are **not** committed to the repository, embedded in tests, sent to Supabase or used for ML training.
- New **Draw box around a whole part** option in **Technique library → Assisted instruction-page annotation**: the reviewer drags on the local page image (desktop mouse or mobile touch) to bound one part. The browser estimates local paper/grey background colour from the crop perimeter and extracts a 28×28 aspect-preserving foreground mask across multiple shades. The selection remains **manual and unverified**; it can accidentally include neighbouring parts, shadows, arrows, printed text, or hollow interiors.
- The old **click coloured region** method remains available. The ranker now combines **silhouette overlap, horizontal/vertical occupancy profiles and aspect-ratio fit**, comparing five simplified CAD views with rotation/mirroring. Match scores are **relative and uncalibrated**. This does not identify a part automatically, estimate a 3D pose, or validate connection geometry.
- Cropped selections can be used with the existing top-five part suggestions, the local stage annotator, and the private **Bugatti recognition benchmark**. Source annotations preserve the method label `manual-foreground` but forcibly remain `unverified-annotation`. Neither the cropped image nor its pixel mask is exported.
- The recognition benchmark now records **selection method** (`seeded-colour`, `manual-foreground`, `manual-point` or unknown) and flags suspect crop quality. It displays **human-labelled top-one/top-five agreement separately by method**, as well as by booklet. Different difficulty levels, selection bias and reviewer mistakes mean these are *not* controlled accuracy numbers; no real-world recognition-improvement percentage is claimed until paired and independently checked trials exist.
- New synthetic shaded-object tests exercise the foreground method on two distinct greys against a light page background, compare the existing single-colour click, check candidate rankings, and reject untrusted verification claims. The full build and existing automated tests are required to pass.
- Limitations: images are chosen and cropped locally; there is **no OCR, independent licence check, automatic 3D reconstruction, exhaustive LDraw image index, or model training**. We still need genuine, independently labelled part IDs and held-out instruction pages to measure recognition accuracy reliably.

## Premium supercar booklet collection — private source intake (v0.24 preview)
The user supplied **nine instruction PDFs**, supplementing the two previously supplied Bugatti Chiron 42083 booklets. We confirmed these sets and 1-based PDF page counts:

| Set | Car | Booklet(s) | PDF pages reported |
| --- | --- | --- | --- |
| 42056 | Porsche 911 GT3 RS | Single combined instruction PDF | 580 |
| 42083 | Bugatti Chiron | Book One, Book Two | 308, 322 (previously provided) |
| 42115 | Lamborghini Sián FKP 37 | Book One, Book Two | 324, 332 |
| 42143 | Ferrari Daytona SP3 | Book One, Book Two | 404, 420 |
| 42172 | McLaren P1 | Book One, Book Two | 420, 388 |
| 42232 | Koenigsegg Sadair's Spear | Book One, Book Two | 496, 480 |

The **nine new PDFs total 3,844 reported pages**, with a small number of **PDF page-tree errors in Lamborghini 42115 Book One** (e.g. some early pages cannot be addressed, but the two inspected samples at PDF pages 141 and 181 render). Other files were inspected at selected page references; page counts do not guarantee that every single page is intact. For this feature we made an additional **18 visually inspected page-case leads**, two in each new booklet, in the local premium source register: Porsche pages 46/96; Lamborghini Book One 141/181, Book Two 6/71; Ferrari Book One 46/96, Book Two 4/10; McLaren Book One 46/96, Book Two 7/20; Koenigsegg Book One 46/96, Book Two 7/46.

- The new `premium-manual-library.js` contains **ONLY metadata** (set number, booklet label, page counts, non-verified study step ranges and engineering topics), and is bundled into the v0.24 private-study **draft preview** alongside the original Bugatti cases. Initial app register therefore holds **six sets, 11 booklets and 31 selectable study cases**. Existing users may still add further booklets locally.
- No supplied instruction PDFs, scanned pages, cropped illustrations, full proprietary instruction text, PDF hashes, locally generated contact sheets, or part-position reconstructions are committed, hosted, fetched, or uploaded to Supabase.
- The new page-case entries are **NOT verified part IDs or engineering connections**, and the app continues to report top-1/top-5 agreement against user labels only when trials are actually recorded. There is no new ML training or inference claim; these are preselected private reference leads.
- `premium-manual-library.test.cjs` checks uniqueness, accurate per-book page metadata, page-case bounds, six-car integration and absence of source imagery or false approval fields. Existing DOM and benchmark tests are updated for the expanded library.
- The original PDFs remain in the user's private conversation. The separately supplied local private manifest includes original filenames and hashes, but this private artefact is **not included in the public GitHub repository** and is provided for the user's own records.
- Continue with real page-region selection and independently checked element IDs before attempting model training or a claimed recognition accuracy score. A successful synthetic test is not evidence of good performance on these actual instruction pages.

## Six-car engineering comparison and prototype planning (v0.25 draft)
The **Technique library → Compare engineering techniques across premium cars** panel groups **31 selected private instruction-page reference cases across six cars** into five research areas: **gear transmissions**, **axle/bearing support**, **suspension and steering**, **chassis bracing**, and **pinned linkages/body attachments**.

- The new `engineering-comparison.js` generates **reference-only** source-page shortlists using keyword matches on the existing short, manually written page descriptions. A match means a page is potentially relevant, **not** that the actual building technique or exact part arrangement was identified in a manual. Unrepresented sets show an **indexing gap**, not evidence their car lacks that mechanism. No OCR or download of the source manual pages.
- Each topic offers an **original engineering hypothesis**, checks for dimensions, fit and motion, and a small independent **prototype experiment**. These are design proposals, not recovered proprietary LEGO assembly instructions.
- The UI lets the reviewer record a short original observation for a specific set, booklet and PDF page, and optionally self-report part-ID, geometry or physical checks. These claims are always **unverified user reports** and never automatically become approved rules or evidence for model training.
- **Export research metadata** saves `technic-engineering-comparison-v1` JSON of source-page locators, original research hypotheses and local observations. **No instruction PDF pages, photos, cropped diagrams, source images, LDraw models, 3D reconstruction or training dataset is exported.** Nothing is uploaded or persisted server-side.
- The UI can open original nominal 3D coupons for gear pairs, axle support, joints and rolling frames. A software nominal validation is **not** evidence of strength, physical fit or accurate gear transmission behaviour.
- The Technique Library's premium reference list now includes all six cars and distinguishes **source-page indexing** from **independently checked assembly imports**.
- No source-derived rule is marked as verified, and no real-world recognition improvement is claimed. The next step is a carefully chosen small set of real page regions with individually checked element IDs, and original coupon testing to evaluate hypotheses before building an independently validated design-rule library.
- This is a **stacked draft preview**. No Supabase schema or data write changes; no merge to main without approval.

## v0.26 original mechanism preflight: two-sided supported axles and spur gears
Under **Technique library → Original drivetrain geometry preflight**, load one of two fully original, editable models into the 3D builder or check a compatible existing 3D assembly. Both examples are constructed from nominal shapes already modelled in this project. Neither is recovered from proprietary LEGO Technic manual diagrams.

- **Supported axle coupon:** One 5L axle and a keyed 1L bush between two distinct 5-hole liftarm bearings. The engine checks nominal coaxial/fully engaged bore geometry, keying into the working part, and one distinct round-bearing support on each axial side. Missing or one-sided supports, unseated axles and incompatible intersections trigger explicit preflight issues.
- **Spur-gear coupon:** An original 8-tooth driver and 24-tooth driven gear, using two 5L axles held in two separate bearing liftarms. The nominal shaft-centre spacing is **2 studs (16 mm)**; the ideal speed relation is driven degrees = **−1/3 × driver degrees** when their coordinate axes point the same direction. The check covers expected vs placed centre distance, co-planarity, one fully seated keyed axle per gear, bilateral bearing support and inherited static collision/port warnings.
- **Ideal rotation samples** are algebraic predictions (0°, 45°, 90°, 180°, 270°, 360° and the user-entered angle). This is **not a moving 3D animation or rotating-tooth collision simulation**. Gear phase, backlash, friction, axial retention, structural flex, loaded power transfer, physical motion and mould tolerances remain untested.
- The previous editor validator permits some single-bearing arrangements. This stricter **mechanism preflight** requires separate round supports on opposite sides of each keyed working element. A model that passes basic nominal connection validation can fail because it needs two supports.
- The original models use only the supported **nominal** small engineering catalogue. LDraw visual-only parts or unsupported part geometry cannot enter this calculation. Bevel gearing is not covered by a straight-spur model.
- **Check current 3D assembly** reads the editor snapshot without editing it, **Open original prototype** loads the selected example and **Download preflight report** saves geometry results, ideal angles, flagged issues and remaining verification tasks.
- A displayed **nominal-preflight-pass** means **only simplified software checks passed**. Physical verification is always **not tested**, and public learning status is always **false**. No manufacturing certification, permission to publish source manual diagrams or physical strength validation is implied. No Supabase changes, training, image storage or production merge.
- Regression tests cover both positive original examples and failures for one-sided axle supports, incomplete gear shafts, wrong pitch distance, gear axial misalignment, incompatible gear profiles and browser export.

## v0.27: first automatic original mechanism proposals
The **Technique library → Generate an original Technic mechanism** panel generates up to **five small, original nominal design candidates** in response to user-supplied design constraints. It does not read official LEGO instructions or photos, and does not build finished cars.

**Inputs:** (1) either a supported straight spur-gear pair or keyed supported axle; (2) target gear reduction of **0.125–8×** for two gears (defined as driven teeth / driver teeth); (3) maximum X/Y/Z bounding dimensions in stud units (1 stud = 8 mm); (4) optional quantities of owned parts, e.g. **32316:2, 10928:1, 3648b:1, 4519:2**. Stock limits are exact quantities of nominal part IDs, not merely a wishlist. If blank, all 40 original nominal-model part types are eligible; unsupported catalogue-only/LDraw visual geometries are *excluded*.

**Engine:** Enumerates permitted straight-spur gear pairs in a bounded small library, allows only **whole-stud parallel shaft spacing** with individually aligned bearing bores, and builds original modelled coupons with two supports on opposite axial sides and fully seated keyed axles. The selected 5-hole/7-hole/etc bearing beams must have sufficient hole positions. Axle lengths begin at 3L to seat both supports. The complete 3D nominal bounding boxes (including gear radius, not just hole-to-hole spacing) must fit within all X/Y/Z limits. The engine rejects proposed models if the basic assembly validator or v0.26 stricter axle/gear preflight returns any issues.

**Results:** Sort by ratio error, occupied bounding-box volume and deterministic part IDs, return up to five candidate layouts with accurate **actual** reduction and target error, dimensions in studs/mm, six-piece/two-shaft or four-piece/single-shaft placement lists and exact BOM quantities. In the default 3:1 setup, one candidate is an 8-tooth driver and 24-tooth driven gear on a 2-stud centre distance, with two 5-hole beam supports and two 3L axles. A target that isn't possible on supported whole-stud spacing (e.g., 2:1 under the current gear set) is explicitly labelled as an **approximation**, not an exact ratio. The engine also returns a clear **no nominal solution** outcome for insufficient stock or a footprint that is too small.

**Actions:** Clicking **Generate candidate designs** performs only a local browser search and does not modify the user's existing model. **Select candidate** chooses the desired alternative; **Open selected candidate in 3D** then loads the original result into the editor for further changes; **Download chosen design + parts list** saves locally calculated JSON including placements, nominal preflight measurements, BOM, target ratio and footprint.

**Limits and safety:** The proposals use the simplified original nominal geometry library and preflight checkers. The generator is **not** a proof of physical assembly, real gear tooth interference clearance, gear phase, shaft retention, backlash, force, durability, build sequence or source permissions. No physical builds were checked. It cannot search the whole BrickLink catalogue, place arbitrary Technic pieces, choose multi-stage gearboxes or turn a photograph into a build. All candidates and exports remain explicitly **nominal only**, **physical verification not tested**, and **not ready for public learning**. No Supabase writes, PDF images, model training or production merge.

## v0.28 original compound two-stage gearbox generator

The **Technique library → Generate original Technic mechanisms and two-stage gearboxes** panel now supports **Two-stage compound gearbox (3 shafts)**. It composes two straight-spur gear pairs on separate axial planes using one shared intermediate axle. The layouts are **original nine-piece nominal engineering prototypes**, not copied premium-car assemblies.

- **Layout:** Two beams support three parallel axles. The beams are in the Z=0 and Z=6 planes; four gears are in the Z=2 and Z=4 planes. All three axles are at least 7L long. The middle axle must seat both the first-stage driven gear and the second-stage driver gear in their separate planes. Each shaft must be supported by round-bearing holes on both axial sides of its working gear(s).
- **Inputs:** target compound reduction from 0.0625 to 64, maximum width/depth/height in studs and optional exact nominal part quantities. An example stock constraint for the 9:1 case is **32524:2, 10928:2, 3648b:2, 44294:3**.
- **Nominal checks:** Complete-assembly intersections, two distinct gear-pitch meshes, three supported shafts, correct shared keying of the intermediate axle, complete axle engagement, individual v0.26 gear-pair preflights, stock quantities and 3D footprint bounds. Candidates with any nominal issues are excluded. Only supported whole-stud shaft spacings and straight spur gears are considered.
- **Worked arithmetic:** Two stages of 8-tooth driver and 24-tooth driven give **3 × 3 = 9:1**. Ideal +360-degree input produces −120 degrees on the middle shaft and +40 degrees at the output. The first candidate has **two 7-hole beams, two 8T gears, two 24T gears, three 7L axles** (nine pieces); the nominal model envelope is **7.125 × 3.25 × 7 studs**.
- **Shortlists:** Up to five ranked designs, each with stage-by-stage ratios, the combined actual ratio, error against the requested target, full BOM, dimensions and remaining physical tests. If an exact ratio is unsupported, the display labels the nearest candidate an **approximation** (for example, 6:1 may produce a proposed 5:1 layout).
- **Bounded search:** The generator checks at most 150 full layouts to remain usable in a browser. Search truncation is explicitly disclosed, and the shortlist is not exhaustive.
- **Editable 3D prototype:** Open a selected design in the existing 3D editor, then use **Recheck edited two-stage gearbox** to inspect changed geometry. The recheck intentionally requires the original nine named placements, and it flags misaligned gear shafts, broken mesh spacing, keyed middle-gear failures and related nominal issues.
- **Local export:** Saves original placement coordinates, stage tooth counts, ideal rotations, generated BOM, dimension checks, nominal review issues and safe physical-verification labels. It contains no official manual images or source-derived building steps.
- **Safety:** These results **are not tested physical gearboxes**. Tooth phase, friction, backlash, load transfer, continuous rotating collision clearance, shaft retention, material stiffness, tolerance stack-up and assembly order are still unverified. They are not independently validated construction rules. No Supabase changes, manual data distribution, model training or production merge without explicit approval.
- Regression tests cover compound ratio math, real nominal centre spacing, edited-layout failures, exact stock shortages, no-solution cases, 15:1 combinations, approximate ratios and the complete local edit/export flow.

## v0.29: original gearbox 3D motion, exact ideal angles and static sweep warnings

The **Technique library → Moving gearbox preview — ideal gear rotation** panel adds a separately rendered **moving 3D preview** for the original two-stage gearboxes generated in v0.28. This is **ideal kinematics and stylised nominal mesh animation**, not a real gear tooth interlock or dynamic collision simulation.

- **Load:** Load the generator's currently selected two-stage proposal, or a default original **9:1** two-stage demonstration. The preview uses a separate 3D renderer and leaves the editor's static snap-grid placements untouched. Both software-rendered and WebGL scene implementations support **renderer-only animated frames** with fractional rotation vectors, while static assembly connection checks continue to require cardinal axes.
- **Motion:** Each input angle determines the intermediate angle using stage-one input teeth / driven teeth, then the output angle using stage two's ratio. First-stage driven and second-stage driver gears are **keyed to the same intermediate axle**, and their display orientations remain identical. The three axles and four nominal toothed meshes rotate; the two support beams stay stationary. The source model is checked by the v0.28 nominal preflight before animation.
- **Numeric example:** Two stages of **8T to 24T** give **3 × 3 = 9:1** total reduction. Ideal +90° input produces **−30° on the intermediate axle and +10° output**; +360° input produces **−120° intermediate and +40° output**. Two external gear meshes result in the output turning in the input's direction.
- **Controls:** Manually scrub the input shaft through **0°–360°**, play or pause at a slow/normal/fast speed, or reset. The playback reverses at the input's end to avoid a discontinuous jump in reduced output angular orientation. The canvas supports desktop/mobile 3D rendering without modifying any saved design.
- **Conservative interference screen:** A gear's maximum nominal tip-radius envelope is compared with static beam/frame cell boxes. If the shapes overlap in both radial position and shaft-plane span, the viewer flags **possible interference**. It also reports an indicative axial gap near stationary supports when relevant. For the 9:1 original generated model, the screen reports **no stationary-envelope warning** and a nominal **1-stud gap** at nearby beam supports. A missing warning is **not** proof of sufficient tolerance or safe movement; a warning needs checking against real geometry.
- **What is NOT simulated:** Actual involute teeth, tooth angular phase and correct mesh engagement, friction/backlash, dynamic tooth collisions, shaft deflection, axle retention, loads/torque, bearing tolerances, physical clearance, build order or durability. Passing the static geometric checks does not make the animation physically valid.
- **Export:** Download a local ideal-motion summary with angles, stage ratios, static envelope warnings and explicit flags **dynamicCollisionSimulation: not-performed**, **physicalVerification: not-tested**, **readyForPublicLearning: false**. The export contains no manual artwork or proprietary instruction steps.
- **Tests:** Exercise 9:1 and 15:1 angle relationships, shared intermediate shaft co-rotation, fixed support geometry, positive stationary-obstacle warning cases, defensive rejection of invalid nominal gearboxes, browser scrub/playback/reset and safe metadata exports.
- **No Supabase writes, auto-training, instruction imagery uploads or production publishing.** This remains a stacked draft preview. The next credible engineering step is to introduce carefully validated high-fidelity tooth profiles and verified nominal phase/clearance examples, before claiming true interference-free motion.

## v0.30: involute-inspired tooth profiles and sampled 2D gear-interference screening

The Technique library now provides a **moving gearbox preview with nominal tooth phase analysis**. Straight-spur nominal gears use one original **involute-inspired, 20-degree pressure-angle 2D tooth outline** shared by the rendered 3D mesh and sampled planar overlap tests. This is a mathematical approximation, **not a measured LEGO gear-tooth profile**; it lacks known profile shifts/undercuts, especially on 8-tooth gears.

- **Linked starting phases:** The two gears keyed on the same intermediate shaft must start at the same angular position. The engine tries 16 middle-shaft starts and derives first-stage input and second-stage output phase suggestions. It tests 49 input angles per stage, choosing the candidate with the fewest sampled nominal polygon-overlap frames. The search is bounded, not exhaustive.
- **Current 9:1 result:** Two 8T-to-24T stages preserve ideal +360 degrees input, -120 degrees intermediate and +40 degrees output. The best tested nominal starting arrangement still yields **35 model-overlap samples across 98 stage/frame comparisons**. These warnings may be artefacts of the model, **not 35 confirmed physical LEGO collisions**. A zero-overlap model would also not certify physical clearance.
- **3D preview:** The same polygon outline appears on animated spur gears. Input, intermediate and output shafts show separate but mathematically linked rotations. Playback/scrubbing only changes renderer poses, never saved editor placements or snap-grid geometry.
- **Review:** The viewer reports starting shaft phases, each stage's overlap sample count and the independent conservative radial sweep against stationary beam supports. Exports include nominal phase screening, ideal angles, warning labels, and hard-coded statements that physical verification is not tested and that no design is approved for public learning.
- **Not validated:** The experiment does not evaluate true involute contact or undercut dimensions, 3D continuous-time collisions, proper flank clearance, backlash, shaft flex, real LEGO tolerances, loaded torque, friction, retention, step-by-step assembly or robustness. It is a **diagnostic model only**, not a validated mechanical rule.
- **Release/privacy:** The profiles are original math rather than copied instruction assets; no manual images are uploaded or republished, no database is changed, and no model is trained. Production remains unchanged until explicit approval.
- **Tests:** matching profile/3D geometry, reproducible 2D overlap results, misaligned profile detection, shared-middle-axle phase, original 9:1 and 15:1 examples, safe exported labels, and the browser 3D motion controls.

## v0.31: compare nominal tooth model against attributed LDraw community CAD landmarks

The **Technique library → Moving gearbox preview → Compare LDraw CAD gear outlines** action performs a local, on-demand, **side-by-side research comparison** of our original involute-inspired nominal gears against **selected cross-section landmarks from publicly available CC BY 4.0 LDraw CAD references** for part **10928 (8 teeth)** and **3648b (24 teeth)**.

**Source attribution:** 10928.dat by Daniele Benedettelli, tooth8a.dat by Willy Tschager; 3648b.dat by Remco Braak, s/3648s01.dat by Lance Hopenwasser, tooth24.dat by Willy Tschager, plus LDraw Parts Tracker contributors. Relevant LDraw official reference pages:
- https://library.ldraw.org/parts/312
- https://library.ldraw.org/parts/22746
- https://library.ldraw.org/parts/6672
- https://library.ldraw.org/parts/18432
- https://library.ldraw.org/parts/22740

**Engineering scope:** These are community-produced CAD parts, not LEGO Group mould specifications, measured physical pieces, or verified production tolerances. Only selected tooth cross-section coordinates were transcribed; no full downloaded LDraw DAT library or official LEGO instruction images are republished. Landmark outlines are simple planar sketches, not complete 3D meshing surfaces. LDraw coordinates use **20 LDU per stud**.

- **Geometry benchmark:** For 10928, the tip-radius landmark is approximately **0.622485 studs** versus our old nominal **0.625**. For 3648b, approximately **1.619994 studs** versus nominal **1.625**. Their *whole-outline radial shape* differs more significantly than the small tip-radius difference suggests. Use the on-demand comparison to inspect source credits and RMS differences, not to assume that either outline equals the actual tooth mould.
- **Same-shaft-phase overlap study:** The comparison preserves the v0.30 nominal choice of starting angles for both gear stages. On the existing 9:1 prototype across 98 sampled stage/frame combinations, the original nominal tooth model reports **35 sampled polygon overlaps** while the selected LDraw tooth-landmark approximation reports **0**. The discrepancy reveals **model sensitivity**, not 35 confirmed physical collisions or proof of a functioning gearbox. The LDraw-based outline is incomplete at the root and does not capture mould tolerances.
- **Guardrails:** The comparison is limited to the supported 8T and 24T parts. Unknown/other gears are refused instead of silently substituted. It is run only after loading a static-preflight-passing original two-stage assembly. It changes **no stored editor placement, no automatic design rules, no training data**.
- **Output:** The viewer shows both overlap counts, each gear's nominal/reference tip radius, radial-outline difference and source author credits with LDraw links. A motion review downloaded after running the comparison includes a structured CAD benchmark with license metadata; if the user changes gearbox the old comparison is cleared.
- **Verification status:** Every report remains **physicalVerification: not-tested**, **realToothDimensions: not-measured**, and **readyForPublicLearning: false**. There is no dynamic 3D tooth contact, backlash, friction, loaded strength, exact mould tolerance, assembly sequence or physical prototype validation.
- **Next:** Obtain independently checked physical part dimensions/clearance observations and improve the 3D gear contact representation before using tooth overlap results for safety-critical or automatic buildable-design judgments.
- **Release:** This is a stacked preview and draft PR only. No source manuals, Supabase data/schema writes, cloud uploads, or production merge without explicit approval.


## v0.32: transverse sections of complete LDraw CAD preview meshes

**Technique library → Moving gearbox preview → Review full CAD mesh sections** loads the project's existing dependency-complete LDraw 2026-11 assets for **10928** (8T, 544 triangles) and **3648b** (24T, 2,568 triangles) through the existing read-only CAD preview service. It does not commit or republish raw CAD files, change database data, or use manual pages for model training. Credits and original licence links are retained: LDraw Parts Library, CC BY 4.0; part/primitive authors credited in v0.31.

The independent section algorithm intersects source triangles with transverse planes centered on the CAD Z axis and measures the farthest positive radial surface intersection at each ray. Three planes within the tooth face (−0.18, 0, +0.18 studs) are converted to outer-radius polygons, at 360 and 720 angular samples, with no filled gaps for missing rays. Two additional shoulder planes (±0.35 studs) report observed radial coverage and maximum observed radius only; they are not used for overlap checks. The same v0.31 coupled shaft phases and 49 frame angles are replayed at both resolutions, then each intermediate angle is added to the 720-ray replay (97 angles/stage). A stage-frame warning is counted once if any tested tooth-face plane overlaps; per-plane counts and resolution-disagreement counts are exported separately.

### Integration result with existing LDraw 2026-11 assets
The downloaded original compressed bundles were verified against the project's stored SHA-256 checksums during local testing. This is source-file integrity for that test, not metrology.

| Default original 9:1 gearbox | Stage-frame warnings | Stage-frame comparisons |
| --- | ---: | ---: |
| v0.30 nominal outlines | 35 | 98 |
| v0.31 selected CAD landmarks | 0 | 98 |
| v0.32 360-ray mesh sections | 0 | 98 |
| v0.32 720-ray mesh sections | 0 | 98 |
| v0.32 720-ray sections + intermediate angles | 0 | 194 |

The two mesh resolutions disagree on 0 of 98 common stage-frame classifications. Across the central section, nominal-to-mesh RMS radial error is 0.045960 studs (10928) and 0.024657 studs (3648b), versus 0.000029 and 0.000042 studs for the v0.31 landmark approximation. This supports the earlier CAD approximation for these sections only; it does not validate the gear manufacturer dimensions. At ±0.35 studs, 3648b has only 630/720 rays intersecting surfaces, illustrating why a full axial section cannot be blindly represented as a solid outer polygon.

**Important limitations:** the polygon is a radial outer envelope, not a solid mesh cross-section with holes; supports, internal surfaces, bearing/shaft fit, gears with other IDs, axial offsets, true contact, torque, backlash, and unsampled 3D intersections remain unverified. All tests assume the original coplanar gear stages and the prior phase alignment. No general buildability classification, public learning or promotion of verified rules is enabled. Missing geometry or incomplete tooth-face coverage fails explicitly and produces no report. Changing designs or a failed request clears prior results; the locally downloaded motion JSON contains `meshSectionReview` only after successful analysis.

### Next: physical measurement and repeatable test rig
- Identify the actual mould/part variant and take at least three readings with a zeroed calliper: maximum opposing tooth-tip diameter, overall axial width, tooth-face width, and (where accessible) opposing root/valley diameter. Record measurement repeatability and instrument resolution, not just an average.
- Mount the original 8T/24T pair on parallel supported axles at the intended 2-stud centre spacing. Inspect engagement, gradual full rotations, axial float and binding by hand; do not infer torque ratings from a free-spinning test.
- Record tolerances, part IDs, gear condition and mesh phase with photographs of the test setup (not instructional assets). Measurements still require independent validation; CAD and tests remain distinct evidence fields.
- Offline regression tests use original synthetic triangular prisms. To reproduce the research integration test against the project's existing separately downloaded, checksum-verified uncompressed CAD JSON bundles, run `LDRAW_GEAR_BUNDLE_DIR=/path/to/bundles node gear-mesh-section.test.cjs`. CI does not download CAD or rely on network access.



## v0.33: a physical measurement worksheet, separate from CAD estimates

Under **Technique library → Physical gear measurement and calibration worksheet**, identify the physical specimens 10928 (8T) and 3648b (24T). Enter an optional measurement date, calliper identity, display resolution, zero check, specimen labels and condition. Four dimensions have three independent entry slots per gear: opposing tooth-tip diameter, opposing valley diameter (leave blank if inaccessible to your jaws), overall axial thickness, and axial width at the tooth tip. Missing or partial readings are saved as such; no example measurements are inserted.

**Load CAD reference estimates** uses the existing read-only LDraw 2026-11 mesh service. The centre section's opposing ray radii are summed to estimate maximum tip and minimum valley diameter. Overall axial thickness comes from mesh Z extent; tooth-tip axial width comes from the angular gear's near-outermost vertices (within 0.05 LDU of maximum radius, a geometric selection band, not a physical tolerance). Source mesh geometry is community CAD, with LDraw CC BY 4.0 credits and the LDraw specification's approximate 0.4 mm/LDU conversion: https://library.ldraw.org/documentation/ldraw-file-format/ldraw-file-format-specification.

| CAD-derived reference only (mm, rounded) | 10928 | 3648b |
| --- | ---: | ---: |
| Opposing tooth-tip diameter | 9.958 | 25.916 |
| Opposing valley diameter | 5.885 | 21.591 |
| Overall axial thickness | 8.000 | 7.700 |
| Axial tooth-tip width | 3.800 | 3.800 |

**These numbers are not physical measurements.** The existing source-bundle integration test produces them from the full triangle geometry. The unit conversion itself is an approximation. Opposing-valley values are estimates of the radial outer envelope, not the jaw-contact geometry or manufacturing drawing.

Three valid readings yield mean, min/max, observed spread and sample standard deviation. The worksheet flags spread greater than twice the recorded display resolution as a descriptive repeatability check. If a specimen and instrument information, zero check, and complete consistent readings are present, the signed mean-minus-reference difference and an observed min/max band expanded by one display increment are shown. Reference-in/out-of-band is **not** an acceptance test, instrument accuracy estimate, calibrated uncertainty budget or material tolerance. Contradictory dimensions (e.g. valley diameter at least as large as tip diameter) block comparison for the specimen. CAD values remain visible if no real reading exists.

The same worksheet records an unpowered supported 8T → 24T pair. The nominal centre distance is two studs (16 mm), not a calibrated physical spacing. Record three readings of the actual centre spacing, both specimen labels and setup confirmation, then optionally three angular free-play readings of the 24T driven gear with the 8T driver held stationary (record angular instrument/resolution/zero reference), along with the user-reported outcome of up to three gentle input turns and rig notes. This is a descriptive observation only. Binding is explicitly recorded, no angular backlash reference is invented, and no force or torque rating is inferred.

**Download measurement worksheet** saves a JSON file containing the original entries, CAD source metadata and separately calculated descriptive statistics. Resume by importing that JSON. The importer accepts only validated original entries, never saved statistics, CAD reference values or certification claims; reload CAD estimates if desired. The local worksheet does not send specimen data, images or readings to the server. It does not alter prototype geometries, gear phases, part dimensions, database data, the design generator, public-learning rules or buildability status. All output remains `physicalVerification: not-independently-verified`, `physicalFitCertified: false`, `buildabilityPromoted: false`, `readyForPublicLearning: false`. No private customer data or actual part assets are added to the repository.

Tests cover blank and partial worksheets, synthetic repeated readings, missing instrument/zero/setup gates, unverified reference comparisons, contradictory dimensions, error handling, invalid file contents, local round-trip, and the actual existing LDraw 2026-11 bundle dimensions (optional `LDRAW_GEAR_BUNDLE_DIR=/path/to/bundles node gear-physical-calibration.test.cjs`). No physical readings have been supplied or manufactured during this implementation.



## v0.34: extend full-mesh validation to four straight spur-gear variants

The existing **Technique library → Moving gearbox preview → Review full CAD mesh sections** now accepts 10928 (8T), 4019 (16T), 3648b (24T) and 3649 (40T), fetching only the unique variants in the currently loaded original compound design. It does not silently substitute another 16T mould (94925), legacy pitch-only 3648, bevel gears or aliases. The nominal generator, tooth phase study, original design placements and advisory-only engineering validation remain unchanged. The earlier selected-landmark comparison remains exclusive to the original 8T/24T references. In a mixed gearbox the mesh report lists the landmark result only for the covered stages, marks the new parts' landmark gap as unavailable, and does not report a fictitious overall landmark count.

### Existing LDraw 2026-11 source mesh measurements

Original read-only bundles for 4019 and 3649 were retrieved and their compressed SHA-256 matched the stored project checksums; the earlier 10928/3648b bundles remain unchanged. New part sources: [4019 by James Jessiman](https://library.ldraw.org/parts/7497), tooth16 primitive Willy Tschager; [3649 by Adriano Aicardi](https://library.ldraw.org/parts/6673), tooth40 primitive and subparts Donald Sutter. Source credits and CC BY 4.0 retained. Each source has the axle along Z, teeth along XY and a tooth centred on +X. The 3649 source page also lists decimal-precision notices; CAD geometry is not mould metrology.

| Part | Source triangles | Opposing tip diameter (mm) | Opposing valley diameter (mm) | Overall width (mm) | Tooth-tip axial width (mm) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 10928 8T | 544 | 9.958 | 5.885 | 8.000 | 3.800 |
| 4019 16T | 1,288 | 17.329 | 13.570 | 8.000 | 3.800 |
| 3648b 24T | 2,568 | 25.916 | 21.591 | 7.700 | 3.800 |
| 3649 40T | 5,440 | 41.882 | 37.523 | 8.000 | 3.800 |

Values are CAD estimates, sampled outer radii with approximate 0.4 mm/LDU scale, not physical dimensions or tolerances. At shoulder planes ±0.35 studs, 4019 has 428/720 rays intersecting source surfaces; no shoulder overlap prediction is made. The **Physical gear measurement and calibration worksheet** accepts each of the four distinct specimens, and accepts v0.33 (v1) worksheet imports with blank new fields. No old physical entries or rig observations are lost. The original 8T → 24T physical rig remains fixed to those two specimens; no different rig has been claimed to be tested.

### Adaptive angular replay and actual-CAD benchmark

Keep the original 49 frames per stage / 98 combined common frames, at 360 and 720 radial rays. Increase the 720-ray angular replay by subdividing each baseline interval to target at least eight samples per moving tooth pitch, bounded to 600 intervals per stage. Report the actual dense frame count, pitch coverage, and a cap-reached notice when applicable. This avoids assuming that the earlier 97 samples per stage are enough at higher tooth counts or across fast compound stages. Discrete contact can still be missed.

The following are seven **representative, repeated-pair** compound layouts, one per unordered combination allowed by the original integer-stud shaft grid; each uses that same pair on both stages, the lower tooth count driving for unequal pairs. The generator preflight passed nominally for each. The benchmarks use the complete four existing mesh bundles, not a physical test or every possible ordered multi-stage design.

| Gear pair on both stages | Nominal warnings (of 98) | Mesh warnings (of 98) | Dense mesh warnings / frames |
| --- | ---: | ---: | ---: |
| 8T → 8T | 0 | 0 | 0 / 194 |
| 8T → 24T | 35 | 0 | 0 / 194 |
| 8T → 40T | 45 | 0 | 0 / 194 |
| 16T → 16T | 0 | 0 | 0 / 290 |
| 24T → 24T | 0 | 0 | 0 / 386 |
| 24T → 40T | 0 | 0 | 0 / 338 |
| 40T → 40T | 0 | 0 | 0 / 674 |

Total 2,270 dense stage-frame samples across those seven examples; zero warnings at those sampled frames, zero resolution disagreements at the common frames. For the additional mixed 15:1 example (8T → 24T then 8T → 40T), the landmark result is available only on the first stage. An additional reversed high-speed 0.2:1 compound layout (40T → 8T then 16T → 16T) had 0/914 dense mesh warnings, but sample density in the second stage hit the cap (7.2 instead of target 8 per tooth pitch). These are not certifiable clearance results.

The seven pairs exclude half-stud-centre 8T/16T, 16T/24T and 16T/40T combinations under the present supported rig design. CAD-only estimates are not automatically promoted to measured geometry, mechanical rules or buildability. Local report schemas advance to v2; older physical worksheet inputs import safely. Synthetic CI tests plus optional local source-bundle tests cover the four supported gear models, selection-specific fetching, source provenance, landmark absence, sampling cap, variant refusal and stale-result prevention. Actual CAD integration used all four project bundles and the seven representative layouts plus a high-speed reversed example.


## 3D builder
- Dependency-free WebGL viewport (with software 3D Canvas fallback) with original approximate geometry for 42 placeable parts: liftarms, axles, pins, bushes, gears, frames, wheels, tyres, shocks and steering previews. Orbit, pan (Shift-drag or two fingers), pinch/scroll zoom, fit and front/side/top views.
- Add, select, duplicate, remove, translate in 0.5-stud increments, rotate 90° by world axis and undo/redo. Snap to a specific hole or shaft, matching nominal gear pitch or a supported rim/tyre pair; host-to-host snap stacks holes without claiming a physical connection. Supports up to 250 pieces.
- Recorded part-specific colours from Supabase, per-colour BOM and exact-colour inventory comparison. Save/reopen as a private 3D assembly (save creates a copy), export JSON and CSV. Sign-out clears the editor's working assembly and its history.
- Geometry is nominal, simplified and not mould-accurate. Of the 42 placeable models, 40 have nominal connection models; the steering rack and steering link are visual-only, and will not pass connection validation. The legacy generic gear ID 3648 is retained for the pitch planner, with canonical 3648b used for the 24T 3D model. Parallel spur gear pitch and supported 55982 rim / 30648 or 89201 tyre fits can be checked; tooth phase, rack motion, shock compression, exact mould collision and real-world stability are not simulated. The original engineering planners still work. Three unsaved examples are provided: pin joint, 3:1 gear reduction and rolling frame. The software renderer uses a per-pixel depth buffer; large assemblies may be slower than WebGL.

## Tests
`node test.cjs && node connections.test.cjs && node editor-model.test.cjs && node editor-mechanics.test.cjs && node editor-renderer.test.cjs && node ldraw-preview.test.cjs && node ldraw-ports.test.cjs && node ldraw-interfaces.test.cjs && node ldraw-editor.test.cjs && node editor-dom.test.cjs && node cloud-dom.test.cjs` exercises the calculation engine and cloud UI with simulated SDK/DOM fixtures. A full browser integration test is also available as `node cloud-ui.test.cjs` after installing Playwright and its Chromium browser (or setting CHROMIUM_PATH). The database's atomic saves, invalid-BOM rollback, cross-account isolation and permissions were separately checked using rolled-back SQL transactions. Live v0.3 signup and email confirmation were verified; its private save paths passed rollback-only database tests.

## Original engineering tools (retained)
- 28 sourced part IDs: four spur gears, eight round-hole straight liftarms, one mixed round/cross liftarm, one frame, two pins, eleven axles and one bush.
- The original 23 nominal parts are extended by the v0.5 editor models described above.
- Gear-train planner, chassis dimension planner, and interactive connection lab.
- Connection validation: aligned coaxial ports, whole-bore seating, pin compatibility, round-bore free rotation vs cross-bore keyed axle, overlapping nominal occupied cells, overlapping shaft envelopes, port occupancy, disconnected groups.
- Two original example assembly generators (two-beam pin coupon, round bearing + keyed arm + bush coupon), exact placed-part BOM and JSON output.
- Existing gear ratio and chassis geometry tests plus 17 connection regression tests.

## Coordinate contract
All positions are in studs (nominal 8 mm / 20 LDU). Coordinates may be integer or half-stud multiples. `id` is a unique instance ID, `part` is the catalogue ID, `position` is the centre of the first beam hole or centre of the shaft/bush. `axis` is the signed cardinal direction of the hole/shaft; `along` is the perpendicular beam length direction (default X). Port indices start at 0. For 60483 the local first port is round and second cross; reverse the length axis to orient the part the other way. A beam occupies one nominal cubic cell per hole. A shaft uses a conservative axis-aligned envelope; all permitted orientations are 90° grid orientations. Cross-profile orientation is only considered in this orthogonal domain.

Validation is intentionally limited: **nominal connection compatibility is not a real-world build certification**. No exact mould geometry, dynamic collisions, exact tooth/body mating, friction torque, retention, axial clearance, stress, physical assembly sequencing, colour mapping or LDraw files yet. Conservative envelopes may reject some legal near-clearance designs. Pin joints need not be rigid; connectivity is not structural stability. Axles can project beyond their hosts, and a passing axle example does not prove it is retained.

## Development gates
1. Done in part: sourced catalogue and nominal connection primitives. Extend to precise LDraw geometry and richer port types.
2. Implemented nominal gear reduction and rolling frame examples, with pitch checks and BOM. Next: refine exact geometry, articulated steering and suspension, validate movement and export an LDraw file.
3. Add rear differential and powertrain modules, then physically verify the rolling chassis.
4. Add photo intake and multi-view dimensional estimation. Fit validated chassis modules before generating exterior panels.
5. Add physical verification, generated instructions and BrickLink wanted lists; host the existing account-enabled service and test email confirmation.

## References
Part-level source URLs are recorded in `parts.js`.
- LDraw nominal dimensions: https://library.ldraw.org/documentation/ldraw-file-format/ldraw-file-format-specification
- Gear spacing: https://www.cailliau.org/en/Alphabetical/L/Lego/Gears/Dimensions/
- Axle IDs: https://brickarchitect.com/parts/category-12?partstyle=0&retired=1
- Frame dimensions and shock reference: https://library.ldraw.org/parts/11590 and https://library.ldraw.org/parts/7472 and https://library.ldraw.org/parts/12526
- Supported tyre compatibility reference: https://www.bricklink.com/v2/catalog/catalogitem.page?P=30648
- Related academic work: https://arxiv.org/abs/2007.02245

No third-party geometry assets are included. LEGO and Technic are trademarks of the LEGO Group. This independent project is not sponsored or endorsed by LEGO.

## v0.35 — experimental half-stud axle layouts

In **Technique library → Generate original Technic mechanisms and two-stage gearboxes → Axle spacing layout**, select **Experimental half-stud (external fixture required)**. Whole-stud shared-beam mode remains the default and unchanged. Offset mode searches single pairs at 1.5, 2.5 or 3.5 studs, plus compound trains with at least one half-stud stage, across the exact CAD-supported 10928, 4019, 3648b and 3649 variants. The original 94925 variant is not substituted into this experimental search. Compound layouts may mix whole and half spacing.

- Two round-hole liftarms per axle (2L/3L, aligned perpendicular to the gear centre line); eight pieces for a pair and thirteen for a compound train. Stock and footprint include these supports but **not an external fixture**. The isolated supports do not form a rigid LEGO frame. Gear-pitch connectivity must not be mistaken for rigid frame connectivity. No physical build or clamping method is approved.
- Nominal static checks require coaxial bearings on both sides, keyed shafts, exact pitch spacing and non-overlapping conservative static envelopes. The compound review rejects misplaced independent supports. Animated frames and nominal swept support-envelope screens support the thirteen-placement layout; exports retain the fixture requirement.
- Three repeated-pair compound prototypes were tested against the existing four LDraw CAD references. 8T/16T at 1.5 studs (12 mm): 194 dense sampled states, 0 overlaps; 16T/24T at 2.5 studs (20 mm): 242, 0; 16T/40T at 3.5 studs (28 mm): 242, 0. Total: 678 stage-state samples, no dense overlaps or coarse/fine disagreements. Each had a nominal axial support-envelope gap of 1 stud. These are three finite CAD tests, not physical clearance or a continuous 3D collision proof. Real gear dimensions, phase, tolerances, fixture rigidity, axle retention, assembly order and load remain unverified.
- CI includes synthetic tests and the original regression suite. The CAD integration is reproducible with `LDRAW_GEAR_BUNDLE_DIR` pointing to the existing four licensed bundles; those bundles are not republished here.

## v0.36 — interconnected studded half-stud frames

New opt-in **Half-stud interconnected studded frame** mode keeps v0.35 fixture-only and whole-stud modes available. The original design uses real part types: two-stud 3700 center-hole Technic bricks and 32000 stud-aligned two-hole bricks, on 3034/3832/2445/4282 cross plates and 3666/4477 side rails. Source: [3700](https://library.ldraw.org/parts/6755), [32000](https://library.ldraw.org/parts/5489), [3034](https://library.ldraw.org/parts/4321), [3832](https://library.ldraw.org/parts/7216), [2445](https://library.ldraw.org/parts/2423), [4282](https://library.ldraw.org/parts/8476), [3666](https://library.ldraw.org/parts/list?tableSearch=3666.dat), [4477](https://library.ldraw.org/parts/8805). Community CAD confirms nominal stud spacing and hole placements; the renderer and contact models are original simplified geometry, not redistributed CAD assets. Brick bore center lies 0.5 studs below the upper mating plane and 0.7 above its lower mating plane; plate body thickness is 0.4 studs. These nominal positions use a tenth-stud grid for the new parts only.

- The stationary frame must independently pass body-envelope and stud-topology validation after **all gears and axles are removed**. Each bearing brick attaches to its cross plate with at least two distinct aligned studs; both rails independently attach at both ends by two or more studs. This verifies connectivity and nominal geometry, not rigidity, clutch/tensile strength or actual assembly order.
- Single pairs use 12 pieces, 8 multi-stud joints and 16 contacts; compound layouts use 17 pieces, 10 joints and 20 contacts. The complete parts and dimensional limits include the frame. No external fixture is required by the nominal topology; no physical frame or load test was performed. Not all combinations/compactness constraints have a solution in the bounded search.
- Three repeated-pair compound prototypes at 4:1, 2.25:1, and 6.25:1 (1.5, 2.5, 3.5 studs per stage respectively) pass the independent stationary frame check, static nominal support sweep and the existing CAD sampled gear section review (194, 242, 242 states: zero sampled overlaps in 678 state checks). Actual studs/protrusions, clutch geometry, real tolerances, retainers, torque and continuous 3D moving collisions remain unverified; body envelopes are simplified and exclude exposed stud geometry. These are not certified, physically buildable designs.
- The editor can render the new nominal part types and inspect their positions. Automatic stud-based snapping is not yet implemented. Exports retain fixture status and stationary-frame reports. Legacy mode unchanged.

## v0.37 — assembly-order and axle-access review

In **Technique library → Assembly order & axle access**, review the selected original proposal or a snapshot of the 3D editor (up to 40 supported nominal pieces). The independent panel never alters the editor model or uploads data. The selected generator proposal must already pass nominal preflight. Editor snapshots receive the nominal static connection/occupancy screen, not a new motion or structural approval.

- A deterministic reverse-disassembly search checks continuous axis-aligned swept envelopes until each piece is outside the other pieces. Reverse the witnessed paths to form the insertion sequence. Axles may pass through nominal coaxial round and cross bores with partial engagement; mating spur gears may separate along the shared axis conditional on proper tooth phase. Stud-clutch joints separate along the contact normal; other directions are rejected. Seated hosts cannot be translated over an existing shaft in this restricted search. No general rotations, flexible motions, multicomponent subassembly insertion or exact CAD-solid test. The envelope test shares the nominal cell geometry, including its simplified protrusion/gear shape limits.
- The finished model reports each axle’s two axial withdrawal paths and blocking placement IDs. Any open route is an explicit absence of demonstrated positive axial retention. Even two obstructed full exits do not measure axial play or prove retention. Existing generators do not add retaining collars or end stops. The review can reorder a closure so an axle is inserted before the end blocker is added.
- A complete sequence offers one highlighted part per step in a cumulative independent 3D preview, position/orientation, approach direction, nominal swept offset, warnings about loose groups and a downloadable JSON review. It may require hand support or a temporary jig (neither is modelled); actual tooth alignment, friction, finger/tool access, gravity, studs, material tolerances, load and physical build remain untested. Nominal geometry failures or known fixture-only layouts produce no sequence. An exhausted narrow search is not proof that assembly is impossible.
- Seven original regression prototypes passed the restricted sequence search: 6-piece gear pair, 4-piece supported axle, 9-piece whole-stud compound, 12-piece studded gear pair, and three 17-piece studded compounds (4:1, 2.25:1, 6.25:1). All original shafts had open withdrawal paths in both directions. A synthetic 14-piece capped nominal layout blocked both full axial exits and the search correctly placed a shaft before its closing cap; one-sided access and invalid static geometry are also tested. No physical builds or certified instructions.
- No source manuals, proprietary images, CAD assets, cloud rows or production settings changed.

## v0.38 — conditional axial bush stacks and gear spacers

In **Technique library → Generate original Technic mechanisms**, tick **Add retaining bushes and gear spacers (v0.38)**. The unretained layouts remain the default. The opt-in pair and two-stage modes use existing nominal full bush 3713 (1L) and longer ordinary axles, reserving at least one nominal stud protrusion beyond each external bush. Stock and the full envelope include every bush and axle. Minimum axial height rises to 7/11 studs for pair/compound; users can impose narrower constraints, which may return no solution. Fixture-only layouts still require the external fixture and withhold assembly sequences.

- Two exterior full bushes per shaft abut the outside bearing faces. Interior spacers flank each working gear in whole axial 1L slots; already occupied gear/bearing slots are not duplicated. The compound adds six outer bushes and seven inner spacers (13 total), not a bush in every unused gear plane. A first full-fill stack collided with a neighbouring gear in 4:1 and 9:1 layouts in the nominal envelope model; the sparse flank-only stack removes those unused obstructions instead of relaxing collision rules.
- The independent conditional stack review recomputes bore seating, nominal body overlaps, designated stack slots, axle extensions, each shaft's two axial face gaps and each gear's adjacent axial gaps. Reports a conditional worst-case nominal gear-face overlap under this 1D model. Generated prototypes show 0 studs nominal axial travel and 1 stud (8 mm) nominal face overlap, not measured tolerances: real bush grip is frictional, not a positive mechanical lock. Zero nominal face gap may cause rubbing or binding; no performance or load claim. Missing, shifted, short or extra pieces fail review. Any unmodelled bush slip can permit actual shaft withdrawal.
- Whole-stud pair/compound use 10/22 placements; studded pair/compound use 16/30. Six original cases passed full nominal validation and restricted insertion-path replay. Exterior bushes slide nominally onto aligned shafts after the shafts are inserted, and the 30-piece compound has 30 cumulative steps. The gear preview recognizes optional stacks and rotates bushes with their associated shaft under the no-slip assumption. CAD gear sections still only review gear tooth outlines; they do not measure bushes or axial running clearance. Local rerun against the existing four licensed LDraw bundles for the 4:1, 2.25:1 and 6.25:1 retained compounds returned 0/194, 0/242 and 0/242 dense gear-section warnings respectively (678 sampled stage states, no solid 3D clearance proof).
- Changes use only the existing nominal 3713 part and axles; no new source assets or database changes, no physical builds, no certified instructions. Existing stack axes, bearing depth, spacer positions and tooth geometry remain simplified.

## v0.39 — adjustable nominal compound running clearance

In Technique library → Generate original Technic mechanisms, select a two-stage compound, tick retaining bushes, and choose 0.05, 0.10, 0.15 or 0.20 studs of nominal running clearance. The zero-gap full-bush stack remains available; single pairs have no adjustable gap because the working gear sits directly between its bearings. 12L or longer axles reserve one nominal stud beyond each exterior full bush. Seven 0.5L inner bushes (BrickLink 4265c; simplified nominal envelope, informed by the LDraw half-bush reference https://library.ldraw.org/parts/5579) replace the full spacers. The shared middle spacer has fixed 0.25L gaps toward both gears. Bush positions may use a 0.05-stud grid; other part positioning rules remain unchanged.

A conditional 1D screen checks worst-case combined axle and gear translation, minimum 1L nominal gear-face overlap, and remaining spacer-to-bearing gap at maximum shaft travel. User-selected default thresholds are 0.20 studs maximum total play and 0.50 studs minimum overlap; these are not manufacturer tolerances or validated engineering limits. For a nominal 4:1 compound, 0.05 clearance gives 0.10 total axial travel, 0.60 minimum overlap and 0.40 remaining spacer-bearing gap (studs). A 0.10 setting yields 0.20, 0.45 and 0.30 respectively, rejected at the default overlap threshold. Reports recompute stack integrity and clearance on export; missing, moved or wrong-size spacers fail checks. Stock includes six full bushes and seven half bushes. No real friction, gear/bush dimensions, bearing protrusions, axial loading, tooth-face geometry, or clearance verification is implied. The animation still uses nominal axial positions; the clearance report separately bounds possible translation. Physical classification and public learning remain disabled.

## v0.40 — physical axle clearance calibration worksheet

Generate a positive-clearance compound in **Technique library → Generate original Technic mechanisms** (for example 4:1, interconnected frame, retain bushes, requested 0.05 studs). Open the proposal in the 3D editor, then return to **Technique library → Physical axle clearance calibration** and capture the gearbox. Only an independently supported, valid adjustable 3-shaft compound is accepted; fixture-only and legacy zero-gap models are not accepted. The exact checked placements are captured locally, so subsequent edits to the editor cannot silently change the measurement reference. Capture a new reference explicitly if the design changes.

- Record the identified full 3713 and half 4265c bush widths separately (nominal 8 and 4 mm), using a zeroed calliper with stated display resolution. These are nominal model lengths rather than measured mould specifications.
- Identify the physical rig, confirm all parts/spacers/frame positions match, use an unpowered supported assembly and an appropriate displacement gauge with recorded resolution/zero check. Gently measure each shaft's total end-to-end axial movement; optionally measure each gear's movement relative to a stationary axle, where independently accessible. The worksheet computes the corresponding nominal travel from the captured v0.39 stack. No direct physical tooth-face overlap is measured; the displayed gear-face overlap remains a nominal bound.
- Three independent readings per metric produce mean, min/max, spread and sample standard deviation. The comparison uses the observed min/max expanded by one display increment, not a measurement uncertainty or manufacturing tolerance. Missing readings, unconfirmed setup, unidentified bush specimens or missing instrument metadata withhold the relevant comparison. A reported binding observation is visible separately, never hidden by a dimension comparison.
- The JSON worksheet can be downloaded and resumed locally. Import validates the raw placements and user-entered readings and recomputes all references/comparisons, discarding derived claims. Inputs are blank by default; automated test numbers are synthetic and not included in the deployed application. No Supabase writes, manufacturer approval claims, auto-calibration, "buildable" classification, physical certification, or public learning. No force, motor drive, load or endurance testing is requested.

## v0.41 — continuous nominal axial motion range review

In **Technique library → Axial movement and engagement**, load a selected or currently edited valid positive-clearance compound, or load the built-in original 4:1 demonstration. Seven independent coordinates bound the three shaft translations and the four independent gear translations relative to the corresponding shaft. Outer and inner bushes follow their axles under the v0.39 friction-hold assumption; stationary supports do not move. Shared-shaft movement cancels algebraically for relative travel. Legacy zero-gap or unretained gearboxes are refused; external-fixture compounds retain the explicit unmodelled-rigid-fixture warning.

For each intended gear pair the analysis computes the exact extrema of overlap between its nominal 1L axial face intervals. For all other moving cell pairs, it first tests the fixed XY projections (nominal full-tip gear cylinders against other cylinders or conservative nominal occupied-cell boxes). For remaining pairs it computes relative Z interval extrema and a witness position at the closest approach. Coaxial shaft-to-bore mates are exempt from occupied-cell overlap only if the entire compatible bore remains within the shaft through the complete range. Zero-volume face contacts are tracked separately from positive-volume envelope intersections. The entire independent bounded box is screened analytically, not just angular snapshots. Individual gear teeth, real bush surfaces/bores, studs beyond nominal envelope geometry, loads, backlash and tooth forces are not tested. A nominal-envelope intersection is a **potential interference warning**, not a confirmed solid or physical collision.

| Interconnected compound | Requested nominal clearance (studs) | Minimum nominal face overlap (studs) | Distinct possible envelope interference pairs |
|---|---:|---:|---:|
| 4:1 | 0.05 | 0.60 | 3 |
| 4:1 | 0.10 | 0.45 | 5 |
| 4:1 | 0.20 | 0.15 | 5 |
| 2.25:1 | 0.05 | 0.60 | 0 |
| 6.25:1 | 0.05 | 0.60 | 0 |

The 4:1 0.05 demonstration has three possible moving gear-to-other-shaft spacer envelope intersections (0.10, 0.30, and 0.10 studs maximum axial intersection respectively), none at its nominal centred pose. This exposes a limitation of v0.39's static stack and face-overlap threshold: satisfying it is insufficient for dynamic clearance even in the conservative model. The larger gaps in the second and third rows require relaxed v0.39 screening thresholds. Both warning-free examples retain fourteen nominal zero-gap face contacts; lack of overlap does not mean rub-free motion.

The separate viewer can scrub all seven motion variables and the ideal input rotation, select analytic worst-overlap and warning witness poses, or play a centred-to-selected illustrative path. Current-pose warnings and face overlap update as the controls move. No fractional pose enters the editor. JSON download recomputes the complete range from the original validated nominal placements. The new diagnostic is not yet a generator rejection rule. An independent 3^7 (2,187) extrema/centre replay for the original 4:1 test agrees with the analytic gear-face extrema and warning maxima. No physical measurements, CAD-solid clearance, independent engineering verification, automatic fit promotion or public learning are implied.

## v0.42 — generator-wide conditional axial range filtering

For a retained two-stage compound with positive running clearance, the generator now automatically applies the v0.41 full-range axial model after its existing static, inventory, footprint, frame and clearance-window checks. The continuous range engine is shared by generation, edited-model review, export and the axial viewer; generation does not run the unrelated tooth-phase animation search. Candidates with any positive nominal envelope intersection, potential bore withdrawal or loss of nominal gear-face engagement are excluded. Face contacts at nominal stops are reported, not used as proof of physical running clearance. This is a conservative screen, not CAD-solid collision detection or a physical acceptance rule.

In **Technique library → Generate original Technic mechanisms**, **Reject potential axial range interference** is checked by default for adjustable positive-clearance compounds and disabled for unretained, zero-gap and single-stage layouts. Unchecking it explicitly retains flagged research proposals while still calculating and displaying the diagnostic. The new compound ratio error limit (0–25%, 25% default preserves the previous search range) permits exact-only searching at 0%. The generator does not reduce requested clearance, loosen stock/size constraints, increase ratio tolerance, switch the support layout or otherwise relax user settings. Result counts distinguish layouts checked, flagged and excluded. Rejected examples list the gear train, ratio and a potential interference pair. The default v0.41 4:1 motion demonstration intentionally loads the flagged historical research model, not a strict-filter pass.

For a 4:1 target, interconnected frame, maximum dimensions 16 × 6 × 12 studs, nominal 0.05-stud running clearance and the default play/face overlap limits:

- The original search evaluated 60 layouts, of which 19 passed the prior nominal checks and received the range analysis. The new filter rejected 16/19, including all four exact 4:1 layouts. These are counts of model configurations, not unique physical collisions.
- With 25% ratio tolerance, three layouts remain; the closest is 4.166667:1 (24T → 40T, then 16T → 40T), 4.166667% ratio error. The reverse stage ordering also passes, and a 3.75:1 alternative passes at 6.25% error (16T → 24T, then 16T → 40T). All three 30-piece alternatives have 16 × 5.25 × 12-stud footprint, six full bushes, seven half bushes, minimum nominal gear-face overlap 0.60 studs and zero flagged envelope intersections; fourteen zero-gap stop/contact pairs remain.
- Exact-only 4:1 returns no proposal; 2.25:1 and 6.25:1 exact layouts remain available under the same constraints. The tested 9:1 interconnected search returns no strict proposal. Research mode preserves the original 4:1 with three warning pairs.
- A stock list restricted to the original flagged gear train yields no strict proposal. The 4.166667:1 candidate's exact BOM remains usable. Download recomputes the range and ratio tolerance from the selected raw placements and refuses a newly flagged design in strict mode even if an old or tampered candidate claimed to pass. The original physical calibration worksheet and diagnostic motion remain available for flagged models. No buildability promotion or public learning is enabled.

Remaining limitation: the existing bounded search only explores catalogued gear pairs, axles and supports with the original half-spacer arrangement. It does not yet redesign that spacer arrangement or prove an exact 4:1 solution is impossible. Next: search alternative validated spacer stacks/shaft spacing arrangements without weakening the interference screen.

## v0.43 — alternate half-bush positions recover an exact 4:1 nominal gearbox

The strict positive-clearance compound generator now enables **Search alternative half-bush positions** by default. If a standard stack fails nominal or clearance screening, the solver tries alternatives within the same seven half-bush slots on a 0.05-stud grid. It leaves the four gear centres, three axle centres, bearings, six exterior bushes, footprint and quantity of every part unchanged. It allocates the shared spacer's 0.5-stud free gap between the two middle gears, propagates same-plane nominal cross-shaft gear/spacer clearance constraints, and tries a 0.05-stud targeted margin before zero-margin variants, from the nearest-balanced shared gap outward. The original static, user clearance thresholds and entire continuous range screen independently gate every proposed arrangement. The first passing arrangement for each previously rejected base layout is retained; this is a finite heuristic search, not an exhaustive optimization across arbitrary positions. At most 120 alternate arrangements are evaluated in addition to the existing base-layout limit. Research mode and an explicit opt-out retain the original arrangement. Counts of rejected nominal/clearance/range configurations include both original and alternate attempts, not unique gear trains.

With the same v0.42 interconnected frame constraints (16 × 6 × 12 studs maximum, 0.05-stud requested nominal gap, ≤0.20-stud conditional shaft play and ≥0.50-stud nominal gear-face overlap), the exact-only 4:1 search now recovers all four previously rejected base layouts after eight alternative checks. The smallest is 8 × 2.625 × 12 studs and uses the original 30 parts (two 8T → 16T stages). In the chosen arrangement the shared spacer gaps are 0.20 and 0.30 studs:

| Nominal metric | Original spacer positions (research) | Recovered alternate |
|---|---:|---:|
| Ratio | 4:1 | 4:1 |
| Part count | 30 | 30 |
| Maximum conditional axial play | 0.10 studs | 0.10 studs |
| Minimum gear-face overlap | 0.60 studs | 0.50 studs (4 mm) |
| Full-range envelope warnings | 3 | 0 |
| Zero-gap face contacts | 14 | 14 |

For the exact-only search with stricter 0.51-stud minimum face overlap, the solver can instead recover a 0.55-stud overlap variant with zero targeted cross-shaft margin, still subject to the full range screen. The 0.10-stud requested gap fails with the original default overlap threshold, and the search does not relax that threshold. Valid original 2.25:1 and 6.25:1 stacks stay unchanged. At 25% allowed ratio error for the 4:1 target, 11 of 60 base layouts are recovered by 93 alternate attempts; 14 passing configurations are found, with the four exact layouts ranking first.

Review and export reconstruct the actual arrangement from placement geometry (not a user-provided layout label), reject unrecognized/tampered positions, and carry its identity through the axial movement viewer and blank physical measurement worksheet. The nominal straight-line assembly check finds and replays 30 steps for the smallest recovered proposal. No physical measurements have been entered. Targeted margins, zero reported envelope intersections and a modeled assembly sequence do not establish tooth-solid clearance, free running, friction retention, mould tolerances or practical buildability. No buildability promotion, public learning or production release is implied.

## v0.44 — whole-stud interconnected compound frame

A separate **Whole-stud interconnected frame (compound)** option in the original mechanism generator permits integer pitch-centre distances between both stages while retaining the same independent bearing-brick, cross-plate, and side-rail construction algorithm. This is distinct from both the half-stud interconnected experiment and the shared-beam standard search; neither older mode is changed. At the API level `wholeStudFrameOnly: true` selects the new mode and implies a connected frame. It conflicts with explicit half-stud-only selection. Only the existing nominal CAD-supported spur gear IDs are eligible, and both stages must have whole-stud pitch spacing. Unlike the half-stud frame mode, the whole-stud mode does not auto-increase the maximum width from a user entry. The same positive clearance, stock, width/depth/height, nominal connection, independent multi-stud topology, face-overlap, axle-travel and full-range interference screens still apply.

For target **9:1**, exact-only ratio tolerance 0%, 16 × 6 × 12 studs maximum, retained axles and 0.05-stud requested clearance, the generator tests four base plate widths. Three valid 30-part whole-stud frames (10, 12 and 16 studs wide) are recovered after six alternate spacer checks. The 8-stud plate cannot accommodate the frame geometry. Each recovered design uses two 8T → 24T stages with 2-stud pitch centres, six 32000 two-hole bearing bricks, two cross plates, two side rails, three 12L axles, four gears and the same six full bushes plus seven half bushes as the previous adjustable compounds. The smallest frame is 10 × 3.25 × 12 studs (80 × 26 × 96 mm), and its stationary structure has ten two-stud joints, twenty nominal stud contacts and one connected structural component independent of the moving pieces. No separate fixture is modelled or required by the topology.

| Metric | Original spacer positions (research) | Alternate half-bush positions |
|---|---:|---:|
| Exact reduction | 9:1 | 9:1 |
| Part count | 30 | 30 |
| Gear-face overlap minimum (nominal) | 0.60 studs | 0.50 studs |
| Maximum conditional shaft travel | 0.10 studs | 0.10 studs |
| Full-range potential interference pairs | 3 | 0 |
| Nominal zero-gap stop/contact pairs | 14 | 14 |

The independent review reconstructs the frame classification from actual gear-centre geometry. JSON export also requires that the recomputed frame and footprint match the original selected mode and dimensional settings; it cannot export a switched support layout or a warned alternative as a strict success. The ordinary ideal animation, full axial range viewer, CAD mesh section comparison, 30-step nominal assembly replay and blank physical measurement worksheet support this new frame. Local LDraw reference tests on the selected 9:1 geometry produced zero sampled CAD-section overlap warnings across 194 dense stage comparisons. That section study is the same 8T/24T gear reference geometry as the previous 9:1 shared-beam study, and does not test the new frame's mould surfaces, the swept three-dimensional gear/spacer interaction, friction or load. No physical test results were supplied; the lack of nominal envelope intersections and sampled CAD-section overlaps is not a practical running-fit or assembly guarantee. The search is bounded and no buildability is promoted.

## v0.45 — unified gearbox evidence review

In **Technique library → Gearbox verification report**, select an original two-stage generated proposal or capture an existing original gearbox in the 3D editor. The new report recomputes the existing checks from a canonical copy of the actual 9–30 placements, rather than trusting cached proposal statuses or accepting a precomputed claim. It includes the captured geometry, parts list, dimensions, ratio, individual outcomes and underlying evidence in a local JSON download. The panel does not alter model settings, editor placements, account data, generation ranking or learning data.

Nine separate rows cover connections/ratio, stationary frame, conditional axial retaining stack, continuous permitted axial range, conservative rotating support-envelope sweep, uncalibrated tooth-phase sampling, optional full LDraw CAD section comparison, bounded nominal assembly sequence, and physical evidence. Model warnings are kept separately from conditional results, missing/unavailable checks, limitations and the explicit not-tested physical status. No overall pass score, physical certificate or automatic buildability conclusion is assigned. If static geometry fails, dependent motion/CAD/assembly checks are withheld; fixture-only designs carry the unmodelled-fixture warning and cannot receive a standalone assembly sequence. Shared-beam structures are explicitly limited because their independent stationary chassis was not checked. Unretained or zero-gap models cannot receive the positive-clearance full-range check. The report records conditional travel and face overlap but does not assign new physical or generator thresholds.

For the v0.44 exact 9:1 whole-stud 30-part prototype:

| Check | Model evidence |
|---|---|
| Connections/ratio | Nominal pass; exact 9:1 |
| Independent stationary frame | Nominal pass; ten multi-stud joints |
| Retaining stack | Conditional; max 0.10-stud shaft play, min 0.50-stud gear-face overlap |
| Entire conditional axial range | 0 warnings, 14 zero-gap face contacts |
| Rotating support envelope | 0 stationary-envelope warnings |
| Uncalibrated nominal tooth phase | 35/98 sampled polygon overlaps (warning) |
| Optional community LDraw gear CAD | 0/194 dense sampled section overlaps in local reference test |
| Nominal assembly | 30 one-piece straight-line steps |
| Physical evidence | Not tested |

The CAD section result does not erase the nominal tooth warning. The two computations use different geometry and remain limited to their own model assumptions. Load CAD explicitly from the capture panel using the existing part geometry service; unsupported variants, missing bundles and rejected geometry produce an unavailable result rather than a false pass. A request is bound to one immutable captured model, and stale asynchronous results are discarded when another model is captured. Exports include reviewed CAD source metadata and numerical evidence but no source mesh images or raw triangles. The physical row intentionally includes no user-entered readings yet; the separate gear and axle calibration worksheets remain available. Real contact, lash, friction, stiffness, load, durability and physical assembly remain unverified; no production merge or public learning is implied.

## v0.46 — physical measurement evidence attached to an exact gearbox snapshot

In **Technique library → Gearbox verification report**, capture a selected or edited compound gearbox. **Download blank axial worksheet** (supported retained positive-clearance designs only) produces an empty worksheet bound to that capture. Resume it in the existing Physical axle clearance calibration panel, enter actual measurements, calculate and download the worksheet, and use **Attach gear or axial worksheet** in the verification panel. The same import accepts previously saved axial or gear worksheets. One worksheet of each kind can be attached at once; attaching a replacement updates only the local captured report. No invented readings, tool accuracy, physical fit verdict, or updates to generation/learning rules are made.

Exact matching compares canonical placement IDs, part variants, positions including fractional spacer positions, orientations and colour; list order does not matter. A matching gear ratio or parts list alone is insufficient. Axial worksheet attachment is rejected if any placement differs, if the retained adjustable reference is invalid, or if the underlying worksheet fails its existing schema/entry validators. Rejected imports preserve the existing report and attached measurements. Uploaded derived statistics, reference dimensions, calibration verdicts and certification flags are discarded; all comparisons are recomputed from validated user input. The UI displays completed/partial readings, mean, reference, difference and descriptive comparisons, repeatability flags and user-reported binding. Setup/instrument confirmation still gates the original comparisons. An empty attached template remains not-tested.

The original gear specimen worksheet is deliberately treated differently: one identified physical specimen per exact part variant cannot prove that every matching gear placement was measured. Existing unbound gear worksheets attach as **part-variant reference only**; only exact variants present in the captured gearbox are included. The new **Link gearbox in 3D editor** action in Physical gear measurement and calibration adds a canonical digital reference to the exported gear worksheet. It is preserved and validated when resumed, can be unlinked explicitly, and a linked worksheet is rejected against a different digital snapshot. Linking is not independent confirmation that a measured specimen was installed. The separate 8T → 24T pair-rig data is included only when that ordered pair is present in a stage, and is always labelled separate from assembled-gearbox observations. Irrelevant part and rig readings are not incorporated. CAD specimen dimensions are recomputed only from meshes loaded for this captured gearbox, not from imported estimates; without available references the comparisons remain unavailable.

The verification panel keeps user-reported physical evidence separate from the nine model/check rows. Reported binding, contradictory dimensions, out-of-expanded-range observations and excessive repeatability spreads appear as concerns without erasing nominal-model warnings or changing the original simulation evidence. Even a free-turn observation, a reference inside an expanded observed range, or completed readings cannot establish physical buildability. The physical verification flag changes only from not-tested to not-independently-verified when actual entries/observations are supplied. Individual raw measurement values and descriptive comparisons are included in the local JSON export, but no files/readings are uploaded or persisted in the database. Changing captures discards the local attachments and stale asynchronous CAD or file-load results; reloading CAD for the same snapshot recomputes applicable specimen comparisons and retains the accepted worksheet inputs. All test fixture readings are synthetic and reside only in test files, never prefilled in the application. Physical certification, automated model calibration and public learning remain disabled.

### v0.47 — conditional CAD axial side-face evidence

In **Gearbox verification**, capture an original positive-clearance two-stage
gearbox and select **Include CAD axial envelopes**. This independent optional
check retains the nominal movement and sampled tooth checks and any attached
physical readings. No geometry, generator filtering, data import or public
learning is changed.

The reviewer validates the source axis, origin and dimensions for the LDraw
2026-11 gear variants 10928, 4019, 3648b, 3649, the full bush 3713, and 12L
axle 3708. Triangles are clipped into slabs at most 0.05 stud wide; their
maximum outer radius bounds all rotation phases. The existing seven
conditional axial movement coordinates give an analytic relative-shift
interval per pair (shared shaft movement cancels). The report retains
possible overlaps, contacts, witness offsets, missing pairs and a separate
outer axial extent check for keyed axle-host pairs. Intended gear mates and
axle-bore intersections are excluded from envelope comparison. Stationary
supports remain covered by the existing nominal checks only.

Real-reference local 9:1 / 30-piece test: 66 non-intended pairs checked, zero
possible CAD envelope overlaps or contacts; 105 pairs unchecked because
the exact 4265c half-bush is missing from the imported release. 10 axle-host
extent checks found no overhang, 7 remained unchecked. The report is
**limited**, not a pass. The 4265a type-1 bush is not substituted.
Other axle variants also require verified source mappings. The original
35/98 uncalibrated tooth warning samples remain visible. Envelope
intersection is not solid contact; missing geometry is not clearance;
CAD dimensions are not physical measurements. No mechanical certification.

Local real-reference tests: set LDRAW_GEAR_BUNDLE_DIR to the private folder
containing the four original LDraw bundle JSON files for this 9:1 layout and
run `node cad-axial-envelope.test.cjs`. CI exercises offline synthetic fixture
contracts and explicit incomplete-coverage behavior without network access.

### v0.48 — exact catalogue mapping for both half-bush moulds; axle coverage

BrickLink [4265c](https://www.bricklink.com/v2/catalog/catalogitem.page?P=4265c)
covers two axle-hole mould variants. The official LDraw parts
[32123a](https://library.ldraw.org/parts/5578) (Steve Bliss) and
[32123b](https://library.ldraw.org/parts/5579) (J.C. Tchang) both explicitly
identify BrickLink 4265c. Both official source archives were downloaded on
2026-12-21 and parsed from their original DAT files and dependencies.
Their source axes are Z, centered at zero, with outer source dimensions
18 × 18 × 10 LDU. No 4265a toothed bush is substituted.

The preview includes the original CC BY 4.0 source DAT bundles in
`cad-axial-half-bushes.json`; original authors, history, and dependency
headers are retained and the LDraw license texts ship with the site.
Archive sources and SHA-256 hashes are recorded in the reviewer:
- [32123a.zip](https://library.ldraw.org/library/official/parts/32123a.zip) —
  c66b3deb6130fec24fb1f3e5ce78ca1ed8065b15c57f94fa8f5fedb6a893cf98
- [32123b.zip](https://library.ldraw.org/library/official/parts/32123b.zip) —
  640e80421f4c6fd9ae13cb47f7e3d6000353f9a075e080802c59f318972261cd

The half-bush reviewer takes the union of the two source outer radius
profiles, not an inferred choice of physical mould. It requires **both**
valid source bundles; if either fails, affected pairs and axle-host
extents remain unchecked. This is an outer envelope only, not a
cross-hole or friction validation. Other source meshes continue to
load from the existing imported LDraw 2026-11 service; no Supabase
data, permissions or main-site deployment changed.

The real references for all eleven nominal axle variants (2L–12L,
including notched 32062) were individually parsed and axes/origins
verified. All run along source X, centered at zero, with 12 × 12 LDU
transverse extent and length `20 * axleLength - 1` LDU. Runtime validation
uses the measured CAD extents, without scaling to nominal length.

Real-reference local regression, all 30-part layouts, 171 non-intended
component pairs plus 17 keyed axle-host outer-extent checks in each:

| Layout | Pairs unchecked | Envelope overlaps | Possible contacts | Extent overhangs |
|---|---:|---:|---:|---:|
| Current 9:1 whole-stud | 0 | 0 | 4 | 0 |
| Current 4:1 connected | 0 | 0 | 8 | 0 |
| Current 15:1 | 0 | 0 | 6 | 0 |
| Historical 9:1 (nominal range filter disabled) | 0 | 1 | 4 | 0 |

These are full **in-scope** conservative envelope checks, not all solid
interactions. The current 9:1's four possible contacts are the two
faces of each 8T driver against adjoining half-bush spacers. The
historical configuration remains flagged. Intended tooth mates, bore
fit and stationary supports are excluded from this new CAD screen;
the earlier nominal and sampled tooth tests remain independent.
No friction, measured clearance, running load or physical buildability
claim is made, and no generator ranking is changed. Offline CI runs
the actual bundled half-bush geometry plus synthetic contract fixtures;
local real-reference tests also load all eleven axle and four gear
bundles from LDRAW_GEAR_BUNDLE_DIR.

### v0.49 — gear-to-spacer contact diagnosis and nominal clearance alternatives

In **Technique library → Gearbox verification report**, capture a valid
positive-clearance gearbox and select **Include CAD axial envelopes**.
Expand **Gear-to-spacer contact and clearance study** under the CAD
axial result. The study is automatically recomputed from the captured
geometry when all in-scope CAD pairs and axle-host extents are covered;
partial coverage withholds the study without deleting the other checks.
Reports include the eight adjacent flanks, exact outer axial extent
differences, witness offsets, and three illustrative reserve windows.

Each adjacent gear/bush references the same keyed shaft. Shared shaft
translation cancels, and the CAD min-gap comparison is made across
the existing independent gear-relative coordinate. A possible CAD
contact is classified as a **possible travel-stop contact** only when
the nearest retaining half-bush is on that shaft, the full-range
outer axial minimum is zero, the CAD pair reports contact (not
overlap), and the witness lies at that gear's prescribed movement
endpoint. This does not convert contact into clearance or erase any
other interaction. The historical 9:1's one other potential
overlap remains reported.

Current real-reference 9:1: the four 8T-driver flanks are possible
travel-stop contacts; all four 24T-driven flanks have 0.01875 studs
(0.15 mm) positive outer extent separation at the nominal endpoints.
The narrower reference CAD width is not a physical tolerance claim.

The illustrative 0.05-stud (0.4 mm) reserve at both adjacent spacers
would require restricted relative travel, not simply moving the
retaining bushes farther out. The resulting hypothetical windows
for the 9:1 (studs, relative to captured gear position) are:

| Gear | Original interval | Interior interval at 0.05-stud reserve |
|---|---|---|
| Stage 1 driver | -0.20 to 0.35 | -0.15 to 0.30 |
| Stage 1 driven | -0.05 to 0.20 | -0.01875 to 0.16875 |
| Stage 2 driver | -0.30 to 0.20 | -0.25 to 0.15 |
| Stage 2 driven | -0.05 to 0.05 | -0.01875 to 0.01875 |

The nominal minimum face overlap across that **hypothetical** interior
coordinate box (shaft movement unchanged) is 0.58125 studs, versus
0.5 for the full captured nominal range. A 0.10-stud reserve is not
simultaneously feasible with the existing outer extents. No independent
physical stops enforce these windows. The study only bounds the two
adjacent outer axial extents per gear and does not certify tooth flank
engagement, radial bore fit or other contacts.

The finite layout comparison independently rebuilds the existing
standard and staggered spacer arrangements for the **same captured
unretained frame, gears and axles**. It uses the generator's default
nominal references (maximum shaft travel 0.20 studs and minimum
nominal mesh-face overlap 0.50 studs), the existing nominal range
screen, and CAD screens all eligible candidates. It does not search
beyond the existing layout family and does not alter ranking,
placements, stock, or mechanical buildability. Actual 9:1 example:

| Requested nominal clearance (studs) | Candidate layouts | Both nominal screens pass | Best face overlap among static-valid layouts (studs) | Eligible CAD without contact/overlap/extent-overhang |
|---|---:|---:|---:|---:|
| 0.05 | 14 | 5 | 0.60 | 0 |
| 0.10 | 6 | 0 | 0.45 | 0 |
| 0.15 | 1 | 0 | 0.30 | 0 |
| 0.20 | 1 | 0 | 0.15 | 0 |

At 0.05 studs the best **eligible** nominal face overlap is 0.55
studs; all five eligible real-CAD layouts retain the four potential
stop contacts. 4:1 and 15:1 layouts have analogous 8 and 6 possible
stop contacts respectively. Raising the nominal clearance alone
is not supported by these tested layouts under the unchanged
thresholds. The evidence does not establish how much real running
clearance is required; measured part dimensions, endplay, actual
contact/rotation tests and a physical constraint to maintain an
interior reserve would be needed. Nothing is automatically changed.

CI tests synthetic other CAD components with both official bundled
half-bush meshes, then check endpoint classification, other warnings,
two-sided reserve inequalities, empty windows, partial CAD
withholding, layout re-evaluation and immutable capture. Local
real-reference tests additionally load the original gear/axle
bundles from LDRAW_GEAR_BUNDLE_DIR for 9:1, 4:1, 15:1 and historical
9:1.

### v0.50 — CAD moving-to-frame and intended bearing surface review

- The optional **Include CAD axial + frame envelopes** action also loads the exact stationary CAD variants used by the captured gearbox. Six plate, two Technic brick and eight liftarm source mappings were validated against the existing LDraw 2026-11 reference bundles; central bore sections are checked at their nominal hole anchors before a bearing is used. Sources and original attribution are retained; no catalogue or database changes.
- Each stationary triangle uses the nominal cardinal placement and is clipped to the continuous swept axial interval of each moving CAD radial slab. The minimum projected point-to-polygon radial distance screens the entire conditional travel/rotation envelope, not merely selected phases. The separate intended axle/bearing checks include the host surfaces and central bore radius versus the axle's maximum rotational envelope. Unsupported or missing references leave explicit unchecked pairs.
- Local real-CAD comparison: current 9:1 and 4:1 layouts each cover 194 non-mating moving/frame pairs and six intended axle/bearing pairs; the 15:1 shared-liftarm layout covers 34 and six respectively. All three report zero non-mating envelope-overlap warnings, six potential retaining-bush face contacts at travel boundaries, and six intended bearing-envelope warnings. The central faceted section radius is 0.294238 stud versus the 0.300000-stud axle envelope (difference −0.005762 stud, about −0.046 mm). That is a CAD discretisation/envelope comparison, not an actual bore/axle fit measurement. Historical 9:1 frame results match, without suppressing its independent earlier warnings.
- This is a conservative **surface-to-envelope** screen rather than a solid-to-solid test. Filled envelopes may overstate material; no surface warning cannot rule out enclosed material/containment. It cannot establish mould dimensions, free rotation, friction, deflection, physical clearance, stationary-to-stationary fit or buildability. Nothing changes in generation or the existing nominal checks. JSON reports include CAD source mappings, witnesses, missing references and counts.
- Offline CI exercises synthetic source meshes, all 16 mappings, geometry rejection, distance and contact cases, partial coverage and UI export. To also exercise the actual reference bundles, run `LDRAW_GEAR_BUNDLE_DIR=/path/to/bundles node cad-frame-clearance.test.cjs` with the pinned source assets plus both half-bush variants.

### v0.51 — Phase-resolved CAD bearing sections and facet sensitivity

- The same optional CAD envelope action adds an independent intended-bearing rotation row. It uses the validated source axle X axis and stationary hole mapping from v0.50. At seven bearing depths (−0.45, −0.35, −0.20, 0, 0.20, 0.35, 0.45 studs) and minimum/midpoint/maximum conditional axial travel, intersect the original CAD triangles with transverse planes. Reject invalid geometry, off-centre placements, implausible radial sections or uncovered rays. Sample the nearest bore surface and farthest axle surface along common centred rays, retaining the actual cross profile.
- Replay 720 relative rotation phases against 720 rays (0.5°) and a nested 360-phase/360-ray (1°) comparison; report negative/near-zero/positive radial gap counts across all sampled depth/travel combinations, shared-phase disagreements, witness, and sampled phase arrays in JSON. Phase zero is an arbitrary profile reference, not gearbox timing. Numerical near-zero threshold 0.00001 stud (0.00008 mm), not a mould tolerance. No interpolation between samples or solid-fit guarantee.
- Actual LDraw 2026-11 4:1, 9:1, 15:1 and historical 9:1: six intended bearing pairs in each, all covered. Each has 704/720 negative phases, 16 near-zero phases, no positive phases; 352/360 negative in the coarse replay and no classification disagreements at shared phases. Worst sampled radial gap −0.005759 stud (−0.046072 mm). A separate **counterfactual** sensitivity test sets the sampled bore section radius to its largest observed radius in that section (not the original faceted boundary). Minimum gap then ~0.000007 stud, numerically near zero. This demonstrates strong facet sensitivity; it neither proves real interference nor establishes positive running clearance. Prior CAD surface-envelope warnings and nominal warnings remain independently visible. No generator, tolerance, catalogue or database changes.
- Deterministic offline tests cover synthetic cross profiles, faceted/near-circular/undersized bore, invalid/uncovered geometry, independent checks, export and UI. Run actual CAD regressions with `LDRAW_GEAR_BUNDLE_DIR=/path/to/bundles node cad-bearing-rotation.test.cjs`. Physical verification remains pending.

### v0.52 — Physical axle and bearing measurement worksheet

- In **Gearbox verification report**, capture a nominal design and open **Physical axle and bearing measurements**. A blank local form is generated for every intended free-rotation mate, identified by shaft, host, exact part variants and zero-based port index (human-facing hole numbers start at one). Current supported three-shaft assemblies have six mates and 54 empty reading slots. No real data are supplied or inferred.
- For individually identified loose specimens, record three independent largest opposite-tip external axle widths and three pairs of smooth calibrated pin gauge GO (whole bore passes gently) / NO-GO (does not pass) diameters. Leave uncertain readings blank; do not force gauges or pieces. Record external instrument identity, stated resolution and accuracy, zero check, gauge identity and stated size tolerance, variant/hole confirmation, optional gentle unpowered loose hand-rotation observation and notes. The hand test is not the assembled gearbox or a torque/durability test.
- Calculate descriptive axle and bore bands only with adequate specimen/instrument metadata and complete repeats; external band expands the observed width extrema by stated accuracy plus one display increment, gauge band expands the observed GO/NO-GO outer bounds by stated pin tolerance. Invalid GO ≥ NO-GO is rejected. Repeated brackets with no common overlap after allowance, or axle spread exceeding two resolution increments, withhold the gap. Report the diameter difference interval and half that interval only as a hypothetical concentric radial equivalent. Conflicting data, negative descriptive brackets and user-reported binding are separate warnings. These bands are not calibrated uncertainty, actual shape fit, or manufacturing tolerances.
- If the v0.51 CAD rotation study has been loaded for the same mate, show its recomputed sampled envelope diameters, radial gap and circular sensitivity reference beside the reported specimen readings without replacing either. A pin gauge assesses a whole bore path; sampled CAD radial diameters are descriptive, not equivalent measurements. No automatic calibration, catalogue updates, warning suppression, buildability promotion or public learning.
- Calculate and attach readings to the captured report; download a private JSON worksheet or full verification report separately. Raw imports are revalidated, derived claims ignored, exact canonical snapshot checked (including part/color/port), previous gear/axial evidence retained. Unattached edits prevent full-report export; changed capture clears the local form. No database writes or automatic persistence.
- Offline regression tests use synthetic entries only and validate bounds, completeness, repeatability gates, negative/straddling/positive descriptive intervals, binding, snapshot mismatch, resume, UI attachment and export. Actual local CAD comparison can additionally run with `LDRAW_GEAR_BUNDLE_DIR=/path/to/bundles node bearing-physical-calibration.test.cjs`. Physical observations are not independently verified.

### v0.53 — Private validation dashboard and design register

- The **Gearbox verification report** now includes a validation dashboard derived from its twelve independent checks and attached raw measurement worksheets. Tasks have review priorities (static/fixture blocker, reported physical concern, model warning, evidence needed, deferred, recorded), explicit next actions and source check IDs. The queue separately tracks loose gear dimensions, separate 8T→24T rig, axial widths/travel, intended bearing specimens, assembled unpowered observation and deferred load/retention/durability. Missing CAD pairs or extents remain visible even when that check already contains warnings. Reported concerns never clear model warnings; recorded evidence is not a pass or readiness score. Filters show outstanding, all, warnings or physical evidence tasks.
- A private session register tracks up to 12 distinct exact canonical placement snapshots. Explicit **Track / update current review** stores its title, summary, placements and revalidated raw worksheet entries. Reordered identical placements update the same entry; different layout/part/colour remains distinct. Reopen a tracked design's raw geometry and worksheets in the verification panel without changing the editor; reload optional CAD source assets to recompute the analysis. The last tracked session summary remains until explicitly updated. Unattached bearing edits block tracking/reopening; no cloud writes or automatic local-storage persistence.
- Download the register as private JSON to retain it across sessions. Import is atomic, bounded, rejects duplicates and incompatible/mismatched worksheets, and recomputes all nominal/physical checks from raw inputs; imported summaries, CAD claims and approvals are not accepted. CAD is not persisted as trusted evidence, and must be reloaded. Register entries can be removed without changing the current design or original downloaded files.
- Full verification exports include the computed validation plan. Offline tests cover prioritisation, invalid/fixture-dependent geometry, missing evidence, synthetic reported binding, exact matching, raw-only import/duplicates, stale requests, filters, tracked design reopening, UI export and no physical promotion. Run actual CAD regression with `LDRAW_GEAR_BUNDLE_DIR=/path/to/bundles node gearbox-validation-plan.test.cjs`. No specimen measurements were manufactured or entered.

### v0.54 — Captured prototype testing package

- In **Gearbox verification report → Prototype testing package**, prepare a pack from the current captured exact snapshot. It contains quantity totals grouped by exact catalogue part ID **and internal colour key**, use of each placement, nominal position/orientation, full captured warning queue, separate tool suggestions and a blank physical test checklist. The parts CSV preserves the original IDs and colour keys (including unspecified colours); it is not a retailer colour mapping, inventory check, shopping order or availability claim.
- Recompute nominal preflight and the original one-piece straight-line assembly sequence. Withhold it for rejected static geometry, external fixture requirements, missing/invalid positive-clearance retaining stack, failed frame review or incomplete path; a static-valid path is only a provisional review, not physical building instructions. Each step records the exact new placement ID, target XYZ studs, axis/along, approach and insertion directions, swept distance, temporary loose-group support and original assumptions. The current 9:1 and 4:1 each have 30 pieces and 30 provisional steps (21 temporary-support steps); 15:1 has 22 pieces/steps (14 temporary-support steps).
- Draw two opposed fixed-scale orthographic views of each step from the project's original nominal triangular meshes using a deterministic software depth-buffer raster (new part orange, previous parts grey). Verify the new part has visible pixels in at least one view of every supported prototype step. Meshes are approximate and may conceal actual geometry, hands, access and physical conflicts. The browser canvas shows step navigation; the print download embeds PNGs locally, or preserves a complete textual coordinate sequence if canvas encoding is unavailable.
- Download **standalone printable HTML** (open in a browser and Print/Save as PDF), complete JSON pack, parts checklist CSV or individual blank gear/axial/bearing JSON worksheets. Blank templates are bound to the exact reference when applicable; previous raw readings are not copied into templates. Static/unsupported conditions withhold the relevant sequence or templates; all CAD and physical warnings remain visible. Printable HTML escapes data, uses no external assets or scripts and includes blank observation lines. No actual specimen measurements, fit approval or powered/load test instruction.
- A change to the captured review invalidates the pack; unattached bearing edits block preparation/export and pending print generation is discarded if the captured state changes. No database writes or automatic storage. Automated tests cover exact quantities/colour grouping, all original steps and highlights, invalid/fixture/unretained withholding, safe CSV/HTML export, blank template validation, actual CAD warning preservation, preview/navigation, downloads and stale captures.

### v0.55 — Private prototype inventory comparison and missing-parts checklist

- In **Gearbox verification report → Prototype testing package → My inventory & missing parts**, prepare the pack, sign in, and explicitly compare against the private recorded quantities. The cloud client requests only the captured exact part IDs and only the authenticated user's rows, using the existing inventory table; no schema, catalogue or account changes. Reads are fresh, scoped and paginated. No quantity is reserved, deducted, added, or otherwise modified.
- Allocate exact internal colour requirements ahead of unspecified requirements, using each recorded piece at most once. An unspecified design colour accepts any recorded colour of the exact part ID; distinct part variants are never substituted. Unspecified recorded stock cannot satisfy a specific colour, and unused unclassified stock is flagged for review if an exact-colour shortfall remains. Signed-out, failed and invalid loads do not generate a shortfall; a successful empty inventory means no matching quantities are recorded, not that the owner physically has no parts.
- Show required, recorded matches, recorded shortfall, and allocated colour quantities for each exact BOM row. Download a missing-parts CSV (shortfall rows only, internal colour keys and quantities, no retailer mapping) or private comparison JSON (exact captured design, allocated quantities, shortfalls, comparison timestamp, no account ID, notes or unrelated stock). A quantity match is not a claim that pieces are loose, free from another build, or physically suitable. Keep mechanical warnings and validation scope independent.
- Capture changes, authentication transitions and in-app inventory edits invalidate the comparison and discard stale asynchronous results; the UI disables exports on busy/dirty states. External edits require running the comparison again. Nothing is automatically persisted. Test fixtures cover the 4:1, 9:1 and 15:1 designs, priority allocation, variants, unclassified stock, empty vs unavailable, no repeated units, safe exports, sign-out, stale requests and scoped cloud reads. No actual account inventory was inspected during development.

### v0.56 — Photo-first car design (redirected priority)

The user prioritised converting an uploaded car photograph into an original LEGO/Technic car design before BrickLink integration. **Car from photo** is now the first workspace and default tab. Prior gearbox engineering tools and private inventory remain available unchanged.

- Choose a raster photo (up to 15 MB, 40 megapixels, decoded and downsampled to a maximum 800 pixels on the longer side); the file stays in the browser. A clear uncropped side-on image with both visible wheels on a plain single-colour background or transparent cutout is the supported first input. Median border colour or alpha separates foreground; a largest connected component, margin, aspect-ratio and coverage checks reject unsuitable silhouettes. This is an original deterministic silhouette heuristic, **not an AI vehicle reconstruction system**. A noisy background, shadows, perspective, obstruction or uncertain wheel contours can fail.
- Estimate two wheel landmarks from separate lower-contour runs and recover a sampled top contour and approximate dominant RGB swatch. Overlay the extracted outline and orange wheel circles on the photo. If the wheel estimate is absent or inaccurate, mark the two visible wheel centres or enter their pixel coordinates and diameter. The user controls the assumed 4- or 6-stud body width and visual paint.
- Generate an original compact editable model with a 12–24-stud length, 24 × 14 mm tyre/rim pair from the existing nominal library, two supported straight axles, a deck of existing nominal plates and stepped Technic 1×2 bricks at quantised heights following the side profile. The deck uses staggered plate joins and transverse clutch connections. A wider or higher profile changes the actual placements, not just a displayed picture. Explicitly run the existing nominal overlap and connectivity validator and show counts/issues. No steering, suspension, wheel retention, detailed windows, curved body panels, exact physical dimensions, depth reconstruction, certified fit or buildability. It is a rough proof of the pipeline, not a premium-scale supercar.
- Compare the top profile in source space (pink quantised roof overlay and mean absolute top-height difference in studs); the wheelbase diagnostic compares estimated and quantised distances. No invented percentage likeness or recognition confidence. Use the existing rotatable 3D renderer and open the actual placements in the editor with an undoable replacement. The RGB paint is preview-only, not an assigned or verified catalogue colour. Download an original design JSON with source dimensions and landmark metadata, exact placements, BOM and nominal review; excludes photo pixels and makes no database writes. BrickLink export is deferred.
- Synthetic coupe, low-profile and SUV pixel fixtures vary the roof and proportions; the connected nominal assembly, exact BOM, colour scope, wheel count, manual correction, unavailable/wrong input, browser decode lifecycle, stale file clearing, JSON export and editor transfer are covered by tests. Real photographs and physical builds have not been verified. Next focus: real side/front/rear reference evaluation and width recovery, panel/slope/arch geometry, window/opening and colour refinement, then steering/suspension and chassis integration.

### v0.57 — Additional orthogonal reference views and tapered body

- **Car from photo** still works from a single side photo. Optional front/rear straight-on and overhead (length horizontal) views of the same vehicle are independently analysed locally using the same foreground segmentation and view-specific aspect/margin gates. No explicit AI or calibrated camera reconstruction: these must be orthogonal, unobstructed photos with similar scale along each view; unseen surfaces remain unknown. Front width comes from its width/height ratio scaled to the side-estimated height, and overhead width comes from its width/length ratio scaled to the side-estimated length. If both are present, equally weight their estimated overall widths for the automatic grid selection only if they differ by at most 22% of the larger. Otherwise automatic selection is withheld and the user can correct/remove the views or choose a manual width. The 22% gate is a provisional heuristic, not an accuracy claim.
- Auto body width selects 4, 6 or 8 studs using the existing compact wheel envelope (body width + 3.75 studs), or defaults to six studs without a second view. Manual choices remain available. The front silhouette's upper width constrains the cabin course width. The overhead silhouette samples each two-stud longitudinal station, narrows its actual body course when justified, and retains a continuous slightly narrower deck. Wheel envelopes remain independent and can protrude; display overall width separately from body width and quantify discrepancies. Reverse overhead direction to align the nose/tail with the side photo. Symmetry and wheel dimensions remain assumptions.
- Preserve existing nominal part IDs, plates, wheel pair and straight axle architecture. Add 12L axle support for the 8-stud width, transverse overhang support, and underside deck seam stitching using the nominal 1×2 Technic brick. Adjacent bearings can be reused/shifted along their stud grid without moving the axle centre. The original body courses are changed, not a visual-only overlay. Re-run nominal connectivity/envelope validation on every concept. If available grid/part count clips roof or width shape, report the diagnostic/warning; no physical assembly, structural, steering or suspension claims.
- Show independent estimates, disagreement, source-vs-quantised roof and plan-width errors, asymmetric end taper in the overhead source-space overlay, and an end camera view. Diagnostic samples are approximate paired-section comparisons, not a similarity score. The optional references are cleared when a different side photo is chosen, and invalid/loading additional views withhold generation until corrected/removed. Stale image requests are ignored. Export includes reference dimensions/landmarks and shape metrics, not image pixels or raw silhouette column arrays. No cloud writes or BrickLink features.
- Tests cover synthetic orthogonal silhouettes, independent scale, inconsistent references, manual override, top direction reversal, actual tapered placements, six compact lengths and three widths with varied axle positions near deck seams, nominal connectivity, no physical promotion, UI load/clear/stale lifecycle and existing photo flow. Real car photographs and actual physical builds are still unverified. The next shape work should focus on higher-fidelity body panels, wheel arches, windows and visible detail rather than shopping integration.

### v0.58 — Original detailed compact cladding

- The photo workspace defaults to **Detailed cladding**, with a switch to the original basic silhouette and a left/right front-end selector. Six small identity-checked part models were added to the nominal geometry library: 3023 (LDraw legacy file moves to 3023b), 3024, 3069b, 3070b, 3040b and 54200. Official LDraw part-detail links are in their definitions. These are original simplified stud-grid solids and inclined prisms, not reused CAD meshes, exact moulds or verified retailer colour variants. Plates provide stud/socket planes; smooth tiles and low cheese slopes provide bottom sockets only; the high 45° slope has a single high-end stud. Conservative slope occupancy is deliberately larger than the inclined visual surface. The editor can render, position and group the new part types; existing mechanical review algorithms retain their previous narrow scope.
- Sample the side silhouette on a half-stud grid. For each supported highest course above the first course, rank the original two-stud station for possible finer cladding: compare 0.4-stud plate/tile courses and real 2×1 inclined slope shapes at four samples. Re-tile actual part placements using the best competitive nominal profile, with a small slope/part-count heuristic, while retaining the underlying deck and original structural first course. Prioritise stations with the largest basic mismatch, validate the entire candidate before accepting, retain original courses when the editor budget/connection checks require it.
- Suggest dark glazing for raised central outer cabin pieces and sloped transitions; these are original appearance proposals, **not detected windows**, actual transparent parts or catalogue colour assignments. Add up to four open static wheel crowns of supported transverse plates, with sloped shoulders only where contour height allows. The wheel area below remains open; no exact fender/arch mould, steering, travel or physical running clearance is established. Add paired inclined front/rear light suggestions at existing exposed end studs where possible; use the selected front direction for preview-only white/red paint. Each decoration must pass nominal validation and cannot raise the sampled mean side-envelope error above the basic result by more than a provisional 0.12 stud. State withheld details and why; the same nominal result may still be mechanically or visually inadequate.
- Show half-stud side-envelope error for basic, shaped-only and final detailed geometry, including visible additions, and overlay the detailed sampled profile. These descriptive nominal height errors are not likeness percentages. Recompute overhead width diagnostic from the final nominal body/wheel envelopes (axle rods excluded). All part colours remain unspecified; role paint is preview-only and not transferred as actual catalogue colours. Export exact modified placements/BOM, nominal review, suggested appearance roles, accepted counts and withheld details. No photo pixels, data writes or BrickLink integration.
- Synthetic angled silhouette and multi-view width/length tests cover new mesh/connection rules, actual slope and tile placements, top-stud absence, nominal wheel crowns, lamp direction, role metadata, editor part budget, immutable base, shape errors and no physical approval. Browser UI fixtures cover detailed/basic switching; real-photo accuracy, true curved panels, physical builds and premium scale still require validation.

### v0.59 — Large-scale car proportions and connected liftarm base

- **Car from photo → Design size** retains compact detailed cladding, and adds 56 mm and 81.6 mm wheel-based layouts, plus measured-length 1:12 and 1:8 target scales. True scale requires the actual overall vehicle length (mm); optional actual width sets the width target independently. A wheel-based layout needs only the side silhouette and wheel markers; no exact scale is claimed without actual length. Source ratios are rescaled to an 18–100 stud length grid (8 mm/stud); wheel locations are rounded to half studs. Show target length/width/height, wheelbase, track assumption, overhangs, length quantisation and effective scale. Front/overhead width disagreement over 22% withholds automatic width until corrected or overridden using measured length and width. With no extra view or dimensions, width defaults to 42% of length, explicitly assumed, not recognised.
- Choose the closest candidate to the measured-scale tyre diameter from a bounded set of documented rim/tyre pairings: 30648/55982, 15413/56145, 41897/41896, 44771/44772 and 2997/44772. Source links and nominal dimensions are embedded in car-scale-model.js; these are catalogue dimensions and fitting references, not physically measured moulds. A fixed wheel-based layout uses its designated diameter. Report the tyre size difference and warn if over 10%. Wheel and rim pairs are **reference envelopes only**; the larger three-pin rims are not misrepresented as through-axle compatible. No actual wheel placement, axle/hub mount, tyre part quantity, wheel travel or physical clearance is claimed.
- Generate actual original **pinned longitudinal liftarm rails** and transverse crossmembers at available stations near the ends and target axles, with reinforced overlapping five-hole splice beams. Solve the rail length with existing five-to-fifteen-hole liftarm IDs, bound rail width by the proposed tyre inner envelope, and keep a nominal lateral gap of at least half a stud per side. Fail instead of publishing a nominally disconnected base. The wheel/axle guides are not connected to the base. Report stations where the target envelope is narrower/lower than the base; end/cabin shaping, ride height, wheel attachment, bracing/load testing and mechanisms are future work.
- Both existing 3D renderers can display non-pickable teal source profile/plan lines and orange unmounted wheel/rim envelope guides around the actual placed chassis parts; the guide extents participate in camera fitting, not placement validation or the BOM. Toggle them off for the bare base. Top taper follows symmetric overhead slice widths if supplied; otherwise the constant width guide is an assumption. Side contours retain the foreground silhouette, not recognised doors or panels. Large-model export records a separate wheel proposal, target profile, dimensions, exact **chassis-only** placements/quantities and nominal assembly report; photo pixels are excluded. Transfer only those actual pieces to the editor. New side photos reset the previous car's real dimensions; compact mode still supports detailed bodywork.
- Synthetic tests cover all four larger modes, 32 measured length cases, half-stud axle rounding, all supported rail lengths, exact connected chassis part counts, inconsistent and corrected widths, top reversal, guide rendering and exclusion from picking/part counts, UI mode switching, invalid inputs, and compact regression. No real photo reconstruction accuracy, full-size car dimensions, wheel mounting, large-scale cladding, physical model or BrickLink integration has been validated.
