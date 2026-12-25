/* Dedicated same-origin worker; no photo network access or external renderer. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','car-photo-model.js','car-reference-sheet.js','car-vehicle-target.js','car-shape-hypotheses.js','car-packaging.js','car-part-portfolio.js','car-wheel-mount.js','car-coordinated-body.js','car-nine-view-evaluation.js','car-visual-feedback.js','car-multiview-hull.js','car-mechanical-integration.js','car-steering-motion.js','car-steering-integration.js','car-suspension-motion.js','car-suspension-integration.js','car-combined-motion.js','car-shock-integration.js','car-sprung-chassis.js','car-shock-source.js','car-shock-source-profiles.js','car-sprung-steering.js','car-motion-body.js','cad-fixed-projection.js','cad-native-raster.js','cad-feature-feedback.js','cad-source-advisor.js','car-fixed-view-visuals.js','ldraw-preview.js','car-browser-native-assets.js','cad-wheel-arch.js','cad-continuity.js','cad-access-projection.js','cad-assembly-access.js','cad-rigid-access.js','cad-access-repair.js','car-candidate-access.js','car-feature-demand.js','car-feature-repair.js','car-browser-portfolio.js','car-portfolio-access.js');
self.onmessage=async({data})=>{
 try{
   let meshes=null;
   self.postMessage({type:'progress',message:'Checking fixed public LDraw source assets…'});
   try{meshes=await self.TechnicBrowserNativeAssets.load();}catch(e){self.postMessage({type:'progress',message:'Source assets unavailable; continuing with nominal geometry only.'});}
   const result=await self.TechnicBrowserPortfolio.runOptimised(data,message=>self.postMessage({type:'progress',message}),meshes,result=>self.postMessage({type:'baseline',result}),result=>self.postMessage({type:'mixed-result',result}),result=>self.postMessage({type:'shaped-result',result}),result=>self.postMessage({type:'continuity-result',result}),result=>self.postMessage({type:'repair-result',result}),result=>self.postMessage({type:'feature-result',result}));
   self.postMessage({type:'visual-result',result});
   result.accessCompetition=await self.TechnicPortfolioAccess.run(result,message=>self.postMessage({type:'progress',message}));
   self.postMessage({type:'access-result',result});
   const F=self.TechnicFeatureDemand,N=self.TechnicNineViewEvaluation,T=self.TechnicVehicleTarget,API=self.TechnicBrowserPortfolio;
   try{
     const prepared=N.prepare(T.reconstruct(data.plan,data.reconstruction),data.source);
     if(JSON.stringify(API.referencePack(prepared))!==JSON.stringify(result.reference))throw Error('Shared source frame changed before feature review.');
     const study=F.prepare(prepared,data.sourceCues,data.source?.frontDirection);result.featureDemand={...study.report,candidates:[]};
     if(meshes&&study.regions.length){
       const ids=[...new Set([result.preferredSourceId,result.accessCompetition?.preferredAccessId].filter(Boolean))].slice(0,F.policy.maxCandidates);
       for(const id of ids){const c=result.candidates.find(x=>x.design.id===id);if(!c)continue;
         self.postMessage({type:'progress',message:'Measuring actual visible body parts and 3D feature demand on '+id+'…'});
         try{result.featureDemand.candidates.push(F.review(study,prepared,c,meshes));}catch(e){result.featureDemand.candidates.push({candidateId:id,status:'withheld',reason:e.message,physicalFitCertified:false,independentCADAccepted:false});}
       }
     }
   }catch(e){result.featureDemand={schema:F.schema,status:'withheld',reason:e.message,regions:[],candidates:[],physicalFitCertified:false,independentCADAccepted:false};}
   self.postMessage({type:'result',result});}
 catch(e){self.postMessage({type:'error',message:e?.message||'Local package search failed.'});}
};
