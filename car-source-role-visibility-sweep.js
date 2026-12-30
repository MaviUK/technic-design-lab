/* Original generated, dimension-only estimated perspective camera sweep.
 * Does not consume hidden fixture cameras, masks, images or semantic truth.
 * Freezes the existing labelled opaque roles; no new recognition or fit claim. */
(function(root,f){const local=typeof module==='object'&&module.exports,api=f(...(local?["car-calibrated-holdout-projection","cad-bridge","cad-native-raster","car-access-sha256"].map(n=>require('./'+n)):[root.TechnicCalibratedHoldoutProjection,root.TechnicCadBridge,root.TechnicCADNativeRaster,root.TechnicAccessSHA256]));if(local)module.exports=api;else root.TechnicSourceRoleVisibilitySweep=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Cam,B,R,H){
'use strict';
const roles=['glass','headlight','rear-lamp','grille','front-bumper','rear-bumper'],rad=x=>x*Math.PI/180,dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),scope='Dimension-bound, estimated perspective source-triangle role preservation only. Not independent views or verified physical glazing.';
function role(l,p){const a={...l.featureBodywork?.appearance,...l.fascia?.appearance,...l.cabinGlazing?.appearance,...l.endGlazing?.appearance},x=a[p.id];return ['side-window','rear-window','windscreen'].includes(x)?'glass':roles.includes(x)?x:null;}
function specs(dim,{width=400,height=250}={}){
 const L=dim.lengthStuds,W=dim.overallWidthStuds,Y=dim.heightStuds;
 if(![L,W,Y].every(v=>Number.isFinite(v)&&v>0)||!Number.isInteger(width)||!Number.isInteger(height)||width<240||width>600||height<180||height>400)throw Error('Invalid fixed estimate dimensions');
 const centre=[L/2,Y/2,0],corner=[];for(const x of [0,L])for(const y of [0,Y])for(const z of [-W/2,W/2])corner.push([x,y,z].map((v,i)=>v-centre[i]));
 const distance=Math.hypot(L,W,Y)*1.8,views=[];
 // Prespecified uniform coverage; no camera obtained from a benchmark.
 for(const [projection,yaws,pitches] of [['orthographic',[0,90,180,270],[0]],['pinhole',Array.from({length:12},(_,i)=>i*30),[18]],['pinhole',[45,135,225,315],[35]],['orthographic',[0],[90]]]){
  for(const yaw of yaws)for(const pitch of pitches){const a=rad(yaw),b=rad(pitch),forward=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)],right=[-Math.sin(a),0,Math.cos(a)],vertical=[-Math.cos(a)*Math.sin(b),Math.cos(b),-Math.sin(a)*Math.sin(b)];
   const ps=corner.map(v=>{const k=projection==='pinhole'?distance/(distance-dot(v,forward)):1;return [dot(v,right)*k,dot(v,vertical)*k];}),scale=Math.min((width-42)/(2*Math.max(...ps.map(p=>Math.abs(p[0])))),(height-42)/(2*Math.max(...ps.map(p=>Math.abs(p[1])))));
   views.push({id:projection+'-'+yaw+'-'+pitch,camera:{projection,centre,forward,right,vertical,scale,distance:projection==='pinhole'?distance:null},width,height});
  }
 }
 return views;
}
function create(original,meshes,options){
 const fixed=JSON.stringify([original.dimensions,original.mount.groundPlaneStuds]),views=specs(original.dimensions,options),identity=H.hash(JSON.stringify([fixed,views,original.placements,original.placements.map(p=>role(original,p))])),ground=original.mount.groundPlaneStuds,cache=new WeakMap();
 function capture(l){if(JSON.stringify([l.dimensions,l.mount.groundPlaneStuds])!==fixed)throw Error('Fixed dimensions changed');
  const raw=JSON.stringify([l.placements,l.placements.map(p=>role(l,p))]),prev=cache.get(l.placements);if(prev?.raw===raw)return prev.results;
  const ds=views.map(v=>Cam.create(v.camera,v.width,v.height)),rows=B.exportModel(l.placements).records;
  for(const [i,r] of rows.entries()){const mesh=R.recordMesh(r,meshes.get(r.modelId),ground),label=roles.indexOf(role(l,l.placements[i]))+2;for(const d of ds)d.draw(mesh,v=>v,label);}
  const results=ds.map(d=>d.result());cache.set(l.placements,{raw,results});return results;
 }
 const before=capture(original);
 function compare(candidate){
  const after=capture(candidate),rows=views.map((v,i)=>{const a=before[i],b=after[i],details=roles.map((role,j)=>{const k=j+2;let old=0,next=0,lost=0,gained=0,ambiguousBefore=0,ambiguousAfter=0;
   for(let q=0;q<a.mask.length;q++){const p=a.roles[q]===k&&!a.ambiguous[q],n=b.roles[q]===k&&!b.ambiguous[q];old+=+p;next+=+n;lost+=+(p&&!n);gained+=+(n&&!p);ambiguousBefore+=+(a.roles[q]===k&&!!a.ambiguous[q]);ambiguousAfter+=+(b.roles[q]===k&&!!b.ambiguous[q]);}
   return {role,old,next,lost,gained,ambiguousBefore,ambiguousAfter,eligible:lost===0&&gained===0&&ambiguousAfter<=ambiguousBefore};});return {id:v.id,clipped:a.clipped||b.clipped,details,eligible:!a.clipped&&!b.clipped&&details.every(x=>x.eligible)};});
  return {schema:'technic-estimated-perspective-role-preservation-v1',identity,views:rows,eligible:rows.every(r=>r.eligible),lost:rows.flatMap(r=>r.details).reduce((n,r)=>n+r.lost,0),gained:rows.flatMap(r=>r.details).reduce((n,r)=>n+r.gained,0),heldOutUsedForSelection:false,independentCADAccepted:false,physicalFitCertified:false,scope};
 }
 return Object.freeze({compare,identity,views,scope});
}
return Object.freeze({create,specs,roles,scope});

});
