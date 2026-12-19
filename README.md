# Technic Design Lab — v0.2
An independent experimental design engine for custom mechanical brick builds, with an eventual goal of producing original photo-to-Technic models.

## Run
Open `index.html` with the companion JS files in the same directory. No API key, external assets, network, account or package installation required.
Run `node test.cjs && node connections.test.cjs`.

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
5. Add physical verification, instructions, BrickLink wanted lists, and later a hosted service with project accounts.

## References
Part-level source URLs are recorded in `parts.js`.
- LDraw nominal dimensions: https://library.ldraw.org/documentation/ldraw-file-format/ldraw-file-format-specification
- Gear spacing: https://www.cailliau.org/en/Alphabetical/L/Lego/Gears/Dimensions/
- Axle IDs: https://brickarchitect.com/parts/category-12?partstyle=0&retired=1
- Related academic work: https://arxiv.org/abs/2007.02245

No third-party geometry assets are included. LEGO and Technic are trademarks of the LEGO Group. This independent project is not sponsored or endorsed by LEGO.
