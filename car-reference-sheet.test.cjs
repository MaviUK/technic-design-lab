const assert=require('node:assert/strict'),S=require('./car-reference-sheet'),Core=require('./car-photo-model');
// Clean deterministic test sheet with unique cells, plain margins and known orthogonal shapes.
const w=960,h=480,data=new Uint8ClampedArray(w*h*4);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const c=Math.floor(x/320),r=Math.floor(y/160),i=r*3+c,l=x%320,t=y%160;
 const car=i===2?((l>=20&&l<=300&&t>=80&&t<=110)||(l>=100&&l<=220&&t>=45&&t<=85)||[75,250].some(cx=>(l-cx)**2+(t-107)**2<=22**2)):i===0?(l>=80&&l<=240&&t>=30&&t<=135):i===8?(l>=20&&l<=300&&t>=24&&t<=136):l>30&&l<290&&t>55&&t<115;
 data.set(car?[40+i*14,35,80,255]:[238,238,238,255],(y*w+x)*4);
}
const image={width:w,height:h,data}; // 2:1 rejected; fixture is corrected to 3:2 below
assert.throws(()=>S.split(image),/3 × 3/);
const sheetW=960,sheetH=640,sheetData=new Uint8ClampedArray(sheetW*sheetH*4);
for(let y=0;y<sheetH;y++)for(let x=0;x<sheetW;x++){const sy=Math.floor(y*h/sheetH);sheetData.set(data.subarray((sy*w+x)*4,(sy*w+x)*4+4),(y*sheetW+x)*4);}
const sheet={width:sheetW,height:sheetH,data:sheetData},views=S.split(sheet);
assert.equal(views.length,9);assert.equal(views[2].label,'Left side');assert.equal(views[8].label,'Overhead');
for(const t of views){assert(t.pixels.width>300);assert(t.pixels.height>200);}
for(const [role,idx] of Object.entries(S.orthogonal)){const result=S.analyse(views[idx].pixels,role,Core);assert(result.profile.bounds.width>100);}
assert.throws(()=>S.crop(sheet,9),/Unknown/);
console.log('PASS nine-angle reference split, ordered tile selection, all three orthogonal analyses, invalid dimensions and indices.');
