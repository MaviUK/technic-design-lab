/* Original one-photo incumbent; replace a genuinely trapped transverse support
 * with independent stock seat carriers, not an altered construction constraint.
 * No holdout reference is passed into this search. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),C=require('../connections'),B=require('../cad-bridge'),H=require('../car-access-sha256'),Access=require('../car-candidate-access'),Assets=require('../car-browser-native-assets'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Clash=require('../cad-frame-replacement-clash'),FV=require('../car-fascia-visibility'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),Support=require('../car-nominal-support-paths'),Select=require('../car-provisional-single-photo-native-panels'),I=require('../car-direct-instruction-evidence'),V=require('../car-fixed-view-visuals'),R=require('../cad-native-raster');
const flags={singleActualPhotoOnly:true,unobservedGeometryEstimated:true,releaseEligible:false,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),norm=p=>p.map(x=>Math.round(x*1e6)).join('/'),key=m=>JSON.stringify(m);
(async()=>{
 const [jobFile,out]=process.argv.slice(2),j=JSON.parse(fs.readFileSync(jobFile)),p=j.incumbent,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n)))),diag=[];
 A(Select.canAttempt({...j,parent:p}));A.equal(p.placements.length,500);const old=C.validateAssembly(p.placements);A(old.ok&&old.components.length===1);
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'parent.json'),JSON.stringify({candidate:p}));
 const prior=await Access.review({id:'original-one-photo',placements:p.placements}),trapped=new Set(prior.report.blockedCore.flatMap(g=>g.partIds)),prep=N.prepare(j.target,j.source),ground=p.mount.groundPlaneStuds,exact=Exact.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),roles=FV.create(p,prep,mesh,{protectEstimated:true}),clash=Clash.create(mesh);
 let accepted=null;
 for(const beam of p.placements.filter(q=>trapped.has(q.id)&&q.part==='41239'&&q.id=== 'end-front-support'&&q.axis[1]===1&&q.along[2]===1)){
  const ports=C.place(beam).ports,oldMates=old.mates.filter(m=>m.host===beam.id),taken=oldMates.map(m=>({m,port:ports[m.port]})),[x,y,z]=beam.position;
  if(z!==-6||oldMates.length!==4||!same(taken.map(r=>r.port.center[2]).sort((a,b)=>a-b),[-6,-3,3,6]))continue;
  A(!j.base.placements.some(q=>q.id===beam.id));const roots=j.base.placements.map(q=>q.id),targets=Support.graph(p.placements,roots).targets.filter(id=>id!==beam.id),g0=Support.graph(p.placements,roots,targets);
  for(const [part,len] of [['32316',5],['32524',7]]){
   const poses=[{id:beam.id+'-left',part,position:[x,y,-6],axis:[0,1,0],along:[0,0,1],colour_key:beam.colour_key},{id:beam.id+'-right',part,position:[x,y,6],axis:[0,1,0],along:[0,0,-1],colour_key:beam.colour_key}];
   if(len>6)continue;const placed=poses.map(C.place),map=new Map();let bad=false;
   for(const {m,port} of taken){const q=placed.flatMap(r=>r.ports).filter(s=>norm(s.center)===norm(port.center)&&s.type===port.type&&s.depth===port.depth&&Math.abs(s.axis[1])===1);if(q.length!==1){bad=true;break;}map.set(m.shaft,q[0]);}
   if(bad)continue;const rows=p.placements.flatMap(q=>q.id===beam.id?poses:[q]),v=C.validateAssembly(rows),mates=new Set(v.mates.map(key));const d={part,len,nominal:v.ok,issues:v.issues.slice(0,8)};diag.push(d);
   if(!v.ok||v.components.length!==1||!old.mates.filter(m=>m.host!==beam.id&&m.shaft!==beam.id).every(m=>mates.has(key(m)))||!oldMates.every(m=>v.mates.some(s=>s.shaft===m.shaft&&s.host===map.get(m.shaft).owner&&s.port===map.get(m.shaft).index&&s.type===m.type))||v.mates.length!==old.mates.length||!B.audit(rows).complete||!B.verifyRoundTrip(rows).unchanged)continue;
   const end=structuredClone(p.endBodywork);A(end.partIds.includes(beam.id));end.partIds=end.partIds.flatMap(id=>id===beam.id?poses.map(p=>p.id):[id]);const oldRole=end.appearance[beam.id];delete end.appearance[beam.id];for(const q of poses)end.appearance[q.id]=oldRole;end.addedParts++;for(const role of end.roles)if(role.role==='front'){role.supportedByCrossbar=false;role.supportedBySplitCrossbar=true;role.addedParts++;}
   const c={...p,placements:rows,validation:v,bom:C.billOfMaterials(rows),endBodywork:end,researchSplitFrontSupport:{removed:beam.id,added:poses.map(p=>p.id),exactRetainedSeats:oldMates.map(m=>({pin:m.shaft,host:map.get(m.shaft).owner,port:map.get(m.shaft).index})),...flags},...flags};
   const source=exact.compare(p,c),b0=exact.score(p).foreground.views[0],b1=exact.score(c).foreground.views[0],proxy=nominal.compare(p,c),role=roles.compare(c),region=Shape.preservesRegions(Shape.regionalReview(p).regions,Shape.regionalReview(c).regions),exterior=Accuracy.protectExterior(p,c,Skin),native=clash.screen(rows,poses.map(p=>p.id)),support=Support.compare(g0,Support.graph(rows,roots,targets));
   Object.assign(d,{source,proxy:proxy.eligible,role:role.eligible,region,exterior,native: native.eligible,support:support.nonRegression,sourceIntersections:native.nonMatingPositiveSurfaceIntersections?.slice(0,5),sourceExcess:[b0.modelPixels-b0.overlapPixels,b1.modelPixels-b1.overlapPixels]});
   if(!Select.gated(source)||b1.modelPixels-b1.overlapPixels>b0.modelPixels-b0.overlapPixels||!proxy.eligible||!role.eligible||!region||!exterior||!native.eligible||!support.nonRegression)continue;
   const a=await Access.review({id:'single-photo-split-support',placements:rows});d.provisional={status:a.report.status,residual:a.report.stats.residualParts,chapters:a.report.chapters.length};
   if(a.report.status!==Access.complete||a.report.stats.residualParts!==0||a.report.stats.removedParts!==rows.length||!a.chaptersLdr||!same(B.parseLdr(a.chaptersLdr).inventory,a.report.nativeInventory))continue;
   accepted={candidate:c,access:a,summary:{starting:p.placements.length,ending:rows.length,parentHash:H.hash(JSON.stringify(p.placements)),placementHash:a.placementHash,source,native,support,repair:c.researchSplitFrontSupport,...flags},instructionEvidence:I.build(c,a,prep,mesh),parentSourceViews:V.packViews(prep.frames,R.createRasters(prep,mesh,ground).raster(p.placements)),...flags};break;
  }
  if(accepted)break;
 }
 console.log('SPLIT_FRONT_SUPPORT_DIAGNOSTICS '+JSON.stringify({baseline:prior.report.status,blocked:[...trapped],diag,...flags}));
 if(!accepted){fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify({diag,...flags}));return;}
 fs.writeFileSync(P.join(out,'repaired-baseline.json'),JSON.stringify(accepted));
 const refined=await Select.run({...j,parent:accepted.candidate},mesh,console.log);
 // Do not make the repair contingent on optional decoration. The source-only
 // gates above establish the baseline; if a panel passes, compare it back
 // to the *unmodified* original and require the whole source gate again.
 if(refined.candidate){const source=exact.compare(p,refined.candidate),native=clash.screen(refined.candidate.placements,refined.candidate.placements.filter(q=>!p.placements.some(old=>old.id===q.id)).map(q=>q.id));if(Select.gated(source)&&native.eligible&&roles.compare(refined.candidate).eligible)accepted={...refined,summary:{...refined.summary,starting:p.placements.length,repair:accepted.summary.repair,originalSource:source,originalNative:native},...flags};}
 fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(accepted));console.log('SPLIT_FRONT_SUPPORT_RESULT '+JSON.stringify({starting:p.placements.length,ending:accepted.candidate.placements.length,chapters:accepted.access.report.chapters.length,removed:accepted.access.report.stats.removedParts,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1;});
