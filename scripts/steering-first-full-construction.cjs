'use strict';
// Research only: exact original photo inputs, independently checked steering
// seed, additive construction preserving its entire moving envelope.
// The known seven cameras and old completed unsteered model are evaluated only
// after the entire source-selected queue ends.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),H=require('../car-access-sha256'),S=require('../car-nominal-support-paths'),Motion=require('../car-steering-motion'),Refined=require('../car-steering-proven-hull-motion'),Boundary=require('../car-source-invariant-boundary'),Reservation=require('../car-steered-body-reservation-research'),FV=require('../car-fascia-visibility'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),Clash=require('../cad-graft-source-clash'),Instruction=require('../car-direct-instruction-evidence');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression),...flags};
}


const stages=[
 ['deeper','car-steered-selected-deeper-contours','prior'],
 ['end','car-steered-selected-end-surface','prior'],
 ['detail','car-steered-selected-detail-surface','prior'],
 ['crest','car-steered-short-crest','observed'],
 ['window','car-steered-uploaded-window-insert','window'],
 ['broad','car-selected-steered-broad-shell','body'],
 ['deck','car-steered-cross-span-deck','body'],
 ['post-deck-broad','car-selected-steered-broad-shell','body'],
 ['stepped','car-steered-stepped-seat-skin','body'],
 ['support','car-steered-support-loops','body'],
 ['wide','car-steered-wide-native-slopes','body'],
 ['mixed','car-steered-mixed-slope-seats','body'],
 ['repeat-broad-1','car-selected-steered-broad-shell','body'],
 ['repeat-broad-2','car-selected-steered-broad-shell','body'],
 ['compact','car-steered-compact-native-panels','body'],
 ['frame','car-steered-perpendicular-frame-skins','body'],
 ['expanded','car-steered-expanded-native-portfolio','body']
];
(async()=>{
 const [name,originalFile,steeredFile,fullPreviousFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(originalFile)),before=JSON.parse(fs.readFileSync(steeredFile)),previous=JSON.parse(fs.readFileSync(fullPreviousFile)).candidate,parent=before.candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 const expected={roadster:[612,12,806],crossover:[611,8,999]}[name];A(expected);A.equal(mesh.size,103);A.equal(parent.placements.length,expected[0]);A.equal(previous.placements.length,expected[2]);A.equal(before.source.remaining,0);A.equal(Math.min(-before.motion.minDegrees,before.motion.maxDegrees),expected[1]);A(before.bearings.every(n=>n>=2));A.equal(parent.physicalFitCertified,false);A.deepEqual(previous.target,parent.target);A.deepEqual(previous.dimensions,parent.dimensions);A.equal(previous.mount.groundPlaneStuds,parent.mount.groundPlaneStuds);
 const checkAccess=(r,c)=>{const a=r.access;A(a?.report?.status==='conditional-nominal-rigid-sequence-found'&&a.report.stats.residualParts===0&&a.report.stats.removedParts===c.placements.length&&a.chaptersLdr&&same(a.placements,c.placements)&&H.hash(JSON.stringify(c.placements))===a.placementHash);A.deepEqual(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory);A.equal(new Set(a.report.chapters.flat()).size,c.placements.length);A(C.validateAssembly(c.placements).ok&&B.audit(c.placements).complete&&B.verifyRoundTrip(c.placements).unchanged);};checkAccess(before,parent);
 const removed=new Set(parent.researchSteering.removed),parentBy=new Map(parent.placements.map(p=>[p.id,p])),keptBase=job.base.placements.filter(p=>!removed.has(p.id));A(keptBase.every(p=>same(p,parentBy.get(p.id))));A(same(parent.placements.slice(0,keptBase.length),keptBase));A(keptBase.length>0);
 const k=parent.researchSteering.kinematics,limit=expected[1],reserve=Reservation.create(parent),moving=parent.placements.filter(p=>k.groups[p.id]&&k.groups[p.id]!=='fixed'),roots=keptBase.map(p=>p.id),base={...job.base,placements:keptBase},prep=N.prepare(job.target,job.source),exact=Exact.create(prep,mesh,parent.mount.groundPlaneStuds),roles=FV.create(parent,prep,mesh),clash=Clash.create(mesh),supportBase=S.graph(parent.placements,roots),completeRange=m=>m?.neutral&&m.minDegrees<=-limit&&m.maxDegrees>=limit;
 const gate=q=>q?.eligible&&q.guardedViews===4&&q.foreground?.eligible&&q.foreground.guardedViews===4;
 fs.mkdirSync(out,{recursive:true});let current=parent,retained=before;const log=[],models=[{route:'steering-seed',candidate:parent}];
 for(const [route,module,kind] of stages){
  const row={route,starting:current.placements.length,accepted:false};log.push(row);
  if(current.placements.length>=C.MAX){row.reason='Bounded construction capacity';continue;}
  if((kind==='observed'||kind==='window')&&!job.observedWindows){row.reason='No exact assigned colour observation';continue;}
  if(route==='post-deck-broad'&&!current.researchCrossSpanDeck){row.reason='No selected cross-span deck';continue;}
  const engine=require('../'+module),input={...job,base,steeringSourceBaseline:parent.placements,parent:current,incumbent:kind==='prior'?parent:current,prior:retained};
  if(engine.canAttempt&&!engine.canAttempt(input,current)){row.reason='Stage source or exact retained identity ineligible';continue;}
  console.log('STEERED_CONSTRUCTION_DISPATCH '+JSON.stringify({name,route,parts:current.placements.length,limit}));
  const result=await engine.run(input,mesh,progress=>console.log(route,progress));
  if(!result?.candidate){row.reason=result?.summary?.reason??'No fully qualified candidate';row.search=result?.summary?.diagnostics??result?.summary?.search??null;continue;}
  const next=result.candidate;checkAccess(result,next);
  A(next.placements.length>current.placements.length&&same(next.placements.slice(0,current.placements.length),current.placements));A(same(next.mount,parent.mount)&&same(next.featureCues,parent.featureCues));
  const source=exact.compare(current,next),whole=exact.compare(parent,next),priorSupport=S.graph(current.placements,roots),support=S.compare(priorSupport,S.graph(next.placements,roots,priorSupport.targets)),totalSupport=S.compare(supportBase,S.graph(next.placements,roots,supportBase.targets));
  const check={source:gate(source)&&gate(whole),reserve:reserve.full(next),role:roles.compare(next).eligible,exterior:Accuracy.protectExterior(parent,next,Skin)&&Accuracy.protectExterior(current,next,Skin),regional:Shape.preservesRegions(Shape.regionalReview(parent).regions,Shape.regionalReview(next).regions),support:support.nonRegression&&totalSupport.nonRegression,sourceClash:clash.screen(current.placements,next.placements).eligible,unacceleratedMotion:completeRange(Motion.sweep(moving.concat(next.placements.slice(parent.placements.length)),k,[],limit))};
  if(!Object.values(check).every(Boolean)){row.reason='Whole retained steering/body gate';row.check=check;console.log('STEERED_CONSTRUCTION_WITHHELD '+JSON.stringify(row));continue;}
  Object.assign(row,{accepted:true,ending:next.placements.length,chapters:result.access.report.chapters.length,source:source.foreground.views,check});models.push({route,candidate:next});current=next;retained=result;fs.writeFileSync(P.join(out,'checkpoint.json'),JSON.stringify({candidate:current,access:retained.access,rows:log.map(({search,...r})=>r),releaseEligible:false,...flags}));console.log('STEERED_CONSTRUCTION_STAGE '+JSON.stringify(row));
 }
 A(current!==parent,'No source-selected steering-compatible body additions');
 const nominal=Motion.sweep(current.placements,k,[],limit),motion=completeRange(nominal)?nominal:Refined.sweep(current.placements,k,mesh,limit);A(completeRange(motion),'Whole continuous steering range regressed');
 const wholeSource=clash.screen(parent.placements,current.placements);A(wholeSource.eligible,'Whole additions against complete validated steering seed');const v=C.validateAssembly(current.placements),source=Boundary.review({records:B.exportModel(current.placements).records,kinematics:k,motion,mates:v.mates,meshes:mesh});A.equal(source.remainingUnclassifiedPairs,0);A(v.ok&&v.components.length===1);
 // The known geometry is never used to select any stage.
 const holdouts=models.slice(1).map((x,i)=>({route:x.route,...independent(name,models[i].candidate,x.candidate,mesh)})),holdout=independent(name,parent,current,mesh),previousHoldout=independent(name,previous,current,mesh),previousSource=exact.compare(previous,current);
 const fullNonRegression=gate(previousSource)&&previousHoldout.eligible,increment=holdout.eligible&&holdouts.every(x=>x.eligible)&&holdout.rows.some(x=>x.after>x.before);
 const report={name,starting:parent.placements.length,ending:current.placements.length,previousFull:previous.placements.length,rows:log.map(({search,...row})=>row),holdout,holdouts,previousHoldout,previousSource,fullNonRegression,increment,range:[motion.minDegrees,motion.maxDegrees],source:{strict:source.strictSourceSurfacePairs,exactPlane:source.exactSharedInvariantPlanePairs,remaining:source.remainingUnclassifiedPairs,exactMates:source.exactMatingPairs},chapters:retained.access.report.chapters.length,releaseEligible:false,sourceRunningFitCertified:false,...flags};
 fs.writeFileSync(P.join(out,'study.json'),JSON.stringify(report));fs.writeFileSync(P.join(out,'diagnostics.json'),JSON.stringify(log));console.log('STEERED_FULL_CONSTRUCTION '+JSON.stringify({...report,holdouts:holdouts.map(x=>[x.route,x.eligible]),rows:report.rows.map(x=>[x.route,x.starting,x.ending,x.accepted,x.reason])}));A(increment,'Independent geometry or role regressed during source-selected queue');
 const candidate={...current,researchSteering:{...current.researchSteering,motion,nominalMotion:nominal,physicalFitCertified:false,releaseEligible:false}},instructionEvidence=Instruction.build(candidate,retained.access,prep,mesh),s=job.source;
 checkAccess(retained,candidate);fs.writeFileSync(P.join(out,'result.json'),JSON.stringify({...retained,candidate,instructionEvidence}));fs.writeFileSync(P.join(out,'model.json'),JSON.stringify({profile:name,profiles:{side:s.side.profile,top:s.top.profile,endProfiles:{front:s.uploadedEndRole==='front'?s.front.profile:s.oppositeEnd.profile,rear:s.uploadedEndRole==='front'?s.oppositeEnd.profile:s.front.profile}},result:parent,target:job.target}));fs.writeFileSync(P.join(out,'large-study.json'),JSON.stringify({candidate,incumbent:parent}));fs.writeFileSync(P.join(out,'provisional-chapters.ldr'),retained.access.chaptersLdr);
})().catch(e=>{console.error(e);process.exitCode=1;});
