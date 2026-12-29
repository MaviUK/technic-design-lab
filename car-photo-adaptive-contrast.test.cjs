/* Synthetic source truth used ONLY for checking masks, not the analyser.
 * Five original vehicle classes, four orthogonal photos, varied lighting,
 * transparent cutouts, background noise, thin shadows and rejection controls. */
'use strict';
const A=require('node:assert/strict'),Core=require('./car-photo-model'),F=require('./scripts/original-mesh-vehicle-fixtures'),Scale=require('./car-scale-model'),Target=require('./car-vehicle-target'),Nine=require('./car-nine-view-evaluation');
const names=['hatchback','van','pickup','coupe','estate'],views=[['left','side','side'],['front','front','front'],['rear','rear','front'],['top','top','top']],variants=['studio','pale-paint','grey-paint','dim-blue','dark-studio','noisy-gradient','clutter','transparent'],shadows=['shadow-strong','shadow-weak','shadow-wide'],rows=[];
function photo(name,view,variant){
 const g=F.mesh(name);
 if(variant==='pale-paint')g.config={...g.config,paint:[230,228,219]};
 if(variant==='grey-paint')g.config={...g.config,paint:[194,194,192]};
 if(variant==='dim-blue')g.config={...g.config,paint:[71,88,106]};
 let im=F.render(g,view,{background:variant==='clutter'?'pattern':'studio'}),l=im.width,r=0,b=0;
 for(let i=0;i<im.mask.length;i++)if(im.mask[i]){l=Math.min(l,i%im.width);r=Math.max(r,i%im.width);b=Math.max(b,Math.floor(i/im.width));}
 for(let i=0;i<im.mask.length;i++){
  const x=i%im.width,y=Math.floor(i/im.width),n=(x*17+y*31)%13-6;
  if(variant==='dark-studio'&&!im.mask[i])im.data.set([54+x*25/im.width+y*17/im.height,56+x*25/im.width+y*17/im.height,62+x*25/im.width+y*17/im.height,255],i*4);
  if(variant==='noisy-gradient')for(let c=0;c<3;c++)im.data[i*4+c]+=n+(im.mask[i]?0:Math.floor(28*x/im.width-25*y/im.height));
  if(variant==='transparent'&&!im.mask[i])im.data[i*4+3]=0;
  if(shadows.includes(variant)&&!im.mask[i]){
   const mid=(l+r)/2,cy=b-1,rx=(r-l)*(variant==='shadow-wide'?.62:.49),ry=variant==='shadow-wide'?25:9,z=((x-mid)/rx)**2+((y-cy)/ry)**2;
   if(z<1)for(let c=0;c<3;c++)im.data[i*4+c]*=variant==='shadow-strong'?.78:variant==='shadow-weak'?.93:.91;
  }
 }
 if(variant==='clipped'){
  const delta=45,data=new Uint8ClampedArray(im.data.length),mask=new Uint8Array(im.mask.length);
  for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const i=y*im.width+x,j=y*im.width+Math.min(im.width-1,x+delta);data.set(im.data.subarray(j*4,j*4+4),i*4);mask[i]=im.mask[j];}
  im={...im,data,mask};
 }
 return {im,g};
}
function check(name,view,type,variant){
 const {im,g}=photo(name,view,variant),source={width:im.width,height:im.height,data:im.data};
 if(['clutter','clipped'].includes(variant)){A.throws(()=>Core.analyse(source,{view:type,includeMask:true}),/varied|clipped|silhouette/i);rows.push({name,view,variant,rejected:true});return null;}
 const p=Core.analyse(source,{view:type,includeMask:true});
 A.deepEqual(p.foregroundMask,im.mask,name+' '+view+' '+variant+' exact foreground failed.');
 if(variant==='pale-paint')A(p.backgroundEvidence?.adaptiveContrast&&p.backgroundEvidence.foregroundThreshold<=28);
 if(variant==='shadow-weak')A(p.shadowEvidence?.removedPixels>0);
 A.equal(p.scope.includes('do not recover unseen surfaces'),true);
 rows.push({name,view,variant,exact:true,adaptive:p.backgroundEvidence?.adaptiveContrast??false,threshold:p.backgroundEvidence?.foregroundThreshold??null,shadow:p.shadowEvidence?.removedPixels??0});
 return Core.foregroundRuns.attach(p);
}
for(const name of names)for(const variant of variants){
 const profiles={};for(const [view,key,type] of views)profiles[key]=check(name,view,type,variant);
 if(!['pale-paint','dark-studio'].includes(variant))continue;
 // Carry independently verified masks through the actual worker-facing
 // four-source registration; no truth mask passed to the reconstruction.
 const g=F.mesh(name),side=profiles.side,plan=Scale.plan(side,side.wheels,{mode:'1:8',frontEnd:'left',realLengthMm:Math.round(g.config.length*1000),realWidthMm:Math.round(g.config.width*1000),topView:profiles.top,frontView:profiles.front});
 const target=Target.reconstruct(plan,{primaryEnd:profiles.front,secondaryEnd:profiles.rear,sideBasis:'uploaded-photo',topBasis:'uploaded-photo',endBasis:'uploaded-photo'}),source={side:{profile:side,basis:'uploaded-photo'},top:{profile:profiles.top,basis:'uploaded-photo'},front:{profile:profiles.front,basis:'uploaded-photo'},uploadedEndRole:'front',oppositeEnd:{profile:profiles.rear,basis:'uploaded-photo',role:'rear'},frontDirection:'left',topReversed:false},reg=Nine.prepare(target,source);
 A.equal(reg.foregroundRegistered.filter(Boolean).length,4);
}
for(const name of names){for(const variant of shadows)check(name,'left','side',variant);check(name,'left','side','clipped');}
const accepted=rows.filter(r=>r.exact),rejected=rows.filter(r=>r.rejected);A.equal(accepted.length,155);A.equal(rejected.length,25);
console.log('ADAPTIVE_CONTRAST_FIXTURES '+JSON.stringify({accepted:accepted.length,rejected:rejected.length,adaptive:accepted.filter(r=>r.adaptive).length,sourceGroups:10,byVariant:Object.fromEntries([...variants,...shadows,'clipped'].map(v=>[v,{exact:rows.filter(r=>r.variant===v&&r.exact).length,rejected:rows.filter(r=>r.variant===v&&r.rejected).length}])),physicalFitCertified:false,semanticSegmentationCertified:false}));
