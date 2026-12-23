const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),Cabin=require('./car-cabin-bodywork'),Roof=require('./car-roof-skin'),Surround=require('./car-window-surround'),C=require('./connections'),Shape=require('./car-shape-review'),Body=require('./car-scale-bodywork'),M=require('./editor-model');
// Original artificial notchback and end outlines; no private reference data.
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),roof=x<100?80:x<145?80-(x-100)*.78:x<205?45:x<235?45+(x-205)*35/30:80,body=x>=20&&x<=300&&y>=roof&&y<=108,wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const profile=Core.analyse({width,height,data});
function end(roof){const width=160,height=100,rows=Array.from({length:height},(_,i)=>{const span=Math.min(width,Math.round(width*(roof+i*.006))),min=Math.floor((width-span)/2);return {min,max:min+span-1};});return {schema:'technic-car-orthogonal-photo-v1',view:'front',bounds:{width,height},rows};}
const refs={front:end(.62),rear:end(.66),primary:'front'},cues={features:[]},base=Mount.attach(Scale.generate(profile,profile.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900})),layout=Roof.refine(Cabin.refine(Accuracy.assemble(base),cues,{endProfiles:refs}),cues);
function check(input,out){
 const r=out.windowSurround,added=out.placements.slice(input.placements.length),v=C.validateAssembly(out.placements);
 assert(v.ok);assert.equal(v.components.length,1);assert.deepEqual(out.placements.slice(0,input.placements.length),input.placements);assert.deepEqual(out.mount,input.mount);
 assert.equal(out.placements.length,out.bom.reduce((n,p)=>n+p.quantity,0));assert.equal(r.addedParts,added.length);assert.equal(r.partIds.length,added.length);assert.equal(r.physicalFitCertified,false);assert(out.placements.length<=M.MAX);assert(r.trials<=96);assert(Mount.screenCladding(input,added).ok);
 for(const p of added){assert.equal(p.colour_key,'unspecified');if(p.part==='2780')assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);else assert(C.place(p).cells.every(c=>Body.boxFits(input,c.box,true)&&Body.reserveFits(input,c.box)));}
 const m0=Shape.review(input),m1=Shape.review(out);assert(m1.side.intersectionOverUnionPercent>=m0.side.intersectionOverUnionPercent);assert(m1.top.intersectionOverUnionPercent>=m0.top.intersectionOverUnionPercent);
 for(const group of r.pairs){const [a,b]=group.visibleIds.map(i=>added.find(p=>p.id===i));assert.equal(a.part,b.part);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]||0]);for(const p of [a,b])assert.equal(v.mates.filter(m=>m.host===p.id&&m.type==='pin-joint'&&group.partIds.includes(m.shaft)).length,2);}
 for(const group of r.endCourses){const p=added.find(p=>p.id===group.visibleId);assert.equal(v.mates.filter(m=>m.host===p.id&&m.type==='pin-joint'&&group.partIds.includes(m.shaft)).length,2);}
 for(const e of r.edges){assert(e.after.meanGapStuds<=e.before.meanGapStuds);assert(e.after.nearPercent>=e.before.nearPercent);if(e.status!=='guide-only')assert(e.after.meanGapStuds<e.before.meanGapStuds);}
 for(const e of r.ends){assert(e.after.coveragePercent>=e.before.coveragePercent);assert(e.after.outsideAreaStuds<=e.before.outsideAreaStuds);if(e.status!=='guide-only')assert(e.after.overlapPercent>e.before.overlapPercent);}
 assert.deepEqual(Surround.edgeMetrics(out),r.edges.map(e=>({role:e.role,...e.after})));
 assert(!JSON.stringify(r).includes('"rows"'));
}
const saved=JSON.stringify(layout),out=Surround.refine(layout,refs);check(layout,out);assert.equal(JSON.stringify(layout),saved);
console.log('Mounted synthetic results',out.windowSurround.pairs.map(p=>p.role),out.windowSurround.endCourses.map(p=>p.role),out.windowSurround.edges,out.windowSurround.ends);
assert(out.windowSurround.pairs.some(p=>p.role==='windscreen'));assert(out.windowSurround.pairs.some(p=>p.role==='rear-window'));assert(out.windowSurround.endCourses.some(p=>p.role==='rear'));assert.equal(out.windowSurround.ends.find(p=>p.role==='front').status,'guide-only');
const repeat=Surround.refine(layout,refs);assert.deepEqual(repeat,out);
const capped=Surround.refine(layout,refs,{maxParts:layout.placements.length});assert.deepEqual(capped.placements,layout.placements);assert.equal(capped.windowSurround.addedParts,0);
const single=Surround.refine(layout,{unassigned:refs.front},{maxPairs:0});assert.equal(single.windowSurround.ends.length,0);assert.equal(single.windowSurround.addedParts,0);
const noMount=Surround.refine({...layout,mount:{status:'withheld'}},refs);assert.equal(noMount.windowSurround.status,'withheld');
assert.throws(()=>Surround.refine(layout,refs,{maxParts:M.MAX+1}),/budget/);
assert.equal(Surround.endTarget(layout,'front',{...refs.front,rows:[null,...refs.front.rows.slice(1)]}),null);
const tr=Surround.endTarget(layout,'front',refs.front),rev=Surround.endTarget({...layout,source:{...layout.source,frontEnd:'right'}},'front',refs.front);assert(tr.x0===0&&rev.x1===layout.dimensions.lengthStuds);
console.log('PASS local paired window and labelled-end bodywork, exact paired pins, original assembly and wheel reservations, target metric non-regression, deterministic results, no-end and budget fallback.');
