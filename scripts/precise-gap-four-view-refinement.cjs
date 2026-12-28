/* Candidate-specific four-photo synthetic refinement. The old exact source,
 * estimated hull depth, source-clash, mate, role and access gates all remain.
 * Gap rank is an additional objective, never a replacement guard. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),N=require('../car-nine-view-evaluation'),Core=require('../car-photo-model'),F=require('./original-four-view-fixtures'),Gap=require('../car-fixed-source-gap-study'),E=require('../car-exact-source-evaluator'),Depth=require('../car-hull-surface-depth'),Assets=require('../car-browser-native-assets'),C=require('../connections'),B=require('../cad-bridge'),Wide=require('../car-wide-surface-cladding-precise'),Directed=require('../car-directed-surface-cladding-precise'),Body=require('../car-scale-bodywork'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Shape=require('../car-shape-review'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access');
const f=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),flags={physicalFitCertified:false,independentCADAccepted:false,releaseEligible:false};
(async()=>{
 const [name,jobFile,oldFile,out]=process.argv.slice(2),j=f(jobFile),r=f(oldFile),start=r.candidate;A(start&&C.validateAssembly(start.placements).ok&&B.audit(start.placements).complete&&r.access.report.stats.residualParts===0);
 const source=structuredClone(j.source),orig=F.create(name),legacy=N.prepare(j.target,source);
 for(const [k,view,img] of [['side','side',orig.sidePixels],['top','top',orig.topPixels],['front','front',orig.endPixels.front],['oppositeEnd','front',orig.endPixels.rear]]){const p=Core.analyse(img,{view,includeMask:true}),runs=Core.foregroundRuns.encode(p);A.deepEqual(source[k].profile.bounds,p.bounds);if(source[k].profile.foregroundRuns)A.deepEqual(source[k].profile.foregroundRuns,runs);source[k].profile.foregroundRuns=runs;}
 const prepared=N.prepare(j.target,source);A.deepEqual(prepared.frames,legacy.frames);A.deepEqual(prepared.registered,legacy.registered);A.equal(prepared.foregroundRegistered.filter(Boolean).length,4);
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=start.mount.groundPlaneStuds??0,exact=E.create(prepared,mesh,ground),gap=Gap.create(prepared,mesh,ground),depth=Depth.ranker(prepared,mesh,ground),nominal=N.sourceEvaluator(prepared),clash=Clash.create(mesh),feature=FV.create(start,prepared,mesh),accepted=[],diagnostics=[],guard=s=>s.eligible&&s.guardedViews===4&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground.unscoreableStraightOnViews===0;
 let current=start,access=r.access;
 for(const [mode,mod,limit] of [['wide',Wide,2],['directed',Directed,2]])for(let pass=0;pass<limit;pass++){
  const prev=current,opt=mod.proposals(prev,'precise-gap-'+name+'-'+mode+'-'+pass),row={mode,pass,parts:prev.placements.length,groups:opt.length,sourceRanked:0,depthRanked:0,fullChecks:0,rejected:{}},reject=k=>row.rejected[k]=(row.rejected[k]??0)+1,ranked=[];diagnostics.push(row);
  for(const o of opt){if(prev.placements.length+o.added.length>C.MAX||o.roots.some(r=>!r.shaft||!r.host)){reject('capacity or root owner');continue;}if(o.added.some(p=>C.place(p).cells.some(c=>!Body.reserveFits(prev,c.box)))){reject('static mechanical reservation');continue;}
   const s=exact.rankAdditions(prev,o.added);if(!guard(s)||s.gain<=0){reject('source rank');continue;}row.sourceRanked++;
   const d=depth.rankAdditions(prev,o.added);if(!d.eligible){reject('estimated hull depth rank');continue;}row.depthRanked++;
   const g=gap.rankAdditions(prev,o.added);if(!g.eligible||g.deepRecovered<=0){reject('fixed deep foreground gap');continue;}ranked.push({o,s,d,g});
  }
  ranked.sort((a,b)=>b.g.deepRecovered-a.g.deepRecovered||b.g.weightedRecovered-a.g.weightedRecovered||b.s.gain-a.s.gain||a.o.added.length-b.o.added.length);console.log('FOUR_VIEW_GAP_RANK '+JSON.stringify(row));
  for(const q of ranked.slice(0,48)){
   row.fullChecks++;const n=mod.merge(prev,q.o);if(!n||!prev.placements.every((v,i)=>same(v,n.placements[i]))||!B.audit(n.placements).complete||!B.verifyRoundTrip(n.placements).unchanged){reject('nominal/native identity');continue;}
   if(!Accuracy.protectExterior(start,n,Skin)||!Accuracy.protectExterior(prev,n,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(n).regions)||!feature.compare(n).eligible||!FV.create(prev,prepared,mesh).compare(n).eligible){reject('regions/features');continue;}
   const s=exact.compare(prev,n),d=depth.compare(prev,n),g=gap.compare(prev,n);if(!guard(s)||!guard(exact.compare(start,n))||!d.eligible||!depth.compare(start,n).eligible||!g.eligible||!gap.compare(start,n).eligible||!nominal.compare(prev,n).eligible){reject('complete source/depth/gap');continue;}
   const cl=clash.screen(prev.placements,n.placements);if(!cl.eligible){reject('changed native source triangles');continue;}
   const a=await Access.review({id:'precise-gap-'+name+'-'+mode+'-'+pass,placements:n.placements},console.log);if(a.report.stats.residualParts||!a.chaptersLdr){reject('instruction replay');continue;}
   const item={mode,pass,parts:n.placements.length,added:q.o.added.length,existingStudRoots:q.o.roots.filter(r=>r.type==='stud-clutch'&&prev.placements.some(p=>p.id===r.shaft)).length,source:s,depth:d,gap:g,sourceClash:cl,chapters:a.report.chapters.length};accepted.push(item);current=n;access=a;console.log('FOUR_VIEW_GAP_ACCEPT '+JSON.stringify({name,mode,parts:item.parts,added:item.added,existingStudRoots:item.existingStudRoots,deepRecovered:g.deepRecovered,chapters:item.chapters}));break;
  }
  if(current===prev)break;
 }
 const result={schema:'technic-precise-four-view-gap-research-v1',name,start,result:current,candidate:accepted.length?current:null,source,target:j.target,accepted,diagnostics,access,sourceComparison:exact.compare(start,current),depthComparison:depth.compare(start,current),gapComparison:gap.compare(start,current),...flags};
 A(guard(result.sourceComparison)&&result.depthComparison.eligible&&result.gapComparison.eligible&&access.report.stats.residualParts===0&&access.chaptersLdr);
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(result));fs.writeFileSync(P.join(out,'candidate.ldr'),B.exportModel(current.placements).ldr);fs.writeFileSync(P.join(out,'chapters.ldr'),access.chaptersLdr);
 console.log('FOUR_VIEW_GAP_FINAL '+JSON.stringify({name,before:start.placements.length,after:current.placements.length,accepted:accepted.length,source:result.sourceComparison.foreground.views,depth:result.depthComparison.views,gap:result.gapComparison.rows.map(r=>[r.id,r.before.deep,r.after.deep]),chapters:access.report.chapters.length,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1});
