'use strict';
/* Source-only exact multi-host native stock bridge additions. Every old
 * root is replayed, old base and feature roles retained, raw silhouette
 * improvements and native source geometry verified before held-out cameras. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Project=require('../cad-fixed-projection'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Mount=require('../car-wheel-mount'),FV=require('../car-fascia-visibility'),Shape=require('../car-shape-review'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Depth=require('../car-hull-surface-depth'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),H=require('../car-access-sha256');
const Broad=require('../car-selected-broad-shell'),Support=require('./nominal-support-paths.cjs');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression) ,...flags};
}


const gated=s=>s?.eligible&&s.guardedViews===4&&s.unscoreableStraightOnViews===0&&s.foreground?.eligible&&s.foreground.guardedViews===4&&s.foreground.unscoreableStraightOnViews===0;
(async()=>{
 const [roadDir,crossDir,estateDir,postDir,out]=process.argv.slice(2),read=(dir,name)=>JSON.parse(fs.readFileSync(P.join(dir,name+'.json'))),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A.equal(mesh.size,95);const jobs=[['roadster',read(roadDir,'foreground-job'),read(P.join(postDir,'roadster'),'result'),654],['crossover',read(crossDir,'foreground-job'),read(P.join(postDir,'crossover'),'result'),865],['estate',read(estateDir,'original-job'),read(P.join(postDir,'estate'),'result'),610]],reports=[];
 fs.mkdirSync(out,{recursive:true});
 for(const [name,job,prior,count] of jobs){
   const start=prior.candidate;A.equal(start.placements.length,count);A(same(start.placements.slice(0,job.base.placements.length),job.base.placements));const roots=job.base.placements.map(p=>p.id),base=Support.graph(start.placements,roots),prep=N.prepare(job.target,job.source),ground=start.mount.groundPlaneStuds,exact=Exact.create(prep,mesh,ground),nominal=N.sourceEvaluator(prep),gap=require('../car-fixed-source-gap-study').create(prep,mesh,ground),depth=Depth.ranker(prep,mesh,ground),roles=FV.create(start,prep,mesh),glass=Broad.makeGlassGuard(start,prep,mesh),clash=Clash.create(mesh),diagnostics=[],accepted=[];
   let parent=start,g=base;console.log('SUPPORT_BASE '+JSON.stringify({name,roots:roots.length,targets:base.targets.length,summary:{...base.summary,vulnerablePartTargets:base.summary.vulnerablePartTargets.length,vulnerableMateTargets:base.summary.vulnerableMateTargets.length},largestCuts:base.cuts.slice().sort((a,b)=>b.count-a.count).slice(0,5).map(c=>({id:c.id,type:c.type,count:c.count}))}));
   for(let pass=0;pass<2;pass++){
     const proposals=Support.proposals(parent,g,'support-loop-'+parent.placements.length+'-'+pass,{limit:180}),d={pass,...proposals.stats,rejected:{},ranked:0,full:0},reject=k=>d.rejected[k]=(d.rejected[k]??0)+1;diagnostics.push(d);
     const ranked=[];for(const o of proposals.groups){
       if(!Mount.screenCladding(parent,o.added).ok){reject('static wheel reserve');continue;}
       if(!nominal.rankAdditions(parent,o.added).eligible||!gated(exact.rankAdditions(parent,o.added))){reject('raw source or nominal envelope regression');continue;}
       if(!depth.rankAdditions(parent,o.added).eligible||!gap.rankAdditions(parent,o.added).eligible){reject('estimated depth or occupied gap regression');continue;}
       ranked.push(o);
     }
     ranked.sort((a,b)=>b.risk.part-a.risk.part||b.risk.count-a.risk.count||a.added.length-b.added.length||a.n-b.n||a.added[0].id.localeCompare(b.added[0].id));d.ranked=ranked.length;
     let next=null;for(const o of ranked.slice(0,60)){d.full++;
       const c=Support.merge(parent,g,o);if(!c){reject('exact nominal seats or old mates');continue;}
       const q=Support.graph(c.placements,roots,base.targets),gain=Support.compare(g,q);if(!gain.eligible){reject('exact root path improvement');continue;}
       if(!gated(exact.compare(parent,c))||!gated(exact.compare(start,c))||!nominal.compare(parent,c).eligible||!nominal.compare(start,c).eligible||!depth.compare(parent,c).eligible||!depth.compare(start,c).eligible||!gap.compare(start,c).eligible){reject('full source/depth regression');continue;}
       if(!Accuracy.protectExterior(start,c,Skin)||!Shape.preservesRegions(Shape.regionalReview(start).regions,Shape.regionalReview(c).regions)||!roles.compare(c).eligible||!glass(c).eligible){reject('protected regional shape or visible features');continue;}
       const sourceClash=clash.screen(parent.placements,c.placements);if(!sourceClash.eligible){reject('new native source triangle collision');continue;}
       next={c,q,gain,o,sourceClash};break;
     }
     if(!next)break;
     accepted.push({pass,added:next.o.added,roots:next.o.roots,hosts:next.o.hosts,braces:next.o.braces,gain:next.gain.gain,sourceClash:next.sourceClash});parent=next.c;g=next.q;
   }
   const initial=Support.graph(start.placements,roots,base.targets),topology=Support.compare(initial,g),report={name,starting:count,ending:parent.placements.length,topology,diagnostics,accepted,independent:null,acceptedResult:null,...flags};const dir=P.join(out,name);fs.mkdirSync(dir,{recursive:true});
   fs.writeFileSync(P.join(dir,'support-cuts.json'),JSON.stringify({roots,targets:base.targets,before:initial.cuts,after:g.cuts,summary:topology,physicalFitCertified:false}));
   if(parent!==start&&topology.eligible){
     const known=independent(name,start,parent,mesh);report.independent=known;
     const access=await Access.review({id:'support-loop-'+H.hash(JSON.stringify(start.placements)).slice(0,16),placements:parent.placements},msg=>console.log(name+' '+msg));
     const source=exact.compare(start,parent),gapProof=gap.compare(start,parent),depthProof=depth.compare(start,parent),sequence=access.report.stats.residualParts===0&&access.report.stats.removedParts===parent.placements.length&&!!access.chaptersLdr&&same(B.parseLdr(access.chaptersLdr).inventory,access.report.nativeInventory)&&access.placementHash===H.hash(JSON.stringify(parent.placements));report.sequence={complete:sequence,chapters:access.report.chapters.length};report.source=source;report.gap=gapProof;report.depth=depthProof;
     if(known.eligible&&sequence&&gated(source)&&gapProof.eligible&&depthProof.eligible){
       const data=job.source;fs.writeFileSync(P.join(dir,'model.json'),JSON.stringify({profile:name,profiles:{side:data.side.profile,top:data.top.profile,endProfiles:{front:data.front.profile,rear:data.oppositeEnd.profile}},result:start,target:job.target}));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:parent,incumbent:start}));fs.writeFileSync(P.join(dir,'provisional-chapters.ldr'),access.chaptersLdr);fs.writeFileSync(P.join(dir,'result.json'),JSON.stringify({candidate:parent,access,summary:report,...flags}));report.acceptedResult=parent.placements.length;
     }
   }
   const small=x=>({...x,vulnerablePartTargets:x.vulnerablePartTargets.length,vulnerableMateTargets:x.vulnerableMateTargets.length});reports.push(report);console.log('SUPPORT_LOOP_STUDY '+JSON.stringify({...report,topology:{...topology,before:small(topology.before),after:small(topology.after)}}));
 }
 fs.writeFileSync(P.join(out,'report.json'),JSON.stringify({reports,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1;});
