'use strict';
/* Deliberately offline diagnostic on authenticated original synthetic controls.
 * Nominal ideal rotation is a conservative hypothesis, not evidence of real
 * loose parts, motion, clutch strength, load capacity or physical buildability. */
const A=require('node:assert/strict'),F=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),J=require('../car-nominal-body-articulation-audit'),S=require('../car-nominal-support-paths'),H=require('../car-access-sha256');
const read=p=>JSON.parse(F.readFileSync(p)),hash=x=>H.hash(JSON.stringify(x)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const flags={physicalFitCertified:false,loadedMotionCertified:false,actualLoosePartsInferred:false,releaseEligible:false,modelChanged:false};
const expectations={roadster:[389,608,26],estate:[499,815,36],van:[499,671,29],crossover:[453,643,29]};
const byRole=(layout,p)=>{const r={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance}[p.id];return r??C.place(p).def.kind;};
const quantify=(layout,audit)=>{const by=new Map(layout.placements.map(p=>[p.id,p])), flagged=new Set(audit.summary.possibleIdealisedRotationTargets), groups=audit.groups.filter(g=>!g.containsDeclaredOrWheelMotion&&g.idealised.rotationNullity>0);
 const detail=[...flagged].map(id=>{const p=by.get(id),g=groups.filter(x=>x.targets.includes(id));A(p&&g.length);return {id,part:p.part,position:p.position,role:byRole(layout,p),groups:g.map(x=>({members:x.members,targets:x.targets,source:x.discovery,seats:x.boundary.map(b=>({host:b.host,shaft:b.shaft,type:b.type,port:b.port,point:b.point,axis:b.axis})),rotationNullity:x.idealised.rotationNullity}))};});
 const counts=detail.reduce((o,v)=>(o[v.role]=(o[v.role]??0)+1,o),{});
 return {parts:layout.placements.length,rootCount:audit.summary.rootCount,targetCount:audit.summary.bodyTargetCount,flaggedCount:flagged.size,groupCount:groups.length,localCount:audit.summary.localPossibleRotationTargets.length,cutGroupCount:audit.summary.cutGroupPossibleRotationTargets.length,maxGroupSize:audit.summary.maxPossibleRotationGroupTargets,byRole:counts,detail};
};
const [input,out]=process.argv.slice(2);A(input&&out);F.mkdirSync(out,{recursive:true});
const results=[];
for(const [name,[startCount,finalCount,chapters]] of Object.entries(expectations)){
 const dir=P.join(input,name),report=read(P.join(dir,'report.json')),study=read(P.join(dir,'large-study.json')),model=read(P.join(dir,'model.json')),result=read(P.join(dir,'result.json')),support=read(P.join(dir,'support-cuts.json'));
 const start=study.incumbent,final=study.candidate,roots=support.roots;
 A.equal(report.name,name);A.equal(report.starting,startCount);A.equal(report.ending,finalCount);A.equal(report.chapterCount,chapters);A.equal(report.eligible,true);A.equal(report.actualChromium,true);A.equal(report.completeProvisionalSequence,true);A.equal(report.final.eligible,true);A(report.comparisons.every(x=>x.holdout.nonRegression));A.equal(report.physicalFitCertified,false);
 A.equal(start.placements.length,startCount);A.equal(final.placements.length,finalCount);A(same(model.result.placements,start.placements));A(same(final.placements.slice(0,startCount),start.placements));A(same(result.candidate.placements,final.placements));A.equal(result.access.placementHash,hash(final.placements));A.equal(result.access.report.stats.residualParts,0);A.equal(result.access.report.chapters.length,chapters);A(same(result.access.placements,final.placements));A.equal(result.physicalFitCertified,false);
 A.deepEqual(B.parseLdr(result.access.chaptersLdr).inventory,result.access.report.nativeInventory);A.equal(F.readFileSync(P.join(dir,'provisional-chapters.ldr'),'utf8'),result.access.chaptersLdr);
 for(const layout of [start,final]){const validation=C.validateAssembly(layout.placements);A(validation.ok&&validation.components.length===1);A(B.audit(layout.placements).complete&&B.verifyRoundTrip(layout.placements).unchanged);}
 const initialIds=new Set(start.placements.map(p=>p.id));A(roots.length>0&&new Set(roots).size===roots.length&&roots.every(id=>initialIds.has(id)));A.deepEqual(S.graph(start.placements,roots).targets,support.targets);
 const before=J.audit(start.placements,roots),after=J.audit(final.placements,roots),comparison=J.compare(before,after);
 A.equal(before.placementHash,hash(start.placements));A.equal(after.placementHash,hash(final.placements));
 const initial=quantify(start,before),ending=quantify(final,after),row={name,initial,ending,comparison,initialHash:before.placementHash,finalHash:after.placementHash,...flags};
 F.writeFileSync(P.join(out,name+'-diagnostic.json'),JSON.stringify(row));results.push({name,initial:{...initial,detail:undefined},ending:{...ending,detail:undefined},cleared:comparison.clearedRetainedTargets,regressed:comparison.newlyFlaggedRetainedTargets,newTargets:comparison.newTargetsWithPossibleIdealisedRotation,...flags});
 console.log('ACCEPTED_AUTO_NOMINAL_RESTRAINT '+JSON.stringify(results.at(-1)));
}
F.writeFileSync(P.join(out,'summary.json'),JSON.stringify({results,...flags}));A.equal(results.length,4);console.log('ACCEPTED_AUTO_RESTRAINT_DIAGNOSTIC_COMPLETE '+JSON.stringify({models:results.length,parts:results.reduce((n,x)=>n+x.ending.parts,0),flagged:results.reduce((n,x)=>n+x.ending.flaggedCount,0),...flags}));
