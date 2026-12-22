const assert=require('node:assert/strict'),Core=require('./car-photo-model'),M=require('./editor-model'),P=require('./parts');
function fixture({roof='coupe',colour=[200,24,30],transparent=false,wheels=true,clipped=false,clutter=false}={}){
 const width=320,height=150,data=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<width*height;i++){
   const x=i%width,y=Math.floor(i/width),lo=clipped?0:20,base=x>=lo&&x<=300&&y>=83&&y<=108,
     cabin=roof==='coupe'?(x>=100&&x<=225&&y>=53&&y<=88):roof==='suv'?(x>=75&&x<=273&&y>=34&&y<=88):(x>=112&&x<=190&&y>=77&&y<=88),
     tyre=wheels&&[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2),
     foreground=base||cabin||tyre;
   const rgb=tyre?[20,20,20]:foreground?colour:clutter?[(x*31+y)%255,(x+y*13)%255,(x*7+y*19)%255]:[255,255,255];
   data.set([...rgb,(!foreground&&transparent)?0:255],i*4);
 }
 return {width,height,data};
}
const p=Core.analyse(fixture());assert.equal(p.bounds.width,281);assert(p.wheels);assert(Math.abs(p.wheels.leftX-75)<2);assert(Math.abs(p.wheels.rightX-250)<2);assert(Math.abs(p.wheels.diameter-44)<3);assert.deepEqual(p.colour,[200,24,30]);
const designs=[];
for(const roof of ['coupe','suv','low']){
 const a=Core.analyse(fixture({roof,transparent:roof==='suv'}));assert(a.wheels);
 for(const bodyWidth of [4,6]){
   const r=Core.generate(a,a.wheels,{bodyWidth});assert(r.placements.length<=M.MAX);assert(r.validation.ok,JSON.stringify(r.validation.issues));assert.equal(r.validation.components.length,1);assert.equal(r.placements.filter(x=>x.part==='55982').length,4);assert.equal(r.placements.filter(x=>x.part==='30648').length,4);
   assert(r.placements.every(x=>P.byId[x.part].geometryStatus==='nominal'));assert.equal(r.physicalFitCertified,false);assert(r.placements.every(x=>x.colour_key==='unspecified'));assert.deepEqual(r.bom,M.bom(r.placements));assert(!JSON.stringify(r).includes('"data"'));
   assert(r.profile.meanAbsoluteHeightDifferenceStuds>=0);if(bodyWidth===6)designs.push(r);
 }
}
assert(designs[1].dimensions.heightStuds>designs[0].dimensions.heightStuds);assert(designs[2].dimensions.heightStuds<designs[0].dimensions.heightStuds);
assert.notDeepEqual(designs[0].placements,designs[1].placements);
const a=Core.analyse(fixture({wheels:false}));assert.equal(a.wheels,null);assert.throws(()=>Core.generate(a,a.wheels),/Mark both/);
assert.throws(()=>Core.analyse(fixture({clipped:true})),/clipped/);
assert.throws(()=>Core.analyse(fixture({clutter:true})),/varied/);
assert.throws(()=>Core.generate(p,{leftX:75,rightX:80,diameter:44}),/inconsistent/);
assert.throws(()=>Core.generate(p,p.wheels,{bodyWidth:10}),/body width/);
assert.throws(()=>Core.analyse(fixture(),{tolerance:200}),/sensitivity/);
const altered=Core.generate(p,{leftX:80,rightX:240,diameter:44,method:'manual'},{bodyWidth:6,colour:[3,4,5]});
assert.equal(altered.source.wheels.method,'manual');assert.deepEqual(altered.assumptions.colourPreviewOnly,[3,4,5]);assert.notEqual(altered.dimensions.wheelbaseStuds,designs[0].dimensions.wheelbaseStuds);
console.log('PASS v0.56 photo concepts: synthetic coupe/SUV/low silhouettes, transparent and plain backgrounds, corrected wheel landmarks, different roof geometry, four modelled wheels, exact BOM, connected nominal assemblies, unsupported/clipped/cluttered image rejection, no image pixels exported or physical certification.');
