'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),C=require('../connections'),B=require('../cad-bridge'),N=require('../car-nine-view-evaluation'),Observed=require('../car-observed-window-intake'),Assets=require('../car-browser-native-assets'),R=require('../cad-native-raster'),Camera=require('../car-calibrated-holdout-projection'),F=require('./original-mesh-vehicle-fixtures'),Core=require('../car-photo-model'),Features=require('../car-feature-reference'),Selected=require('../car-selected-short-crest');
const vm=require('node:vm'),Evidence=require('../car-short-crest-evidence');
async function runWorker(job){
 const msgs=[],fetched=[],context=vm.createContext({console,crypto:require('node:crypto').webcrypto,Response,DecompressionStream,TextDecoder,TextEncoder,URL:globalThis.URL,btoa,atob,structuredClone,setTimeout,clearTimeout,fetch:async n=>{A.match(n,/^cad-native-bundles\/(?:manifest\.json|source-[0-9]{2}\.json\.gz)$/);fetched.push(n);return new Response(fs.readFileSync(P.resolve(__dirname,'..',n)));}});
 context.self=context;context.postMessage=value=>{msgs.push(JSON.parse(JSON.stringify(value)));if(value.type==='progress')console.log(value.message);};context.importScripts=(...files)=>{for(const n of files){A.match(n,/^[a-z0-9.-]+\.js$/);vm.runInContext(fs.readFileSync(P.join(__dirname,'..',n),'utf8'),context,{filename:n});}};
 vm.runInContext(fs.readFileSync(P.join(__dirname,'..','car-short-crest-worker.js'),'utf8'),context,{filename:'car-short-crest-worker.js'});context.jobJson=JSON.stringify(job);await vm.runInContext('self.onmessage({data:JSON.parse(jobJson)})',context);
 const manifest=require('../cad-native-bundles/manifest.json');A.deepEqual(fetched,['cad-native-bundles/manifest.json',...manifest.chunks.map(c=>'cad-native-bundles/'+c.file)]);return msgs.at(-1);
}

const flags={physicalFitCertified:false,sourceContinuousMotionAccepted:false,sourceRunningFitCertified:false,independentCADAccepted:false,heldOutUsedForSelection:false,transparentGlassVerified:false};
const role=(layout,p)=>{const a={...layout.featureBodywork?.appearance,...layout.fascia?.appearance,...layout.cabinGlazing?.appearance,...layout.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const k=C.place(p).def.kind;return k==='tyre'?'tyre':k==='wheel'?'hub':'paint';},roles=['glass','headlight','rear-lamp','grille'];
function independent(base,candidate,mesh){
 const g=F.mesh('roadster'),truth=Object.fromEntries(F.cameraNames.map(v=>[v,F.render(g,v,{background:'studio'})])),ground=base.mount.groundPlaneStuds,L=base.dimensions.lengthStuds,transform=v=>[(v[0]-L/2)*.064,v[2]*.064,v[1]*.064];
 function score(l){const ds=F.cameraNames.map(v=>Camera.create(truth[v].camera,truth[v].width,truth[v].height));for(const [i,q] of B.exportModel(l.placements).records.entries()){const m=R.recordMesh(q,mesh.get(q.modelId),ground),label=role(l,l.placements[i]);for(const [j,d] of ds.entries())d.draw(m,transform,truth[F.cameraNames[j]].roleNames.indexOf(label));}
  return F.cameraNames.map((view,j)=>{const t=truth[view],m=ds[j].result(),geometry=Camera.compare(t,m),details=roles.map(role=>{const k=t.roleNames.indexOf(role);let expected=0,observed=0,match=0,ambiguous=0;for(let i=0;i<t.mask.length;i++){expected+=t.roleMap[i]===k?1:0;if(m.roles[i]===k){if(m.ambiguous[i])ambiguous++;else{observed++;match+=t.roleMap[i]===k?1:0;}}}return {role,expected,observed,match,ambiguous};});return {view,...geometry,roles:details};});}
 const a=score(base),b=score(candidate),rows=a.map((p,i)=>{const q=b[i];return {view:p.view,before:p.iouPercent,after:q.iouPercent,geometryNonRegression:!q.clipped&&q.hit*(p.target+p.model-p.hit)>=p.hit*(q.target+q.model-q.hit),roleNonRegression:p.roles.every((x,j)=>{const y=q.roles[j];return x.role===y.role&&x.expected===y.expected&&y.match>=x.match&&y.observed-y.match<=x.observed-x.match&&y.ambiguous<=x.ambiguous;})};});
 return {rows,eligible:rows.every(x=>x.geometryNonRegression&&x.roleNonRegression)&&rows.some(x=>x.after>x.before),...flags};
}

(async()=>{
 const [fullDir,crestDir,out]=process.argv.slice(2),read=(dir,name)=>JSON.parse(fs.readFileSync(P.join(dir,name+'.json'))),job=read(fullDir,'foreground-job'),prior=read(fullDir,'foreground-result'),cjob=read(crestDir,'job'),parent=prior.candidate;
 A.equal(parent.placements.length,581);A.equal(job.incumbent.placements.length,389);A(prior.summary.exactSource.eligible&&prior.summary.sourceClash.eligible&&prior.summary.access.replayed&&prior.access.report.stats.residualParts===0);A.deepEqual(prior.access.placements,parent.placements);
 const g=F.mesh('roadster'),source=job.source,profiles={},images={},p={};
 for(const [view,key,type] of [['left','side','side'],['front','front','front'],['rear','oppositeEnd','front'],['top','top','top']]){
   const r=F.render(g,view,{background:'studio'}),pixels={width:r.width,height:r.height,data:r.data},raw=Core.analyse(pixels,{view:type,includeMask:true});A.deepEqual(raw.foregroundMask,r.mask);const q=Core.foregroundRuns.attach(raw);
   for(const k of ['bounds','imageSize','foregroundRuns','colour'])A.deepEqual(q[k],source[key].profile[k],key+'/'+k);images[key]=pixels;profiles[key]=source[key].profile;p[key]={pixels,profile:profiles[key]};
 }
 const cues=Features.inspect({side:p.side,front:p.front,rear:p.oppositeEnd,paint:profiles.side.colour}),observedWindows=Observed.capture({source,images,cues,paint:profiles.side.colour});
 // Capture through the normal browser-facing intake from original pixels.
 // Teacher/reference labels and withheld cameras never enter the search.
 const input={...job,parent,observedWindows},mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'..',n))));
 fs.mkdirSync(out,{recursive:true});const plan=Selected.plan(parent,source,observedWindows),bad=structuredClone(input);bad.observedWindows.observationIdentity='tampered';const withheldReply=await runWorker(bad);A.equal(withheldReply.type,'result',JSON.stringify(withheldReply));const withheld=withheldReply.result;A.equal(withheld.candidate,null);A.equal(withheld.instructionEvidence,null);A(Evidence.withheld(bad,withheld));A.throws(()=>Evidence.withheld(input,withheld));
 const reply=await runWorker(input);A.equal(reply.type,'result',JSON.stringify(reply));const r=reply.result;
 A(r.candidate,'Production worker withheld expected source study: '+r.summary.reason);A.equal(r.candidate.placements.length,625);A(Evidence.verify(input,r));
 for(const [name,change] of Object.entries({bom:q=>{q.candidate.bom=[];},config:q=>q.summary.config.y++,geometry:q=>q.candidate.placements.at(-1).position[0]+=.5,source:q=>q.summary.source.foreground.views[0].after--,chapter:q=>q.access.report.chapters[0][0]='nonexistent',physical:q=>q.physicalFitCertified=true,flag:q=>q.summary.topologyCertified=true,anchor:q=>q.candidate.shortRaisedContour.shaftProof[0].existing[0].port++})){
   const tamper=structuredClone(r);change(tamper);A.throws(()=>Evidence.verify(input,tamper),name);
 }
 const stale=structuredClone(input);stale.observedWindows.observationIdentity='changed';A.throws(()=>Evidence.verify(stale,r));
 console.log('SHORT_CREST_MAIN_THREAD '+JSON.stringify({actualWorker:true,independentNominalReplay:true,sourceMaskArithmetic:true,oldParts:parent.placements.length,newParts:r.candidate.placements.length,tamperChecks:9,physicalFitCertified:false}));
 const report={parent:parent.placements.length,observed:observedWindows.views.map(v=>({view:v.view,accepted:v.accepted,count:v.count??0,reason:v.reason??null})),plan,archiveObservationAccepted:Selected.plan(parent,source,cjob.observations).eligible,result:r.summary,candidate:r.candidate?.placements.length??null,known:null,...flags};
 if(r.candidate){A(r.access.report.stats.residualParts===0&&r.instructionEvidence&&r.parentSourceViews);A(Selected.guard(r.summary.source));A.deepEqual(r.candidate.placements.slice(0,parent.placements.length),parent.placements);report.known=independent(parent,r.candidate,mesh);if(report.known.eligible){
    const model={profile:'roadster',profiles:{side:source.side.profile,top:source.top.profile,endProfiles:{front:source.front.profile,rear:source.oppositeEnd.profile}},result:parent,target:job.target};
    fs.writeFileSync(P.join(out,'model.json'),JSON.stringify(model));fs.writeFileSync(P.join(out,'large-study.json'),JSON.stringify({candidate:r.candidate,incumbent:parent}));fs.writeFileSync(P.join(out,'provisional-chapters.ldr'),r.access.chaptersLdr);fs.writeFileSync(P.join(out,'selected-result.json'),JSON.stringify(r));fs.writeFileSync(P.join(out,'observed-input.json'),JSON.stringify(observedWindows));
 }}
 fs.writeFileSync(P.join(out,'selected-crest-report.json'),JSON.stringify(report));
 console.log('SELECTED_SHORT_CREST '+JSON.stringify({parent:report.parent,observed:report.observed,plan,archiveObservationAccepted:report.archiveObservationAccepted,candidate:report.candidate,known:report.known,reason:r.summary.reason??null,diagnostics:r.summary.diagnostics?.map(q=>({parts:q.parts,reason:q.reason,shape:q.shape,nominal:q.nominal?.eligible,depth:q.depth?.eligible,region:q.region,exterior:q.exterior,roles:q.roles?.eligible,glass:q.glass?.eligible,clash:q.clash?.eligible,access:q.access})),...flags}));
 if(!report.known?.eligible)process.exitCode=2;
})().catch(e=>{console.error(e);process.exitCode=1;});