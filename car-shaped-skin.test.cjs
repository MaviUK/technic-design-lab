const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Skin=require('./car-exterior-skin'),C=require('./connections');
const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87),wheel=[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
const p=Core.analyse({width,height,data}),base=Mount.attach(Scale.generate(p,p.wheels,{mode:'wheel-56',frontEnd:'left',realLengthMm:4600,realWidthMm:1900}));
assert.equal(base.mount.status,'nominal-mounted');


const M=require('./editor-model'),Body=require('./car-scale-bodywork'),Shape=require('./car-shape-review');
function audit(input,kind){
 const snapshot=JSON.stringify(input),out=Skin.refineShaped(input,{features:[]}),r=out.shapedSkin;
 assert.equal(JSON.stringify(input),snapshot);
 assert.equal(r.status,'nominal-exterior-skin');assert.equal(r.groups.length,1);assert.equal(r.groups[0].mode,kind);assert.equal(r.addedParts,6);
 assert.equal(r.physicalFitCertified,false);assert(r.trials<=90);assert.deepEqual(out.placements.slice(0,input.placements.length),input.placements);assert.deepEqual(out.mount,input.mount);assert.deepEqual(out.bom,M.bom(out.placements));
 const v=C.validateAssembly(out.placements),by=new Map(out.placements.map(p=>[p.id,p]));assert(v.ok);assert(Mount.screenCladding(input,out.placements.slice(input.placements.length)).ok);
 const [a,b]=r.groups[0].skinIds.map(id=>by.get(id));assert.equal(a.part,b.part);assert.deepEqual(a.position,[b.position[0],b.position[1],-b.position[2]]);
 for(const p of [a,b]){assert(Skin.isBodyPaint(out,p));assert(C.place(p).cells.every(c=>Body.boxFits(input,c.box,true)&&Body.reserveFits(input,c.box)));assert.equal(v.mates.filter(m=>m.host===p.id&&m.type==='pin-joint').length,2);}
 for(const p of out.placements.slice(input.placements.length).filter(p=>p.part==='2780'))assert.equal(v.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);
 assert(r.after.every((x,i)=>x.samples===r.before[i].samples&&x.cladSamples>=r.before[i].cladSamples&&x.nearSamples>=r.before[i].nearSamples));
 const before=Shape.review(input),after=Shape.review(out);assert(after.side.intersectionOverUnionPercent>=before.side.intersectionOverUnionPercent&&after.top.intersectionOverUnionPercent>=before.top.intersectionOverUnionPercent);
 assert.deepEqual(Skin.refineShaped(input,{features:[]}).placements,out.placements);
 const capped=Skin.refineShaped(input,{features:[]},{maxParts:input.placements.length});assert.deepEqual(capped.placements,input.placements);assert.equal(capped.shapedSkin.status,'withheld');
 return out;
}
// Controlled deck test: explicitly supplied low deck profile and long
// region, not claimed to be automatic photo-derived identification.
const deck=structuredClone(base);
deck.target.stations=deck.target.stations.map(p=>({...p,top:5.3,bottom:0,planWidth:18.5}));
deck.upperBodywork={plan:{bands:[{role:'boot',start:20,end:34}]}};
const dc=audit(deck,'mirrored-curved-deck'),dr=dc.shapedSkin;assert(dr.after[2].cladSamples>dr.before[2].cladSamples);
assert(dr.groups[0].skinIds.every(id=>dc.placements.find(p=>p.id===id).part==='5427'));
// Separate original high-bodied wheel-arch fixture with a real connected
// support scaffold on the unchanged mounted base, not artificial ports.
const arch=structuredClone(base);arch.dimensions.heightStuds=16;
arch.target.stations=arch.target.stations.map(p=>({...p,top:16,bottom:0,planWidth:18.5}));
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

const ac=audit(arch,'mirrored-mudguard'),ar=ac.shapedSkin;
assert(ar.after.slice(0,2).every((x,i)=>x.cladSamples>ar.before[i].cladSamples));
for(const id of ar.groups[0].skinIds){const part=ac.placements.find(p=>p.id===id);assert.equal(part.part,'42545');assert.equal(part.position[0],37);}
const tooLow=structuredClone(arch);tooLow.target.stations=tooLow.target.stations.map(p=>({...p,top:7.5}));
const rejected=Skin.refineShaped(tooLow,{features:[]});assert.equal(rejected.shapedSkin.status,'withheld');assert.deepEqual(rejected.placements,tooLow.placements);
console.log('Shaped skin controlled fixtures: mirrored 5427 curved deck and 42545 mudguard, exact seats, nominal envelope, static tyre reservation and deterministic fallback. Clad samples:',dr.after[2].cladSamples-dr.before[2].cladSamples,ar.after[0].cladSamples-ar.before[0].cladSamples,ar.after[1].cladSamples-ar.before[1].cladSamples);
