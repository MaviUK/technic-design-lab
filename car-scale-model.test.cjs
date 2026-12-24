const assert=require('node:assert/strict'),Core=require('./car-photo-model'),S=require('./car-scale-model'),C=require('./connections'),M=require('./editor-model');
function image(w,h,hit){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)data.set(hit(i%w,Math.floor(i/w))?[180,25,40,255]:[255,255,255,255],i*4);return {width:w,height:h,data};}
const side=Core.analyse(image(320,150,(x,y)=>(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87)||[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2)));
const wheels=side.wheels,front=Core.analyse(image(160,120,(x,y)=>Math.abs(x-80)<(y<48?38:64)&&y>=20&&y<104),{view:'front'}),top=Core.analyse(image(320,165,(x,y)=>x>=20&&x<=300&&Math.abs(y-82)<(x<60?30:x>270?36:64)),{view:'top'}),narrow=Core.analyse(image(160,120,(x,y)=>Math.abs(x-80)<37&&y>=20&&y<104),{view:'front'});
function verify(c){
 assert.equal(c.schema,'technic-car-scale-layout-v1');assert(c.validation.ok);assert(C.validateAssembly(c.placements).ok);assert.equal(c.validation.components.length,1);assert(c.placements.length<M.MAX);
 assert.equal(c.bom.reduce((n,r)=>n+r.quantity,0),c.placements.length);assert(c.placements.every(p=>p.part!=='2997'&&p.part!=='44772'&&p.part!=='41896'&&p.part!=='41897'&&p.part!=='15413'&&p.part!=='56145'&&p.part!=='30648'&&p.part!=='55982'));
 assert(!c.wheelProposal.mounted);assert.equal(c.wheelProposal.centres.length,4);assert.equal(c.physicalFitCertified,false);assert.equal(c.buildabilityPromoted,false);
 assert(c.wheelProposal.nominalEnvelopeGapStuds>=.5);assert.equal(c.target.stations.length,c.dimensions.lengthStuds+1);
 assert(c.dimensions.axlesStuds.every(x=>Number.isInteger(x*2)));assert.equal(c.dimensions.lengthMm,c.dimensions.lengthStuds*8);
 for(const [i,x] of c.dimensions.axlesStuds.entries())assert(Math.abs(x-c.dimensions.sourceAxlesStuds[i])<=.255);
 const l=S.guides(c);assert.equal(l.length,2);assert(l.every(g=>g.lines.length&&g.lines.every(points=>points.length===2&&points.every(p=>p.length===3&&p.every(Number.isFinite)))));
 assert(!JSON.stringify(c).includes('"data":'));assert(!JSON.stringify(c).includes('"columns":'));
}
const small=S.generate(side,wheels,{mode:'wheel-56'}),large=S.generate(side,wheels,{mode:'wheel-81'});
const independent=S.plan(side,wheels,{mode:'wheel-81'});assert.equal(independent.schema,'technic-car-scale-plan-v1');assert(!('railWidthStuds' in independent.dimensions));assert(!('placements' in independent));const saved=JSON.stringify(independent),built=S.build(independent);assert.deepEqual(built,large);assert.equal(JSON.stringify(independent),saved);built.target.stations[0].top+=10;assert.equal(JSON.stringify(independent),saved);assert.throws(()=>S.build({...independent,dimensions:{...independent.dimensions,axlesStuds:[8,3]}}),/valid dimensional/);
verify(small);verify(large);assert(small.dimensions.lengthStuds<large.dimensions.lengthStuds);assert.equal(small.scale.requestedRatio,null);assert.equal(large.scale.effectiveRatio,null);assert.equal(large.wheelProposal.diameterMm,81.6);assert(large.warnings.some(w=>w.includes('assumption')));
assert.deepEqual(S.generate(side,wheels,{mode:'wheel-81'}),large);
const t=S.generate(side,wheels,{mode:'1:8',realLengthMm:4600,realWidthMm:1900}),m=S.generate(side,wheels,{mode:'1:12',realLengthMm:4600,realWidthMm:1900});
verify(t);verify(m);assert.equal(t.dimensions.lengthStuds,72);assert.equal(t.dimensions.lengthMm,576);assert.equal(t.scale.gridLengthErrorMm,1);assert.equal(t.scale.requestedRatio,8);assert.equal(m.dimensions.lengthMm,384);assert.equal(t.target.widthMethod,'user-entered width/length ratio');assert(!t.warnings.some(w=>w.includes('assumption')));assert(t.placements.length>m.placements.length);
const r=S.generate(side,wheels,{mode:'1:8',realLengthMm:4600,realWidthMm:1900,frontEnd:'right'});assert.equal(r.dimensions.frontOverhangStuds,t.dimensions.rearOverhangStuds);
assert.throws(()=>S.generate(side,wheels,{mode:'1:8'}),/actual overall car length/);assert.throws(()=>S.generate(side,wheels,{realWidthMm:1900}),/actual car length as well/);assert.throws(()=>S.generate(side,wheels,{realLengthMm:NaN}),/1500 and 9000/);
assert.throws(()=>S.generate(side,wheels,{frontView:narrow,topView:top}),/disagree/);
const corrected=S.generate(side,wheels,{frontView:narrow,topView:top,realLengthMm:4600,realWidthMm:1900});verify(corrected);assert(corrected.warnings.some(w=>w.includes('takes precedence')));
const multi=S.generate(side,wheels,{frontView:front,topView:top}),reversed=S.generate(side,wheels,{frontView:front,topView:top,topReverse:true});verify(multi);verify(reversed);assert.equal(multi.target.widthMethod,'mean of front and overhead silhouette estimates');assert.equal(multi.target.stations[0].planWidth,reversed.target.stations.at(-1).planWidth);assert(multi.target.stations[0].planWidth<multi.target.stations.at(-1).planWidth);
const nofit=S.generate(side,wheels,{mode:'1:8',realLengthMm:4000,realWidthMm:1800});verify(nofit);
assert.throws(()=>S.generate(side,wheels,{mode:'wheel-81',realLengthMm:9000,realWidthMm:900}),/no supported chassis span/);
assert.throws(()=>S.generate(side,{...wheels,rightX:wheels.leftX+1}),/inconsistent/);
assert.throws(()=>S.generate(side,wheels,{mode:'x'}),/supported scale/);
assert.throws(()=>S.generate(side,wheels,{mode:'1:8',realLengthMm:9000}),/18–100/);
for(let n=16;n<=98;n++){const a=S.segments(n);assert.equal(a.reduce((x,y)=>x+y,0),n);assert(a.every(x=>[5,7,9,11,13,15].includes(x)));}
let count=0;
for(let length=2200;length<=6400;length+=280)for(const scale of ['1:8','1:12']){
 try{const c=S.generate(side,wheels,{mode:scale,realLengthMm:length,realWidthMm:Math.round(length*.43)});verify(c);count++;}catch(e){if(!/18–100 stud|900 and 3500|no supported chassis span/.test(e.message))throw e;}
}
assert(count>=20);
console.log('PASS v0.59 scale layouts: '+count+' measured-length fixtures, four modes, documented wheel candidates distinct from chassis BOM, width disagreement, axle/track/grid/overhang metrics, guide extents, bounded connected liftarm rail and splice variants, explicit limitations.');
