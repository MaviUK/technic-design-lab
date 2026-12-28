/* Original synthetic utility-car benchmark snapshot, not a real vehicle,
 * official LEGO model, source photographs or a physically verified build. */
const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Skin=require('./car-exterior-skin'),C=require('./connections'),Mount=require('./car-wheel-mount'),Shape=require('./car-shape-review'),M=require('./editor-model');
const l=require('./scripts/fixtures/utility-curved-incumbent.json'),cues={features:[]},snapshot=JSON.stringify(l);
const endProfiles=Object.fromEntries(['front','rear'].map((view,i)=>{
 const height=110,width=Math.round(height*l.dimensions.overallWidthStuds/l.dimensions.heightStuds),w=width+20,h=height+20,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=(y-10)/(height-1),fraction=Math.min(1,.62+i*.02+d*.58);data.set(d>=0&&d<=1&&Math.abs(x-(width+20)/2)<=width/2*fraction?[188,33,42,255]:[255,255,255,255],(y*w+x)*4);}
 return [view,Core.analyse({width:w,height:h,data},{view:'front'})];
}));
const cont=Skin.continuityEvaluator(l),before=C.validateAssembly(l.placements),fixed=Skin.sectionEvaluator(l,Skin.sectionPlan(l,endProfiles));
assert(before.ok);
const out=Skin.refineCrossSections(l,cues,{endProfiles,continuityGuard:cont}),r=out.crossSectionSkin;
assert.equal(JSON.stringify(l),snapshot);assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.addedParts,8);assert.equal(r.groups.length,2);assert(r.groups.every(g=>g.fineFinish));
assert.deepEqual(r.groups.map(g=>g.mode),['mirrored-halfpin-deck','mirrored-stud-deck-extension']);
assert(r.generatedSupportSearches>0&&r.fineFinishSearches===2&&r.fineFinishContinuityRejected>0);assert(!r.fineFinishContinuityFailed);
const section=fixed.compare(l,out,{exact:true}),joined=cont.compare(l,out,{exact:true});
assert(section.eligible&&section.netClad===12&&section.addedExcess===0&&section.lostNear===0);
assert(joined.eligible&&joined.netLinks===4&&joined.lostLinks===0&&joined.netCrossPanelLinks===36);
assert.deepEqual(out.placements.slice(0,l.placements.length),l.placements);assert.deepEqual(out.mount,l.mount);assert.deepEqual(out.bom,M.bom(out.placements));
const audit=C.validateAssembly(out.placements),key=m=>[m.type,m.shaft,m.host,m.port,m.stud].join('|'),mates=new Set(audit.mates.map(key));
assert(audit.ok&&before.mates.every(m=>mates.has(key(m))));
assert(Mount.screenCladding(l,out.placements.slice(l.placements.length)).ok);
for(const g of r.groups){
 for(const [pin,port] of Object.entries(g.pinPorts||{}))assert.equal(audit.mates.filter(m=>m.shaft===pin&&m.type==='stud-pin-joint'&&m.host+':'+m.port===port).length,1);
 for(const [id,studs] of Object.entries(g.studContacts||{}))assert.deepEqual(audit.mates.filter(m=>m.host===id&&m.type==='stud-clutch').map(m=>m.stud).sort(),studs.slice().sort());
}
assert(Shape.preservesRegions(Shape.regionalReview(l).regions,Shape.regionalReview(out).regions));
assert.equal(Shape.review(l).meanOverlapPercent,79.96);assert.equal(Shape.review(out).meanOverlapPercent,80.1);
assert.equal(r.physicalFitCertified,false);
const first=Skin.refineCrossSections(l,cues,{endProfiles,continuityGuard:cont,maxGroups:1});
assert.equal(first.crossSectionSkin.addedParts,6);assert.deepEqual(first.placements,out.placements.slice(0,-2));
const firstG=first.crossSectionSkin.groups[0];
assert.deepEqual(cont.rankAdditions(l,first.placements.slice(l.placements.length),firstG.skinIds),cont.compare(l,first,{exact:true}));
const budget=Skin.refineCrossSections(l,cues,{endProfiles,continuityGuard:cont,maxParts:l.placements.length});
assert.deepEqual(budget.placements,l.placements);
console.log('Synthetic utility fine finish: 421 → 429 parts; 12 additional near-envelope samples, no extra protrusion, +4 visible links, +36 cross-panel links; exact pins/clutches, preservation, deterministic prefix, budget and delta parity.');
