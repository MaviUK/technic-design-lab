'use strict';
const A=require('node:assert/strict'),Core=require('./car-photo-model'),F=require('./scripts/original-mesh-vehicle-fixtures'),Features=require('./car-feature-reference'),Intake=require('./car-observed-window-intake'),Window=require('./car-registered-window-colour'),Scale=require('./car-scale-model'),Target=require('./car-vehicle-target'),Nine=require('./car-nine-view-evaluation');
const clone=x=>JSON.parse(JSON.stringify(x));
function flip(im){const data=new Uint8ClampedArray(im.data.length);for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const start=4*(y*im.width+x),end=4*(y*im.width+im.width-1-x);data.set(im.data.subarray(start,start+4),end);}return {data,width:im.width,height:im.height};}
function fixture(name,reverse,primary,topReversed,control){
 const g=F.mesh(name);if(control)g.triangles=g.triangles.map(t=>t.role==='glass'?{...t,role:'paint'}:t);
 const raw={},photos={},p={};
 for(const [k,v] of Object.entries({side:'left',front:'front',rear:'rear',top:'top'})){let im=F.render(g,v,{background:'studio'});if((k==='side'&&reverse)||(k==='top'&&(reverse!==topReversed)))im=flip(im);raw[k]=im;photos[k]={data:im.data,width:im.width,height:im.height};p[k]=Core.foregroundRuns.attach(Core.analyse(photos[k],{view:k==='side'?'side':k==='top'?'top':'front',includeMask:true}));}
 const secondary=primary==='front'?'rear':'front',images={side:photos.side,top:photos.top,front:photos[primary],oppositeEnd:photos[secondary]},source={side:{basis:'uploaded-photo',profile:p.side},top:{basis:'uploaded-photo',profile:p.top},front:{basis:'uploaded-photo',profile:p[primary]},oppositeEnd:{basis:'uploaded-photo',profile:p[secondary],role:secondary},uploadedEndRole:primary,frontDirection:reverse?'right':'left',topReversed};
 const ref=k=>({pixels:photos[k],profile:p[k]}),cues=Features.inspect({side:ref('side'),front:ref('front'),rear:ref('rear'),paint:p.side.colour}),plan=Scale.plan(p.side,p.side.wheels,{mode:'1:8',frontEnd:source.frontDirection,realLengthMm:Math.round(g.config.length*1000),realWidthMm:Math.round(g.config.width*1000),topView:p.top,frontView:p.front}),target=Target.reconstruct(plan,{primaryEnd:p[primary],secondaryEnd:p[secondary],sideBasis:'uploaded-photo',topBasis:'uploaded-photo',endBasis:'uploaded-photo'}),prepared=Nine.prepare(target,source);
 const report=Intake.capture({source,images,cues,paint:p.side.colour}),fromIntake=Window.fromIntake(source,clone(report),prepared),direct=Window.collect(source,photos,cues,p.side.colour,prepared);
 A.equal(fromIntake.views.length,4);A.deepEqual(fromIntake.views,direct.views);A.equal(fromIntake.physicalFitCertified,false);A.equal(fromIntake.semanticRecognitionCertified,false);A.equal(fromIntake.calibratedCameraUsedForSelection,false);
 if(control)A(fromIntake.views.every(v=>!v.count));else A(fromIntake.views[0].count>0&&fromIntake.views.slice(1,3).some(v=>v.count>0));
 const broken=clone(report);broken.observationIdentity='tampered';A.throws(()=>Window.fromIntake(source,broken,prepared),/content changed/);
 if(!control){const modified=clone(report),side=modified.views[0],r=side.rows.find(x=>x.length&&x[1]>x[0]);A(r);r[0]++;side.count--;A.throws(()=>Window.fromIntake(source,modified,prepared),/content changed/);}
 const invalid={...prepared,foregroundRegistered:prepared.foregroundRegistered.slice()};const si=fromIntake.views[0].frameIndex,q=prepared.foregroundRegistered[si];invalid.foregroundRegistered[si]={...q,mask:q.mask.slice()};const i=q.mask.findIndex(Boolean);A(i>=0);invalid.foregroundRegistered[si].mask[i]=0;A.throws(()=>Window.fromIntake(source,report,invalid),/same uploaded source/);
 A.throws(()=>Window.fromIntake({...source,topReversed:!topReversed},report,prepared),/identity/);A.throws(()=>Window.fromIntake(source,null,prepared),/identity/);
 console.log('WINDOW_WORKER_REGISTRATION '+JSON.stringify({name,reverse,primary,topReversed,control,pixels:fromIntake.views.map(v=>v.count),matchesDirect:true,physicalFitCertified:false}));
}
fixture('coupe',false,'front',false,false);
fixture('coupe',true,'rear',true,false);
fixture('coupe',true,'rear',false,false);
fixture('coupe',false,'front',false,true);
