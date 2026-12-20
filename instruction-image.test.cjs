const assert=require('node:assert/strict');
const A=require('./instruction-image.js');
const I=require('./step-import.js');
const S=require('./source-study.js');
const width=40,height=30,data=new Uint8ClampedArray(width*height*4);
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
 const i=(y*width+x)*4,region=(x>=6&&x<16&&y>=8&&y<18);
 data[i]=region?30:255;data[i+1]=region?126:255;data[i+2]=region?172:255;data[i+3]=255;
}
const hit=A.region({data,width,height},10,12);
assert(hit);
assert.equal(hit.pixels,100);
assert.deepEqual(hit.rect,[.15,.266667,.25,.333333]);
assert.deepEqual(hit.colour,[30,126,172]);
assert.equal(hit.status,'colour-region-candidate');
assert.equal(A.region({data,width,height},0,0),null);
assert.equal(A.region({data,width,height},-1,-1),null);
assert.deepEqual(A.pointBox(20,15,40,30),[.485,.485,.03,.03]);
assert.throws(()=>A.pointBox(0,0,0,20),/Invalid image marker/);
assert.throws(()=>A.region({data,width:40,height:29},0,0),/Invalid or oversized/);
assert.throws(()=>A.region({data,width,height},0,0,{tolerance:200}),/Invalid region sensitivity/);
const blank=new Uint8ClampedArray(20*20*4).fill(255);
assert.equal(A.region({data:blank,width:20,height:20},10,10),null);
const demo=I.demo(),first=demo.steps[0].add[0];
demo.steps[0].annotations=[{placementId:first.id,imageRef:'manual-book-step-1.png',
 rect:hit.rect,origin:'seeded-colour',status:'approved'}];
const imported=I.parse(demo);
assert.equal(imported.record.steps[0].annotations.length,1);
assert.equal(imported.record.steps[0].annotations[0].status,'unverified-annotation');
assert.equal(imported.stages[0].annotations[0].origin,'seeded-colour');
assert.equal(imported.readyForPublicLearning,false);
assert.deepEqual(S.inspect(imported.record).record,imported.record);
const mutate=fn=>{const d=JSON.parse(JSON.stringify(demo));fn(d);return d;};
assert.throws(()=>I.parse(mutate(x=>x.steps[0].annotations[0].placementId='not-in-step')),/one unique part/);
assert.throws(()=>I.parse(mutate(x=>x.steps[0].annotations[0].rect=[.9,.9,.3,.3])),/normalised within/);
assert.throws(()=>I.parse(mutate(x=>x.steps[0].annotations[0].origin='ai-verified')),/Unknown image annotation method/);
assert.throws(()=>I.parse(mutate(x=>x.steps[0].annotations.push(x.steps[0].annotations[0]))),/one unique part/);
console.log('PASS image-region hints, background rejection, source-mark validation and no false verified status.');
