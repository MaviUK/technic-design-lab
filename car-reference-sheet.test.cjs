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

// Studio grey with residual white grid frame, incl. low-contrast bodywork.
function studio(fn,{frame=true,paint=[220,220,220]}={}){
 const width=320,height=212,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const bg=130+Math.round(y/50),border=frame&&(x<4||x>=316||y<10||y>=202),v=fn(x,y);
  data.set(border?[250,250,250,255]:v?[...(Array.isArray(v)?v:paint),255]:[bg,bg,bg,255],(y*width+x)*4);
 }
 return {width,height,data};
}
const sideShape=(x,y)=>[75,245].some(c=>(x-c)**2+(y-142)**2<=22**2)?[25,25,25]:(x>=25&&x<=294&&y>=110&&y<=145)||(x>=101&&x<=220&&y>=75&&y<=112);
const face=(x,y)=>x>=80&&x<=239&&y>=55&&y<=165;
const overhead=(x,y)=>x>=25&&x<=294&&y>=55&&y<=157;
const studioTiles=[face,overhead,sideShape,overhead,face,overhead,sideShape,overhead,overhead].map(fn=>studio(fn));
let usable=0;
for(let i=0;i<9;i++){
 const p=studioTiles[i];
 if([0,2,4,6,8].includes(i)){
  const role=i===8?'top':[2,6].includes(i)?'side':'front',r=S.analyse(p,role,Core);
  assert.equal(r.profile.bounds.left,role==='front'?80:25);assert.equal(r.profile.bounds.right,role==='front'?239:294);
  assert.deepEqual(r.profile.imageSize,[320,212]);assert(r.method.includes('inset'));
  if(role==='side'){assert(r.profile.wheels);assert(Math.abs(r.profile.wheels.leftX-75)<4);assert(Math.abs(r.profile.wheels.rightX-245)<4);assert.equal(Math.min(...r.profile.top),75);}
 }else assert(S.appearance(p,Core).palette.length>0);
 usable++;
}
assert.equal(usable,9);
const lowPixels=studio(overhead,{frame:false,paint:[156,156,156]}),low=S.analyse(lowPixels,'top',Core),directLow=Core.analyse(lowPixels,{view:'top',includeMask:true});
assert.deepEqual(low.profile.bounds,{left:25,right:294,top:55,bottom:157,width:270,height:103});
assert(low.method.includes('studio'));assert.equal(low.profile.backgroundEvidence.adaptiveContrast,true);assert.deepEqual(low.profile.backgroundEvidence,directLow.backgroundEvidence);
assert(low.profile.columns.every(c=>c.min===0&&c.max===102)&&low.profile.rows.every(r=>r.min===0&&r.max===269));
for(let y=0;y<lowPixels.height;y++)for(let x=0;x<lowPixels.width;x++)assert.equal(directLow.foregroundMask[y*lowPixels.width+x],overhead(x,y)?1:0);
const noTires=S.analyse(studio(overhead),'side',Core);assert.equal(noTires.profile.bounds.width,270);assert.equal(noTires.profile.wheels,null);assert(noTires.method.includes('wheels need review'));
for(const [fn,view] of [[()=>false,'side'],[(x,y)=>x<=270&&y>=70&&y<=158,'side'],[(x,y)=>x>=70&&x<=245&&y<160,'front'],[(x,y)=>(x>=25&&x<=125||x>=190&&x<=290)&&y>=70&&y<=130,'side']]){
 assert.throws(()=>S.analyse(studio(fn,{frame:false}),view,Core));
}
console.log('PASS grey-gradient studio recovery, nine views with residual frame, original coordinates, low contrast, manual wheels and invalid silhouette rejection.');
