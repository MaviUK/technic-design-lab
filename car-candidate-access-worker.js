/* Bounded local assembly access review. No network or reference photo inputs. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','cad-assembly-access.js','cad-rigid-access.js','car-candidate-access.js');
self.onmessage=async({data})=>{
 try{
   const result=await self.TechnicCandidateAccess.review(data,message=>self.postMessage({type:'progress',message}));
   self.postMessage({type:'result',result});
 }catch(e){self.postMessage({type:'error',message:e?.message||'Local assembly review failed.'});}
};
