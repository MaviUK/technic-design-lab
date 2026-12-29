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
 const [jobFile,priorFile,out]=process.argv.slice(2),job=JSON.parse(fs.readFileSync(jobFile)),prior=JSON.parse(fs.readFileSync(priorFile)),start=prior.candidate;A.equal(start.placements.length,701);A(prior.access.report.stats.residualParts===0);fs.mkdirSync(out,{recursive:true});
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(root,n))));A.equal(mesh.size,100);const input={incumbent:start,target:job.target,source:job.source,observedWindows:job.observedWindows},result=await require('../car-uploaded-window-insert').run(input,mesh,console.log),e=require('../car-window-insert-evidence');
 if(result.candidate){A(e.verify(input,result));A(same(start.placements,result.candidate.placements.slice(0,start.placements.length)));A(same(result.candidate.mount,start.mount));}else A(e.withheld(input,result));
 const candidate=result.candidate??start,holdout=independent('hatchback',start,candidate,mesh),accepted=!!result.candidate,eligible=holdout.nonRegression;
 const row={starting:start.placements.length,ending:candidate.placements.length,accepted,eligible,holdout,summary:result.summary,physicalFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,transparentGlassVerified:false};
 fs.writeFileSync(P.join(out,'narrow-window-report.json'),JSON.stringify(row));if(accepted)fs.writeFileSync(P.join(out,'narrow-window-result.json'),JSON.stringify(result));
 console.log('NARROW_WINDOW_RESULT '+JSON.stringify({starting:row.starting,ending:row.ending,accepted,eligible,summary:{stats:result.summary.stats,ranked:result.summary.ranked,reject:result.summary.reject,reason:result.summary.reason,sourceColour:result.summary.sourceColour?.rows},holdout:holdout.rows.map(r=>({...r,roleDeltas:r.roleDeltas.filter(q=>!same(q.before,q.after))})),physicalFitCertified:false}));
 A(eligible,'Narrow window source-only selection regressed independent original geometry');
})().catch(e=>{console.error(e);process.exitCode=1;});
