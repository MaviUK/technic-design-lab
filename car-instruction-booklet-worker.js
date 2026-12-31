/* Private in-browser construction illustration session. Only fixed public
 * checked LDraw assets are fetched. Exact access replay is required. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','car-photo-model.js','car-reference-sheet.js','car-nine-view-evaluation.js','cad-fixed-projection.js','cad-native-raster.js','car-fixed-view-visuals.js','ldraw-preview.js','car-browser-native-assets.js','car-candidate-surface.js','cad-assembly-access.js','cad-rigid-access.js','car-candidate-access.js','car-instruction-illustrator.js','car-access-sha256.js','car-chapter-stock-cards.js','car-instruction-booklet.js');
let busy=false;
self.onmessage=async({data})=>{
 try{
  if(busy||data?.type!=='create')throw Error('Start one complete local booklet at a time.');
  busy=true;self.postMessage({type:'progress',message:'Loading checked public LDraw source geometry…'});
  const meshes=await self.TechnicBrowserNativeAssets.load();
  const session=await self.TechnicInstructionIllustrator.prepare(data.input,meshes,message=>self.postMessage({type:'progress',message}));
  const result=await self.TechnicInstructionBooklet.create(data.input,session,{includePartGallery:data.includePartGallery===true,includeChapterStockCards:data.includeChapterStockCards===true,includeApproachDiagrams:data.includeApproachDiagrams===true,progress:p=>self.postMessage({type:'progress',message:'Preparing chapter '+p.chapter+' of '+p.chapters+' · operation '+p.done+' of '+p.total+'.',...p})});
  self.postMessage({type:'result',result});
 }catch(e){self.postMessage({type:'error',message:e?.message||'Local printable guide withheld.'});}
 finally{busy=false;}
};
