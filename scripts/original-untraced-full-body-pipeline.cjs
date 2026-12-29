'use strict';
/* Generalisation benchmark: render independent original fixture images, register
 * four actual foreground views, and replay the real uploaded-photo workers.
 * Source selection ends before any known camera geometry is scored. */
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),vm=require('node:vm'),root=P.resolve(__dirname,'..'),C=require('../connections'),B=require('../cad-bridge'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),N=require('../car-nine-view-evaluation'),Exact=require('../car-exact-source-evaluator'),Support=require('../car-nominal-support-paths'),Obs=require('../car-observed-window-intake');
async function worker(job,script){
 const messages=[],fetched=[],ctx=vm.createContext({console,crypto:require('node:crypto').webcrypto,Response,DecompressionStream,TextDecoder,TextEncoder,URL,btoa,atob,structuredClone,setTimeout,clearTimeout,fetch:async name=>{A.match(name,/^cad-native-bundles\/(?:manifest\.json|source-[0-9]{2}\.json\.gz)$/);fetched.push(name);return new Response(fs.readFileSync(P.resolve(root,name)));}});
 ctx.self=ctx;ctx.postMessage=value=>{messages.push(JSON.parse(JSON.stringify(value)));if(value.type==='progress')console.log(value.message);};ctx.importScripts=(...files)=>{for(const name of files){A.match(name,/^[a-z0-9.-]+\.js$/);vm.runInContext(fs.readFileSync(P.join(root,name),'utf8'),ctx,{filename:name});}};
 vm.runInContext(fs.readFileSync(P.join(root,script),'utf8'),ctx,{filename:script});ctx.jobJson=JSON.stringify(job);await vm.runInContext('self.onmessage({data:JSON.parse(jobJson)})',ctx);const manifest=require('../cad-native-bundles/manifest.json');A.equal(manifest.models,100);A.deepEqual(fetched,['cad-native-bundles/manifest.json',...manifest.chunks.map(c=>'cad-native-bundles/'+c.file)]);return messages.at(-1);
}

const flags={physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false,sourceContinuousMotionAccepted:false,transparentGlassVerified:false},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(name,base,candidate,mesh){
 const g=F.mesh(name),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleDeltas:p.roles.map((x,j)=>({role:x.role,before:x,after:q.roles[j]})),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,nonRegression:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression),gain:rows.reduce((n,x)=>n+x.after-x.before,0)/rows.length,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}



(async()=>{
 const [name,file,initialFile,out]=process.argv.slice(2);A(['hatchback','van','pickup'].includes(name));const job=JSON.parse(fs.readFileSync(file)),initial=JSON.parse(fs.readFileSync(initialFile));fs.mkdirSync(out,{recursive:true});
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n))));A.equal(mesh.size,100);const prepared=N.prepare(job.target,job.source);A(prepared.foregroundRegistered.filter(Boolean).length===4);A(!Object.values(job.source).some(x=>x?.profile?.outlineEvidence?.method?.startsWith('user-traced')));
 const stages=[],models=[{route:'uploaded-baseline',candidate:job.incumbent}],start=job.incumbent;let current=initial.candidate??start;
 if(initial.candidate){A(initial.access.report.stats.residualParts===0);models.push({route:'initial-access-aware',candidate:current});}
 stages.push({route:'initial-access-aware',starting:start.placements.length,ending:initial.candidate?.placements.length??null,reason:initial.summary.reason??null});
 const routes=[
  {name:'window',script:'car-uploaded-window-insert',evidence:'car-window-insert-evidence',input:p=>({incumbent:p,target:job.target,source:job.source,observedWindows:job.observedWindows}),allowed:()=>{const x=Obs.verify(job.source,job.observedWindows);return x[0].accepted&&(x[1].accepted||x[2].accepted);}},
  {name:'broad',script:'car-broad-shell',evidence:'car-broad-shell-evidence'},
  {name:'deck',script:'car-cross-span-deck',evidence:'car-cross-span-deck-evidence'},
  {name:'post-deck-broad',script:'car-broad-shell',evidence:'car-broad-shell-evidence',allowed:p=>!!p.researchCrossSpanDeck},
  {name:'stepped-panels',script:'car-stepped-seat-skin',evidence:'car-stepped-seat-skin-evidence'},
  {name:'support-loops',script:'car-support-loops',evidence:'car-support-loops-evidence'},
  {name:'wide-slopes',script:'car-wide-native-slopes',evidence:'car-wide-native-slopes-evidence'},
  {name:'mixed-slopes',script:'car-mixed-slope-seats',evidence:'car-mixed-slope-seats-evidence'}
 ];
 for(const route of routes){
  const prior=current,input=route.input?route.input(prior):{...job,parent:prior},e=require('../'+route.evidence);
  if(route.allowed&&!route.allowed(prior)||e.canAttempt&&!e.canAttempt(input,prior)){stages.push({route:route.name,starting:prior.placements.length,ending:null,reason:'Source prerequisites not met'});continue;}
  const message=await worker(input,route.script+'-worker.js');A.equal(message.type,'result',JSON.stringify(message));const r=message.result;A(r.physicalFitCertified===false&&r.independentCADAccepted===false);
  if(!r.candidate){A(e.withheld(input,r));stages.push({route:route.name,starting:prior.placements.length,ending:null,reason:r.summary.reason});continue;}
  A(e.verify(input,r));const candidate=r.candidate;A(C.validateAssembly(candidate.placements).ok&&B.audit(candidate.placements).complete&&B.verifyRoundTrip(candidate.placements).unchanged);A(same(candidate.placements.slice(0,job.base.placements.length),job.base.placements));A(r.access.report.stats.residualParts===0);const comp=Exact.create(prepared,mesh,prior.mount.groundPlaneStuds).compare(prior,candidate);A(comp.eligible&&comp.foreground.eligible&&comp.foreground.guardedViews===4);
  let structural=null;if(same(candidate.placements.slice(0,prior.placements.length),prior.placements)){const roots=job.base.placements.map(p=>p.id),a=Support.graph(prior.placements,roots),b=Support.graph(candidate.placements,roots,a.targets);structural=Support.compare(a,b);if(!structural.nonRegression){stages.push({route:route.name,starting:prior.placements.length,ending:null,reason:'Prior original target paths regressed'});continue;}}
  current=candidate;models.push({route:route.name,candidate});const summary={route:route.name,starting:prior.placements.length,ending:candidate.placements.length,source:comp.foreground.views,deepRecovered:r.summary.gap?.deepRecovered??null,chapters:r.access.report.chapters.length,retainedTargetGraphNonRegression:structural?.nonRegression??null};stages.push(summary);fs.writeFileSync(P.join(out,route.name+'-result.json'),JSON.stringify(r));console.log('GENERAL_SOURCE_STAGE '+JSON.stringify({name,...summary}));
 }
 // Never call the synthetic truth scorer until all source-only steps are fixed.
 const comparisons=models.slice(1).map((x,i)=>({route:x.route,starting:models[i].candidate.placements.length,ending:x.candidate.placements.length,holdout:independent(name,models[i].candidate,x.candidate,mesh)})),final=independent(name,start,current,mesh),eligible=final.eligible&&comparisons.every(c=>c.holdout.nonRegression);
 const report={name,starting:start.placements.length,ending:current.placements.length,stages,comparisons,final,eligible,physicalFitCertified:false,heldOutUsedForSelection:false,independentCADAccepted:false};
 fs.writeFileSync(P.join(out,'report.json'),JSON.stringify(report));const s=job.source,model={profile:name,profiles:{side:s.side.profile,top:s.top.profile,endProfiles:{front:s.front.profile,rear:s.oppositeEnd.profile}},result:start,target:job.target};
 fs.writeFileSync(P.join(out,'model.json'),JSON.stringify(model));fs.writeFileSync(P.join(out,'large-study.json'),JSON.stringify({candidate:current,incumbent:start}));console.log('GENERALISATION_RESULT '+JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
