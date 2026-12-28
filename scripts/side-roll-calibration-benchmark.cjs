'use strict';
const A=require('node:assert/strict'),C=require('../car-photo-model'),R=require('../car-side-roll-calibration'),F=require('./original-four-view-fixtures'),crypto=require('node:crypto');
const digest=x=>crypto.createHash('sha256').update(x).digest('hex'),count=x=>x.reduce((s,v)=>s+v,0),round=x=>Math.round(x*1e4)/1e4;
function rotate(im,d){
 const a=d*Math.PI/180,c=Math.cos(a),s=Math.sin(a),width=420,height=260,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const xx=Math.round((im.width-1)/2+c*(x-(width-1)/2)+s*(y-(height-1)/2)),yy=Math.round((im.height-1)/2-s*(x-(width-1)/2)+c*(y-(height-1)/2));
  data.set(xx>=0&&xx<im.width&&yy>=0&&yy<im.height?im.data.subarray((yy*im.width+xx)*4,(yy*im.width+xx+1)*4):[255,255,255,255],(y*width+x)*4);
 }return {width,height,data};
}
function synthetic({radii=[19,19],hubs=[65,252],ys=[110,110],flatten=1,shadow=false,transparent=false,roll=0,notches=false}={}){
 const width=330,height=166,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const w=hubs.some((cx,i)=>((x-cx)/radii[i])**2+((y-ys[i])/(radii[i]*flatten))**2<=1),
   body=x>15&&x<314&&y>=85&&y<=108,roof=x>85&&x<225&&y>44&&y<=85,
   cut=notches&&x>142&&x<150&&y>96,
   shade=shadow&&y>129&&y<135&&x>21&&x<306;
  let c=w?[15,16,17,255]:!cut&&(body||roof)?[215,88,41,255]:shade?[208,208,208,255]:transparent?[0,0,0,0]:[255,255,255,255];
  data.set(c,(y*width+x)*4);
 }
 // Preserve transparent outer border on a rotated transparent source.
 const a=rotate({width,height,data},roll);
 if(transparent)for(let i=0;i<a.data.length;i+=4)if(a.data[i]===255&&a.data[i+1]===255&&a.data[i+2]===255)a.data[i+3]=0;
 return a;
}
function iou(a,b){A.equal(a.length,b.length);let i=0,u=0;for(let k=0;k<a.length;k++){i+=!!(a[k]&&b[k]);u+=!!(a[k]||b[k]);}return i/u;}
function shapeErrors(a,b){return Math.abs(a.bounds.height/a.bounds.width-b.bounds.height/b.bounds.width);}
const rows=[],neg=[],targets=[];
function positive(name,angle,clean,pixels){
 const raw=C.analyse(pixels,{includeMask:true}),base=C.analyse(clean,{includeMask:true}),h=digest(pixels.data),r=R.derive(pixels);A.equal(digest(pixels.data),h);A.deepEqual(r.originalProfile,raw);
 A(r.correctedBasis,name+': '+JSON.stringify(r.estimate));A.equal(r.orthogonalCameraCertified,false);A.equal(r.physicalDimensionsCertified,false);
 A(Math.abs(r.estimate.rollDegrees-angle)<.55,name+' incorrect roll '+r.estimate.rollDegrees);
 let before=iou(raw.foregroundMask,base.foregroundMask),after=iou(r.profile.foregroundMask,base.foregroundMask);
 A(after>.965&&after>before+.015,name+' corrected mask did not improve: '+before+' -> '+after);
 A(shapeErrors(r.profile,base)<.015,name+' corrected aspect ratio');
 A(Math.abs(r.transform.leftHub[1]-r.transform.rightHub[1])<.1);
 A(Math.abs(r.transform.areaRatio-1)<.015);
 rows.push({name,angle,estimated:r.estimate.rollDegrees,rawIoU:round(before),correctedIoU:round(after),rawProportionError:round(shapeErrors(raw,base)),correctedProportionError:round(shapeErrors(r.profile,base)),tyreDiameter:r.profile.wheels.diameter,areaRatio:r.transform.areaRatio});
}
const Scale=require('../car-scale-model'),Target=require('../car-vehicle-target');
function hullIoU(a,b){
 let u=a.occupied+b.occupied,n=0;const x=a.grid,y=b.grid;
 A.equal(x.lo[0],y.lo[0]);A.equal(x.lo[1],y.lo[1]);A.equal(x.lo[2],y.lo[2]);A.equal(x.n[0],y.n[0]);A.equal(x.n[2],y.n[2]);
 for(let i=0;i<x.n[0];i++)for(let j=0;j<Math.min(x.n[1],y.n[1]);j++)for(let k=0;k<x.n[2];k++)n+=!!(x.cells[(i*x.n[1]+j)*x.n[2]+k]&&y.cells[(i*y.n[1]+j)*y.n[2]+k]);return n/(u-n);
}
function downstream(name,angle,fixture,clean,tilted){
 const raw=C.analyse(tilted,{includeMask:true}),base=C.analyse(clean,{includeMask:true}),r=R.derive(tilted),a=angle*Math.PI/180;
 // Give the uncorrected comparator the known synthetic wheel diameter and
 // projected X centres, even if the ordinary automatic detector cannot find them.
 const landmarks=[75,250].map(x=>(tilted.width-1)/2+Math.cos(a)*(x-(fixture.sidePixels.width-1)/2)-Math.sin(a)*(106-(fixture.sidePixels.height-1)/2));
 const rawWheels={leftX:landmarks[0],rightX:landmarks[1],diameter:44},baseWheels={leftX:125,rightX:300,diameter:44};
 const opts={mode:'1:8',frontEnd:'left',realLengthMm:fixture.p.length,realWidthMm:fixture.p.width,topView:fixture.top,frontView:fixture.endProfiles.front};
 const target=(p,w,basis)=>Target.reconstruct(Scale.plan(p,w,opts),{primaryEnd:fixture.endProfiles.front,secondaryEnd:fixture.endProfiles.rear,sideBasis:basis,topBasis:'original-synthetic',endBasis:'original-synthetic'});
 const gold=target(base,baseWheels,'original-synthetic'),uncorrected=target(raw,rawWheels,'original-synthetic-tilted'),corrected=target(r.profile,r.profile.wheels,r.correctedBasis);
 const before=hullIoU(uncorrected,gold),after=hullIoU(corrected,gold);
 A(after>=.91&&after>before+.025,name+' target hull '+angle+' '+before+' -> '+after);
 A.equal(corrected.evidence.side.basis,'derived-side-roll-not-independent-photo');
 targets.push({name,angle,rawHullIoU:round(before),correctedHullIoU:round(after),baselineHeight:gold.dimensions.heightStuds,rawHeight:uncorrected.dimensions.heightStuds,correctedHeight:corrected.dimensions.heightStuds});
}
for(const name of ['hatchback','pickup','van']){
 const fixture=F.create(name),im=fixture.sidePixels,clean=rotate(im,0);
 for(const angle of [3,-3,6,-6,9,-9,11,-11]){const tilted=rotate(im,angle);positive(name,angle,clean,tilted);downstream(name,angle,fixture,clean,tilted);}
 for(const angle of [0,1,-1,15,-15]){
  const a=rotate(im,angle),q=R.derive(a);A.equal(q.correctedBasis,null,name+' unexpected rectification at '+angle);A.deepEqual(q.originalProfile,C.analyse(a,{includeMask:true}));neg.push({name,angle,reason:q.estimate.reason});
 }
}
for(const [name,params,angle] of [['small rubber',{radii:[16,16],hubs:[70,240]},7],['large tyres',{radii:[27,27],hubs:[68,255]},-8],['transparent',{transparent:true,notches:true},8],['different wheelbase',{radii:[20,20],hubs:[91,237]},-5]])positive(name,angle,synthetic(params),synthetic({...params,roll:angle}));
for(const [name,params] of [['unequal tyres',{radii:[18,29],roll:8}],['elliptical lower arcs',{radii:[24,24],flatten:.56,roll:8}],['three axles',{radii:[20,20,20],hubs:[65,163,260],ys:[110,110,110],roll:8}],['single visible tyre',{radii:[22],hubs:[65],ys:[110],roll:8}]]){
 const a=synthetic(params),r=R.derive(a);A.equal(r.correctedBasis,null,name+' must withhold: '+JSON.stringify(r.estimate));neg.push({name,reason:r.estimate.reason});
}
const all=rows.map(r=>r.correctedIoU),out={schema:'technic-side-roll-synthetic-research-v1',accepted:rows.length,withheld:neg.length,meanRawIoU:round(rows.reduce((n,r)=>n+r.rawIoU,0)/rows.length),meanCorrectedIoU:round(all.reduce((n,r)=>n+r,0)/all.length),worstCorrectedIoU:Math.min(...all),maxAngleError:round(Math.max(...rows.map(x=>Math.abs(x.estimated-x.angle)))),meanRawHullIoU:round(targets.reduce((n,r)=>n+r.rawHullIoU,0)/targets.length),meanCorrectedHullIoU:round(targets.reduce((n,r)=>n+r.correctedHullIoU,0)/targets.length),targetCases:targets.length,targets,rows,negative:neg,physicalCalibration:false,realPhotosTested:false,scope:'Synthetic original side contours, camera roll only; not yaw, pitch or perspective. Matching arc assumption may be wrong for inclined roads, unequal tyres or articulation.'};
console.log('SIDE_ROLL_BENCHMARK '+JSON.stringify(out));if(process.argv[2])require('node:fs').writeFileSync(process.argv[2],JSON.stringify(out,null,2));
