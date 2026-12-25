// Independent public-synthetic neutral nine-view rendering. Not a motion or
// physical test; the exact nominal motion review is independently rerun above.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),F=require('./cad-fixed-frame.cjs'),W=require('./leocad-worker.cjs');
const input=process.argv[2],out=process.argv[3];if(!input||!out)throw Error('Supply the synthetic fixture and fresh evidence directory.');
const {reference,designs}=JSON.parse(fs.readFileSync(path.join(input,'motion.json'),'utf8'));
assert(reference.views.every(v=>v.basis===null||v.basis.startsWith('synthetic'))&&designs.length>0&&designs.length<=2);
fs.mkdirSync(out,{recursive:true});
for(const d of designs){
 assert(d.motionEvidence?.status==='nominal-motion-protected-body'&&d.physicalFitCertified===false);
 const dest=path.join(out,d.id);W.run(path.join(input,d.id+'.json'),dest);
 const comparison=F.evaluate(reference,d,F.loadVerified(d,dest));
 assert(comparison.actual.valid&&comparison.nominal.valid&&comparison.actual.scoredViews===9&&comparison.nominal.scoredViews===9);
 assert.equal(comparison.geometryBasis,'leocad-worker-verified');assert.equal(comparison.physicalFitCertified,false);
 fs.writeFileSync(path.join(dest,'fixed-reference-comparison.json'),JSON.stringify(comparison,null,2));
 console.log('Verified independent neutral nine views for '+d.id+': '+comparison.actual.weightedIoUPercent+'%; no moving clearance or physical claim.');
}
