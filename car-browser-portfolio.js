/* Original package competition for the photo workflow. Runs in a dedicated
 * local worker; these results are nominal candidates, never CAD acceptance. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,
 api=factory(local?require('./car-vehicle-target'):root.TechnicVehicleTarget,local?require('./car-packaging'):root.TechnicCarPackaging,local?require('./car-mechanical-integration'):root.TechnicMechanicalIntegration,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-visual-feedback'):root.TechnicVisualFeedback,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-parts'):root.TechnicCadNativeParts,local?require('./cad-native-raster'):root.TechnicCADNativeRaster);
 if(local)module.exports=api;else root.TechnicBrowserPortfolio=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(T,P,M,N,V,B,Native,R){
 'use strict';
 const scope='Local original package candidates; nominal stationary wheel and body envelope checks, with separately labelled hash-checked source triangles when available. No independent LeoCAD, motion, assembly-access, load, colour or physical buildability evidence.';
 // Same wire format as scripts/cad-fixed-frame.cjs. No source RGB pixels.
 function referencePack({target,frames,registered,refs}){
   const encode=mask=>typeof Buffer!=='undefined'?Buffer.from(mask).toString('base64'):btoa(String.fromCharCode(...mask));
   return {schema:'technic-cad-reference-pack-v1',dimensions:target.dimensions,frontEnd:target.frontEnd,views:frames.map((f,i)=>({id:f.pose.id,u:f.u,v:f.v,n:f.n,scale:f.scale,ox:f.ox,oy:f.oy,rect:f.rect,yaw:f.yaw,pitch:f.pitch,aspectErrorPercent:f.aspectErrorPercent,basis:refs[i]?.basis||null,mask:registered[i]&&!registered[i].clipped?encode(registered[i].mask):null}))};
 }
 function run({plan,reconstruction,source}={},progress=()=>{},meshes=null){
   progress('Reconstructing the reviewed parametric target…');
   const target=T.reconstruct(plan,reconstruction),prepared=N.prepare(target,source),advisor=V.prepare(prepared),reference=referencePack(prepared),native=meshes?R.createRasters(prepared,meshes):null;
   progress('Searching independent chassis packages and body checkpoints…');
   const study=P.generate(target,plan),mechanical=M.generate(study,plan),portfolio=M.cadPackagePortfolio(mechanical,id=>Object.hasOwn(Native.parts,id));
   const candidates=[],diagnostics=portfolio.diagnostics.slice(),all=portfolio.families.flatMap(f=>f.designs.map(d=>({family:f,design:d})));
   for(const [i,{family,design}] of all.entries()){
     progress('Reviewing fixed-view candidate '+(i+1)+' of '+all.length+'…');
     try{
       if(!B.verifyRoundTrip(design.placements).unchanged)throw Error('Neutral CAD round trip changed placements.');
       const solid=N.geometry(design),models=prepared.frames.map(f=>N.raster(solid,f,true)),score=advisor.assessRasters(models).summary;
       let sourceScore=null;
       if(native)try{sourceScore=advisor.assessRasters(native.raster(design.placements)).summary;}catch(e){diagnostics.push({candidateId:design.id,reason:'Native source diagnostic unavailable: '+e.message});}
       candidates.push({design,sourceScore,label:family.packageId+' / '+family.kind+' / '+design.moduleCount+' body modules',family:{id:family.id,kind:family.kind,packageId:family.packageId,architecture:family.architecture,changes:family.changes,mechanical:family.mechanical},score,physicalFitCertified:false});
     }catch(e){diagnostics.push({candidateId:design.id,reason:e.message});}
   }
   // A provisional comparison cannot name a preferred result. Even a ranked
   // candidate has only nominal source evidence, not independent acceptance.
   candidates.sort((a,b)=>Number(b.score.valid)-Number(a.score.valid)||(b.score.valid?b.score.weightedIoUPercent-a.score.weightedIoUPercent:0)||a.design.id.localeCompare(b.design.id));
   const sourceComplete=!!native&&candidates.length===all.length&&candidates.length>0&&candidates.every(c=>c.sourceScore!==null);
   const preferredSourceId=sourceComplete?candidates.filter(c=>c.score.valid&&c.sourceScore.valid).sort((a,b)=>b.sourceScore.weightedIoUPercent-a.sourceScore.weightedIoUPercent||a.design.id.localeCompare(b.design.id))[0]?.design.id??null:null;
   return {schema:'technic-browser-portfolio-v1',sourceBasis:sourceComplete?R.BASIS:'unavailable',preferredSourceId,status:candidates.length?advisor.ready?'nominal-candidates':'provisional-candidates':'withheld',reference,candidates,diagnostics,referenceEvidence:advisor.evidence,preferredNominalId:candidates.find(c=>c.score.valid)?.design.id??null,independentCADAccepted:false,physicalFitCertified:false,scope};
 }
 // Deliberate download only, no photos, no automatic upload. A later local
 // independent worker can consume the exact unmodified placement/reference pair.
 function handoff(result,id){
   if(result?.schema!=='technic-browser-portfolio-v1')throw Error('No local portfolio.');
   const c=result.candidates.find(c=>c.design.id===id);if(!c||!B.verifyRoundTrip(c.design.placements).unchanged)throw Error('Select an intact candidate.');
   return {schema:'technic-private-cad-request-v1',reference:result.reference,design:c.design,nominal:c.score,...(c.sourceScore?{sourceDiagnostic:{basis:R.BASIS,summary:c.sourceScore}}:{}),family:c.family,independentCADAccepted:false,physicalFitCertified:false,scope};
 }
 return Object.freeze({run,referencePack,handoff,scope});
});
