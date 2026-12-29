'use strict';
/* Frozen four untraced original pickup photographs. Test alternative upper
 * support architecture without changing the mounted seed or claiming fit. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),root=P.resolve(__dirname,'..'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Support=require('../car-nominal-support-paths'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),Fascia=require('../car-fascia'),Figure=require('../car-fascia-replacement'),FV=require('../car-fascia-visibility'),Clash=require('../cad-graft-source-clash'),Access=require('../car-candidate-access'),Shape=require('../car-shape-review'),Repeat=require('../car-large-body-repeat');
const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleBefore:p.roles,roleAfter:q.roles,roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,nonRegression:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression),gain:rows.reduce((n,x)=>n+x.after-x.before,0)/rows.length,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}


const Selected=require('../car-selected-detail-surface'),H=require('../car-access-sha256');
(async()=>{
 const [dir,out]=process.argv.slice(2),actual=JSON.parse(fs.readFileSync(P.join(dir,'actual-browser-baseline.json'))),stages=JSON.parse(fs.readFileSync(P.join(dir,'actual-browser-stages.json'))),mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n))));A.equal(mesh.size,103);fs.mkdirSync(out,{recursive:true});
 const rejected=stages.find(s=>s.route==='car-detail-surface-worker.js'),prior=stages.find(s=>s.route==='car-end-surface-worker.js'),before=prior.result.candidate;A.equal(before.placements.length,808);A.equal(rejected.result.candidate.placements.length,878);
 A.equal(H.hash(JSON.stringify(before.placements)),prior.result.access.placementHash);
 A(same(before.mount,actual.incumbent.mount)&&same(before.featureCues,actual.incumbent.featureCues));
 const replay=await Access.review({id:prior.result.access.candidateId,placements:before.placements},console.log);A.equal(replay.placementHash,prior.result.access.placementHash);A.equal(replay.candidateId,prior.result.access.candidateId);A(replay.report.stats.residualParts===0&&replay.chaptersLdr);
 const prepared=N.prepare(actual.target,actual.source),guard=FV.createEstimatedPreviewGuard(before,prepared,mesh),input={base:actual.base,incumbent:actual.incumbent,prior:{candidate:before,access:replay},target:actual.target,source:actual.source};
 const result=await Selected.run(input,mesh,console.log),candidate=result.candidate??before,verified=result.candidate!==null;
 let src=null,protectedRoles=null;
 if(verified){
  A(candidate.placements.length>before.placements.length&&same(candidate.placements.slice(0,before.placements.length),before.placements));
  A(C.validateAssembly(candidate.placements).ok&&B.audit(candidate.placements).complete&&B.verifyRoundTrip(candidate.placements).unchanged&&same(result.access.placements,candidate.placements)&&result.access.report.stats.residualParts===0&&result.access.chaptersLdr);
  src=Exact.create(prepared,mesh,before.mount.groundPlaneStuds).compare(before,candidate);protectedRoles=guard.full(candidate);
  A(src.eligible&&src.foreground?.eligible&&protectedRoles.eligible&&Clash.create(mesh).screen(before.placements,candidate.placements).eligible);
 }
 // Selection and provisional sequence gates are finished before the
 // independent original camera comparison. No held-out reranking.
 const holdout=independent('van',before,candidate,mesh),rows=holdout.rows.map(q=>({...q,roleBefore:q.roleBefore.filter((r,i)=>!same(r,q.roleAfter[i])),roleAfter:q.roleAfter.filter((r,i)=>!same(r,q.roleBefore[i]))})),eligible=holdout.nonRegression;
 const report={profile:'van',starting:before.placements.length,ending:candidate.placements.length,verifiedAddition:verified,withheld:!verified,released:false,eligible,holdout:{...holdout,rows},source:src,protectedRoles:protectedRoles?.eligible,summary:result.summary,physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false};
 fs.writeFileSync(P.join(out,'strict-detail-report.json'),JSON.stringify(report));if(verified)fs.writeFileSync(P.join(out,'strict-detail-candidate.json'),JSON.stringify({candidate,access:result.access}));
 console.log('STRICT_VAN_DETAIL '+JSON.stringify({starting:report.starting,ending:report.ending,verifiedAddition:verified,eligible,rows,lamps:result.summary.search.lamps.diagnostic,surfaces:result.summary.search.surfaces.accepted,reason:result.summary.reason??null,physicalFitCertified:false}));
 A(eligible,'Source-only detail stage must not regress independent original-camera evidence');
})().catch(e=>{console.error(e);process.exitCode=1;});
