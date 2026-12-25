// Bounded exact source-triangle silhouette unions. The production loader
// checks the pinned source root, dependency hash and native bounds.
// This is search evidence, NOT an independent LeoCAD or physical verdict.
const F=require('./cad-fixed-frame.cjs'),G=require('./compare-cad-geometry.cjs'),A=require('../cad-source-advisor');
const {BASIS,MODE,recordMesh,createRasters}=require('../cad-native-raster');
function guide(p,design,meshes,features,focusOverride=null){
 const prepared=F.unpack(p);
 return A.guidePrepared(prepared,design,meshes,features,focusOverride,{referenceHash:F.hash(JSON.stringify(p)),designHash:F.hash(JSON.stringify(design)),
   localDemand:(target,before,seed)=>require('./cad-local-demand.cjs').demand(prepared,target,before,seed)});
}
function load(dir){return G.loadNative(dir);}
module.exports={BASIS,MODE,recordMesh,createRasters,guide,load};
