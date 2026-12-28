const assert=require('node:assert/strict');
const Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Skin=require('./car-exterior-skin'),C=require('./connections');
const w=320,h=150,data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){const x=i%w,y=Math.floor(i/w),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width:w,height:h,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
const arch=structuredClone(base);arch.dimensions.heightStuds=16;
arch.target.stations=arch.target.stations.map(p=>({...p,top:10.5,bottom:0,planWidth:18.5}));
const raw=(id,part,position,axis,along)=>({id,part,position,axis,along,colour_key:'unspecified'}),X=[1,0,0],Y=[0,1,0],Z=[0,0,1],a=[];
for(const x of [33,41]){
 a.push(raw('framebase-'+x,'32524',[x,3.5,-3],Y,Z),raw('frame-'+x,'39794',[x,9.5,0],X,Y));
 for(const sign of [-1,1]){
 a.push(raw('base-pin-'+x+'-'+sign,'2780',[x,3,sign*3],Y,X),raw('frame-pin-'+x+'-'+sign,'2780',[x,4,sign*2],Y,X));
 }
}
for(const sign of [-1,1])for(let layer=0;layer<3;layer++){
  const z=sign*(4+layer);a.push(raw('arm-'+sign+'-'+layer,'40490',[33,9.5,z],Z,X));
  for(const x of [33+layer,41-layer])a.push(raw('arm-pin-'+sign+'-'+layer+'-'+x,'2780',[x,9.5,z-sign*.5],Z,X));
}
arch.placements.push(...a);const v=C.validateAssembly(arch.placements);assert(v.ok);assert(Mount.screenCladding(base,a).ok);


function profile(centre,ratio,width=100,height=86){return {schema:'technic-car-orthogonal-photo-v1',view:'front',bounds:{width,height},rows:Array.from({length:height},(_,i)=>{const y=(1-(i+.5)/height)*arch.dimensions.heightStuds;const f=y>centre+2?.65:y>=centre?ratio:Math.min(1,ratio+(centre-y)*.13);const n=Math.round(width*f),min=Math.floor((width-n)/2);return {min,max:min+n-1}})}}

const Shape=require('./car-shape-review'),M=require('./editor-model'),end=profile(9,.85),ends={front:end,rear:structuredClone(end)};
const plan=Skin.sectionPlan(arch,ends);
assert(plan);assert.equal(plan.sourceViews.length,2);assert.equal(plan.physicalFitCertified,false);
assert.equal(Skin.sectionPlan(arch,{front:end}),null);
assert.equal(Skin.sectionPlan(arch,{front:end,rear:{...end,bounds:{...end.bounds,height:30}}}),null);
const flat={...end,rows:end.rows.map(()=>({min:0,max:99}))};
assert.equal(Skin.sectionPlan(arch,{front:flat,rear:flat}),null);
const shifted={...end,rows:end.rows.map(r=>({min:Math.min(r.max,r.min+20),max:r.max}))};
assert.equal(Skin.sectionPlan(arch,{front:shifted,rear:shifted}),null);
const before=Skin.reviewCrossSections(arch,plan),snapshot=JSON.stringify(arch),out=Skin.refineCrossSections(arch,{features:[]},{endProfiles:ends}),r=out.crossSectionSkin;
assert.equal(JSON.stringify(arch),snapshot);
assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.addedParts,6);assert.equal(r.groups[0].mode,'mirrored-mudguard');
assert.equal(r.groups[0].newSectionSamples,120);
assert.deepEqual(out.placements.slice(0,arch.placements.length),arch.placements);assert.deepEqual(out.mount,arch.mount);assert.deepEqual(out.bom,M.bom(out.placements));
const after=Skin.reviewCrossSections(out,plan);assert.deepEqual(r.before.filter(s=>s.view.startsWith('section-')),before);assert.deepEqual(r.after.filter(s=>s.view.startsWith('section-')),after);
assert(Skin.sectionPass(before,after));assert(after.slice(0,2).every((x,i)=>x.cladSamples-before[i].cladSamples===60&&x.excessSamples===0));
assert(!Skin.sectionPass(after,after.map((a,i)=>i===0?{...a,excessSamples:a.excessSamples+1}:a)));
const audit=C.validateAssembly(out.placements);assert(audit.ok);const old=new Set(audit.mates.map(m=>JSON.stringify(m)));assert(v.mates.every(m=>old.has(JSON.stringify(m))));
assert(Mount.screenCladding(arch,out.placements.slice(arch.placements.length)).ok);
for(const id of r.groups[0].skinIds)assert.equal(audit.mates.filter(m=>m.host===id&&m.type==='pin-joint').length,2);
for(const p of out.placements.slice(arch.placements.length).filter(p=>p.part==='2780'))assert.equal(audit.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);
assert.equal(r.physicalFitCertified,false);
const shapeBefore=Shape.review(arch),shapeAfter=Shape.review(out);assert(shapeAfter.side.intersectionOverUnionPercent>=shapeBefore.side.intersectionOverUnionPercent&&shapeAfter.top.intersectionOverUnionPercent>=shapeBefore.top.intersectionOverUnionPercent);
const capped=Skin.refineCrossSections(arch,{features:[]},{endProfiles:ends,maxParts:arch.placements.length});assert.deepEqual(capped.placements,arch.placements);
const absent=Skin.refineCrossSections(arch,{features:[]},{endProfiles:{front:end}});assert.deepEqual(absent.placements,arch.placements);assert.equal(absent.crossSectionSkin.status,'withheld');
assert.deepEqual(Skin.refineCrossSections(arch,{features:[]},{endProfiles:ends}).placements,out.placements);
console.log('Paired-end shoulder envelope: 120 additional near-depth samples across both flanks; zero additional protruding samples; exact mates, deterministic part inventory, withheld single/disagreeing end profiles and budgets.');

// Same nominal mounted estate chassis and fixed paired end views, but the
// outboard attachment arms are absent. The new fallback must generate the
// real mounting path and complete mirrored moulds, not credit a scaffold.
const frameOnly={...arch,placements:arch.placements.filter(p=>!p.id.startsWith('arm-'))};
const initial=C.validateAssembly(frameOnly.placements);assert(initial.ok);
const fixed=Skin.sectionEvaluator(frameOnly,plan),inputText=JSON.stringify(frameOnly);
const supported=Skin.refineCrossSections(frameOnly,{features:[]},{endProfiles:ends,maxGroups:1}),sr=supported.crossSectionSkin,sg=sr.groups[0];
assert.equal(JSON.stringify(frameOnly),inputText);assert.equal(sr.generatedSupportSearches,1);
assert.equal(sr.status,'nominal-exterior-skin');assert.equal(sg.mode,'supported-mudguard');assert.equal(sg.layers,3);assert.equal(sr.addedParts,24);
assert.equal(sg.newSectionSamples,120);assert.equal(sg.armIds.length,6);
const verdict=fixed.compare(frameOnly,supported,{exact:true});assert(verdict.eligible);assert.equal(verdict.netClad,120);assert.equal(verdict.addedExcess,0);
assert.deepEqual(fixed.rankAdditions(frameOnly,supported.placements.slice(frameOnly.placements.length),sg.skinIds),verdict);
assert.deepEqual(supported.placements.slice(0,frameOnly.placements.length),frameOnly.placements);assert.deepEqual(supported.mount,frameOnly.mount);assert.deepEqual(supported.bom,M.bom(supported.placements));
const complete=C.validateAssembly(supported.placements),keys=new Set(complete.mates.map(m=>JSON.stringify(m)));assert(complete.ok);assert(initial.mates.every(m=>keys.has(JSON.stringify(m))));
assert(Mount.screenCladding(frameOnly,supported.placements.slice(frameOnly.placements.length)).ok);
for(const id of sg.armIds){const mates=complete.mates.filter(m=>m.host===id&&m.type==='pin-joint');assert.equal(mates.length,4);assert.equal(new Set(mates.map(m=>m.port)).size,4);}
for(const id of sg.skinIds)assert.equal(complete.mates.filter(m=>m.host===id&&m.type==='pin-joint').length,2);
for(const p of supported.placements.slice(frameOnly.placements.length).filter(p=>p.part==='2780'))assert.equal(complete.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);
assert(!fixed.compare(supported,{...supported,featureBodywork:{appearance:{[sg.skinIds[0]]:'neutral'}}},{exact:true}).eligible);
const unavailable=Skin.refineCrossSections(frameOnly,{features:[]},{endProfiles:ends,maxGroups:1,maxParts:frameOnly.placements.length+8});assert.deepEqual(unavailable.placements,frameOnly.placements);
assert.deepEqual(Skin.refineCrossSections(frameOnly,{features:[]},{endProfiles:ends,maxGroups:1}).placements,supported.placements);
assert.equal(sr.physicalFitCertified,false);
console.log('Generated curved envelope: 24-piece complete mirrored arch mount, six independently pinned arm layers, +120 near-envelope samples, zero additional protrusions, no original mates lost; exact ray parity, budget fallback and deterministic result.');
