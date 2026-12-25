const assert=require('node:assert/strict'),C=require('./connections'),N=require('./car-nine-view-evaluation'),F=require('./scripts/cad-fixed-frame.cjs'),V=require('./car-visual-feedback'),M=require('./editor-model');
const target={schema:'technic-vehicle-target-v1',dimensions:{lengthStuds:30,widthStuds:12,heightStuds:10},frontEnd:'left'};
const p=N.prepare(target,{}),solid={box:{min:[3,1,-3],max:[12,6,3]},radial:null,colour:[0,0,0]};
p.registered=p.frames.map(f=>N.raster([solid],f,true));p.refs=p.frames.map(()=>({basis:'synthetic-only'}));
const ref=F.pack(p),pts=[];for(const x of [3,12])for(const y of [1,6])for(const z of [-3,3])pts.push([x*20,-z*20,y*20]);
const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]],mesh=F.parseObj(pts.map(v=>'v '+v.join(' ')).concat(['g Piece000'],faces.map(f=>'f '+f.map(i=>i+1).join(' '))).join('\n'));
const raw=C.beamCoupon({beam:'32523'}).placements.map(q=>({...q,position:q.position.map((v,i)=>v+[6,3,0][i]),colour_key:'unspecified'})),base={id:'base',frontEnd:'left',ground:0,hullScore:10,placements:M.validate(raw)},parent={...base,id:'parent',hullScore:12};
assert(C.validateAssembly(base.placements).ok);
const extra=M.validate([{id:'extra-beam',part:'32523',position:[6,3,2],axis:[0,0,1],along:[1,0,0]},{id:'extra-pin',part:'2780',position:[7,3,1.5],axis:[0,0,1],along:[1,0,0]}]);
const trial={...parent,id:'revision',parentId:parent.id,hullScore:13,placements:[...parent.placements,...extra]};
assert(C.validateAssembly(trial.placements).ok);
const guide=F.proxyGuide(ref,parent,mesh),state=guide.assess(parent.placements);
assert.deepEqual(state.summary,guide.summary);assert.equal(guide.summary.weightedIoUPercent,100);assert.deepEqual(guide.addition(state,extra).summary,guide.assess(trial.placements).summary);
assert(guide.guidance.every(n=>n===0));assert.equal(guide.basis,'unverified-mesh');
const measured=F.evaluate(ref,parent,mesh);assert.throws(()=>F.chooseRevision(ref,base,parent,measured,[],[]),/Mismatched/);
// Synthetic acceptance records for decision-unit tests ONLY. The production
// pipeline obtains these reports from hash-bound independent worker files.
function evidence(d,score){
 const summary={...measured.actual,valid:true,weightedIoUPercent:score,orthogonalMeanIoUPercent:score,views:measured.actual.views.map(x=>({...x,iouPercent:score,rawIoUPercent:score}))};
 return {...measured,id:d.id,parts:d.placements.length,designHash:F.hash(JSON.stringify(d)),geometryBasis:'leocad-worker-verified',objHash:'synthetic-unit-test',actual:summary,nominal:structuredClone(summary)};
}
const before=evidence(parent,40),after=evidence(trial,43);
assert.equal(F.chooseRevision(ref,base,parent,before,[trial],[after]).preferredId,trial.id);
assert.equal(F.chooseRevision(ref,base,parent,before,[trial],[evidence(trial,40)]).preferredId,parent.id);
assert.equal(F.chooseRevision(ref,base,parent,before,[],[]).preferredId,parent.id);
const low={...trial,hullScore:11};assert.equal(F.chooseRevision(ref,base,parent,before,[low],[evidence(low,43)]).preferredId,parent.id);
const wrong={...trial,parentId:'different'};assert.equal(F.chooseRevision(ref,base,parent,before,[wrong],[evidence(wrong,43)]).preferredId,parent.id);
const shifted={...trial,placements:trial.placements.map(q=>({...q,position:q.position.map((x,i)=>i===0?x+1:x)}))};assert(C.validateAssembly(shifted.placements).ok);assert.equal(F.chooseRevision(ref,base,parent,before,[shifted],[evidence(shifted,43)]).preferredId,parent.id);
const loss=structuredClone(after);loss.actual.views.find(v=>v.weight===1).rawIoUPercent=30;assert.equal(F.chooseRevision(ref,base,parent,before,[trial],[loss]).preferredId,parent.id);
const clipped=structuredClone(after);clipped.actual.valid=false;assert.equal(F.chooseRevision(ref,base,parent,before,[trial],[clipped]).preferredId,parent.id);
const nominal=structuredClone(after);nominal.nominal=before.nominal;assert.equal(F.chooseRevision(ref,base,parent,before,[trial],[nominal]).preferredId,parent.id);
assert.throws(()=>F.chooseRevision(ref,base,parent,before,[trial],[{...after,designHash:'changed'}]),/Mismatched/);
assert.throws(()=>F.chooseRevision(ref,base,parent,before,[trial,trial],[after,after]),/Invalid revision family/);
// Feature acceptance is strictly additional to a successful global gate.
const specHash='synthetic-feature-unit-test',featureSummary=(score,other=score)=>({specHash,regions:[{id:'targeted',status:'measured-outline-region',targetPixels:100,missingPixels:100-score,excessPixels:0,iouPercent:score},{id:'other',status:'measured-outline-region',targetPixels:100,missingPixels:100-other,excessPixels:0,iouPercent:other}]});
const reportWithFeatures=(d,overall,score,other=score)=>({...evidence(d,overall),features:{actual:featureSummary(score,other),nominal:featureSummary(score,other)}}),context={specHash};
const fb=reportWithFeatures(parent,40,30,80),fa=reportWithFeatures(trial,43,35,81);
assert.equal(F.chooseFeatureRevision(ref,base,parent,fb,[trial],[fa],context).preferredId,trial.id);
assert.equal(F.chooseFeatureRevision(ref,base,parent,fb,[trial],[reportWithFeatures(trial,43,35,74)],context).preferredId,parent.id);
assert.equal(F.chooseFeatureRevision(ref,base,parent,fb,[trial],[reportWithFeatures(trial,40,35,81)],context).preferredId,trial.id);
assert.equal(F.chooseFeatureRevision(ref,base,parent,fb,[trial],[reportWithFeatures(trial,39.99,35,81)],context).preferredId,parent.id);
const wrongSpec=structuredClone(fa);wrongSpec.features.actual.specHash='changed';assert.throws(()=>F.chooseFeatureRevision(ref,base,parent,fb,[trial],[wrongSpec],context),/Trial feature reference changed/);
console.log('PASS CAD residual proxy identity, incremental/full projection parity, incumbent-relative actual/nominal/raw-view/chassis/hull gates, no-gain fallback and tamper rejection.');
