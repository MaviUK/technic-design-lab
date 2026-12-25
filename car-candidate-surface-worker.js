/* Local on-demand source geometry rendering; no photo or candidate upload. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','car-photo-model.js','car-reference-sheet.js','car-nine-view-evaluation.js','cad-fixed-projection.js','cad-native-raster.js','car-fixed-view-visuals.js','ldraw-preview.js','car-browser-native-assets.js','car-candidate-surface.js');
self.onmessage=async({data})=>{
 try{
   self.postMessage({type:'progress',message:'Checking fixed public LDraw source assets…'});
   const meshes=await self.TechnicBrowserNativeAssets.load(),result=self.TechnicCandidateSurface.render(data,meshes,message=>self.postMessage({type:'progress',message}));
   self.postMessage({type:'result',result},result.views.map(v=>v.image.data.buffer));
 }catch(e){self.postMessage({type:'error',message:e?.message||'Local shaded rendering failed.'});}
};
