'use strict';
const A=require('node:assert/strict'),crypto=require('node:crypto'),F=require('./original-mesh-vehicle-fixtures'),Core=require('../car-photo-model');
const earlier=require(process.argv[2]),classes=['hatchback','pickup','coupe','estate','van'];
const hash=x=>crypto.createHash('sha256').update(Buffer.from(x)).digest('hex');
for(const name of classes)for(const view of F.cameraNames){
 const a=earlier.render(earlier.mesh(name),view,{background:'studio'}),b=F.render(F.mesh(name),view,{background:'studio'});
 for(const k of ['data','mask','roleMap'])A.equal(hash(a[k]),hash(b[k]),name+' '+view+' '+k);
 A.deepEqual(a.camera,b.camera);
}
const summary=[];
for(const name of ['crossover','roadster']){
 const g=F.mesh(name),r=[];
 for(const view of F.cameraNames){
  const im=F.render(g,view,{background:'studio'}),count=im.mask.reduce((a,b)=>a+b,0);
  A(count>1400);A(im.roleMap.some(x=>x===im.roleNames.indexOf('paint')));A(im.roleMap.some(x=>x===im.roleNames.indexOf('tyre'))||view==='top');
  if(['left','front','rear','top'].includes(view)){
   const p=Core.analyse({width:im.width,height:im.height,data:im.data},{view:view==='left'?'side':view==='top'?'top':'front',includeMask:true});
   A.deepEqual(p.foregroundMask,im.mask,name+' '+view+' actual foreground');
   r.push({view,pixels:count,maskHash:hash(im.mask),bounds:p.bounds});
  }
 }
 if(name==='roadster'){const top=F.render(g,'top');A(top.roleMap.some(x=>x===top.roleNames.indexOf('trim')));}
 summary.push({class:name,views:r,triangles:g.triangles.length,physicalFitCertified:false});
}
console.log('DIVERSE_ORIGINAL_FIXTURE '+JSON.stringify({priorUnchanged:classes.length*F.cameraNames.length,classes:summary}));