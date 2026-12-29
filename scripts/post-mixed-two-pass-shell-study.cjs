'use strict';
/* Source-only exact multi-host native stock bridge additions. Every old
 * root is replayed, old base and feature roles retained, raw silhouette
 * improvements and native source geometry verified before held-out cameras. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Project=require('../cad-fixed-projection'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Mount=require('../car-wheel-mount'),FV=require('../car-fascia-visibility'),Shape=require('../car-shape-review'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Depth=require('../car-hull-surface-depth'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),H=require('../car-access-sha256');
const Broad=require('../car-selected-broad-shell'),Support=require('../car-nominal-support-paths');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}


(async()=>{
 const [roadDir,crossDir,estateDir,wideDir,mixedDir,altDir,out]=process.argv.slice(2),read=(dir,name)=>JSON.parse(fs.readFileSync(P.join(dir,name+'.json'))),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A.equal(mesh.size,100);
 const jobs=[['roadster',read(roadDir,'foreground-job'),read(P.join(mixedDir,'roadster'),'result'),684],['crossover',read(crossDir,'foreground-job'),read(P.join(wideDir,'crossover'),'result'),883],['estate',read(estateDir,'original-job'),read(P.join(mixedDir,'estate'),'result'),634]];
 const reports=[];fs.mkdirSync(out,{recursive:true});
 for(const [name,job,prior,count] of jobs){
   const first=prior.candidate;A.equal(first.placements.length,count);A.equal(prior.access.report.stats.residualParts,0);A(same(prior.access.placements,first.placements));
   let parent=first,result=prior;const stages=[];
   // A bounded repeat. Holdout information never enters the solver or the
   // stopping criterion; it is computed independently only after all stages.
   for(let stage=1;stage<=2;stage++){
     const h=H.hash(JSON.stringify(parent.placements)),r=await Broad.run({...job,parent,strategy:'portfolio'},mesh,msg=>console.log(name+' stage '+stage+' '+msg));
     const row={stage,starting:parent.placements.length,ending:r.candidate?.placements.length??null,reason:r.summary.reason??null,deep:r.summary.gap?.deepRecovered??null,diagnostics:r.summary.diagnostics};stages.push({row,parent,result:r});
     if(!r.candidate){A(require('../car-broad-shell-evidence').withheld({...job,parent},r));break;}
     A(require('../car-broad-shell-evidence').verify({...job,parent},r));A(H.hash(JSON.stringify(parent.placements))===h);A(same(r.candidate.placements.slice(0,parent.placements.length),parent.placements));A(r.summary.gap.deepRecovered>0);A(r.access.report.stats.residualParts===0);
     parent=r.candidate;result=r;
   }
   const roots=job.base.placements.map(p=>p.id);for(const t of stages){if(t.result.candidate){t.row.independent=independent(name,t.parent,t.result.candidate,mesh);const a=Support.graph(t.parent.placements,roots),b=Support.graph(t.result.candidate.placements,roots,a.targets);t.risk={roots,targets:a.targets,summary:Support.compare(a,b),physicalFitCertified:false};t.row.supportNonRegression=t.risk.summary.nonRegression;}}
   const alternative=read(P.join(altDir,name),'result').candidate,alternativeComparison=parent!==first?independent(name,alternative,parent,mesh):null;const old=Support.graph(first.placements,roots),risk=Support.compare(old,Support.graph(parent.placements,roots,old.targets)),final=parent!==first?independent(name,first,parent,mesh):null,eligible=risk.nonRegression&&!!final?.eligible&&stages.filter(t=>t.result.candidate).every(t=>t.row.independent.eligible&&t.row.supportNonRegression),report={name,starting:count,final:parent.placements.length,stages:stages.map(t=>t.row),finalIndependent:final,alternativeComparison,alternativeParts:alternative.placements.length,eligible,...flags};
   if(eligible){
     const dir=P.join(out,name),source=job.source;fs.mkdirSync(dir,{recursive:true});
     fs.writeFileSync(P.join(dir,'support-cuts.json'),JSON.stringify({roots,targets:old.targets,summary:risk,physicalFitCertified:false}));fs.writeFileSync(P.join(dir,'model.json'),JSON.stringify({profile:name,profiles:{side:source.side.profile,top:source.top.profile,endProfiles:{front:source.front.profile,rear:source.oppositeEnd.profile}},result:first,target:job.target}));
     fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:parent,incumbent:first}));fs.writeFileSync(P.join(dir,'provisional-chapters.ldr'),result.access.chaptersLdr);
     fs.writeFileSync(P.join(dir,'result.json'),JSON.stringify(result));fs.writeFileSync(P.join(dir,'stages.json'),JSON.stringify(stages.map(t=>t.result)));report.accepted=parent.placements.length;for(const t of stages.filter(x=>x.result.candidate)){const d=P.join(dir,'stage-'+t.row.stage);fs.mkdirSync(d,{recursive:true});fs.writeFileSync(P.join(d,'support-cuts.json'),JSON.stringify(t.risk));fs.writeFileSync(P.join(d,'model.json'),JSON.stringify({profile:name,profiles:{side:source.side.profile,top:source.top.profile,endProfiles:{front:source.front.profile,rear:source.oppositeEnd.profile}},result:t.parent,target:job.target}));fs.writeFileSync(P.join(d,'large-study.json'),JSON.stringify({candidate:t.result.candidate,incumbent:t.parent}));fs.writeFileSync(P.join(d,'provisional-chapters.ldr'),t.result.access.chaptersLdr);}
   }
   reports.push(report);console.log('BOUNDED_POST_MIXED_SHELL '+JSON.stringify({...report,stages:report.stages.map(s=>({stage:s.stage,starting:s.starting,ending:s.ending,reason:s.reason,deep:s.deep,independent:s.independent?.eligible,supportNonRegression:s.supportNonRegression}))}));
 }
 fs.writeFileSync(P.join(out,'report.json'),JSON.stringify({reports,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1;});
