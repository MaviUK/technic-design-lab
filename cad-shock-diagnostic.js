/* Separate pose-diagnostic LDraw interchange. The model is deliberately NOT
 * a saleable parts assembly: the spring is an axial-affine geometry hypothesis.
 * Never pass this output to native inventory, access sequencing or acceptance. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections,local?require('./cad-bridge'):root.TechnicCadBridge,local?require('./car-shock-source'):root.TechnicShockSource,local?require('./car-shock-source-profiles'):root.TechnicShockSourceProfiles);
 if(local)module.exports=api;else root.TechnicShockDiagnostic=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,B,S,Profiles){
 'use strict';
 const schema='technic-articulated-geometry-diagnostic-v1',scope='Rigid piston and cylinder source placements plus an axial-affine coil geometry hypothesis. Not a native saleable assembly, actual compressed wire, inventory, building instructions, physical fit or independently accepted model.';
 const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],round=n=>Number(n.toFixed(8))||0;
 const flip=v=>[v[0],-v[1],-v[2]],transform=(matrix,v)=>[0,1,2].map(i=>dot(matrix.slice(i*3,i*3+3),v));
 function shockRecords(p){
   const a=C.place(p),profile=Profiles[p.part];
   if(!profile||p.shockSpanStuds===undefined||!['unspecified',undefined,null].includes(p.colour_key))throw Error('Choose a mapped variable-span shock with unspecified colour.');
   const desc=S.describe(profile,p.shockSpanStuds),coil=profile.components[2],springMin=coil.boundsLdu.min[1],springMax=coil.boundsLdu.max[1],length=springMax-springMin,[c0,c1]=desc.spring.estimatedSeatIntervalLdu,scale=(c1-c0)/length;
   if(!(scale>0&&scale<=1+1e-7))throw Error('Invalid affine coil interval.');
   // The source axis is +Y; the local part axis along the two eyes is +X.
   const ux=flip(cross(a.axis,a.along).map(x=>-x)),uy=flip(a.along),uz=flip(a.axis),rot=[0,1,2].flatMap(i=>[ux[i],uy[i],uz[i]]),origin=flip(a.position.map(x=>x*20));
   const records=profile.components.map((c,i)=>{
     const affine=i===2?scale:1,y=i===0?p.shockSpanStuds*20:i===1?c.translationLdu[1]:c0-springMin*scale;
     const t=transform(rot,[0,y,0]);
     return {id:p.id+':'+c.role,ownerId:p.id,modelId:c.part,colour:c.colour,position:origin.map((x,j)=>round(x+t[j])),matrix:rot.map((x,j)=>round(x*(j%3===1?affine:1))),role:c.role,geometryBasis:i===2?'estimated-axial-affine-coil':'rigid-source-component'};
   });
   // Convex cylinder/capsule envelope: the affine hypothesis contracts only
   // the spring's axial interval, leaving its actual transverse mesh unchanged.
   if(c0<0||c1>p.shockSpanStuds*20||coil.capsuleRadiusLdu>profile.rigidRadiusStuds*20+1e-7||coil.halfWidthLdu>profile.rigidHalfWidthStuds*20+1e-7)throw Error('Affine coil escapes the verified rigid envelope.');
   return {records,descriptor:{part:p.part,ownerId:p.id,eyeSpanStuds:p.shockSpanStuds,coilAxialScale:scale,springSeatIntervalLdu:[c0,c1],affineCoilContained:true,transverseEnvelopeHeadroomLdu:[profile.rigidRadiusStuds*20-coil.capsuleRadiusLdu,profile.rigidHalfWidthStuds*20-coil.halfWidthLdu],actualCompressedWireVerified:false,physicalFitCertified:false}};
 }
 function cameras(raw,frontEnd='left'){
   const placed=raw.map(C.place),bounds=placed.flatMap(p=>p.rod?[p.rod.box]:p.cells.map(c=>c.box)),lo=[0,1,2].map(i=>Math.min(...bounds.map(b=>b.min[i]))),hi=[0,1,2].map(i=>Math.max(...bounds.map(b=>b.max[i]))),target=lo.map((x,i)=>(x+hi[i])*10),d=Math.max(100,Math.hypot(...hi.map((x,i)=>x-lo[i]))*50),f=frontEnd==='right'?1:-1;
   const poses=[['front',0,1],['front-left',1,1],['left',1,0],['rear-left',1,-1],['rear',0,-1],['rear-right',-1,-1],['right',-1,0],['front-right',-1,1],['overhead',0,0]];
   return poses.map(([id,side,end])=>{const oblique=side&&end,ang=oblique?Math.PI/4:end?0:Math.PI/2,e=oblique?Math.PI/12:0,x=f*end*Math.cos(ang),z=-f*side*Math.sin(ang),n=id==='overhead'?[0,1,0]:[x*Math.cos(e),Math.sin(e),z*Math.cos(e)],up=id==='overhead'?[0,0,f]:[-x*Math.sin(e),Math.cos(e),-z*Math.sin(e)];
     return {id,position:flip(target.map((x,i)=>x+d*n[i])).map(round),target:flip(target).map(round),up:flip(up).map(round),orthographic:true};});
 }
 function exportDiagnostic(raw){
   if(!Array.isArray(raw)||!raw.length||raw.length>500||new Set(raw.map(p=>p?.id)).size!==raw.length)throw Error('Choose 1–500 uniquely identified placements.');
   const records=[],shocks=[];
   for(const p of raw){if(!/^[a-zA-Z0-9_.:-]{1,80}$/.test(p?.id))throw Error('Invalid placement identity.');
     if(p.shockSpanStuds!==undefined){const q=shockRecords(p);records.push(...q.records);shocks.push(q.descriptor);}
     else records.push(...B.exportModel([p]).records.map(r=>({...r,ownerId:r.id,role:'unchanged-native-part',geometryBasis:'native-source'})));
   }
   if(!shocks.length)throw Error('No articulated shock in this diagnostic.');
   const ldr=['0 Technic Design Lab - DIAGNOSTIC GEOMETRY ONLY','0 '+scope,'0 Source: official LDraw parts library, pinned release; geometry referenced, not embedded.','0 No assembly sequence. Do not use CAD component counts as purchase inventory.',...records.flatMap(r=>['0 !TECHNIC_DIAGNOSTIC_OWNER '+r.ownerId+' '+r.role,'1 '+[r.colour,...r.position,...r.matrix,r.modelId+'.dat'].join(' ')])].join('\n')+'\n';
   return {schema,ldr,records,shocks,cameras:cameras(raw),originalPlacementCount:raw.length,renderComponentCount:records.length,independentCADAccepted:false,physicalFitCertified:false,scope};
 }
 return Object.freeze({schema,scope,shockRecords,exportDiagnostic});
});
