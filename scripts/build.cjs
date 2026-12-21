/* Publish only the browser application, never tests, SQL or repository metadata. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const files = ['index.html', 'parts.js', 'engine.js', 'connections.js', 'connections-ui.js', 'cloud-config.js', 'cloud-ui.js', 'editor-model.js', 'editor-renderer.js', 'editor-ui.js', 'editor.css', 'ldraw-ports.js', 'ldraw-interfaces.js', 'ldraw-clearance.js', 'gear-profile.js', 'gear-calibration.js', 'gear-mesh-section.js', 'gear-physical-calibration.js', 'gear-physical-calibration-ui.js', 'ldraw-preview.js', 'technique-library.js', 'technique-ui.js', 'source-study.js', 'source-study-ui.js', 'step-import.js', 'step-import-ui.js', 'instruction-image.js', 'instruction-crop.js', 'part-suggestions.js', 'premium-manual-library.js', 'recognition-benchmark.js', 'engineering-comparison.js', 'engineering-comparison-ui.js', 'drivetrain-preflight.js', 'drivetrain-preflight-ui.js', 'mechanism-generator.js', 'two-stage-gearbox.js', 'gear-motion.js', 'axial-motion.js', 'axial-motion-ui.js', 'mechanism-generator-ui.js', 'gear-motion-ui.js', 'axial-retention.js', 'axial-range-core.js', 'axial-physical-calibration.js', 'axial-physical-calibration-ui.js', 'assembly-sequence.js', 'assembly-sequence-ui.js', 'bearing-physical-calibration.js', 'bearing-physical-calibration-ui.js', 'gearbox-measurement-evidence.js', 'cad-axial-envelope.js', 'cad-spacer-contact-study.js', 'cad-frame-clearance.js', 'cad-bearing-rotation.js', 'cad-axial-half-bushes.json', 'gearbox-validation-plan.js', 'gearbox-verification.js', 'gearbox-validation-register.js', 'gearbox-validation-dashboard-ui.js', 'gearbox-verification-ui.js', 'gearbox-prototype-pack.js', 'prototype-print-diagrams.js', 'gearbox-prototype-pack-ui.js', 'recognition-benchmark-ui.js', 'ldraw-on-demand.js', 'ldraw-candidate-search.js', 'instruction-annotate-ui.js', 'ldraw-match-ui.js', 'ldraw-candidate-ui.js', 'ldraw-available.json', 'ldraw-palette.json'];
for (const file of files) assert(fs.statSync(path.join(root,file)).isFile(), 'Missing application file: '+file);
fs.rmSync(output,{recursive:true,force:true});
fs.mkdirSync(output,{recursive:true});
for (const file of files) fs.copyFileSync(path.join(root,file),path.join(output,file));
fs.cpSync(path.join(root,'ldraw-licenses'),path.join(output,'ldraw-licenses'),{recursive:true});
console.log('Built static Technic Design Lab:',files.length,'runtime files.');
