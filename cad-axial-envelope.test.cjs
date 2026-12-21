const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),
 A=require('./cad-axial-envelope'),C=require('./connections'),S=require('./two-stage-gearbox'),V=require('./gearbox-verification'),L=require('./ldraw-preview');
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
console.log('PASS v0.47: clipped CAD slabs, validated source axes/dimensions, shared-shaft cancellation, gap/contact/overlap, axis reversal, partial and missing geometry, independent review.');
if(process.env.LDRAW_GEAR_BUNDLE_DIR){
 const meshes=Object.fromEntries(Object.keys(fake).map(id=>[id,L.parse(JSON.parse(fs.readFileSync(path.join(process.env.LDRAW_GEAR_BUNDLE_DIR,id+'.json'),'utf8')))]));
 const r=V.analyse(raw,{axialCadRequested:true,axialMeshes:meshes}),x=r.evidence.cadAxialEnvelopes;
 assert.equal(r.checks.find(c=>c.id==='cad-axial').status,'limited');
 assert.deepEqual(x.counts,{checkedPairs:66,uncheckedPairs:105,overlapWarnings:0,possibleContacts:0,extentChecks:10,uncheckedExtentChecks:7,extentOverhangWarnings:0});
 assert.equal(r.evidence.motion.sampledToothInterference.totalOverlapFrames,35);
 console.log('PASS actual LDraw 9:1: 66 pairs screened, 105 unchecked; 10 extent checks, 7 unchecked; no envelope overlaps/contacts or extent overhang in checked subset; exact half-bush missing.');
}
