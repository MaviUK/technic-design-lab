/* Access-first redesign of actual dependency-closed body groups. Search
 * source triangle projections; acceptance requires separate LeoCAD evidence.
 * An unresolved bounded nominal sequence is not physical impossibility. */
const C=require('../connections'),B=require('../cad-bridge'),Body=require('../car-coordinated-body'),I=require('../car-part-portfolio'),V=require('../car-visual-feedback'),F=require('./cad-fixed-frame.cjs'),Features=require('./cad-feature-feedback.cjs'),Arch=require('./cad-wheel-arch.cjs'),Continuity=require('./cad-continuity.cjs'),Rigid=require('./cad-rigid-sequence.cjs'),Projection=require('./cad-access-projection.cjs');
const schema='technic-cad-access-repair-v1',policy=Object.freeze({maxCutModules:4,maxCutTrials:6,maxSeeds:3,maxModules:38,maxExtraParts:12,steps:2,width:2,sourceTrials:18,auditsPerState:3,maxAccessAudits:22,maxDesigns:3,maxStations:16,maxGlobalLoss:.30,maxOrthogonalLoss:.30,maxHullLoss:.30,witnessRadius:1.25});
const projectedPolicy=Object.freeze({...policy,steps:3,width:2,sourceTrials:48,auditsPerState:4,maxAccessAudits:32,maxSeeds:2});
const scope='Access-first body redesign on immutable mechanical base. Small explicitly bounded visual and estimated hull losses may be traded for a strict reduction in unresolved nominal placements, with fixed arch, continuity, feature and view protection. Source geometry is search-only; independent LeoCAD still required. No actual physical assembly, moving function, tolerance or strength certification.';
const hash=x=>F.hash(JSON.stringify(x)),round=x=>Math.round(x*1e4)/1e4||0,finite=x=>Number.isFinite(x)&&x>=0&&x<=100,core=r=>r.blockedCore.flatMap(g=>g.partIds).sort(),sig=p=>[p.part,p.position.join(','),p.axis.join(','),p.along.join(',')].join('/'),geom=ps=>ps.map(sig).sort().join(';'),distance=(p,b)=>Math.hypot(...p.map((v,i)=>Math.max(b.min[i]-v,0,v-b.max[i])));
function visualDecision(before,after){
 const reasons=[],rows=[];let deficit=0;
 const limit=(id,gain,max)=>{if(!Number.isFinite(gain))throw Error('Nonfinite visual access measurement '+id);const excess=round(Math.max(0,-max-gain));if(excess>0){reasons.push(id+' exceeded preservation budget');deficit+=excess;}rows.push({id,gain:round(gain),maxLoss:max,excess});};
 for(const mode of ['actual','nominal']){
  const a=before[mode],b=after[mode];
  if(!a?.valid||!b?.valid||!finite(a.weightedIoUPercent)||!finite(b.weightedIoUPercent)||!finite(a.orthogonalMeanIoUPercent)||!finite(b.orthogonalMeanIoUPercent))return {ok:false,valid:false,reason:'Fixed views unavailable.',deficit:1e6,physicalFitCertified:false};
  if(JSON.stringify(a.views.map(v=>[v.id,v.weight]))!==JSON.stringify(b.views.map(v=>[v.id,v.weight])))throw Error('Fixed view membership changed.');
  limit(mode+':global',b.weightedIoUPercent-a.weightedIoUPercent,policy.maxGlobalLoss);limit(mode+':orthogonal',b.orthogonalMeanIoUPercent-a.orthogonalMeanIoUPercent,policy.maxOrthogonalLoss);
  for(const [i,v] of a.views.entries()){if(!v.weight)continue;const n=b.views[i];if(!finite(v.iouPercent)||!finite(n.iouPercent)||v.weight===1&&(!finite(v.rawIoUPercent)||!finite(n.rawIoUPercent)))return {ok:false,valid:false,reason:'Measured view unavailable.',deficit:1e6,physicalFitCertified:false};
   limit(mode+':'+v.id,n.iouPercent-v.iouPercent,v.weight===1?V.policy.maxTrustedViewLoss:V.policy.maxObliqueLoss);
   if(v.weight===1)limit(mode+':raw:'+v.id,n.rawIoUPercent-v.rawIoUPercent,V.policy.maxTrustedViewLoss);
  }
  const f=before.features[mode],g=after.features[mode],focus=new Set(Features.focus(f).map(q=>q.id));
  if(f.specHash!==g.specHash||JSON.stringify(f.regions.map(r=>[r.id,r.status,r.targetPixels]))!==JSON.stringify(g.regions.map(r=>[r.id,r.status,r.targetPixels])))throw Error('Fixed feature membership changed.');
  for(const [i,r] of f.regions.entries()){if(r.status!=='measured-outline-region')continue;const n=g.regions[i];if(!finite(r.iouPercent)||!finite(n.iouPercent))return {ok:false,valid:false,reason:'Measured feature unavailable.',deficit:1e6,physicalFitCertified:false};
   limit(mode+':feature:'+r.id,n.iouPercent-r.iouPercent,focus.has(r.id)?Features.policy.maxFocusLoss:Features.policy.maxOtherLoss);
  }
 }
 const arch=Arch.preserve(before.arch,after.arch),continuity=Continuity.preserve(before.continuity,after.continuity);
 if(!arch.ok){reasons.push(arch.reason);deficit+=2;}if(!continuity.ok){reasons.push(continuity.reason);deficit+=2;}
 return {ok:!reasons.length,valid:true,deficit:round(deficit),reason:reasons[0]??null,rows,arch,continuity,physicalFitCertified:false};
}
function accessDecision(parent,after,before,report,freshIds=[]){
 if(before.designHash!==hash(parent)||report.designHash!==hash(after)||!before.staticValid||!report.staticValid||!before.nativeMapped||!report.nativeMapped)throw Error('Access repair exact design evidence changed.');
 const old=new Set(core(before)),now=new Set(core(report)),map=new Map(B.audit(parent).records.map(p=>[p.id,p])),retained=new Set(B.audit(after).records.filter(p=>JSON.stringify(map.get(p.id))===JSON.stringify(p)).map(p=>p.id)),released=[...old].filter(id=>retained.has(id)&&!now.has(id)).sort(),stranded=[...now].filter(id=>retained.has(id)&&!old.has(id)).sort(),freshTrapped=freshIds.filter(id=>now.has(id)).sort(),gain=old.size-now.size,ok=gain>0&&released.length>0&&!stranded.length&&!freshTrapped.length;
 return {ok,beforeResidual:old.size,afterResidual:now.size,gain,releasedRetainedIds:released,newlyUnresolvedRetainedIds:stranded,freshUnresolvedIds:freshTrapped,reason:ok?null:gain<=0?'Unresolved residual did not decrease.':!released.length?'No trapped retained placement was released.':stranded.length?'Previously resolved retained placement became unresolved.':'Replacement trapped new placements.',physicalFitCertified:false};
}
function cutEvidence(parent,ctx,roots,report){
 const base=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify),ids=[...new Set(roots.flatMap(id=>Body.descendantClosure(base.dependencies,id)))],removed=parent.bodyModules.filter(m=>ids.includes(m.id)),retained=parent.bodyModules.filter(m=>!ids.includes(m.id)),oldCore=new Set(core(report));
 if(!roots.length||roots.length!==new Set(roots).size||roots.some(id=>!parent.bodyModules.some(m=>m.id===id))||ids.length>policy.maxCutModules||!removed.some(m=>m.added.some(p=>oldCore.has(p.id))))throw Error('Access cut is not bounded dependency-closed and core-related.');
 const removedIds=new Set(removed.flatMap(m=>m.added.map(p=>p.id))),freed=[...new Set(removed.flatMap(m=>m.expected.filter(e=>!removedIds.has(e.host)).map(e=>e.host+':'+e.hostPort)))].sort(),points=removed.flatMap(m=>m.added.filter(p=>p.part!=='2780').map(C.place).flatMap(I.cells).map(c=>c.box.min.map((v,i)=>(v+c.box.max[i])/2))).map(p=>p.map(n=>Math.round(n*4)/4));
 const dedup=[...new Map(points.map(p=>[p.join(','),p])).values()],stations=[];
 while(dedup.length&&stations.length<policy.maxStations){const rank=p=>stations.length?Math.min(...stations.map(s=>Math.hypot(...p.map((v,i)=>v-s[i])))):Math.abs(p[2])+p[1];dedup.sort((a,b)=>rank(b)-rank(a)||a.join(',').localeCompare(b.join(',')));stations.push(dedup.shift());}
 if(!stations.length)throw Error('No actual removed footprint.');
 return {roots,removed:removed.map(m=>m.id),retained,freed,stations,sourceCoreHash:hash(core(report)),footprintHash:hash({stations,freed}),avoid:new Set(removed.map(m=>geom(m.added)))};
}
function witness(modules,cut){
 return modules.map(m=>{const cells=m.added.filter(p=>p.part!=='2780').map(C.place).flatMap(I.cells);return {moduleId:m.id,matchedStations:cut.stations.map((s,i)=>({s,i})).filter(({s})=>cells.some(c=>distance(s,c.box)<=policy.witnessRadius)).map(x=>x.i),reusedSeats:m.expected.map(e=>e.host+':'+e.hostPort).filter(id=>cut.freed.includes(id)).sort()};});
}
function visualMetric(visual,arch,continuity){return {actual:visual.summary,nominal:visual.nominalSummary,features:{actual:visual.features,nominal:visual.nominalFeatures},arch:arch.assess(visual),continuity:continuity.assess(visual)};}
function repair(reference,plan,ctx,parent,guide,canUse,{projected=false}={}){
 const searchPolicy=projected?projectedPolicy:policy;
 const beforeAudit=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify),before=Rigid.analyse(parent.placements),prepared=F.unpack(reference),arch=Arch.prepare(prepared,plan),continuity=Continuity.prepare(prepared,plan),baselineVisual=guide.assess(parent.placements),baseline=visualMetric(baselineVisual,arch,continuity),stats={schema,searchBasis:projected?'fixed-cut-lost-pixel-projection':'lost-native-cell-footprint',cutTrials:[],atlasPoses:0,proposals:0,screenRejected:0,cleared:0,sourceTrials:0,accessAudits:0,fullAudits:0,steps:[],physicalFitCertified:false};
 if(!parent.placements.every(p=>canUse(p.part))||!before.staticValid||!before.nativeMapped||beforeAudit.review.outsideHullVoxels!==0||Body.hullScore(beforeAudit.review)!==parent.hullScore||guide.geometryMode!=='source-triangle-union-v1'||guide.designHash!==hash(parent)||guide.referenceHash!==hash(reference)||JSON.stringify(baselineVisual.summary)!==JSON.stringify(guide.summary)||JSON.stringify(baselineVisual.nominalSummary)!==JSON.stringify(guide.nominalSummary)||JSON.stringify(baselineVisual.features)!==JSON.stringify(guide.featureSummary)||JSON.stringify(baselineVisual.nominalFeatures)!==JSON.stringify(guide.nominalFeatureSummary))throw Error('Invalid access repair incumbent.');
 if(!before.stats.residualParts)return {designs:[],stats:{...stats,reason:'No unresolved nominal placements to redesign.'},policy:searchPolicy,physicalFitCertified:false};
 const oldCore=new Set(core(before)),original=new Set(parent.bodyModules.map(m=>m.id)),parentGeom=geom(parent.placements),seen=new Set(),finalists=[];
 const candidates=parent.bodyModules.map(m=>{const ids=Body.descendantClosure(beforeAudit.dependencies,m.id),count=parent.bodyModules.filter(q=>ids.includes(q.id)).flatMap(q=>q.added).filter(p=>oldCore.has(p.id)).length;return {id:m.id,count,ids};}).filter(q=>q.count>0&&q.ids.length<=policy.maxCutModules).sort((a,b)=>b.count-a.count||a.ids.length-b.ids.length||a.id.localeCompare(b.id)).slice(0,searchPolicy.maxCutTrials);
 function audit(modules,cut,predicted=null){
   const placements=[...ctx.base.placements,...modules.flatMap(m=>m.added)];if(modules.length>policy.maxModules||placements.length>parent.placements.length+policy.maxExtraParts||stats.accessAudits>=searchPolicy.maxAccessAudits||!placements.every(p=>canUse(p.part)))return null;
   const a=ctx.verify(placements);stats.fullAudits++;if(!a.ok)return null;
   const b=Body.verifyMounted(ctx.target,ctx.base,{placements,modules},()=>a);if(b.review.outsideHullVoxels!==0)return null;
   const visual=guide.assess(b.placements);
   if(predicted&&['summary','nominalSummary','features','nominalFeatures'].some(k=>JSON.stringify(visual[k])!==JSON.stringify(predicted[k])))throw Error('Access repair incremental/full raster parity failed.');
   const metrics=visualMetric(visual,arch,continuity),quality=visualDecision(baseline,metrics),report=Rigid.analyse(b.placements);stats.accessAudits++;
   const fresh=modules.slice(cut.retained.length),access=accessDecision(parent.placements,b.placements,before,report,fresh.flatMap(m=>m.added.map(p=>p.id))),hullScore=Body.hullScore(b.review),w=witness(fresh,cut),key=geom(b.placements);
   return {modules,cut,placements:b.placements,audit:a,placed:b.placements.map(C.place),visual,metrics,quality,report,access,hullScore,w,key};
 }
 function consider(q){
   if(!q||!q.access.ok||!q.quality.ok||q.hullScore+policy.maxHullLoss+1e-7<parent.hullScore||q.key===parentGeom||seen.has(q.key)||q.w.some(w=>!w.matchedStations.length&&!w.reusedSeats.length))return;
   const retained=q.cut.retained,fresh=q.modules.slice(retained.length);if(JSON.stringify(q.modules.slice(0,retained.length))!==JSON.stringify(retained)||fresh.some(m=>original.has(m.id)))throw Error('Access repair altered retained dependencies.');
   seen.add(q.key);finalists.push(q);
 }
 const seeds=[];
 for(const c of candidates){
  const cut=cutEvidence(parent,ctx,[c.id],before),q=audit(cut.retained,cut);if(!q)continue;
  stats.cutTrials.push({root:c.id,removed:cut.removed,access:q.access,visualDeficit:q.quality.deficit,visualReason:q.quality.reason,visualExceeded:q.quality.rows?.filter(r=>r.excess>0)??[],arch:q.quality.arch?.ok??false,continuity:q.quality.continuity?.ok??false,hullLoss:round(parent.hullScore-q.hullScore)});consider(q);seeds.push(q);
 }
 const rank=(a,b)=>a.report.stats.residualParts-b.report.stats.residualParts||a.quality.deficit-b.quality.deficit||b.visual.summary.weightedIoUPercent-a.visual.summary.weightedIoUPercent||a.key.localeCompare(b.key),visualRank=(a,b)=>a.quality.deficit-b.quality.deficit||b.visual.summary.weightedIoUPercent-a.visual.summary.weightedIoUPercent||a.key.localeCompare(b.key);
 const lanes=[...new Set([seeds.slice().sort(rank)[0],seeds.slice().sort(visualRank)[0],...seeds.slice().sort(rank)].filter(Boolean))].slice(0,searchPolicy.maxSeeds);
 for(const [seedIndex,seed] of lanes.entries()){
   let beam=[seed];
   for(let step=0;step<searchPolicy.steps&&beam.length&&stats.accessAudits<searchPolicy.maxAccessAudits;step++){
    const next=[];
    for(const [j,current] of beam.entries()){
     if(stats.accessAudits>=searchPolicy.maxAccessAudits)break;
     if(!current.quality.valid||current.modules.length>=policy.maxModules)continue;
     const projection=projected?Projection.prepare(prepared,baselineVisual,current.visual,current.quality,parent.ground):null,
       atlas=Body.accessReplacementAtlas(ctx.target,ctx.reserved,current.placed,current.audit.validation,current.cut.stations,new Set(current.cut.freed),current.cut.avoid,canUse,stats,(projected?'body-access-pixel-':'body-access-')+seedIndex+'-'+step+'-'+j,projection),diverse=new Map();
     if(projection?.active){(stats.projectionWindows??=[]).push({seed:seedIndex,step:step+1,state:j,...projection.report});}
     for(const q of atlas){const k=q.m.partId+'|'+q.m.kind+'|'+q.axis;if(!diverse.has(k))diverse.set(k,q);}
     const short=[];for(const q of [...(projected?atlas.slice(0,20):[]),...diverse.values(),...atlas])if(!short.includes(q)&&short.length<searchPolicy.sourceTrials&&current.placements.length+q.m.added.length<=parent.placements.length+policy.maxExtraParts)short.push(q);
     const trials=short.map(q=>{const visual=guide.addition(current.visual,q.m.added);stats.sourceTrials++;const quality=visualDecision(baseline,visualMetric(visual,arch,continuity));return {...q,visual,quality,recovery:projection?.active&&quality.valid?projection.measure(visual):null};}).filter(q=>q.quality.valid).sort(visualRank),chosen=[],
       recoveryOrder=projected?trials.slice().sort((a,b)=>(b.recovery?.score??0)-(a.recovery?.score??0)||visualRank(a,b)):[];
     for(const q of [trials[0],recoveryOrder[0],trials.find(q=>q.reuse>0),trials.find(q=>q.m.kind!=='bridge'),...trials])if(q&&!chosen.includes(q)&&chosen.length<searchPolicy.auditsPerState)chosen.push(q);
     for(const q of chosen){const b=audit([...current.modules,q.m],current.cut,q.visual);if(!b)continue;if(projected&&q.recovery)b.projectedRecovery={manifestHash:projection.report.manifestHash,...q.recovery};consider(b);next.push(b);}
    }
    beam=[...new Set([next.slice().sort(rank)[0],next.slice().sort(visualRank)[0],...next.slice().sort(rank)].filter(Boolean))].slice(0,searchPolicy.width);
    stats.steps.push({seed:seedIndex,step:step+1,audited:next.length,survivors:beam.map(q=>({residual:q.report.stats.residualParts,deficit:q.quality.deficit,reason:q.quality.reason,score:q.visual.summary.weightedIoUPercent,hullLoss:round(parent.hullScore-q.hullScore),parts:q.placements.length,...(q.projectedRecovery?{projectedRecovery:q.projectedRecovery}:{})}))});
   }
 }
 const sorted=finalists.sort((a,b)=>rank(a,b)||b.placements.length-a.placements.length),picked=[],geometry=new Set();
 for(const q of sorted){if(geometry.has(q.key))continue;geometry.add(q.key);picked.push(q);if(picked.length>=searchPolicy.maxDesigns)break;}
 stats.gateReady=finalists.length;stats.sourceRasterCache=guide.cacheStats();if(!picked.length)stats.reason='No dependency-closed simplified or rebuilt candidate passed the access improvement and visual preservation gates.';
 return {designs:picked.map((q,i)=>{const fresh=q.modules.slice(q.cut.retained.length);return {id:parent.familyId+(projected?'-access-projection-':'-access-')+i,familyId:parent.familyId,parentId:parent.id,revisionKind:'portfolio-access-repair',frontEnd:parent.frontEnd,ground:parent.ground,placements:q.placements,bodyModules:q.modules,moduleCount:q.modules.length,bodyPartIds:[...new Set(q.modules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort(),removedModules:q.cut.removed,replacementModules:fresh.map(m=>m.id),hullScore:q.hullScore,accessRepair:{roots:q.cut.roots,sourceCoreHash:q.cut.sourceCoreHash,footprintHash:q.cut.footprintHash,witness:q.w,mode:fresh.length?'rebuilt':'simplified',access:q.access},predictedIoUPercent:q.visual.summary.weightedIoUPercent,predictedNominalIoUPercent:q.visual.nominalSummary.weightedIoUPercent,physicalFitCertified:false};}),stats,policy:searchPolicy,physicalFitCertified:false};
}
function choose(reference,ctx,parent,parentEvidence,designs,results,beforeMeasurements,measurements){
 const ids=designs.map(d=>d.id),evidence=(d,e)=>e?.id===d.id&&e.designHash===hash(d)&&e.referenceHash===hash(reference)&&e.geometryBasis==='leocad-worker-verified'&&typeof e.objHash==='string'&&!!e.objHash&&e.parts===d.placements.length&&d.physicalFitCertified===false;
 if(!evidence(parent,parentEvidence)||results.length!==ids.length||measurements.length!==ids.length||new Set(ids).size!==ids.length||new Set(results.map(e=>e.id)).size!==ids.length||new Set(measurements.map(e=>e.id)).size!==ids.length||beforeMeasurements.id!==parent.id||beforeMeasurements.objHash!==parentEvidence.objHash||beforeMeasurements.basis!=='verified-leocad-fixed-arch-continuity')throw Error('Mismatch in independent access repair evidence.');
 const audited=Body.verifyMounted(ctx.target,ctx.base,{placements:parent.placements,modules:parent.bodyModules},ctx.verify);if(audited.review.outsideHullVoxels!==0||Body.hullScore(audited.review)!==parent.hullScore)throw Error('Independent access incumbent hull changed.');
 const before=Rigid.analyse(parent.placements),originalIds=new Set(parent.bodyModules.map(m=>m.id)),baseline={actual:parentEvidence.actual,nominal:parentEvidence.nominal,features:parentEvidence.features,arch:beforeMeasurements.arch,continuity:beforeMeasurements.continuity},candidates=designs.map(d=>{
  const ev=results.find(e=>e.id===d.id),m=measurements.find(q=>q.id===d.id);
  if(!evidence(d,ev)||!m||m.basis!=='verified-leocad-fixed-arch-continuity'||m.objHash!==ev.objHash||d.parentId!==parent.id||d.familyId!==parent.familyId||d.frontEnd!==parent.frontEnd||d.ground!==parent.ground||d.revisionKind!=='portfolio-access-repair'||!Array.isArray(d.bodyModules)||!d.accessRepair||d.bodyModules.length!==d.moduleCount||d.moduleCount>policy.maxModules||d.placements.length>parent.placements.length+policy.maxExtraParts)throw Error('Invalid independently rendered access candidate.');
  const cut=cutEvidence(parent,ctx,d.accessRepair.roots,before),fresh=d.bodyModules.slice(cut.retained.length),w=witness(fresh,cut);
  if(JSON.stringify(cut.removed)!==JSON.stringify(d.removedModules)||JSON.stringify(cut.retained)!==JSON.stringify(d.bodyModules.slice(0,cut.retained.length))||JSON.stringify(fresh.map(m=>m.id))!==JSON.stringify(d.replacementModules)||fresh.some(m=>originalIds.has(m.id))||JSON.stringify(d.placements)!==JSON.stringify([...ctx.base.placements,...d.bodyModules.flatMap(m=>m.added)])||d.accessRepair.sourceCoreHash!==cut.sourceCoreHash||d.accessRepair.footprintHash!==cut.footprintHash||JSON.stringify(d.accessRepair.witness)!==JSON.stringify(w)||w.some(q=>!q.matchedStations.length&&!q.reusedSeats.length)||fresh.some(m=>cut.avoid.has(geom(m.added)))||d.accessRepair.mode!==(fresh.length?'rebuilt':'simplified')||JSON.stringify(d.bodyPartIds)!==JSON.stringify([...new Set(d.bodyModules.flatMap(m=>m.mirrorPartId?[m.partId,m.mirrorPartId]:[m.partId]))].sort()))throw Error('Access repair dependency, footprint or native inventory changed.');
  const mounted=Body.verifyMounted(ctx.target,ctx.base,{placements:d.placements,modules:d.bodyModules},ctx.verify),hullScore=Body.hullScore(mounted.review);
  if(mounted.review.outsideHullVoxels!==0||hullScore!==d.hullScore)throw Error('Access repair independent hull audit changed.');
  const report=Rigid.analyse(d.placements),access=accessDecision(parent.placements,d.placements,before,report,fresh.flatMap(m=>m.added.map(p=>p.id)));
  if(JSON.stringify(access)!==JSON.stringify(d.accessRepair.access))throw Error('Access reduction evidence changed.');
  const visual=visualDecision(baseline,{actual:ev.actual,nominal:ev.nominal,features:ev.features,arch:m.arch,continuity:m.continuity}),ok=access.ok&&visual.ok&&hullScore+policy.maxHullLoss+1e-7>=parent.hullScore;
  return {id:d.id,score:ev.actual.weightedIoUPercent,nominalScore:ev.nominal.weightedIoUPercent,objHash:ev.objHash,designHash:ev.designHash,access,visual,mode:d.accessRepair.mode,hullLoss:round(parent.hullScore-hullScore),report,status:ok?'external-cad-access-improved-revision':'withheld',reason:ok?null:access.reason||visual.reason||'Estimated hull loss exceeded budget.',physicalFitCertified:false};
 }),winner=candidates.filter(c=>c.status==='external-cad-access-improved-revision').sort((a,b)=>a.access.afterResidual-b.access.afterResidual||b.score-a.score||a.id.localeCompare(b.id))[0];
 return {schema:'technic-cad-access-repair-choice-v1',basis:'verified-leocad-fixed-visual-preservation-and-recomputed-rigid-access',parentId:parent.id,preferredId:winner?.id??parent.id,improved:!!winner,initialScore:parentEvidence.actual.weightedIoUPercent,score:winner?.score??parentEvidence.actual.weightedIoUPercent,before,candidates,selectedReport:winner?.report??before,physicalFitCertified:false};
}
module.exports={schema,policy,projectedPolicy,scope,visualDecision,accessDecision,cutEvidence,witness,repair,choose};
