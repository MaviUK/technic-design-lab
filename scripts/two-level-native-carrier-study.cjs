'use strict';
/* Two-level native rooted carrier feasibility. The four actual source pictures
 * alone are used for ranking. All independent views follow selection. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Assets=require('../car-browser-native-assets'),Exact=require('../car-exact-source-evaluator'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Mount=require('../car-wheel-mount'),FV=require('../car-fascia-visibility'),Shape=require('../car-shape-review'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Depth=require('../car-hull-surface-depth'),Broad=require('../car-selected-broad-shell'),H=require('../car-access-sha256'),I=require('../car-direct-instruction-evidence'),Gap=require('../car-fixed-source-gap-study'),Support=require('../car-nominal-support-paths'),Front=require('../car-finished-front-steering-contract'),Engine=require('./two-level-native-carriers.cjs');
const flags={physicalFitCertified:false,independentCADAccepted:false,releaseEligible:false,heldOutUsedForSelection:false,transparentGlassVerified:false},hash=v=>H.hash(JSON.stringify(v)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),gain=s=>s.foreground.views.reduce((n,v)=>n+v.after-v.before,0)/4;
(async()=>{
 const [jobFile,parentFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),start=JSON.parse(fs.readFileSync(parentFile)).candidate,mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A(start.placements.length>500&&C.validateAssembly(start.placements).ok&&B.audit(start.placements).complete&&B.verifyRoundTrip(start.placements).unchanged);fs.mkdirSync(out,{recursive:true});
 const roots=job.base.placements.map(p=>p.id),originalGraph=Support.graph(start.placements,roots),p=N.prepare(job.target,job.source),ground=start.mount.groundPlaneStuds,exact=Exact.create(p,mesh,ground),nominal=N.sourceEvaluator(p),depth=Depth.ranker(p,mesh,ground),gap=Gap.create(p,mesh,ground),roles=FV.create(start,p,mesh,{protectEstimated:true}),glass=Broad.makeGlassGuard(start,p,mesh),clash=Clash.create(mesh),regions=Shape.regionalReview(start).regions,steps=[],accepted=[];
 let current=start,access=null;
 for(let pass=0;pass<2;pass++){
  const prior=current,portfolio=Engine.proposals(prior,'native-dual-level-'+pass+'-'+prior.placements.length),stats={pass,starting:prior.placements.length,portfolio:portfolio.stats,ranked:0,rejected:{}};steps.push(stats);const reject=k=>stats.rejected[k]=(stats.rejected[k]??0)+1,ranked=[];
  for(const o of portfolio.groups){
   if(prior.placements.length+o.added.length>C.MAX||!Mount.screenCladding(prior,o.added).ok){reject('reserved volume/capacity');continue;}
   const proxy=nominal.rankAdditions(prior,o.added),source=exact.rankAdditions(prior,o.added),d=depth.rankAdditions(prior,o.added),g=gap.rankAdditions(prior,o.added);
   if(!proxy.eligible||!Front.gated(source)||gain(source)<=0||!d.eligible||!g.eligible||g.deepRecovered<=0){reject('source outline/depth');continue;}
   ranked.push({o,source,d,g});
  }
  ranked.sort((a,b)=>b.g.deepRecovered-a.g.deepRecovered||gain(b.source)-gain(a.source)||b.d.gain-a.d.gain||a.o.added.length-b.o.added.length);stats.ranked=ranked.length;
  console.log('TWO_LEVEL_PORTFOLIO '+JSON.stringify(stats));
  const counts=new Map(),shortlist=ranked.filter(r=>{const m=counts.get(r.o.part)??0;counts.set(r.o.part,m+1);return m<20;});
  for(const {o} of shortlist){
   const c=Engine.merge(prior,o,pass);if(!c){reject('exact root DAG / native mates');continue;}
   const s=exact.compare(prior,c),whole=exact.compare(start,c),g=gap.compare(start,c);
   if(!Front.gated(s)||gain(s)<=0||!Front.gated(whole)||!g.eligible||g.deepRecovered<=0||!nominal.compare(prior,c).eligible||!nominal.compare(start,c).eligible||!depth.compare(start,c).eligible||!roles.compare(c).eligible||!glass(c).eligible||!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(regions,Shape.regionalReview(c).regions)){reject('whole source/roles/contours');continue;}
   const risk=Support.compare(originalGraph,Support.graph(c.placements,roots,originalGraph.targets));if(!risk.nonRegression||!clash.screen(prior.placements,c.placements).eligible||!clash.screen(start.placements,c.placements).eligible){reject('source clash or retained support');continue;}
   const q=await Access.review({id:'native-two-level-'+pass+'-'+hash(c.placements).slice(0,12),placements:c.placements},console.log);
   if(q.report.status!==Access.complete||q.report.stats.residualParts!==0||q.report.stats.removedParts!==c.placements.length||q.placementHash!==hash(c.placements)||!same(q.placements,c.placements)||!same(B.parseLdr(q.chaptersLdr).inventory,q.report.nativeInventory)){reject('complete provisional extraction');continue;}
   current=c;access=q;const a={pass,starting:prior.placements.length,ending:c.placements.length,part:o.part,skinIds:o.skins,rootIds:o.rootIds,layers:o.layer,deepRecovered:g.deepRecovered,chapters:q.report.chapters.length};accepted.push(a);stats.accepted=a;console.log('TWO_LEVEL_ACCEPT '+JSON.stringify(a));break;
  }
  if(current===prior)break;
 }
 const report={schema:'technic-native-two-level-carrier-study-v1',starting:start.placements.length,ending:current.placements.length,steps,accepted,...flags};fs.writeFileSync(P.join(out,'study.json'),JSON.stringify(report));console.log('TWO_LEVEL_RESULT '+JSON.stringify(report));if(!accepted.length){fs.writeFileSync(P.join(out,'withheld.json'),JSON.stringify(report));return;}
 A(same(current.placements.slice(0,start.placements.length),start.placements)&&access.placementHash===hash(current.placements)&&clash.screen(start.placements,current.placements).eligible);
 const result={candidate:current,access,instructionEvidence:I.build(current,access,p,mesh),summary:{...report,source:exact.compare(start,current),gap:gap.compare(start,current),risk:Support.compare(originalGraph,Support.graph(current.placements,roots,originalGraph.targets)),placementHash:hash(current.placements),chapters:access.report.chapters.length},...flags};fs.writeFileSync(P.join(out,'result.json'),JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});