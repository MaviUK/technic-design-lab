/* v0.98: independent rear swing-arm clearance in the longitudinal/vertical
 * plane. Same-transform geometry validated at neutral; each independently
 * moving group stays in a disjoint lateral interval. Conservative nominal
 * occupied envelopes, NOT physical clearance or measured suspension travel. */
(function(root,factory){
 const C=factory(typeof module==='object'&&module.exports?require('./connections'):root.TechnicConnections);
 if(typeof module==='object'&&module.exports)module.exports=C;else root.TechnicSuspensionMotion=C;
})(typeof globalThis!=='undefined'?globalThis:this,function(C){
 'use strict';
 const E=1e-7,R=Math.PI/180,round=n=>Math.round(n*10000)/10000||0;
 const rot=(v,a)=>[v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a),v[2]],
   point=(p,pivot,a)=>rot(p.map((n,i)=>n-pivot[i]),a).map((n,i)=>n+pivot[i]),
   dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
 function pose(raw,kin,angles){
   return raw.map(p=>{const g=kin.groups[p.id];if(!g)return {...p,position:p.position.slice(),axis:p.axis.slice(),along:p.along.slice()};const a=(angles[g]??0)*R;return {...p,position:point(p.position,kin.pivots[g],a),axis:rot(p.axis,a),along:rot(p.along,a)};});
 }
 function geometry(raw,kin,zones){
   function shape(id,g,cell,rod=false){
     const {min,max}=cell.box,center=min.map((n,i)=>(n+max[i])/2),hx=(max[0]-min[0])/2,hy=(max[1]-min[1])/2,radial=cell.radial, disk=radial&&Math.abs(radial.axis[2])===1?radial.radius:cell.bushRadius&&Math.abs(cell.port.axis[2])===1?cell.bushRadius:null,pivot=kin.pivots[g],speed=!pivot?0:disk?Math.hypot(center[0]-pivot[0],center[1]-pivot[1]):Math.hypot(Math.abs(center[0]-pivot[0])+hx,Math.abs(center[1]-pivot[1])+hy);
     return {id,g,center,hx,hy,disk,z0:min[2],z1:max[2],speed,rod,port:cell.port?.index??null};
   }
   return [...raw.flatMap(p=>{const q=C.place(p);return q.rod?[shape(p.id,kin.groups[p.id],{box:q.rod.box},true),...q.cells.map(c=>shape(p.id,kin.groups[p.id],c))]:q.cells.map(c=>shape(p.id,kin.groups[p.id],c));}),...zones.map(z=>shape('reserved:'+z.id,undefined,{box:z.box}))];
 }
 function at(s,kin,a){
   const theta=s.g?a:0,p=s.g?point(s.center,kin.pivots[s.g],theta):s.center;
   return {...s,p,u:[Math.cos(theta),Math.sin(theta)],v:[-Math.sin(theta),Math.cos(theta)]};
 }
 function gap(a,b){
   const d=[b.p[0]-a.p[0],b.p[1]-a.p[1]];
   if(a.disk&&b.disk)return Math.hypot(...d)-a.disk-b.disk;
   if(a.disk||b.disk){const c=a.disk?a:b,r=a.disk?b:a,q=[c.p[0]-r.p[0],c.p[1]-r.p[1]],dx=Math.abs(dot(q,r.u))-r.hx,dy=Math.abs(dot(q,r.v))-r.hy;return Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)-c.disk;}
   return Math.max(...[a.u,a.v,b.u,b.v].map(n=>Math.abs(dot(d,n))-a.hx*Math.abs(dot(a.u,n))-a.hy*Math.abs(dot(a.v,n))-b.hx*Math.abs(dot(b.u,n))-b.hy*Math.abs(dot(b.v,n))));
 }
 function sweepGroups(raw,kin,zones,limit=20,count=2){
   if(!Number.isFinite(limit)||limit<0||limit>30)throw Error('Invalid rear arm motion limit.');
   const shapes=geometry(raw,kin,zones),groups=Object.keys(kin.pivots),results={};
   if(groups.length!==count||groups.some(g=>!kin.wheelCentres[g]||!shapes.some(s=>s.g===g))||shapes.some(s=>s.g&&!groups.includes(s.g)))throw Error('Expected complete rear wheel motion groups.');
   const exempt=(a,b)=>a.rod&&kin.joints.some(j=>j.shaft===a.id&&j.host===b.id&&j.port===b.port);
   // Independent articulation is only claimed if the two side groups have
   // disjoint lateral envelopes (motion never changes Z).
   const disjoint=count===1||shapes.filter(a=>a.g===groups[0]).every(a=>shapes.filter(b=>b.g===groups[1]).every(b=>Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0)<=E));
   if(!disjoint)return {ok:false,reason:'Independent moving groups overlap laterally',physicalFitCertified:false};
   for(const g of groups){
     const moving=shapes.filter(a=>a.g===g),fixed=shapes.filter(a=>!a.g),pairs=[];
     for(const a of moving)for(const b of fixed){
       if(Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0)<=E||exempt(a,b)||exempt(b,a))continue;
       if(Math.hypot(a.center[0]-b.center[0],a.center[1]-b.center[1])>Math.hypot(a.hx,a.hy)+Math.hypot(b.hx,b.hy)+a.speed*limit*R+E)continue;
       pairs.push([a,b]);
     }
     let intervals=0,checks=0;
     function interval(lo,hi,depth=0){
       const mid=(lo+hi)/2,half=Math.abs(hi-lo)*R/2;
       for(const [a,b] of pairs){
         const d=gap(at(a,kin,mid*R),at(b,kin,0));checks++;
         if(d+E<a.speed*half){
           if(depth<3&&Math.abs(hi-lo)>.001){const first=interval(lo,mid,depth+1);return first.ok?interval(mid,hi,depth+1):first;}
           return {ok:false,end:lo,blocker:{parts:[a.id,b.id],midDegrees:round(mid),gapStuds:round(d),status:d<-E?'nominal-overlap':'unresolved-bound'}};
         }
       }
       intervals++;return {ok:true,end:hi};
     }
     function scan(sign){let end=0;const neutral=interval(0,0);if(!neutral.ok)return {degrees:0,blocker:neutral.blocker};while(Math.abs(end)<limit-E){const r=interval(end,sign*Math.min(limit,Math.abs(end)+1));end=r.end;if(!r.ok)return {degrees:end,blocker:r.blocker};}return {degrees:end,blocker:null};}
     const neg=scan(-1),pos=scan(1),p=kin.wheelCentres[g],pivot=kin.pivots[g],travel=a=>point(p,pivot,a*R)[1]-p[1],ds=[travel(neg.degrees),travel(pos.degrees)];
     results[g]={minDegrees:neg.degrees,maxDegrees:pos.degrees,droopStuds:round(Math.min(0,...ds)),bumpStuds:round(Math.max(0,...ds)),negativeBlocker:neg.blocker,positiveBlocker:pos.blocker,intervals,checkedPairs:checks};
   }
   return {ok:true,independentLateralEnvelopes:true,sides:results,physicalFitCertified:false};
 }
 const sweep=(raw,kin,zones,limit=20)=>sweepGroups(raw,kin,zones,limit,2);
 const sweepSingle=(raw,kin,zones,limit=20)=>sweepGroups(raw,kin,zones,limit,1);
 return Object.freeze({pose,sweep,sweepSingle,point});
});
