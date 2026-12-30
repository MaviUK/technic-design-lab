'use strict';
// Native feasibility probe for an optional unobserved side-only end taper.
// Uses the original actual side and exact mounted base. Independent overhead
// views are deliberately not loaded until a candidate passes this preflight.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Core=require('../car-photo-model'),Scale=require('../car-scale-model'),Mount=require('../car-wheel-mount'),Taper=require('../car-unobserved-plan-taper'),Target=require('../car-vehicle-target'),N=require('../car-nine-view-evaluation'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Fascia=require('../car-fascia'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),H=require('../car-access-sha256');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>H.hash(JSON.stringify(x)),flags={physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,sourceRunningFitCertified:false,automaticSelection:false};
(async()=>{
 const [jobFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),base=job.base,start=job.incumbent,source=job.source;
 fs.mkdirSync(out,{recursive:true});
 const report={schema:'technic-unobserved-taper-native-feasibility-v1',starting:start.placements.length,sourceHash:hash({target:job.target,source}),baseHash:hash(base.placements),...flags};
 const save=()=>fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report)),withheld=reason=>{report.eligible=false;report.reason=reason;save();console.log('UNOBSERVED_TAPER_NATIVE_WITHHELD '+JSON.stringify(report));};
 A(source.side.basis==='uploaded-photo'&&source.side.profile.foregroundRuns&&!source.side.profile.outlineEvidence&&!source.front?.profile&&!source.top?.profile&&!source.oppositeEnd&&base.mount?.status==='nominal-mounted'&&Accuracy.preservesSeed(base,start));
 const profile=source.side.profile,plan=Scale.plan(profile,base.source.wheels,{mode:base.mode,realLengthMm:base.scale.actualLengthMm??null,realWidthMm:base.scale.actualWidthMm??null,colour:base.target.colourPreviewOnly,frontEnd:base.source.frontEnd});
 if(!same(plan.target.stations,base.target.stations))return withheld('Cannot reproduce the unchanged original dimensional plan stations.');
 const baselineBase=Mount.attach(Scale.build(plan));
 if(!same(baselineBase.placements,base.placements)||!same(baselineBase.mount,base.mount))return withheld('Cannot reproduce the exact original mounted seed; no alternative promoted.');
 const tapered=Taper.targets(plan),nextBase=Mount.attach(Scale.build(tapered.plan));
 if(!same(nextBase.placements,base.placements)||!same(nextBase.mount,base.mount))return withheld('Unobserved taper changed real mounted chassis geometry.');
 const prep=N.prepare(job.target,source),nominal=N.sourceEvaluator(prep),opts={endProfiles:{unassigned:null},regionalRepair:true,continuityRepair:true,archArcRepair:true,photoEvaluator:nominal},cues=job.cues??start.featureCues??{features:[]};
 console.log('Replaying the original body using the same source-selected pipeline.');
 const original=Accuracy.assembleBodyFirst(baselineBase,Skin,cues,Fascia,opts);
 if(!same(original.placements,start.placements))return withheld('Original body geometry was not exactly reproduced; no comparison made.');
 console.log('Generating a separate native body from the explicit unobserved taper prior.');
 const candidate=Accuracy.assembleBodyFirst(nextBase,Skin,cues,Fascia,opts);
 report.changes={parts:candidate.placements.length,stations:tapered.prior.changedStations,placementHash:hash(candidate.placements),unchangedNativeGeometry:same(candidate.placements,start.placements)};
 if(report.changes.unchangedNativeGeometry)return withheld('This unobserved target change did not alter generated native geometry.');
 const v=C.validateAssembly(candidate.placements);
 if(!Accuracy.preservesSeed(base,candidate)||!same(candidate.mount,base.mount)||!v.ok||v.components.length!==1||!B.audit(candidate.placements).complete||!B.verifyRoundTrip(candidate.placements).unchanged)return withheld('A connected exact mapped native alternative did not preserve the mounted seed.');
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),exact=Exact.create(prep,mesh,base.mount.groundPlaneStuds),prior=exact.score(start),after=exact.score(candidate),comparison=exact.compare(start,candidate),guard=FV.create(start,prep,mesh,{protectEstimated:true}),retainedRoles=guard.compare(candidate),regions=Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(candidate).regions),exterior=Accuracy.protectExterior(start,candidate,Skin);
 report.observedSide={comparison,baseline:prior.foreground.views,alternative:after.foreground.views,nominal:nominal.compare(start,candidate),retainedRoles,regions,exterior};
 const excess=q=>q.modelPixels-q.overlapPixels,b=prior.foreground.views[0],a=after.foreground.views[0];
 if(prior.foreground.views.length!==1||after.foreground.views.length!==1||b.id!=='left'||a.id!=='left'||!comparison.eligible||!comparison.foreground.eligible||comparison.foreground.guardedViews!==1||comparison.foreground.unscoreableStraightOnViews!==0||excess(a)>excess(b)||!report.observedSide.nominal.eligible||!retainedRoles.eligible||!regions||!exterior)return withheld('Native hypothesis regressed the actual source, retained feature, or original nominal contour guard.');
 report.eligible=true;report.provisionalAssemblyVerified=false;report.reason='Eligible only for a separate deeper construction and withheld-overhead benchmark; not an accepted native build.';
 const {constraints,...workerTarget}=tapered.candidate;
 fs.writeFileSync(P.join(out,'alternative-job.json'),JSON.stringify({...job,base:nextBase,incumbent:candidate,target:{...workerTarget,constraints:{}},source}));
 fs.writeFileSync(P.join(out,'candidate.json'),JSON.stringify({candidate,...flags}));
 save();console.log('UNOBSERVED_TAPER_NATIVE_PREFLIGHT '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
