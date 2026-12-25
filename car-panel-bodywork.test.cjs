const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Body=require('./car-scale-bodywork'),Upper=require('./car-scale-upper'),Panels=require('./car-panel-bodywork'),C=require('./connections'),M=require('./editor-model'),P=require('./parts');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const photo=Core.analyse({width,height,data});
const raw=(id,part,position,axis=[0,0,1],along=[1,0,0])=>({id,part,position,axis,along,colour_key:'unspecified'});
for(const [id,n,w] of [['71709',7,3],['15458',11,3],['64782',11,5]]){
 const p=C.place(raw('panel',id,[0,0,0]));assert.equal(p.cells.length,n*w);
 assert.equal(p.ports.filter(t=>t.axis[2]===1).length,4);
 for(const x of [-(n-3)/2,(n-3)/2])for(const y of [-(w-1)/2,(w-1)/2])assert(p.ports.some(t=>t.axis[2]===1&&t.center[0]===x&&t.center[1]===y));
 assert(!p.ports.some(t=>t.axis[2]===1&&t.center[0]===0&&t.center[1]===0));
 const flatMesh=M.mesh(P.byId[id]);assert(flatMesh.positions.length>0);
}
const curved=C.place(raw('curve','11954',[0,0,0]));assert.equal(curved.cells.length,66);assert.equal(curved.ports.length,10);
assert.deepEqual(curved.ports.filter(t=>t.center[1]===0).map(t=>t.center),[-3,-1,1,3].map(x=>[x,0,0]));
let curvedCount=0;
for(const mode of ['wheel-56','wheel-81','1:12','1:8']){
 const base=Mount.attach(Scale.generate(photo,photo.wheels,{mode,realLengthMm:4600,realWidthMm:1900,frontEnd:'left'})),
   ready=Upper.assemble(base,{preferPanels:true}),r=Panels.refine(ready),p=r.panelBodywork;
 assert.deepEqual(r.placements.slice(0,base.placements.length),base.placements);assert.deepEqual(r.mount,base.mount);assert(!base.panelBodywork);
 assert(r.placements.length<=M.MAX);assert.equal(r.bom.reduce((n,x)=>n+x.quantity,0),r.placements.length);
 const v=C.validateAssembly(r.placements);assert(v.ok);assert.equal(v.components.length,1);
 assert(Mount.screenCladding(base,r.placements.slice(base.placements.length)).ok);
 assert.equal(r.upperBodywork.acceptedModules,3);assert.equal(r.scaleBodywork.status,'nominal-side-structure');
 assert.equal(p.status,'nominal-panelled');assert(p.count>0);assert.equal(p.count,p.panelIds.length);
 assert.equal(r.physicalFitCertified,false);assert.equal(r.buildabilityPromoted,false);assert.equal(p.physicalFitCertified,false);
 for(const id of p.panelIds){
   const raw=r.placements.find(a=>a.id===id),q=C.place(raw);
   assert(['panel','curved-panel'].includes(q.def.kind));assert(q.cells.every(c=>Body.boxFits(base,c.box,true)&&Body.reserveFits(base,c.box)));
   const mates=v.mates.filter(m=>m.host===id&&m.type==='pin-joint');assert.equal(mates.length,q.def.kind==='panel'?4:2);
   assert(mates.every(m=>v.mates.filter(t=>t.shaft===m.shaft&&t.type==='pin-joint').length===2));
   assert.equal(raw.colour_key,'unspecified');
 }
 for(const id of p.curved.panelIds){const q=r.placements.find(a=>a.id===id);assert(r.placements.some(a=>a.part===q.part&&a.position[0]===q.position[0]&&a.position[1]===q.position[1]&&a.position[2]===-q.position[2]));}
 curvedCount+=p.curved.count;assert.deepEqual(Panels.refine(ready),r);assert(!ready.panelBodywork.curved);
 console.log('PASS '+mode+': '+p.count+' distinct panels ('+p.curved.count+' curved), '+r.placements.length+' total parts, three upper regions, fixed wheels and side structure retained.');
}
assert(curvedCount>0);
const unmounted=Scale.generate(photo,photo.wheels,{mode:'wheel-56',realLengthMm:4600,realWidthMm:1900}),fallback=Panels.refine(Upper.assemble(unmounted,{preferPanels:true}));assert.equal(fallback.panelBodywork.status,'withheld');assert.deepEqual(fallback.placements,unmounted.placements);
const base=Mount.attach(unmounted),narrow=JSON.parse(JSON.stringify(base));for(const s of narrow.target.stations)s.planWidth=2;const failed=Panels.refine(Upper.assemble(narrow,{preferPanels:true}));assert.equal(failed.panelBodywork.status,'withheld');assert.deepEqual(failed.placements,base.placements);
console.log('PASS v0.63 source-checked panel mounting coordinates, conservative curved reservation, exact pin seating, part limit, deterministic placement, unchanged chassis, paint-only colours and fail-closed fallback.');
