// Conservative continuous vertical envelope of the new mounting geometry.
// This is not a continuous collision test, terrain simulation, spring model or installation.
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),Q=require('../car-compact-shock-mount-search'),A=require('../car-compact-swing-input'),B=require('./cad-compact-input-continuous-source.cjs'),S=require('./cad-differential-source.cjs'),L=require('../ldraw-preview'),K=require('../car-articulated-joint-kinematics'),G=require('./cad-compact-input-ground-source.cjs'),Shock=require('../car-shock-source'),Pinned=require('../car-shock-source-profiles'),Old=require('../car-compact-input-stopped-source-profile'),Travel=require('../car-compact-input-travel-source-profile');
const E=.001,up=x=>Math.ceil(x*1e6)/1e6,down=x=>Math.floor(x*1e6)/1e6,round=x=>Math.round(x*1e6)/1e6||0,unit=a=>{const h=Math.hypot(...a);assert(h>0);return a.map(x=>x/h);},cols=(x,y,z)=>[0,1,2].flatMap(i=>[x[i],y[i],z[i]]);
function groundScreen(folder,report,variant=null){
 const o=report.fixture,model=pose=>variant?require('../car-compact-input-support-search').diagnostic(o,variant,pose):A.diagnostic(o,pose,report.baseCandidate,'side-local-stopped'),d=model('neutral'),p=d.candidate.base.parent;
 if(variant)assert.equal(report.supportTopology,variant.id);
 assert.equal(d.records.length,report.baseSourcePartCount);
 const bundle=S.bundle(folder,'73129'),hash=x=>crypto.createHash('sha256').update(x).digest('hex'),shock={...Shock.profile(bundle,L.parse,'73129'),sourceRootSha256:hash(bundle.files[bundle.root]),sourceBundleSha256:hash(JSON.stringify([bundle.root,Object.entries(bundle.files).sort(([a],[b])=>a.localeCompare(b))]))};assert.deepEqual(shock,Pinned['73129']);
 const meshCache=new Map(),mesh=id=>{if(!meshCache.has(id))meshCache.set(id,L.parse(id==='4254'||id==='4255'?{...bundle,root:'parts/'+id+'.dat'}:S.bundle(folder,id)));return meshCache.get(id);};
 const parentBound=o.wheelDiameterMm===56?Travel.rows.find(r=>r.travelStuds===o.verticalTravelEachWayStuds).bound:Old.fixtures.find(x=>x.wheelDiameterMm===o.wheelDiameterMm&&x.trackStuds===o.trackStuds&&x.travelStuds===o.verticalTravelEachWayStuds).continuous;
 assert.equal(parentBound.candidate,report.baseCandidate);
 const floor=Math.min(...parentBound.tyreBounds.map(x=>x.minimumSupportLowerLdu));
 const topologyCeiling=variant?Math.max(...variant.records.map(r=>S.bounds(S.triangles(mesh(r.modelId),r)).max[1])):-Infinity;
 const par=Object.fromEntries(['negative','positive'].map(s=>[s,Q.parameters(s,p,o.verticalTravelEachWayStuds)])),poses=A.poses.map(pose=>{const q=model(pose);return {pose,heights:q.base.heightsLdu,ground:G.ground(q,mesh)};});
 const cached=new Map(),bound=(r)=>{const id=JSON.stringify(r);if(!cached.has(id)){const vs=S.triangles(mesh(r.modelId),r).flat();let c;if(r.movingSide){const q=par[r.movingSide];c=Math.max(...vs.map(v=>B.extrema(v[1],-q.sign*(v[2]-q.pivot),-q.theta,q.theta)[1]));}else c=Math.max(...vs.map(v=>v[1]));cached.set(id,c);}return cached.get(id);};
 const shockSampleCache=new Map(),shockSample=r=>{const k=JSON.stringify(r);if(!shockSampleCache.has(k))shockSampleCache.set(k,S.bounds(S.triangles(mesh(r.modelId),r)).max[1]);return shockSampleCache.get(k);},sampleCache=new Map(),sample=(r,pose)=>{const id=JSON.stringify([r,pose.pose]);if(!sampleCache.has(id)){let rr=r;if(r.movingSide){const q=par[r.movingSide],theta=Math.asin(pose.heights[r.movingSide]/q.lever),s=Math.sin(theta),c=Math.cos(theta),rot=[1,0,0,0,c,-q.sign*s,0,q.sign*s,c];rr={...r,position:Q.moved(r.position,q,theta),matrix:K.mm(rot,r.matrix)};}sampleCache.set(id,S.bounds(S.triangles(mesh(r.modelId),rr)).max[1]);}return sampleCache.get(id);};
 const output=report.search.neutralPasses.map(n=>{
   const hw=[n.lowerPin,n.upperPin,...n.added],para=par[n.side],eyeY=Math.max(n.upperEye[1],B.extrema(n.lowerEye[1],-para.sign*(n.lowerEye[2]-para.pivot),-para.theta,para.theta)[1]),
    // Source profile proves rigid cylinder/piston containment in the
    // shortest-span eye-segment capsule; compressed coil remains absent.
    shockY=eyeY+20*shock.rigidRadiusStuds,hardware=hw.map(r=>({id:r.id,max:bound(r)})).concat({id:'rigid-shock-eye-capsule',max:shockY},{id:'previous-hardware-conservative',max:Math.max(parentBound.hardwareCeilingLdu,topologyCeiling)}).sort((a,b)=>b.max-a.max||a.id.localeCompare(b.id)),
    maxY=up(hardware[0].max+E),continuous=down(floor-maxY);
   const samples=poses.map(pose=>{const theta=Math.asin(pose.heights[n.side]/para.lever),lower=Q.moved(n.lowerEye,para,theta),upper=n.upperEye,y=unit(lower.map((v,i)=>v-upper[i])),z=[1,0,0],matrix=cols(K.cross(y,z),y,z),
     cylinder={id:'shock-cylinder',modelId:'4255',position:upper,matrix},piston={id:'shock-piston',modelId:'4254',position:lower,matrix},
     pieces=hw.map(r=>({id:r.id,max:sample(r,pose)})).concat([cylinder,piston].map(r=>({id:r.id,max:shockSample(r)})),{id:'previous-hardware-conservative',max:pose.ground.lowestNonWheelLdu}).sort((a,b)=>b.max-a.max||a.id.localeCompare(b.id)),
     margin=round(pose.ground.planeLdu-pieces[0].max);
     return {pose:pose.pose,marginLdu:margin,lowestHardware:pieces[0].id};});
   assert(continuous<=Math.min(...samples.map(x=>x.marginLdu))+E,'Proof bound exceeded sampled margin');
   return {side:n.side,lower:n.lower,upper:n.upper,continuousRigidVerticalMarginLowerLdu:continuous,lowestHardware:hardware[0].id,samples,passesVerticalDesignScreen:continuous>=Q.policy.minimumDesignMarginLdu&&samples.every(x=>x.marginLdu>=Q.policy.minimumDesignMarginLdu),sourceMotionAccepted:false,groundClearanceAccepted:false,physicalFitCertified:false};
 });
 return {minimumDesignMarginLdu:Q.policy.minimumDesignMarginLdu,baseTyreFloorLowerLdu:floor,rigidShockCapsuleRadiusLdu:20*shock.rigidRadiusStuds,continuousFrozenPhaseOnly:true,rows:output,passesBySide:{negative:output.filter(n=>n.side==='negative'&&n.passesVerticalDesignScreen).length,positive:output.filter(n=>n.side==='positive'&&n.passesVerticalDesignScreen).length},coilDeformationVerified:false,sourceMotionAccepted:false,groundClearanceAccepted:false,physicalFitCertified:false};
}
if(require.main===module){const [folder,input,output]=process.argv.slice(2);assert(folder&&input&&output);const p=JSON.parse(fs.readFileSync(input));p.verticalScreen=groundScreen(folder,p);fs.writeFileSync(output,JSON.stringify(p,null,2));console.log('MOUNT_GROUND '+JSON.stringify({fixture:p.fixture,count:p.verticalScreen.rows.length,passes:p.verticalScreen.passesBySide,min:Math.min(...p.verticalScreen.rows.map(x=>x.continuousRigidVerticalMarginLowerLdu)),max:Math.max(...p.verticalScreen.rows.map(x=>x.continuousRigidVerticalMarginLowerLdu))}));}
module.exports={groundScreen};
