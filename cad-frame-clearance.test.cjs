const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),F=require('./cad-frame-clearance'),A=require('./cad-axial-envelope'),V=require('./gearbox-verification'),P=require('./parts'),S=require('./two-stage-gearbox'),L=require('./ldraw-preview'),{stationaryFixture,boxFaces}=require('./cad-frame-fixture.cjs');
const settings={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
const raw=S.generate(settings).proposals[0].placements,original=JSON.stringify(raw);
for(const id of F.supportedIds){
 const def=P.byId[id],test=F.extract(id,stationaryFixture(id),def);
 assert.equal(test.boreSectionChecks.length,def.kind==='beam'?def.holes:def.kind==='technic-brick'?def.holeXs.length:0);
 assert(test.boreSectionChecks.every(x=>Math.abs(x.sectionSurfaceRadiusStuds-.294236)<.000003));
}
assert.throws(()=>F.extract('32000',{faces:boxFaces([-19,-4,-10],[20,24,10])},P.byId['32000']),/dimensions\/origin/);
assert.throws(()=>F.extract('32000',{faces:boxFaces([-20,-4,-10],[20,24,10])},P.byId['32000']),/does not align/);
assert.throws(()=>F.extract('32000',{faces:new Float32Array(12).fill(NaN)},P.byId['32000']),/Non-finite/);
assert.equal(F.radialDistance([[-1,-1,0],[1,-1,0],[0,1,0]],0,0),0);
assert.equal(F.radialDistance([[1,-1,0],[1,1,0],[1,0,1]],0,0),1);
const moving={id:'input-axle',part:'3708',position:[0,0,0],axis:[0,0,1]},stat={id:'frame',part:'32000'};
const model={slabs:[{min:-.5,max:.5,radius:.3}],radialMax:.3};
const world=pts=>{const box={min:[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...pts.map(p=>p[i])))};return {tris:[{pts,box,index:0}],bounds:box};};
const face=(x,z)=>world([[x,-.1,z],[x,.1,z],[x,0,z+.1]]);
assert.equal(F.compare(moving,stat,model,face(.2,0),[]).status,'possible-surface-envelope-overlap');
assert.equal(F.compare(moving,stat,model,face(.3,0),[]).status,'possible-surface-envelope-contact');
assert.equal(F.compare(moving,stat,model,face(.2,.5),[]).status,'possible-surface-envelope-contact');
assert.equal(F.compare(moving,stat,model,face(.6,0),[]).status,'separated-by-cad-bounds');
assert.equal(F.compare(moving,stat,model,face(.2,.7),[]).status,'separated-by-cad-bounds');
assert.equal(F.compare(moving,stat,model,face(.2,.7),[{id:'input-axle',kind:'shaft',min:0,max:.4}]).status,'possible-surface-envelope-overlap');
const movingMeshes=Object.fromEntries(Object.entries({'10928':[24.86,24.86,20],'3648b':[64.78,64.78,19.25],'3713':[18,18,20],'3708':[239,12,12]}).map(([id,size])=>[id,{faces:boxFaces(size.map(v=>-v/2),size.map(v=>v/2))}]));
Object.assign(movingMeshes,Object.fromEntries(Object.entries(require('./cad-axial-half-bushes.json')).map(([id,b])=>[id,L.parse(b)])));
const station=Object.fromEntries(F.requiredIds(raw).map(id=>[id,stationaryFixture(id)])),meshes={...movingMeshes,...station};
const report=V.analyse(raw,{axialCadRequested:true,axialMeshes:meshes}),x=report.evidence.cadFrame;
assert(x);assert.equal(x.counts.nonMatingChecked,194);assert.equal(x.counts.intendedBearingChecked,6);assert.equal(x.unchecked.length,0);
assert.equal(x.missingStationary.length,0);assert.equal(x.missingMoving.length,0);assert(x.counts.intendedBearingOverlapWarnings>0);
assert.equal(report.checks.find(c=>c.id==='cad-frame').status,'warning');
assert.equal(report.evidence.cadSpacerStudy.schema,'technic-cad-spacer-contact-study-v1');
assert(!report.physicalFitCertified&&!x.buildabilityPromoted);assert.equal(JSON.stringify(raw),original);
const partial={...meshes};delete partial['32000'];delete partial['3713'];
const incomplete=V.analyse(raw,{axialCadRequested:true,axialMeshes:partial}).evidence.cadFrame;
assert(incomplete.unchecked.length>0);assert(incomplete.missingStationary.some(p=>p.id==='32000'));assert(incomplete.missingMoving.includes('3713'));
assert.equal(incomplete.counts.nonMatingChecked+incomplete.counts.nonMatingUnchecked,194);
assert.equal(incomplete.counts.intendedBearingChecked+incomplete.counts.intendedBearingUnchecked,6);
assert.equal(V.analyse(raw).evidence.cadFrame,null);
console.log('PASS v0.50: 16 synthetic source transformations, hole anchors, incorrect dimensions/axis rejection, radial surface distance, contact/overlap and continuous travel, full/partial coverage, integrated independent report.');
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const load=id=>L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')));
 const ids=[...F.supportedIds,...A.loadIds(A.supportedIds)],real={};
 for(const id of new Set(ids))if(fs.existsSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json')))real[id]=load(id);
 for(const id of F.supportedIds){
   const m=F.extract(id,real[id],P.byId[id]);assert(m.boreSectionChecks.every(b=>Math.abs(b.sectionSurfaceRadiusStuds-.294238)<.000002));
 }
 for(const [opts,n] of [[settings,194],[{...settings,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4,maxWidth:16},194],[{...settings,wholeStudFrameOnly:false,targetRatio:15,maxWidth:20},34],[{...settings,axialRangeFilter:false},194]]){
   const r=V.analyse(S.generate(opts).proposals[0].placements,{axialCadRequested:true,axialMeshes:real}),f=r.evidence.cadFrame;
   assert(f);assert.deepEqual(f.counts,{nonMatingChecked:n,nonMatingUnchecked:0,nonMatingOverlapWarnings:0,nonMatingContacts:6,intendedBearingChecked:6,intendedBearingUnchecked:0,intendedBearingOverlapWarnings:6,intendedBearingContacts:0});
   assert(f.bearingPairs.every(p=>Math.abs(p.centralSectionEnvelopeDifferenceStuds-(-.005762))<.000002));
   assert(f.pairs.filter(p=>p.status==='possible-surface-envelope-contact').every(p=>!p.witnessReachesSweptZInterior));
   console.log('PASS actual LDraw '+r.ratio+':1 '+(opts.axialRangeFilter===false?'historical':'current')+': '+n+' non-mating pairs, zero overlap warnings, six face contacts, six bearing-envelope warnings.');
 }
}
