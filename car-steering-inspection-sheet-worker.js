/* Local offline inspection supplement. Only pinned checked source assets are fetched. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','car-photo-model.js','car-reference-sheet.js','car-nine-view-evaluation.js','cad-fixed-projection.js','cad-native-raster.js','car-fixed-view-visuals.js','ldraw-preview.js','car-browser-native-assets.js','car-candidate-surface.js','cad-assembly-access.js','cad-rigid-access.js','car-candidate-access.js','car-instruction-illustrator.js','car-access-sha256.js','car-instruction-booklet.js','car-steering-instruction-checkpoints.js','car-steering-checkpoint-visuals.js','car-steering-inspection-sheet.js');
let busy=false;
self.onmessage=async({data})=>{
 try{if(busy||data?.type!=='create')throw Error('Start one complete local steering inspection supplement at a time.');busy=true;
 self.postMessage({type:'progress',message:'Loading pinned source geometry for the exact steering interfaces…'});
 const meshes=await self.TechnicBrowserNativeAssets.load(),result=await self.TechnicSteeringInspectionSheet.create(data.input,meshes,{progress:p=>self.postMessage({type:'progress',message:'Illustrating steering checkpoint '+p.checkpoint+' of '+p.total+' (chapter '+p.chapter+')…'})});
 self.postMessage({type:'result',result});
 }catch(e){self.postMessage({type:'error',message:e?.message||'Steering inspection supplement withheld.'});}finally{busy=false;}
};
