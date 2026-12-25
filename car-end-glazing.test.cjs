const assert=require('node:assert/strict'),G=require('./car-end-glazing'),C=require('./connections'),M=require('./editor-model'),Mount=require('./car-wheel-mount'),Roof=require('./car-roof-skin'),Shape=require('./car-shape-review'),Skin=require('./car-exterior-skin'),Side=require('./car-cabin-glazing'),Fascia=require('./car-fascia'),Surround=require('./car-window-surround');
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'});
function fixture(plate=false,reverse=false){
 const placements=[raw('support',plate?'43857':'32316',[reverse?10:6,plate?7:6,plate?-.5:-2],plate?X:Y,Z)];
 return {schema:'technic-car-scale-layout-v1',dimensions:{overallWidthStuds:10,heightStuds:12,lengthStuds:16,railWidthStuds:7,axlesStuds:[1,15]},source:{frontEnd:reverse?'right':'left'},mount:{groundPlaneStuds:0,status:'nominal-mounted',staticArchReservations:[[1,1,-5],[1,1,5],[15,1,-5],[15,1,5]].map(centre=>({centre,radiusStuds:1,halfWidthStuds:1}))},target:{stations:Array.from({length:17},(_,x)=>({x,top:12,bottom:0,planWidth:10})),colourPreviewOnly:[180,40,30]},placements,upperBodywork:{plan:{distinctCabin:true,bands:[{role:'cabin',start:8,end:12}],windscreen:{halfWidthStuds:3}}},cabinBodywork:{plan:{widthEvidence:{sourceViews:['front']},regions:[{role:'windscreen',dir:reverse?1:-1,foot:[reverse?12:4,6],crest:[8,10],cabinWidth:{sourceView:'front',upperWidthStuds:6,lowerWidthStuds:8}}]}}};
}
const cue=(box)=>({features:[{role:'windscreen',view:'front',box}]});
for(const plate of [false,true])for(const reverse of [false,true]){
 const l=fixture(plate,reverse),c=cue(plate?{left:.4,top:.35,width:.2,height:.15}:{left:.2,top:.25,width:.6,height:.25}),original=JSON.stringify(l),o=G.refine(l,c,{maxGroups:1}),r=o.endGlazing;
 assert.equal(JSON.stringify(l),original);assert.equal(r.status,'opaque-end-window-preview',JSON.stringify(r));
 assert.equal(r.physicalFitCertified,false);assert.equal(r.groups.length,1);assert.equal(r.groups[0].mode,plate?'centred-supported-plate':'centred-two-pin-course');
 assert.equal(r.after[0].matchedSamples>r.before[0].matchedSamples,true);assert(r.after[0].precisionPercent>=66.67);assert.deepEqual(G.review(o,c),r.after);
 assert.deepEqual(o.placements.slice(0,l.placements.length),l.placements);assert.equal(o.placements.length,o.bom.reduce((n,p)=>n+p.quantity,0));
 assert(C.validateAssembly(o.placements).ok);assert(Mount.screenCladding(l,o.placements.slice(l.placements.length)).ok);
 for(const g of r.groups){
   for(const [id,expected] of Object.entries(g.pinMates))assert.deepEqual(o.validation.mates.filter(m=>m.type==='pin-joint'&&m.shaft===id).map(m=>m.host+':'+m.port).sort(),expected.slice().sort());
   for(const [id,port] of Object.entries(g.pinPorts))assert.equal(o.validation.mates.filter(m=>m.type==='stud-pin-joint'&&m.shaft===id&&m.host+':'+m.port===port).length,1);
   for(const [id,expected] of Object.entries(g.studContacts))assert.deepEqual(o.validation.mates.filter(m=>m.type==='stud-clutch'&&m.host===id).map(m=>m.stud).sort(),expected.slice().sort());
 }
 assert.deepEqual(G.refine(l,c,{maxGroups:1}),o);
 assert.equal(G.refine(l,c,{maxParts:l.placements.length}).endGlazing.addedParts,0);
 assert.equal(G.refine(l,{features:[]}).endGlazing.status,'withheld');
 assert.equal(G.refine(l,{features:[{...c.features[0],view:'rear'}]}).endGlazing.status,'withheld');
 assert.equal(G.refine({...l,cabinBodywork:{plan:{...l.cabinBodywork.plan,widthEvidence:{sourceViews:['rear']}}}},c).endGlazing.status,'withheld');
 assert.equal(G.refine(l,cue({left:.4,top:.7,width:.2,height:.15})).endGlazing.status,'withheld');
 assert(Shape.review(o).meanOverlapPercent>=Shape.review(l).meanOverlapPercent);
 assert(Skin.review(o).every((x,i)=>x.cladSamples>=Skin.review(l)[i].cladSamples));
}
console.log('PASS supported centred longitudinal half-pin plates and two-pin end courses, both directions, exact joint audits, visible depth samples, no-evidence and budget fallback, immutable input and deterministic output.');
// Rear labels are not aliases for front labels. Reverse the target
// role on the same independent mirror coupon and verify it separately.
const rear=fixture(true,true);rear.source.frontEnd='left';
rear.cabinBodywork.plan.widthEvidence.sourceViews=['rear'];
rear.cabinBodywork.plan.regions[0].role='rear-window';rear.cabinBodywork.plan.regions[0].cabinWidth.sourceView='rear';
const rearCues={features:[{role:'rear-window',view:'rear',box:{left:.4,top:.35,width:.2,height:.15}}]},rearBuilt=G.refine(rear,rearCues,{maxGroups:1});
assert.equal(rearBuilt.endGlazing.after[0].role,'rear-window');assert.equal(rearBuilt.endGlazing.status,'opaque-end-window-preview');
assert.equal(rearBuilt.endGlazing.after[0].coveragePercent,50);
const front=fixture(true),frontCues=cue({left:.4,top:.35,width:.2,height:.15}),frontBuilt=G.refine(front,frontCues,{maxGroups:1});
// A ray-only coupon with an opaque obstruction is intentionally not an
// assembly candidate. Confirm that hidden dark parts do not get credit.
const obscured={...frontBuilt,placements:frontBuilt.placements.concat(raw('block','43857',[4,7,-.5],X,Z))};
assert(G.review(obscured,frontCues)[0].matchedSamples<G.review(frontBuilt,frontCues)[0].matchedSamples);
console.log('PASS independently labelled rear-window coupon and outermost visibility/occlusion check.');
