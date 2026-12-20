const assert=require('node:assert/strict');
const A=require('./instruction-image.js'),R=require('./part-suggestions.js'),M=require('./editor-model.js'),
 P=require('./parts.js');
const supported=P.catalog.filter(p=>p.geometryStatus==='nominal');
assert(supported.length>=30);
assert.equal(R.views.length,5);
assert.match(R.scope,/not an identity probability/);
for(const id of ['32524','2780','3705','10928','64179']){
 const def=P.byId[id],reference=R.renderTemplate(def,0);
 assert(reference&&reference.pixels>6,'missing reference silhouette for '+id);
 assert.equal(reference.mask.length,28*28);
 assert(Number.isFinite(reference.ratio));
 const w=.4*Math.min(1,reference.ratio),h=w/reference.ratio;
 const region={mask:reference.mask,maskSize:28,rect:[.1,.1,w,h],pixels:100,
   status:'colour-region-candidate'};
 const ranked=R.rank(region,{imageWidth:100,imageHeight:100,limit:12});
 assert(ranked.length>0,'no suggestions for '+id);
 assert(ranked.some(x=>x.id===id),'ground-truth CAD geometry absent from suggestions for '+id);
 const correct=ranked.find(x=>x.id===id);
 assert(correct.score>=99.8,id+' matched its own exact projection poorly');
 assert.equal(correct.view,'front');
 assert(correct.maskAgreement>=99);
 assert(ranked.every(x=>x.score>=0&&x.score<=100));
 assert.deepEqual(ranked,R.rank(region,{imageWidth:100,imageHeight:100,limit:12}));
 assert(ranked.every((x,i)=>i===0||ranked[i-1].score>=x.score));
}
const good=R.review({rect:[.1,.1,.5,.3],pixels:500,coverage:.3},
 [{id:'32524',score:90},{id:'32278',score:85}],{imageWidth:200,imageHeight:200});
assert.equal(good.status,'review-required');
assert(good.reasons.some(x=>x.includes('similar shape')));
assert.equal(good.gap,5);
assert.equal(good.requiresHumanCheck,true);
const clearer=R.review({rect:[.1,.1,.5,.3],pixels:500,coverage:.3},
 [{id:'32278',score:93},{id:'2780',score:40}],{imageWidth:200,imageHeight:200});
assert.equal(clearer.status,'tentative-only');
assert.equal(clearer.requiresHumanCheck,true);
assert.equal(R.review(null,[]).status,'no-usable-region');
assert(R.review({rect:[0,.1,.004,.006],pixels:15,coverage:.01},
 [{id:'2780',score:18}],{imageWidth:100,imageHeight:100}).reasons.length>=2);
assert.throws(()=>R.review({rect:[.1,.1,.5,.2],pixels:100},
 [{id:'2780',score:20}],{imageWidth:0}),/Invalid page dimensions/);
const shape=R.renderTemplate(P.byId['32524'],0);
const region={mask:shape.mask,maskSize:28,rect:[.05,.05,.5,.12],pixels:250};
assert.deepEqual(R.rank({...region,pixels:12}),[]);
assert.deepEqual(R.rank({...region,origin:'manual-point'}),[]);
assert.throws(()=>R.rank({...region,mask:new Uint8Array(5)}),/Invalid local image/);
assert.throws(()=>R.rank(region,{imageWidth:0}),/Invalid local image/);
assert.throws(()=>R.rank(region,{limit:20}),/Invalid local image/);
assert.throws(()=>R.renderTemplate(P.byId['3743']),/Only nominal/);
// The real image segmenter supplies occupancy pixels rather than model labels.
const width=40,height=30,data=new Uint8ClampedArray(width*height*4);
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const off=(y*width+x)*4,on=x>=5&&x<27&&y>=11&&y<16;
 data[off]=on?41:255;data[off+1]=on?123:255;data[off+2]=on?170:255;data[off+3]=255;
}
const found=A.region({width,height,data},10,13);
assert(found&&found.mask instanceof Uint8Array);
assert.equal(found.mask.length,784);
assert(found.mask.some(x=>x===1));
const predictions=R.rank(found,{imageWidth:width,imageHeight:height,limit:5});
assert.equal(predictions.length,5);
assert(predictions.every(x=>P.byId[x.id]?.geometryStatus==='nominal'));
assert(predictions.every(x=>!Object.hasOwn(x,'certainty')&&!Object.hasOwn(x,'verified')));
console.log('PASS part-suggestion index: 3D mesh projections, genuine pixel masks, rankings, manual fallback, bad-data guards and no false confidence.');
