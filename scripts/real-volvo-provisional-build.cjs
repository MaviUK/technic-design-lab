/* Provisional 3-view real-photo benchmark. Approximate visually reviewed masks;
 * no overhead photo, front/rear have pitch/perspective; no calibrated claims.
 * Original design, no official set, plate text or manufacturer branding. */
'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),Core=require('../car-photo-model'),Scale=require('../car-scale-model'),Target=require('../car-vehicle-target'),Mount=require('../car-wheel-mount'),Accuracy=require('../car-accuracy'),Skin=require('../car-exterior-skin'),N=require('../car-nine-view-evaluation'),C=require('../connections'),B=require('../cad-bridge'),Features=require('../car-feature-reference'),Fascia=require('../car-fascia'),G=require('../car-guided-foreground'),Assets=require('../car-browser-native-assets'),E=require('../car-exact-source-evaluator');
const dir=process.argv[2],roles=['side','front','rear'];
function view(name){const meta=JSON.parse(fs.readFileSync(P.join(dir,name+'.json'))),profile=JSON.parse(fs.readFileSync(P.join(dir,name+'-reviewed-profile.json'))),raw={width:meta.width,height:meta.height,data:new Uint8ClampedArray(fs.readFileSync(P.join(dir,name+'.rgba')))},b=profile.bounds,r=Core.foregroundRuns.decode(profile),mask=new Uint8Array(raw.width*raw.height);
 for(let y=0;y<b.height;y++)mask.set(r.data.subarray(y*b.width,(y+1)*b.width),(b.top+y)*raw.width+b.left);
 const reviewed=G.assess(raw,mask,{view:name==='side'?'side':'front'});A.deepEqual(reviewed.profile,profile);return {profile,pixels:reviewed.pixels};
}
(async()=>{const v=Object.fromEntries(roles.map(r=>[r,view(r)])),side=v.side.profile,front=v.front.profile,rear=v.rear.profile,wheels=side.wheels;
 const plan=Scale.plan(side,wheels,{mode:'wheel-81',frontEnd:'right',frontView:front});
 const target=Target.reconstruct(plan,{primaryEnd:front,secondaryEnd:rear,sideBasis:'real-photo-approximate-reviewed-mask',endBasis:'real-photo-approximate-reviewed-mask-with-perspective',topBasis:null});
 // These are real assigned views but not measured cameras. The ordinary
 // source scorer is used only for a provisional comparison of the same
 // three fixed interpreted masks; full four-view promotion is impossible.
 const source={side:{profile:side,basis:'uploaded-photo'},front:{profile:front,basis:'uploaded-photo'},oppositeEnd:{profile:rear,basis:'uploaded-photo',role:'rear'},uploadedEndRole:'front',frontDirection:'right',referenceProvenance:{manualApproximateMasks:true,calibrated:false,overheadMissing:true,nonOrthogonalEnds:true}};
 const prepared=N.prepare(target,source),active=N.sourceEvaluator(prepared);A.equal(prepared.foregroundRegistered.filter(Boolean).length,3);
 const base=Mount.attach(Scale.build(plan));A(C.validateAssembly(base.placements).ok);
 const cues=Features.inspect({side:v.side,front:v.front,rear:v.rear,paint:side.colour});console.log('REAL_PHOTO_TARGET '+JSON.stringify({dimensions:plan.dimensions,parts:base.placements.length,closure:target.summary.closure,cues:cues.features.map(x=>({role:x.role,view:x.view})),physicalFitCertified:false,overheadMissing:true}));
 fs.writeFileSync(P.join(dir,'real-target-stage.json'),JSON.stringify({plan,target,source,base,cues,physicalFitCertified:false}));
 const result=Accuracy.assembleBodyFirst(base,Skin,cues,Fascia,{photoEvaluator:active,regionalRepair:true,continuityRepair:true,endProfiles:{front,rear,primary:'front'},archArcRepair:true});
 A(C.validateAssembly(result.placements).ok);const audit=B.audit(result.placements);A(audit.complete&&!audit.researchOnly&&B.verifyRoundTrip(result.placements).unchanged);const mesh=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'../cad-native-bundles',n.split('/').at(-1))))),sourceExact=E.create(prepared,mesh,base.mount.groundPlaneStuds??0),score=sourceExact.compare(base,result);
 const out={schema:'technic-real-photo-provisional-baseline-v1',sourceProvenance:'three CC BY 4.0 real source previews; manually reviewed approximate foreground; no top view; end camera perspective remains uncorrected',credit:'Image by Renée Kools via Wikimedia Commons, CC BY 4.0.',license:'https://creativecommons.org/licenses/by/4.0/',plan,target,source,base,result,cues,sourceExact:score,releaseEligible:false,physicalFitCertified:false,independentCADAccepted:false};
 fs.writeFileSync(P.join(dir,'real-provisional-build.json'),JSON.stringify(out));fs.writeFileSync(P.join(dir,'real-provisional.ldr'),B.exportModel(result.placements).ldr);
 console.log('REAL_PROVISIONAL_BASELINE '+JSON.stringify({parts:result.placements.length,baseParts:base.placements.length,connected:C.validateAssembly(result.placements).ok,exactSource:score,physicalFitCertified:false,releaseEligible:false}));
})().catch(e=>{console.error(e);process.exitCode=1});
