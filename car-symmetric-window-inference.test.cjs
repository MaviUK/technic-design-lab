'use strict';
const A=require('node:assert/strict'),fs=require('node:fs'),P=require('node:path'),Assets=require('./car-browser-native-assets'),Sym=require('./car-symmetric-window-inference');
(async()=>{
 const meshes=await Assets.load(async n=>new Response(fs.readFileSync(P.resolve(__dirname,'cad-native-bundles',n.split('/').at(-1))))),a={id:'left',part:'3069b',position:[12,6,-5],axis:[0,1,0],along:[1,0,0],colour_key:'unspecified'},b={...a,id:'right',position:[12,6,5],axis:[0,-1,0]};
 const proof=Sym.sourceMirror(a,b,meshes,0),shift={...b,position:[13,6,5]};
 A(proof,'Actual source surface boundaries must reflect exactly');A.equal(Sym.sourceMirror(a,shift,meshes,0),null,'Wrong native position must never inherit a mirror label');
 A.equal(Sym.sourceMirror(a,{...b,position:[12,7,5]},meshes,0),null);A.equal(Sym.sourceMirror(a,{...b,part:'3023'},meshes,0),null);
 const other=Sym.sourceMirror({...a,position:[13,6,-5]},shift,meshes,0);A(other);A.notEqual(proof.reflectedSurfaceIdentity,other.reflectedSurfaceIdentity,'Native surface identity must bind position, not only part count');
 A.equal(Sym.infer({cabinGlazing:{appearance:{left:'glass'}}},null,meshes).eligible,false);
 console.log('PASS exact reflected native triangle inventory and shifted/wrong-part/out-of-scope controls');
})().catch(e=>{console.error(e);process.exitCode=1});
