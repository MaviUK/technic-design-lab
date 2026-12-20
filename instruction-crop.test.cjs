const assert=require('node:assert/strict');
const C=require('./instruction-crop.js'),A=require('./instruction-image.js'),
  R=require('./part-suggestions.js'),P=require('./parts.js'),
  S=require('./source-study.js'),I=require('./step-import.js');
const width=120,height=70,data=new Uint8ClampedArray(width*height*4);
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const j=(y*width+x)*4,on=x>=22&&x<99&&y>=27&&y<36;
 data[j]=on?(x<58?43:103):224;
 data[j+1]=on?(x<58?47:114):224;
 data[j+2]=on?(x<58?50:118):224;
 data[j+3]=255;
}
const image={width,height,data};
const crop=C.crop(image,16,22,105,42);
assert(crop);
assert.equal(crop.origin,'manual-foreground');
assert.equal(crop.maskSize,28);
assert.equal(crop.mask.length,784);
assert.equal(crop.pixels,77*9);
assert(Math.abs(crop.rect[0]-22/120)<.000002);
assert(Math.abs(crop.rect[1]-27/70)<.000002);
assert(crop.contrast>100);
assert.equal(crop.quality,'candidate-only');
assert.equal(crop.background[0],224);
assert.equal(crop.status,'unverified-foreground-candidate');
assert(crop.mask.reduce((n,x)=>n+x,0)>20);
assert.deepEqual(C.crop(image,105,42,16,22).rect,crop.rect);
const old=A.region(image,30,30);
assert(old);
assert(old.pixels<crop.pixels,'single colour should capture only a shaded part face');
const ranked=R.rank(crop,{imageWidth:width,imageHeight:height,limit:5});
assert.equal(ranked.length,5);
assert(ranked.every(x=>P.byId[x.id]?.geometryStatus==='nominal'));
assert(ranked.every(x=>Number.isFinite(x.projectionAgreement)));
assert(ranked.every(x=>!Object.hasOwn(x,'certainty')&&!Object.hasOwn(x,'probability')));
const blank=new Uint8ClampedArray(60*60*4);
for(let k=0;k<blank.length;k+=4){blank[k]=blank[k+1]=blank[k+2]=224;blank[k+3]=255;}
assert.equal(C.crop({width:60,height:60,data:blank},5,5,40,40),null);
assert.throws(()=>C.crop(image,4,4,6,6),/at least 8/);
assert.throws(()=>C.crop(image,0,0,50,50,{threshold:200}),/Invalid local image/);
assert.throws(()=>C.crop({width:120,height:70,data:new Uint8Array(30)},12,12,40,40),/Invalid local image/);
const study=I.demo();
study.steps[0].annotations=[{
 placementId:study.steps[0].add[0].id,
 imageRef:'privately-uploaded-instruction-page.png',
 rect:crop.rect,origin:'manual-foreground',status:'certified'
}];
const imported=I.parse(study);
assert.equal(imported.record.steps[0].annotations[0].origin,'manual-foreground');
assert.equal(imported.record.steps[0].annotations[0].status,'unverified-annotation');
assert.equal(imported.readyForPublicLearning,false);
console.log('PASS multi-shade foreground extraction, real-page inspired grey figure vs background, synthetic ranking, fallback, untrusted source status.');