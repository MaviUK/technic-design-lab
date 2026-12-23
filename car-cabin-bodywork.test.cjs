const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Accuracy=require('./car-accuracy'),Cabin=require('./car-cabin-bodywork'),C=require('./connections'),Shape=require('./car-shape-review'),M=require('./editor-model');
function synthetic(fastback){
 const width=320,height=150,data=new Uint8ClampedArray(width*height*4),pts=[[20,65],[110,65],[151,35],[190,35],[263,62],[300,65]];
 for(let i=0;i<width*height;i++){
   const x=i%width,y=Math.floor(i/width);let roof;
   if(fastback){roof=65;for(let k=1;k<pts.length;k++){const [a,b]=pts[k-1],[c,d]=pts[k];if(x>=a&&x<=c){roof=b+(x-a)/(c-a)*(d-b);break;}}}
   else roof=x<100?80:x<145?80-(x-100)*.78:x<205?45:x<235?45+(x-205)*35/30:80;
   const body=x>=20&&x<=300&&y>=roof&&y<=(fastback?110:108),wheel=(fastback?[71,242]:[75,250]).some(cx=>(x-cx)**2+(y-(fastback?104:106))**2<=(fastback?26:22)**2);
   data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);
 }
 return Core.analyse({width,height,data});
}
const cue={features:[{role:'side-window',view:'side',box:{left:.38,top:.05,width:.33,height:.22}}]};
let outcomes=[];
for(const fastback of [true,false]){
 const profile=synthetic(fastback),base=Mount.attach(Scale.generate(profile,profile.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:fastback?2240:1900})),layout=Accuracy.assemble(base),before=JSON.stringify(layout),res=Cabin.refine(layout,cue),r=res.cabinBodywork,v=C.validateAssembly(res.placements);
 assert.equal(JSON.stringify(layout),before);assert.deepEqual(res.placements.slice(0,layout.placements.length),layout.placements);assert.deepEqual(res.mount,layout.mount);
 assert(v.ok);assert.equal(v.components.length,1);assert.equal(res.placements.length,res.bom.reduce((n,p)=>n+p.quantity,0));assert.equal(r.addedParts,res.placements.length-layout.placements.length);assert.equal(r.physicalFitCertified,false);assert(res.placements.length<=M.MAX);assert(r.trials<=96);
 assert.equal(r.plan.regions.length,2);const [front,rear]=r.plan.regions;assert.equal(front.role,'windscreen');assert.equal(rear.role,'rear-window');assert(front.foot[0]<front.crest[0]);assert(rear.foot[0]>rear.crest[0]);assert(front.sideWindowEdgeStuds!==null);assert.equal(Cabin.guides(res).length,2);
 if(fastback){assert(front.angleDegrees>rear.angleDegrees);assert(r.pairs.length>0,'Fastback must add a real mirrored slope');}else{assert(rear.angleDegrees>front.angleDegrees);assert(r.roofRails.length>0,'Notchback must add a real raised roof rail');}
 const mirrored=Cabin.plan({...layout,source:{...layout.source,frontEnd:'right'}},cue);assert.equal(mirrored.regions[0].role,'rear-window');assert.equal(mirrored.regions[1].role,'windscreen');
 const added=res.placements.slice(layout.placements.length);assert(Mount.screenCladding(layout,added).ok);assert.equal(r.partIds.length,added.length);
 const m0=Shape.review(layout),m1=Shape.review(res);assert(m1.meanOverlapPercent>=m0.meanOverlapPercent);assert(m1.side.intersectionOverUnionPercent>=m0.side.intersectionOverUnionPercent);assert(m1.top.intersectionOverUnionPercent>=m0.top.intersectionOverUnionPercent);
 for(const p of added){if(p.part==='2780')assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);if(p.part==='3040b')assert.equal(v.mates.filter(m=>m.host===p.id&&m.type==='stud-clutch').length,2);}
 for(const ids of [...r.pairs.map(p=>p.slopeIds),...r.roofRails.map(p=>p.railIds)]){const [a,b]=ids.map(i=>added.find(p=>p.id===i));assert.equal(a.part,b.part);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]]);}
 const capped=Cabin.refine(layout,cue,{maxParts:layout.placements.length});assert.deepEqual(capped.placements,layout.placements);assert.equal(capped.cabinBodywork.addedParts,0);
 assert.equal(Cabin.refine({...layout,upperBodywork:{...layout.upperBodywork,plan:{distinctCabin:false}}},cue).cabinBodywork.status,'withheld');
 outcomes.push((fastback?'fastback':'notchback')+': '+front.angleDegrees+'° front / '+rear.angleDegrees+'° rear; '+r.addedParts+' connected pieces');
}
console.log('PASS cabin contours, guide-only glazing, exact pins/studs, symmetric roofs, budgets and distinct fastback/notchback transitions: '+outcomes.join('; '));
