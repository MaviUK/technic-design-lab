'use strict';
/* Exact original source research. Install repaired photo-derived steering
 * chassis under the same original frozen van body, never silently drop body
 * panels or claim actuated/source-contact fit. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),Parts=require('../parts'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),Local=require('../car-registered-body-local-source'),SourcePose=require('../car-registered-front-steering'),Motion=require('../car-steering-motion'),Access=require('../car-candidate-access'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),FV=require('../car-fascia-visibility'),H=require('../car-access-sha256'),Raster=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures');
const EPS=2e-6,MAX_GAP=1.000002,flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,independentCADAccepted:false,workingVehicleInstalled:false},dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);return n>1e-10?a.map(v=>v/n):null;},axes=r=>[0,1,2].map(i=>[r.matrix[i],r.matrix[3+i],r.matrix[6+i]]),pair=(a,b)=>[a,b].sort().join('/'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(x,y,e=EPS)=>Math.abs(x-y)<=e;
function interval(r,mesh,axis){
 const n=unit(axis),m=r.matrix,t=r.position,local=[0,1,2].map(i=>n[0]*m[i]+n[1]*m[3+i]+n[2]*m[6+i]),offset=dot(t,n);let min=Infinity,max=-Infinity;
 A(mesh?.faces?.length&&mesh.faces.length%12===0);for(let i=0;i<mesh.faces.length;i+=12)for(const j of [0,3,6]){const v=offset+mesh.faces[i+j]*local[0]+mesh.faces[i+j+1]*local[1]+mesh.faces[i+j+2]*local[2];min=Math.min(min,v);max=Math.max(max,v);}
 A(Number.isFinite(min)&&Number.isFinite(max));return [min,max];
}
const gap=(a,b)=>Math.max(b[0]-a[1],a[0]-b[1]);
function separating(a,b,meshes){
 const aa=axes(a),bb=axes(b),cand=[...aa,...bb,...aa.flatMap(u=>bb.map(v=>cross(u,v)))],tested=[];
 for(const v of cand){const n=unit(v);if(!n||tested.some(x=>Math.abs(dot(x.axis,n))>1-1e-10))continue;const x=interval(a,meshes.get(a.modelId),n),y=interval(b,meshes.get(b.modelId),n);tested.push({axis:n,gapLdu:gap(x,y),a:x,b:y});}
 A(tested.length>=3);tested.sort((x,y)=>y.gapLdu-x.gapLdu);const best=tested[0];return {...best,axesTested:tested.length,classification:best.gapLdu>EPS?'strict-source-plane-separation':best.gapLdu>=-EPS?'source-plane-boundary-within-numeric-epsilon':'unresolved-positive-source-contact'};
}
function scan(c,proof,meshes,angleList){
 const all=B.exportModel(c.placements).records,group=c.kinematics.groups,moving=all.filter(x=>group[x.id]&&group[x.id]!=='fixed'),fixed=all.filter(x=>!moving.includes(x)),ids=new Set(proof.newIds),mates=new Set(proof.mates.map(m=>pair(m.shaft,m.host))),cache=Local.cache(meshes),rows=[];
 for(const angle of angleList){
  const r=fixed.concat(SourcePose.sourcePose({frontSource:moving,motion:c.summary.motion,kinematics:c.kinematics},angle)),g=r.map(q=>({id:q.id,...cache.geometry(q)})),wheelIds=new Set(c.placements.filter(p=>['wheel','tyre'].includes(Parts.byId[p.part]?.kind)).map(p=>p.id)),tyreIds=new Set(c.placements.filter(p=>Parts.byId[p.part]?.kind==='tyre').map(p=>p.id)),floor=Math.max(...g.filter(x=>tyreIds.has(x.id)).map(x=>x.b.max[1])),minimumGroundLdu=Math.min(...g.filter(x=>!wheelIds.has(x.id)).map(x=>floor-x.b.max[1]));let comparisons=0,positive=0,mateContacts=0;const oldHits=[],boundaryAabb=[];
  for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
   const a=g[i],b=g[j];if(!ids.has(a.id)&&!ids.has(b.id))continue;comparisons++;const key=pair(a.id,b.id),span=a.b.min.map((x,k)=>Math.min(a.b.max[k],b.b.max[k])-Math.max(x,b.b.min[k]));if(span.some(x=>x<-EPS))continue;
   if(span.some(x=>x<=EPS)){if(!mates.has(key))boundaryAabb.push(key);continue;}positive++;
   if(!cache.intersects(a,b))continue;if(mates.has(key))mateContacts++;else oldHits.push({pair:key,spans:span,plane:separating(a.r,b.r,meshes)});
  }
  const n=g.length,z=ids.size;A.equal(comparisons,n*(n-1)/2-(n-z)*(n-z-1)/2);rows.push({angle,minimumGroundLdu,comparisons,positive,mateContacts,oldHits,boundaryAabb,strict:oldHits.filter(x=>x.plane.classification==='strict-source-plane-separation'),planeBoundary:oldHits.filter(x=>x.plane.classification==='source-plane-boundary-within-numeric-epsilon'),unresolved:oldHits.filter(x=>x.plane.classification==='unresolved-positive-source-contact')});
 }
 return {rows,finiteNonMatingPositiveContacts:rows.reduce((n,x)=>n+x.unresolved.length,0),finiteSourcePlaneBoundaries:rows.reduce((n,x)=>n+x.planeBoundary.length+x.boundaryAabb.length,0),finiteStrictSeparation:rows.reduce((n,x)=>n+x.strict.length,0),sourceMateContacts:rows.reduce((n,x)=>n+x.mateContacts,0),minimumGroundLdu:Math.min(...rows.map(x=>x.minimumGroundLdu)),stats:cache.stats(),...flags};
}
const roles=['glass','headlight','rear-lamp','grille'];
function role(l,p){const a={...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const kind=C.place(p).def.kind;return kind==='tyre'?'tyre':kind==='wheel'?'hub':'paint';}

function independent(parent,candidate,mesh,ground){
 const g=F.mesh('van'),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),L=parent.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,r] of B.exportModel(l.placements).records.entries()){const m=Raster.recordMesh(r,mesh.get(r.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let count=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){count+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,count,observed,match,ambiguous};});return {view,...geometry,roles:details};});
 }
 const a=score(parent),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.count===y.count&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(r=>r.geometryNonRegression&&r.roleNonRegression),heldOutUsedForSelection:false,...flags};
}
const read=(dir,name)=>JSON.parse(fs.readFileSync(P.join(dir,name+'.json'))),four=x=>x?.eligible&&x.guardedViews===4&&!x.unscoreableStraightOnViews;
const Broad=require('../car-motion-aware-broad-shell'),Diag=require('../car-estimated-diagonal-hull'),panelIds=['repeat-2-surface-extension-0-a','repeat-2-surface-extension-0-b'];
const mirrorKey=p=>p.map((v,i)=>Math.round(v*(i===2?-10000:10000))).join(',');
const localKey=p=>p.map(v=>Math.round(v*10000)).join(',');
function panelOptions(parent,mesh){
 const originals=panelIds.map(id=>parent.placements.find(p=>p.id===id));if(originals.some(p=>!p))return [];
 const old=originals.map(p=>C.place(p)),v=C.validateAssembly(parent.placements),connected=v.mates.filter(m=>panelIds.includes(m.shaft)||panelIds.includes(m.host));
 console.log('EXACT_BLOCKING_PANELS '+JSON.stringify({originals,connected,definitions:old.map(p=>({kind:p.def.kind,length:p.def.length,width:p.def.width,studs:p.studs,sockets:p.sockets}))}));
 if(old.some(p=>p.def.kind!=='plate'))return [];
 // The measured baseline has a 2×4 plate on each side attached by
 // the exact same full row of four studs; the lower row is unsupported.
 // Use two real 1×2 plates to preserve the full four-seat row while
 // removing only the unsupported lower row. No invented 1×4 source asset.
 const parts=[],offsets=[];
 for(let i=0;i<old.length;i++){
   const o=old[i],raw=originals[i],roots=connected.filter(m=>m.host===raw.id);
   if(o.def.length!==4||o.def.width!==2||roots.length!==4||connected.some(m=>m.shaft===raw.id)||roots.some(m=>m.type!=='stud-clutch'))return [];
   const matches=[];for(let z=0;z<2;z++){
     const pair=[0,2].map(x=>({...raw,id:raw.id+'-stock-clearance-'+x,part:'3023',position:raw.position.map((v,j)=>v+x*o.along[j]+z*o.axis[j])})),placed=pair.map(C.place);
     if(pair.some(p=>!mesh.has(B.exportModel([p]).records[0].modelId)))continue;
     if(roots.every(m=>placed.some(p=>p.sockets.some(v=>nearVec(v.center,m.center))))&&placed.every(p=>roots.filter(m=>p.sockets.some(v=>nearVec(v.center,m.center))).length===2))matches.push({pair,z});
   }
   if(matches.length!==1)return [];parts.push(...matches[0].pair);offsets.push(matches[0].z);
 }
 const a=parts.slice(0,2).flatMap(p=>C.place(p).studs.map(q=>mirrorKey(q.center))).sort(),b=parts.slice(2).flatMap(p=>C.place(p).studs.map(q=>localKey(q.center))).sort();A.deepEqual(a,b);
 return [{parts,area:4,part:'two 3023 per side',offsets}];
}
function nearVec(a,b){return Array.isArray(a)&&Array.isArray(b)&&a.length===3&&b.length===3&&a.every((v,i)=>near(v,b[i]));}
function integrate(parent,base,repaired,nominal,mesh,prepared,replacement=null){
 const c=repaired.repair.viable?.candidate,proof=nominal.proof,v0=C.validateAssembly(base.placements),pv=C.validateAssembly(parent.placements);
 A(c&&repaired.repair.viable.source.finiteNonMatingPositiveContacts===0&&repaired.repair.viable.access.residual===0);
 A(v0.ok&&pv.ok&&pv.components.length===1);const baseBy=new Map(base.placements.map(p=>[p.id,p])),parentBy=new Map(parent.placements.map(p=>[p.id,p])),newIds=new Set(proof.newIds),removed=new Set(proof.removed),steerBy=new Map(c.placements.map(p=>[p.id,p]));
 A.equal(newIds.size,proof.newIds.length);A.equal(removed.size,proof.removed.length);
 A(base.placements.every(p=>parentBy.has(p.id)&&same(parentBy.get(p.id),p)),'Exact selected layout does not preserve source-mounted base');
 A(base.placements.every(p=>removed.has(p.id)?!steerBy.has(p.id):same(steerBy.get(p.id),p)),'Repaired chassis differs from original exact base');
 A(c.placements.every(p=>baseBy.has(p.id)||newIds.has(p.id))&&c.placements.length===base.placements.length-removed.size+newIds.size);
 A(!c.placements.some(p=>newIds.has(p.id)&&parentBy.has(p.id)));
 A(C.validateAssembly(c.placements).ok&&B.verifyRoundTrip(c.placements).unchanged);if(replacement){for(const id of panelIds){A(parentBy.has(id)&&!baseBy.has(id));removed.add(id);}}
 const added=c.placements.filter(p=>newIds.has(p.id)).concat(replacement?.parts??[]),retained=parent.placements.filter(p=>!removed.has(p.id)),placements=retained.concat(added),validation=C.validateAssembly(placements);
 if(replacement)for(const p of replacement.parts)newIds.add(p.id);
 const report={id:c.id,starting:parent.placements.length,ending:placements.length,removed:[...removed],added:[...newIds],replacement:replacement?{part:replacement.part,offsets:replacement.offsets}:null,retainedBodyParts:parent.placements.length-base.placements.length,nominalConnected:validation.ok&&validation.components.length===1,issues:validation.issues,oldMountReferencesOnly:true,...flags};
 if(!report.nominalConnected||!B.audit(placements).complete||!B.verifyRoundTrip(placements).unchanged)return {report};
 const mateSet=new Set(validation.mates.map(x=>JSON.stringify(x)));report.retainedMates=pv.mates.filter(x=>!removed.has(x.shaft)&&!removed.has(x.host)).every(x=>mateSet.has(JSON.stringify(x)));report.steeringMates=C.validateAssembly(c.placements).mates.every(x=>mateSet.has(JSON.stringify(x)));if(!report.retainedMates||!report.steeringMates)return {report};
 if(replacement){
   const matches=(old,next)=>panelIds.includes(old)?next.startsWith(old+'-stock-clearance-'):next===old;
   report.restoredPanelMates=pv.mates.filter(m=>panelIds.includes(m.shaft)||panelIds.includes(m.host)).every(m=>validation.mates.some(n=>n.type===m.type&&matches(m.shaft,n.shaft)&&matches(m.host,n.host)&&nearVec(m.center,n.center)&&(panelIds.includes(m.shaft)||m.stud===n.stud)&&(panelIds.includes(m.host)||m.socket===n.socket)));
   if(!report.restoredPanelMates)return {report};
 }
 // The unchanged mount data is only reference geometry for source-frame
 // comparison. Do not claim the static mounting metadata represents
 // installed steering; all actual moving group IDs are retained separately.
 const q={...parent,placements,validation,bom:C.billOfMaterials(placements),mechanicalResearch:{architecture:'photo-mounted-front-steering-experimental',kinematics:c.kinematics,removedIds:[...removed],addedIds:[...newIds],originalReferenceMountOnly:true,...flags}},motion=Motion.sweep(placements,c.kinematics,[],25);report.motion=motion;
 const exact=Exact.create(prepared,mesh,parent.mount.groundPlaneStuds??0),source=exact.compare(parent,q),nominalGeometry=N.sourceEvaluator(prepared).compare(parent,q),visibility=FV.create(parent,prepared,mesh).compare(q,[...removed]);Object.assign(report,{source,nominalGeometry,visibility});
 if(!motion.neutral||motion.minDegrees> -8||motion.maxDegrees<8||!visibility.eligible)return {report};
 const sampled=[motion.minDegrees,-8,0,8,motion.maxDegrees].sort((a,b)=>a-b).filter((v,i,a)=>i===0||v!==a[i-1]),sourceScan=scan({...c,placements,summary:{...c.summary,motion}},{...proof,newIds:[...newIds],mates:validation.mates},mesh,sampled);report.sourceScan=sourceScan;
 if(sourceScan.finiteNonMatingPositiveContacts||sourceScan.minimumGroundLdu<.5||!visibility.eligible)return {report};
 if(!four(source)||!four(source.foreground)||!four(nominalGeometry))return {report,draft:{q,c,proof,newIds:[...newIds],removed:[...removed],motion}};
 return {report,candidate:q,motion};
}
async function repairPhotoLoss(parent,d,job,mesh,prepared,report,estimated){
 // Only a shape-completion search from a successfully sampled mechanical
 // candidate can be used. The original pre-steering body remains the gate.
 let r;try{r=await Broad.run({parent:d.q,target:job.target,source:job.source,strategy:'portfolio',kinematics:d.c.kinematics,estimated,original:parent},mesh,progress=>console.log('VAN_MECHANICAL_COMPACT_BODY '+progress));}catch(e){report.closure={error:e.message};return null;}
 report.closure={parts:r.candidate?.placements.length??null,reason:r.summary?.reason??null,diagnostics:r.summary?.diagnostics,estimatedDiagonal:r.summary?.estimatedDiagonal,accessTrials:r.summary?.accessTrials,estimatedStats:estimated.stats()};if(!r.candidate)return null;
 const q=r.candidate,old=d.q.placements,rows=q.placements,validation=C.validateAssembly(rows),original=C.validateAssembly(old);
 A(rows.length>old.length&&same(rows.slice(0,old.length),old));if(!validation.ok||validation.components.length!==1||!original.mates.every(m=>validation.mates.some(n=>same(m,n)))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)return null;
 const added=[...d.newIds,...rows.slice(old.length).map(p=>p.id)],motion=Motion.sweep(rows,d.c.kinematics,[],25);report.closure.motion=motion;if(!motion.neutral||motion.minDegrees> -8||motion.maxDegrees<8)return null;
 const source=Exact.create(prepared,mesh,parent.mount.groundPlaneStuds??0).compare(parent,q),nominal=N.sourceEvaluator(prepared).compare(parent,q),visibility=FV.create(parent,prepared,mesh).compare(q,d.removed);
 Object.assign(report.closure,{source,nominal,visibility});if(!four(source)||!four(source.foreground)||!four(nominal)||!visibility.eligible)return null;
 const sampled=[motion.minDegrees,-8,0,8,motion.maxDegrees].sort((a,b)=>a-b).filter((v,i,a)=>i===0||v!==a[i-1]),sourceScan=scan({...d.c,placements:rows,summary:{...d.c.summary,motion}},{...d.proof,newIds:added,mates:validation.mates},mesh,sampled);
 report.closure.sourceScan=sourceScan;if(sourceScan.finiteNonMatingPositiveContacts||sourceScan.minimumGroundLdu<.5)return null;
 return {report,candidate:{...q,validation,bom:C.billOfMaterials(rows),mechanicalResearch:{...q.mechanicalResearch,addedIds:added}},motion};
}
(async()=>{
 const [bodyDir,steeringDir,repairDir,out]=process.argv.slice(2),original=read(bodyDir,'original-model'),job=read(bodyDir,'original-job'),middle=read(bodyDir,'model'),broad=read(bodyDir,'worker-result'),known=read(bodyDir,'independent-known-camera-review');A.equal(original.profile,'van');A.equal(original.result.placements.length,499);A.equal(broad.candidate.placements.length,777);A.equal(known.knownCameraGatePassed,true);A.equal(broad.access.report.stats.residualParts,0);A.deepEqual(broad.candidate.placements,broad.access.placements);A.deepEqual(original.result.placements,job.incumbent.placements);A.deepEqual(middle.result.placements,broad.candidate.placements.slice(0,middle.result.placements.length));A.equal(broad.access.placementHash,H.hash(JSON.stringify(broad.candidate.placements)));
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),prepared=N.prepare(job.target,job.source),base=job.base,sets=[['broad',broad.candidate]],all=[];A.equal(prepared.foregroundRegistered.filter(Boolean).length,4);fs.mkdirSync(out,{recursive:true});
 for(const [stage,parent] of sets){
   const rows=[],candidates=[],options=panelOptions(parent,mesh),estimated=Diag.create(job.target,prepared,mesh,parent.mount.groundPlaneStuds??0);console.log('ESTIMATED_SOURCE_DIAGONALS '+JSON.stringify(estimated.stats()));for(const id of ['reinforced-actual-photo-van','steering-actual-photo-van']){
     const r=read(repairDir,id),old=read(steeringDir,id+'-nominal'),p=integrate(parent,base,r,old,mesh,prepared);rows.push(p.report);if(p.candidate)candidates.push(p);if(p.draft&&id==='reinforced-actual-photo-van'){const recovered=await repairPhotoLoss(parent,p.draft,job,mesh,prepared,p.report,estimated);if(recovered)candidates.push(recovered);}
     if(!p.candidate&&p.report.nominalConnected&&p.report.motion?.neutral&&Math.min(-p.report.motion.minDegrees,p.report.motion.maxDegrees)<8)
       for(const option of options){const trial=integrate(parent,base,r,old,mesh,prepared,option);rows.push(trial.report);if(trial.candidate)candidates.push(trial);if(trial.draft&&id==='reinforced-actual-photo-van'){const recovered=await repairPhotoLoss(parent,trial.draft,job,mesh,prepared,trial.report,estimated);if(recovered)candidates.push(recovered);}}
   }
   for(let i=candidates.length-1;i>=0;i--){const q=candidates[i],e=estimated.compare(parent,q.candidate);q.report.estimatedDiagonal=e;if(!e.eligible)candidates.splice(i,1);}
   candidates.sort((a,b)=>Math.min(-b.motion.minDegrees,b.motion.maxDegrees)-Math.min(-a.motion.minDegrees,a.motion.maxDegrees)||a.candidate.placements.length-b.candidate.placements.length);let selected=null;
   for(const q of candidates){const access=await Access.review({id:'full-van-steering-'+stage,placements:q.candidate.placements});q.report.access={status:access.report.status,residual:access.report.stats.residualParts,chapters:access.report.chapters.length};if(access.report.status!==Access.complete||access.report.stats.residualParts!==0||access.report.stats.removedParts!==q.candidate.placements.length||!access.chaptersLdr||H.hash(JSON.stringify(q.candidate.placements))!==access.placementHash||!same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory))continue;
     selected={q,access};break;
   }
   let independentCheck=null,selectedParts=null;if(selected){const {q,access}=selected;independentCheck=independent(parent,q.candidate,mesh,parent.mount.groundPlaneStuds??0);if(independentCheck.eligible){
     selectedParts=q.candidate.placements.length;const dir=P.join(out,stage);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(P.join(dir,'model.json'),JSON.stringify({...original,result:parent,target:job.target}));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:q.candidate,incumbent:parent}));fs.writeFileSync(P.join(dir,'provisional-chapters.ldr'),access.chaptersLdr);
   }}
   all.push({stage,parent:parent.placements.length,rows,selectedParts,independentCheck,...flags});console.log('FULL_VAN_STEERING '+JSON.stringify({stage,parent:parent.placements.length,rows:rows.map(r=>({id:r.id,ending:r.ending,replacement:r.replacement,restoredPanelMates:r.restoredPanelMates,nominalConnected:r.nominalConnected,issues:r.issues.slice(0,12),retainedMates:r.retainedMates,steeringMates:r.steeringMates,motion:r.motion,unresolved:r.sourceScan?.finiteNonMatingPositiveContacts,sourcePairs:r.sourceScan?.rows.map(x=>({angle:x.angle,pairs:x.unresolved.map(q=>q.pair)})),boundaries:r.sourceScan?.finiteSourcePlaneBoundaries,source:r.source?.eligible,sourceViews:r.source?.views,foreground:r.source?.foreground?.eligible,foregroundViews:r.source?.foreground?.views,nominal:r.nominalGeometry?.eligible,nominalViews:r.nominalGeometry?.views,visibility:r.visibility?.eligible,closure:r.closure?{parts:r.closure.parts,reason:r.closure.reason,error:r.closure.error,motion:r.closure.motion,source:r.closure.source?.eligible,sourceViews:r.closure.source?.views,nominal:r.closure.nominal?.eligible,visibility:r.closure.visibility?.eligible,unresolved:r.closure.sourceScan?.finiteNonMatingPositiveContacts,estimatedDiagonal:r.closure.estimatedDiagonal,accessTrials:r.closure.accessTrials,diagnostics:r.closure.diagnostics,estimatedStats:r.closure.estimatedStats}:null,estimatedDiagonal:r.estimatedDiagonal,access:r.access})),selectedParts,independentCheck,...flags}));
 }
 fs.writeFileSync(P.join(out,'full-van-steering-report.json'),JSON.stringify({all,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1;});
