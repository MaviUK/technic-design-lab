/* Truth is read only after all observed RGB selection has completed. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),Core=require('../car-photo-model'),F=require('./original-mesh-vehicle-fixtures'),Features=require('../car-feature-reference'),W=require('../car-observed-window-mask'),Top=require('../car-observed-overhead-window-mask');
const out=process.argv[2];A(out);const cases=[['hatchback',null],['van',null],['pickup',null],['hatchback',[172,68,38]],['pickup',[39,116,170]],['van',[190,190,190]],['hatchback',[35,43,49]],['pickup',[148,42,35]],['van',[50,70,80]],['hatchback',[169,167,49]],['pickup',[180,182,188]],['van',[75,43,117]],['hatchback',[70,106,130]]],rows=[],sha=x=>crypto.createHash('sha256').update(x).digest('hex');
for(const [name,paint] of cases)for(const absent of [false,true]){
 const mesh=F.mesh(name);if(paint)mesh.config={...mesh.config,paint};if(absent)mesh.triangles=mesh.triangles.map(t=>({...t,role:t.role==='glass'?'paint':t.role}));
 const refs={},truth={};
 for(const [id,view] of [['left','side'],['front','front'],['rear','rear'],['top','top']]){
  const img=F.render(mesh,id),pixels={width:img.width,height:img.height,data:img.data},p=Core.analyse(pixels,{view:view==='side'?'side':view==='top'?'top':'front',includeMask:true});A.deepEqual(p.foregroundMask,img.mask);refs[view]={pixels,profile:Core.foregroundRuns.attach(p)};truth[view]={img,hash:sha(pixels.data)};
 }
 const colour=refs.side.profile.colour,cues=Features.inspect({...refs,paint:colour}).features,windows=['side','front','rear'].map(view=>W.expand({...refs[view],paint:colour,cue:cues.find(c=>c.view===view&&['side-window','windscreen','rear-window'].includes(c.role)),view})),r=Top.derive({...refs.top,paint:colour,side:{profile:refs.side.profile,evidence:windows[0]},windows});
 const {img}=truth.top,id=img.roleNames.indexOf('glass');let target=0,match=0;
 for(let i=0;i<img.mask.length;i++){if(img.roleMap[i]===id)target++;if(r.accepted&&r.mask[i]){A(img.mask[i]);if(img.roleMap[i]===id)match++;}}
 for(const [view,x] of Object.entries(truth)){A.equal(sha(refs[view].pixels.data),x.hash);}
 const row={name,paint,absent,accepted:r.accepted,reason:r.reason,target,match,count:r.count??0,precision:r.accepted?match/r.count:null,coverage:target?match/target:null,inputs:windows.map(x=>({view:x.view,accepted:x.accepted,reason:x.reason}))};rows.push(row);console.log('OVERHEAD_WINDOW '+JSON.stringify(row));
 if(absent)A(!Top.derive({...refs.top,paint:colour,side:{profile:refs.side.profile,evidence:windows[0]},windows:[]}).accepted);
}
const falseAccepted=rows.filter(r=>r.accepted&&(r.absent||r.precision<.95)),report={schema:'original-mesh-overhead-window-evidence-v1',rows,accepted:rows.filter(r=>r.accepted).length,falseAccepted:falseAccepted.length,semanticRecognitionCertified:false,physicalFitCertified:false};
fs.mkdirSync(P.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2));console.log('OVERHEAD_WINDOW_SUMMARY '+JSON.stringify({...report,rows:undefined}));A.equal(falseAccepted.length,0);for(const name of ['hatchback','pickup','van'])A(rows.some(r=>r.name===name&&r.paint===null&&!r.absent&&r.accepted&&r.coverage>=.7),'Base class overhead colour must recover 70% of known visible glass');
