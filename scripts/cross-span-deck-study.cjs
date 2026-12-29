'use strict';
/* Source-only exact multi-host native stock bridge additions. Every old
 * root is replayed, old base and feature roles retained, raw silhouette
 * improvements and native source geometry verified before held-out cameras. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Project=require('../cad-fixed-projection'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Mount=require('../car-wheel-mount'),FV=require('../car-fascia-visibility'),Shape=require('../car-shape-review'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Depth=require('../car-hull-surface-depth'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),H=require('../car-access-sha256');
const Bridge=require('../car-selected-cross-span-deck');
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
 const [roadDir,crestDir,crossDir,stockDir,estateDir,approvedDir,atlasDir,out]=process.argv.slice(2),read=(dir,name)=>JSON.parse(fs.readFileSync(P.join(dir,name+'.json'))),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 A.equal(mesh.size,95);const road=read(roadDir,'foreground-job'),crest=read(crestDir,'selected-result'),crossJob=read(crossDir,'foreground-job'),cross=read(approvedDir,'result'),estateJob=read(estateDir,'original-job'),estate=read(estateDir,'worker-result');A.equal(crest.candidate.placements.length,625);A.equal(cross.candidate.placements.length,832);A.equal(estate.candidate.placements.length,543);
 const reports=[];fs.mkdirSync(out,{recursive:true});
 for(const [name,job,prior] of [['roadster',road,crest],['crossover',crossJob,cross],['estate',estateJob,estate]]){
  const parent=prior.candidate,atlas=read(atlasDir,name==='crossover'?'crossover-after':name);A.equal(atlas.placementHash,H.hash(JSON.stringify(parent.placements)));A(prior.access.report.stats.residualParts===0&&same(prior.access.placements,parent.placements)&&H.hash(JSON.stringify(parent.placements))===prior.access.placementHash);
  A(Bridge.canAttempt({...job,parent}),'Frozen source gate unavailable '+name);
  const r=await Bridge.run({...job,parent},mesh,msg=>console.log(name+' '+msg)),report={name,starting:parent.placements.length,proposed:r.candidate?.placements.length??null,reason:r.summary?.reason??null,diagnostics:r.summary?.diagnostics,source:r.summary?.source,gap:r.summary?.gap,access:r.summary?.access,independent:null,accepted:null,...flags};
  if(r.candidate){A(r.candidate.placements.length>parent.placements.length);A(same(r.candidate.placements.slice(0,parent.placements.length),parent.placements));A(r.summary.gap.eligible&&r.summary.gap.deepRecovered>0);A(r.candidate.researchCrossSpanDeck.groups.every(g=>g.roots.every(x=>x.shaft&&x.host&&x.type)));report.independent=independent(name,parent,r.candidate,mesh);if(report.independent.eligible){
   const dir=P.join(out,name);fs.mkdirSync(dir,{recursive:true});const source=job.source,model={profile:name,profiles:{side:source.side.profile,top:source.top.profile,endProfiles:{front:source.front.profile,rear:source.oppositeEnd.profile}},result:parent,target:job.target};
   fs.writeFileSync(P.join(dir,'model.json'),JSON.stringify(model));fs.writeFileSync(P.join(dir,'large-study.json'),JSON.stringify({candidate:r.candidate,incumbent:parent}));fs.writeFileSync(P.join(dir,'provisional-chapters.ldr'),r.access.chaptersLdr);fs.writeFileSync(P.join(dir,'result.json'),JSON.stringify(r));report.accepted=r.candidate.placements.length;
  }}
  reports.push(report);console.log('CROSS_SPAN_DECK '+JSON.stringify(report));
 }
 fs.writeFileSync(P.join(out,'report.json'),JSON.stringify({reports,...flags}));
})().catch(e=>{console.error(e);process.exitCode=1;});
