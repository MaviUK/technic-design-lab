# Technic Design Lab — phase 1
An independent experimental design engine for custom mechanical brick builds, with an eventual goal of producing original photo-to-Technic models.

## Run
Open `index.html` in a browser (keep `engine.js` alongside it), or use the standalone HTML in the release. No API key, network, account or package installation required.
Run the automated engine tests with `node test.cjs`.

## What v0.1 actually computes
- Seven starter design IDs, including four spur gears with implemented mesh rules.
- Enumerated one- to four-stage compound gear trains using exact whole-hole pitch distances. Ratio convention: input angular speed / magnitude of output angular speed. The result ranks within-tolerance candidates by gear count, then ratio error, then span.
- Per-stage schematic, mathematical validation, and BOM of gears only; candidate output JSON and gear CSV.
- 1:8, 1:10 and 1:16 chassis dimensional briefs based on manual real-world dimensions, with equal overhang assumption and 8 mm quantisation.

These are **engineering candidates**, not buildable assemblies: no bearing alignment, axle length, gear width, hub/axle clearances, structural strength, gear-phase validation, colour availability, LDraw geometry, or instruction sequencing. Compound gears are assumed to share an axle in different planes; that assumption needs actual assembly verification.

## Development gates
1. Enrich parts with LDraw geometry, pin and axle ports, connector type, local coordinate frames, orientation and legal mates; add source/licence metadata.
2. Build an original physically testable two-gears-and-axles module with beams and bushes. Validate static collisions, port alignment, supported axles, rotational motion and assembly order. Produce an actual BOM and LDraw file.
3. Validate a modular rolling chassis, then add steering, rear differential, suspension and powertrain one at a time. Use physically tested originals or properly licensed components.
4. Add photo intake and multi-view vehicle dimensional estimation (user confirms scale, wheelbase and track). Fit the validated chassis modules before generating exterior panels.
5. Add physical prototype verification, instructions, full BrickLink wanted list, and later a hosted site with project accounts.

## References
- Gear spacing and pitch diameters: https://www.cailliau.org/en/Alphabetical/L/Lego/Gears/Dimensions/
- Gear IDs: https://brickarchitect.com/files/LEGO_BRICK_LABELS-v33-CONTACT_SHEET.pdf
- Beam and frame part IDs: https://www.bricklink.com/catalogItemInv.asp?S=8053-1&viewID=Y
- Related computational research: https://arxiv.org/abs/2007.02245

No LEGO or third-party geometry assets are included. LEGO and Technic are trademarks of the LEGO Group. This independent project is not sponsored or endorsed by LEGO.
