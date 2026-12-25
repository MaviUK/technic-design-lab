const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const API=require('./gear-physical-calibration.js'),T=require('./gear-profile.js'),P=require('./parts.js'),L=require('./ldraw-preview.js');
// Original synthetic prism, independent of any actual LDraw asset.
function prism(poly,halfHeight=10){
 const faces=[],tri=(a,b,c)=>faces.push(...a,...b,...c,0,0,0);
 for(let i=0;i<poly.length;i++){
   const [x,y]=poly[i].map(v=>v*20),[X,Y]=poly[(i+1)%poly.length].map(v=>v*20);
   const a=[x,y,-halfHeight],b=[X,Y,-halfHeight],c=[X,Y,halfHeight],d=[x,y,halfHeight];
   tri(a,b,c);tri(a,c,d);
 }
 const size=[0,1].map(k=>(Math.max(...poly.map(p=>p[k]))-Math.min(...poly.map(p=>p[k])))*20);
 return {faces:new Float32Array(faces),center:[0,0,0],size:[...size,2*halfHeight]};
}
const refs=Object.fromEntries(API.ids.map(id=>[id,API.cadReference(id,prism(T.polygon(P.byId[id])))]));
for(const id of API.ids){
 const r=refs[id];assert.equal(r.partId,id);assert.equal(r.release,'2026-11');
 assert.equal(r.dimensionsMm.overallWidth,8);assert.equal(r.dimensionsMm.tipFaceWidth,8);
 assert(r.dimensionsMm.tipDiameter>r.dimensionsMm.rootDiameter);
 assert(r.unitSource.includes('ldraw.org'));assert(r.provenance.includes('not a manufactured'));
}
let input=API.blank(),report=API.createReport(input,refs);
assert.equal(report.physicalVerification,'not-independently-verified');
assert.equal(report.physicalFitCertified,false);assert.equal(report.buildabilityPromoted,false);
assert.equal(report.readyForPublicLearning,false);
assert.equal(report.rig.observationStatus,'not-tested');
for(const p of report.parts)for(const m of API.metrics){
 assert.equal(p.dimensions[m.key].count,0);assert.equal(p.dimensions[m.key].statistics,null);
 assert.equal(p.dimensions[m.key].comparisonStatus,'no-comparison');
}
const target=refs['10928'].dimensionsMm.tipDiameter;
input.gears['10928'].readings.tipDiameter=[target-.01,target,target+.01];
report=API.createReport(input,refs);
assert.equal(report.parts[0].dimensions.tipDiameter.comparisonStatus,'no-comparison');
input.instrument={calliper:'Synthetic instrument',mmResolution:.01,zeroed:true,
 angularInstrument:'Synthetic angular scale',angleResolution:.5,angleZeroed:true};
input.gears['10928'].specimen='synthetic-A';
input.gears['3648b'].specimen='synthetic-B';
input.rig.setupChecked=true;input.rig.rotation='binding';
input.rig.centerDistance=[15.99,16,16.01];input.rig.backlashDegrees=[0,.5,1];
report=API.createReport(input,refs);
let row=report.parts[0].dimensions.tipDiameter;
assert.equal(row.statistics.mean,target);
assert.equal(row.differenceMm,0);
assert.equal(row.statistics.range,.02);
assert.equal(row.statistics.sampleStdDev,.01);
assert.equal(row.comparisonStatus,'reference-inside-expanded-observed-range');
assert.equal(row.statistics.repeatability,'spread-within-two-resolution-increments');
assert.equal(report.rig.centerDistance.referenceKind,'nominal-two-stud-pitch-centre-spacing');
assert.equal(report.rig.centerDistance.comparisonStatus,'reference-inside-expanded-observed-range');
assert.equal(report.rig.backlash.statistics.mean,.5);
assert.equal(report.rig.backlash.reference,null);
assert.equal(report.rig.backlash.comparisonStatus,'no-cad-backlash-reference');
assert.equal(report.rig.observationStatus,'user-reported-not-independently-verified');
assert.equal(report.rig.observation,'binding');
input.gears['10928'].readings.tipDiameter=[target+.1,target+.2,target+.3];
row=API.createReport(input,refs).parts[0].dimensions.tipDiameter;
assert.equal(row.differenceMm,.2);
assert.equal(row.comparisonStatus,'reference-outside-expanded-observed-range');
assert.equal(row.statistics.repeatability,'spread-exceeds-two-resolution-increments');
input.gears['10928'].readings.rootDiameter=[20,20,20];
report=API.createReport(input,refs);
assert.equal(report.parts[0].warnings.length,1);
assert.equal(report.parts[0].dimensions.tipDiameter.comparisonStatus,'no-comparison');
input.gears['10928'].readings.rootDiameter=[null,null,null];
input.gears['10928'].readings.tipDiameter=[target,null,target+.1];
assert.equal(API.createReport(input,refs).parts[0].dimensions.tipDiameter.status,'incomplete-readings');
assert.equal(API.createReport(input,refs).parts[0].dimensions.tipDiameter.statistics,null);
const imported=API.importWorksheet({...report,input,physicalFitCertified:true,readyForPublicLearning:true});
assert.deepEqual(imported,input);
assert.equal(API.createReport(imported).physicalFitCertified,false);
assert.equal(API.createReport(imported).parts[0].dimensions.tipDiameter.referenceMm,null);
const legacy={...input,gears:{'10928':input.gears['10928'],'3648b':input.gears['3648b']}};
const migrated=API.importWorksheet({schema:'technic-physical-gear-calibration-v1',input:legacy,physicalFitCertified:true});
assert.deepEqual(migrated.gears['10928'],input.gears['10928']);
assert.deepEqual(migrated.gears['4019'],API.blank().gears['4019']);
assert.deepEqual(migrated.gears['3649'],API.blank().gears['3649']);
assert.throws(()=>API.importWorksheet({schema:'technic-physical-gear-calibration-v1',input:{...legacy,gears:{}}}),/missing original/);
assert.equal(API.createReport(migrated,refs).rig.setupAndSpecimensRecorded,true,'new optional gears must not block the original 8T/24T rig');
assert.throws(()=>API.importWorksheet({schema:'bad',input}),/Unsupported/);
assert.throws(()=>API.validate({...input,measurementDate:'2026-02-30'}),/valid measurement date/);
assert.equal(API.validate({...input,measurementDate:'2026-12-21'}).measurementDate,'2026-12-21');
assert.throws(()=>API.validate({...input,instrument:{...input.instrument,mmResolution:-1}}),/out of range/);
assert.throws(()=>API.validate({...input,rig:{...input.rig,backlashDegrees:[-1,0,0]}}),/out of range/);
assert.throws(()=>API.validate({...input,rig:{...input.rig,centerDistance:[1,2]}}),/three reading slots/);
assert.throws(()=>API.validate({...input,instrument:{...input.instrument,zeroed:'true'}}),/true or false/);
assert.throws(()=>API.validate({...input,rig:{...input.rig,rotation:'certified'}}),/Invalid rotation/);
assert.throws(()=>API.cadReference('unknown',prism(T.polygon(P.byId['10928']))),/Unsupported/);
console.log('PASS physical measurement worksheet: blank defaults, CAD units and mesh dimensions, three reading statistics, descriptive differences, setup gates, invalid input, safe re-import and no fit certification.');
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const real=API.ids.map(id=>API.cadReference(id,L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')))));
 assert.deepEqual(real.map(r=>r.triangles),[544,1288,2568,5440]);
 assert.deepEqual(real[0].dimensionsMm,{tipDiameter:9.957647,rootDiameter:5.884816,overallWidth:8,tipFaceWidth:3.8});
 assert.deepEqual(real[1].dimensionsMm,{tipDiameter:17.328684,rootDiameter:13.57047,overallWidth:8,tipFaceWidth:3.8});
 assert.deepEqual(real[2].dimensionsMm,{tipDiameter:25.915947,rootDiameter:21.590804,overallWidth:7.7,tipFaceWidth:3.8});
 assert.deepEqual(real[3].dimensionsMm,{tipDiameter:41.881608,rootDiameter:37.522727,overallWidth:8,tipFaceWidth:3.8});
 console.log('PASS actual LDraw 2026-11 CAD reference dimension extraction (not measured physical parts).');
}
