'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8'),worker='car-diverse-single-photo-native-worker.js',evidence='car-diverse-single-photo-evidence.js';
function realm(){
 const sandbox={console,URL,TextEncoder,TextDecoder,performance,atob,btoa,setTimeout,clearTimeout,postMessage(){throw Error('Unexpected worker execution');}},loaded=[];
 sandbox.self=sandbox;const ctx=vm.createContext(sandbox),load=n=>vm.runInContext(read(n),ctx,{filename:n});
 sandbox.importScripts=(...names)=>{for(const n of names){A.match(n,/^[a-zA-Z0-9-]+\.js$/);A(!loaded.includes(n),'Duplicate '+n);loaded.push(n);load(n);}};
 return {sandbox,load,loaded};
}
const a=realm();a.load(worker);A.equal(typeof a.sandbox.onmessage,'function');
A(a.sandbox.TechnicDiverseSinglePhotoNative.stockRoutesReady(),'worker must have all six exact stock engines, including shallow native carrier');
a.load(evidence);A(a.sandbox.TechnicDiverseSinglePhotoEvidence.stockRoutesReady(),'independent verifier stock closure');
const b=realm(),tags=[...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(x=>x[1]),selected=tags.filter(x=>a.loaded.includes(x)||x===evidence);
for(const n of selected)b.load(n);
A(b.sandbox.TechnicDiverseSinglePhotoNative.stockRoutesReady(),'actual page script order lost a native route');
A(b.sandbox.TechnicDiverseSinglePhotoEvidence.stockRoutesReady(),'actual page verifier lost a native route');
A(b.sandbox.TechnicOnePhotoFrontRelayEvidence&&b.sandbox.TechnicProvisionalSinglePhotoNativePanelEvidence,'prior proof dependencies missing');
A(tags.indexOf('car-diverse-single-photo-native.js')<tags.indexOf(evidence)&&tags.indexOf(evidence)<tags.indexOf('car-photo-ui.js'));
const build=read('scripts/build.cjs');for(const n of [...a.loaded,worker,evidence])A(build.includes("'"+n+"'"),'Static deploy omits '+n);
console.log('PASS all six dense one-photo stock engines and exact browser/worker verification closure; '+a.loaded.length+' unique worker dependencies.');
