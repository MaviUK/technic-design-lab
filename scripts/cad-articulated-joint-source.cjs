// Pinned LDraw source observations. Intended joint surfaces contact in real
// mechanisms; triangle surface crossings alone neither certify jam nor fit.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),S=require('./cad-differential-source.cjs'),L=require('../ldraw-preview'),M=require('./cad-bevel-mesh.cjs'),K=require('../car-articulated-joint-kinematics'),N=require('../cad-native-parts');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),E=1e-7,R=n=>Math.round(n*1e6)/1e6||0,up=x=>Math.ceil(x*1e6-1e-9)/1e6||0,down=x=>Math.floor(x*1e6+1e-9)/1e6||0,
 jointIds=['61903','62520','62519','92906','32494','52730','52731'],shaftIds=['32062','4519','3705','32073','3706','44294','3707','60485','3737'],wheelIds=['41896','44772','41897','2997'],
 offsets=[0,22.5,45,67.5,90],coarseBends=[0,-20,20],coarseSpin=[0,30,60,90,120,150],bendSamples=[-25,-20,-15,-10,-5,0,5,10,15,20,25],spins=Array.from({length:24},(_,i)=>i*15),
 policy={coarsePhaseOffsetsDeg:offsets,coarseBendsDeg:coarseBends,coarseSpinDegrees:coarseSpin,bendSamplesDeg:bendSamples,spinDegrees:spins,sourceClearanceContinuousAccepted:false};
function crossing(t,x,y){const [a,b,c]=t,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],d=ux*vy-uy*vx;if(Math.abs(d)<1e-9)return null;const dx=x-a[0],dy=y-a[1],u=(dx*vy-dy*vx)/d,v=(ux*dy-uy*dx)/d;return u>=-E&&v>=-E&&u+v<=1+E?a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]):null;}
const rays=()=>{const a=[];for(const x of [-5.6,-3,0,3,5.6])for(const y of [-1.9,0,1.9])a.push([x,y],[y,x]);return [...new Map(a.map(p=>[p.join(','),p])).values()];},offKey=[[-3.5,-3.5],[-3.5,3.5],[3.5,-3.5],[3.5,3.5]];
function hits(t,p){return [...new Set(t.map(v=>crossing(v,...p)).filter(n=>n!==null).map(R))].sort((a,b)=>b-a);}
function radialMin(t){const a=t.map(p=>p.slice(0,2)),cross=(v,w)=>v[0]*w[1]-v[1]*w[0],signs=a.map((v,i)=>cross(v,a[(i+1)%3]));if(signs.every(x=>x>=-E)||signs.every(x=>x<=E)){if(Math.abs(cross([a[1][0]-a[0][0],a[1][1]-a[0][1]],[a[2][0]-a[0][0],a[2][1]-a[0][1]]))>E)return 0;}return Math.min(...a.map((v,i)=>{const w=a[(i+1)%3],d=w.map((n,k)=>n-v[k]),q=d[0]**2+d[1]**2,u=q?Math.max(0,Math.min(1,-(v[0]*d[0]+v[1]*d[1])/q)):0;return Math.hypot(v[0]+u*d[0],v[1]+u*d[1]);}));}
function generate(folder){
 const bundle={},mesh={},parts={};for(const id of [...jointIds,...shaftIds,...wheelIds]){
   const b=S.bundle(folder,id),n=N.parts[id],g=L.parse(b),rootSha256=hash(b.files[b.root]),bundleSha256=hash(JSON.stringify([b.root,Object.entries(b.files).sort(([a],[b])=>a.localeCompare(b))]));
   if(n){assert.equal(rootSha256,n.sourceRootSha256);assert.equal(bundleSha256,n.sourceBundleSha256);}
   bundle[id]=b;mesh[id]=g;const t=S.triangles(g,{matrix:n?.matrix??K.I,position:n?.offset??[0,0,0]}),bounds=S.bounds(t);
   parts[id]={rootSha256,bundleSha256,sourceTitle:b.files[b.root].split(/\r?\n/)[0].replace(/^0 /,''),sourceAuthor:b.files[b.root].split(/\r?\n/).find(x=>x.startsWith('0 Author:'))?.slice(10).trim()??null,triangleCount:t.length,boundsLdu:bounds,maximumRadialLdu:up(Math.max(...t.flat().map(p=>Math.hypot(p[0],p[1]))))};
 }
 const ts=(id,r={})=>S.triangles(mesh[id],{matrix:r.matrix??N.parts[id]?.matrix??K.I,position:r.position??N.parts[id]?.offset??[0,0,0]}),
  socketProfiles={};
 for(const [id,mouth] of [['62520',30],['32494',50],['52731',50]]){
   const t=ts(id),rows=rays().map(p=>({ray:p,hits:hits(t,p).filter(z=>z>=0&&z<=mouth+E)})),bottom=Math.max(...rows.flatMap(r=>r.hits)),off=offKey.map(p=>({ray:p,hits:hits(t,p).filter(z=>z>=0&&z<=mouth+E)}));
   assert(bottom<mouth);assert(off.some(q=>q.hits.includes(mouth)));socketProfiles[id]={mouthLdu:mouth,maximumSampledObstructionLdu:bottom,minimumClearAxialDepthLdu:R(mouth-bottom),maximumProvisionalInsertionLdu:R(mouth-bottom-.5),interiorRayCount:rows.length,coreMinimumClearAxialDepthLdu:R(mouth-Math.max(...rows.filter(q=>Math.hypot(...q.ray)<=5.6+E).flatMap(q=>q.hits))),offKeyAtMouthRays:off.filter(r=>r.hits.includes(mouth)).length,offKeyRayCount:off.length,interiorRayEvidence:rows,offKeyRayEvidence:off,fullSocketFitCertified:false};
 }
 const femaleProfiles={};for(const id of ['92906','52730']){
   const t=ts(id),tip=-parts[id].boundsLdu.min[2],crossStart=20,off=offKey.map(p=>hits(t,p).filter(z=>z<=-crossStart+E));assert(off.every(q=>q.includes(-20)));
   // Source near-edge ray crossings sample the chamfered end. Use a
   // conservative full-section end before all sampled axial tip crossings.
   const end=-Math.max(...rays().filter(p=>Math.hypot(...p)>5).flatMap(p=>hits(t,p).filter(z=>z<-crossStart-E)));
   femaleProfiles[id]={tipReachLdu:tip,provisionalFullKeySpanLdu:[crossStart,down(end)],sampledTipChamferAllowanceLdu:up(tip-end),bodyShoulderReachLdu:crossStart,offKeyCrossStartRays:off.length,fullShaftFitCertified:false};
 }
 const wheelProfiles={};for(const [diameter,rim,tyre] of [[56,'41896','41897'],[81.6,'44772','2997']]){
   const t=ts(rim),r=rays().map(p=>hits(t,p)),off=offKey.map(p=>hits(t,p));assert(r.every(q=>q.length===0));assert(off.every(q=>JSON.stringify(q)===JSON.stringify(off[0])&&q.length===2));
   const centralCorridors=[10,11,14.5].map(radius=>{const near=t.filter(v=>radialMin(v)<=radius+E);assert(near.length);return {radiusLdu:radius,earliestPossibleSourceSurfaceLdu:down(Math.min(...near.flat().map(p=>p[2]))),latestPossibleSourceSurfaceLdu:up(Math.max(...near.flat().map(p=>p[2]))),method:'Conservative axial bound on all triangles whose projected 2D distance is inside the cylinder radius.'};});
   wheelProfiles[diameter]={rim,tyre,keyedBoreSpanLdu:off[0].slice().sort((a,b)=>a-b),interiorThroughRays:r.length,offKeyFaceRays:off.length,tyreLateralHalfWidthLdu:parts[tyre].boundsLdu.max[2],centralCorridors,physicalFitCertified:false};
 }
 const shafts=shaftIds.map(id=>({id,nominalLengthStuds:require('../parts').byId[id].length,sourceLengthLdu:R(parts[id].boundsLdu.max[2]-parts[id].boundsLdu.min[2]),maximumRadialLdu:parts[id].maximumRadialLdu}));
 const short= bundle['61903'];const poseLines=short.files[short.root].split(/\r?\n/).map(s=>s.trim().split(/\s+/)).filter(t=>t[0]==='1');
 assert.deepEqual(poseLines.map(t=>[t[14].replace(/\.dat$/,''),t.slice(5,14).map(Number)]),[['62520',K.I],['62520',K.F],['62519',K.I]]);
 function one(f,bend,spin,offset){
   const r=K.poses(f,bend,spin,offset),t=r.map(rr=>ts(rr.modelId,rr)),indices=t.map(q=>M.index(q)),pairs=f==='universal-3l'?[[0,2],[1,2],[0,1]]:[[0,1]];
   return pairs.map(([a,b])=>({pair:[r[a].id,r[b].id],intendedContact:f!=='universal-3l'||b===2,intersections:M.examine(indices[a],t[b],{gap:0}).intersectingPairs}));
 }
 const families={},coupons={neutral:[],bent:[]};
 for(const [f,spec] of Object.entries(K.families)){
   const phaseRows=f==='universal-3l'?[]:offsets.map(offset=>{let count=0,affected=0,neutralAffected=0;for(const b of coarseBends)for(const spin of coarseSpin){const p=one(f,b,spin,offset),hit=p.some(q=>q.intersections);affected+=hit?1:0;neutralAffected+=b===0&&hit?1:0;count+=p.reduce((n,q)=>n+q.intersections,0);}return {offsetDeg:offset,poses:coarseBends.length*coarseSpin.length,affectedPoses:affected,neutralAffectedPoses:neutralAffected,trianglePairs:count};});
   const selectedOffsetDeg=phaseRows.slice().sort((a,b)=>a.neutralAffectedPoses-b.neutralAffectedPoses||a.affectedPoses-b.affectedPoses||a.trianglePairs-b.trianglePairs||a.offsetDeg-b.offsetDeg)[0]?.offsetDeg??0;
   const rows=bendSamples.map(bendDeg=>{const samples=spins.map(spin=>one(f,bendDeg,spin,selectedOffsetDeg));return {bendDeg,poses:samples.length,pairSamples:samples.reduce((n,p)=>n+p.length,0),intendedSurfaceIntersectionPoses:samples.filter(p=>p.some(q=>q.intendedContact&&q.intersections)).length,nonMateSurfaceIntersectionPoses:samples.filter(p=>p.some(q=>!q.intendedContact&&q.intersections)).length,intendedTrianglePairs:samples.flat().filter(q=>q.intendedContact).reduce((n,q)=>n+q.intersections,0),nonMateTrianglePairs:samples.flat().filter(q=>!q.intendedContact).reduce((n,q)=>n+q.intersections,0)};});
   const make=(bend,spin)=>K.poses(f,bend,spin,selectedOffsetDeg).map(r=>({...r,colour:r.id==='cross'?'14':r.id.includes('input')||r.id==='female'?'71':'4',boundsLdu:S.bounds(ts(r.modelId,r))}));
   coupons.neutral.push({family:f,records:make(0,0)});coupons.bent.push({family:f,records:make(20,30)});
   families[f]={family:f,phaseRows,selectedOffsetDeg,bendRows:rows,fullSpinPoses:rows.reduce((n,q)=>n+q.poses,0),pairSamples:rows.reduce((n,q)=>n+q.pairSamples,0),zeroSurfaceIntersectionBends:rows.filter(q=>!q.intendedSurfaceIntersectionPoses&&!q.nonMateSurfaceIntersectionPoses).map(q=>q.bendDeg),sourceRunningClearanceAccepted:false,verifiedCVLaw:false,physicalFitCertified:false};
 }
 return {schema:'technic-articulated-joint-source-v1',release:'2026-11',policy,parts,socketProfiles,femaleProfiles,wheelProfiles,shafts,families,coupons,physicalFitCertified:false,scope:'Pinned source mesh observations and finite ideal native joint poses; intended joint surfaces may contact and faceted meshes may cross. No measured angular range, CV law, plunge, contact force, shaft fit, tolerance or buildability certification.'};
}
if(require.main===module){const [folder,mode]=process.argv.slice(2);assert(folder&&mode);const p=generate(folder);if(mode==='--verify'){assert.deepEqual(p,require('../car-articulated-joint-source-profile'));console.log('Verified actual universal and CV source pose evidence, sampled shaft sockets, wheel cavities and '+p.shafts.length+' actual axle lengths.');}else{fs.writeFileSync(mode,'/* Generated finite articulated joint source observations. */\n(function(r,f){const p=f();if(typeof module==="object"&&module.exports)module.exports=p;else r.TechnicArticulatedJointSourceProfile=p;})(typeof globalThis!=="undefined"?globalThis:this,function(){return '+JSON.stringify(p)+';});\n');console.log(JSON.stringify({sockets:p.socketProfiles,females:p.femaleProfiles,wheels:p.wheelProfiles,families:Object.fromEntries(Object.entries(p.families).map(([k,v])=>[k,{phaseRows:v.phaseRows,selectedOffsetDeg:v.selectedOffsetDeg,bendRows:v.bendRows}]))},null,2));}}
module.exports={generate,radialMin};
