/* Dedicated same-origin worker; no photo network access or external renderer. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','car-photo-model.js','car-reference-sheet.js','car-vehicle-target.js','car-shape-hypotheses.js','car-packaging.js','car-part-portfolio.js','car-wheel-mount.js','car-coordinated-body.js','car-nine-view-evaluation.js','car-visual-feedback.js','car-multiview-hull.js','car-mechanical-integration.js','cad-fixed-projection.js','cad-native-raster.js','cad-feature-feedback.js','cad-source-advisor.js','car-fixed-view-visuals.js','ldraw-preview.js','car-browser-native-assets.js','cad-wheel-arch.js','cad-continuity.js','cad-access-projection.js','cad-assembly-access.js','cad-rigid-access.js','cad-access-repair.js','car-candidate-access.js','car-browser-portfolio.js','car-portfolio-access.js');
self.onmessage=async({data})=>{
 try{
   let meshes=null;
   self.postMessage({type:'progress',message:'Checking fixed public LDraw source assets…'});
   try{meshes=await self.TechnicBrowserNativeAssets.load();}catch(e){self.postMessage({type:'progress',message:'Source assets unavailable; continuing with nominal geometry only.'});}
   const result=await self.TechnicBrowserPortfolio.runOptimised(data,message=>self.postMessage({type:'progress',message}),meshes,result=>self.postMessage({type:'baseline',result}),result=>self.postMessage({type:'mixed-result',result}),result=>self.postMessage({type:'shaped-result',result}),result=>self.postMessage({type:'continuity-result',result}),result=>self.postMessage({type:'repair-result',result}));
   self.postMessage({type:'visual-result',result});
   result.accessCompetition=await self.TechnicPortfolioAccess.run(result,message=>self.postMessage({type:'progress',message}));
   self.postMessage({type:'result',result});}
 catch(e){self.postMessage({type:'error',message:e?.message||'Local package search failed.'});}
};
