'use strict';
// Run in a worker-like pure JS realm before expensive Chromium/CAD jobs.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const worker='car-construction-recovery-worker.js',loaded=[];
const sandbox={console,URL,TextEncoder,TextDecoder,performance,atob,btoa,setTimeout,clearTimeout,postMessage(){throw Error('Unexpected execution in dependency preflight');}};
sandbox.self=sandbox;
const context=vm.createContext(sandbox);
sandbox.importScripts=(...names)=>{
 for(const n of names){
  A.match(n,/^[a-zA-Z0-9-]+\.js$/);A(!loaded.includes(n),'Duplicated worker dependency '+n);
  loaded.push(n);vm.runInContext(read(n),context,{filename:n});
 }
};
vm.runInContext(read(worker),context,{filename:worker});
A.equal(typeof sandbox.onmessage,'function');A(loaded.length>=60);
for(const [obj,methods] of Object.entries({
 TechnicConnections:['validateAssembly'],TechnicCadBridge:['audit','parseLdr'],
 TechnicCarPhoto:['analyse'],TechnicNineViewEvaluation:['prepare'],TechnicCarMount:['screenCladding'],
 TechnicBrowserNativeAssets:['load'],TechnicExactSourceEvaluator:['create'],TechnicFasciaReplacement:['create'],
 TechnicFasciaVisibility:['create'],TechnicNominalSupportPaths:['graph','compare'],TechnicCandidateAccess:['review'],
 TechnicAccessSHA256:['hash'],TechnicProvisionalSinglePhotoNativePanels:['canAttempt'],TechnicOnePhotoFrontRelay:['options','exactRecipe','complete'],
 TechnicLargeBodyRefinement:['run'],TechnicFrameReplacementClash:['create'],TechnicCADNativeRaster:['createRasters'],
 TechnicFixedViewVisuals:['packViews'],TechnicDirectInstructionEvidence:['build'],TechnicFourPhotoEndRelay:['run','verify'],TechnicConstructionRecovery:['run']
})){
 A(sandbox[obj],obj+' not loaded');
 for(const f of methods)A.equal(typeof sandbox[obj][f],'function',obj+'.'+f+' missing');
}
const build=read('scripts/build.cjs');for(const n of [...loaded,worker])A(build.includes("'"+n+"'"),'Static deploy omits '+n);
const tags=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(x=>x[1]),verifyAt=tags.indexOf('car-four-photo-end-relay.js');
A(verifyAt>=0&&tags.indexOf('car-photo-ui.js')>verifyAt);
for(const n of ['connections.js','cad-bridge.js','car-nine-view-evaluation.js','car-accuracy.js','car-shape-review.js','car-exterior-skin.js','car-nominal-support-paths.js','car-access-sha256.js','car-one-photo-front-relay.js','car-provisional-single-photo-native-panels.js','car-fixed-view-visuals.js','car-candidate-access.js','cad-native-raster.js']){
 A(tags.indexOf(n)>=0&&tags.indexOf(n)<verifyAt,'Browser verifier dependency absent or late: '+n);
}
console.log('PASS construction recovery worker module closure, '+loaded.length+' unique ordered imports, browser verifier and static build dependencies.');
