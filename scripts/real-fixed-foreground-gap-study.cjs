/* Research-only long-roof body completion after verified native window roots.
 * Preserve all original photo masks, prior role owners, exact source geometry,
 * nominal mates and instruction replay. No fabricated overhead or material claim. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),N=require('../car-nine-view-evaluation'),E=require('../car-exact-source-evaluator'),Role=require('../car-reviewed-role-projection'),Guard=require('../car-cabin-role-depth-guard'),Assets=require('../car-browser-native-assets'),B=require('../cad-bridge'),C=require('../connections'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Wide=require('../car-wide-surface-cladding-precise'),End=require('../car-end-surface-cladding'),Directed=require('../car-directed-surface-cladding-precise'),Curved=require('../car-curved-surface-cladding'),Body=require('../car-scale-bodywork'),Gap=require('../car-fixed-source-gap-study');
const dir=process.argv[2],file=n=>P.join(dir,n),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),mate=m=>JSON.stringify([m.type,m.shaft,m.host,m.port,m.stud,m.friction]),log=(key,value)=>console.log(key+' '+JSON.stringify(value)),flags={releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false,calibrated:false,overheadMissing:true,colourAvailabilityVerified:false,transparentGlassVerified:false};
function guard(s){return s.eligible&&s.guardedViews===3&&s.foreground?.eligible&&s.foreground.guardedViews===3&&s.unscoreableStraightOnViews===0&&s.foreground.unscoreableStraightOnViews===0;}
function preview(l,o,mode){
 const old=l.exteriorSkin??{},appearance={...old.appearance,...Object.fromEntries(o.skins.map(id=>[id,'body']))},partIds=[...(old.partIds??[]),...o.added.map(p=>p.id)],groups=[...(old.groups??[]),{mode,partIds:o.added.map(p=>p.id),skinIds:o.skins,roots:o.roots}];
 return {...l,placements:l.placements.concat(o.added),exteriorSkin:{...old,appearance,partIds,groups,addedParts:partIds.length}};
}
function merge(l,n,o){
 const v=C.validateAssembly(n.placements);if(!v.ok)return null;const before=C.validateAssembly(l.placements),set=new Set(v.mates.map(mate));
 if(before.mates.some(m=>!set.has(mate(m)))||o.roots.some(r=>r.type?!v.mates.some(m=>Object.entries(r).every(([k,x])=>m[k]===x)):!v.mates.some(m=>m.type==='stud-pin-joint'&&m.shaft===r.id&&m.host===r.host&&m.port===r.port)||!v.mates.some(m=>m.type==='stud-clutch'&&m.shaft===r.id&&m.host===r.tile&&m.stud===r.stud)))return null;
 return {...n,validation:v,bom:C.billOfMaterials(n.placements)};
}
(async()=>{
 const original=JSON.parse(fs.readFileSync(file('real-provisional-build.json'))),a=JSON.parse(fs.readFileSync(file('real-role-annotations.json'))),x=JSON.parse(fs.readFileSync(file('real-combined-cabin-body-study.json'))),start=x.result;
 A.equal(start.placements.length,567);A.equal(x.accepted.length,14);A(x.narrowVerticalTiles&&x.sourceComparison.eligible&&x.comparison.eligible&&x.access.report.stats.residualParts===0);for(const f of a.views)A.equal(crypto.createHash('sha256').update(fs.readFileSync(file(f.view+'.rgba'))).digest('hex'),f.sourceSha256);
 const prepared=N.prepare(x.target,x.source),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,depth=Guard.create(original.base,x.source,a,x.guide,prepared),role=Role.create(prepared,x.source,a,mesh,ground,{orientationStrict:true,cabinDepthGuard:depth,narrowVerticalGlazing:true,narrowVerticalTiles:true}),exact=E.create(prepared,mesh,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(mesh),fv=FV.create(start,prepared,mesh),origRole=role.choose(original.result),initial=role.score(start,x.roleMap),gaps=Gap.create(prepared,mesh,ground);
 A.deepEqual(initial,x.finalRole);A.deepEqual(initial.views.filter(v=>v.role==='glass').map(v=>[v.view,v.matchedPixels]),[['left',21],['front',162],['rear',0]]);A(guard(exact.compare(original.result,start))&&role.compare(origRole.result,initial).eligible);
 let current=start,map=x.roleMap,score=initial,access=x.access;const accepted=[],diagnostics=[];
 for(const [mode,generate,limit] of [
  ['precise-wide',l=>Wide.proposals(l,'precise-wide-'+l.placements.length),4],
  ['precise-directed',l=>Directed.proposals(l,'precise-directed-'+l.placements.length),5]
 ])for(let pass=0;pass<limit;pass++){
  const prev=current,previousFV=FV.create(prev,prepared,mesh),prevRegions=Shape.regionalReview(prev).regions,groups=generate(prev),ranked=[],row={mode,pass,parts:prev.placements.length,groups:groups.length,ranked:0,roleEligible:0,fullChecks:0,rejected:{}};diagnostics.push(row);const reject=k=>row.rejected[k]=(row.rejected[k]??0)+1;
  for(const o of groups){if(prev.placements.length+o.added.length>C.MAX){reject('capacity');continue;}if(o.roots.some(r=>!r.shaft||!r.host)){reject('missing exact root owner');continue;}if(o.added.some(p=>C.place(p).cells.some(c=>!Body.reserveFits(prev,c.box)))){reject('static mechanical reservation');continue;}const s=exact.rankAdditions(prev,o.added);if(!guard(s)||s.gain<=0){reject('fixed source rank');continue;}ranked.push({o,s});}
  ranked.sort((a,b)=>b.s.gain-a.s.gain||a.o.added.length-b.o.added.length||a.o.skins[0].localeCompare(b.o.skins[0]));row.ranked=ranked.length;
  // Try the best source gains plus a distributed sample, not only dense cladding.
  const rest=ranked.slice(64),sample=ranked.slice(0,64).concat(rest.length<=48?rest:Array.from({length:48},(_,i)=>rest[Math.floor(i*rest.length/48)])),viable=[];
  for(const {o,s} of sample){const candidate=preview(prev,o,'role-protected-'+mode);try{
   const g=gaps.rankAdditions(prev,o.added);if(!g.eligible||g.deepRecovered<=0){reject('no deep foreground gap recovered');continue;}role.primeAppend(prev,candidate);
   const keep=role.score(candidate,map),keepGuard=role.compare(score,keep);if(!keepGuard.eligible){reject('existing role owner loss');continue;}
   const assigned=role.choose(candidate,{retain:map,onlyIds:new Set(o.skins)}),gain=role.compare(score,assigned.result),choice=gain.eligible?{result:assigned.result,roleMap:assigned.roleMap,roleGain:gain.gain,labels:assigned.accepted}:{result:keep,roleMap:map,roleGain:keepGuard.gain,labels:[]};
   if(!role.compare(initial,choice.result).eligible||!role.compare(origRole.result,choice.result).eligible){reject('prior role regression');continue;}
   viable.push({o,s,candidate,choice,g});}catch(e){reject('role projection');}
  }
  viable.sort((a,b)=>b.g.deepRecovered-a.g.deepRecovered||b.g.weightedRecovered-a.g.weightedRecovered||b.s.gain-a.s.gain||b.choice.roleGain-a.choice.roleGain||a.o.added.length-b.o.added.length);row.roleEligible=viable.length;log('BODY_GAP_RANK',row);
  for(const {o,s,candidate,choice,g} of viable.slice(0,48)){
   row.fullChecks++;const n=merge(prev,candidate,o);
   if(!n||!start.placements.every((v,i)=>same(v,n.placements[i]))||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){reject('nominal/native identity');continue;}
   if(!Accuracy.protectExterior(start,n,Skin)||!Accuracy.protectExterior(prev,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(n).regions)||!Shape.preservesRegions(prevRegions,Shape.regionalReview(n).regions)||!fv.compare(n).eligible||!previousFV.compare(n).eligible){reject('regional/features');continue;}
   const fixed=[exact.compare(prev,n),exact.compare(start,n),exact.compare(original.result,n)];if(!fixed.every(guard)||!nominal.compare(prev,n).eligible||!nominal.compare(start,n).eligible||!gaps.compare(prev,n).eligible||!gaps.compare(start,n).eligible){reject('complete fixed source');continue;}
   const sc=clash.screen(prev.placements,n.placements);if(!sc.eligible){reject('changed source triangles');continue;}
   const rebuiltRole=role.score(n,choice.roleMap);if(!same(rebuiltRole,choice.result)||!role.compare(score,rebuiltRole).eligible){reject('exact role parity');continue;}
   const review=await Access.review({id:'role-protected-body-'+mode+'-'+pass,placements:n.placements},console.log);if(review.report.stats.residualParts||!review.chaptersLdr){reject('instruction replay');continue;}
   current=n;map=choice.roleMap;score=rebuiltRole;access=review;const item={mode,pass,part:o.part??o.parts,added:o.added.length,parts:n.placements.length,sourceGain:s.gain,roleGain:choice.roleGain,gap:g,existingStudRoots:o.roots.filter(r=>r.type==='stud-clutch'&&prev.placements.some(p=>p.id===r.shaft)).length,labels:choice.labels,source:fixed[0],sourceClash:sc,chapters:review.report.chapters.length};accepted.push(item);log('BODY_GAP_ACCEPT',{mode,pass,parts:item.parts,added:item.added,sourceGain:item.sourceGain,roleGain:item.roleGain,deepRecovered:item.gap.deepRecovered,existingStudRoots:item.existingStudRoots,chapters:item.chapters});break;
  }
  if(current===prev)break;
 }
 const result={schema:'technic-real-fixed-foreground-gap-study-v1',narrowVerticalGlazing:true,narrowVerticalTiles:true,start,result:current,guide:x.guide,cabinPlan:x.cabinPlan,source:x.source,target:x.target,initialRole:initial,initialRoleMap:x.roleMap,finalRole:score,roleMap:map,accepted,diagnostics,access,gapComparison:gaps.compare(start,current),sourceComparison:exact.compare(start,current),comparison:role.compare(initial,score),...flags};A(result.gapComparison.eligible&&guard(result.sourceComparison)&&result.comparison.eligible&&access.report.stats.residualParts===0&&access.chaptersLdr);
 fs.writeFileSync(file('real-fixed-foreground-gap-study.json'),JSON.stringify(result));fs.writeFileSync(file('real-fixed-foreground-gap-study.ldr'),B.exportModel(current.placements).ldr);fs.writeFileSync(file('real-fixed-foreground-gap-chapters.ldr'),access.chaptersLdr);
 log('BODY_GAP_FINAL',{parts:current.placements.length,accepted:accepted.map(x=>({mode:x.mode,added:x.added,sourceGain:x.sourceGain,roleGain:x.roleGain})),source:result.sourceComparison.foreground.views,gap:result.gapComparison,glass:score.views.filter(v=>v.role==='glass').map(v=>[v.view,v.matchedPixels]),chapters:access.report.chapters.length,...flags});
})().catch(e=>{console.error(e);process.exitCode=1});
