/* Research-only longitudinal glass placement guard. Fixed approximate
 * transitions from reviewed real side evidence; no camera calibration. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-reviewed-cabin-guide'):root.TechnicReviewedCabinGuide,local?require('./car-cabin-bodywork'):root.TechnicCarCabin,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-access-sha256'):root.TechnicAccessSHA256);if(local)module.exports=api;else root.TechnicCabinRoleDepthGuard=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Guide,Cabin,N,SHA){
'use strict';
const hash=x=>SHA.hash(JSON.stringify(x)),scope='Approximate reviewed side-window extent, front/rear cabin transitions and end-silhouette width proxy; native projected glazing role must lie near its inferred physical longitudinal region. Not camera calibration, measured glass, transparency, independent CAD or physical fit.';
function create(layout,source,annotations,guide,prepared){
 const plan0=Guide.validate(layout,guide),side=annotations.views.find(a=>a.view==='side');if(guide.sourceProfileIdentity!==hash(source.side.profile)||guide.annotationIdentity!==hash(side)||guide.sourceSha256!==side.sourceSha256)throw Error('Long-roof guide evidence changed.');
 const b=source.side.profile.bounds,p=side.regions.filter(r=>r.role==='glass').flatMap(r=>r.points),xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),window={left:(Math.min(...xs)-b.left)/b.width,top:(Math.min(...ys)-b.top)/b.height,width:(Math.max(...xs)-Math.min(...xs))/b.width,height:(Math.max(...ys)-Math.min(...ys))/b.height},cues={features:[{role:'side-window',view:'side',box:window}]},endProfiles={front:source.uploadedEndRole==='front'?source.front.profile:source.oppositeEnd.profile,rear:source.uploadedEndRole==='rear'?source.front.profile:source.oppositeEnd.profile,primary:source.uploadedEndRole};
 const plan=Cabin.plan({...layout,upperBodywork:{plan:plan0}},cues,endProfiles);if(plan.regions.length!==2||plan.widthEvidence.status!=='end-silhouette-estimate')throw Error('Both approximate cabin transitions and width proxy required.');
 const L=layout.dimensions.lengthStuds,g=layout.mount.groundPlaneStuds,frames=Object.fromEntries(prepared.frames.filter(f=>['front','left','rear'].includes(f.pose.id)).map(f=>[f.pose.id,JSON.parse(JSON.stringify(f))])),regions=Object.fromEntries(plan.regions.map(r=>[r.role==='windscreen'?'front':'rear',r]));
 if(Object.keys(frames).length!==3||!frames.left.u[0]||!frames.front.n[0]||!frames.rear.n[0]||frames.left.pose.oblique||frames.front.pose.oblique||frames.rear.pose.oblique)throw Error('Fixed assigned straight-on source projection required.');
 const limits={endLongitudinalToleranceStuds:2.25,endHeightSlackStuds:.65,sideWidthInwardToleranceStuds:2,sideWidthOutwardToleranceStuds:1.5,sideWindowSpanSlackStuds:.75};
 const sideColumns=Array.from({length:N.WIDTH},(_,i)=>{const f=frames.left,x=(i+.5-f.ox)/f.scale*f.u[0];return {x,half:x>=0&&x<=L?Cabin.targetHalf({...layout,upperBodywork:{plan:plan0}},plan,x):null};});
 const identity=hash({guideIdentity:guide.identity,plan,frames,limits});
 function validate(l){Guide.validate(l,guide);return true;}
 function accepts(view,pixel,depth){
  if(!Number.isInteger(pixel)||pixel<0||pixel>=N.WIDTH*N.HEIGHT||!Number.isFinite(depth))return false;
  if(view==='left'){const q=sideColumns[pixel%N.WIDTH],[a,b]=guide.windowSpanStuds;
   return q.half!==null&&q.x>=a-limits.sideWindowSpanSlackStuds&&q.x<=b+limits.sideWindowSpanSlackStuds&&depth>=q.half-limits.sideWidthInwardToleranceStuds&&depth<=q.half+limits.sideWidthOutwardToleranceStuds;
  }
  const r=regions[view],f=frames[view];if(!r||!f)return false;const y=(f.oy-(Math.floor(pixel/N.WIDTH)+.5))/f.scale+g,x=depth*f.n[0],low=r.foot[1],high=r.crest[1];
  if(high<=low||y<low-limits.endHeightSlackStuds||y>high+limits.endHeightSlackStuds)return false;
  const t=Math.max(0,Math.min(1,(y-low)/(high-low))),expected=r.foot[0]+t*(r.crest[0]-r.foot[0]);return Math.abs(x-expected)<=limits.endLongitudinalToleranceStuds;
 }
 return Object.freeze({validate,accepts,identity,guideIdentity:guide.identity,plan,limits,scope,calibrated:false,physicalFitCertified:false});
}
return Object.freeze({create,scope});
});
