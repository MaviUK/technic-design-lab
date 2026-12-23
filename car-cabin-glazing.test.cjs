const assert=require('node:assert/strict'),G=require('./car-cabin-glazing'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review'),Skin=require('./car-exterior-skin');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis=Y,along=X)=>({id,part,position,axis,along,colour_key:'unspecified'});
// Independent supported rail coupon. It is not a real car or a trace of
// a user's photo. The wide envelope and high side-window cue exercise
// both a nominal support path and actual visible dark appearance.
const placements=[raw('rail-a','32525',[3,9.5,2]),raw('rail-b','32525',[3,9.5,-2])];
for(const x of [3,13]){placements.push(raw('cross-'+x,'32316',[x,8.5,-2],Y,Z));for(const z of [-2,2])placements.push(raw('pin-'+x+'-'+z,'2780',[x,9,z]));}
const fixture={schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:10,heightStuds:11,lengthStuds:18,railWidthStuds:7,axlesStuds:[1,17]},source:{frontEnd:'left'},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[1,1,-5],[1,1,5],[17,1,-5],[17,1,5]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},target:{stations:Array.from({length:19},(_,x)=>({x,top:11,bottom:0,planWidth:10})),colourPreviewOnly:[180,40,30]},placements,cabinBodywork:{plan:{regions:[{foot:[3,7],crest:[6,10.8]},{foot:[15,7],crest:[12,10.8]}]}}};
const cues={features:[{role:'side-window',view:'side',box:{left:.28,top:.04,width:.44,height:.28}}]};
assert(C.validateAssembly(placements).ok);
const snapshot=JSON.stringify(fixture),out=G.refine(fixture,cues,{maxGroups:2}),r=out.cabinGlazing;
assert.equal(JSON.stringify(fixture),snapshot);assert.equal(r.status,'opaque-window-preview',JSON.stringify(r));assert(r.addedParts>0);assert.equal(r.physicalFitCertified,false);assert(r.trials<=72);
assert.deepEqual(out.placements.slice(0,placements.length),placements);assert(C.validateAssembly(out.placements).ok);assert(Mount.screenCladding(fixture,out.placements.slice(placements.length)).ok);assert.equal(out.placements.length,out.bom.reduce((n,p)=>n+p.quantity,0));
assert.deepEqual(G.review(out,cues),r.after);assert(r.after.every((v,i)=>v.matchedSamples>r.before[i].matchedSamples&&v.precisionPercent>=66.66));assert.equal(r.after[0].matchedSamples,r.after[1].matchedSamples);
assert(Shape.review(out).meanOverlapPercent>=Shape.review(fixture).meanOverlapPercent);assert(Skin.review(out).every((v,i)=>v.cladSamples>=Skin.review(fixture)[i].cladSamples));
for(const g of r.groups)for(const id of g.partIds){const p=out.placements.find(p=>p.id===id),q=C.place(p);assert.equal(p.colour_key,'unspecified');assert.equal(out.validation.mates.filter(m=>q.def.kind==='pin'?m.shaft===id&&m.type==='pin-joint':m.host===id&&m.type===(q.def.kind==='plate'?'stud-clutch':'pin-joint')).length,2);}
const cap=G.refine(fixture,cues,{maxParts:placements.length});assert.deepEqual(cap.placements,placements);assert.equal(cap.cabinGlazing.addedParts,0);
const no=G.refine(fixture,{features:[]});assert.equal(no.cabinGlazing.status,'withheld');assert.deepEqual(no.placements,placements);
assert.equal(G.refine(fixture,{features:[{role:'side-window',view:'side',box:{left:-1,top:0,width:.5,height:.5}}]}).cabinGlazing.status,'withheld');
assert.throws(()=>G.refine(fixture,cues,{maxParts:M.MAX+1}),/budget/);
assert.deepEqual(G.refine(fixture,cues,{maxGroups:2}),out);
console.log('PASS side window proxies, mirrored coverage and precision, real nominal connections, immutable input, silhouette/body coverage protection, budgets and missing cue fallback.');
