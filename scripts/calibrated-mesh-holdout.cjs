/* Independent known-camera projections of native source triangles against
 * original synthetic mesh renders. Held-out views never influence selection.
 * No fit per candidate, no generated photo or physical assembly claim. */
'use strict';
const fs=require('node:fs'),P=require('node:path'),A=require('node:assert/strict'),crypto=require('node:crypto'),F=require('./original-mesh-vehicle-fixtures'),Camera=require('../car-calibrated-holdout-projection'),B=require('../cad-bridge'),C=require('../connections'),R=require('../cad-native-raster'),Assets=require('../car-browser-native-assets'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const allRoleEvidence=process.argv.includes('--all-role-pixel-evidence'),dir=process.argv[2],read=n=>JSON.parse(fs.readFileSync(P.join(dir,n+'.json'))),flags={synthetic:true,physicalFitCertified:false,semanticRecognitionCertified:false,independentCADAccepted:false,releaseEligible:false};
function roleOf(l,p){const a={...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance},r=a[p.id];if(['glass','side-window','windscreen','rear-window'].includes(r))return 'glass';if(['headlight','rear-lamp','grille'].includes(r))return r;const kind=C.place(p).def.kind;return kind==='tyre'?'tyre':kind==='wheel'?'hub':'paint';}
function truthMesh(m){return m.triangles.map(t=>({role:t.role,vertices:t.p,triangles:[0,1,2]}));}
(async()=>{
 const b=read('model'),e=read('mesh-source-report'),f=F.mesh(b.profile),scale=b.plan.scale.requestedRatio*.008,L=b.plan.dimensions.lengthStuds;A.equal(b.schema,'original-3d-mesh-vehicle-four-view-baseline-v1');A.equal(b.plan.scale.requestedRatio,8);A.equal(scale,.064);A.equal(b.plan.scale.actualLengthMm,Math.round(f.config.length*1000));A.equal(b.plan.scale.actualWidthMm,Math.round(f.config.width*1000));A.equal(e.manifest.length,7);A.equal(e.geometryNotUsedByGenerator,true);
 const source=e.manifest.map(meta=>{const ref=F.render(f,meta.view,{background:'studio'});A.equal(JSON.stringify(meta.camera),JSON.stringify(ref.camera));A.equal(sha(ref.data),meta.rgbaSha256);A.equal(sha(ref.mask),meta.foregroundSha256);A.equal(sha(ref.roleMap),meta.rolesSha256);A.equal(sha(fs.readFileSync(P.join(dir,meta.view+'.mask'))),meta.foregroundSha256);A.equal(sha(fs.readFileSync(P.join(dir,meta.view+'.roles'))),meta.rolesSha256);
  const test=Camera.create(meta.camera,meta.width,meta.height);for(const t of truthMesh(f))test.draw(t,x=>x,ref.roleNames.indexOf(t.role));const projected=test.result();A.deepEqual(projected.mask,ref.mask,'Independent projection of the exact original mesh disagrees with fixed reference');A(!projected.clipped);return {meta,ref};});
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),candidate=fs.existsSync(P.join(dir,'large-study.json'))?read('large-study').candidate:null,prior=fs.existsSync(P.join(dir,'calibrated-prior-selection.json'))?read('calibrated-prior-selection').candidate:null,results=[];
 const transform=v=>[(v[0]-L/2)*scale,v[2]*scale,v[1]*scale];
 for(const [id,l] of [['baseline',b.result],...(prior?[['prior',prior]]:[]),...(candidate?[['refined',candidate]]:[])]){
  A(C.validateAssembly(l.placements).ok&&B.audit(l.placements).complete&&B.verifyRoundTrip(l.placements).unchanged);A.deepEqual(l.dimensions,b.result.dimensions);A.deepEqual(l.mount,b.result.mount);A.equal(l.source.frontEnd,'left');
  const renderers=source.map(({meta})=>Camera.create(meta.camera,meta.width,meta.height)),record=B.exportModel(l.placements).records;for(const [i,r] of record.entries()){
   const native=R.recordMesh(r,mesh.get(r.modelId),l.mount.groundPlaneStuds??0),role=roleOf(l,l.placements[i]);
   for(const [j,renderer] of renderers.entries())renderer.draw(native,transform,source[j].ref.roleNames.indexOf(role));}
  const views=source.map(({meta,ref},i)=>{const model=renderers[i].result(),v=Camera.compare(ref,model),roles=['glass','headlight','rear-lamp','grille'].map(role=>{const k=ref.roleNames.indexOf(role);let target=0,observed=0,match=0,uncertain=0;for(let i=0;i<ref.mask.length;i++){target+=ref.roleMap[i]===k?1:0;if(model.roles[i]!==k)continue;if(model.ambiguous[i]){uncertain++;continue;}observed++;if(ref.roleMap[i]===k)match++;}return {role,target,observed,match,uncertain,precision:observed?match/observed:null,coverage:target?match/target:null};});
   fs.writeFileSync(P.join(dir,'calibrated-'+id+'-'+meta.view+'.mask'),model.mask);
   const glass=ref.roleNames.indexOf('glass'),observedGlass=new Uint8Array(model.mask.length),matchedGlass=new Uint8Array(model.mask.length);let observedCount=0,matchedCount=0;
   for(let i=0;i<model.mask.length;i++)if(!model.ambiguous[i]&&model.roles[i]===glass){observedGlass[i]=1;observedCount++;if(ref.roleMap[i]===glass){matchedGlass[i]=1;matchedCount++;}}
   A.equal(observedCount,roles.find(r=>r.role==='glass').observed);A.equal(matchedCount,roles.find(r=>r.role==='glass').match);
   const stem='calibrated-'+id+'-'+meta.view+'-glass';fs.writeFileSync(P.join(dir,stem+'-observed.mask'),observedGlass);fs.writeFileSync(P.join(dir,stem+'-matched.mask'),matchedGlass);
   const glassEvidence={observedSha256:sha(observedGlass),matchedSha256:sha(matchedGlass),observedCount,matchedCount,pixels:model.mask.length};
   const roleEvidence=allRoleEvidence?Object.fromEntries(roles.map(row=>{
     const role=row.role,k=ref.roleNames.indexOf(role),observed=new Uint8Array(model.mask.length),matched=new Uint8Array(model.mask.length);
     let observedCount=0,matchedCount=0;for(let i=0;i<observed.length;i++)if(!model.ambiguous[i]&&model.roles[i]===k){observed[i]=1;observedCount++;if(ref.roleMap[i]===k){matched[i]=1;matchedCount++;}}
     A.equal(observedCount,row.observed);A.equal(matchedCount,row.match);const path=P.join(dir,'calibrated-'+id+'-'+meta.view+'-'+role);fs.writeFileSync(path+'-observed.mask',observed);fs.writeFileSync(path+'-matched.mask',matched);
     return [role,{observedSha256:sha(observed),matchedSha256:sha(matched),observedCount,matchedCount,pixels:model.mask.length}];
   })):null;
   return {view:meta.view,usedForBuild:meta.usedForBuild,projection:meta.camera.projection,...v,roles,glassEvidence,...(roleEvidence?{roleEvidence}:{}),triangles:model.triangles};});
  const row={id,parts:l.placements.length,views};results.push(row);console.log('CALIBRATED_NATIVE_HOLDOUT '+JSON.stringify(row));
 }
 const change=(a,b)=>a.views.map((v,i)=>{const q=b.views[i];A.equal(q.view,v.view);return {view:v.view,usedForBuild:v.usedForBuild,before:v.iouPercent,after:q.iouPercent,nonRegression:q.iouPercent>=v.iouPercent&&!q.clipped,missedChange:q.missed-v.missed,extraChange:q.extra-v.extra};}),accept=rows=>rows.every(v=>v.nonRegression)&&rows.some(v=>v.after>v.before),selected=results.find(v=>v.id==='refined'),changes=selected?change(results[0],selected):[],incrementalChanges=selected&&prior?change(results.find(v=>v.id==='prior'),selected):[],candidateEligible=!!candidate&&accept(changes)&&(!prior||accept(incrementalChanges));
 const report={schema:'technic-calibrated-synthetic-native-holdout-v1',profile:b.profile,registration:{metresPerStud:scale,originAtFixedRequestedLengthCentre:L/2,axisMap:'native x-length and z-lateral, y-height relative to mounted ground',cameraFit:false,scaleFit:false,candidateFit:false},results,changes,incrementalChanges,candidateEligible,heldOutViews:source.filter(x=>!x.meta.usedForBuild).map(x=>x.meta.view),...flags};
 fs.writeFileSync(P.join(dir,'calibrated-holdout-report.json'),JSON.stringify(report,null,2));console.log('CALIBRATED_HOLDOUT_SUMMARY '+JSON.stringify({...report,results:undefined}));
})().catch(e=>{console.error(e);process.exitCode=1});
