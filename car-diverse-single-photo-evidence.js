/* Verify a dense one-photo continuation independently of its search ranking.
 * Reconstruct exact native proposals, re-score the original uploaded source and
 * verify the complete nominal construction replay. Never reads held-out views.
 * Physical mould, strength, actual assembly and hidden vehicle detail remain unverified. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["connections","cad-bridge","cad-rigid-access","car-nine-view-evaluation","car-exact-source-evaluator","car-fixed-source-gap-study","car-fascia-visibility","cad-graft-source-clash","car-wheel-mount","car-accuracy","car-shape-review","car-exterior-skin","car-nominal-support-paths","car-candidate-access","car-access-sha256","car-direct-instruction-evidence","car-provisional-single-photo-native-panels","car-direct-broad-shell","car-two-rail-shell","car-three-hole-native-portfolio","car-expanded-native-portfolio","car-bent-native-corner-carriers","car-shallow-bent-native-corner-carriers","car-diverse-single-photo-native","car-fixed-view-visuals"].map(n=>require('./'+n)):[root.TechnicConnections,root.TechnicCadBridge,root.TechnicCadRigidAccess,root.TechnicNineViewEvaluation,root.TechnicExactSourceEvaluator,root.TechnicFixedSourceGap,root.TechnicFasciaVisibility,root.TechnicGraftSourceClash,root.TechnicCarMount,root.TechnicCarAccuracy,root.TechnicCarShapeReview,root.TechnicCarExteriorSkin,root.TechnicNominalSupportPaths,root.TechnicCandidateAccess,root.TechnicAccessSHA256,root.TechnicDirectInstructionEvidence,root.TechnicProvisionalSinglePhotoNativePanels,root.TechnicDirectBroadShell,root.TechnicTwoRailShell,root.TechnicThreeHoleNativePortfolio,root.TechnicExpandedNativePortfolio,root.TechnicBentNativeCornerCarriers,root.TechnicShallowBentCornerCarriers,root.TechnicDiverseSinglePhotoNative,root.TechnicFixedViewVisuals]));if(local)module.exports=api;else root.TechnicDiverseSinglePhotoEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,R,N,Exact,G,FV,Clash,Mount,Accuracy,Shape,Skin,Support,Access,H,I,Select,Direct,Rail,Three,Expanded,Bent,Shallow,Diverse,V){'use strict';
const flags={singleActualPhotoOnly:true,unobservedGeometryEstimated:true,releaseEligible:false,sourceRunningFitCertified:false,topologyCertified:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false};
const stockRoutesReady=()=>[Direct,Rail,Three,Expanded,Bent,Shallow].every(x=>typeof x?.proposals==='function'&&typeof x?.merge==='function');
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

const schema=Diverse.schema;
function runtimeIdentity(job,r){ensure(stockRoutesReady()&&Diverse.stockRoutesReady(),'native stock route dependency missing.');const p=job.prior?.candidate;ensure(Diverse.canAttempt(job,job.prior)&&same(job.parent?.placements,p.placements)&&r?.schema===schema&&scope(r)&&scope(r.summary)&&r.summary.starting===p.placements.length&&Object.entries(Select.identity(job,p)).every(([k,v])=>r.summary[k]===v),'original selected one-photo body or source identity changed.');return p;}
function observedRows(rows){return Array.isArray(rows)&&rows.length===1&&rows[0].id==='left';}
function encode(a){return typeof Buffer!=='undefined'?Buffer.from(a).toString('base64'):btoa(String.fromCharCode(...a));}
function reference(prep){
 const {target,frames,registered,refs}=prep;return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};
}
function unpack(rows,prep){ensure(Array.isArray(rows)&&rows.length===9&&rows.every((r,i)=>r.id===prep.frames[i].pose.id&&typeof r.clipped==='boolean'),'fixed source views missing or reordered.');return rows.map(r=>({id:r.id,clipped:r.clipped,mask:V.unpackMask(r.bits)}));}
function scores(prep,models,occupancy,scope){
 const rows=[];for(const [i,f] of prep.frames.entries()){if(f.pose.oblique)continue;const q=occupancy?prep.foregroundRegistered[i]:prep.registered[i],m=models[i];if(!q)continue;ensure(prep.refs[i].basis==='uploaded-photo'&&f.pose.id==='left','Unobserved view passed as actual source.');if(q.clipped||!q.mask.some(Boolean)||m.clipped)throw Error('One scoreable actual fixed source view required.');let t=0,n=0,o=0;for(let j=0;j<q.mask.length;j++){t+=q.mask[j]?1:0;n+=m.mask[j]?1:0;o+=q.mask[j]&&m.mask[j]?1:0;}rows.push({id:f.pose.id,basis:prep.refs[i].basis,...((occupancy?q.sourceMethod:prep.refs[i]?.mask?.method?.startsWith('user-traced')?prep.refs[i].mask.method:null)?{sourceMethod:occupancy?q.sourceMethod:prep.refs[i].mask.method}:{}),advisory:false,referencePixels:t,modelPixels:n,overlapPixels:o,iouPercent:Math.round(10000*(100*o/(t+n-o)))/10000});}
 ensure(observedRows(rows)&&rows.every(v=>v.basis==='uploaded-photo'),'source set is not exactly one actual uploaded side.');return {views:rows,scope,physicalFitCertified:false};
}


function compareMasks(prep,from,to,reported){
 const a=unpack(from,prep),b=unpack(to,prep);ensure(!b.some(x=>x.clipped)&&a.every((x,i)=>x.mask.every((v,j)=>!v||b[i].mask[j])),'append-only source geometry or clipping changed.');
 const before=scores(prep,a,false,reported.scope),after=scores(prep,b,false,reported.scope);before.foreground=scores(prep,a,true,reported.foreground.scope);after.foreground=scores(prep,b,true,reported.foreground.scope);
 const exact=N.compareSourceScores(before,after);
 for(const [x,y] of [[before.views[0],after.views[0]],[before.foreground.views[0],after.foreground.views[0]]])ensure(y.modelPixels-y.overlapPixels<=x.modelPixels-x.overlapPixels,'new outline or foreground pixels outside the original photo.');
 ensure(Select.gated(exact)&&same(exact,reported)&&Select.gain(exact)>0,'one-photo source mask arithmetic changed.');
 return {a,b,exact};
}
function gapMasks(prep,a,b){
 const specs=prep.frames.flatMap((f,i)=>{const q=prep.foregroundRegistered?.[i];return !f.pose.oblique&&q&&!q.clipped?[{frame:JSON.parse(JSON.stringify(f)),id:f.pose.id,mask:Uint8Array.from(q.mask),index:i}]:[];});
 const fixedHash=hash(specs.map(q=>[q.id,q.frame,Array.from(q.mask)])),rows=specs.map(q=>{const d=G._distance(q.mask),before={id:q.id,...G._metrics(q.mask,a[q.index].mask,d)},after={id:q.id,...G._metrics(q.mask,b[q.index].mask,d)};return {id:q.id,before,after,eligible:after.missed<=before.missed&&after.deep<=before.deep&&after.weighted<=before.weighted&&after.largest<=before.largest};});
 return {eligible:rows.every(q=>q.eligible),deepRecovered:rows.reduce((n,q)=>n+q.before.deep-q.after.deep,0),weightedRecovered:rows.reduce((n,q)=>n+q.before.weighted-q.after.weighted,0),rows,fixedHash};
}
const noClash=o=>o?.eligible===true&&o.physicalFitCertified===false&&o.sourceContinuousMotionAccepted===false&&o.wholeAssemblyMouldFitAccepted===false&&Array.isArray(o.nonMatingPositiveSurfaceIntersections)&&!o.nonMatingPositiveSurfaceIntersections.length;
function verifyRuntime(job,r){
 const p=runtimeIdentity(job,r);preflight(job,job.prior,r);const q=r.candidate,s=r.summary,prep=N.prepare(job.target,job.source),nominal=N.sourceEvaluator(prep),roots=job.base.placements.map(q=>q.id),graph=Support.graph(p.placements,roots),regions=Shape.regionalReview(p).regions,e=r.instructionEvidence;
 ensure(same(e.reference,reference(prep))&&e.reference.views.filter(v=>v.basis==='uploaded-photo').length===1&&Array.isArray(r.groupSourceViews)&&r.groupSourceViews.length===s.accepted.length&&same(r.groupSourceViews.at(-1),e.visuals.source)&&noClash(s.whole)&&same(s.whole.stats,s.surfaces),'original camera, fixed source group or whole native proof changed.');
 unpack(e.visuals.nominal,prep);
 let model=p,from=r.parentSourceViews;
 for(const a of s.accepted){
  const [engine,options]=routes[a.route],o=engine.proposals(model,'one-photo-diverse-'+a.pass+'-'+a.route,options).groups.find(x=>x.part===a.part&&same(x.added,a.added));
  ensure(o&&Mount.screenCladding(model,o.added).ok&&nominal.rankAdditions(model,o.added).eligible,'exact original rooted native recipe missing.');
  const c=engine.merge(model,o,a.pass);ensure(c&&same(c.placements,model.placements.concat(a.added))&&c.placements.length===a.ending,'accepted native group geometry not reproducible.');
  const old=C.validateAssembly(model.placements),v=C.validateAssembly(c.placements),mates=new Set(v.mates.map(JSON.stringify)),risk=Support.compare(graph,Support.graph(c.placements,roots,graph.targets));
  ensure(old.ok&&v.ok&&v.components.length===1&&old.mates.every(m=>mates.has(JSON.stringify(m)))&&B.audit(c.placements).complete&&B.verifyRoundTrip(c.placements).unchanged&&risk.nonRegression&&nominal.compare(model,c).eligible&&nominal.compare(p,c).eligible&&Shape.preservesRegions(regions,Shape.regionalReview(c).regions)&&Accuracy.protectExterior(p,c,Skin),'retained exact native connections, support or protected outline changed.');
  const to=r.groupSourceViews[a.pass],m=compareMasks(prep,from,to,a.source),gap=gapMasks(prep,m.a,m.b);
  ensure(gap.eligible&&gap.deepRecovered===a.deepRecovered&&gap.weightedRecovered===a.weightedRecovered&&Select.gain(m.exact)===a.gain,'incremental occupied photo gap proof changed.');
  model=c;from=to;
 }
 const expected={...model,researchDiverseSinglePhotoNative:{groups:s.accepted,parentHash:hash(p.placements),...flags},...flags};
 const m=compareMasks(prep,r.parentSourceViews,e.visuals.source,s.source),gap=gapMasks(prep,m.a,m.b),risk=Support.compare(graph,Support.graph(q.placements,roots,graph.targets));
 ensure(same(expected,q)&&gap.eligible&&gap.deepRecovered>0&&same(gap,s.gap)&&risk.nonRegression&&same(risk,s.support),'final exact selected assembly or measured occupied gap changed.');
 return true;
}
function withheld(job,r){runtimeIdentity(job,r);ensure(r.candidate===null&&r.access===null&&r.instructionEvidence===null&&!r.parentSourceViews&&!r.groupSourceViews&&typeof r.summary.reason==='string'&&r.summary.reason.length>0,'withheld reply exposed partial geometry.');return true;}

return Object.freeze({schema,flags,stockRoutesReady,preflight,verify,verifyRuntime,withheld,canAttempt:Diverse.canAttempt});
});
