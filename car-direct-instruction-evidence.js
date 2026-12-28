/* Exact fixed-view source evidence for provisional instructions on a directly
 * generated/refined model. Separate from competing portfolio designs. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./car-fixed-view-visuals'):root.TechnicFixedViewVisuals,local?require('./cad-bridge'):root.TechnicCadBridge);if(local)module.exports=api;else root.TechnicDirectInstructionEvidence=api;})(typeof globalThis!=='undefined'?globalThis:this,function(N,R,V,B){
'use strict';const schema='technic-direct-instruction-source-v1',encode=a=>typeof Buffer!=='undefined'?Buffer.from(a).toString('base64'):btoa(String.fromCharCode(...a));
function build(layout,access,prepared,meshes){
 if(!layout||access?.report?.status!=='conditional-nominal-rigid-sequence-found'||access.report.stats.residualParts!==0||!access.chaptersLdr||JSON.stringify(layout.placements)!==JSON.stringify(access.placements)||!B.verifyRoundTrip(layout.placements).unchanged)throw Error('Exact completed nominal access review required.');
 const design={id:access.candidateId,frontEnd:layout.source.frontEnd,ground:layout.mount?.groundPlaneStuds??0,placements:layout.placements,physicalFitCertified:false},rasters=R.createRasters(prepared,meshes,design.ground).raster(design.placements);if(rasters.length!==9||rasters.some(r=>r.clipped))throw Error('Fixed checked source geometry clipped.');
 const {target,frames,registered,refs}=prepared,reference={schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};
 const solid=N.geometry(design),nominal=frames.map(f=>N.raster(solid,f,true)),visuals=V.pack(frames,nominal,rasters);
 return {schema,candidateId:access.candidateId,placementHash:access.placementHash,reference,visuals,physicalFitCertified:false,independentCADAccepted:false};
}
return Object.freeze({schema,build});
});