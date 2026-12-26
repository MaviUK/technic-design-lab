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
// Internal catalogue growth must not change the externally supplied map cap.
assert(supported.length>100);
const last=supported.at(-1),lastTemplate=R.renderTemplate(last,0);
assert(lastTemplate);
const enlargedRegion={mask:lastTemplate.mask,maskSize:28,rect:[0,0,.4,.4/lastTemplate.ratio],pixels:100};
const allTemplates=new Map(supported.map(def=>[def.id,R.views.map((_,i)=>{
 try{return R.renderTemplate(def,i);}catch{return null;}
}).filter(Boolean)]));
const perPart=[...allTemplates].flatMap(([id,templates])=>R.rankExtra(enlargedRegion,new Map([[id,templates]]),{limit:12}));
perPart.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
assert.deepEqual(R.rank(enlargedRegion,{limit:12}),perPart.slice(0,12));
assert.throws(()=>R.rankExtra(enlargedRegion,allTemplates,{limit:12}),/bounded/);
console.log('PASS part-suggestion index: 3D mesh projections, genuine pixel masks, rankings, manual fallback, bad-data guards and no false confidence.');
