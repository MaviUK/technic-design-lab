const assert=require('node:assert/strict'),Core=require('./car-photo-model'),M=require('./editor-model');
function image(w,h,hit,transparent=false){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){const on=hit(i%w,Math.floor(i/w));data.set(on?[170,20,45,255]:[255,255,255,transparent?0:255],i*4);}return {width:w,height:h,data};}
const side=Core.analyse(image(320,150,(x,y)=>(x>=20&&x<=300&&y>=80&&y<=108)||(x>=100&&x<=225&&y>=45&&y<=87)||[75,250].some(cx=>(x-cx)**2+(y-106)**2<=22**2)));
const top=Core.analyse(image(320,165,(x,y)=>x>=20&&x<=300&&Math.abs(y-82)<(x<60?30:x>270?36:64),true),{view:'top'});
const front=Core.analyse(image(160,120,(x,y)=>Math.abs(x-80)<(y<48?38:64)&&y>=20&&y<104),{view:'front'});
assert.equal(top.columns.length,281);assert.equal(front.rows.length,84);
const prop=Core.proportions(side,side.wheels,{frontView:front,topView:top});assert(prop.consistent);assert.equal(prop.automaticWidth,6);assert.equal(prop.frontOverallWidthStuds,9.04);assert.equal(prop.topOverallWidthStuds,9.04);
const onlySide=Core.generate(side,side.wheels,{bodyWidth:'auto'});assert.equal(onlySide.dimensions.widthStuds,6);
const multi=Core.generate(side,side.wheels,{bodyWidth:'auto',frontView:front,topView:top});
assert(multi.validation.ok,JSON.stringify(multi.validation.issues));assert.equal(multi.assumptions.deckWidthStuds,4);assert.equal(multi.dimensions.overallWidthStuds,9.75);assert.equal(multi.profile.bodyCourseWidthsStuds[0],4);assert(multi.profile.bodyCourseWidthsStuds.includes(6));assert(multi.profile.meanAbsolutePlanWidthDifferenceStuds>=0);assert(!('columns' in multi.source.topView));assert(!JSON.stringify(multi).includes('"data"'));assert.equal(multi.physicalFitCertified,false);
assert.notDeepEqual(multi.placements,onlySide.placements);
const flip=Core.generate(side,side.wheels,{bodyWidth:'auto',frontView:front,topView:top,topReverse:true});
assert.deepEqual(flip.profile.orthogonal.sourceWidths,multi.profile.orthogonal.sourceWidths.slice().reverse());assert.deepEqual(flip.profile.bodyCourseWidthsStuds,multi.profile.bodyCourseWidthsStuds.slice().reverse());assert(flip.validation.ok);
const tallNarrow=Core.analyse(image(160,120,(x,y)=>Math.abs(x-80)<37&&y>=20&&y<104),{view:'front'});
assert(!Core.proportions(side,side.wheels,{frontView:tallNarrow,topView:top}).consistent);
assert.throws(()=>Core.generate(side,side.wheels,{bodyWidth:'auto',frontView:tallNarrow,topView:top}),/disagree/);
const manual=Core.generate(side,side.wheels,{bodyWidth:4,frontView:tallNarrow,topView:top});assert(manual.profile.warnings.some(w=>w.includes('disagree')));assert(manual.validation.ok);
assert.throws(()=>Core.generate(side,side.wheels,{topView:front}),/Invalid top/);
assert.throws(()=>Core.analyse(image(320,100,(x,y)=>x>=20&&x<=300&&y>=20&&y<80),{view:'front'}),/unsuitable front/);
// Test every supported model length/width and several wheel positions near deck seams.
for(const diam of [70,53,47,42,38,35]){
 const w={leftX:75,rightX:250,diameter:diam};
 // On long models, vary locations to exercise seam-bearing reuse.
 for(const width of [4,6,8]){
   const model=Core.generate(side,w,{bodyWidth:width,topView:top});assert(model.validation.ok,JSON.stringify({diam,width,issues:model.validation.issues}));assert(model.placements.length<=M.MAX);
   for(const x of [110,132,145]){
     const wheels={leftX:x,rightX:255,diameter:diam};
     const m=Core.generate(side,wheels,{bodyWidth:width,topView:top});assert(m.validation.ok,JSON.stringify({diam,width,x,issues:m.validation.issues}));
   }
 }
}
console.log('PASS v0.57 orthogonal silhouettes: independent scales, front/top agreement, width quantisation and mismatch control, orientation reversal, real taper placements, six lengths × three widths, seam/bearing stress, privacy and no physical approval.');
