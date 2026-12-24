const assert=require('node:assert/strict'),V=require('./car-vehicle-target'),Core=require('./car-photo-model'),P=require('./car-packaging'),S=require('./car-part-selection'),B=require('./car-coordinated-body'),N=require('./car-nine-view-evaluation'),F=require('./car-visual-feedback'),O=require('./car-design-optimiser'),M=require('./editor-model');
const small=new Uint8Array(9*9);
for(let y=1;y<8;y++)for(let x=1;x<8;x++)if(!(x>=3&&x<=5&&y>=3&&y<=5)&&!(x===6&&y>=6))small[y*9+x]=1;
const recovered=F.recover(small,9,9);assert.equal(recovered.mask[4*9+4],1);assert.equal(recovered.mask[8*9+6],0);assert.equal(small[4*9+4],0);assert(recovered.repairPercent>0);
const valid={valid:true,weightedIoUPercent:20,orthogonalMeanIoUPercent:20,views:[{id:'left',weight:1,iouPercent:20},{id:'oblique',weight:.5,iouPercent:20}]};
assert(F.decision(valid,{...valid,weightedIoUPercent:22,orthogonalMeanIoUPercent:22,views:[{...valid.views[0],iouPercent:22},{...valid.views[1],iouPercent:22}]}).ok);
assert(!F.decision(valid,{...valid,weightedIoUPercent:25,views:[{...valid.views[0],iouPercent:19},{...valid.views[1],iouPercent:31}]}).ok);
assert(!F.decision(valid,{...valid,valid:false,weightedIoUPercent:99}).ok);
assert(!F.decision(valid,valid).ok);
const L=30,W=12,h=12,axles=[7,23],radius=3,tyreWidth=2;
const plan={schema:'technic-car-scale-plan-v1',source:{frontEnd:'left',topView:{view:'top'}},dimensions:{lengthStuds:L,overallWidthStuds:W,heightStuds:h,axlesStuds:axles.slice(),trackStuds:10},wheelProposal:{radiusStuds:radius,widthStuds:tyreWidth,centres:axles.flatMap(x=>[-5,5].map(z=>[x,radius,z]))},target:{stations:Array.from({length:L+1},(_,x)=>({x,top:h,bottom:Math.min(2,...axles.map(a=>Math.abs(x-a)<=radius?radius-Math.sqrt(radius**2-(x-a)**2):Infinity)),planWidth:W}))}};
function image(w,h,hit){const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(hit(x,y)?[80,100,125,255]:[255,255,255,255],(y*w+x)*4);return {width:w,height:h,data};}
const side=image(320,140,(x,y)=>x>=10&&x<=310&&y>=10&&y<=120||[80,240].some(cx=>(x-cx)**2+(y-100)**2<=30**2)),
 end=image(144,140,(x,y)=>{const Y=(130-y)/10,Z=Math.abs((x-72)/10);return Y>=0&&Y<=12&&Z<=6&&(Y>=2||Z>=4);}),top=image(320,144,(x,y)=>x>=10&&x<=310&&y>=12&&y<=132);
const p=Core.analyse(side),e=Core.analyse(end,{view:'front'}),t=Core.analyse(top,{view:'top'}),target=V.reconstruct(plan,{primaryEnd:e}),pack=P.generate(target,plan),body=B.generate(pack,S.generate(pack));
const source={side:{profile:p,basis:'imported-sheet'},front:{profile:e,basis:'imported-sheet'},top:{profile:t,basis:'imported-sheet'},review:{profiles:{otherSide:p,otherEnd:e},evidence:{selection:{side:2,front:0,top:8,otherSide:6,otherEnd:4,otherSideDirection:'right'},views:N.poses.map(p=>({role:p.oblique?'perspective':'other',usable:true}))}},tiles:N.poses.map(p=>({pixels:side}))};
const prepared=N.prepare(target,source),advisor=F.prepare(prepared);assert(advisor.ready);
const raw={id:'part',part:'32278',position:[1,3,0],axis:[0,0,1],along:[1,0,0]},second={...raw,id:'second',position:[1,5,0]},a=advisor.assess([raw]),both=advisor.assess([raw,second]);
assert.deepEqual(advisor.addition(a,[second]).summary,both.summary);
const missing=F.prepare(N.prepare(target,{...source,review:null,tiles:null}));assert(!missing.ready);
const fallback=O.generate(body,N.prepare(target,{...source,review:null,tiles:null}));assert.equal(fallback.summary.preferredId,null);assert(fallback.candidates.every(c=>c.summary.status==='withheld'));
const corrupted={...prepared,registered:prepared.registered.slice()},i=1,rect=prepared.registered[2].mask.slice();
for(let y=0;y<N.HEIGHT;y++)for(let x=0;x<N.WIDTH;x++)if(x%4!==0&&y%4!==0)rect[y*N.WIDTH+x]=0;
corrupted.registered[i]={mask:rect,clipped:false};const low=F.prepare(corrupted);assert.equal(low.evidence[i].weight,0);
const snapshot=JSON.stringify(body.summary),hashes=body.candidates.map(c=>JSON.stringify(c.placements)),result=O.generate(body,prepared);
assert.equal(JSON.stringify(body.summary),snapshot);assert.deepEqual(body.candidates.map(c=>JSON.stringify(c.placements)),hashes);
assert.equal(result.summary.physicalFitCertified,false);assert(!JSON.stringify(result.summary).includes('"mask"'));assert(!JSON.stringify(result.summary).includes('"placements"'));
assert(result.summary.preferredId,'Synthetic broad van must produce a qualifying improvement.');
for(const c of result.candidates){
 const s=c.summary;if(!c.placements.length)continue;const orig=body.candidates.find(x=>x.id===s.sourceId);assert.deepEqual(c.placements.slice(0,c.base.placements.length),orig.base.placements);
 assert.equal(s.status,'nominal-optimised-study');assert(F.decision(s.before,s.after).ok);assert(s.afterHull>=s.beforeHull);assert(s.parts<=s.beforeParts+B.optimisationPolicy.maxExtraParts);assert(s.modules<=orig.modules.length+B.optimisationPolicy.maxExtraModules);
 assert(s.search.proposals<=(B.optimisationPolicy.growthSteps+B.optimisationPolicy.repairBranches*B.optimisationPolicy.repairModules)*B.optimisationPolicy.proposalsPerStep);
 assert(s.search.visualTrials<=(B.optimisationPolicy.growthSteps+B.optimisationPolicy.repairBranches*B.optimisationPolicy.repairModules)*B.optimisationPolicy.visualShortlist);
 assert(P.audit(target,c.pkg,c.placements).ok);const exported=O.exportStudy(result,c.id);assert.deepEqual(exported.bom,M.bom(c.placements));assert.equal(exported.physicalFitCertified,false);assert(exported.validation.ok);assert.equal(exported.modules.flatMap(q=>q.attachments).length,s.pins);
 const ids=new Set();for(const d of exported.dependencies){assert(d.dependsOn.every(id=>ids.has(id)));ids.add(d.id);}
 const stored=s.after.weightedIoUPercent;s.after.weightedIoUPercent+=1;assert.throws(()=>O.exportStudy(result,c.id),/changed/);s.after.weightedIoUPercent=stored;
}
assert.deepEqual(O.generate(body,prepared).summary,result.summary);
// Hatchback has a sloping nose, compact rear roof and a different hull;
// it must either accept a fully audited improvement or retain its baseline.
const hatchTop=x=>5+5*Math.min(1,Math.max(0,(x-6)/5),Math.max(0,(30-x)/3));
const hatchPlan={...plan,dimensions:{...plan.dimensions,heightStuds:10},target:{stations:plan.target.stations.map(q=>({...q,top:hatchTop(q.x),planWidth:W-Math.max(0,3-Math.min(q.x,L-q.x))}))}};
const hatchSide=image(320,130,(x,y)=>x>=10&&x<=310&&y>=120-10*hatchTop((x-10)/10)&&y<=100||[80,240].some(cx=>(x-cx)**2+(y-92)**2<=28**2)),hatchEnd=image(144,120,(x,y)=>{const Y=(110-y)/10,Z=Math.abs((x-72)/10);return Y>=0&&Y<=10&&Z<=(Y>5?4.5:6)&&(Y>=2||Z>=4);}),hp=Core.analyse(hatchSide),he=Core.analyse(hatchEnd,{view:'front'}),ht=V.reconstruct(hatchPlan,{primaryEnd:he}),hpack=P.generate(ht,hatchPlan),hb=B.generate(hpack,S.generate(hpack));
const hs={...source,side:{profile:hp,basis:'imported-sheet'},front:{profile:he,basis:'imported-sheet'},review:{...source.review,profiles:{otherSide:hp,otherEnd:he}},tiles:N.poses.map(()=>({pixels:hatchSide}))},hstudy=O.generate(hb,N.prepare(ht,hs));
assert(hstudy.summary.candidates.length===2);for(const c of hstudy.candidates)if(c.placements.length){assert(F.decision(c.summary.before,c.summary.after).ok);assert(P.audit(ht,c.pkg,c.placements).ok);assert(B.optimisationHullGate(hb.candidates.find(x=>x.id===c.summary.sourceId).summary.review,c.summary.review));O.exportStudy(hstudy,c.id);}
assert.throws(()=>O.generate(body,N.prepare(ht,hs)),/same fixed target/);
console.log('PASS v0.94 mask recovery, confidence withholding, exact union/full rerender equivalence, independent no-regression gates, bounded growth/branch repair, nominal audits, fallback, deterministic original-preserving export',JSON.stringify(result.summary.candidates.map(c=>({id:c.id,status:c.status,before:c.before?.weightedIoUPercent,after:c.after?.weightedIoUPercent,parts:c.parts,repair:c.search?.repairAttempts}))));
