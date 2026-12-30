/* Continuous nominal envelope test for a parallel-steering four-bar.
 * Between sampled angles, bound every point's displacement by radius*angle.
 * Not a CAD running-clearance, strength, interference-tolerance or fit claim. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./car-steering-source-hull-motion'):root.TechnicSteeringSourceHullMotion);
 if(local)module.exports=api;else root.TechnicSteeringProvenHullNominalMotion=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,SourceHull){
 'use strict';
 const E=1e-7,rad=Math.PI/180,round=n=>Math.round(n*1000)/1000||0,
   rot=(v,a)=>[Math.cos(a)*v[0]+Math.sin(a)*v[1],-Math.sin(a)*v[0]+Math.cos(a)*v[1]],
   delta=(k,a)=>{const r=rot([k.lever,0],a);return [r[0]-k.lever,r[1]];};
 function point(p,g,k,a){
   if(g==='fixed')return p.slice();
   if(g==='tie'){const d=delta(k,a);return [p[0]+d[0],p[1],p[2]+d[1]];}
   const pivot=k.pivots[g],r=rot([p[0]-pivot[0],p[2]-pivot[2]],a);
   return [pivot[0]+r[0],p[1],pivot[2]+r[1]];
 }
 function vector(p,g,a){if(g==='fixed'||g==='tie')return p.slice();const r=rot([p[0],p[2]],a);return [r[0],p[1],r[1]];}
 function pose(placements,k,degrees){const a=degrees*rad;return placements.map(p=>{const g=k.groups[p.id]||'fixed';return {...p,position:point(p.position,g,k,a),axis:vector(p.axis,g,a),along:vector(p.along,g,a)};});}
 // Slice circular wheel envelopes horizontally. Each slice encloses every
 // point in its Y interval; filling the annular hole errs on the safe side.
 function pieces(p){
   if(p.rod)return [{box:p.rod.box,rod:true,port:null}];
   return p.cells.flatMap(c=>{
     if(!c.radial||Math.abs(c.radial.axis[2])!==1)return [c];
     const {center,radius}=c.radial,bs=[];
     for(let low=c.box.min[1];low<c.box.max[1]-E;low+=.5){
       const high=Math.min(low+.5,c.box.max[1]),dy=Math.max(low-center[1],0,center[1]-high),r=Math.sqrt(Math.max(0,radius*radius-dy*dy));
       if(r>E)bs.push({...c,box:{min:[center[0]-r,low,c.box.min[2]],max:[center[0]+r,high,c.box.max[2]]}});
     }return bs;
   });
 }
 function rectangles(placements,k,zones){
   const from=(id,g,c)=>{
     const {min,max}=c.box,center=min.map((x,i)=>(x+max[i])/2),hx=(max[0]-min[0])/2,hz=(max[2]-min[2])/2,pivot=k.pivots[g];
     // A vertical nominal bush has a source-linked circular outer radius
     // (the static validator deliberately uses a square). Its disk is
     // invariant under yaw; only its centre moves. All other cells keep
     // the enclosing rectangles.
     const disk=c.bushRadius&&Math.abs(c.port.axis[1])===1?c.bushRadius:null;
     const speed=g==='fixed'?0:g==='tie'?Math.abs(k.lever):disk?Math.hypot(center[0]-pivot[0],center[2]-pivot[2]):Math.hypot(Math.abs(center[0]-pivot[0])+hx,Math.abs(center[2]-pivot[2])+hz);
     return {id,g,center,hx,hz,disk,y0:min[1],y1:max[1],speed,rod:!!c.rod,port:c.port?.index??null,zone:!!c.zone};
   };
   return [...placements.flatMap(raw=>pieces(C.place(raw)).map(c=>from(raw.id,k.groups[raw.id]||'fixed',c))),...zones.map(z=>from('reserved:'+z.id,'fixed',{box:z.box,zone:true}))];
 }
 function pairsFor(rects,k,limit,proofs){
   const certified=new Set(proofs.map(p=>p.pair.slice().sort().join('/')));
   const exempt=(a,b)=>a.rod&&k.joints.some(j=>j.shaft===a.id&&j.host===b.id&&j.port===b.port);
   const pairs=[];
   for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){
     const a=rects[i],b=rects[j];if(a.g===b.g||Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)<=E||exempt(a,b)||exempt(b,a)||certified.has([a.id,b.id].sort().join('/')))continue;
     const reach=Math.hypot(a.hx,a.hz)+Math.hypot(b.hx,b.hz)+(a.speed+b.speed)*limit*rad;
     if(Math.hypot(a.center[0]-b.center[0],a.center[2]-b.center[2])>reach+E)continue;
     pairs.push([i,j,a.speed+b.speed]);
   }return pairs;
 }
 function projected(rect,k,a){
   const p=point(rect.center,rect.g,k,a),angle=rect.g==='fixed'||rect.g==='tie'?0:a;
   return {...rect,p:[p[0],p[2]],u:rot([1,0],angle),v:rot([0,1],angle)};
 }
 function gap(a,b){
   const d=[b.p[0]-a.p[0],b.p[1]-a.p[1]],dot=(x,y)=>x[0]*y[0]+x[1]*y[1];
   if(a.disk&&b.disk)return Math.hypot(...d)-a.disk-b.disk;
   if(a.disk||b.disk){const disc=a.disk?a:b,rect=a.disk?b:a,q=[disc.p[0]-rect.p[0],disc.p[1]-rect.p[1]],dx=Math.abs(dot(q,rect.u))-rect.hx,dz=Math.abs(dot(q,rect.v))-rect.hz;
     return Math.hypot(Math.max(dx,0),Math.max(dz,0))+Math.min(Math.max(dx,dz),0)-disc.disk;}
   return Math.max(...[a.u,a.v,b.u,b.v].map(n=>Math.abs(dot(d,n))-a.hx*Math.abs(dot(a.u,n))-a.hz*Math.abs(dot(a.v,n))-b.hx*Math.abs(dot(b.u,n))-b.hz*Math.abs(dot(b.v,n))));
 }
 function sweepNominal(placements,k,zones=[],limit=12,proofs=[]){
   if(!Number.isFinite(limit)||limit<0||limit>30)throw Error('Steering sweep limit must be between 0 and 30 degrees.');
   const rects=rectangles(placements,k,zones),pairs=pairsFor(rects,k,limit,proofs);let certifiedIntervals=0,checks=0;
   function interval(lo,hi,depth=0){
     const mid=(lo+hi)/2,half=Math.abs(hi-lo)*rad/2,shapes=rects.map(r=>projected(r,k,mid*rad));let weak=null;
     for(const [i,j,speed] of pairs){checks++;const a=shapes[i],b=shapes[j],g=gap(a,b);
       if(g+E<speed*half){weak={parts:[a.id,b.id],midDegrees:round(mid),nominalGapStuds:round(g),status:g<-E?'envelope-overlap':'unresolved-clearance-bound'};break;}
     }
     if(!weak){certifiedIntervals++;return {ok:true,end:hi};}
     if(depth>=3||Math.abs(hi-lo)<.001)return {ok:false,end:lo,blocker:weak};
     const a=interval(lo,mid,depth+1);return a.ok?interval(mid,hi,depth+1):a;
   }
   function direction(sign){let end=0;
     while(Math.abs(end)<limit-E){const hi=sign*Math.min(limit,Math.abs(end)+1),r=interval(end,hi);end=r.end;if(!r.ok)return {degrees:round(end),blocker:r.blocker};}
     return {degrees:round(end),blocker:null};
   }
   const neutral=interval(0,0),negative=neutral.ok?direction(-1):{degrees:0,blocker:neutral.blocker},positive=neutral.ok?direction(1):{degrees:0,blocker:neutral.blocker};
   // The tie rod remains a rigid translation: its two endpoints occupy
   // R(theta)*(lever,0) from each respective kingpin for the entire range.
   return {neutral:neutral.ok,minDegrees:negative.degrees,maxDegrees:positive.degrees,negativeBlocker:negative.blocker,positiveBlocker:positive.blocker,certifiedIntervals,checkedPairs:checks,uniquePairs:pairs.length,closure:'identical parallel cranks; translating rigid tie rod',physicalFitCertified:false};
 }
 /* Exclusions cannot be supplied externally: each nonmating pair is
  independently re-derived from the exact checked source hull. */
 function sweep(placements,k,meshes,limit=8,zones=[],research={}){
   const hull=SourceHull.create(placements,k,meshes,{refineSlabs:research.refineSlabs===true}),proofs=[],withheld=[];
   let m=sweepNominal(placements,k,zones,limit,proofs),original=m;
   for(let i=0;i<8&&Math.min(-m.minDegrees,m.maxDegrees)<limit;i++){
     if(!m.neutral)break;
     const blockers=[m.negativeBlocker,m.positiveBlocker].filter(x=>x?.parts?.length===2);
     let found=false;
     for(const b of blockers){
       const ids=b.parts.slice().sort(),key=ids.join('/');
       if(proofs.some(p=>p.pair.join('/')===key)||withheld.some(p=>p.pair?.join('/')===key)||ids.some(id=>id.startsWith('reserved:')))continue;
       const p=hull.prove(ids,limit);
       if(p.eligible&&p.placementHash===hull.placementHash&&p.minimumCertifiedMarginLdu>0&&p.rangeDegrees[0]===-limit&&p.rangeDegrees[1]===limit){proofs.push(p);found=true;}
       else withheld.push({...p,pair:ids});
     }
     if(!found)break;
     m=sweepNominal(placements,k,zones,limit,proofs);
   }
   return {...m,schema:'technic-research-source-hull-refined-motion-v1',initialNominal:original,sourceHullProofs:proofs,withheldSourceProofs:withheld,sourceRefined:proofs.length>0,physicalFitCertified:false,sourceMatedContactMotionAccepted:false,sourceRunningFitCertified:false,releaseEligible:false};
 }
 return Object.freeze({pose,sweep});
});
