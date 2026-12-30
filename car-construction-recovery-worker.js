/* Dedicated local worker; only static hash-checked LDraw assets are fetched. */
'use strict';
importScripts('parts.js','connections.js','ldraw-interfaces.js','gear-profile.js','editor-model.js','cad-native-parts.js','cad-bridge.js','car-photo-model.js','car-reference-sheet.js','car-vehicle-target.js','car-nine-view-evaluation.js','car-wheel-mount.js','car-scale-bodywork.js','car-scale-upper.js','car-panel-bodywork.js','car-shape-review.js','car-end-bodywork.js','car-shell-bodywork.js','car-cabin-bodywork.js','car-roof-skin.js','car-fascia.js','car-exterior-skin.js','car-cabin-glazing.js','car-accuracy.js','cad-fixed-projection.js','cad-native-raster.js','car-fixed-view-visuals.js','car-direct-instruction-evidence.js','ldraw-preview.js','car-browser-native-assets.js','cad-source-surface.js','cad-graft-source-clash.js','car-exact-source-evaluator.js','cad-assembly-access.js','cad-rigid-access.js','car-candidate-access.js','car-large-body-donor.js','car-body-graft.js','car-large-body-late.js','car-large-body-repeat.js','car-fascia-visibility.js','car-hull-surface-depth.js','car-large-body-refinement.js','car-access-sha256.js','car-fixed-source-gap-study.js','car-directed-surface-cladding-precise.js','car-two-rail-shell.js','car-direct-broad-shell.js','car-calibrated-holdout-projection.js','car-estimated-perspective-role-guard.js','car-selected-broad-shell.js','car-observed-window-mask.js','car-observed-overhead-window-mask.js','car-observed-window-intake.js','car-nominal-support-paths.js','car-three-hole-native-portfolio.js','car-provisional-single-photo-native-panels.js','cad-frame-replacement-clash.js','car-one-photo-front-relay.js','car-local-fascia-access.js','car-fascia-replacement.js','car-fascia-carrier-recovery.js','car-protected-deck-recovery.js','car-four-photo-end-relay.js','car-construction-recovery.js');
self.onmessage=async({data})=>{
 const progress=message=>self.postMessage({type:'progress',message});
 try{
   progress('Checking pinned public LDraw source assets locally…');
   const meshes=await self.TechnicBrowserNativeAssets.load();
   const result=await self.TechnicConstructionRecovery.run(data,meshes,progress);
   if(result.candidate){progress('Preparing exact source evidence for the illustrated sequence…');result.instructionEvidence=self.TechnicDirectInstructionEvidence.build(result.candidate,result.access,self.TechnicNineViewEvaluation.prepare(data.target,data.source),meshes);}
   self.postMessage({type:'result',result});
 }catch(e){self.postMessage({type:'error',message:e?.message||'Local construction recovery failed.'});}
};
