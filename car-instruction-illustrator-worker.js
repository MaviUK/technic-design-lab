/* Private in-browser construction illustration session. Only fixed public
 * checked LDraw assets are fetched. Exact access replay is required. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','car-photo-model.js','car-reference-sheet.js','car-nine-view-evaluation.js','cad-fixed-projection.js','cad-native-raster.js','car-fixed-view-visuals.js','ldraw-preview.js','car-browser-native-assets.js','car-candidate-surface.js','cad-assembly-access.js','cad-rigid-access.js','car-candidate-access.js','car-instruction-illustrator.js');
let session=null,preparing=false;
self.onmessage=async({data})=>{
 try{
   if(data?.type==='prepare'){
     if(preparing||session)throw Error('Instruction session already prepared.');
     preparing=true;self.postMessage({type:'progress',message:'Loading checked public LDraw source geometry…'});
     const meshes=await self.TechnicBrowserNativeAssets.load();
     session=await self.TechnicInstructionIllustrator.prepare(data.input,meshes,message=>self.postMessage({type:'progress',message}));
     preparing=false;self.postMessage({type:'ready',result:session.summary});
   }else if(data?.type==='render'&&session){
     const result=session.render(data.key);self.postMessage({type:'operation',key:data.key,result},result.views.map(v=>v.image.data.buffer));
   }else throw Error('Prepare the exact instruction session first.');
 }catch(e){preparing=false;session=null;self.postMessage({type:'error',message:e?.message||'Local instruction illustration failed.'});}
};
