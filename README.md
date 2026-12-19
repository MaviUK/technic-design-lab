# Technic Design Lab — v0.4 (3D builder + Supabase)
An independent experimental design engine for custom mechanical brick builds, with an eventual goal of producing original photo-to-Technic models.

## Run
Serve this directory over HTTP, for example `python3 -m http.server 3000` and visit `http://localhost:3000`. The engineering tools also work offline, but the cloud catalogue and private accounts require internet access. The browser SDK is pinned to Supabase JS 2.120.1.
 
The configured project uses a public **publishable** key, not a service-role key. Supabase Row Level Security protects each user's inventory, design records and parts lists. The source catalogue and colour/element records are readable by guests and read-only for clients. Never add a secret/service-role key to frontend files.

When hosting, set the actual HTTPS host as the Supabase Authentication Site URL and add its exact redirect URL to the allowed redirect list before testing signup/confirmation. Email confirmation is still controlled by Supabase settings. Production: https://papaya-otter-4fdc06.netlify.app/ (configured authentication site and exact redirect).

## Cloud integration
- Search 2,370 source-matched parts, plus one legacy engineering ID, from a January 2026 Rebrickable snapshot; browse categories and recorded colour combinations.
- 275 colour definitions and 9,922 recorded LEGO element IDs (6,895 distinct part-colour combinations). Some parts have no recorded elements in the source; colour availability is incomplete.
- Email/password sign-in, signup and sign-out. Personal quantities and notes stored by part and colour, with a distinct unspecified-colour option.
- Save/open/download/delete private gear trains, chassis briefs and connection assemblies. The database creates the saved design and BOM atomically using the caller's access rights. Saved results default to concept-only; there are no generated physical building steps yet.
- The original 28-part engineering engine remains the authoritative limited nominal calculation set. Catalogue descriptions and nominal geometry metadata are not physically verified. Generic gear ID 3648 is retained for compatibility and labelled as an alias rather than a canonical source match.

Database migrations under `supabase/migrations/` match the migrations already applied to the configured project. Do not reapply them manually against that live project. The bulk catalogue data is already loaded in Supabase; it is not duplicated in the repository. Attribution: Rebrickable CSV snapshot mirrored by [CanardConfit/lego-inventory-tool](https://github.com/CanardConfit/lego-inventory-tool/tree/main/data/rebrickable), committed January 23, 2026.

## 3D builder
- Dependency-free WebGL viewport (with software 3D Canvas fallback) with original approximate geometry for the 23 nominal liftarms, axles, pins and bush. Orbit, pan (Shift-drag or two fingers), pinch/scroll zoom, fit and front/side/top views.
- Add, select, duplicate, remove, translate in 0.5-stud increments, rotate 90° by world axis and undo/redo. Snap to a specific hole or shaft; host-to-host snap stacks holes without claiming a physical connection. Supports up to 250 pieces.
- Recorded part-specific colours from Supabase, per-colour BOM and exact-colour inventory comparison. Save/reopen as a private 3D assembly (save creates a copy), export JSON and CSV. Sign-out clears the editor's working assembly and its history.
- Geometry is nominal, simplified and not mould-accurate. The 2,370-part catalogue is searchable, but only 23 parts are placeable today. Gears, frames, other catalogue parts, materials, dynamic motion, mould collision and real-world stability are not supported yet. The original engineering planners still work. The initial example is a four-part beam coupon and is not saved automatically. The software renderer depth-sorts faces and may show artefacts at intersecting geometry or slow down on large assemblies.

## Tests
`node test.cjs && node connections.test.cjs && node editor-model.test.cjs && node editor-renderer.test.cjs && node editor-dom.test.cjs && node cloud-dom.test.cjs` exercises the calculation engine and cloud UI with simulated SDK/DOM fixtures. A full browser integration test is also available as `node cloud-ui.test.cjs` after installing Playwright and its Chromium browser (or setting CHROMIUM_PATH). The database's atomic saves, invalid-BOM rollback, cross-account isolation and permissions were separately checked using rolled-back SQL transactions. Live v0.3 signup and email confirmation were verified; its private save paths passed rollback-only database tests.

## Implemented
- 28 sourced part IDs: four spur gears, eight round-hole straight liftarms, one mixed round/cross liftarm, one frame, two pins, eleven axles and one bush.
- 23 parts have nominal connection models; gears are pitch-only and the frame is reference-only.
- Gear-train planner, chassis dimension planner, and interactive connection lab.
- Connection validation: aligned coaxial ports, whole-bore seating, pin compatibility, round-bore free rotation vs cross-bore keyed axle, overlapping nominal occupied cells, overlapping shaft envelopes, port occupancy, disconnected groups.
- Two original example assembly generators (two-beam pin coupon, round bearing + keyed arm + bush coupon), exact placed-part BOM and JSON output.
- Existing gear ratio and chassis geometry tests plus 17 connection regression tests.

## Coordinate contract
All positions are in studs (nominal 8 mm / 20 LDU). Coordinates may be integer or half-stud multiples. `id` is a unique instance ID, `part` is the catalogue ID, `position` is the centre of the first beam hole or centre of the shaft/bush. `axis` is the signed cardinal direction of the hole/shaft; `along` is the perpendicular beam length direction (default X). Port indices start at 0. For 60483 the local first port is round and second cross; reverse the length axis to orient the part the other way. A beam occupies one nominal cubic cell per hole. A shaft uses a conservative axis-aligned envelope; all permitted orientations are 90° grid orientations. Cross-profile orientation is only considered in this orthogonal domain.

Validation is intentionally limited: **nominal connection compatibility is not a real-world build certification**. No exact mould geometry, dynamic collisions, gear/body mating, friction torque, retention, axial clearance, stress, physical assembly sequencing, colour mapping or LDraw files yet. Conservative envelopes may reject some legal near-clearance designs. Pin joints need not be rigid; connectivity is not structural stability. Axles can project beyond their hosts, and a passing axle example does not prove it is retained.

## Development gates
1. Done in part: sourced catalogue and nominal connection primitives. Extend to precise LDraw geometry and richer port types.
2. Next: original physically testable gear module with bearings and bushes; validate actual geometry, gear mesh and movement, and export an LDraw file and BOM.
3. Validate a modular rolling chassis, then add steering, rear differential, suspension and powertrain one at a time.
4. Add photo intake and multi-view dimensional estimation. Fit validated chassis modules before generating exterior panels.
5. Add physical verification, generated instructions and BrickLink wanted lists; host the existing account-enabled service and test email confirmation.

## References
Part-level source URLs are recorded in `parts.js`.
- LDraw nominal dimensions: https://library.ldraw.org/documentation/ldraw-file-format/ldraw-file-format-specification
- Gear spacing: https://www.cailliau.org/en/Alphabetical/L/Lego/Gears/Dimensions/
- Axle IDs: https://brickarchitect.com/parts/category-12?partstyle=0&retired=1
- Related academic work: https://arxiv.org/abs/2007.02245

No third-party geometry assets are included. LEGO and Technic are trademarks of the LEGO Group. This independent project is not sponsored or endorsed by LEGO.
