/* On-demand, neutral shaded source triangles. All cameras and pixel
 * coverage match the fixed comparison. This is not LeoCAD or colour evidence. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./cad-native-raster'):root.TechnicCADNativeRaster,local?require('./cad-fixed-projection'):root.TechnicCADFixedProjection,local?require('./car-nine-view-evaluation'):root.TechnicNineViewEvaluation,local?require('./car-fixed-view-visuals'):root.TechnicFixedViewVisuals,local?require('./parts'):root.TechnicParts,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicCandidateSurface=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(B,R,P,N,V,Parts,C){
 'use strict';
 const W=N.WIDTH,H=N.HEIGHT,SIZE=W*H,BASIS='neutral-shaded-checked-ldraw-source-v1';
 const colour=r=>Parts.byId[r.part]?.kind==='tyre'?[65,70,77]:[161,175,188];
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 function validFrame(f){
   if(!f||![f.u,f.v,f.n].every(vec)||![f.scale,f.ox,f.oy].every(Number.isFinite)||f.scale<=0||f.scale>1000||Math.abs(f.ox)>100000||Math.abs(f.oy)>100000)return false;
   return [f.u,f.v,f.n].every(v=>Math.abs(dot(v,v)-1)<1e-6)&&[[f.u,f.v],[f.u,f.n],[f.v,f.n]].every(([a,b])=>Math.abs(dot(a,b))<1e-6);
 }
 function render({design,reference,visuals},meshes,progress=()=>{}){
   if(!design?.id||!Array.isArray(design.placements)||!design.placements.length||design.placements.length>C.MAX||!Number.isFinite(design.ground??0)||Math.abs(design.ground??0)>100)throw Error('Candidate requires 1–'+C.MAX+' mapped parts and a bounded ground plane.');
   if(reference?.schema!=='technic-cad-reference-pack-v1'||visuals?.schema!==V.schema||reference.views?.length!==N.poses.length||visuals.source?.length!==N.poses.length)throw Error('Complete measured source geometry is required.');
   if(!B.verifyRoundTrip(design.placements).unchanged)throw Error('Candidate CAD placement round trip changed.');
   const records=B.exportModel(design.placements).records,parts=records.map(r=>({mesh:R.recordMesh(r,meshes.get(r.modelId),design.ground??0),colour:colour(r)}));
   const views=reference.views.map((f,i)=>{
     const id=N.poses[i].id,expected=visuals.source[i];if(f.id!==id||expected?.id!==id||!validFrame(f)||typeof expected.clipped!=='boolean')throw Error('Fixed camera evidence differs.');
     progress('Shading '+N.poses[i].label+' ('+(i+1)+' of 9)…');
     const depth=new Float64Array(SIZE).fill(-Infinity),data=new Uint8ClampedArray(SIZE*4),mask=new Uint8Array(SIZE);
     let clipped=false;
     for(const p of parts){const r=P.project(p.mesh,f,{depth,data,colour:p.colour});clipped||=r.clipped;for(let j=0;j<SIZE;j++)mask[j]|=r.mask[j];}
     const previous=V.unpackMask(expected.bits);
     if(clipped!==expected.clipped||mask.some((x,j)=>x!==previous[j]||x!==Number(depth[j]>-Infinity)||x!==Number(data[j*4+3]===255)))throw Error('Shaded foreground does not match the exact measured source mask.');
     for(let j=0;j<SIZE;j++)if(!mask[j])data.set([237,240,243,255],j*4);
     return {id,clipped,image:{width:W,height:H,data}};
   });
   return {schema:BASIS,candidateId:design.id,views,independentCADAccepted:false,physicalFitCertified:false};
 }
 return Object.freeze({render,BASIS});
});
