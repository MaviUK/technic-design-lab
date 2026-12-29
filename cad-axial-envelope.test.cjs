const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),
 A=require('./cad-axial-envelope'),C=require('./connections'),S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),L=require('./ldraw-preview'),P=require('./parts');
const settings={wholeStudFrameOnly:true,targetRatio:9,maxRatioErrorPct:0,maxWidth:10,maxDepth:6,maxHeight:12,retainAxles:true,runningClearanceStuds:.05};
const raw=S.generate(settings).proposals[0].placements,original=JSON.stringify(raw);
function box(size){
 const [x,y,z]=size.map(v=>v/2),v=[[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],faces=[];
 for(const [a,b,c,d] of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const t of [[a,b,c],[a,c,d]])faces.push(...t.flatMap(i=>v[i]),0,0,0);
 return {faces:new Float32Array(faces)};
}
const fake={'10928':box([24.86,24.86,20]),'3648b':box([64.78,64.78,19.25]),'3713':box([18,18,20]),'3708':box([239,12,12])};
const m=A.extract('3713',fake['3713']);
assert.equal(m.sourceAxis,'Z');assert.equal(m.slabs.length,20);assert.equal(m.axialMin,-.5);
assert(Math.abs(m.radialMax-Math.hypot(.45,.45))<1e-8);
assert.equal(A.extract('3708',fake['3708']).sourceAxis,'X');
assert.equal(A.extract('3708',fake['3708']).axialMax,5.975);
assert.throws(()=>A.extract('4265c',fake['3713']),/Exact CAD variant/);
assert.throws(()=>A.extract('3713',box([18,18,10])),/dimensions\/origin/);
assert.throws(()=>A.extract('3713',{faces:new Float32Array(12).fill(NaN)}),/Non-finite/);
const coords=[{id:'input-axle',kind:'shaft',min:-.05,max:.05},{id:'stage1-driver',shaftId:'input-axle',kind:'gear-relative',min:-.2,max:.3}];
const r=A.relative(['input-axle','stage1-driver'],['input-axle'],coords);
assert.equal(r.min,-.2);assert.equal(r.max,.3);
const p=(id,position)=>C.place({id,part:'3713',position,axis:[0,0,1]});
const a=p('stage1-driver',[0,0,0]),b=p('axial-input-axle-spacer-1',[0,0,1.25]),c=p('axial-input-axle-spacer-2',[0,0,1.3]),d=p('axial-input-axle-spacer-3',[0,0,1.35]);
assert.equal(A.comparePair(a,b,m,m,coords).status,'possible-envelope-overlap');
assert.equal(A.comparePair(a,c,m,m,coords).status,'possible-envelope-contact');
assert.equal(A.comparePair(a,d,m,m,coords).status,'separated-envelopes');
assert.equal(A.comparePair(a,p('other',[2,0,0]),m,m,coords).status,'radially-separated-envelopes');
// Asymmetric slab geometry: reversal changes physical placement, and
// narrow end slabs cannot inherit the widest radius of the whole model.
const asymmetric={slabs:[{min:-.5,max:0,radius:.2},{min:0,max:.5,radius:.8}],radialMax:.8};
const probe={slabs:[{min:-.1,max:.1,radius:.2}],radialMax:.2};
const x=p('fixed-a',[0,0,0]),y=p('fixed-b',[.8,0,.25]);
assert.equal(A.comparePair(x,y,asymmetric,probe,[]).status,'possible-envelope-overlap');
assert.equal(A.comparePair({...x,axis:[0,0,-1]},y,asymmetric,probe,[]).status,'separated-envelopes');
const empty=A.analyse(raw,{});
assert.equal(empty.counts.checkedPairs,0);assert.equal(empty.counts.uncheckedPairs,171);assert.equal(empty.status,'incomplete-cad-coverage');
const test=A.analyse(raw,fake);
assert.equal(test.counts.checkedPairs,66);assert.equal(test.counts.uncheckedPairs,105);
assert.equal(test.counts.extentChecks,10);assert.equal(test.counts.uncheckedExtentChecks,7);
assert.equal(test.excluded.intendedGearMates,2);assert.equal(test.excluded.axleHostMates,17);
assert(test.counts.overlapWarnings>0,'oversized synthetic envelopes should flag');
assert.deepEqual(test.missing.map(x=>x.id),['4265c']);
assert.equal(JSON.stringify(raw),original);
const reviewed=V.analyse(raw,{axialCadRequested:true,axialMeshes:fake});
assert.equal(reviewed.checks.find(x=>x.id==='cad-axial').status,'warning');
assert.equal(reviewed.checks.find(x=>x.id==='tooth').status,'warning');
assert(!reviewed.physicalFitCertified&&!reviewed.buildabilityPromoted);
assert.equal(V.analyse(raw,{axialCadRequested:true}).checks.find(x=>x.id==='cad-axial').status,'unavailable');
// Bundled official source geometry is exercised in CI without network.
const bushBundles=require('./cad-axial-half-bushes.json'),bushMeshes=Object.fromEntries(Object.entries(bushBundles).map(([id,b])=>[id,L.parse(b)]));
assert.deepEqual(A.sourceIds('4265c'),['32123a','32123b']);
assert.deepEqual(A.loadIds(['4265c','3708','4265c']),['32123a','32123b','3708']);
for(const id of ['32123a','32123b']){
 assert.equal(bushBundles[id].root,'parts/'+id+'.dat');
 assert.match(bushBundles[id].files[bushBundles[id].root],/BrickLink 4265c/);
 const m=A.extract(id,bushMeshes[id]);assert.equal(m.sourceAxis,'Z');assert.equal(m.axialMax,.25);
 assert(m.archiveSha256.length===64);assert.equal(m.release,'official-download-2026-12-21');
}
const half=A.extractPart('4265c',bushMeshes);
assert.equal(half.sourceVariants.length,2);assert.equal(half.slabs.length,10);
assert(half.radialMax>.449&&half.radialMax<.451);
for(let i=0;i<half.slabs.length;i++)assert.equal(half.slabs[i].radius,Math.max(...half.sourceVariants.map(v=>v.slabs[i].radius)));
assert.throws(()=>A.extractPart('4265c',{'32123a':bushMeshes['32123a']}),/32123b/);
assert.throws(()=>A.extractPart('4265c',{'32123a':bushMeshes['32123a'],'32123b':fake['3713']}),/32123b/);
const incomplete=A.analyse(raw,{...fake,'32123a':bushMeshes['32123a']});
assert.equal(incomplete.counts.uncheckedPairs,105);assert.match(incomplete.missing[0].reason,/32123b/);
const complete=A.analyse(raw,{...fake,...bushMeshes});
assert.equal(complete.counts.checkedPairs,171);assert.equal(complete.counts.uncheckedPairs,0);
assert.equal(complete.counts.extentChecks,17);assert.equal(complete.counts.uncheckedExtentChecks,0);
assert.equal(complete.missing.length,0);
// The 16L and dedicated 32L stock shafts are native-mapped but this
// legacy axial-envelope tool has no validated slab references for them.
// Dedicated 32L placement/source/rotation checks are separate.
const nominalAxles=P.catalog.filter(p=>p.kind==='axle'&&p.geometryStatus==='nominal');
const axleDefs=nominalAxles.filter(p=>A.supportedIds.includes(p.id));
assert.deepEqual(nominalAxles.filter(p=>!A.supportedIds.includes(p.id)).map(p=>p.id).sort(),['50450','50451']);
assert.deepEqual(A.sourceIds('50450'),[]);assert.throws(()=>A.extract('50450',box([639,12,12])),/Exact CAD variant/);
assert.deepEqual(A.sourceIds('50451'),[]);
assert.throws(()=>A.extract('50451',box([319,12,12])),/Exact CAD variant/);
assert.equal(axleDefs.length,11);
for(const p of axleDefs){
 assert(A.supportedIds.includes(p.id));
 const m=A.extract(p.id,box([20*p.length-1,12,12]));
 assert.equal(m.sourceAxis,'X');assert.equal(m.axialMax,p.length/2-.025);
 assert.throws(()=>A.extract(p.id,box([12,12,20*p.length-1])),/dimensions\/origin/);
}
console.log('PASS v0.48: official half-bush source bundles and union, both variants required, complete coverage with synthetic other parts, 11 axle mappings.');
console.log('PASS v0.47: clipped CAD slabs, validated source axes/dimensions, shared-shaft cancellation, gap/contact/overlap, axis reversal, partial and missing geometry, independent review.');
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const load=id=>L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')));
 for(const p of axleDefs){
   const m=A.extract(p.id,load(p.id));
   assert.equal(m.axialMax,p.length/2-.025);assert.equal(m.sourceAxis,'X');
 }
 const allMeshes={...bushMeshes,...Object.fromEntries([...new Set(['10928','3648b','4019','3649','3713',...axleDefs.map(p=>p.id)])].map(id=>[id,load(id)]))};
 for(const [opts,overlap,contacts] of [[settings,0,4],[{...settings,wholeStudFrameOnly:false,connectedFrameOnly:true,targetRatio:4,maxWidth:16},0,8],
   [{...settings,wholeStudFrameOnly:false,targetRatio:15,maxWidth:20},0,6],[{...settings,axialRangeFilter:false},1,4]]){
   const p=S.generate(opts).proposals[0],r=V.analyse(p.placements,{axialCadRequested:true,axialMeshes:allMeshes}),x=r.evidence.cadAxialEnvelopes;
   assert.equal(r.checks.find(c=>c.id==='cad-axial').status,overlap?'warning':'limited');
   assert.deepEqual(x.counts,{checkedPairs:171,uncheckedPairs:0,overlapWarnings:overlap,possibleContacts:contacts,extentChecks:17,uncheckedExtentChecks:0,extentOverhangWarnings:0});
   assert.equal(x.missing.length,0);assert.equal(x.status,overlap?'possible-cad-envelope-warning':'possible-cad-envelope-contact');assert(!r.physicalFitCertified&&!r.buildabilityPromoted);
   console.log('PASS actual LDraw '+r.ratio+':1 ('+(opts.axialRangeFilter===false?'historical layout':'current layout')+'): '+overlap+' overlap warnings, '+contacts+' contacts, all 171 pairs and 17 extents checked.');
 }
 console.log('PASS all eleven real LDraw axle bundles (2L–12L), including the notched 2L model.');
}
