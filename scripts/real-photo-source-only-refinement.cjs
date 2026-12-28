/* Research only: append-only body proposals against three fixed manually
 * interpreted real masks. Deliberately not a four-view or hull-depth gate. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),N=require('../car-nine-view-evaluation'),E=require('../car-exact-source-evaluator'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Assets=require('../car-browser-native-assets'),Wide=require('../car-wide-surface-cladding'),Curved=require('../car-curved-surface-cladding');
const dir=process.argv[2],file=n=>P.join(dir,n),progress=x=>console.log(x),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mate=m=>JSON.stringify([m.type,m.shaft,m.host,m.port,m.stud,m.friction]);
const flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,hullDepthClaim:false,wholeAssemblyMouldFitAccepted:false};
function merge(l,o,mode){
 const placements=l.placements.concat(o.added),validation=C.validateAssembly(placements);if(!validation.ok)return null;
 const before=C.validateAssembly(l.placements),mates=new Set(validation.mates.map(mate));if(before.mates.some(m=>!mates.has(mate(m)))||o.roots.some(r=>!validation.mates.some(m=>Object.entries(r).every(([k,v])=>m[k]===v))))return null;
 const old=l.exteriorSkin??{},appearance={...old.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))},partIds=[...(old.partIds??[]),...o.added.map(p=>p.id)],groups=[...(old.groups??[]),{mode,partIds:o.added.map(p=>p.id),skinIds:o.skins,roots:o.roots}];return {...l,placements,validation,bom:C.billOfMaterials(placements),exteriorSkin:{...old,appearance,partIds,groups,addedParts:partIds.length}};
}
function guarded(s){return s.eligible&&s.guardedViews===3&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===3&&s.foreground.unscoreableStraightOnViews===0;}
(async()=>{
 const input=JSON.parse(fs.readFileSync(file('real-provisional-build.json'))),{source,target,result:start}=input;
 A.equal(input.schema,'technic-real-photo-provisional-baseline-v1');A.equal(input.releaseEligible,false);A.equal(input.physicalFitCertified,false);A.equal(input.independentCADAccepted,false);
 A.equal(source.referenceProvenance?.manualApproximateMasks,true);A.equal(source.referenceProvenance?.overheadMissing,true);A.equal(source.referenceProvenance?.calibrated,false);A.equal(source.referenceProvenance?.nonOrthogonalEnds,true);
 const prepared=N.prepare(target,source);A.equal(prepared.foregroundRegistered.filter(Boolean).length,3);A.deepEqual(prepared.frames.flatMap((f,i)=>prepared.foregroundRegistered[i]?[f.pose.id]:[]).sort(),['front','left','rear']);
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),exact=E.create(prepared,mesh,start.mount.groundPlaneStuds??0),nominal=N.sourceEvaluator(prepared),clash=Clash.create(mesh),originalFV=FV.create(start,prepared,mesh),originalRegions=Shape.regionalReview(start).regions;
 A.equal(exact.hardSourceViews,3);A(guarded(exact.compare(start,start)));A(guarded(exact.compare(input.base,start)));A(same(exact.compare(input.base,start),input.sourceExact));A(C.validateAssembly(start.placements).ok);A(B.verifyRoundTrip(start.placements).unchanged);
 let current=start,access=null,baselineAccess=await Access.review({id:'real-photo-provisional-start',placements:start.placements},progress);const diagnostics=[],accepted=[];
 progress('BASELINE_ACCESS '+JSON.stringify({parts:start.placements.length,status:baselineAccess.report.status,residual:baselineAccess.report.stats.residualParts}));
 for(const [mode,generate,limit] of [['wide',l=>Wide.proposals(l,'real-wide-'+l.placements.length),48],['curved',l=>Curved.proposals(l,'real-curve-'+l.placements.length).groups,64]]){
  for(let i=0;i<4;i++){
   const prev=current,byPrev=FV.create(prev,prepared,mesh),prevRegions=Shape.regionalReview(prev).regions,options=generate(prev),ranked=[],row={mode,iteration:i,parts:prev.placements.length,candidates:options.length,ranked:0,fullChecks:0,rejected:{}};diagnostics.push(row);
   const reject=k=>row.rejected[k]=(row.rejected[k]??0)+1;
   for(const o of options){if(prev.placements.length+o.added.length>C.MAX){reject('capacity');continue;}const s=exact.rankAdditions(prev,o.added);if(!guarded(s)||s.gain<=0){reject('fixed-source-rank');continue;}ranked.push({o,s});}
   ranked.sort((a,b)=>b.s.gain-a.s.gain||a.o.added.length-b.o.added.length||a.o.skins[0].localeCompare(b.o.skins[0]));row.ranked=ranked.length;progress('PROPOSALS '+JSON.stringify(row));
   for(const {o,s} of ranked.slice(0,limit)){
    row.fullChecks++;const n=merge(prev,o,'real-photo-provisional-'+mode);
    if(!n||!start.placements.every((p,j)=>same(p,n.placements[j]))||!B.verifyRoundTrip(n.placements).unchanged){reject('nominal-identity');continue;}
    if(!Accuracy.protectExterior(start,n,Skin)||!Accuracy.protectExterior(prev,n,Skin)||!Shape.preservesRegions(originalRegions,Shape.regionalReview(n).regions)||!Shape.preservesRegions(prevRegions,Shape.regionalReview(n).regions)){reject('regional');continue;}
    if(!originalFV.compare(n).eligible||!byPrev.compare(n).eligible){reject('feature-visibility');continue;}
    const fromStart=exact.compare(start,n),fromPrev=exact.compare(prev,n);if(!guarded(fromStart)||!guarded(fromPrev)||!nominal.compare(start,n).eligible||!nominal.compare(prev,n).eligible){reject('full-source');continue;}
    const sourceClash=clash.screen(prev.placements,n.placements);if(!sourceClash.eligible){reject('new-source-intersections');continue;}
    const review=await Access.review({id:'real-photo-'+mode+'-'+i,placements:n.placements},progress);if(review.report.stats.residualParts!==0||!review.chaptersLdr){reject('incomplete-access');continue;}
    accepted.push({mode,iteration:i,part:o.part??o.parts,roots:o.rootCount,added:o.added.length,parts:n.placements.length,sourceGain:s.gain,source:fromPrev,sourceClash,chapters:review.report.chapters.length,placementHash:review.placementHash});current=n;access=review;progress('ACCEPTED '+JSON.stringify({mode,parts:n.placements.length,gain:s.gain,chapters:review.report.chapters.length}));break;
   }
   if(current===prev)break;
  }
 }
 const comparison=exact.compare(start,current);A(guarded(comparison));A.equal(current.placements.length,start.placements.length+accepted.reduce((n,x)=>n+x.added,0));A.equal(!!access,accepted.length>0);if(access)A(access.report.stats.residualParts===0&&access.chaptersLdr);
 const out={schema:'technic-real-photo-source-only-refinement-v1',sourceProvenance:input.sourceProvenance,credit:input.credit,license:input.license,source,plan:input.plan,target,original:start,result:current,accepted,diagnostics,comparison,baseComparison:exact.compare(input.base,current),baselineAccess:{status:baselineAccess.report.status,residualParts:baselineAccess.report.stats.residualParts},access, ...flags};
 fs.writeFileSync(file('real-source-only-refinement.json'),JSON.stringify(out));fs.writeFileSync(file('real-source-only-refinement.ldr'),B.exportModel(current.placements).ldr);if(access)fs.writeFileSync(file('real-source-only-refinement-chapters.ldr'),access.chaptersLdr);
 progress('REAL_SOURCE_ONLY_REFINEMENT '+JSON.stringify({start:start.placements.length,end:current.placements.length,accepted:accepted.map(a=>({mode:a.mode,added:a.added,chapters:a.chapters})),comparison,baselineAccess:out.baselineAccess,diagnostics,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
