const assert=require('node:assert/strict'),Core=require('./car-photo-model'),Scale=require('./car-scale-model'),Mount=require('./car-wheel-mount'),Body=require('./car-scale-bodywork'),C=require('./connections'),M=require('./editor-model'),P=require('./parts');
function photo({a=75,b=250,r=22,top=80,cabin=true}={}){
 const width=320,height=180,data=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<width*height;i++){const x=i%width,y=Math.floor(i/width),body=(x>=20&&x<=300&&y>=top&&y<=115)||(cabin&&x>=100&&x<=225&&y>=45&&y<=87),wheel=[a,b].some(cx=>(x-cx)**2+(y-113)**2<=r*r);data.set(wheel?[20,20,20,255]:body?[200,24,30,255]:[255,255,255,255],i*4);}
 return Core.analyse({width,height,data});
}
const layout=(p,mode,width=1900)=>Mount.attach(Scale.generate(p,p.wheels,{mode,realLengthMm:4600,realWidthMm:width}));
function verify(base,result){
 const b=result.scaleBodywork,extra=result.placements.slice(base.placements.length);
 assert.equal(b.status,'nominal-side-structure');assert.deepEqual(result.placements.slice(0,base.placements.length),base.placements);assert.deepEqual(result.mount,base.mount);assert.deepEqual(result.wheelProposal,base.wheelProposal);
 assert(C.validateAssembly(result.placements).ok);assert(result.validation.ok);assert.equal(result.validation.components.length,1);assert.equal(result.bom.reduce((n,p)=>n+p.quantity,0),result.placements.length);
 assert(result.placements.length<=M.MAX);assert.equal(b.addedParts,extra.length);assert(b.skinParts>0);assert(b.sillPairs>0);assert(b.attempts<=100);
 assert(Mount.screenCladding(base,extra).ok);assert(b.archScreen.ok);assert(!b.physicalFitCertified&&!result.physicalFitCertified&&!result.buildabilityPromoted&&b.staticOnly);
 assert(extra.every(p=>P.byId[p.part].geometryStatus==='nominal'&&p.colour_key==='unspecified'));
 for(const p of extra){
   assert(extra.some(q=>q.part===p.part&&q.position.every((v,i)=>Math.abs(v-(i===2?-p.position[i]:p.position[i]))<1e-8)),'mirrored bodywork');
   const geom=C.place(p);
   if(b.appearance[p.id]==='skin'||b.appearance[p.id]==='support')for(const cell of geom.cells){
     assert(Body.boxFits(base,cell.box,b.appearance[p.id]==='skin'));assert(Body.reserveFits(base,cell.box));
   }
   if(p.part==='2780')assert.equal(result.validation.mates.filter(m=>m.shaft===p.id&&m.type==='pin-joint').length,2);
 }
 for(const row of b.courses){
   assert.equal(row.ids.length,2);assert.equal(row.anchors.length,2);assert(row.anchors[1]-row.anchors[0]>=2);
   for(const id of row.ids){
     const mates=result.validation.mates.filter(m=>m.host===id&&m.type==='pin-joint');
     assert(row.anchors.every(x=>mates.some(m=>result.placements.find(p=>p.id===m.shaft).position[0]===x)));
   }
 }
 for(const arch of b.arches){
   if(arch.status==='spanning-liftarm'){
     const c=b.courses.find(c=>c.ids.includes(arch.crownPartId)),x=arch.centre[0],r=base.wheelProposal.radiusStuds+.5;
     assert(c.xStart-.5<=x-r&&c.xEnd+.5>=x+r);assert(c.anchors[0]<x&&c.anchors[1]>x);assert(c.y-.5>=arch.centre[1]+r-1e-8);
   }else assert.equal(arch.crownPartId,null);
 }
 assert.equal(b.arches.length,4);assert.equal(b.crownCount,b.arches.filter(a=>a.status==='spanning-liftarm').length);
 assert(b.profileSamples.every(s=>s.skinTop===null||s.skinTop<=s.targetTop+1e-8));assert(b.profileSamples.every(s=>s.skinBottom===null||s.skinBottom>=s.targetBottom-1e-8));
 assert.equal(b.coveredStations,b.profileSamples.filter(s=>s.skinTop!==null).length);
 assert(!base.scaleBodywork);
}
const low=photo(),tall=photo({a:90,b:230,top:35,cabin:false});
let lowCrown=0,tallCrown=0;
for(const mode of ['wheel-56','wheel-81','1:12','1:8']){
 const l=layout(low,mode),t=layout(tall,mode),result=Body.refine(l),high=Body.refine(t);
 verify(l,result);verify(t,high);lowCrown+=result.scaleBodywork.crownCount;tallCrown+=high.scaleBodywork.crownCount;
 assert.deepEqual(Body.refine(t),high);
 if(mode==='wheel-56')assert.equal(high.scaleBodywork.crownCount,4);
 if(mode==='wheel-81'||mode==='1:8')assert(high.scaleBodywork.crownCount>=2);
 console.log('PASS '+mode+' side structure: low '+result.scaleBodywork.crownCount+'/4, tall '+high.scaleBodywork.crownCount+'/4 crowns; '+result.scaleBodywork.addedParts+' / '+high.scaleBodywork.addedParts+' added parts.');
}
assert.equal(lowCrown,0);assert(tallCrown>=8);
const otherTall=layout(photo({a:85,b:235,top:40,cabin:false}),'1:12'),otherResult=Body.refine(otherTall);verify(otherTall,otherResult);assert.equal(otherResult.scaleBodywork.crownCount,2);
// Simulated sharply tapered sides with no exterior plane: fail closed
// and retain the entire verified wheel chassis and original BOM.
const base=layout(tall,'wheel-56'),impossible=JSON.parse(JSON.stringify(base));
for(const s of impossible.target.stations)s.planWidth=2;
const original=JSON.stringify(impossible),no=Body.refine(impossible);
assert.equal(no.scaleBodywork.status,'withheld');assert.deepEqual(no.placements,base.placements);assert.deepEqual(no.bom,base.bom);assert.equal(JSON.stringify(impossible),original);
const unmounted=Scale.generate(tall,tall.wheels,{mode:'wheel-56',realLengthMm:4600,realWidthMm:1900});
assert.equal(Body.refine(unmounted).scaleBodywork.status,'withheld');
const damage=JSON.parse(JSON.stringify(base));damage.placements.push({...damage.placements[0],id:'overlap'});
assert.throws(()=>Body.refine(damage),/unresolved/);
assert.throws(()=>Body.refine(Body.refine(base)),/without side bodywork/);
const bad=JSON.parse(JSON.stringify(base));bad.target.stations[1].top=NaN;assert.throws(()=>Body.refine(bad),/Invalid sampled/);
// Reversed taper and nonuniform plan profiles are strict geometric inputs.
const tapered=JSON.parse(JSON.stringify(base));
for(const s of tapered.target.stations)if(s.x<8)s.planWidth=12;
const taperResult=Body.refine(tapered);
if(taperResult.scaleBodywork.status==='nominal-side-structure')verify(tapered,taperResult);
else assert.deepEqual(taperResult.placements,base.placements);
console.log('PASS v0.61: sampled silhouette and taper, symmetry, two-anchor joints, wheel reservation gate, unchanged chassis, bounded budget, real BOM, deterministic crown/fallback and non-certification.');
