/* Dedicated same-origin worker; no photo network access or external renderer. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','car-photo-model.js','car-reference-sheet.js','car-vehicle-target.js','car-shape-hypotheses.js','car-packaging.js','car-part-portfolio.js','car-wheel-mount.js','car-coordinated-body.js','car-nine-view-evaluation.js','car-visual-feedback.js','car-mechanical-integration.js','car-browser-portfolio.js');
self.onmessage=({data})=>{
 try{const result=self.TechnicBrowserPortfolio.run(data,message=>self.postMessage({type:'progress',message}));self.postMessage({type:'result',result});}
 catch(e){self.postMessage({type:'error',message:e?.message||'Local package search failed.'});}
};
