/* Mesh-backed original holdouts and the actual unchanged body-first generator.
 * Ground-truth masks and role labels are evaluated only after extraction,
 * never passed into the generation engine or the refinement worker. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),crypto=require('node:crypto'),Core=require('../car-photo-model'),Scale=require('../car-scale-model'),Target=require('../car-vehicle-target'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),N=require('../car-nine-view-evaluation'),C=require('../connections'),B=require('../cad-bridge'),Features=require('../car-feature-reference'),Prior=require('../car-feature-reference-before-narrow'),Fascia=require('../car-fascia'),F=require('./original-mesh-vehicle-fixtures'),Legacy=require('./original-four-view-fixtures');
const [name,dir]=process.argv.slice(2);A(F.config[name]&&dir);fs.mkdirSync(dir,{recursive:true});const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),bytes=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength);
const g=F.mesh(name),conf=g.config,views={},manifest=[],photos={},profiles={},maskOverlap=(a,b)=>{let i=0,u=0;A.equal(a.length,b.length);for(let k=0;k<a.length;k++){i+=a[k]&&b[k]?1:0;u+=a[k]||b[k]?1:0;}return i/u;};
function imageFile(file,r){const rgb=Buffer.alloc(r.width*r.height*3);for(let i=0;i<r.width*r.height;i++)rgb.set(r.data.subarray(4*i,4*i+3),3*i);fs.writeFileSync(file,Buffer.concat([Buffer.from('P6\n'+r.width+' '+r.height+'\n255\n'),rgb]));}
for(const view of F.cameraNames){
 const r=F.render(g,view,{background:'studio'}),again=F.render(g,view,{background:'studio'});A.equal(sha(bytes(r.data)),sha(bytes(again.data)));A.equal(sha(bytes(r.mask)),sha(bytes(again.mask)));A.equal(sha(bytes(r.roleMap)),sha(bytes(again.roleMap)));
 for(let i=0;i<r.mask.length;i++)A.equal(r.mask[i],r.roleMap[i]>0?1:0);
 for(let x=0;x<r.width;x++)A(!r.mask[x]&&!r.mask[(r.height-1)*r.width+x]);for(let y=0;y<r.height;y++)A(!r.mask[y*r.width]&&!r.mask[y*r.width+r.width-1]);
 imageFile(P.join(dir,view+'.ppm'),r);fs.writeFileSync(P.join(dir,view+'.mask'),bytes(r.mask));fs.writeFileSync(P.join(dir,view+'.roles'),bytes(r.roleMap));
 manifest.push({view,rgbaSha256:sha(bytes(r.data)),foregroundSha256:sha(bytes(r.mask)),rolesSha256:sha(bytes(r.roleMap)),width:r.width,height:r.height,roleNames:r.roleNames,camera:r.camera,usedForBuild:['left','front','rear','top'].includes(view)});
 views[view]=r;
}
for(const [view,key,type] of [['left','side','side'],['front','front','front'],['rear','rear','front'],['top','top','top']]){
 const r=views[view],pixels={width:r.width,height:r.height,data:r.data},raw=Core.analyse(pixels,{view:type,includeMask:true}),clean=F.render(g,view,{background:'white'}),p0=Core.analyse({width:clean.width,height:clean.height,data:clean.data},{view:type,includeMask:true});
 A.equal(maskOverlap(raw.foregroundMask,r.mask),1);A.equal(maskOverlap(p0.foregroundMask,clean.mask),1);A.deepEqual(Core.foregroundRuns.encode(raw),Core.foregroundRuns.encode(p0));
 if(key==='side'){A(raw.wheels);const centres=conf.axles.map(x=>r.width/2+x*r.camera.scale);A(Math.abs(raw.wheels.leftX-centres[0])<=2&&Math.abs(raw.wheels.rightX-centres[1])<=2);A(Math.abs(raw.wheels.diameter-2*conf.rad*r.camera.scale)/(2*conf.rad*r.camera.scale)<.15);}
 profiles[key]=Core.foregroundRuns.attach(raw);photos[key]=pixels;
}
const side=profiles.side,top=profiles.top,endProfiles={front:profiles.front,rear:profiles.rear},source={side:{profile:side,basis:'uploaded-photo'},top:{profile:top,basis:'uploaded-photo'},front:{profile:endProfiles.front,basis:'uploaded-photo'},uploadedEndRole:'front',oppositeEnd:{profile:endProfiles.rear,basis:'uploaded-photo',role:'rear'},frontDirection:'left',topReversed:false};
function inspect(exact,ps,imgs,engine=Features){const ref=v=>{const p=ps[v],{foregroundRuns,...envelope}=p;return {pixels:imgs[v],profile:exact?p:envelope};};return engine.inspect({side:ref('side'),front:ref('front'),rear:ref('rear'),paint:ps.side.colour});}
const envelope=inspect(false,profiles,photos,Prior),priorExact=inspect(true,profiles,photos,Prior),cues=inspect(true,profiles,photos),trim=f=>f.role.endsWith('-bumper');
A.equal(envelope.features.filter(trim).length,2,'Fixed control includes two background-as-trim mistakes');A.equal(cues.features.filter(trim).length,0);A.deepEqual(priorExact.features,envelope.features.filter(f=>!trim(f)),'Previous exact foreground improvement must reproduce');
for(const c of priorExact.features)A(cues.features.some(v=>JSON.stringify(v)===JSON.stringify(c)),'Previous accepted cue lost or moved');
const added=cues.features.filter(c=>!priorExact.features.some(v=>JSON.stringify(v)===JSON.stringify(c)));
A.deepEqual(added.map(c=>c.role),name==='pickup'?['rear-lamp','rear-lamp']:name==='van'?['side-window']:[]);

const legacy=Legacy.create(name),legacyImgs={side:legacy.sidePixels,front:legacy.endPixels.front,rear:legacy.endPixels.rear},legacyP=Object.fromEntries(Object.entries(legacyImgs).map(([v,p])=>[v,Core.foregroundRuns.attach(Core.analyse(p,{view:v==='rear'?'front':v,includeMask:true}))]));
A.deepEqual(inspect(true,legacyP,legacyImgs),inspect(false,legacyP,legacyImgs),'Previous original synthetic cues must not regress');
const bad=structuredClone(profiles);bad.front.foregroundRuns.count++;A(!inspect(true,bad,photos).features.some(v=>v.view==='front'),'Malformed exact occupancy must fail closed');
const truthRole={'side-window':'glass',windscreen:'glass','rear-window':'glass',headlight:'headlight','rear-lamp':'rear-lamp',grille:'grille','front-bumper':'trim','rear-bumper':'trim'};
const scored=cueSet=>cueSet.features.map(c=>{const r=views[c.view==='side'?'left':c.view],b=profiles[c.view].bounds,idx=r.roleNames.indexOf(truthRole[c.role]),box=c.box;let match=0,total=0,n=0;for(let y=b.top;y<=b.bottom;y++)for(let x=b.left;x<=b.right;x++){const i=y*r.width+x,hit=r.roleMap[i]===idx,u=(x-b.left+.5)/b.width,v=(y-b.top+.5)/b.height;if(hit)total++;if(u>=box.left&&u<box.left+box.width&&v>=box.top&&v<box.top+box.height){n++;if(hit)match++;}}return {role:c.role,pair:c.pair??null,precision:n?match/n:null,coverage:total?match/total:null,matched:match,target:total};});
const diagnostics={envelope:scored(envelope),previousExact:scored(priorExact),exact:scored(cues),undetected:cues.missing,triangles:g.triangles.length,sourceViews:4,independentSyntheticHeldOutViews:3,semanticRecognitionCertified:false,physicalFitCertified:false};
A(diagnostics.envelope.filter(v=>v.role.endsWith('-bumper')).every(v=>v.target===0&&v.matched===0));A(diagnostics.exact.every(v=>v.precision>=.85));A(scored({features:added}).every(v=>v.precision>=.90));
fs.writeFileSync(P.join(dir,'mesh-source-report.json'),JSON.stringify({schema:'original-mesh-photo-holdout-v1',profile:name,manifest,diagnostics,synthetic:true,geometryNotUsedByGenerator:true,roleMasksNotUsedByGenerator:true},null,2));console.log('MESH_PHOTO_CUE_BASELINE '+JSON.stringify({name,...diagnostics}));
const plan=Scale.plan(side,side.wheels,{mode:'1:8',frontEnd:'left',realLengthMm:Math.round(conf.length*1000),realWidthMm:Math.round(conf.width*1000),topView:top,frontView:endProfiles.front});
const target=Target.reconstruct(plan,{primaryEnd:endProfiles.front,secondaryEnd:endProfiles.rear,sideBasis:'uploaded-photo',topBasis:'uploaded-photo',endBasis:'uploaded-photo'}),prepared=N.prepare(target,source),active=N.sourceEvaluator(prepared);A.equal(prepared.registered.filter(r=>r&&!r.clipped&&r.mask.some(Boolean)).length,4);A.equal(prepared.foregroundRegistered.filter(Boolean).length,4);
const base=Mount.attach(Scale.build(plan));A(C.validateAssembly(base.placements).ok);
const result=Accuracy.assembleBodyFirst(base,Skin,cues,Fascia,{photoEvaluator:active,regionalRepair:true,continuityRepair:true,endProfiles:{...endProfiles,primary:'front'},archArcRepair:true});
A(C.validateAssembly(result.placements).ok);A.deepEqual(result.placements.slice(0,base.placements.length),base.placements);A.deepEqual(result.mount,base.mount);A(B.audit(result.placements).complete&&B.verifyRoundTrip(result.placements).unchanged);
const sourceScores=active.score(result),study=result.sourceViewStudy,guard=N.compareSourceScores(study.initial,study.final);A(guard.eligible&&guard.guardedViews===4);A.deepEqual(study.final,sourceScores);
fs.writeFileSync(P.join(dir,'model.json'),JSON.stringify({schema:'original-3d-mesh-vehicle-four-view-baseline-v1',profile:name,profiles:{side,top,endProfiles},plan,target,prepared,base,result,sourceScores,diagnostics,cues,physicalFitCertified:false}));
const {constraints:localConstraints,...workerTarget}=target;fs.writeFileSync(P.join(dir,'refinement-job.json'),JSON.stringify({base,incumbent:result,cues:result.featureCues,target:{...workerTarget,constraints:{}},source}));
console.log('MESH_PHOTO_BUILD_BASELINE '+JSON.stringify({name,parts:result.placements.length,mount:result.mount.status,nominalFromChassis:active.compare(base,result),guard,physicalFitCertified:false}));