/* Specific four-photo recovery for an observed five-part end-rail access interlock.
 * Keep both structural rails and all other geometry; replace only the obstructing
 * end crossbar and its four native pin joints with independently rooted relays.
 * Source-rank only the assigned uploaded photographs. No physical certification. */
(function(root,f){const node=typeof module==='object'&&module.exports,api=f(...(node?["connections","cad-bridge","car-nine-view-evaluation","car-exact-source-evaluator","car-fascia-visibility","car-fascia-replacement","car-accuracy","car-shape-review","car-exterior-skin","car-nominal-support-paths","car-candidate-access","car-access-sha256","car-one-photo-front-relay","car-large-body-refinement","cad-frame-replacement-clash","cad-native-raster","car-fixed-view-visuals"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFasciaVisibility,root.TechnicFasciaReplacement,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicCarExteriorSkin,root.TechnicNominalSupportPaths,root.TechnicCandidateAccess,root.TechnicAccessSHA256,root.TechnicOnePhotoFrontRelay,root.TechnicLargeBodyRefinement,root.TechnicFrameReplacementClash,root.TechnicCADNativeRaster,root.TechnicFixedViewVisuals]));if(node)module.exports=api;else root.TechnicFourPhotoEndRelay=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,N,Exact,FV,FR,Accuracy,Shape,Skin,Support,Access,H,Relay,Large,Clash,R,V){'use strict';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),key=p=>p.map(x=>Math.round(x*1e6)).join('/'),flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false,releaseEligible:false},views=['front','left','rear','overhead'],unique=a=>new Set(a).size===a.length;
const fourRows=rows=>Array.isArray(rows)&&rows.length===4&&unique(rows.map(r=>r.id))&&views.every(id=>rows.some(r=>r.id===id));
const gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0;
function ensure(ok,m){if(!ok)throw Error('Four-photo end rail recovery withheld: '+m);}
function eligible(job,p){return !!p?.bodyFirstStudy&&p.mount?.status==='nominal-mounted'&&p.placements.length<=650&&Accuracy.preservesSeed(job.base,p)&&['side','front','oppositeEnd','top'].every(k=>job.source[k]?.basis==='uploaded-photo'&&job.source[k].profile?.foregroundRuns&&!job.source[k].profile?.outlineEvidence?.method?.startsWith('user-traced'));}
function identify(job,p,end,blocked){
 const prior=C.validateAssembly(p.placements),by=new Map(p.placements.map(q=>[q.id,q])),role=p.endBodywork?.roles?.find(r=>r.role===end&&r.supportedByCrossbar===true),face=role&&by.get(role.partId),baseIds=new Set(job.base.placements.map(q=>q.id));if(!prior.ok||!face||!B.audit(p.placements).complete||!B.verifyRoundTrip(p.placements).unchanged)return null;
 const faceMates=prior.mates.filter(m=>m.host===face.id);if(faceMates.length!==2||faceMates.some(m=>m.type!=='pin-joint'||by.get(m.shaft)?.part!=='2780'))return null;
 const other=faceMates.map(m=>prior.mates.filter(q=>q.shaft===m.shaft&&q.host!==face.id));if(other.some(a=>a.length!==1)||other[0][0].host!==other[1][0].host)return null;
 const bar=by.get(other[0][0].host);if(!bar||C.place(bar).def.kind!=='beam'||!p.endBodywork.partIds.includes(bar.id))return null;
 const supportMates=prior.mates.filter(m=>m.host===bar.id);if(supportMates.length!==4||supportMates.some(m=>m.type!=='pin-joint'||by.get(m.shaft)?.part!=='2780'))return null;
 const pins=supportMates.map(m=>m.shaft),removed=new Set([bar.id,...pins]);if(removed.size!==5||[...removed].some(id=>baseIds.has(id)||!p.endBodywork.partIds.includes(id))||pins.some(id=>prior.mates.filter(m=>m.shaft===id).length!==2)||prior.mates.some(m=>removed.has(m.host)&&!removed.has(m.shaft)))return null;
 // The frozen obstruction is the support bar, its two external support
 // pins and both retained longitudinal rails. The fascia pins themselves
 // were already removable. Repair precisely that interlock, keeping the
 // rail placements and every retained mate intact.
 const fasciaPins=new Set(faceMates.map(m=>m.shaft)),supportPins=pins.filter(id=>!fasciaPins.has(id)),railMates=supportPins.map(id=>prior.mates.find(m=>m.shaft===id&&m.host!==bar.id)),railIds=railMates.map(m=>m?.host);
 if(supportPins.length!==2||railIds.some(id=>!id||removed.has(id)||id===face.id||baseIds.has(id)||!by.has(id))||new Set(railIds).size!==2)return null;
 if(!railIds.every(id=>C.place(by.get(id)).def.kind==='frame'||C.place(by.get(id)).def.kind==='beam'))return null;
 const expected=new Set([bar.id,...supportPins,...railIds]);
 if(expected.size!==5||blocked.size!==expected.size||[...blocked].some(id=>!expected.has(id)))return null;
 const retained=p.placements.filter(q=>!removed.has(q.id)),oldMates=prior.mates.filter(m=>!removed.has(m.host)&&!removed.has(m.shaft)),used=new Set(oldMates.map(m=>m.host+':'+m.port)),solid=retained.map(C.place).flatMap(q=>q.cells),free=new Map();
 for(const q of retained.map(C.place))for(const t of q.ports)if(t.type==='round'&&t.depth===1&&!used.has(t.id)&&q.id!==face.id){const k=key(t.center)+'|'+t.axis.findIndex(v=>Math.abs(v)===1),l=free.get(k)??[];l.push(t);free.set(k,l);}
 return {end,face:C.place(face),bar:bar.id,p,prior,removed,retained,oldMates,solid,free};
}
function build(ctx,o,route){
 const {p,face,removed,retained,oldMates,end}=ctx,rows=retained.concat(o.added);let v;try{v=C.validateAssembly(rows);}catch(e){if(String(e?.message).startsWith('Invalid position ('))return null;throw e;}const mates=new Set(v.mates.map(JSON.stringify)),oldIds=new Set(retained.map(q=>q.id)),ids=new Set(o.added.map(q=>q.id));
 if(rows.length>C.MAX||ids.size!==o.added.length||[...ids].some(x=>oldIds.has(x))||!v.ok||v.components.length!==1||!oldMates.every(m=>mates.has(JSON.stringify(m)))||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)return null;
 const newMates=v.mates.filter(m=>ids.has(m.shaft)||ids.has(m.host)),faceMates=newMates.filter(m=>m.host===face.id),realRoots=newMates.filter(m=>oldIds.has(m.host)&&m.host!==face.id).map(m=>m.host+':'+m.port).sort();
 if(!same(realRoots,[...o.roots].sort())||!same(faceMates.map(m=>m.host+':'+m.port).sort(),[...o.facePorts].sort())||realRoots.length!==4||new Set(realRoots).size!==4||faceMates.length!==2||!o.added.filter(q=>q.part==='2780').every(q=>newMates.filter(m=>m.shaft===q.id).length===2)||newMates.some(m=>m.type!=='pin-joint'||!ids.has(m.shaft)))return null;
 const body=structuredClone(p.endBodywork);body.partIds=body.partIds.filter(id=>!removed.has(id)).concat(o.added.map(q=>q.id));for(const id of removed)delete body.appearance[id];for(const q of o.added)body.appearance[q.id]=q.part==='2780'?'pin':'support';body.addedParts=body.partIds.length;for(const t of body.roles)if(t.role===end){t.supportedByCrossbar=false;t.supportedByStationaryRelays=true;t.anchorZs=o.facePorts.map(id=>face.ports.find(q=>q.id===id).center[2]);t.addedParts+=o.added.length-removed.size;}
 return {...p,endBodywork:body,placements:rows,validation:v,bom:C.billOfMaterials(rows),researchEndLocalRelay:{end,route,removed:[...removed],added:o.added.map(q=>q.id),roots:o.roots,facePorts:o.facePorts,...flags},...flags};
}

function encode(a){return typeof Buffer!=='undefined'?Buffer.from(a).toString('base64'):btoa(String.fromCharCode(...a));}
function reference(prep){
 const {target,frames,registered,refs}=prep;return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};
}
function unpack(rows,prep){ensure(Array.isArray(rows)&&rows.length===9&&rows.every((r,i)=>r.id===prep.frames[i].pose.id&&typeof r.clipped==='boolean'),'fixed source views missing or reordered.');return rows.map(r=>({id:r.id,clipped:r.clipped,mask:V.unpackMask(r.bits)}));}
function scores(prep,models,occupancy,scope){
 const rows=[];for(const [i,f] of prep.frames.entries()){if(f.pose.oblique)continue;const q=occupancy?prep.foregroundRegistered[i]:prep.registered[i],m=models[i];if(!q)continue;if(q.clipped||!q.mask.some(Boolean)||m.clipped)throw Error('Four scoreable fixed raw/nominal views required.');let t=0,n=0,o=0;for(let j=0;j<q.mask.length;j++){t+=q.mask[j]?1:0;n+=m.mask[j]?1:0;o+=q.mask[j]&&m.mask[j]?1:0;}rows.push({id:f.pose.id,basis:prep.refs[i].basis,advisory:false,referencePixels:t,modelPixels:n,overlapPixels:o,iouPercent:Math.round(10000*(100*o/(t+n-o)))/10000});}
 ensure(fourRows(rows)&&rows.every(v=>v.basis==='uploaded-photo'),'source set is not four actual uploaded views.');return {views:rows,scope,physicalFitCertified:false};
}


const noClash=o=>o?.eligible===true&&o.physicalFitCertified===false&&o.sourceContinuousMotionAccepted===false&&o.wholeAssemblyMouldFitAccepted===false&&Array.isArray(o.nonMatingPositiveSurfaceIntersections)&&!o.nonMatingPositiveSurfaceIntersections.length;
function scoreMasks(prep,from,to,reported){const a=unpack(from,prep),b=unpack(to,prep);ensure(!b.some(x=>x.clipped),'source clipped.');const before=scores(prep,a,false,reported.scope),after=scores(prep,b,false,reported.scope);before.foreground=scores(prep,a,true,reported.foreground.scope);after.foreground=scores(prep,b,true,reported.foreground.scope);const exact=N.compareSourceScores(before,after);ensure(gated(exact)&&same(exact,reported),'original four-photo source scores changed.');}
function chapters(a,p){if(!Relay.complete(a,p)||a.physicalFitCertified!==false||a.independentCADAccepted!==false)return false;const parsed=B.parseLdr(a.chaptersLdr),flat=a.report.chapters.flat(),records=B.exportModel(p.placements).records,by=new Map(records.map(z=>[z.id,z]));return flat.length===p.placements.length&&unique(flat)&&a.report.chapters.every(c=>c.length>0&&c.length<=24)&&parsed.steps===a.report.chapters.length&&same(parsed.records.map(z=>z.id),flat)&&parsed.records.every(z=>{const t=by.get(z.id);return t&&z.modelId===t.modelId&&z.colour===t.colour&&same(z.position,t.position)&&same(z.matrix,t.matrix);});}
function prefix(p,c,base){let n=0;while(n<Math.min(p.placements.length,c.placements.length)&&same(p.placements[n],c.placements[n]))n++;while(n>=base.placements.length&&!C.validateAssembly(p.placements.slice(0,n)).ok)n--;return n;}
async function run(job,mesh,initial,progress=()=>{}){
 const start=job.incumbent;if(!eligible(job,start)||initial?.report?.stats?.residualParts!==5||initial.report.status!=='nominal-rigid-sequence-incomplete'||initial.placementHash!==hash(start.placements)||!same(initial.placements,start.placements))return null;
 const prep=N.prepare(job.target,job.source),ground=start.mount.groundPlaneStuds,exact=Exact.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),roles=FV.create(start,prep,mesh,{protectEstimated:true}),viewRoles=FR.create(start,prep,mesh),clash=Clash.create(mesh),roots=job.base.placements.map(p=>p.id),graph=Support.graph(start.placements,roots),regions=Shape.regionalReview(start).regions,blocked=new Set(initial.report.blockedCore.flatMap(g=>g.partIds)),diagnostics=[],raster=R.createRasters(prep,mesh,ground);
 const protectedGeometry=c=>nominal.compare(start,c).eligible&&viewRoles.compare(c).eligible&&roles.compare(c).eligible&&Accuracy.protectExterior(start,c,Skin)&&Shape.preservesRegions(regions,Shape.regionalReview(c).regions)&&same(start.mount,c.mount)&&same(start.featureCues,c.featureCues);
 for(const end of ['front','rear']){
  const ctx=identify(job,start,end,blocked);if(!ctx)continue;
  const targets=graph.targets.filter(id=>!ctx.removed.has(id)),g0=Support.graph(start.placements,roots,targets);
  for(const route of ['broad','stack']){
   const options=Relay.options(ctx,route);diagnostics.push({end,route,options:options.length});progress('Checking '+options.length+' '+end+' independently rooted stationary support alternatives…');
   for(const o of options){
    const repaired=build(ctx,o,route);if(!repaired)continue;
    const repairSource=exact.compare(start,repaired);if(!gated(repairSource)||!protectedGeometry(repaired))continue;
    const repairSupport=Support.compare(g0,Support.graph(repaired.placements,roots,targets)),repairClash=clash.screen(repaired.placements,o.added.map(q=>q.id));if(!repairSupport.nonRegression||!repairClash.eligible)continue;
    const repairAccess=await Access.review({id:'four-photo-end-rail-'+end+'-'+hash(repaired.placements).slice(0,12),placements:repaired.placements},progress);if(!Relay.complete(repairAccess,repaired))continue;
    let final=repaired,access=repairAccess;
    // The repaired structure may now support the usual larger-body pipeline.
    // Evaluate every original retained role and exact source again before
    // accepting any append-only continuation.
    let large=null;try{large=await Large.run({...job,incumbent:repaired},mesh,progress);}catch(e){diagnostics.push({end,route,stage:'native-body-withheld',reason:String(e?.message||'candidate rejected')});progress('Larger continuation withheld; retaining only the separately checked relay if eligible.');}
    if(large?.candidate&&Relay.complete(large.access,large.candidate)&&same(large.candidate.placements.slice(0,repaired.placements.length),repaired.placements)&&gated(exact.compare(start,large.candidate))&&protectedGeometry(large.candidate)){
     const candidate=large.candidate,ids=new Set(ctx.retained.map(q=>q.id)),newIds=candidate.placements.filter(q=>!ids.has(q.id)).map(q=>q.id);
     const support=Support.compare(g0,Support.graph(candidate.placements,roots,targets)),surface=clash.screen(candidate.placements,newIds);
     if(support.nonRegression&&surface.eligible){final=candidate;access=large.access;}
    }
    const ids=new Set(ctx.retained.map(q=>q.id)),newIds=final.placements.filter(q=>!ids.has(q.id)).map(q=>q.id),sourceClash=clash.screen(final.placements,newIds),support=Support.compare(g0,Support.graph(final.placements,roots,targets)),commonPrefix=prefix(start,final,job.base);
    if(!sourceClash.eligible||!support.nonRegression||commonPrefix<job.base.placements.length)continue;
    const summary={original:start.placements.length,final:final.placements.length,recovery:true,alternatives:diagnostics,originalAccess:{status:initial.report.status,residual:initial.report.stats.residualParts},commonPrefix,selectedRoute:'exact-'+end+'-rail-relay'+(final===repaired?'':'+native-body'),exactSource:exact.compare(start,final),retainedFeatures:viewRoles.compare(final),sourceClash,access:{status:access.report.status,residual:0,chapters:access.report.chapters.length,replayed:true},nominalRegions:Shape.preservesRegions(regions,Shape.regionalReview(final).regions),nominalExterior:Accuracy.protectExterior(start,final,Skin),accepted:[{label:'exact local end-rail interlock recovery and source-checked contour continuation',parts:final.placements.length-job.base.placements.length}],support,...flags};
    const endRelayProof={schema:'technic-four-photo-end-rail-proof-v1',parentHash:hash(start.placements),baseHash:hash(job.base.placements),inputHash:hash({target:job.target,source:job.source}),end,route,originalBlocked:[...blocked],removed:[...ctx.removed],recipe:Relay.exactRecipe(o),repaired,repairAccess,repairSource,repairSupport,repairClash,repairSourceViews:V.packViews(prep.frames,raster.raster(repaired.placements)),...flags};
    return {schema:'technic-construction-recovery-v1',candidate:final,access,summary,endRelayProof,parentSourceViews:V.packViews(prep.frames,raster.raster(start.placements)),...flags};
   }
  }
 }
 return null;
}
function verify(job,r){
 const p=job.incumbent,h=r?.endRelayProof,q=r?.candidate,s=r?.summary,a=r?.access,e=r?.instructionEvidence;
 ensure(eligible(job,p)&&h?.schema==='technic-four-photo-end-rail-proof-v1'&&Object.entries(flags).every(([k,v])=>h[k]===v&&r[k]===v&&s[k]===v)&&h.parentHash===hash(p.placements)&&h.baseHash===hash(job.base.placements)&&h.inputHash===hash({target:job.target,source:job.source})&&['front','rear'].includes(h.end)&&['broad','stack'].includes(h.route)&&unique(h.originalBlocked)&&h.originalBlocked.length===5&&s.originalAccess?.residual===5,'source, selected design or obstruction identity changed.');
 const ctx=identify(job,p,h.end,new Set(h.originalBlocked));ensure(ctx&&same([...ctx.removed],h.removed),'exact local original interlock changed.');
 const o=Relay.options(ctx,h.route).find(q=>same(Relay.exactRecipe(q),h.recipe));ensure(o,'stationary relay native geometry or original root seats changed.');const repaired=build(ctx,o,h.route);ensure(repaired&&same(repaired,h.repaired)&&chapters(h.repairAccess,repaired)&&noClash(h.repairClash),'repaired exact native assembly or provisional chapter proof changed.');
 ensure(q&&same(q.placements.slice(0,repaired.placements.length),repaired.placements)&&same(q.mount,p.mount)&&same(q.featureCues,p.featureCues)&&s.final===q.placements.length&&s.commonPrefix===prefix(p,q,job.base)&&s.commonPrefix>=job.base.placements.length&&noClash(s.sourceClash)&&chapters(a,q),'final retained repair, seed or chapter geometry changed.');
 const before=C.validateAssembly(repaired.placements),after=C.validateAssembly(q.placements),mates=new Set(after.mates.map(JSON.stringify));ensure(after.ok&&after.components.length===1&&before.mates.every(m=>mates.has(JSON.stringify(m)))&&B.audit(q.placements).complete&&B.verifyRoundTrip(q.placements).unchanged,'final retained native connections changed.');
 const roots=job.base.placements.map(q=>q.id),targets=Support.graph(p.placements,roots).targets.filter(id=>!ctx.removed.has(id)),g0=Support.graph(p.placements,roots,targets),repairSupport=Support.compare(g0,Support.graph(repaired.placements,roots,targets)),support=Support.compare(g0,Support.graph(q.placements,roots,targets)),prep=N.prepare(job.target,job.source),nominal=N.sourceEvaluator(prep),regions=Shape.regionalReview(p).regions;
 ensure(repairSupport.nonRegression&&same(repairSupport,h.repairSupport)&&support.nonRegression&&same(support,s.support)&&[repaired,q].every(c=>nominal.compare(p,c).eligible&&Shape.preservesRegions(regions,Shape.regionalReview(c).regions)&&Accuracy.protectExterior(p,c,Skin)),'original retained structural support or nominal regions changed.');
 ensure(e?.candidateId===a.candidateId&&e.placementHash===a.placementHash&&same(e.reference,reference(prep))&&e.physicalFitCertified===false&&e.independentCADAccepted===false,'instruction camera and geometry identity changed.');
 scoreMasks(prep,r.parentSourceViews,h.repairSourceViews,h.repairSource);scoreMasks(prep,r.parentSourceViews,e.visuals.source,s.exactSource);
 return true;
}
return Object.freeze({run,verify,identify,build,eligible});
});
