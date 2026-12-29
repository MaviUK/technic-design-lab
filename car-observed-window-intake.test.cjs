'use strict';
const A=require('node:assert/strict'),Core=require('./car-photo-model'),F=require('./scripts/original-mesh-vehicle-fixtures'),Features=require('./car-feature-reference'),Intake=require('./car-observed-window-intake');
function fixture(g,reverse=false){
 const images={},p={};for(const [key,v] of Object.entries({side:'left',front:'front',oppositeEnd:'rear',top:'top'})){const im=F.render(g,v,{background:'studio'});images[key]=im;p[key]=Core.foregroundRuns.attach(Core.analyse(im,{view:key==='side'?'side':key==='top'?'top':'front',includeMask:true}));}
 const source={...Object.fromEntries(Object.keys(p).map(k=>[k,{basis:'uploaded-photo',profile:p[k],...(k==='oppositeEnd'?{role:'rear'}:{})}])),uploadedEndRole:'front',frontDirection:'left',topReversed:reverse},ref=k=>({pixels:images[k],profile:p[k]}),cues=Features.inspect({side:ref('side'),front:ref('front'),rear:ref('oppositeEnd'),paint:p.side.colour});return {images,source,cues,paint:p.side.colour};
}
for(const control of [false,true]){
 const g=F.mesh('coupe');if(control)g.triangles=g.triangles.map(t=>t.role==='glass'?{...t,role:'paint'}:t);const job=fixture(g),r=Intake.capture(job),d=Intake.verify(job.source,JSON.parse(JSON.stringify(r)));A.equal(r.cues.length,control?0:3);A.equal(d.filter(x=>x.accepted).length,control?0:4);
 for(const row of d.filter(x=>x.accepted)){const im=job.images[row.key],glass=im.roleNames.indexOf('glass');A.equal(row.mask.reduce((n,v,i)=>n+(v&&im.roleMap[i]===glass?1:0),0),row.count);A(!r.views.find(x=>x.view===row.view).mask);}
 A.equal(r.semanticRecognitionCertified,false);A.equal(r.transparentGlassVerified,false);
 if(!control){const a=JSON.parse(JSON.stringify(r));a.views[0].count++;A.throws(()=>Intake.verify(job.source,a),/inventory/);const b=JSON.parse(JSON.stringify(r));b.sourceIdentity='x';A.throws(()=>Intake.verify(job.source,b),/identity/);const c=JSON.parse(JSON.stringify(r));c.views[0].role='rear-window';A.throws(()=>Intake.verify(job.source,c),/metadata/);const d=JSON.parse(JSON.stringify(r));d.views[0].rows[0]=[-1,1];A.throws(()=>Intake.verify(job.source,d),/interval/);const fake=JSON.parse(JSON.stringify(job.source));fake.top.basis='estimated-view';A.throws(()=>Intake.capture({...job,source:fake}),/actual/);}
 console.log('WINDOW_INTAKE_GATE '+JSON.stringify({control,views:d.map(x=>({view:x.view,accepted:x.accepted,pixels:x.count??0})),semanticRecognitionCertified:false,physicalFitCertified:false}));
}
