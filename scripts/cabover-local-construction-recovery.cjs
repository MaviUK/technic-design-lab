'use strict';
// Local repair research on the frozen original four-photo cab-over model.
// Only an exact blocked end-crossbar topology is eligible for this route.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Assets=require('../car-browser-native-assets'),Exact=require('../car-exact-source-evaluator'),FV=require('../car-fascia-visibility'),FR=require('../car-fascia-replacement'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Shape=require('../car-shape-review'),Skin=require('../car-exterior-skin'),Support=require('../car-nominal-support-paths'),Access=require('../car-candidate-access'),H=require('../car-access-sha256'),I=require('../car-direct-instruction-evidence'),Front=require('../car-finished-front-steering-contract'),Relay=require('../car-one-photo-front-relay'),Recovery=require('../car-construction-recovery'),Large=require('../car-large-body-refinement'),Clash=require('../cad-frame-replacement-clash');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),key=p=>p.map(x=>Math.round(x*1e6)).join('/'),flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false,releaseEligible:false};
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
function compactRecovery(r){return {reason:r.summary?.reason,originalAccess:r.summary?.originalAccess,alternatives:r.summary?.alternatives?.map(q=>({route:q.route,parts:q.parts,reason:q.reason,commonPrefix:q.commonPrefix,source:q.exactSource?.views,foreground:q.exactSource?.foreground?.views,roles:q.retainedFeatures?.eligible,clash:q.sourceClash?.eligible,nominalRegions:q.nominalRegions,nominalExterior:q.nominalExterior,access:q.access}))};}
(async()=>{
 const [jobFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),start=job.incumbent,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));fs.mkdirSync(out,{recursive:true});
 A(start.placements.length===500&&Accuracy.preservesSeed(job.base,start)&&['side','front','oppositeEnd','top'].every(k=>job.source[k]?.basis==='uploaded-photo'&&job.source[k].profile?.foregroundRuns));
 const prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,start.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),viewRoles=FR.create(start,prep,mesh),roles=FV.create(start,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),roots=job.base.placements.map(p=>p.id),graph=Support.graph(start.placements,roots),regions=Shape.regionalReview(start).regions,prior=C.validateAssembly(start.placements),by=new Map(start.placements.map(p=>[p.id,p]));
 const access=await Access.review({id:'cabover-original-frozen',placements:start.placements},console.log);
 A(access.report.status==='nominal-rigid-sequence-incomplete'&&access.report.stats.residualParts>0,'Frozen original must have unresolved nominal parts');
 fs.writeFileSync(P.join(out,'original-access.json'),JSON.stringify(access));fs.writeFileSync(P.join(out,'parent.json'),JSON.stringify({candidate:start,access}));
 const blocked=new Set(access.report.blockedCore.flatMap(g=>g.partIds)),blockedDetails=access.report.blockedCore.map(g=>({groupId:g.groupId,parts:g.partIds.map(id=>({id,placement:by.get(id),base:roots.includes(id),mates:prior.mates.filter(m=>m.host===id||m.shaft===id),role:start.endBodywork?.appearance?.[id]??start.exteriorSkin?.appearance?.[id]??null})),paths:g.paths.map(q=>({direction:q.direction,blockers:q.blockers.map(b=>({groupId:b.groupId,reason:b.reason,parts:b.parts}))}))}));
 const report={schema:'technic-frozen-four-photo-cabover-recovery-v1',sourceHash:hash({target:job.target,source:job.source}),parentHash:hash(start.placements),starting:start.placements.length,originalResidual:access.report.stats.residualParts,blocked:blockedDetails,source:exact.score(start),endRoles:start.endBodywork?.roles??[],attempts:[],...flags};
 const save=()=>fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));
 save();console.log('CABOVER_BLOCKED_CORE '+JSON.stringify({residual:report.originalResidual,blocked:blockedDetails,endRoles:report.endRoles}));
 let selected=null;
 console.log('REAR_RAIL_INTERLOCK_REPAIR: retain both original rails; replace only the crossbar and its four pin joints.');
 for(const end of ['front','rear']){
   const ctx=identify(job,start,end,blocked);if(!ctx){report.attempts.push({end,reason:'No exact five-part rear-rail interlock matching the independently measured blocked core'});continue;}
   const targets=graph.targets.filter(id=>!ctx.removed.has(id)),g0=Support.graph(start.placements,roots,targets);
   for(const route of ['broad','stack']){
     const options=Relay.options(ctx,route),stat={end,route,candidates:options.length,nominal:0,source:0,support:0,access:0,bestResidual:report.originalResidual};report.attempts.push(stat);save();
     for(const o of options){
       const c=build(ctx,o,route);if(!c)continue;stat.nominal++;
       const source=exact.compare(start,c);if(!Front.gated(source)||!nominal.compare(start,c).eligible||!viewRoles.compare(c).eligible||!roles.compare(c).eligible||!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(regions,Shape.regionalReview(c).regions))continue;stat.source++;
       const support=Support.compare(g0,Support.graph(c.placements,roots,targets)),native=clash.screen(c.placements,o.added.map(q=>q.id));if(!support.nonRegression||!native.eligible)continue;stat.support++;
       const a=await Access.review({id:'cabover-'+end+'-'+route+'-'+hash(c.placements).slice(0,12),placements:c.placements},console.log);stat.access++;stat.bestResidual=Math.min(stat.bestResidual,a.report.stats.residualParts);
       if(!Relay.complete(a,c))continue;
       selected={candidate:c,access:a,summary:{starting:start.placements.length,ending:c.placements.length,originalResidual:report.originalResidual,source,native,support,end,route,removed:[...ctx.removed],newIds:o.added.map(q=>q.id),chapterCount:a.report.chapters.length,...flags},...flags};break;
     }
     save();if(selected)break;
   }
   if(selected)break;
 }
 if(!selected){
   const rec=await Recovery.run(job,mesh,console.log);report.legacy=compactRecovery(rec);fs.writeFileSync(P.join(out,'legacy-recovery.json'),JSON.stringify(rec));console.log('CABOVER_LEGACY_RECOVERY '+JSON.stringify(report.legacy));save();
   if(rec.candidate&&Relay.complete(rec.access,rec.candidate)&&Front.gated(exact.compare(start,rec.candidate))){selected={candidate:rec.candidate,access:rec.access,summary:{starting:start.placements.length,ending:rec.candidate.placements.length,originalResidual:report.originalResidual,source:exact.compare(start,rec.candidate),route:'legacy',chapterCount:rec.access.report.chapters.length,...flags},...flags};}
 }
 if(selected){
   const repaired=selected.candidate;let r;try{r=await Large.run({...job,incumbent:repaired},mesh,console.log);}catch(e){r={candidate:null,summary:{reason:e.message}};}report.larger={parts:r.candidate?.placements.length??null,reason:r.summary?.reason,alternatives:r.summary?.alternatives,source:r.summary?.exactSource};
   if(r.candidate&&Relay.complete(r.access,r.candidate)&&Front.gated(exact.compare(start,r.candidate))&&viewRoles.compare(r.candidate).eligible&&roles.compare(r.candidate).eligible&&Accuracy.protectExterior(start,r.candidate,Skin)&&Shape.preservesRegions(regions,Shape.regionalReview(r.candidate).regions)){
     fs.writeFileSync(P.join(out,'repair-only.json'),JSON.stringify(selected));selected={...selected,candidate:r.candidate,access:r.access,summary:{...selected.summary,repaired:repaired.placements.length,ending:r.candidate.placements.length,source:exact.compare(start,r.candidate),chapterCount:r.access.report.chapters.length},...flags};
   }
   selected.instructionEvidence=I.build(selected.candidate,selected.access,prep,mesh);report.selected=selected.summary;fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(selected));
 }else fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(report));
 save();console.log('CABOVER_LOCAL_RECOVERY '+JSON.stringify({residual:report.originalResidual,attempts:report.attempts,selected:report.selected??null,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
