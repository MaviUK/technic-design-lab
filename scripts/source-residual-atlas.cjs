/* Diagnostics on the four registered actual source masks and checked native
 * triangle occupancy. A projected empty region is not recovered 3D shape.
 * Connector projections identify source-compatible search directions only. */
'use strict';
const C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Gap=require('../car-fixed-source-gap-study'),H=require('../car-access-sha256'),W=N.WIDTH,T=N.HEIGHT,S=W*T;
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),project=(f,p)=>[dot(p,f.u)*f.scale+f.ox,f.oy-dot(p,f.v)*f.scale],round=n=>Math.round(n*100)/100,neighbors=i=>[...(i%W?[i-1]:[]),...(i%W<W-1?[i+1]:[]),...(i>=W?[i-W]:[]),...(i<S-W?[i+W]:[])],protectedRoles=new Set(['glass','side-window','windscreen','rear-window','headlight','rear-lamp','grille','front-bumper','rear-bumper']);
function componentAtlas(target,model,f){
 const labels=new Int16Array(S).fill(-1),d=Gap._distance(target),rows=[],q=new Int32Array(S);
 for(let i=0;i<S;i++){if(!target[i]||model[i]||labels[i]>=0)continue;const id=rows.length;let p=0,n=1,deep=0,maxDepth=0,weighted=0,touches=false,minX=W,minY=T,maxX=-1,maxY=-1,sumX=0,sumY=0;q[0]=i;labels[i]=id;
  while(p<n){const k=q[p++],x=k%W,y=Math.floor(k/W);sumX+=x+.5;sumY+=y+.5;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);deep+=d[k]>=3?1:0;maxDepth=Math.max(maxDepth,d[k]);weighted+=Math.min(6,d[k]);touches||=d[k]===1;for(const j of neighbors(k))if(target[j]&&!model[j]&&labels[j]<0){labels[j]=id;q[n++]=j;}}
  const u=x=>round((x-f.ox)/f.scale),v=y=>round((f.oy-y)/f.scale);
  rows.push({id,pixels:n,deep,weighted,maxDepth,internal:!touches,boundsPx:{left:minX,top:minY,right:maxX,bottom:maxY},planeStuds:{u:[u(minX),u(maxX+1)],v:[v(maxY+1),v(minY)],centre:[u(sumX/n),v(sumY/n)]},directCompatibleSeeds:0,raisedCompatibleSeeds:0,uniqueRootIds:new Set()});
 }
 const metrics=Gap._metrics(target,model,d);if(rows.reduce((n,r)=>n+r.pixels,0)!==metrics.missed||rows.reduce((n,r)=>n+r.deep,0)!==metrics.deep||rows.length!==metrics.components)throw Error('Missing region inventory differs.');
 return {labels,d,rows,metrics};
}
function sourceSeeds(layout){
 const v=C.validateAssembly(layout.placements);if(!v.ok||v.components.length!==1)throw Error('Exact connected mapped assembly required');const used=new Set(v.mates.map(q=>q.stud).filter(Boolean)),ports=new Set(v.mates.filter(q=>Number.isInteger(q.port)).map(q=>q.host+':'+q.port)),appearance={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},protectedIds=new Set(layout.researchWindowInsert?.skinIds??[]),g=layout.mount.groundPlaneStuds,rows=[];
 const add=(p,t,mode,normal)=>{const at=t.center.map((v,i)=>v-(i===1?g:0));for(const level of [0,1]){const reach=(mode==='bore'?.9:.4)+level;rows.push({id:t.id,host:p.id,mode,normal,raised:!!level,point:at.map((v,i)=>v+normal[i]*reach)});}};
 for(const q of layout.placements){if(protectedIds.has(q.id)||protectedRoles.has(appearance[q.id]))continue;const p=C.place(q);for(const t of p.studs)if(!used.has(t.id))add(p,t,'stud',t.normal);for(const t of p.ports)if(t.type==='round'&&t.depth===1&&!ports.has(t.id)){add(p,t,'bore',t.axis);add(p,t,'bore',t.axis.map(v=>-v||0));}}
 return rows;
}
function review(layout,job,meshes){
 if(!B.audit(layout.placements).complete||!B.verifyRoundTrip(layout.placements).unchanged)throw Error('Native mapping must be exact');const prep=N.prepare(job.target,job.source),specs=prep.frames.flatMap((f,i)=>!f.pose.oblique&&prep.foregroundRegistered[i]&&!prep.foregroundRegistered[i].clipped?[{frame:f,ref:prep.foregroundRegistered[i].mask,id:f.pose.id}]:[]);if(specs.length!==4)throw Error('Four occupied actual source masks required');
 const raster=R.createRasters({frames:specs.map(s=>s.frame)},meshes,layout.mount.groundPlaneStuds).raster(layout.placements),views=specs.map((s,i)=>{if(raster[i].clipped)throw Error('Native raster clipped');return {...s,model:raster[i].mask,...componentAtlas(s.ref,raster[i].mask,s.frame)};}),seeds=sourceSeeds(layout);let consistent=0,uncovered=0;
 const indices=(v,p)=>{const [x,y]=project(v.frame,p),i=Math.floor(x),j=Math.floor(y);return i>=0&&i<W&&j>=0&&j<T?j*W+i:-1;};
 for(const s of seeds){const locations=views.map(v=>indices(v,s.point));if(locations.some((i,j)=>i<0||!views[j].ref[i]))continue;consistent++;
  const missing=locations.map((i,j)=>[views[j],i]).filter(([v,i])=>!v.model[i]);if(missing.length)uncovered++;
  for(const [v,i] of missing){const row=v.rows[v.labels[i]];if(!row)throw Error('Residual component label missing');if(dot(s.normal,v.frame.n)<.99)continue;if(s.raised)row.raisedCompatibleSeeds++;else row.directCompatibleSeeds++;row.uniqueRootIds.add(s.id);}
 }
 return {schema:'technic-registered-native-source-residual-atlas-v1',parts:layout.placements.length,placementHash:H.hash(JSON.stringify(layout.placements)),inputHash:H.hash(JSON.stringify({target:job.target,source:job.source})),seedInventory:{projectedPoints:seeds.length,fourMaskConsistent:consistent,consistentWithAtLeastOneMissedPixel:uncovered},views:views.map(v=>{const rows=v.rows.map(({uniqueRootIds,...r})=>({...r,uniqueProjectedRootCount:uniqueRootIds.size})).sort((a,b)=>b.deep-a.deep||b.pixels-a.pixels);return {id:v.id,frame:{u:v.frame.u,v:v.frame.v,n:v.frame.n,scale:v.frame.scale,ox:v.frame.ox,oy:v.frame.oy},metrics:v.metrics,components:rows,deepMissingWithoutDirectSeed:rows.filter(r=>r.directCompatibleSeeds===0).reduce((n,r)=>n+r.deep,0),deepMissingWithoutAnySeed:rows.filter(r=>r.directCompatibleSeeds===0&&r.raisedCompatibleSeeds===0).reduce((n,r)=>n+r.deep,0)};}),scope:'Fixed registered source occupancy and exact native triangle raster only. Connector positions projected into all four observed masks and a missing pixel, with outward direction in that view, are search seeds only; they do not establish 3D surface depth, collision/fit or usable physical connections.',physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false};
}
module.exports={componentAtlas,review};
