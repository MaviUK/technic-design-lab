/* Independent rear wheel source motion research, no differential or drive.
 * Exact dyadic swept radial tests for neutral axial placement with two
 * independently rotating coaxial groups. Round bearing contacts are
 * localized diagnostic evidence only; no physical/solid/run claim. */
'use strict';
const C=require('./connections'),B=require('./cad-bridge'),Route=require('./car-nominal-wheel-power-routes'),Axle=require('./car-source-axle-release'),Pin=require('./car-source-pin-release'),X=require('./car-source-invariant-boundary'),H=require('./car-access-sha256');
const E=X.exact,A=X.add,S=X.sub,M=X.mul,K=X.cmp,D=X.describe,z=E(0),one=E(1),sq=a=>M(a,a),min=(a,b)=>K(a,b)<=0?a:b,max=(a,b)=>K(a,b)>=0?a:b,sub=(a,b)=>a.map((v,i)=>S(v,b[i])),dot=(a,b)=>a.reduce((s,v,i)=>A(s,M(v,b[i])),z),cross=(a,b)=>S(M(a[0],b[1]),M(a[1],b[0])),norm=a=>dot(a,a),bounds=a=>a.reduce(([lo,hi],x)=>[min(lo,x),max(hi,x)],[a[0],a[0]]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pair=(a,b)=>[a,b].sort().join('/'),flags={physicalFitCertified:false,sourceRunningFitCertified:false,sourceContinuousMotionAccepted:false,solidNoncontainmentCertified:false,runningDriveAccepted:false,retentionUnderLoadAccepted:false,differentialMotionAccepted:false,independentCADAccepted:false,wholeAssemblyMouldFitAccepted:false,sourceBearingMotionAccepted:false};
function transform(r,p){const q=p.map(E);return r.position.map((n,i)=>A(E(n),dot(r.matrix.slice(i*3,i*3+3).map(E),q)));}
function gap(a,b){return max(S(b[0],a[1]),S(a[0],b[1]));}
function axisDistance(interval,p){return K(p,interval[0])<0?S(interval[0],p):K(p,interval[1])>0?S(p,interval[1]):z;}
function boxRadialSeparated(box,p,r2){return K(A(sq(axisDistance(box[0],p[0])),sq(axisDistance(box[1],p[1]))),r2)>0;}
function edgeBeyond(a,b,r2){
 const v=sub(b,a),len=norm(v);if(!len.n)return K(norm(a),r2)>0;
 const t=S(z,dot(a,v));if(K(t,z)<=0)return K(norm(a),r2)>0;if(K(t,len)>=0)return K(norm(b),r2)>0;
 return K(sq(cross(a,v)),M(r2,len))>0;
}
function radialTriangleSeparated(points,p,r2){
 const a=points.map(v=>sub(v.slice(0,2),p)),u=sub(a[1],a[0]),v=sub(a[2],a[0]),area=cross(u,v),s=a.map((x,i)=>cross(sub(a[(i+1)%3],x),x.map(n=>S(z,n))));
 if(area.n&&s.every(x=>K(x,z)*K(area,z)>=0))return false;
 return a.every((x,i)=>edgeBeyond(x,a[(i+1)%3],r2));
}
function records(mesh){if(!mesh?.faces?.length||mesh.faces.length%12)throw Error('Missing source mesh');const f=mesh.faces,cache=new Map(),points=[];for(let i=0;i<f.length;i+=12){const tri=[0,3,6].map(j=>{const p=[f[i+j],f[i+j+1],f[i+j+2]],key=p.join('/');if(!cache.has(key))cache.set(key,p);return cache.get(key);});points.push(tri);}return {triangles:points,points:[...cache.values()],local:points.flat().reduce((b,p)=>b.map((q,i)=>[Math.min(q[0],p[i]),Math.max(q[1],p[i])]),[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]])};}
function transformedBox(r,local){const pts=[];for(const x of local[0])for(const y of local[1])for(const z of local[2])pts.push(transform(r,[x,y,z]));return [0,1,2].map(i=>bounds(pts.map(p=>p[i])));}
function exactTriangles(r,m){const cache=new Map(),point=p=>{if(!cache.has(p))cache.set(p,transform(r,p));return cache.get(p);};return m.triangles.map(t=>t.map(point));}
function radialRadius(r,m,p){let radius=z;for(const q of m.points)radius=max(radius,norm(sub(transform(r,q).slice(0,2),p)));return radius;}
function triangleSlabSeparated(points,p,r2,axial){const b=bounds(points.map(v=>v[2]));if(K(gap(b,axial),z)>0)return true;return radialTriangleSeparated(points,p,r2);}
function bearing(rotor,fixed,mates,placed,meshes){
 if(!mates.length||!mates.every(m=>m.type==='free-rotation'&&m.shaft===rotor.record.id&&m.host===fixed.record.id))return null;
 let ps;try{ps=mates.map(m=>Axle.profile({shaft:rotor.record,host:fixed.record,placedShaft:placed.get(rotor.record.id),port:placed.get(fixed.record.id).ports.find(p=>p.index===m.port),mate:m},meshes));}catch(e){return {status:'bearing-profile-withheld',reason:e.message};}
 const pivot=rotor.record.position.slice(0,2);
 if(ps.some(p=>!p.valid||p.axis!==2||p.centre.slice(0,2).some((x,i)=>Math.abs(x-pivot[i])>1e-7)))return {status:'bearing-profile-withheld',reason:'Nominal round source profile unavailable'};
 const guard=.0002,slabs=ps.map(p=>[p.centre[2]-p.halfDepthLdu-guard,p.centre[2]+p.halfDepthLdu+guard]).sort((a,b)=>a[0]-b[0]),lo=rotor.physicalAxial[0],hi=rotor.physicalAxial[1],outside=[];let at=lo;
 for(const [a,b] of slabs){if(a>at)outside.push([at,Math.min(a,hi)]);at=Math.max(at,b);}if(at<hi)outside.push([at,hi]);
 const rows=outside.filter(([a,b])=>b>a).map(([lo,hi])=>({lo,hi,...Pin.radialSlab(ps[0].hostTriangles,[...pivot,0],2,lo,hi)})),ok=rows.every(r=>r.minimumRadiusLdu===null||r.minimumRadiusLdu>ps[0].maximumShaftRadiusLdu+.0002);
 return {status:ok?'conditional-round-bore-local-contact-only':'bearing-outside-contact-withheld',ports:ps.map(p=>({port:p.port,centre:p.centre,halfDepthLdu:p.halfDepthLdu,minimumBoreRadiusLdu:p.minimumBoreRadiusLdu,maximumShaftRadiusLdu:p.maximumShaftRadiusLdu})),outside:rows,sourceBearingMotionAccepted:false};
}
function review(layout,meshes){
 const raw=layout?.placements,v=C.validateAssembly(raw),routes=Route.inspect(raw),mount=layout.mount?.mounts;
 if(!Array.isArray(mount)||mount.length!==4||!v.ok||!B.audit(raw).complete||!B.verifyRoundTrip(raw).unchanged||!Array.isArray(routes.wheels)||routes.wheels.length!==4)throw Error('Exact mapped independently supported four-wheel mounted assembly required.');
 const rearX=layout.source?.frontEnd==='right'?Math.min(...mount.map(m=>m.centre[0])):Math.max(...mount.map(m=>m.centre[0])),rear=mount.filter(m=>m.centre[0]===rearX).map(m=>routes.wheels.find(w=>w.rim===m.rimId)),by=new Map(B.exportModel(raw).records.map(r=>[r.id,r])),placed=new Map(raw.map(p=>[p.id,C.place(p)])),groups=new Map(),pivots=[];
 if(rear.length!==2||rear.some(w=>!w?.nominalBearingSupported||w.shafts.length!==1||w.keyedUnsupportedHosts.length)||rear[0].group===rear[1].group||routes.gearPitchPairs.some(p=>p.groups.some(g=>rear.some(w=>w.group===g))))throw Error('Uncoupled, keyed, individually rotating rear shafts required.');
 for(const w of rear){const shaft=by.get(w.shafts[0]),p=placed.get(shaft.id),g=routes.rotorGroups.find(g=>g.id===w.group),pv=shaft.position.slice(0,2);if(!p.rod||Math.abs(p.rod.axis[2])!==1||!g||g.parts.some(id=>!by.has(id)||!same(by.get(id).position.slice(0,2),pv)))throw Error('Exact rear group axis unavailable.');
  const pivot=pv.map(E);pivots.push({group:g.id,shaft:shaft.id,wheel:w.rim,parts:g.parts,pivotLdu:pv,bearings:w.bearings});
  for(const id of g.parts){if(groups.has(id))throw Error('Nonindependent rotor groups');groups.set(id,{id:g.id,pivot});}
 }
 const catalogue=new Map(),sourceFor=r=>{if(!catalogue.has(r.modelId))catalogue.set(r.modelId,records(meshes.get(r.modelId)));return catalogue.get(r.modelId);};
 const rows=[...by.values()].map(record=>{const m=sourceFor(record),box=transformedBox(record,m.local),g=groups.get(record.id);let physicalAxial=null;if(g){const pts=m.points.map(p=>transform(record,p)[2]);const ax=bounds(pts);box[2]=ax;let a=Number(ax[0].n)*2**ax[0].e,b=Number(ax[1].n)*2**ax[1].e;physicalAxial=[a,b];}
   return {record,m,box,g,physicalAxial,r2:g?radialRadius(record,m,g.pivot):null};}),mates=new Map(),counts={strictAxial:0,sharedAxialBoundary:0,strictRadialBox:0,strictRadialTriangles:0,localizedRoundBearing:0,unresolved:0,sameRigidRotor:0},details=[];
 for(const m of v.mates){const k=pair(m.shaft,m.host);if(!mates.has(k))mates.set(k,[]);mates.get(k).push(m);}
 let considered=0;
 for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++){
  let a=rows[i],b=rows[j];if(!a.g&&!b.g)continue;considered++;if(a.g?.id===b.g?.id){counts.sameRigidRotor++;continue;}if(!a.g)[a,b]=[b,a];const r={ids:[a.record.id,b.record.id],models:[a.record.modelId,b.record.modelId]};let ax=gap(a.box[2],b.box[2]),sign=K(ax,z);if(sign===0&&!b.g){const precise=bounds(b.m.points.map(p=>transform(b.record,p)[2]));ax=gap(a.box[2],precise);sign=K(ax,z);}
  if(sign>0){counts.strictAxial++;continue;}if(sign===0){counts.sharedAxialBoundary++;details.push({...r,status:'exact-shared-axial-boundary',axialGap:D(ax)});continue;}
  if(b.g){counts.unresolved++;details.push({...r,status:'independent-rotor-source-volume-overlap-unresolved'});continue;}
  if(boxRadialSeparated(b.box,a.g.pivot,a.r2)){counts.strictRadialBox++;continue;}
  const mt=mates.get(pair(...r.ids))??[];
  if(mt.length){const q=bearing(a,b,mt,placed,meshes);if(q?.status==='conditional-round-bore-local-contact-only')counts.localizedRoundBearing++;else counts.unresolved++;details.push({...r,...(q??{status:'relative-nominal-mate-unresolved'})});continue;}
  if(!b.tris)b.tris=exactTriangles(b.record,b.m);const t=b.tris.findIndex(t=>!triangleSlabSeparated(t,a.g.pivot,a.r2,a.box[2]));
  if(t<0){counts.strictRadialTriangles++;continue;}
  counts.unresolved++;details.push({...r,status:'conservative-radial-proof-withheld',firstUnseparatedTriangle:t});
 }
 if(Object.values(counts).reduce((a,b)=>a+b,0)!==considered)throw Error('Incomplete rear rotor pair inventory');
 return {schema:'technic-independent-rear-rotation-source-research-v1',parts:raw.length,placementSha256:H.hash(JSON.stringify(raw)),nominalGroups:pivots,considered,counts,details,strictNonMatingSourcePairs:counts.strictAxial+counts.strictRadialBox+counts.strictRadialTriangles,scope:'Exact dyadic axial bounds and projected triangle squared distance establish strict source surface separation for individual independent complete circular rear rotor sweeps at neutral axial position. Shared planes have zero positive clearance. Round bearing localization is conditional sampled geometry, not accepted bearing motion. Unresolved is not collision. No differential, transmission, solid noncontainment, load, physical fit, wheel float or simultaneous front steering claim.',...flags};
}
module.exports=Object.freeze({transform,gap,radialTriangleSeparated,triangleSlabSeparated,boxRadialSeparated,review,flags});
