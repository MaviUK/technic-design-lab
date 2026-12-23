const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),Cabin=require('./car-cabin-bodywork'),Roof=require('./car-roof-skin'),C=require('./connections'),Shape=require('./car-shape-review'),Body=require('./car-scale-bodywork'),M=require('./editor-model');
// Original synthetic notchback silhouette (no uploaded image or private data).
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),roof=x<100?80:x<145?80-(x-100)*.78:x<205?45:x<235?45+(x-205)*35/30:80,body=x>=20&&x<=300&&y>=roof&&y<=108,wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const profile=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(profile,profile.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900})),layout=Cabin.refine(Accuracy.assemble(base),{features:[]});
function check(input,out){
 const r=out.roofSkin,added=out.placements.slice(input.placements.length),v=C.validateAssembly(out.placements);
 assert(v.ok);assert.equal(v.components.length,1);assert.deepEqual(out.placements.slice(0,input.placements.length),input.placements);assert.deepEqual(out.mount,input.mount);assert.equal(out.placements.length,out.bom.reduce((n,p)=>n+p.quantity,0));assert.equal(r.addedParts,added.length);assert.equal(r.partIds.length,added.length);assert.equal(r.physicalFitCertified,false);assert(out.placements.length<=M.MAX);assert(r.trials<=120);
 assert(Mount.screenCladding(input,added).ok);for(const p of added){assert.equal(p.colour_key,'unspecified');if(p.part==='2780')assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);else assert(C.place(p).cells.every(c=>Body.boxFits(input,c.box,true)&&Body.reserveFits(input,c.box)));}
 const m0=Shape.review(input),m1=Shape.review(out);assert(m1.side.intersectionOverUnionPercent>=m0.side.intersectionOverUnionPercent);assert(m1.top.intersectionOverUnionPercent>=m0.top.intersectionOverUnionPercent);
 assert(r.after.meanGapStuds<=r.before.meanGapStuds);assert(r.after.nearHeightPercent>=r.before.nearHeightPercent);
 for(const group of r.roofGroups){const p=added.find(p=>p.id===group.partId);assert.equal(p.position[2],0);assert.equal(v.mates.filter(m=>m.host===p.id&&m.type==='pin-joint'&&group.partIds.includes(m.shaft)).length,4);}
 for(const group of [...r.curves.map(p=>p.panelIds),...r.pillars.filter(p=>p.visibleIds.length).map(p=>p.visibleIds)]){const [a,b]=group.map(i=>added.find(p=>p.id===i));assert.equal(a.part,b.part);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]]);}
 for(const header of r.headers)assert.equal(v.mates.filter(m=>m.host===header.partId&&m.type==='pin-joint').length,2);
 assert.deepEqual(Roof.roofReview(out),r.after);
}
const saved=JSON.stringify(layout),full=Roof.refine(layout,{features:[]});assert.equal(JSON.stringify(layout),saved);check(layout,full);assert(full.roofSkin.curves.length>0,'synthetic mounted notchback must add supported curved panels');
// Independent nominal bridge coupon: one centreline liftarm supplies the
// support, with the same real static wheel reservations as the synthetic
// model. It is an isolated connection fixture, not a four-wheel car.
const beam={id:'coupon-centre-spine',part:'32525',position:[19,10.5,0],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'};
const fixture={...layout,placements:[beam],bom:M.bom([beam]),validation:C.validateAssembly([beam]),target:{...layout.target,stations:layout.target.stations.map(s=>s.x>=17&&s.x<=31?{...s,top:13.3,bottom:0}:s)}};
const f=Roof.refine(fixture,{features:[]},{maxRoofGroups:1,maxCurvePairs:0});check(fixture,f);assert.equal(f.roofSkin.roofGroups.length,1);assert.equal(f.roofSkin.roofGroups[0].mode,'four-pin-bridge');assert(f.roofSkin.after.meanGapStuds<f.roofSkin.before.meanGapStuds);
const cap=Roof.refine(fixture,{features:[]},{maxParts:fixture.placements.length});assert.deepEqual(cap.placements,fixture.placements);assert.equal(cap.roofSkin.addedParts,0);assert.throws(()=>Roof.refine(fixture,{features:[]},{maxParts:M.MAX+1}),/budget/);
const withheld=Roof.refine({...fixture,upperBodywork:{plan:{distinctCabin:false}}},{features:[]});assert.equal(withheld.roofSkin.status,'withheld');
console.log('PASS supported central roof bridge, full assembly curved pair, mirrored parts, exact four-panel and two-pin connections, static tyre and shape gates, retained BOM, budget and explicit fallback.');

// Controlled end views: different upper widths, same overall outline, two
// visible transition angles. Test real selection using the bridge coupon.
function endProfile(roof,offset=0){
 const width=160,height=100,rows=Array.from({length:height},(_,i)=>{
   const span=Math.min(width,Math.round(width*(roof+i*.005))),o=i<35?offset:0,min=Math.floor((width-span)/2)+o;
   return {min:Math.max(0,min),max:Math.min(width-1,min+span-1)};
 });
 return {schema:'technic-car-orthogonal-photo-v1',view:'front',bounds:{width,height},rows};
}
const narrow=endProfile(.36),wide=endProfile(.62),rear=endProfile(.67);
const wplan=Cabin.plan(fixture,{features:[]},{front:wide,rear,primary:'front'}),nplan=Cabin.plan(fixture,{features:[]},{unassigned:narrow});
assert.equal(wplan.widthEvidence.status,'end-silhouette-estimate');assert.deepEqual(wplan.widthEvidence.sourceViews,['front','rear']);assert.equal(nplan.widthEvidence.sourceViews[0],'unassigned');
for(const region of wplan.regions){assert(region.cabinWidth.lowerWidthStuds>=region.cabinWidth.upperWidthStuds);assert.equal(region.cabinWidth.sourceIsOpposite,false);}
assert(wplan.regions[1].cabinWidth.upperWidthStuds>wplan.regions[0].cabinWidth.upperWidthStuds);
assert(Cabin.targetHalf(fixture,wplan,22)>Cabin.targetHalf(fixture,nplan,22));
const rev=Cabin.plan({...fixture,source:{...fixture.source,frontEnd:'right'}},{features:[]},{front:wide,rear});
assert.equal(rev.regions[0].cabinWidth.sourceView,'rear');assert.equal(rev.regions[1].cabinWidth.sourceView,'front');
const disagree=Cabin.plan(fixture,{features:[]},{front:narrow,rear,primary:'rear'});assert.deepEqual(disagree.widthEvidence.sourceViews,['rear']);assert(disagree.widthEvidence.notes.some(n=>n.includes('disagree')));
assert.equal(Cabin.endTrace(endProfile(.6,25)),null);assert.equal(Cabin.endTrace({...wide,rows:[null,...wide.rows.slice(1)]}),null);
assert.equal(Cabin.plan(fixture,{features:[]},{front:endProfile(.98)}).widthEvidence.status,'rail-width-fallback');
const withPlan=plan=>({...fixture,cabinBodywork:{...fixture.cabinBodywork,plan}});
const wideFixture=withPlan(wplan),narrowFixture=withPlan(nplan);
const wideRoof=Roof.refine(wideFixture,{features:[]},{maxRoofGroups:1,maxCurvePairs:0}),narrowRoof=Roof.refine(narrowFixture,{features:[]},{maxRoofGroups:1,maxCurvePairs:0});
check(wideFixture,wideRoof);check(narrowFixture,narrowRoof);assert(wideRoof.roofSkin.before.samples>narrowRoof.roofSkin.before.samples);
assert.equal(wideRoof.roofSkin.widthBasis,'end-silhouette-estimate');assert(wideRoof.roofSkin.roofGroups.length===1);assert(narrowRoof.roofSkin.roofGroups.length===1);
function widthOf(out){const p=out.placements.find(p=>p.id===out.roofSkin.roofGroups[0].partId),cells=C.place(p).cells;return Math.max(...cells.map(c=>c.box.max[2]))-Math.min(...cells.map(c=>c.box.min[2]));}
console.log('Guided roof coupon, narrow/wide panel breadth:',widthOf(narrowRoof),widthOf(wideRoof));
assert(widthOf(wideRoof)>widthOf(narrowRoof),'end width must change an actual mounted panel');
const guides=Cabin.guides(wideRoof);assert(guides.some(g=>Math.abs(g.lines[0][0][2])>Math.abs(g.lines[0][1][2])));
console.log('PASS front/rear silhouette guides, opposite-end agreement gate, manual unidentified end fallback, malformed/asymmetric rejection, reversed direction, actual narrow/wide roof part selection and nominal fit.');

// Shallow-roof coupon: a pair of attached longitudinal rails has room
// for only one more beam course, not a bridge plus a panel.
const y=9.5,z=3,rp=[{...beam,id:'roof-a',position:[5,y,z]},{...beam,id:'roof-b',position:[5,y,-z]}];
for(const x of [5,15]){rp.push({id:'lower-'+x,part:'32524',position:[x,y-1,-z],axis:[0,1,0],along:[0,0,1],colour_key:'unspecified'});for(const zz of [-z,z])rp.push({id:'lower-pin-'+x+'-'+zz,part:'2780',position:[x,y-.5,zz],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'});}
const shallow={...layout,dimensions:{...layout.dimensions,overallWidthStuds:12,heightStuds:11.1,lengthStuds:20,axlesStuds:[1,19],railWidthStuds:9},mount:{...layout.mount,groundPlaneStuds:0,staticArchReservations:layout.mount.staticArchReservations.map((a,i)=>({...a,centre:[i<2?-10:30,1,a.centre[2]]}))},target:{...layout.target,stations:Array.from({length:21},(_,x)=>({x,top:11.1,bottom:0,planWidth:12}))},placements:rp,bom:M.bom(rp),validation:C.validateAssembly(rp),upperBodywork:{plan:{distinctCabin:true,reference:{centralPeakStuds:11.1},bands:[{role:'cabin',start:6,end:14}],windscreen:{halfWidthStuds:4}}},cabinBodywork:{plan:{regions:[{role:'windscreen',dir:-1,foot:[4,7],crest:[6,10.8]},{role:'rear-window',dir:1,foot:[16,7],crest:[14,10.8]}]}}};
assert(shallow.validation.ok);
const course=Roof.refine(shallow,{features:[]},{maxRoofGroups:1,maxRoofCourses:2,maxCurvePairs:0});check(shallow,course);
assert.equal(course.roofSkin.roofGroups.length,0);assert(course.roofSkin.roofCourses.length>0&&course.roofSkin.roofCourses.length<=2,JSON.stringify(course.roofSkin));assert(course.roofSkin.after.meanGapStuds<course.roofSkin.before.meanGapStuds);
for(const c of course.roofSkin.roofCourses)assert.equal(course.validation.mates.filter(m=>m.host===c.partId&&m.type==='pin-joint').length,2);
const disabled=Roof.refine(shallow,{features:[]},{maxRoofGroups:1,maxRoofCourses:0,maxCurvePairs:0});assert.equal(disabled.roofSkin.roofCourses.length,0);
console.log('PASS shallow roof transverse courses, independent budget, seated mirrored anchors, improved roof height.');

// The low-profile cap must fit on the original shallow longitudinal
// rails without adding another full-stud bridge.
const capsBase={...shallow,roofSkin:{after:Roof.roofReview(shallow),appearance:{}}},capsBefore=JSON.stringify(capsBase);
const caps=Roof.refineCaps(capsBase,{features:[]},{maxGroups:4}),cr=caps.roofCaps;
assert(cr.groups.length>0,JSON.stringify(cr));assert.equal(JSON.stringify(capsBase),capsBefore);assert.deepEqual(caps.placements.slice(0,capsBase.placements.length),capsBase.placements);assert(C.validateAssembly(caps.placements).ok);
assert.equal(cr.physicalFitCertified,false);assert(cr.after.meanGapStuds<cr.before.meanGapStuds);assert(cr.after.nearHeightPercent>=cr.before.nearHeightPercent);assert.deepEqual(Roof.roofReview(caps),cr.after);assert.equal(caps.placements.length,caps.bom.reduce((n,x)=>n+x.quantity,0));
assert(Mount.screenCladding(capsBase,caps.placements.slice(capsBase.placements.length)).ok);
for(const g of cr.groups){assert(g.layer===1||g.layer===2);for(const [id,port] of Object.entries(g.pinPorts)){const m=caps.validation.mates.filter(m=>m.shaft===id&&m.type==='stud-pin-joint');assert.equal(m.length,1);assert.equal(m[0].host+':'+m[0].port,port);}
 for(const [id,studs] of Object.entries(g.studContacts))assert.deepEqual(caps.validation.mates.filter(m=>m.host===id&&m.type==='stud-clutch').map(m=>m.stud).sort(),studs.slice().sort());
 const cells=g.plateIds.flatMap(id=>C.place(caps.placements.find(p=>p.id===id)).cells);for(const c of cells)assert(cells.some(d=>c.box.min.every((v,i)=>Math.abs((i===2?-c.box.max[2]:v)-d.box.min[i])<1e-8)&&c.box.max.every((v,i)=>Math.abs((i===2?-c.box.min[2]:v)-d.box.max[i])<1e-8)));}
assert.deepEqual(Roof.refineCaps(capsBase,{features:[]},{maxGroups:4}),caps);
assert.equal(Roof.refineCaps(capsBase,{features:[]},{maxParts:capsBase.placements.length}).roofCaps.addedParts,0);
assert.equal(Roof.refineCaps({...capsBase,exteriorSkin:{}},{features:[]}).roofCaps.addedParts,0);
const protectedCaps=Roof.refineCaps({...capsBase,exteriorSkin:{}},{features:[]},{skinReview:l=>[{cladSamples:l.placements.length>capsBase.placements.length?0:5,nearSamples:5}]});assert.equal(protectedCaps.roofCaps.addedParts,0);
console.log('PASS low-profile symmetric roof caps, exact pin and stud joints, deterministic layer limit, budget, protection and improved height.');
