'use strict';
const assert=require('node:assert/strict');
const Core=require('../car-photo-model');
const F=require('./original-mesh-vehicle-fixtures');
const names=['estate','crossover','van','fastback','cabover'];
function rotate(f,degrees){
 const {width:w,height:h,data,mask}=f,angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),cx=(w-1)/2,cy=(h-1)/2,d=new Uint8ClampedArray(w*h*4),m=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=Math.round(cx+c*(x-cx)+s*(y-cy)),v=Math.round(cy-s*(x-cx)+c*(y-cy)),i=y*w+x;
   if(u>=0&&u<w&&v>=0&&v<h){const j=v*w+u;d.set(data.subarray(j*4,j*4+4),i*4);m[i]=mask[j];}
   else d.set([255,255,255,255],i*4);
 }
 return {width:w,height:h,data:d,mask:m};
}
function measured(profile,reference){
 let truth=0,predicted=0,intersection=0;
 for(let i=0;i<reference.mask.length;i++){
   truth+=reference.mask[i];predicted+=profile.foregroundMask[i];intersection+=profile.foregroundMask[i]*reference.mask[i];
 }
 return intersection/(truth+predicted-intersection);
}
let autoButTilted=0,acceptedQuarter=0,rotations=0;
for(const name of names){
 const mesh=F.mesh(name),source=F.render(mesh,'left',{background:'white',width:560,height:360});
 for(const degrees of [0,-3,3,-6,6,12]){
   const raster=rotate(source,degrees),p=Core.analyse(raster,{view:'side',includeMask:true});
   const before=JSON.stringify({bounds:p.bounds,bottom:p.bottom,top:p.top,wheels:p.wheels}),review=Core.sideIntakeReview(p),iou=measured(p,raster);
   assert(iou>=.995,name+' '+degrees+' exact transformed-mask agreement');
   assert.equal(JSON.stringify({bounds:p.bounds,bottom:p.bottom,top:p.top,wheels:p.wheels}),before,'source must not be changed by advisory');
   assert.equal(review.advisoryOnly,true);assert.equal(review.calibrated,false);
   if(degrees===0){assert(p.wheels);assert.equal(review.status,'no-obvious-lower-edge-warning');}
   else{rotations++;assert.equal(review.status,'review-lower-edge-level',name+' '+degrees);if(p.wheels)autoButTilted++;}
   console.log('SIDE_INTAKE',JSON.stringify({name,degrees,iou,automaticWheels:!!p.wheels,review:review.status,lowerEdgeDifferenceFraction:review.lowerEdgeDifferenceFraction}));
 }
 const studio=F.render(mesh,'left',{background:'studio'}),p=Core.analyse(studio,{view:'side',includeMask:true});
 assert(measured(p,studio)>=.995);assert.equal(Core.sideIntakeReview(p).status,'no-obvious-lower-edge-warning');
 assert.throws(()=>Core.analyse(F.render(mesh,'left',{background:'pattern'}),{view:'side',includeMask:true}),/background|foreground|silhouette/i);
 try{
   const q=Core.analyse(F.render(mesh,'front-three-quarter',{background:'studio'}),{view:'side',includeMask:true});
   acceptedQuarter++;
   assert.notEqual(Core.sideIntakeReview(q).status,'no-obvious-lower-edge-warning',name+' quarter angle');
 }catch(e){if(e.code==='ERR_ASSERTION')throw e;assert.match(e.message,/background|foreground|silhouette/i);}
}
assert(autoButTilted>=1,'fixture must exercise misleading successful automatic wheel estimates');
assert(acceptedQuarter>=1,'fixture must exercise a perspective intake that was accepted');
assert.equal(Core.sideIntakeReview(null).status,'not-assessed');
console.log('SIDE_INTAKE_PASS',JSON.stringify({originalClasses:names.length,rotations,autoButTilted,acceptedQuarter,physicalFitCertified:false,cameraCalibrated:false}));
