const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Body=require('./car-scale-bodywork'),U=require('./car-scale-upper'),C=require('./connections'),M=require('./editor-model'),P=require('./parts');
function photo(flat=false){
 const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=(flat?52:80)&&y<=108)||(!flat&&x>=100&&x<=225&&y>=45&&y<=87),wheel=(flat?[90,230]:[75,250]).some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
 return Core.analyse({width,height,data});
}
const p=photo(),layout=(profile,mode,frontEnd='left')=>Mount.attach(Scale.generate(profile,profile.wheels,{mode,realLengthMm:4600,realWidthMm:1900,frontEnd}));
function verify(base,result){
 const u=result.upperBodywork,b=result.scaleBodywork,extra=result.placements.slice(base.placements.length);
 assert.deepEqual(result.placements.slice(0,base.placements.length),base.placements);
 assert.deepEqual(result.mount,base.mount);assert.deepEqual(result.wheelProposal,base.wheelProposal);assert(!base.upperBodywork&&!base.scaleBodywork);
 assert(result.placements.length<=M.MAX);assert.equal(result.bom.reduce((n,p)=>n+p.quantity,0),result.placements.length);
 const review=C.validateAssembly(result.placements);assert(review.ok);assert.equal(review.components.length,1);assert(Mount.screenCladding(base,extra).ok);
 assert.equal(result.physicalFitCertified,false);assert.equal(result.buildabilityPromoted,false);assert.equal(u.physicalFitCertified,false);assert(u.staticOnly);
 assert(extra.every(p=>P.byId[p.part].geometryStatus==='nominal'&&p.colour_key==='unspecified'));
 for(const p of extra.filter(p=>p.id.startsWith('upper-')))if(p.position[2]!==0&&!(p.id.includes('-cross-')&&!p.id.includes('-pin-')))assert(extra.some(q=>q.part===p.part&&q.position[0]===p.position[0]&&q.position[1]===p.position[1]&&q.position[2]===-p.position[2]),'mirrored placements');
 if(u.status==='nominal-upper-contours'){
   assert(u.archScreen.ok);assert.equal(u.acceptedModules,u.modules.filter(m=>m.status==='nominal-connected').length);assert.equal(u.addedParts,extra.filter(p=>p.id.startsWith('upper-')).length);assert(u.trials<=180);
   for(const m of u.modules.filter(m=>m.status==='nominal-connected')){
     assert(m.anchorXs[1]-m.anchorXs[0]>=2);assert.equal(m.skinPartIds.length,5);assert.equal(m.partIds.length,m.skinPartIds.length+m.supportPartIds.length+m.pinIds.length);
     assert(m.partIds.every(id=>result.placements.some(p=>p.id===id)));
     for(const id of m.pinIds)assert.equal(review.mates.filter(a=>a.shaft===id&&a.type==='pin-joint').length,2);
     for(const id of m.skinPartIds){const q=C.place(result.placements.find(p=>p.id===id));assert(q.cells.every(c=>Body.boxFits(base,c.box,true)));assert(review.mates.filter(a=>a.host===id&&a.type==='pin-joint').length>=2);}
     for(const id of m.supportPartIds){const q=C.place(result.placements.find(p=>p.id===id));assert(q.cells.every(c=>Body.boxFits(base,c.box,false)));}
   }
   assert.equal(u.coveredStations,u.profileSamples.filter(a=>a.modelTop!==null).length);
   assert(u.profileSamples.every(a=>a.modelTop===null||a.modelTop<=a.targetTop+1e-7));
   assert(u.profileSamples.every(a=>a.modelWidth===null||a.modelWidth<=base.target.stations[a.x].planWidth+1e-7));
   assert(u.meanTopGapStuds>=0);
 }
 if(b?.status==='nominal-side-structure')assert(b.archScreen.ok);
 if(result.bodyStrategy){assert.equal(result.bodyStrategy.comparedOrders,2);assert.equal(result.bodyStrategy.alternatives.length,2);}
}
for(const mode of ['wheel-56','wheel-81','1:12','1:8']){
 const base=layout(p,mode),r=U.assemble(base);verify(base,r);
 assert.equal(r.upperBodywork.acceptedModules,3);assert.equal(r.scaleBodywork.status,'nominal-side-structure');
 assert(r.upperBodywork.plan.distinctCabin);assert(r.upperBodywork.plan.windscreen);assert.equal(r.upperBodywork.plan.windscreen.actualPart,false);
 assert.equal(U.guides(r).length,1);assert.equal(U.guides(r)[0].lines.length,4);
 assert(U.guides(r)[0].lines.flat(2).every(Number.isFinite));
 assert.deepEqual(U.assemble(base),r);
 assert(!JSON.stringify(r).includes('"data":'));
 console.log('PASS '+mode+': '+r.upperBodywork.acceptedModules+'/3 upper contours and '+r.scaleBodywork.sillPairs+' sill pairs; '+r.placements.length+' actual pieces; '+r.bodyStrategy.order+'.');
}
const left=layout(p,'wheel-56','left'),right=layout(p,'wheel-56','right'),l=U.regions(left),r=U.regions(right);
assert.equal(l.bands[0].role,'bonnet');assert.equal(r.bands[0].role,'boot');assert.equal(l.bands[2].role,'boot');assert.equal(r.bands[2].role,'bonnet');
assert(l.windscreen.lowerStation<l.windscreen.upperStation);assert(r.windscreen.lowerStation>r.windscreen.upperStation);
const flat=layout(photo(true),'wheel-81'),flatResult=U.assemble(flat);verify(flat,flatResult);assert(!flatResult.upperBodywork.plan.distinctCabin);assert.equal(flatResult.upperBodywork.plan.windscreen,null);assert.deepEqual(U.guides(flatResult),[]);
const invalid=JSON.parse(JSON.stringify(left));for(const s of invalid.target.stations)s.planWidth=2;
const before=JSON.stringify(invalid),no=U.assemble(invalid);assert.equal(no.upperBodywork.status,'withheld');assert.equal(no.scaleBodywork.status,'withheld');assert.deepEqual(no.placements,left.placements);assert.deepEqual(no.bom,left.bom);assert.equal(JSON.stringify(invalid),before);
const unmounted=Scale.generate(p,p.wheels,{mode:'wheel-56',realLengthMm:4600,realWidthMm:1900}),fallback=U.assemble(unmounted);
assert.equal(fallback.upperBodywork.status,'withheld');assert.deepEqual(fallback.placements,unmounted.placements);
const damaged=JSON.parse(JSON.stringify(left));damaged.placements.push({...damaged.placements[0],id:'overlap'});assert.throws(()=>U.refine(damaged),/unresolved/);
assert.throws(()=>U.refine(U.refine(left)),/without upper/);
assert.throws(()=>Body.refine(left,{maxParts:3}),/Invalid side structure part budget/);
const taper=JSON.parse(JSON.stringify(left));for(const s of taper.target.stations)if(s.x<12||s.x>35)s.planWidth=10;const tapered=U.assemble(taper);verify(taper,tapered);
console.log('PASS v0.62: nominal upper contours, two supported anchoring styles, full independent pin and tyre checks, sampled target, symmetry, exact BOM, no actual glazing, reversed front direction, flat profile, tapered and withheld fallback, bounded comparison and unchanged chassis.');

// Synthetic shallow fastback: the sloping rear shoulder enters the
// conventional deck sample, hiding the rise unless the outer deck is used.
const profileShape=[[0,3],[5,8],[12,8],[18,11],[22,11],[26,10.3],[29,9.4],[32,8],[35,7]];
const h=x=>{let k=profileShape.findIndex(p=>p[0]>=x);if(k<=0)return profileShape[0][1];const [a,b]=profileShape.slice(k-1,k+1);return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);};
const fast={...left,dimensions:{...left.dimensions,lengthStuds:35},target:{...left.target,stations:Array.from({length:36},(_,x)=>({x,top:h(x),bottom:0,planWidth:11}))}};
const fastRegion=U.regions(fast);console.log('Synthetic fastback',fastRegion.method,fastRegion.reference);
assert(fastRegion.distinctCabin);assert(fastRegion.method.includes('outer-shoulder'));assert(fastRegion.windscreen);
const fastRev=U.regions({...fast,source:{...fast.source,frontEnd:'right'}});assert.equal(fastRev.bands[0].role,'boot');assert.equal(fastRev.bands[2].role,'bonnet');
const bump=U.regions({...fast,target:{...fast.target,stations:fast.target.stations.map(s=>({...s,top:s.x===20?11:8}))}});assert(!bump.distinctCabin);
