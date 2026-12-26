// Bounded continuous surface-clearance experiment for the newly added hardware
// on one exact paired geometry. Frozen drivetrain phase, not a solid collision
// proof, force model, physical fit, full vehicle or assembly acceptance.
const assert=require('node:assert/strict'),A=require('../car-compact-input-support-search'),V=require('../car-compact-swing-input'),Q=require('../car-compact-shock-mount-search'),K=require('../car-articulated-joint-kinematics'),B=require('./cad-compact-input-continuous-source.cjs'),S=require('./cad-differential-source.cjs'),L=require('../ldraw-preview'),M=require('./cad-bevel-mesh.cjs'),C=require('./cad-surface-clearance.cjs');
const sides=['negative','positive'],guard=.001,EPS=1e-5,round=x=>Math.round(x*1e6)/1e6||0,up=x=>Math.ceil((x+1e-9)*1e6)/1e6,sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),norm=a=>a.map(v=>v/Math.hypot(...a)),cols=(x,y,z)=>[0,1,2].flatMap(i=>[x[i],y[i],z[i]]),pair=(a,b)=>[a,b].sort().join('/'),close=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<.00005);
const policy={guardLdu:guard,maxDepth:9,maxNodesPerPair:1023,triangleMotionThresholdLdu:2,maximumGeometryCache:64};
function run(folder,o,variant,best,{progress=false}={}){
 const baseNeutral=A.diagnostic(o,variant,'neutral'),pars=Object.fromEntries(sides.map(s=>[s,Q.parameters(s,baseNeutral.candidate.base.parent,o.verticalTravelEachWayStuds)])),T=o.verticalTravelEachWayStuds*20,removed=new Set(sides.flatMap(s=>best[s].n.replacedPinIds));
 const shockBundle=S.bundle(folder,'73129'),meshCache=new Map(),local=new Map();
 function mesh(id){if(!meshCache.has(id)){const b=['4254','4255'].includes(id)?{...shockBundle,root:'parts/'+id+'.dat'}:S.bundle(folder,id);meshCache.set(id,L.parse(b));}return meshCache.get(id);}
 function localInfo(id){if(!local.has(id)){const t=S.triangles(mesh(id),{position:[0,0,0],matrix:K.I}),b=S.bounds(t),radius=Math.max(...t.flat().map(p=>Math.hypot(...p)));local.set(id,{b,radius});}return local.get(id);}
 function shock(side,modelId,h){const n=best[side].n,p=pars[side],t=Math.asin(h/p.lever),lower=Q.moved(n.lowerEye,p,t),upper=n.upperEye,y=norm(sub(lower,upper)),z=[1,0,0],matrix=cols(K.cross(y,z),y,z);return {id:modelId==='4254'?'shock-piston':'shock-cylinder',part:modelId,modelId,position:modelId==='4254'?lower:upper,matrix,colour:'7'};}
 const rows=[],by=new Map(),addedIds=new Set(),matePairs=new Set(),baseIds=new Set(baseNeutral.records.filter(r=>!removed.has(r.id)).map(r=>r.id));
 function put(r,side,kind,added=false){assert(!by.has(r.id));const v=S.triangles(mesh(r.modelId),r).flat(),data={r,side,kind,added,local:localInfo(r.modelId),xRange:[Math.min(...v.map(x=>x[0])),Math.max(...v.map(x=>x[0]))]};if(kind==='swing'){const p=pars[side];data.radius=Math.max(...v.map(x=>Math.hypot(x[1],x[2]-p.pivot)));}
 if(kind==='shock'){const n=best[side].n,p=pars[side];data.eyeRadius=Math.hypot(n.lowerEye[1],n.lowerEye[2]-p.pivot);data.minSpan=n.span.minimumSpanLdu-.000002;assert(data.minSpan>0);}
 rows.push(data);by.set(r.id,data);if(added)addedIds.add(r.id);}
 for(const r of baseNeutral.records.filter(r=>!removed.has(r.id))){const side=B.motionSide(r);put(r,side,side?'swing':'fixed');}
 for(const side of sides){const n=best[side].n,own=new Map();for(const r of [...n.added,n.lowerPin,n.upperPin,shock(side,'4254',0),shock(side,'4255',0)]){const id=removed.has(r.id)?r.id:side+'-rigid-shock-'+r.id,rr={...r,id};own.set(r.id,id);const kind=['4254','4255'].includes(r.modelId)?'shock':r.movingSide?'swing':'fixed';put(rr,kind==='fixed'?null:side,kind,true);}
  for(const l of best[side].f.links){const pin=own.get(l.pin),host=own.get(l.host)||l.host;assert(pin&&by.has(pin)&&by.has(host),'Missing verified link');matePairs.add(pair(pin,host));}
  matePairs.add(pair(own.get('shock-cylinder'),own.get('shock-piston')));
 }
 function recordAt(q,h){const {r,side,kind}=q;if(kind==='fixed')return r;if(kind==='shock'){const n=shock(side,r.modelId,h[side]);return {...r,position:n.position,matrix:n.matrix};}const p=pars[side],theta=Math.asin(h[side]/p.lever),s=Math.sin(theta),c=Math.cos(theta),R=[1,0,0,0,c,-p.sign*s,0,p.sign*s,c];return {...r,position:Q.moved(r.position,p,theta),matrix:K.mm(R,r.matrix)};}
 // Directly reproduce every selected finite reference record independently.
 let verifiedRecords=0;for(const pose of A.poses){const d=A.diagnostic(o,variant,pose),expected=new Map(d.records.filter(r=>!removed.has(r.id)).map(r=>[r.id,r]));for(const side of sides)for(const r of best[side].f.poses[pose].added)expected.set(removed.has(r.id)?r.id:side+'-rigid-shock-'+r.id,r);assert.equal(expected.size,rows.length);
 for(const q of rows){const r=recordAt(q,d.base.heightsLdu),p=expected.get(r.id);assert(p&&p.modelId===r.modelId&&close(r.position,p.position)&&close(r.matrix,p.matrix),'Transform mismatch '+pose+'/'+r.id);assert(Math.abs(r.position[0]-q.r.position[0])<EPS&&close(r.matrix.slice(0,3),q.r.matrix.slice(0,3)),'Unexpected longitudinal motion '+pose+'/'+r.id);verifiedRecords++;}}
 const boxAt=(q,r)=>{const b=q.local.b,corners=[];for(const x of [b.min[0],b.max[0]])for(const y of [b.min[1],b.max[1]])for(const z of [b.min[2],b.max[2]])corners.push(add(r.position,K.mv(r.matrix,[x,y,z])));return {min:[0,1,2].map(i=>Math.min(...corners.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...corners.map(p=>p[i])))};};
 const geoCache=new Map();
 function geom(q,r){const k=JSON.stringify([r.modelId,r.position,r.matrix]);if(!geoCache.has(k)){const t=S.triangles(mesh(r.modelId),r);if(geoCache.size>=policy.maximumGeometryCache)geoCache.delete(geoCache.keys().next().value);geoCache.set(k,{t,b:S.bounds(t),index:null});}return geoCache.get(k);}
 function displacement(q,domain,h){if(!q.side)return 0;const p=pars[q.side],center=Math.asin(h[q.side]/p.lever),range=domain[q.side],delta=Math.max(Math.abs(Math.asin(range[0]/p.lever)-center),Math.abs(Math.asin(range[1]/p.lever)-center));if(q.kind==='swing')return q.radius*delta;const eye=q.eyeRadius*delta;return q.local.radius*eye/q.minSpan+(q.r.modelId==='4254'?eye:0);}
 function staticPair(a,b){const g=geom(a,a.r),h=geom(b,b.r),overlap=g.b.min.map((x,i)=>Math.min(g.b.max[i],h.b.max[i])-Math.max(x,h.b.min[i]));if(overlap.some(x=>x<-EPS))return {status:'relative-static-clear',nodes:1};if(overlap.some(x=>x<=EPS))return {status:'relative-static-boundary',nodes:1};if(!g.index)g.index=M.index(g.t);const hit=M.examine(g.index,h.t,{gap:0,stopAfterFirstIntersection:true});return {status:hit.intersectingPairs?'observed-source-surface-intersection':'relative-static-clear',nodes:1};}
 function screen(a,b){
  if(a.kind==='fixed'&&b.kind==='fixed'||a.kind==='swing'&&b.kind==='swing'&&a.side===b.side)return staticPair(a,b);
  // Each moving source transform is a rotation about the longitudinal X
  // axis, and the shock eye positions keep the same X coordinate. Therefore
  // the source X ranges are invariant for every independent wheel height.
  const axialOverlap=Math.min(a.xRange[1],b.xRange[1])-Math.max(a.xRange[0],b.xRange[0]);
  if(axialOverlap<-EPS)return {status:'invariant-longitudinal-axis-separation',nodes:1,axialGapLdu:round(-axialOverlap)};
  if(axialOverlap<=EPS)return {status:'invariant-longitudinal-boundary-only',nodes:1,axialOverlapLdu:round(axialOverlap)};

  const active=[...new Set([a.side,b.side].filter(Boolean))],root=Object.fromEntries(sides.map(s=>[s,active.includes(s)?[-T,T]:[0,0]])),stack=[{domain:root,depth:0}];let nodes=0,boxClear=0,meshClear=0,maxDepth=0,triangleTests=0;
  while(stack.length){const {domain,depth}=stack.pop();nodes++;maxDepth=Math.max(maxDepth,depth);const h=Object.fromEntries(sides.map(s=>[s,(domain[s][0]+domain[s][1])/2])),ra=recordAt(a,h),rb=recordAt(b,h),da=displacement(a,domain,h),db=displacement(b,domain,h),disp=da+db,ba=boxAt(a,ra),bb=boxAt(b,rb);
   if(C.boxDistanceSq(ba,bb)>(disp+guard)**2){boxClear++;continue;}
   let witness=null,ga=null,gb=null;
   if(disp<=policy.triangleMotionThresholdLdu||depth>=policy.maxDepth||nodes>=policy.maxNodesPerPair){ga=geom(a,ra);gb=geom(b,rb);if(C.boxDistanceSq(ga.b,gb.b)>(disp+guard)**2){boxClear++;continue;}if(!ga.index)ga.index=M.index(ga.t);const q=C.distanceBelow(ga.index,gb.t,{thresholdLdu:disp,guardLdu:guard});triangleTests+=q.tested;if(q.clear){meshClear++;continue;}witness=q.witnessLdu;
    const overlap=ga.b.min.map((x,i)=>Math.min(ga.b.max[i],gb.b.max[i])-Math.max(x,gb.b.min[i]));if(overlap.every(x=>x>EPS)&&M.examine(ga.index,gb.t,{gap:0,stopAfterFirstIntersection:true}).intersectingPairs)return {status:'observed-source-surface-intersection',nodes,boxClear,meshClear,maxDepth,triangleTests,witness:{heightLdu:h,domain,displacementUpperLdu:up(disp),distanceWitnessLdu:round(witness??0)}};
   }
   if(depth>=policy.maxDepth||nodes>=policy.maxNodesPerPair)return {status:'unresolved-motion-interval',nodes,boxClear,meshClear,maxDepth,triangleTests,witness:{heightLdu:h,domain,displacementUpperLdu:up(disp),distanceWitnessLdu:witness===null?null:round(witness)}};
   const split=active.slice().sort((s,t)=>{const contributions=name=>(a.side===name?da:0)+(b.side===name?db:0);return contributions(t)-contributions(s)||s.localeCompare(t);})[0],mid=h[split];
   stack.push({domain:{...domain,[split]:[mid,domain[split][1]]},depth:depth+1},{domain:{...domain,[split]:[domain[split][0],mid]},depth:depth+1});
  }return {status:'continuous-numerical-source-separation',nodes,boxClear,meshClear,maxDepth,triangleTests};
 }
 const results=[];let exempt=0,considered=0;
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){const a=rows[i],b=rows[j];if(!a.added&&!b.added)continue;considered++;const k=pair(a.r.id,b.r.id);if(matePairs.has(k)){exempt++;continue;}const p=screen(a,b);results.push({pair:k,motion:[a.kind+(a.side?'/'+a.side:''),b.kind+(b.side?'/'+b.side:'')],...p});if(progress&&p.status.startsWith('unresolved')||progress&&p.status.startsWith('observed'))console.log('MOTION_WITNESS',k,p.status,JSON.stringify(p.witness||{}));}
 const counts=Object.fromEntries([...new Set(results.map(x=>x.status))].sort().map(k=>[k,results.filter(x=>x.status===k).length]));
 assert.equal(exempt+results.length,considered);assert.equal(exempt,matePairs.size);
 return {fixture:o,topology:variant.id,sourceParts:rows.length,newSourceParts:addedIds.size,verifiedReferenceTransforms:verifiedRecords,policy,considered,exemptVerifiedMates:exempt,counts,results,physicalFitCertified:false,sourceMotionAccepted:false,pairedSuspensionAccepted:false,groundClearanceAccepted:false,coilDeformationVerified:false,forceMatched:false,vehicleInstalled:false,scope:'New hardware only; existing base-to-base pairs omitted. Five exact source reference transforms; invariant longitudinal separation/boundary, bounded conservative displacement and numerical triangle-surface separation on independently moving wheel-height domains, frozen spin. No closed-solid containment, spring coil, forces, retention, manufacturing tolerance, assembly or physical acceptance.'};
}
module.exports={run,policy};

// Bind the continuous numerical screen to the exact source-selected witness.
const fs=require('node:fs'),crypto=require('node:crypto'),P=require('../car-compact-suspension-targeted-source-profile'),canon=require('./cad-compact-input-support-source.cjs').canonicalProfile;
const schema='technic-compact-paired-motion-source-v1',digest=x=>crypto.createHash('sha256').update(JSON.stringify(canon(x))).digest('hex');
function summarize(id,r){
 const p=P.fixtures[id],lane=p.lanes.find(l=>l.lane===p.selectedLane);
 assert(lane?.selected);assert.deepEqual(r.fixture,p.fixture);assert.equal(r.topology,lane.topology.id);
 const {results,...meta}=r,boundary=results.filter(x=>x.status.includes('boundary')),unknown=results.filter(x=>x.status==='unresolved-motion-interval'),observed=results.filter(x=>x.status==='observed-source-surface-intersection');
 return canon({schema,sourceRelease:p.sourceRelease,targetedLane:p.selectedLane,targetedPassingDigest:lane.pairs.passingDigest,selectedGeometryDigest:digest(lane.selected),selectedEyeGeometry:sides.map(s=>[lane.selected[s].n.lowerEye,lane.selected[s].n.upperEye]),...meta,resultsDigest:digest(results),boundaryPairs:boundary.map(x=>({pair:x.pair,status:x.status,...(x.axialOverlapLdu===undefined?{}:{axialOverlapLdu:x.axialOverlapLdu})})),unresolvedPairs:unknown,observedIntersectionPairs:observed,intervalStats:{nodes:results.reduce((s,x)=>s+x.nodes,0),triangleTests:results.reduce((s,x)=>s+(x.triangleTests||0),0),maximumDepth:Math.max(...results.map(x=>x.maxDepth||0))},numericalScreenCompleted:unknown.length===0&&observed.length===0});
}
function evaluate(folder,id){const p=P.fixtures[id],l=p?.lanes.find(x=>x.lane===p.selectedLane);assert(l?.selected,'No exact targeted witness');const r=run(folder,p.fixture,l.topology,l.selected,{progress:true});return {profile:summarize(id,r),details:r};}
if(require.main===module){const [folder,id,mode,artifact]=process.argv.slice(2),r=evaluate(folder,id);if(mode==='--verify'){assert.deepEqual(r.profile,require('../car-compact-suspension-motion-source-profile').fixtures[id]);if(artifact)fs.writeFileSync(artifact,JSON.stringify(r,null,2));console.log('Exact source-bound continuous numerical added-hardware screen reproduced; boundary contacts and physical motion acceptance withheld.');}else fs.writeFileSync(mode,JSON.stringify(r,null,2));}
Object.assign(module.exports,{schema,summarize,evaluate});
