// Source-derived stopped axle, pinion key access and all-angle conservative
// radial bounds. Real pinned components, CC BY 4.0, no source meshes embedded.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),L=require('../ldraw-preview'),S=require('./cad-differential-source.cjs'),Pinion=require('./cad-differential-pinion.cjs'),D=require('../car-differential-source-profile'),N=require('../cad-native-parts'),B=require('../cad-bridge'),Bush=require('../car-shock-source').halfBush;
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),up=x=>Math.ceil(x*1e6)/1e6,down=x=>Math.floor(x*1e6)/1e6,round=x=>Math.round(x*1e6)/1e6||0,I=[1,0,0,0,1,0,0,0,1],dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
const transform=(ts,r)=>ts.map(t=>t.map(v=>r.position.map((n,i)=>n+dot(r.matrix.slice(3*i,3*i+3),v))));
const rotationX=d=>{const a=d*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return [1,0,0,0,c,-s,0,s,c];};
const mm=(a,b)=>[0,1,2].flatMap(i=>[0,1,2].map(j=>dot(a.slice(i*3,i*3+3),[b[j],b[j+3],b[j+6]])));
function get(folder,id){
 const b=S.bundle(folder,id),g=L.parse(b),ts=S.triangles(g,{position:[0,0,0],matrix:I});
 const q={rootSha256:hash(b.files[b.root]),bundleSha256:hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))])),triangles:ts.length,boundsLdu:S.bounds(ts)};
 const p=N.parts[id==='32123a'?'4265c':id],d=D.parts[id];
 assert.equal(q.rootSha256,p?.sourceRootSha256??d?.rootSha256);assert.equal(q.bundleSha256,p?.sourceBundleSha256??d?.bundleSha256);
 return {ts,vertices:ts.flat(),q};
}
function crossing(t,x,y){
 const [a,b,c]=t,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],d=ux*vy-uy*vx;
 if(Math.abs(d)<1e-9)return null;const dx=x-a[0],dy=y-a[1],u=(dx*vy-dy*vx)/d,v=(ux*dy-uy*dx)/d;
 return u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7?a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]):null;
}
function boundPlanet(verts,r){
 const center=r.position.slice(0,2),rad=Math.hypot(...center),u=rad?center.map(n=>n/rad):[1,0],v=[-u[1],u[0]],
 a=[r.matrix[0],r.matrix[3]],b=[r.matrix[1],r.matrix[4]],axis=[r.matrix[2],r.matrix[5]],
 amp=d=>Math.hypot(dot(a,d),dot(b,d));
 return up(Math.max(...verts.map(([x,y,z])=>{const o=center.map((n,i)=>n+z*axis[i]),rho=Math.hypot(x,y);return Math.hypot(Math.abs(dot(o,u))+rho*amp(u),Math.abs(dot(o,v))+rho*amp(v));})));
}
function generate(folder){
 const p=Object.fromEntries(['55013','32270','64179','32524','32526','65414','65413','6589'].map(id=>[id,get(folder,id)])),g=p['32270'],shaft=p['55013'],outer=shaft.vertices.filter(q=>Math.hypot(q[1],q[2])>6.2);
 const flange=[Math.min(...outer.map(v=>v[0])),Math.max(...outer.map(v=>v[0]))],radius=up(Math.max(...shaft.vertices.map(v=>Math.hypot(v[1],v[2]))));
 assert.deepEqual(flange,[78,80]);assert.deepEqual(shaft.q.boundsLdu.min,[-79.5,-8,-8]);assert.deepEqual(shaft.q.boundsLdu.max,[80,8,8]);assert(radius<=.401*20);
 const pts=[];for(const x of [-5.6,-3,0,3,5.6])for(const y of [-1.9,0,1.9])pts.push([x,y],[y,x]);
 const unique=[...new Map(pts.map(q=>[q.join(','),q])).values()],off=[[-3.5,-3.5],[-3.5,3.5],[3.5,-3.5],[3.5,3.5]],hits=q=>g.ts.map(t=>crossing(t,...q)).filter(v=>v!==null&&v>=-10-1e-7&&v<=10+1e-7);
 assert(unique.every(q=>hits(q).length===0),'Pinion cross-key corridor sampled obstruction');assert(off.every(q=>hits(q).length>0),'Off-key ray must meet gear material');
 const nonCrown=D.records.filter(r=>r.id!=='crown').map(r=>({id:r.id,radiusLdu:r.id==='casing'?up(Math.max(...p['65414'].vertices.map(v=>Math.hypot(v[0],v[1])))):boundPlanet(p['6589'].vertices,r)}));
 const crownRadius=up(Math.max(...p['65413'].vertices.map(v=>Math.hypot(v[0],v[1])))),gearRadius=up(Math.max(...g.vertices.map(v=>Math.hypot(v[0],v[1])))),
  root=B.audit([{id:'input-root',part:'64179',position:[3,1,0],axis:[1,0,0],along:[0,1,0],colour_key:'unspecified'}]).records[0],rootTs=transform(p['64179'].ts,root),
  swept={min:[30,-gearRadius,-gearRadius],max:[70,gearRadius,gearRadius]},rootGap=down(Math.min(...rootTs.map(t=>{const b=S.bounds([t]);return Math.max(...b.min.map((n,i)=>Math.max(n-swept.max[i],swept.min[i]-b.max[i])));})));
 assert(rootGap>0,'Root frame source triangles intrude into swept pinion envelope.');
 const boxGap=(triangles,box)=>down(Math.min(...triangles.map(t=>{const b=S.bounds([t]);return Math.max(...b.min.map((n,i)=>Math.max(n-box.max[i],box.min[i]-b.max[i])));})));
 const middle=[],bearings=[];
 const supportRecord=(id,part,position,axis,along)=>B.audit([{id,part,position,axis,along,colour_key:'unspecified'}]).records[0];
 for(const sign of [-1,1]){
   const r=supportRecord('input-middle','64179',[5,1,sign],[1,0,0],[0,1,0]),box={min:[90,-9.001,-9.001],max:[110,9.001,9.001]},gap=boxGap(transform(p['64179'].ts,r),box);assert(gap>0);
   middle.push({sign,record:r,boxLdu:box,minimumSourceTriangleAabbSeparationLdu:gap});
   const rs=[supportRecord('input-station-a','32524',[4,0,-3],[1,0,0],[0,0,1]),supportRecord('input-station-b','32526',[6,0,-sign],[-sign,0,0],[0,0,sign])];
   for(const [i,r] of rs.entries()){
     const ts=transform(p[r.modelId].ts,r),nativeX=i===0?80:120,rev=ts.map(t=>t.map(([x,y,z])=>[y,z,x-nativeX])),samples=[[0,0],...Array.from({length:16},(_,j)=>[5.6*Math.cos(j*Math.PI/8),5.6*Math.sin(j*Math.PI/8)])];
     assert(samples.every(q=>rev.every(t=>{const h=crossing(t,...q);return h===null||h< -10-1e-7||h>10+1e-7;})),'Bearing source key corridor blocked.');
     bearings.push({sign,id:r.id,record:r,boreInteriorRays:samples.length,sourceAxialSpanLdu:[nativeX-10,nativeX+10]});
   }
 }
 const shaftPhase=mm(rotationX(15),B.audit([{id:'shaft',part:'55013',position:[0,0,0],axis:[1,0,0],along:[0,0,1],colour_key:'unspecified'}]).records[0].matrix).map(round),
  gearPhase=Pinion.pinionMatrix(15).map(round),phaseBounds={shaft:S.bounds(transform(shaft.ts,{position:[0,0,0],matrix:shaftPhase})),gear:S.bounds(transform(g.ts,{position:[0,0,0],matrix:gearPhase}))};
 return {schema:'technic-supported-pinion-source-profile-v1',parts:Object.fromEntries(Object.entries(p).map(([id,v])=>[id,v.q])),stoppedAxle:{id:'55013',nativePositiveFlangeSpanLdu:flange,localKeyedSpanLdu:[-78,79.5],maximumRadialLdu:radius,usableRodMaximumRadialLdu:up(Math.max(...shaft.vertices.filter(v=>v[0]<78-1e-7).map(v=>Math.hypot(v[1],v[2])))),sourceAuthor:'Philippe Hurbain'},
  pinion:{modelId:'32270',keyInteriorRays:unique.length,offKeyMaterialRays:off.length,maximumRadialLdu:gearRadius,axialSpanLdu:[-10,10],phaseDeg:15},
  nonCrownRadialLdu:nonCrown,maximumNonCrownRadialLdu:Math.max(...nonCrown.map(q=>q.radiusLdu)),crownMaximumRadialLdu:crownRadius,crownUnshiftedAxialRangeLdu:[10,30],
  rootFrame:{record:root,sweptPinionBoxLdu:swept,minimumSourceTriangleAabbSeparationLdu:rootGap,triangles:rootTs.length},middleFrames:middle,bearings,phaseMatrices:{shaft:shaftPhase,gear:gearPhase},phaseBoundsLdu:phaseBounds,
  halfBush:{modelId:Bush.modelId,maximumRadialLdu:up(Bush.radiusStuds*20),halfDepthLdu:Bush.halfWidthStuds*20},physicalFitCertified:false,scope:'Pinned source bounds, finite pinion key rays, conservative all-angle radial bounds and fixed root-frame source triangle AABB separation. No measured tolerances, loaded alignment, gear conjugacy or physical fit.'};
}
function verifyBush(folder){
 const b=get(folder,'32123a'),r=up(Math.max(...b.vertices.map(v=>Math.hypot(v[0],v[1]))));assert(r<=up(Bush.radiusStuds*20));assert.deepEqual(b.q.boundsLdu.min.slice(2),[-5]);assert.deepEqual(b.q.boundsLdu.max.slice(2),[5]);
}
if(require.main===module){const [folder,mode,requireBush]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);if(mode==='--verify'){assert.deepEqual(p,require('../car-differential-input-source-profile'));if(requireBush==='--require-bush')verifyBush(folder);console.log('Verified actual stopped axle, key corridor, radial and root-frame source separation.');}else{fs.writeFileSync(mode,'/* Generated source geometry facts; scripts/cad-differential-input-source.cjs. */\n(function(r,f){const p=f();if(typeof module===\'object\'&&module.exports)module.exports=p;else r.TechnicDifferentialInputSourceProfile=p;})(typeof globalThis!==\'undefined\'?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(JSON.stringify({shaft:p.stoppedAxle,radial:p.maximumNonCrownRadialLdu,gear:p.pinion,root:p.rootFrame.minimumSourceTriangleAabbSeparationLdu}));}}
module.exports={generate,verifyBush,rotationX,mm};
