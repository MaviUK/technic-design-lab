# Technic Design Lab — v0.10 preview (LDraw source-derived hole hints)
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

## 3D builder
- Dependency-free WebGL viewport (with software 3D Canvas fallback) with original approximate geometry for 42 placeable parts: liftarms, axles, pins, bushes, gears, frames, wheels, tyres, shocks and steering previews. Orbit, pan (Shift-drag or two fingers), pinch/scroll zoom, fit and front/side/top views.
- Add, select, duplicate, remove, translate in 0.5-stud increments, rotate 90° by world axis and undo/redo. Snap to a specific hole or shaft, matching nominal gear pitch or a supported rim/tyre pair; host-to-host snap stacks holes without claiming a physical connection. Supports up to 250 pieces.
- Recorded part-specific colours from Supabase, per-colour BOM and exact-colour inventory comparison. Save/reopen as a private 3D assembly (save creates a copy), export JSON and CSV. Sign-out clears the editor's working assembly and its history.
- Geometry is nominal, simplified and not mould-accurate. Of the 42 placeable models, 40 have nominal connection models; the steering rack and steering link are visual-only, and will not pass connection validation. The legacy generic gear ID 3648 is retained for the pitch planner, with canonical 3648b used for the 24T 3D model. Parallel spur gear pitch and supported 55982 rim / 30648 or 89201 tyre fits can be checked; tooth phase, rack motion, shock compression, exact mould collision and real-world stability are not simulated. The original engineering planners still work. Three unsaved examples are provided: pin joint, 3:1 gear reduction and rolling frame. The software renderer uses a per-pixel depth buffer; large assemblies may be slower than WebGL.

## Tests
`node test.cjs && node connections.test.cjs && node editor-model.test.cjs && node editor-mechanics.test.cjs && node editor-renderer.test.cjs && node ldraw-preview.test.cjs && node ldraw-ports.test.cjs && node ldraw-editor.test.cjs && node editor-dom.test.cjs && node cloud-dom.test.cjs` exercises the calculation engine and cloud UI with simulated SDK/DOM fixtures. A full browser integration test is also available as `node cloud-ui.test.cjs` after installing Playwright and its Chromium browser (or setting CHROMIUM_PATH). The database's atomic saves, invalid-BOM rollback, cross-account isolation and permissions were separately checked using rolled-back SQL transactions. Live v0.3 signup and email confirmation were verified; its private save paths passed rollback-only database tests.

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
