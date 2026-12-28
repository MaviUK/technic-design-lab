/* Research-only actual source role-aware selection. A better silhouette is
 * withheld if it hides already-visible approximate marked feature regions. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),E=require('../car-exact-source-evaluator'),M=require('../car-reviewed-role-projection'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),C=require('../connections'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),End=require('../car-end-surface-cladding'),Directed=require('../car-directed-surface-cladding'),Curved=require('../car-curved-surface-cladding');
const dir=process.argv[2],file=n=>P.join(dir,n),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mate=m=>JSON.stringify([m.type,m.host,m.shaft,m.port,m.stud,m.friction]),log=(key,value)=>console.log(key+' '+JSON.stringify(value)),flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,colourAvailabilityVerified:false,transparentGlassVerified:false};
function guard(s){return s.eligible&&s.guardedViews===3&&s.foreground?.eligible&&s.foreground.guardedViews===3&&s.unscoreableStraightOnViews===0&&s.foreground.unscoreableStraightOnViews===0;}
function merge(l,o,mode,validate=true){const placements=l.placements.concat(o.added);
 const old=l.exteriorSkin??{},appearance={...old.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))},partIds=[...(old.partIds??[]),...o.added.map(p=>p.id)],groups=[...(old.groups??[]),{mode,partIds:o.added.map(p=>p.id),skinIds:o.skins,roots:o.roots}],n={...l,placements,exteriorSkin:{...old,appearance,partIds,groups,addedParts:partIds.length}};
 if(!validate)return n;return auditMerge(l,n,o);
}
function auditMerge(l,n,o){const v=C.validateAssembly(n.placements);if(!v.ok)return null;const before=C.validateAssembly(l.placements),set=new Set(v.mates.map(mate));if(before.mates.some(m=>!set.has(mate(m)))||o.roots.some(r=>r.type?!v.mates.some(m=>Object.entries(r).every(([k,x])=>m[k]===x)):!v.mates.some(m=>m.type==='stud-pin-joint'&&m.shaft===r.id&&m.host===r.host&&m.port===r.port)||!v.mates.some(m=>m.type==='stud-clutch'&&m.shaft===r.id&&m.host===r.tile&&m.stud===r.stud)))return null;
 return {...n,validation:v,bom:C.billOfMaterials(n.placements)};
}
(async()=>{
 const x=JSON.parse(fs.readFileSync(file('real-source-only-refinement.json'))),annotations=JSON.parse(fs.readFileSync(file('real-role-annotations.json'))),start=x.original;A.equal(x.releaseEligible,false);A.equal(x.source.referenceProvenance.calibrated,false);for(const a of annotations.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(file(a.view+'.rgba'))).digest('hex'),a.sourceSha256);
 const prepared=N.prepare(x.target,x.source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,role=M.create(prepared,x.source,annotations,mesh,ground,{orientationStrict:process.env.STRICT_GLAZING_ORIENTATION==='1'}),exact=E.create(prepared,mesh,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(mesh),fv=FV.create(start,prepared,mesh),regions=Shape.regionalReview(start).regions;
 const initial=role.choose(start),sourceOnly=role.score(x.result,initial.roleMap),sourceOnlyGate=role.compare(initial.result,sourceOnly),diagnostics=[],accepted=[];
 let current=start,map=initial.roleMap,score=initial.result,access=null;
 log('BASELINE_ROLES',{parts:start.placements.length,matched:score.matchedPixels,sourceOnlyParts:x.result.placements.length,sourceOnlyRoleGate:sourceOnlyGate.eligible,sourceOnlyMatched:sourceOnly.matchedPixels});
 async function accept(n,o,g,mode,sourceGain){
  const p=current;let q=auditMerge(p,n,o);if(!q||!B.audit(q.placements).complete||!B.verifyRoundTrip(q.placements).unchanged||!start.placements.every((v,i)=>same(v,q.placements[i])))return 'nominal';
  if(!Accuracy.protectExterior(start,q,Skin)||!Accuracy.protectExterior(p,q,Skin)||!Shape.preservesRegions(regions,Shape.regionalReview(q).regions)||!Shape.preservesRegions(Shape.regionalReview(p).regions,Shape.regionalReview(q).regions)||!fv.compare(q).eligible||!FV.create(p,prepared,mesh).compare(q).eligible)return 'protected';
  const source=exact.compare(p,q);if(!guard(source)||!guard(exact.compare(start,q))||!nominal.compare(p,q).eligible||!nominal.compare(start,q).eligible)return 'full-source';
  const roleGate=role.compare(score,g.result),roleOriginal=role.compare(initial.result,g.result);if(!roleGate.eligible||!roleOriginal.eligible)return 'role';
  // Full independent recomputation of the native owner maps, not just the
  // append cache used to rank the proposals.
  const direct=role.score({...q,placements:JSON.parse(JSON.stringify(q.placements))},g.roleMap);A.deepEqual(direct,g.result);
  const screening=clash.screen(p.placements,q.placements);if(!screening.eligible)return 'source-intersections';
  const a=await Access.review({id:'real-role-'+mode+'-'+accepted.length,placements:q.placements},console.log);if(a.report.stats.residualParts||!a.chaptersLdr)return 'access';
  const row={mode,part:o.part??o.parts??null,added:o.added.length,parts:q.placements.length,roleGain:roleGate.gain,sourceGain,role:roleGate,source,sourceClash:screening,addedRoleLabels:g.accepted,chapters:a.report.chapters.length,placementHash:a.placementHash};accepted.push(row);current=q;map=g.roleMap;score=direct;access=a;log('ROLE_ACCEPTED',{mode,parts:q.placements.length,roleGain:roleGate.gain,sourceGain,chapters:a.report.chapters.length,labels:g.accepted});return null;
 }
 // Replay the seven prior additions in their original order, but independently
 // withhold each if the existing source role visibility regresses.
 const prior=x.result.exteriorSkin.groups.slice(start.exteriorSkin.groups.length),byId=new Map(x.result.placements.map(p=>[p.id,p]));A.equal(prior.length,x.accepted.length);
 for(const [i,a] of prior.entries()){
  const o={added:a.partIds.map(id=>byId.get(id)),skins:a.skinIds,roots:a.roots};A(o.added.every(Boolean));const n=merge(current,o,'role-replay-'+i,false),rank=exact.rankAdditions(current,o.added);let reason=null;
  if(!guard(rank)||rank.gain<=0)reason='fixed-source';else{role.primeAppend(current,n);const g=role.choose(n,{retain:map,onlyIds:new Set(o.skins)}),r=role.compare(score,g.result);if(!r.eligible)reason='role-regression';else reason=await accept(n,o,g,'replay-'+i,rank.gain);}
  diagnostics.push({mode:'replay',index:i,parts:o.added.length,accepted:!reason,reason});log('ROLE_REPLAY',diagnostics.at(-1));
 }
 // Independently attached end plates, side/roof plates and curved parts.
 // Fixed source rank permits zero silhouette gain when visible role gains.
 for(const [mode,generate,iterations] of [['end',l=>End.proposals(l,'real-role-end-'+l.placements.length),3],['directed',l=>Directed.proposals(l,'real-role-side-'+l.placements.length),3],['curved',l=>Curved.proposals(l,'real-role-curve-'+l.placements.length).groups,3]]){
  for(let i=0;i<iterations;i++){
   const before=current,options=generate(before),row={mode,iteration:i,parts:before.placements.length,candidates:options.length,exactEligible:0,roleEligible:0,fullChecks:0,rejected:{}};diagnostics.push(row);
   const reject=k=>row.rejected[k]=(row.rejected[k]??0)+1,sourceRank=[];
   for(const o of options){if(before.placements.length+o.added.length>C.MAX){reject('capacity');continue;}const s=exact.rankAdditions(before,o.added);if(!guard(s)){reject('fixed-source');continue;}sourceRank.push({o,s});}
   row.exactEligible=sourceRank.length;sourceRank.sort((a,b)=>b.s.gain-a.s.gain||b.o.span-a.o.span||a.o.added.length-b.o.added.length||a.o.skins[0].localeCompare(b.o.skins[0]));
   // Preserve lower-ranked outline candidates in the role search as well:
   // 96 high source gains + at most 96 evenly spaced remaining candidates.
   const rest=sourceRank.slice(96),selected=sourceRank.slice(0,96).concat(rest.length<=96?rest:Array.from({length:96},(_,k)=>rest[Math.floor(k*rest.length/96)])),ranked=[];
   for(const {o,s} of selected){const n=merge(before,o,'real-role-'+mode,false);try{role.primeAppend(before,n);const g=role.choose(n,{retain:map,onlyIds:new Set(o.skins)}),r=role.compare(score,g.result);if(!r.eligible||r.gain<=0){reject('role-no-gain');continue;}ranked.push({o,s,n,g,r});}catch(e){reject('role-projection');}}
   row.roleEligible=ranked.length;ranked.sort((a,b)=>b.r.gain-a.r.gain||b.s.gain-a.s.gain||a.o.added.length-b.o.added.length);log('ROLE_SEARCH',row);
   for(const {o,s,n,g} of ranked.slice(0,32)){row.fullChecks++;const reason=await accept(n,o,g,mode+'-'+i,s.gain);if(!reason)break;reject(reason);}
   if(current===before)break;
  }
 }
 A(role.compare(initial.result,score).eligible&&guard(exact.compare(start,current)));const out={schema:'technic-real-photo-role-aware-refinement-v1',sourceProvenance:x.sourceProvenance,source:x.source,target:x.target,annotations,original:start,result:current,priorSilhouetteOnlyParts:x.result.placements.length,priorRoleGate:sourceOnlyGate,initialRole:initial.result,initialRoleMap:initial.roleMap,roleMap:map,finalRole:score,roleComparison:role.compare(initial.result,score),sourceComparison:exact.compare(start,current),diagnostics,accepted,access,...flags};
 fs.writeFileSync(file('real-role-aware-refinement.json'),JSON.stringify(out));fs.writeFileSync(file('real-role-aware-refinement.ldr'),B.exportModel(current.placements).ldr);if(access)fs.writeFileSync(file('real-role-aware-chapters.ldr'),access.chaptersLdr);
 log('REAL_ROLE_FINAL',{parts:current.placements.length,original:start.placements.length,accepted:accepted.map(a=>({mode:a.mode,parts:a.parts,roleGain:a.roleGain,sourceGain:a.sourceGain})),source:out.sourceComparison.foreground.views,role:score.views.filter(v=>v.targetPixels),chapters:access?.report.chapters.length??null,priorSourceOnlyRoleGate:sourceOnlyGate.eligible,...flags});
})().catch(e=>{console.error(e);process.exitCode=1});
