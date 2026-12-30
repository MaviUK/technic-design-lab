/* Single observed side silhouette correction. Only symmetric cosmetic plate
 * leaves may shrink, with exact retained nominal mates and observed pixels.
 * Hidden surfaces remain estimates; no physical or loaded fit is certified. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?['connections','cad-bridge','car-nine-view-evaluation','cad-native-raster','car-exact-source-evaluator','car-fascia-visibility','car-nominal-support-paths','car-candidate-access','car-accuracy','car-exterior-skin','car-shape-review','car-wheel-mount','cad-frame-replacement-clash','car-access-sha256','car-direct-instruction-evidence','car-fixed-view-visuals','car-provisional-single-photo-native-panels'].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicCADNativeRaster,root.TechnicExactSourceEvaluator,root.TechnicFasciaVisibility,root.TechnicNominalSupportPaths,root.TechnicCandidateAccess,root.TechnicCarAccuracy,root.TechnicCarExteriorSkin,root.TechnicCarShapeReview,root.TechnicCarMount,root.TechnicFrameReplacementClash,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicFixedViewVisuals,root.TechnicProvisionalSinglePhotoNativePanels]));if(local)module.exports=api;else root.TechnicObservedSinglePhotoLeafRepair=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,R,Exact,FV,Support,Access,Accuracy,Skin,Shape,Mount,Clash,H,I,V,Select){'use strict';
const schema='technic-observed-single-photo-leaf-repair-v1',priorSchema='technic-diverse-single-photo-native-v1',flags={singleActualPhotoOnly:true,unobservedGeometryEstimated:true,releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),scope=x=>!!x&&Object.entries(flags).every(([k,v])=>x[k]===v),need=(x,m)=>{if(!x)throw Error('Observed leaf repair withheld: '+m);},eq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-7),q=v=>Math.round(v*1e5)/1e5||0,boxKey=b=>b.min.concat(b.max).map(q).join(','),reflect=b=>({min:[b.min[0],b.min[1],-b.max[2]],max:[b.max[0],b.max[1],-b.min[2]]}),mirror=(a,b)=>a.cells.length===b.cells.length&&a.cells.every(c=>b.cells.some(d=>boxKey(reflect(c.box))===boxKey(d.box))),mateKeys=v=>v.mates.map(m=>JSON.stringify(m)).sort();
const stages=['exteriorSkin','sideRelaySkin','surfaceExtension','halfPinSkin','transitionSkin','quarterSkin','crossSectionSkin','archArcSkin'],stock=['3023','3021','3020','78329','11212','3666','3034','3832','2445','4477'];
function pixelDelta(raw,foreground,before,after){
 need([foreground,before,after].every(a=>a.length===raw.length),'fixed source dimensions differ');
 let lostRaw=0,lostForeground=0,added=0,removed=0,removedOutside=0;
 for(let i=0;i<raw.length;i++){if(!before[i]&&after[i])added++;if(before[i]&&!after[i]){removed++;if(raw[i])lostRaw++;if(foreground[i])lostForeground++;if(!raw[i]&&!foreground[i])removedOutside++;}}
 return {eligible:!added&&!lostRaw&&!lostForeground&&removedOutside>=2,lostRaw,lostForeground,added,removed,removedOutside};
}
function chapters(a,rows){
 const h=hash(rows),q=a?.report;need(a?.schema==='technic-local-candidate-access-v1'&&a.physicalFitCertified===false&&a.independentCADAccepted===false&&a.placementHash===h&&q?.designHash===h&&q.status==='conditional-nominal-rigid-sequence-found'&&q.partCount===rows.length&&q.stats.residualParts===0&&q.stats.removedParts===rows.length&&same(a.placements,rows)&&typeof a.chaptersLdr==='string','exact complete provisional sequence missing');
 const c=q.chapters,flat=c.flat(),parsed=B.parseLdr(a.chaptersLdr),by=new Map(B.exportModel(rows).records.map(z=>[z.id,z]));
 need(c.every(z=>Array.isArray(z)&&z.length>=1&&z.length<=24)&&flat.length===rows.length&&new Set(flat).size===rows.length&&flat.every(id=>by.has(id))&&parsed.steps===c.length&&same(parsed.inventory,q.nativeInventory)&&same(parsed.records.map(z=>z.id),flat)&&parsed.records.every(z=>{const t=by.get(z.id);return t&&z.modelId===t.modelId&&z.colour===t.colour&&same(z.position,t.position)&&same(z.matrix,t.matrix);}), 'chapter stock, order or exact native transform differs');
}
function complete(a,rows){try{chapters(a,rows);return true;}catch{return false;}}
function identity(job,p){return {parentHash:hash(p.placements),baseHash:hash(job.base.placements),inputHash:hash({target:job.target,source:job.source})};}
function canAttempt(job){try{const p=job.prior?.candidate,a=job.prior?.access,s=job.prior?.summary,ids=identity(job,p);
 if(!p||job.prior.schema!==priorSchema||!scope(job.prior)||!scope(s)||!same(p,job.parent)||!p.researchDiverseSinglePhotoNative||p.researchObservedSinglePhotoLeafRepair||p.mechanicalResearch?.architecture||p.researchSteering||!job.incumbent?.placements?.length||!Accuracy.preservesSeed(job.base,p)||s.inputHash!==ids.inputHash||s.baseHash!==ids.baseHash||s.ending!==p.placements.length||!complete(a,p.placements)||job.source.side?.basis!=='uploaded-photo'||!job.source.side.profile?.foregroundRuns||job.source.side.profile?.outlineEvidence?.method?.startsWith('user-traced')||job.source.front?.profile||job.source.top?.profile||job.source.oppositeEnd)return false;
 const prep=N.prepare(job.target,job.source);return prep.foregroundRegistered.filter(Boolean).length===1&&prep.frames.some((f,i)=>f.pose.id==='left'&&prep.refs[i]?.basis==='uploaded-photo'&&prep.registered[i]&&!prep.registered[i].clipped&&prep.foregroundRegistered[i]&&!prep.foregroundRegistered[i].clipped&&prep.foregroundRegistered[i].mask.some(Boolean));}catch{return false;}}
function plateOptions(old,contacts,mesh){
 const result=[],cells=new Set(old.cells.map(c=>boxKey(c.box))),seen=new Set(),rawOld=old.raw;
 for(const part of stock){
  const tpl=C.place({...rawOld,part,position:[0,0,0]});if(tpl.def.kind!=='plate'||tpl.cells.length>=old.cells.length)continue;
  for(const socket of tpl.sockets){
   const pos=contacts[0].center.map((v,i)=>Math.round((v-socket.center[i])*10)/10||0),key=part+'|'+pos;if(seen.has(key))continue;seen.add(key);
   const raw={...rawOld,part,position:pos},p=C.place(raw);if(!p.cells.every(c=>cells.has(boxKey(c.box)))||!contacts.every(m=>p.sockets.some(s=>eq(s.center,m.center))))continue;
   const idx=contacts.map(m=>p.sockets.findIndex(s=>eq(s.center,m.center))),xs=idx.map(i=>Math.floor(i/p.def.width)),zs=idx.map(i=>i%p.def.width);
   if(Math.min(...xs)>2||p.def.length-1-Math.max(...xs)>2||Math.min(...zs)>2||p.def.width-1-Math.max(...zs)>2||p.def.length>=6&&(contacts.length<4||Math.max(...xs)-Math.min(...xs)<Math.max(2,p.def.length-5)))continue;
   if(!B.audit([raw]).complete||!mesh.has(B.exportModel([raw]).records[0].modelId))continue;
   result.push({raw,placed:p});
  }
 }
 return result;
}
function context(job,mesh){
 const start=job.prior.candidate,prep=N.prepare(job.target,job.source),i=prep.frames.findIndex(f=>f.pose.id==='left'),ground=start.mount.groundPlaneStuds,raw=prep.registered[i].mask,foreground=prep.foregroundRegistered[i].mask,raster=R.createRasters({frames:[prep.frames[i]]},mesh,ground),exact=Exact.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),roles=FV.create(start,prep,mesh,{protectEstimated:true}),continuity=Skin.continuityEvaluator(start),regions=Shape.regionalReview(start).regions,roots=job.base.placements.map(p=>p.id),graph=Support.graph(start.placements,roots),clash=Clash.create(mesh),base=new Set(roots),original=new Set(job.incumbent.placements.map(p=>p.id));
 need(exact.hardSourceViews===1&&prep.foregroundRegistered.filter(Boolean).length===1,'only one assigned observed side is allowed');
 return {job,mesh,start,prep,raw,foreground,raster,exact,nominal,roles,continuity,regions,graph,roots,clash,base,original};
}
function proposals(ctx,current,checked=new Set()){
 const {mesh,base,original,raw,foreground,raster}=ctx,v=C.validateAssembly(current.placements),by=new Map(current.placements.map(p=>[p.id,{...C.place(p),raw:p}])),groups=[],seen=new Set();
 need(v.ok&&v.components.length===1,'connected retained model required');
 for(const stage of stages)for(const g of current[stage]?.groups??[]){
  if(g.skinIds?.length!==2||!g.skinIds.every(id=>g.partIds?.includes(id)&&original.has(id)&&!base.has(id)))continue;
  const ids=g.skinIds.slice().sort(),key=ids.join('|');if(seen.has(key)||checked.has(key))continue;seen.add(key);const parts=ids.map(id=>by.get(id));if(!parts.every(p=>p?.def.kind==='plate'&&Skin.isBodyPaint(current,p))||!mirror(...parts)||parts.some(p=>v.mates.some(m=>m.shaft===p.id)))continue;
  const contacts=ids.map(id=>v.mates.filter(m=>m.host===id));if(contacts.some(a=>a.length<2||a.some(m=>m.type!=='stud-clutch'||!Array.isArray(m.center))))continue;
  const mask=raster.raster(parts.map(p=>p.raw))[0];if(mask.clipped)continue;const potential=mask.mask.reduce((n,b,i)=>n+(b&&!raw[i]&&!foreground[i]?1:0),0);if(!potential)continue;
  groups.push({stage,key,ids,parts,contacts,potential});
 }
 groups.sort((a,b)=>b.potential-a.potential||a.key.localeCompare(b.key));let options=[],trials=0;
 for(const g of groups.slice(0,8)){
  const [a,b]=g.parts.map((p,i)=>plateOptions(p,g.contacts[i],mesh));
  for(const x of a)for(const y of b){if(trials>=96)break;if(x.raw.part!==y.raw.part||!mirror(x.placed,y.placed))continue;trials++;options.push({key:g.key,stage:g.stage,ids:g.ids,before:g.parts.map(p=>p.raw),after:[x.raw,y.raw],potential:g.potential,cellsRemoved:g.parts.reduce((n,p)=>n+p.cells.length,0)-x.placed.cells.length-y.placed.cells.length});}
 }
 return {groups:groups.length,trials,options};
}
function evaluate(ctx,current,o){
 const {start,raw,foreground,raster,exact,nominal,roles,continuity,regions,graph,roots,clash,job}=ctx,m=new Map(o.after.map(p=>[p.id,p])),rows=current.placements.map(p=>m.get(p.id)??p),old=C.validateAssembly(current.placements),v=C.validateAssembly(rows);
 if(!v.ok||v.components.length!==1||!same(mateKeys(old),mateKeys(v))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)return null;
 const trial={...current,placements:rows,validation:v,bom:C.billOfMaterials(rows)};if(!Accuracy.preservesSeed(job.base,trial)||!Mount.screenCladding(current,o.after).ok)return null;
 const a=raster.raster(current.placements)[0],b=raster.raster(rows)[0],delta=pixelDelta(raw,foreground,a.mask,b.mask);if(a.clipped||b.clipped||!delta.eligible)return null;
 const source=exact.compare(current,trial),total=exact.compare(start,trial);
 if(!Select.gated(source)||Select.gain(source)<=0||!Select.gated(total)||Select.gain(total)<=0||!nominal.compare(current,trial).eligible||!nominal.compare(start,trial).eligible)return null;
 if(!Accuracy.protectExterior(start,trial,Skin)||!Shape.preservesRegions(regions,Shape.regionalReview(trial).regions)||!roles.compare(trial).eligible||!continuity.compare(start,trial,{exact:true}).eligible)return null;
 const support=Support.compare(graph,Support.graph(rows,roots,graph.targets)),surfaces=clash.screen(rows,o.ids);if(!support.nonRegression||!surfaces.eligible)return null;
 return {trial,evidence:{stage:o.stage,key:o.key,ids:o.ids,before:o.before,after:o.after,cellsRemoved:o.cellsRemoved,delta,source,retainedMateHash:hash(mateKeys(v)),surfaceStats:surfaces.stats}};
}
async function run(job,mesh,progress=()=>{}){
 need(canAttempt(job),'exact dense one-photo source and provisional parent required');const ctx=context(job,mesh),start=ctx.start,ids=identity(job,start),diagnostics=[],accepted=[],models=[start],checked=new Set();let current=start;
 for(let pass=0;pass<2;pass++){
  const p=proposals(ctx,current,checked),d={pass,groups:p.groups,trials:p.trials,eligible:0};diagnostics.push(d);progress('Checking '+p.trials+' mirrored leaf resizing candidates against the actual side; no hidden photo is invented.');
  const winners=[];for(const o of p.options){const e=evaluate(ctx,current,o);if(e){d.eligible++;winners.push(e);}}
  winners.sort((a,b)=>b.evidence.delta.removedOutside-a.evidence.delta.removedOutside||b.evidence.cellsRemoved-a.evidence.cellsRemoved||a.evidence.key.localeCompare(b.evidence.key)||a.evidence.after[0].part.localeCompare(b.evidence.after[0].part));
  if(!winners.length)break;const w=winners[0];checked.add(w.evidence.key);accepted.push(w.evidence);current=w.trial;models.push(current);
 }
 const withheld=reason=>({schema,candidate:null,access:null,instructionEvidence:null,summary:{...ids,starting:start.placements.length,reason,diagnostics,...flags},...flags});
 for(let i=models.length-1;i>=1;i--){const c=models[i],changed=accepted.slice(0,i).flatMap(a=>a.ids),a=ctx.raster.raster(start.placements)[0],b=ctx.raster.raster(c.placements)[0],delta=pixelDelta(ctx.raw,ctx.foreground,a.mask,b.mask),whole=ctx.clash.screen(c.placements,changed);if(!delta.eligible||!whole.eligible)continue;
  const access=await Access.review({id:'observed-single-photo-leaf-'+hash(c.placements).slice(0,16),placements:c.placements},progress);if(!complete(access,c.placements))continue;
  const groups=accepted.slice(0,i),candidate={...c,researchObservedSinglePhotoLeafRepair:{parentHash:ids.parentHash,groups,...flags},...flags},r=R.createRasters(ctx.prep,mesh,start.mount.groundPlaneStuds),summary={...ids,starting:start.placements.length,ending:c.placements.length,delta,accepted:groups,source:ctx.exact.compare(start,c),support:Support.compare(ctx.graph,Support.graph(c.placements,ctx.roots,ctx.graph.targets)),surfaces:whole.stats,diagnostics,chapterCount:access.report.chapters.length,placementHash:access.placementHash,...flags};
  return {schema,candidate,access,summary,instructionEvidence:I.build(candidate,access,ctx.prep,mesh),parentSourceViews:V.packViews(ctx.prep.frames,r.raster(start.placements)),...flags};
 }
 return withheld('No independently seated cosmetic plate pair can be resized while preserving every observed pixel and the complete provisional sequence.');
}
function verify(job,result,mesh){
 need(canAttempt(job)&&result?.schema===schema&&scope(result)&&scope(result.summary),'exact original source or result scope differs');const ctx=context(job,mesh),start=ctx.start,ids=identity(job,start),s=result.summary;need(Object.entries(ids).every(([k,v])=>s[k]===v)&&s.starting===start.placements.length,'original identity differs');
 if(!result.candidate){need(result.candidate===null&&result.access===null&&!result.instructionEvidence&&typeof s.reason==='string','invalid withheld geometry');return true;}
 let current=start;const checked=new Set();need(s.accepted.length>0&&s.accepted.length<=2,'bounded leaf sequence required');
 for(const a of s.accepted){const o=proposals(ctx,current,checked).options.find(x=>same(x.before,a.before)&&same(x.after,a.after)&&x.key===a.key&&x.stage===a.stage),e=o&&evaluate(ctx,current,o);need(e&&same(e.evidence,a),'exact pair geometry, pixels or retained contacts differ');checked.add(a.key);current=e.trial;}
 const candidate={...current,researchObservedSinglePhotoLeafRepair:{parentHash:ids.parentHash,groups:s.accepted,...flags},...flags},a=ctx.raster.raster(start.placements)[0],b=ctx.raster.raster(candidate.placements)[0],delta=pixelDelta(ctx.raw,ctx.foreground,a.mask,b.mask),changed=s.accepted.flatMap(x=>x.ids),whole=ctx.clash.screen(candidate.placements,changed);
 need(same(candidate,result.candidate)&&delta.eligible&&same(delta,s.delta)&&whole.eligible&&same(whole.stats,s.surfaces)&&same(ctx.exact.compare(start,current),s.source)&&same(Support.compare(ctx.graph,Support.graph(current.placements,ctx.roots,ctx.graph.targets)),s.support)&&complete(result.access,candidate.placements)&&s.placementHash===result.access.placementHash&&s.chapterCount===result.access.report.chapters.length&&s.ending===candidate.placements.length,'whole compatible pair or exact sequence differs');const r=R.createRasters(ctx.prep,mesh,start.mount.groundPlaneStuds);need(same(result.parentSourceViews,V.packViews(ctx.prep.frames,r.raster(start.placements)))&&same(result.instructionEvidence,I.build(candidate,result.access,ctx.prep,mesh)),'fixed native reference or instruction proof changed');return true;
}
return Object.freeze({schema,flags,pixelDelta,canAttempt,run,verify,_plateOptions:plateOptions});
});
