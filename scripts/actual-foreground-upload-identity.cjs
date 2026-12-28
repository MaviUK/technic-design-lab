'use strict';const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),Core=require('../car-photo-model'),N=require('../car-nine-view-evaluation'),E=require('../car-exact-source-evaluator'),F=require('./original-four-view-fixtures'),Assets=require('../car-browser-native-assets');
(async()=>{const [baseline,jobFile,candidateFile]=process.argv.slice(2),b=JSON.parse(fs.readFileSync(baseline)),job=JSON.parse(fs.readFileSync(jobFile)),q=JSON.parse(fs.readFileSync(candidateFile)),f=F.create(b.profile),s=job.source;
 A.deepEqual(job.incumbent.placements,b.result.placements);A.deepEqual(job.target.dimensions,b.target.dimensions);A.equal(s.frontDirection,'left');A.equal(s.uploadedEndRole,'front');A.equal(s.oppositeEnd.role,'rear');
 for(const [key,view,img] of [['side','side',f.sidePixels],['top','top',f.topPixels],['front','front',f.endPixels.front],['oppositeEnd','front',f.endPixels.rear]]){
  const manual=Core.analyse(img,{view,includeMask:true}),p=s[key].profile,mask=Core.foregroundRuns.decode(p);A.equal(s[key].basis,'uploaded-photo');A.deepEqual(p.bounds,manual.bounds);A.deepEqual(p.foregroundRuns,Core.foregroundRuns.encode(manual));
  for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++)A.equal(mask.data[y*mask.width+x],manual.foregroundMask[(manual.bounds.top+y)*img.width+manual.bounds.left+x]);
 }
 const prepared=N.prepare(job.target,s);A.equal(prepared.foregroundRegistered.filter(Boolean).length,4);
 const oldSource=structuredClone(s);for(const key of ['side','top','front','oppositeEnd'])delete oldSource[key].profile.foregroundRuns;const old=N.prepare(job.target,oldSource);
 A.deepEqual(old.frames,prepared.frames);A.deepEqual(old.registered,prepared.registered);A(!old.foregroundRegistered);
 const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),ground=job.incumbent.mount.groundPlaneStuds??0,dual=E.create(prepared,mesh,ground),legacy=E.create(old,mesh,ground),result=dual.compare(job.incumbent,q.candidate),prior=legacy.compare(job.incumbent,q.candidate);
 A.deepEqual(result.views,prior.views);A.equal(result.foreground.guardedViews,4);A(result.eligible&&result.foreground.eligible);
 const bad=structuredClone(s);bad.front.profile.foregroundRuns.count++;A.throws(()=>N.prepare(job.target,bad));
 console.log('ACTUAL_UPLOAD_FOREGROUND_IDENTITY '+JSON.stringify({profile:b.profile,original:job.incumbent.placements.length,candidate:q.candidate.placements.length,guardedViews:4,foreground:result.foreground.views,physicalFitCertified:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
