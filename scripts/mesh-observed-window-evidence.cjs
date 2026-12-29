/* Independent held-out pixel labels score the output, never its selection.
 * A repaint control preserves all geometry and silhouette. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),Core=require('../car-photo-model'),F=require('./original-mesh-vehicle-fixtures'),Features=require('../car-feature-reference'),W=require('../car-observed-window-mask');
const output=process.argv[2];A(output);
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),rows=[],controls=[];
const cases=[['hatchback',null],['pickup',null],['van',null],['hatchback',[172,68,38]],['pickup',[39,116,170]],['van',[190,190,190]],['hatchback',[35,43,49]],['pickup',[148,42,35]],['van',[50,70,80]]];
for(const [name,paint] of cases)for(const absent of [false,true]){
 const mesh=F.mesh(name);if(paint)mesh.config={...mesh.config,paint};
 if(absent)mesh.triangles=mesh.triangles.map(t=>({...t,role:t.role==='glass'?'paint':t.role}));
 const refs={},source={};
 for(const [v,k] of [['left','side'],['front','front'],['rear','rear']]){
  const img=F.render(mesh,v),pixels={width:img.width,height:img.height,data:img.data},p=Core.analyse(pixels,{view:k==='side'?'side':'front',includeMask:true});A.deepEqual(p.foregroundMask,img.mask);
  refs[k]={pixels,profile:Core.foregroundRuns.attach(p)};source[k]={img,sha:sha(pixels.data)};
 }
 const colour=refs.side.profile.colour,features=Features.inspect({...refs,paint:colour}).features;
 for(const [view,role] of [['side','side-window'],['front','windscreen'],['rear','rear-window']]){
  const cue=features.find(x=>x.view===view&&x.role===role),{img}=source[view],{pixels,profile}=refs[view],b=profile.bounds,truth=img.roleNames.indexOf('glass'),r=W.expand({pixels,profile,paint:colour,cue,view});let target=0,prior=0,priorHit=0,hit=0;
  for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++){
   const i=y*img.width+x,test=img.roleMap[i]===truth,u=(x-b.left+.5)/b.width,v=(y-b.top+.5)/b.height;
   if(test)target++;
   if(cue&&u>=cue.box.left&&u<cue.box.left+cue.box.width&&v>=cue.box.top&&v<cue.box.top+cue.box.height){prior++;if(test)priorHit++;}
   if(r.accepted&&r.mask[i]){A(img.mask[i]);if(test)hit++;}
  }
  A.equal(sha(pixels.data),source[view].sha);
  const row={name,paint,absent,view,target,prior:prior?{count:prior,precision:priorHit/prior,coverage:target?priorHit/target:null}:null,accepted:r.accepted,reason:r.reason,next:r.accepted?{count:r.count,precision:hit/r.count,coverage:target?hit/target:null,seedMatched:r.seedMatched}:null};
  rows.push(row);console.log('OBSERVED_WINDOW '+JSON.stringify(row));
  // Deliberately attempt a false cue covering a uniform paint region on
  // repaint controls, even when the regular detector supplied no cue.
  if(absent&&view==='side'){let q=W.expand({pixels,profile,paint:colour,cue:{role,view,box:{left:.4,top:.12,width:.12,height:.12}},view});controls.push({name,paint,accepted:q.accepted,reason:q.reason});}
 }
}
const accepted=rows.filter(x=>x.accepted),falseAccepted=accepted.filter(x=>x.absent||!x.target||x.next.precision<.95),improved=accepted.filter(x=>!x.absent&&x.prior&&x.next.coverage>x.prior.coverage+.05),report={schema:'calibrated-observed-window-evidence-v1',rows,controls,accepted:accepted.length,falseAccepted:falseAccepted.length,improved:improved.length,semanticRecognitionCertified:false,physicalFitCertified:false};
fs.mkdirSync(P.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2));console.log('OBSERVED_WINDOW_SUMMARY '+JSON.stringify({...report,rows:undefined}));A.equal(falseAccepted.length,0,'Unsafe false window recovery');A(improved.some(x=>x.name==='hatchback'&&!x.paint),'Base hatchback must recover substantially more visible window pixels');A(improved.some(x=>x.name==='van'&&!x.paint),'Base van must recover substantially more visible window pixels');A(controls.every(x=>!x.accepted),'Explicit false cue must be withheld');
