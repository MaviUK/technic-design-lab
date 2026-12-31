/* Conservative fixed-camera source-native visibility prefilter. The full
 * unchanged baseline is rendered once per fixed camera; candidate stock
 * groups are not promoted until exact shared-occluder replay succeeds.
 * A tied old owner can be inconclusive, never automatically accepted. */
'use strict';
const EPS=1e-7,dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),corners=b=>{const a=[];for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]])for(const z of [b.min[2],b.max[2]])a.push([x,y,z]);return a;},flags={physicalFitCertified:false,sourceRoleAccepted:false,independentCADAccepted:false,releaseEligible:false};
function classify(base,replacement,changedOwners){
 if(base.clipped||replacement.clipped||base.mask.length!==replacement.mask.length)throw Error('Invalid or clipped fixed raster');
 let gained=0,nearer=0,lost=0,uncertain=0,preservedOldOwner=0;const examples=[];
 for(let k=0;k<base.mask.length;k++){
   const before=base.mask[k],after=replacement.mask[k],d0=base.depth[k],d1=replacement.depth[k];
   if(after&&!before){gained++;if(examples.length<4)examples.push({k,reason:'gained'});continue;}
   if(after&&before&&d1>d0+EPS){nearer++;if(examples.length<4)examples.push({k,reason:'nearer',delta:d1-d0});continue;}
   if(!before||!changedOwners.has(base.roles[k]))continue;
   if(after&&d1>=d0-EPS){preservedOldOwner++;continue;}
   // Tie may have an unmodified top surface. Exact shared-occluder replay
   // must resolve it. A unique changed owner may have another retained surface within the
   // 1e-7 depth tolerance but outside the renderer's 1e-10 tie tolerance.
   // Conservatively reject rather than prove this loss; exact replay can
   // later recover such groups.
   if(base.ambiguous[k])uncertain++;
   else{lost++;if(examples.length<4)examples.push({k,reason:'changed visible owner not replaced (conservative)',delta:after?d0-d1:null});}
 }
 return {gained,nearer,lost,uncertain,preservedOldOwner,examples,prefilterRejected:gained+nearer+lost>0,requiresExactReplay:true,...flags};
}
function create(B,N,R,Cam,Native,meshes){
 const info=new Map(Object.values(Native.parts).map(p=>[p.modelId,p])),recordMesh=r=>{const m=meshes.get(r.modelId);if(!m)throw Error('Missing native source '+r.modelId);return R.recordMesh(r,m,0);},bounds=r=>{const p=info.get(r.modelId).boundsLdu,m=p.size.map(v=>v/2+0.00003),out=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const q=[x,y,z].map((v,i)=>p.center[i]+v*m[i]),t=r.position.map((v,a)=>v+q.reduce((s,n,k)=>s+n*r.matrix[a*3+k],0));out.push([t[0]/20,-t[1]/20,-t[2]/20]);}return {min:[0,1,2].map(k=>Math.min(...out.map(a=>a[k]))),max:[0,1,2].map(k=>Math.max(...out.map(a=>a[k])))};};
 function screen(old,groups,{w=192,h=128}={}){
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<96||h<96)throw Error('Invalid fixed raster resolution');
  const or=B.exportModel(old).records,by=new Map(or.map((r,i)=>[r.id,i+1]));if(by.size!==old.length||old.length>=65534)throw Error('Missing or excessive native IDs');
  const bs=or.map(bounds),box={min:[0,1,2].map(k=>Math.min(...bs.map(b=>b.min[k]))),max:[0,1,2].map(k=>Math.max(...bs.map(b=>b.max[k])))},centre=box.min.map((x,k)=>(x+box.max[k])/2),allCorners=corners(box);
  const review=groups.map((g,index)=>{const owners=new Set(g.oldIds.map(id=>by.get(id)));if(owners.has(undefined)||owners.size!==g.oldIds.length)throw Error('Unknown or duplicate changed stock ID');const replacements=B.exportModel(g.items.map(x=>x.replacement)).records;if(replacements.length!==g.items.length||replacements.some(r=>!g.oldIds.includes(r.id)))throw Error('Unmapped replacement native record');return {index,owners,replacements,rows:[],prefilterRejected:false};});
  const frames=[];
  for(const p of [...N.poses,{id:'bottom',side:0,end:0}]){
   const c=p.id==='bottom'?{u:[1,0,0],v:[0,0,1],n:[0,-1,0]}:N.camera({frontEnd:'left'},p,45,15),dx=allCorners.map(v=>dot(v,c.u)),dy=allCorners.map(v=>dot(v,c.v)),scale=Math.min((w-48)/(Math.max(...dx)-Math.min(...dx)),(h-48)/(Math.max(...dy)-Math.min(...dy))),camera={projection:'orthographic',forward:c.n,right:c.u,vertical:c.v,centre,scale,distance:null},a=Cam.create(camera,w,h,{ownerIds:true});
   or.forEach((r,i)=>a.draw(recordMesh(r),v=>v,i+1));const base=a.result();if(base.clipped)throw Error('Baseline clipped');
   let active=0,rejected=0,uncertain=0;
   for(const q of review){if(q.prefilterRejected)continue;active++;const z=Cam.create(camera,w,h,{ownerIds:true});for(const r of q.replacements)z.draw(recordMesh(r),v=>v,1);const t=classify(base,z.result(),q.owners);q.rows.push({view:p.id,...t});if(t.prefilterRejected){q.prefilterRejected=true;rejected++;}if(t.uncertain)uncertain++;}
   frames.push({view:p.id,active,rejected,uncertain,baselineTriangles:base.triangles});if(review.every(q=>q.prefilterRejected))break;
  }
  const rows=review.map(q=>({index:q.index,rows:q.rows,prefilterRejected:q.prefilterRejected,ambiguousRays:q.rows.reduce((s,r)=>s+r.uncertain,0),requiresExactReplay:true,...flags}));
  return {resolution:[w,h],frames,rows,survivors:rows.filter(x=>!x.prefilterRejected).map(x=>x.index),prefilterRejectedCount:rows.filter(x=>x.prefilterRejected).length,scope:'One fixed original-model depth/owner buffer per camera; no source photo, role, assembly-fit, actual access or physical validation. Unique-owner loss is conservative: it can reject a candidate near a depth tie. A surviving or tied geometry group is only eligible for exact retained-mesh replay.',...flags};
 }
 return {screen};
}
module.exports=Object.freeze({classify,create});