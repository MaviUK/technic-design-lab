/* Section-by-section diagnostic for the original pinned LDraw coupler
 * and seated shaft. This does not change the strict source gate; open or
 * branched section contours and numerical inconsistency remain unresolved.
 * No clearance, physical fit, torque or continuous-motion certification. */
'use strict';
const E=1e-7,MERGE=1e-5,AREA=1e-5,flags={physicalFitCertified:false,ordinaryAssemblyAccepted:false,sourceContinuousMotionAccepted:false,releaseEligible:false};
const uniq=(a,e=E)=>a.slice().sort((x,y)=>x-y).filter((x,i,b)=>i===0||x-b[i-1]>e);
const pkey=p=>p.map(x=>Math.round(x/MERGE)).join(',');
function slice(triangles,z){
 const segments=[],seen=new Set();
 if(triangles.some(t=>t.some(p=>Math.abs(p[2]-z)<E)))throw Error('Section must avoid source vertex planes.');
 for(const t of triangles){const hits=[];for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3];if((a[2]<z)===(b[2]<z))continue;const d=(z-a[2])/(b[2]-a[2]);hits.push([a[0]+d*(b[0]-a[0]),a[1]+d*(b[1]-a[1])]);}
  if(!hits.length)continue;if(hits.length!==2)throw Error('Malformed triangle-plane intersection.');const [a,b]=hits,k=[pkey(a),pkey(b)].sort();if(k[0]===k[1])continue;const token=k.join('|');if(seen.has(token))continue;seen.add(token);segments.push([a,b]);
 }
 const degree=new Map();for(const seg of segments)for(const p of seg){const k=pkey(p);degree.set(k,(degree.get(k)??0)+1);}
 const endpoints=[...degree.values()],boundary={segments:segments.length,vertices:degree.size,dangling:endpoints.filter(n=>n===1).length,branched:endpoints.filter(n=>n>2).length,closed:segments.length>0&&endpoints.every(n=>n===2)};
 return {segments,boundary};
}
function lines(segments,swap=false){
 const rows=[],events=[];
 for(const s of segments){let [a,b]=s.map(p=>swap?[p[1],p[0]]:p);if(b[1]<a[1])[a,b]=[b,a];events.push(a[1],b[1]);if(b[1]-a[1]<=E)continue;const m=(b[0]-a[0])/(b[1]-a[1]);rows.push({lo:a[1],hi:b[1],m,c:a[0]-m*a[1]});}
 return {rows,events};
}
function intervals(lines,y){
 const x=uniq(lines.filter(l=>l.lo<y&&y<l.hi).map(l=>l.m*y+l.c),MERGE);
 if(x.length%2)return null;
 return Array.from({length:x.length/2},(_,i)=>[x[2*i],x[2*i+1]]).filter(q=>q[1]-q[0]>E);
}
function scan(a,b,swap=false){
 const p=lines(a,swap),q=lines(b,swap),all=p.rows.concat(q.rows),events=p.events.concat(q.events);
 for(let i=0;i<all.length;i++)for(let j=0;j<i;j++){const l=all[i],r=all[j],d=l.m-r.m;if(Math.abs(d)<E)continue;const y=(r.c-l.c)/d;if(y>Math.max(l.lo,r.lo)+E&&y<Math.min(l.hi,r.hi)-E)events.push(y);}
 const ys=uniq(events),total={bands:0,unresolved:0,stationaryArea:0,shaftArea:0,overlapArea:0,maxOverlapWidth:0};
 const breadth=a=>a.reduce((n,p)=>n+p[1]-p[0],0);
 for(let i=1;i<ys.length;i++){const dy=ys[i]-ys[i-1];if(dy<=E)continue;total.bands++;const y=(ys[i]+ys[i-1])/2,l=intervals(p.rows,y),r=intervals(q.rows,y);if(!l||!r){total.unresolved++;continue;}
  total.stationaryArea+=breadth(l)*dy;total.shaftArea+=breadth(r)*dy;
  for(const u of l)for(const v of r){const w=Math.min(u[1],v[1])-Math.max(u[0],v[0]);if(w>E){total.overlapArea+=w*dy;total.maxOverlapWidth=Math.max(total.maxOverlapWidth,w);}}
 }
 return total;
}
function section(stationary,moving,z){
 const a=slice(stationary,z),b=slice(moving,z),x=scan(a.segments,b.segments),y=scan(a.segments,b.segments,true),consistent=['stationaryArea','shaftArea','overlapArea'].every(k=>Math.abs(x[k]-y[k])<Math.max(AREA,1e-7*Math.max(Math.abs(x[k]),Math.abs(y[k]))));
 const resolved=a.boundary.closed&&b.boundary.closed&&!x.unresolved&&!y.unresolved&&consistent&&x.stationaryArea>AREA&&x.shaftArea>AREA;
 return {z,stationaryBoundary:a.boundary,shaftBoundary:b.boundary,x,y,consistent,resolved,positiveSourceMaterialOverlapObserved:resolved&&x.overlapArea>AREA&&y.overlapArea>AREA};
}
function diagnose(stationary,moving,{lo,hi}={}){
 if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi<=lo)throw Error('A valid seated overlap interval is required.');
 const z=uniq([lo,hi,...stationary.concat(moving).flatMap(t=>t.map(p=>p[2])).filter(v=>v>lo+E&&v<hi-E)]),rows=[];
 for(let i=1;i<z.length;i++){const dz=z[i]-z[i-1];if(dz<=1e-5)continue;for(const f of [.2,.5,.8])rows.push(section(stationary,moving,z[i-1]+f*dz));}
 const resolved=rows.filter(r=>r.resolved),positive=resolved.filter(r=>r.positiveSourceMaterialOverlapObserved),max=positive.slice().sort((a,b)=>b.x.overlapArea-a.x.overlapArea)[0],classification=positive.length?'source-material-overlap-observed':resolved.length===rows.length&&rows.length?'no-positive-material-overlap-in-sampled-sections':'unresolved-contour-or-sampling';
 return {classification,interval:[lo,hi],sourceVertexIntervals:z.length-1,sampledSections:rows.length,resolvedSections:resolved.length,positiveSections:positive.length,maxOverlapAreaLdu2:max?.x.overlapArea??null,maxOverlapFractionOfShaft:max?max.x.overlapArea/max.x.shaftArea:null,maxOverlapWidthLdu:max?Math.max(max.x.maxOverlapWidth,max.y.maxOverlapWidth):null,maxSectionZLdu:max?.z??null,rows,...flags};
}
module.exports={slice,scan,section,diagnose,flags};
