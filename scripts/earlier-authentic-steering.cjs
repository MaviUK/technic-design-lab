'use strict';
// Source-only bounded selection over authenticated, actual browser history.
// No held-out render is available to the selector. A single frozen candidate
// may pass or fail independent checks afterwards; no holdout-guided retry.
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),H=require('../car-access-sha256'),Assets=require('../car-browser-native-assets'),Access=require('../car-candidate-access'),S=require('../car-selected-finished-front-steering'),E=require('../car-finished-front-steering-evidence');
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=p=>H.hash(JSON.stringify(p)),write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v));
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,releaseEligible:false,loadedMotionCertified:false,simultaneousMotionCertified:false,independentCADAccepted:false};
(async()=>{
 const [directory,frozenFile,out]=process.argv.slice(2),job=read(P.join(directory,'actual-browser-baseline.json')),frozen=read(frozenFile),history=read(P.join(directory,'actual-browser-stages.json')),mature=read(P.join(directory,'pre-mechanical.json'));
 A.deepEqual(job.base.placements,frozen.base.placements);A.deepEqual(job.incumbent.placements,frozen.incumbent.placements);
 A(Array.isArray(history)&&history.length>0&&mature.placements.length>1000);
 A(history.some(s=>s.result?.candidate&&same(s.result.candidate.placements,mature.placements)),'Mature reference must be a retained actual history result');
 fs.mkdirSync(out,{recursive:true});
 const candidates=history.filter(s=>{const q=s.result?.candidate,a=s.result?.access;return q&&a?.report?.status===Access.complete&&a.report.stats.residualParts===0&&a.report.partCount===q.placements.length&&a.candidateId&&a.report.designHash===a.placementHash&&hash(q.placements)===a.placementHash&&q.placements.length<1000&&S.canAttempt(job,q);}).sort((x,y)=>y.result.candidate.placements.length-x.result.candidate.placements.length||x.id-y.id);
 const ranked=[];for(const limit of [950,850,750]){const s=candidates.find(x=>x.result.candidate.placements.length<=limit&&!ranked.some(y=>y.result.access.placementHash===x.result.access.placementHash));if(s)ranked.push(s);}
 const plan=ranked.map(s=>({id:s.id,route:s.route,parts:s.result.candidate.placements.length,hash:s.result.access.placementHash})),rows=[];
 write(P.join(out,'selection-plan.json'),{matureParts:mature.placements.length,policy:'at most three verified actual original stages at descending 950/850/750 part bounds; first source-only accepted stage; never retry after independent review',plan,...flags});
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 for(const s of ranked){const {candidate:parent,access:original}=s.result,entry={id:s.id,route:s.route,parts:parent.placements.length,hash:original.placementHash};const v=C.validateAssembly(parent.placements);A(v.ok&&v.components.length===1&&B.audit(parent.placements).complete&&B.verifyRoundTrip(parent.placements).unchanged);
 const access=await Access.review({id:original.candidateId,placements:parent.placements});A(access.placementHash===original.placementHash&&access.report.status===Access.complete&&access.report.stats.residualParts===0);A.deepEqual(access.report.chapters,original.report.chapters);A.deepEqual(access.report.nativeInventory,original.report.nativeInventory);
 const input={...job,parent};const r=await S.run(input,mesh,console.log);
 if(!r.candidate){A(E.withheld(input,r));rows.push({...entry,accepted:false,reason:r.summary.reason,frame:r.summary.diag.frame??null});console.log('EARLY_STEERING_WITHHELD '+JSON.stringify({id:s.id,parts:entry.parts,reason:r.summary.reason}));continue;}
 A(E.verify(input,r)&&r.access.report.stats.residualParts===0&&r.summary.boundary.remaining===0&&r.summary.motion.minDegrees<=-8&&r.summary.motion.maxDegrees>=8);rows.push({...entry,accepted:true,ending:r.candidate.placements.length,chapters:r.access.report.chapters.length});
 write(P.join(out,'selected-input.json'),input);write(P.join(out,'parent.json'),{candidate:parent});write(P.join(out,'result.json'),r);write(P.join(out,'selection.json'),{selected:entry,rows,matureParts:mature.placements.length,...flags});console.log('EARLY_STEERING_FIXED_SOURCE_SELECTION '+JSON.stringify(rows.at(-1)));return;
 }
 write(P.join(out,'withheld.json'),{rows,plan,matureParts:mature.placements.length,...flags});console.log('EARLY_STEERING_NO_SOURCE_SELECTION '+JSON.stringify(rows.map(x=>({parts:x.parts,reason:x.reason}))));
})().catch(e=>{console.error(e);process.exitCode=1});
