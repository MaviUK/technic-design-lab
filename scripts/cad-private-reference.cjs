#!/usr/bin/env node
// Private sheet regression; only summary numbers leave the caller's directory.
// Source bundles are checked against registry hashes, not LeoCAD output.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),Sheet=require('../car-reference-sheet'),Review=require('../car-reference-review'),Scale=require('../car-scale-model'),Mount=require('../car-wheel-mount'),V=require('../car-vehicle-target'),N=require('../car-nine-view-evaluation'),B=require('../cad-bridge'),G=require('./compare-cad-geometry.cjs'),F=require('./cad-fixed-frame.cjs'),Features=require('./cad-feature-feedback.cjs');
function sourceMesh(raw,meshes,ground=0){
 const vertices=[],triangles=[];
 for(const r of B.exportModel(raw).records){
  const data=meshes.get(r.modelId).faces;
  for(let i=0;i<data.length;i+=12)for(let j=0;j<9;j+=3){
   const p=[data[i+j],data[i+j+1],data[i+j+2]],q=r.position.map((v,k)=>v+p.reduce((s,n,l)=>s+n*r.matrix[k*3+l],0));triangles.push(vertices.length);vertices.push([q[0]/20,-q[1]/20-ground,-q[2]/20]);
  }
 }
 return {vertices,triangles:Uint32Array.from(triangles),basis:'checked-ldraw-source-not-leocad'};
}
function run(file,width,height,mode,bundleDir,out){
 const data=new Uint8ClampedArray(fs.readFileSync(file));assert.equal(data.length,width*height*4);
 const tiles=Sheet.split({width,height,data}),review=Review.inspect(tiles,Review.defaults,55),{side,front,top,otherEnd}=review.profiles;assert(side?.wheels&&front&&top);
 const fitted=Review.reconcile(review,side,side.wheels,{frontProfile:front,topProfile:top,frontDirection:'left',allowSide:true,allowEnd:true}),paint=Review.paintSuggestion(review,side);
 const plan=Scale.plan(fitted.designProfile||side,side.wheels,{mode,frontEnd:'left',frontView:front,topView:top,colour:paint?.colour||side.colour,endWidthRatio:fitted.endWidthRatio??null}),mounted=Mount.attach(Scale.build(plan));
 const target=V.reconstruct(plan,{primaryEnd:front,secondaryEnd:otherEnd}),source={side:{profile:side,basis:'generated-reference-sheet'},front:{profile:front,basis:'generated-reference-sheet'},top:{profile:top,basis:'generated-reference-sheet'},review,tiles,frontDirection:'left'},ref=F.pack(N.prepare(target,source));
 const d={id:'mounted',frontEnd:'left',ground:mounted.mount.groundPlaneStuds,placements:mounted.placements};
 assert.equal(mounted.mount.status,'nominal-mounted');assert(B.verifyRoundTrip(d.placements).unchanged);
 const features=Features.prepare(F.unpack(ref),plan),mesh=sourceMesh(d.placements,G.loadNative(bundleDir),d.ground),result=F.evaluate(ref,d,mesh,features),demand=F.proxyGuide(ref,d,mesh,features).supportDemand?.(target)??{schema:'technic-support-demand-v1',specHash:features.specHash,regions:[],stations:[],reason:'No measured focus regions.',physicalFitCertified:false};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'reference.json'),JSON.stringify(ref));fs.writeFileSync(path.join(out,'design.json'),JSON.stringify(d));
 fs.writeFileSync(path.join(out,'source-diagnostic.json'),JSON.stringify(result,null,2));
 fs.writeFileSync(path.join(out,'feature-diagnostic.json'),JSON.stringify({landmarks:features.landmarks,manifest:features.manifest,focus:Features.focus(result.features.actual),regions:result.features.actual.regions,physicalFitCertified:false},null,2));
 fs.writeFileSync(path.join(out,'support-demand.json'),JSON.stringify(demand,null,2));
 console.log(JSON.stringify({parts:result.parts,scored:result.actual.scoredViews,valid:result.actual.valid,nominal:result.nominal.weightedIoUPercent,sourceMesh:result.actual.weightedIoUPercent,weakest:result.actual.views.filter(v=>v.iouPercent!==null).sort((a,b)=>a.iouPercent-b.iouPercent).slice(0,3).map(v=>[v.id,v.iouPercent]),basis:result.geometryBasis}));
}
if(require.main===module){const [file,w,h,mode,bundles,out]=process.argv.slice(2);if(!out)throw Error('Usage: cad-private-reference.cjs sheet.rgba width height wheel-mode bundle-dir private-output-dir');run(file,+w,+h,mode,bundles,out);}
module.exports={sourceMesh};
