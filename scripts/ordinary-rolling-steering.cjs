/* Original mechanical alternative with exact collar recovery and stationary structural groups: retain the source-repaired body and the
 * checked front-steering group, restore ordinary independent rear wheel
 * modules from the exact mounted seed. No differential/working-drive claim. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),G=require('./cad-differential-source.cjs'),M=require('./cad-bevel-mesh.cjs'),L=require('../ldraw-preview'),N=require('../car-nine-view-evaluation'),R=require('../cad-native-raster'),Projection=require('../cad-fixed-projection'),F=require('../car-registered-front-steering'),Access=require('../car-candidate-access');
const [folder,input,frontDir,baseline,out]=process.argv.slice(2),read=p=>JSON.parse(fs.readFileSync(p)),q=read(input),f=read(P.join(frontDir,'candidate.json')),fc=read(P.join(frontDir,'chassis.json')),b=read(baseline),raw=q.raw,source=q.sourceRows,old=b.result,bodyIds=new Set(q.bodyIds),eps=2e-6,pair=(a,b)=>[a,b].sort().join('/'),sameRecord=(a,b)=>b&&a.modelId===b.modelId&&a.position.every((x,i)=>Math.abs(x-b.position[i])<eps)&&a.matrix.every((x,i)=>Math.abs(x-b.matrix[i])<eps),mk=m=>[m.type,m.shaft,m.host,m.port,m.stud,m.friction].join('|'),flags={ordinaryAssemblyAccepted:false,workingDriveAccepted:false,physicalFitCertified:false,physicalRetentionAccepted:false,continuousMotionAccepted:false,independentCADAccepted:false,bodyStrengthVerified:false};
A(q.nominalConnected&&q.allOriginalSeatGeometryRetained&&q.finite.sampledBodySourceClear);A.deepEqual(fc.base,b.base);A.deepEqual(fc.target,b.target);
fs.mkdirSync(out,{recursive:true});const report={profile:'van',originalResearchParts:raw.length,sourceOnlyRows:source.length-raw.length,mode:'independent rolling rear wheels; no differential/drive',...flags};function save(){fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report,null,2));console.log('ORDINARY_ROLLING_STEERING_STUDY '+JSON.stringify(report));}
const donor=b.base.placements.filter(p=>/^(mount-frame(?:-pin)?-1(?:-|$)|mount-axle-1-|rim-1-|tyre-1-|mount-(?:inboard-stop|outboard-stop|spacer)-1-)/.test(p.id)).map(p=>({...p,id:'frame-'+p.id})),keep=raw.filter(p=>bodyIds.has(p.id)||p.id.startsWith('front-')||p.id.startsWith('frame-')),keepMap=new Map(keep.map(p=>[p.id,p])),removed=raw.filter(p=>!keepMap.has(p.id)),shared=donor.filter(p=>keepMap.has(p.id)),newParts=donor.filter(p=>!keepMap.has(p.id));
A(donor.length>0&&donor.filter(p=>p.id.startsWith('frame-rim-1-')).length===2&&donor.filter(p=>p.id.startsWith('frame-tyre-1-')).length===2&&removed.length>0);report.donor={parts:donor.length,alreadyPresent:shared.length,added:newParts.length,removed:removed.map(p=>({id:p.id,part:p.part}))};if(shared.some(p=>JSON.stringify(p)!==JSON.stringify(keepMap.get(p.id)))){report.reason='Original donor identity disagrees with retained frame';save();process.exit(0);}
const prepared=N.prepare(b.target,{side:{profile:b.profiles.side,basis:'uploaded-photo'},top:{profile:b.profiles.top,basis:'uploaded-photo'},front:{profile:b.profiles.endProfiles.front,basis:'uploaded-photo'},uploadedEndRole:'front',oppositeEnd:{profile:b.profiles.endProfiles.rear,basis:'uploaded-photo',role:'rear'},frontDirection:'left'}),hard=prepared.frames.map((f,i)=>({f,i})).filter(({i})=>prepared.refs[i]?.basis==='uploaded-photo'&&prepared.registered[i]&&!prepared.registered[i].clipped);A.equal(hard.length,4);
const ground=old.mount.groundPlaneStuds??0,meshMap=new Map(),shapes=new Map(),PIXELS=N.WIDTH*N.HEIGHT;let mates=new Set();
function mesh(id){if(!meshMap.has(id))meshMap.set(id,L.parse(G.bundle(folder,id)));return meshMap.get(id);}
function geom(r){const k=JSON.stringify([r.modelId,r.position,r.matrix]);if(shapes.has(k))return shapes.get(k);const t=G.triangles(mesh(r.modelId),r),g={t,b:G.bounds(t),index:null};shapes.set(k,g);return g;}
function cross(a,b){return a.min.every((n,i)=>Math.min(a.max[i],b.max[i])-Math.max(n,b.min[i])>eps);}
function clash(a,b){const x=geom(a),y=geom(b);if(!cross(x.b,y.b)||mates.has(pair(a.id,b.id)))return false;x.index??=M.index(x.t);return !!M.examine(x.index,y.t,{gap:0,stopAfterFirstIntersection:true}).intersectingPairs;}
function raster(records){const masks=hard.map(()=>({mask:new Uint8Array(PIXELS),clipped:false}));for(const r of records){const x=R.recordMesh(r,mesh(r.modelId),ground);for(const [j,{f}] of hard.entries()){const z=Projection.project(x,f),a=masks[j];a.clipped||=z.clipped;for(let i=0;i<PIXELS;i++)a.mask[i]|=z.mask[i];}}return masks;}
const metrics=records=>raster(records).map((r,i)=>({id:hard[i].f.pose.id,score:r.clipped?null:N.compare(prepared.registered[hard[i].i].mask,r.mask,hard[i].f.rect).metrics.iouPercent}));

const Parts=require('../parts'),before=C.validateAssembly(raw),sourceMap=new Map(source.map(p=>[p.id,p])),original=C.validateAssembly(b.base.placements),prefixId=k=>'frame-'+k,donorIds=new Set(donor.map(x=>x.id)),donorSeats=original.mates.map(m=>({...m,shaft:prefixId(m.shaft),host:prefixId(m.host),...(m.stud?{stud:prefixId(m.stud)}:{})})).filter(m=>donorIds.has(m.shaft)||donorIds.has(m.host));
const prior=metrics(source),visual=metrics(B.audit(b.result.placements).records);
function stats(rows){return rows.map((r,i)=>({id:r.id,mechanicalPrior:prior[i].score,ordinary:r.score,originalVisual:visual[i].score}));}
function metricsOf(masks){return masks.map((r,i)=>({id:hard[i].f.pose.id,score:r.clipped?null:N.compare(prepared.registered[hard[i].i].mask,r.mask,hard[i].f.rect).metrics.iouPercent}));}
function combine(a,b){return a.map((r,i)=>({clipped:r.clipped||b[i].clipped,mask:Uint8Array.from(r.mask,(v,j)=>v|b[i].mask[j])}));}
function nominal(trial){
 let v;try{v=C.validateAssembly(trial)}catch(e){return {eligible:false,summary:{parts:trial.length,ok:false,issues:[String(e.message)]}};}const keys=new Set(v.mates.map(mk)),currentIds=new Set(trial.map(p=>p.id)),lost=before.mates.filter(m=>keepMap.has(m.shaft)&&keepMap.has(m.host)&&!keys.has(mk(m))),removedBodyMates=before.mates.filter(m=>(bodyIds.has(m.shaft)||bodyIds.has(m.host))&&(!currentIds.has(m.host)||!currentIds.has(m.shaft))),missingDonor=donorSeats.filter(m=>!keys.has(mk(m)));
 const summary={parts:trial.length,ok:v.ok,components:v.components.map(c=>c.length),issues:v.issues,lostRetainedMates:lost,removedBodyMates,donorSeats:donorSeats.length,missingDonor};
 return {v,summary,eligible:v.ok&&v.components.length===1&&!lost.length&&!removedBodyMates.length&&!missingDonor.length};
}
function staticProof(rows,v,start=0){mates=new Set(v.mates.map(m=>pair(m.shaft,m.host)));let pairs=0;const clashes=[];for(let i=start;i<rows.length;i++)for(let j=0;j<i;j++){pairs++;if(clash(rows[i],rows[j]))clashes.push([rows[i].id,rows[j].id]);}return {pairs,nonMatingPositiveSourceCrossings:clashes,clear:!clashes.length};}
function auditRaw(trial){const a=B.audit(trial);A(a.complete&&!a.researchOnly&&B.verifyRoundTrip(trial).unchanged);return a.records;}
const structural=[
 ['input-root',/^(input-root|root-pin-.+)$/],
 ['input-station-a',/^(input-station-a|station-a-pin-.+)$/],
 ['input-middle',/^(input-middle|middle-pin-.+)$/],
 ['input-station-b',/^(input-station-b|station-b-pin-.+)$/],
 ['common-cross--1',/^(common-cross--1|common-pin--1-.+)$/],
 ['common-cross-3',/^(common-cross-3|common-pin-3-.+)$/],
 ['mount-link-0',/^mount-link-0-adapter-(beam|pin-[ab])$/],
 ['mount-link-1',/^mount-link-1-adapter-(beam|pin-[ab])$/]
].map(([id,pattern])=>({id,added:removed.filter(p=>pattern.test(p.id))})).filter(g=>g.added.length>1);
A(structural.every(g=>g.added.every(p=>['beam','frame','pin','connector'].includes(Parts.byId[p.part]?.kind))), 'Only existing stationary structural native parts may be recovered');
const pRound=n=>Math.round(n*1e6)/1e6,candidateRows=[],diagnostics=[];
for(const registration of ['mounted','prior-orientation-nearest-grid','target-nearest-grid']){
 const changed=donor.map(p=>({...p,position:p.position.slice(),axis:p.axis.slice(),along:p.along.slice()})),shifts=[];
 for(const sign of [-1,1]){
  const suffix='1-'+sign,rim=changed.find(p=>p.id==='frame-rim-'+suffix),tyre=changed.find(p=>p.id==='frame-tyre-'+suffix),stop=changed.find(p=>p.id==='frame-mount-outboard-stop-'+suffix),beforeRim=raw.find(p=>/^(left|right)-wheel-rim$/.test(p.id)&&Math.sign(p.position[2])===sign),beforeTyre=raw.find(p=>/^(left|right)-wheel-tyre$/.test(p.id)&&Math.sign(p.position[2])===sign);A(rim&&tyre&&stop&&beforeRim&&beforeTyre&&rim.part===beforeRim.part&&tyre.part===beforeTyre.part);
  const oldZ=Math.abs(rim.position[2]),z=registration==='prior-orientation-nearest-grid'?Math.round(Math.abs(beforeRim.position[2])*2)/2:registration==='target-nearest-grid'?Math.round(b.target.dimensions.trackStuds)/2:oldZ;
  if(registration==='prior-orientation-nearest-grid'){for(const [p,old] of [[rim,beforeRim],[tyre,beforeTyre]]){p.position=old.position.slice();p.position[2]=sign*z;p.axis=old.axis.slice();p.along=old.along.slice();}}else{rim.position[2]=tyre.position[2]=sign*z;}
  const def=Parts.byId[rim.part];A(['41896','44772'].includes(rim.part)&&Number.isFinite(def.hubDepth)&&Number.isFinite(def.hubOffset));
  // Original nominal hub face plus a source-checked 1 LDU separation
  // allowance. A finite source clearance is not manufactured retention.
  stop.position[2]=sign*pRound(z+def.hubOffset+def.hubDepth/2+.25+.05);
  shifts.push({sign,rimOld:oldZ,rimNew:z,outerStop:Math.abs(stop.position[2]),gapAllowanceLdu:1});
 }
 const trial=keep.concat(changed.filter(p=>!keepMap.has(p.id))),n=nominal(trial),diag={registration,shifts,nominal:n.summary};diagnostics.push(diag);if(!n.eligible)continue;
 const rows=auditRaw(trial);A(keep.every(p=>sameRecord(rows.find(r=>r.id===p.id),sourceMap.get(p.id))),'Retained native source geometry changed');
 if(registration==='prior-orientation-nearest-grid')for(const sign of [-1,1])for(const part of ['rim','tyre']){const row=rows.find(p=>p.id==='frame-'+part+'-1-'+sign),orig=source.find(p=>new RegExp('^(left|right)-wheel-'+part+'$').test(p.id)&&Math.sign(-p.position[2])===sign);A(orig&&row.modelId===orig.modelId&&row.matrix.every((x,i)=>Math.abs(x-orig.matrix[i])<eps)&&row.position.every((x,i)=>Math.abs(x-orig.position[i])<=(i===2?5+eps:eps)),'Previous wheel orientation or nearest ordinary grid registration changed');}
 const proof=staticProof(rows,n.v);diag.static=proof;const baseMask=raster(rows),baseScores=metricsOf(baseMask);diag.views=stats(baseScores);if(!proof.clear)continue;
 const groupCandidates=[];
 for(const group of structural){
  const p=trial.concat(group.added),nv=nominal(p);if(!nv.eligible)continue;const rr=auditRaw(p),sp=staticProof(rr,nv.v,rows.length);if(!sp.clear)continue;
  const groupRecords=rr.slice(rows.length);A(groupRecords.every(r=>sameRecord(r,sourceMap.get(r.id))),'Recovered structural source transform changed');
  groupCandidates.push({...group,mask:raster(groupRecords)});
 }
 diag.independentlyConnectedGroups=groupCandidates.map(g=>g.id);
 for(let mask=0;mask<2**groupCandidates.length;mask++){
   let u=baseMask,added=[],names=[];for(const [i,g] of groupCandidates.entries())if(mask>>i&1){u=combine(u,g.mask);added=added.concat(g.added);names.push(g.id);}
   const score=metricsOf(u),views=stats(score),delta=views.map(r=>r.ordinary===null?-Infinity:r.ordinary-Math.max(r.mechanicalPrior,r.originalVisual)),nonRegression=delta.every(x=>x>=-1e-7);
   candidateRows.push({registration,shifts,names,trial:trial.concat(added),views,delta,nonRegression,min:Math.min(...delta),total:delta.reduce((a,b)=>a+b,0)});
 }
}
report.registrations=diagnostics;candidateRows.sort((a,b)=>b.min-a.min||b.total-a.total||a.trial.length-b.trial.length||a.registration.localeCompare(b.registration));report.sourceRank={sampledCombinations:candidateRows.length,nonRegressing:candidateRows.filter(c=>c.nonRegression).length,best:candidateRows.slice(0,12).map(({trial,...r})=>({...r,parts:trial.length}))};
let chosen=null;
for(const c of candidateRows.filter(c=>c.nonRegression).slice(0,48)){
 const n=nominal(c.trial);if(!n.eligible)continue;const rows=auditRaw(c.trial),sp=staticProof(rows,n.v);if(!sp.clear)continue;const verified=stats(metrics(rows));A.deepEqual(verified,c.views,'Direct full source raster differs from exact union ranking');
 chosen={...c,v:n.v,nominal:n.summary,rows,static:sp};break;
}
if(!chosen){report.reason='No ordinary rolling registration and connected stationary support combination preserved every exact original and mechanical-prior view with clear source surfaces';save();process.exit(0);}
const {trial,v,rows}=chosen;report.registration=chosen.registration;report.shifts=chosen.shifts;report.recoveredStationaryGroups=chosen.names;report.nominal=chosen.nominal;report.static=chosen.static;report.views=chosen.views;report.sourceNonRegression=true;mates=new Set(v.mates.map(m=>pair(m.shaft,m.host)));
const rolePaint={...old.featureBodywork?.appearance,...old.fascia?.appearance},roles=new Set(['headlight','rear-lamp','grille','front-bumper','rear-bumper']),cues=(old.featureCues?.features??[]).filter(c=>roles.has(c.role)&&c.box&&['front','rear'].includes(c.view));
function roleMap(records){const out=[];for(const {f,i} of hard.filter(({f})=>cues.some(c=>c.view===f.pose.id))){const depth=new Float64Array(PIXELS).fill(-Infinity),owner=new Int32Array(PIXELS).fill(-1),ambiguous=new Uint8Array(PIXELS),data=new Uint8ClampedArray(PIXELS*4);for(const [j,r] of records.entries())A(!Projection.project(R.recordMesh(r,mesh(r.modelId),ground),f,{depth,owner,ambiguous,ownerId:j,data,colour:[160,170,180]}).clipped);const src=prepared.refs[i].mask,reg=N.registration(src,f);for(const [j,c] of cues.entries()){if(c.view!==f.pose.id)continue;const z=c.box,left=reg.left+z.left*src.width*reg.scale,top=reg.top+z.top*src.height*reg.scale,right=left+z.width*src.width*reg.scale,bottom=top+z.height*src.height*reg.scale,indices=[];for(let y=Math.max(0,Math.floor(top));y<Math.min(N.HEIGHT,Math.ceil(bottom));y++)for(let x=Math.max(0,Math.floor(left));x<Math.min(N.WIDTH,Math.ceil(right));x++){if(x+.5<left||x+.5>=right||y+.5<top||y+.5>=bottom)continue;const k=y*N.WIDTH+x,r=records[owner[k]];if(prepared.registered[i].mask[k]&&r&&!ambiguous[k]&&rolePaint[r.id]===c.role)indices.push(k);}out.push({id:c.view+':'+c.role+':'+j,indices});}}return out;}
const originalRoles=roleMap(source),newRoles=roleMap(rows);report.roles=originalRoles.map(r=>{const n=new Set(newRoles.find(x=>x.id===r.id)?.indices??[]);return {id:r.id,original:r.indices.length,retained:r.indices.filter(i=>n.has(i)).length};});report.rolesRetained=report.roles.every(r=>r.original===r.retained);
const front=rows.filter(r=>!bodyIds.has(r.id)&&r.id.startsWith('front-'));A(front.length>0&&front.every(r=>Object.hasOwn(f.kinematics.groups,r.id)),'Unmapped mechanical steering group');const frontIds=new Set(front.map(r=>r.id)),motion={minDegrees:f.selected.range[0],maxDegrees:f.selected.range[1]},angles=[motion.minDegrees,-12,-8,-4,0,4,8,12,motion.maxDegrees],frontPoses=angles.map(a=>F.sourcePose({frontSource:front,kinematics:f.kinematics,motion},a));A.equal(frontPoses.length,9);A(frontPoses[4].every(p=>sameRecord(p,sourceMap.get(p.id))));
const sideGroups=[-1,1].map(s=>{const suffix='1-'+s,axle='frame-mount-axle-'+suffix,groupIds=new Set([axle,'frame-rim-'+suffix,'frame-tyre-'+suffix,'frame-mount-inboard-stop-'+suffix,'frame-mount-outboard-stop-'+suffix,...v.mates.filter(m=>m.shaft===axle&&m.type==='keyed').map(m=>m.host)]),group=rows.filter(p=>groupIds.has(p.id)),p=trial.find(x=>x.id===axle),pivot=[p.position[0]*20,-p.position[1]*20,-p.position[2]*20];A(group.length>=5);
 function rotate(r,angle){const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t),rot=[c,-s,0,s,c,0,0,0,1],m=(R,M)=>R.map((_,i)=>{const j=Math.floor(i/3),k=i%3;return R[j*3]*M[k]+R[j*3+1]*M[k+3]+R[j*3+2]*M[k+6];}),d=r.position.map((n,i)=>n-pivot[i]);return {...r,position:[c*d[0]-s*d[1]+pivot[0],s*d[0]+c*d[1]+pivot[1],d[2]+pivot[2]],matrix:m(rot,r.matrix)};}
 return {id:'rear-'+s,ids:groupIds,poses:Array.from({length:12},(_,i)=>group.map(p=>i===0?p:rotate(p,i*30)))};});
const groups=[{id:'steering',ids:frontIds,poses:frontPoses},...sideGroups],dynamicIds=new Set(groups.flatMap(g=>[...g.ids])),stationary=rows.filter(p=>!dynamicIds.has(p.id)),motionClashes=[],motionCounts={fixedPairs:0,crossGroupPairs:0};
for(const g of groups)for(const [i,pose] of g.poses.entries())for(const a of pose)for(const b of stationary){motionCounts.fixedPairs++;if(clash(a,b))motionClashes.push({group:g.id,pose:i,pair:[a.id,b.id]});}
for(let i=0;i<groups.length;i++)for(let j=0;j<i;j++)for(const [u,a] of groups[i].poses.entries())for(const [w,b] of groups[j].poses.entries())for(const x of a)for(const y of b){motionCounts.crossGroupPairs++;if(clash(x,y))motionClashes.push({groups:[groups[i].id,groups[j].id],poses:[u,w],pair:[x.id,y.id]});}
report.finiteMotion={steeringAngles:angles,rearWheelAngles:Array.from({length:12},(_,i)=>i*30),combinedConfigurations:9*12*12,...motionCounts,clashes:motionClashes.slice(0,40),clear:motionClashes.length===0,continuousMotionAccepted:false};
if(!report.static.clear||!report.finiteMotion.clear||!report.sourceNonRegression||!report.rolesRetained){report.reason='Nominal candidate withheld at exact source, role or sampled-motion gate';save();process.exit(0);}
(async()=>{const design={id:'ordinary-van-steering-independent-rear-wheels',frontEnd:'left',ground,placements:trial,physicalFitCertified:false},access=await Access.review(design,console.log);report.provisionalAccess={status:access.report.status,chapters:access.report.chapters.length,residual:access.report.stats.residualParts};report.ordinaryNativeInterchange=true;report.eligible=access.report.status===Access.complete&&access.report.stats.residualParts===0&&!!access.chaptersLdr;fs.writeFileSync(P.join(out,'neutral.ldr'),B.exportModel(trial).ldr);if(report.eligible){fs.writeFileSync(P.join(out,'candidate.json'),JSON.stringify({design,access,sourceViews:report.views,report,...flags}));fs.writeFileSync(P.join(out,'provisional.ldr'),access.chaptersLdr);}save();})().catch(e=>{console.error(e);process.exitCode=1;});

