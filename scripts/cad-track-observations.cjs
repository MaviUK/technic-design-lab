/* Original exact-track expansion; derive compact immutable observations
 * from the same official source hard-stop checker as the incumbent.
 * Neither nominal nor finite source evidence asserts physical running fit. */
const fs=require('node:fs'),assert=require('node:assert/strict'),D=require('../car-direct-rear-axle'),R=require('../car-direct-axle-review'),check=require('./cad-direct-axle-hard-stops.cjs');
const [folder,w,t,out]=process.argv.slice(2),report=check.run(folder,+w,+t,out),a=D.assess(report.fixture),rows=[];
for(const c of report.cases){
 const q=a.alternatives.find(x=>x.id===c.candidate),poses=c.poses;
 const row={fixture:report.fixture,id:c.candidate,lane:c.lane,records:c.records,mates:c.nominalMates,pinionRetained:c.retainedPinion,nominalNeutralGapLdu:c.nominalNeutralGapLdu,wheelAxialFloatGuardLdu:c.wheelAxialFloatGuardLdu,sourceGroundLdu:poses.map(p=>p.minimumActualStaticGroundMarginLdu),nonMating:poses.map(p=>p.nonMating),boundaryCount:poses.map(p=>p.boundaryPairs.length),wheelStopGapLdu:poses.map(p=>p.wheelStopProofs.map(x=>x.gapLdu)),wheelStopProofs:poses[0].wheelStopProofs.map(x=>({pair:x.pair,sourceTriangleCorridorLdu:x.sourceTriangleCorridorLdu,profileCorridorLdu:x.profileCorridorLdu,sourceOriginOffsetLdu:x.sourceOriginOffsetLdu,sourceRadialUpperBoundLdu:x.sourceRadialUpperBoundLdu,sourceCorridorRadiusLdu:x.sourceCorridorRadiusLdu})),finiteClear:poses.every(p=>p.nonMating.length===0&&p.wheelStopProofs.length===4&&p.wheelStopProofs.every(q=>!q.intrusion)&&p.minimumActualStaticGroundMarginLdu>=.5),recordKey:R.recordKey(q)};
 const proof=R.match(q,row);assert(proof.valid);assert.equal(proof.finiteClear,row.finiteClear);rows.push(row);
}
fs.writeFileSync(out+'/track-observations.json',JSON.stringify(rows,null,2)+'\n');
for(const row of rows)console.log('TRACK_OBSERVATION '+JSON.stringify(row));
console.log('TRACK_SUMMARY '+JSON.stringify({fixture:report.fixture,nominal:a.candidates,observed:rows.length,finiteClear:rows.filter(x=>x.finiteClear).length,physicalFitCertified:false}));
