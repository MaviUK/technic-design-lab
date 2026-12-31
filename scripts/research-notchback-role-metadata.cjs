'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),H=require('../car-access-sha256');
const read=p=>JSON.parse(fs.readFileSync(p));
const [f,r]=process.argv.slice(2),j=read(f),o=j.incumbent,report=read(r),hash=x=>H.hash(JSON.stringify(x));
A.equal(hash({target:j.target,source:j.source}),'0bef4af8fd48825dd9e4e636eca6395bb9c54c47319943a2cfaf91c1998533f8');A.equal(hash(o.placements),'3c7964f0af05e46ff1c4398b6cdc81d31abc5a876d6fcb3376402cf42d370ca6');
A.equal(report.sourceIdentity,hash({target:j.target,source:j.source}));A.equal(report.originalPlacementHash,hash(o.placements));
const roles=['glass','side-window','rear-window','windscreen','headlight','rear-lamp','grille','front-bumper','rear-bumper'],manifest={dimensions:o.dimensions,mount:{groundPlaneStuds:o.mount.groundPlaneStuds},targetDimensions:j.target.dimensions,frontEnd:o.source.frontEnd,appearance:Object.fromEntries(Object.entries({...o.featureBodywork?.appearance,...o.fascia?.appearance,...o.cabinGlazing?.appearance,...o.endGlazing?.appearance}).filter(([id,r])=>roles.includes(r))),placementHash:hash(o.placements),sourceIdentity:hash({target:j.target,source:j.source})};
console.log('NOTCHBACK_EXACT_ROLE_METADATA '+JSON.stringify(manifest));
for(const row of report.rows)console.log('NOTCHBACK_EXACT_ROLE_LOSS '+JSON.stringify({name:row.name,hash:row.hash,rows:row.roleSweep.flatMap(v=>v.details.filter(r=>r.lost||r.gained||r.ambiguousAfter>r.ambiguousBefore).map(r=>({view:v.id,...r}))),sourceRoles:row.sourceRoles}));
