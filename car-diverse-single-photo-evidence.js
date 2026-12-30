/* Verify a dense one-photo continuation independently of its search ranking.
 * Reconstruct exact native proposals, re-score the original uploaded source and
 * verify the complete nominal construction replay. Never reads held-out views.
 * Physical mould, strength, actual assembly and hidden vehicle detail remain unverified. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","cad-bridge","cad-rigid-access","car-nine-view-evaluation","car-exact-source-evaluator","car-fixed-source-gap-study","car-fascia-visibility","cad-graft-source-clash","car-wheel-mount","car-accuracy","car-shape-review","car-exterior-skin","car-nominal-support-paths","car-candidate-access","car-access-sha256","car-direct-instruction-evidence","car-provisional-single-photo-native-panels","car-direct-broad-shell","car-two-rail-shell","car-three-hole-native-portfolio","car-expanded-native-portfolio","car-bent-native-corner-carriers","car-shallow-bent-native-corner-carriers"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCadRigidAccess,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFixedSourceGap,root.TechnicFasciaVisibility,root.TechnicGraftSourceClash,root.TechnicCarMount,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicCarExteriorSkin,root.TechnicNominalSupportPaths,root.TechnicCandidateAccess,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicProvisionalSinglePhotoNativePanels,root.TechnicDirectBroadShell,root.TechnicTwoRailShell,root.TechnicThreeHoleNativePortfolio,root.TechnicExpandedNativePortfolio,root.TechnicBentNativeCornerCarriers,root.TechnicShallowBentNativeCornerCarriers]));if(local)module.exports=api;else root.TechnicDiverseSinglePhotoEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,R,N,Exact,G,FV,Clash,Mount,Accuracy,Shape,Skin,Support,Access,H,I,Select,Direct,Rail,Three,Expanded,Bent,Shallow){'use strict';
const flags={singleActualPhotoOnly:true,unobservedGeometryEstimated:true,releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const routes={direct:[Direct,{limit:120,carrierLimit:120,pairLimit:120}],rail:[Rail,{limit:120,carrierLimit:120,pairLimit:120}],three:[Three,{limit:180,carrierLimit:180}],expanded:[Expanded,{limit:120,carrierLimit:120}],bent:[Bent,{primaryLimit:250,bridgeLimit:480,groupLimit:128}],shallow:[Shallow,{primaryLimit:400,groupLimit:160}]};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),scope=o=>o&&Object.entries(flags).every(([k,v])=>o[k]===v),ensure=(ok,msg)=>{if(!ok)throw Error('Diverse one-photo candidate withheld: '+msg);};
function chapters(a,rows){
 const raw=JSON.stringify(rows),h=hash(rows),c=a?.report,flat=c?.chapters?.flat();
 if(a?.schema!==Access.schema||a.physicalFitCertified!==false||a.independentCADAccepted!==false||c?.physicalFitCertified!==false||a.placementHash!==h||c.designHash!==h||c.status!==Access.complete||c.partCount!==rows.length||c.stats.residualParts!==0||c.stats.removedParts!==rows.length||!same(a.placements,rows)||!Array.isArray(flat)||flat.length!==rows.length||new Set(flat).size!==rows.length||!c.chapters.every(x=>Array.isArray(x)&&x.length>=1&&x.length<=24)||typeof a.chaptersLdr!=='string')return false;
 const parsed=B.parseLdr(a.chaptersLdr),by=new Map(B.exportModel(rows).records.map(z=>[z.id,z]));
 return parsed.steps===c.chapters.length&&same(parsed.inventory,c.nativeInventory)&&same(parsed.records.map(z=>z.id),flat)&&parsed.records.every(z=>{const t=by.get(z.id);return t&&z.modelId===t.modelId&&z.colour===t.colour&&same(z.position,t.position)&&same(z.matrix,t.matrix);});
}
function preflight(job,parentResult,r){
 const p=parentResult?.candidate,s=r?.summary,q=r?.candidate,proof=q?.researchDiverseSinglePhotoNative,groups=s?.accepted;
 ensure(Select.validIdentity(job,p)&&job.source.side.basis==='uploaded-photo'&&job.source.side.profile.foregroundRuns&&!job.source.front?.profile&&!job.source.top?.profile&&!job.source.oppositeEnd,'exact single actual source and mounted base required.');
 ensure(scope(r)&&scope(s)&&scope(q)&&scope(proof)&&!p.researchDiverseSinglePhotoNative&&proof.parentHash===hash(p.placements)&&s.starting===p.placements.length&&s.ending===q.placements.length&&s.ending>s.starting&&s.ending<=Math.min(C.MAX,s.starting+72)&&Array.isArray(groups)&&groups.length>=1&&groups.length<=6&&same(groups,proof.groups),'scope, parent, budget or selected record changed.');
 let count=p.placements.length,rows=p.placements.slice();
 const ids=new Set(rows.map(x=>x.id));
 for(const [pass,a] of groups.entries()){
   ensure(a.pass===pass&&Object.hasOwn(routes,a.route)&&typeof a.part==='string'&&a.part.length<=64&&Array.isArray(a.added)&&a.added.length>=1&&a.added.length<=72&&a.starting===count&&a.ending===count+a.added.length&&Number.isInteger(a.deepRecovered)&&a.deepRecovered>0&&Number.isFinite(a.weightedRecovered)&&a.weightedRecovered>0&&Number.isFinite(a.gain)&&a.gain>0&&Select.gated(a.source),'invalid selected native group.');
   for(const x of a.added){ensure(x&&typeof x.id==='string'&&!ids.has(x.id),'duplicated or invalid part ID.');ids.add(x.id);rows.push(x);}count=a.ending;
 }
 ensure(count===s.ending&&same(rows,q.placements)&&s.placementHash===hash(rows)&&s.chapterCount===r.access?.report?.chapters?.length,'placement prefix, exact design fingerprint or chapter count changed.');
 ensure(chapters(parentResult.access,p.placements)&&chapters(r.access,rows),'parent or result lacks exact provisional chapter inventory and transforms.');
 ensure(r.instructionEvidence?.schema===I.schema&&r.instructionEvidence.placementHash===s.placementHash&&r.instructionEvidence.candidateId===r.access.candidateId&&r.instructionEvidence.physicalFitCertified===false&&r.instructionEvidence.independentCADAccepted===false,'construction evidence identity or scope changed.');
 return p;
}
function preservesSide(exact,a,b){
 const s=exact.compare(a,b),r=exact.score(a),q=exact.score(b),ex=v=>v.modelPixels-v.overlapPixels;
 return Select.gated(s)&&Select.gain(s)>0&&r.views.length===1&&r.foreground.views.length===1&&q.views.length===1&&q.foreground.views.length===1&&r.views[0].id==='left'&&q.views[0].id==='left'&&ex(q.views[0])<=ex(r.views[0])&&ex(q.foreground.views[0])<=ex(r.foreground.views[0]);
}
function verify(job,parentResult,r,mesh,progress=()=>{}){
 const p=preflight(job,parentResult,r),q=r.candidate,s=r.summary,prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,p.mount.groundPlaneStuds),gap=G.create(prep,mesh,p.mount.groundPlaneStuds),nominal=N.sourceEvaluator(prep),roles=FV.create(p,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh),roots=job.base.placements.map(x=>x.id),graph=Support.graph(p.placements,roots),regions=Shape.regionalReview(p).regions;
 ensure(exact.hardSourceViews===1&&preservesSide(exact,p,q)&&same(exact.compare(p,q),s.source)&&same(gap.compare(p,q),s.gap)&&s.gap.eligible&&s.gap.deepRecovered>0,'final observed contour or gap proof does not match the original photo.');
 const finalSupport=Support.compare(graph,Support.graph(q.placements,roots,graph.targets)),whole=clash.screen(p.placements,q.placements);
 ensure(finalSupport.nonRegression&&same(finalSupport,s.support)&&whole.eligible&&same(whole.stats,s.surfaces),'final support or positive nonmating native surfaces changed.');
 let model=p;
 for(const a of s.accepted){
  progress('Reconstructing exact selected native group '+(a.pass+1)+' / '+s.accepted.length);
  const [engine,options]=routes[a.route],o=engine.proposals(model,'one-photo-diverse-'+a.pass+'-'+a.route,options).groups.find(x=>x.part===a.part&&same(x.added,a.added));
  ensure(o&&Mount.screenCladding(model,o.added).ok,'selected native stock and its real seats have no exact repeatable recipe.');
  const rank=exact.rankAdditions(model,o.added),d=gap.rankAdditions(model,o.added);
  ensure(Select.gated(rank)&&Select.gain(rank)===a.gain&&rank.addedExcessPixels===0&&d.eligible&&d.deepRecovered>0&&nominal.rankAdditions(model,o.added).eligible,'ranked occupied-source or nominal-volume proof changed.');
  const c=engine.merge(model,o,a.pass);
  ensure(c&&same(c.placements,model.placements.concat(a.added))&&c.placements.length===a.ending,'stock placement or exact mates failed to replay.');
  const old=C.validateAssembly(model.placements),v=C.validateAssembly(c.placements),mates=new Set(v.mates.map(JSON.stringify));
  ensure(old.ok&&v.ok&&v.components.length===1&&old.mates.every(m=>mates.has(JSON.stringify(m)))&&B.audit(c.placements).complete&&B.verifyRoundTrip(c.placements).unchanged,'native mates, component or roundtrip changed.');
  const inc=gap.compare(model,c),wholeGap=gap.compare(p,c),support=Support.compare(graph,Support.graph(c.placements,roots,graph.targets)),surface=clash.screen(model.placements,c.placements);
  ensure(preservesSide(exact,model,c)&&preservesSide(exact,p,c)&&same(exact.compare(model,c),a.source)&&inc.eligible&&wholeGap.eligible&&inc.deepRecovered===a.deepRecovered&&inc.weightedRecovered===a.weightedRecovered&&nominal.compare(model,c).eligible&&nominal.compare(p,c).eligible&&Accuracy.protectExterior(p,c,Skin)&&Shape.preservesRegions(regions,Shape.regionalReview(c).regions)&&roles.compare(c).eligible&&support.nonRegression&&surface.eligible,'source, retained roles, support or native surface regression.');
  model=c;
 }
 const expected={...model,researchDiverseSinglePhotoNative:{groups:s.accepted,parentHash:hash(p.placements),...flags},...flags};
 ensure(same(expected,q),'resulting exact geometry or generated metadata does not match the replay.');
 ensure(same(I.build(q,r.access,prep,mesh),r.instructionEvidence),'illustrated construction source geometry or cameras changed.');
 progress('Independently replaying complete nominal construction access');
 const raw=JSON.stringify(q.placements),core=R.create(v=>{ensure(v===raw,'access replay fingerprint changed.');return s.placementHash;});
 const check=core.verify(q.placements,r.access.report);
 ensure(check.status===Access.complete&&check.stats.residualParts===0&&check.stats.removedParts===q.placements.length&&same(check.chapters,r.access.report.chapters)&&same(check.nativeInventory,r.access.report.nativeInventory),'independent nominal construction replay failed.');
 return true;
}
return Object.freeze({flags,preflight,verify});
});
