/* Original articulated-shock source diagnostic. The pinned LDraw assembly
 * contains two rigid components and an extended coil, not a compressed coil.
 * This diagnostic never substitutes those components for a saleable shock. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TechnicShockSource=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const minSpan=4.625,maxSpan=5.375,extended=5.5,E=1e-7;
 const halfBush=Object.freeze({part:'4265c',modelId:'32123a',radiusStuds:.45005,halfWidthStuds:.25,source:'Pinned official LDraw half-bush mesh, outward-rounded XY radial projection; original Z extent.'});
 const fiveAxle=Object.freeze({part:'32073',modelId:'32073',radiusStuds:.30005,halfLengthStuds:2.5,source:'Pinned official LDraw 5L axle mesh, outward-rounded radial projection; keep nominal full 5L axial length.'});
 const configurations=Object.freeze({'73129':'70038','76537':'22977'});
 const scope='Rigid cylinder and piston geometry from the hash-pinned LDraw shortcut, with axial piston translation only. The extended coil is documented but compressed wire deformation, preload, stiffness, load, physical fit and an assembled compressed CAD model remain unverified. The diagnostic does not change the parts inventory or native CAD export gate.';
 const outward=n=>Math.ceil((n-1e-9)*1000)/1000;
 // The distance from a vertex to the axis segment is convex in its axial
 // coordinate. Rigid piston translation and fixed cylinder coordinates imply
 // the shortest span is the worst case (only the opposite eye approaches).
 // The admissible capsule is convex, therefore contains every triangle if
 // and only if it contains all three vertices.
 function profile(bundle,parse,id){
   if(!configurations[id]||bundle?.root!=='parts/'+id+'.dat')throw Error('Unknown shock shortcut');
   const refs=bundle.files[bundle.root].split(/\r?\n/).map(x=>x.trim().split(/\s+/)).filter(a=>a[0]==='1');
   const expected=[['0',110,'4254'],['16',0,'4255'],['494',56,configurations[id]]];
   if(refs.length!==3||refs.some((a,i)=>{const [colour,y,part]=expected[i];return a.length!==15||a[1]!==colour||a[14]!==part+'.dat'||JSON.stringify(a.slice(2,14).map(Number))!==JSON.stringify([0,y,0,1,0,0,0,1,0,0,0,1]);}))throw Error('Shock shortcut component placement changed');
   const components=expected.map(([colour,y,part],i)=>{
     const m=parse({...bundle,root:'parts/'+part+'.dat'}),lower=m.center.map((n,j)=>n-m.size[j]/2),upper=m.center.map((n,j)=>n+m.size[j]/2);
     let cap=0,width=0;
     // The coil is evaluated in its actual EXTENDED source pose only.
     const span=i===2?extended*20:minSpan*20,shift=i===0?span:y;
     for(let p=0;p<m.faces.length;p+=12)for(let j=0;j<9;j+=3){const x=m.faces[p+j],v=m.faces[p+j+1]+shift,z=m.faces[p+j+2];cap=Math.max(cap,Math.hypot(x,Math.max(-v,v-span,0)));width=Math.max(width,Math.abs(z));}
     return {part,colour,role:['piston','cylinder','extended-coil'][i],translationLdu:[0,y,0],boundsLdu:{min:lower.map(n=>+n.toFixed(5)),max:upper.map(n=>+n.toFixed(5))},triangles:m.faces.length/12,capsuleRadiusLdu:outward(cap),halfWidthLdu:outward(width)};
   });
   const full=parse(bundle);if(full.faces.length/12!==components.reduce((n,c)=>n+c.triangles,0))throw Error('Incomplete shock component geometry');
   const rigid=components.slice(0,2);
   return {id,extendedEyeSpanStuds:extended,minimumAnalysedSpanStuds:minSpan,maximumAnalysedSpanStuds:maxSpan,components,rigidRadiusStuds:Math.max(...rigid.map(c=>c.capsuleRadiusLdu))/20,rigidHalfWidthStuds:Math.max(...rigid.map(c=>c.halfWidthLdu))/20,extendedTriangles:full.faces.length/12};
 }
 function describe(p,span){
   if(!p||!configurations[p.id]||!Number.isFinite(span)||span<minSpan-E||span>extended+E)throw Error('Shock span outside source diagnostic range');
   const stroke=extended*20-span*20,coil=p.components[2],c0=coil.translationLdu[1]+coil.boundsLdu.min[1],c1=coil.translationLdu[1]+coil.boundsLdu.max[1]-stroke;
   if(c1<=c0)throw Error('No positive spring-seat interval');
   return {part:p.id,eyeSpanStuds:span,compressionStuds:extended-span,rigidComponents:p.components.slice(0,2).map(c=>({part:c.part,role:c.role,translationLdu:c.role==='piston'?[0,span*20,0]:c.translationLdu.slice(),matrix:[1,0,0,0,1,0,0,0,1]})),spring:{part:coil.part,estimatedSeatIntervalLdu:[c0,c1],compressedGeometryAvailable:false},saleableAssemblyQuantity:1,sourceNativeExportAvailable:Math.abs(span-extended)<E,physicalFitCertified:false};
 }
 function clearanceOptions(profile){if(!profile||!configurations[profile.id])throw Error('Unknown rigid source profile');return {analyticPlane:true,relativeFrame:true,radialEnvelopeStuds:profile.rigidRadiusStuds,halfWidthStuds:profile.rigidHalfWidthStuds,halfBushSourceRadiusStuds:halfBush.radiusStuds,fiveAxleSourceRadiusStuds:fiveAxle.radiusStuds};}
 function audit(p,range,sourceSweep,neutralSpan){
   if(!range||!Number.isFinite(range.minSpanStuds)||!Number.isFinite(range.maxSpanStuds)||range.minSpanStuds<minSpan-E||range.maxSpanStuds>maxSpan+E||range.minSpanStuds>neutralSpan+1e-6||range.maxSpanStuds<neutralSpan-1e-6)throw Error('Shock motion range is outside source diagnostic interval');
   // A full source-envelope audit must preserve the ENTIRE accepted range,
   // not just a shorter still-moving range or a neutral pose.
   const preserved=!!sourceSweep?.ok&&sourceSweep.minDegrees<=range.minDegrees+E&&sourceSweep.maxDegrees>=range.maxDegrees-E;
   return {status:preserved?'rigid-source-envelope-range-retained':'rigid-source-envelope-range-withheld',sourcePart:p.id,rigidRadiusStuds:p.rigidRadiusStuds,rigidHalfWidthStuds:p.rigidHalfWidthStuds,nominalRadiusStuds:.5,nominalRange:{minDegrees:range.minDegrees,maxDegrees:range.maxDegrees},sourceSweep,rangeRetained:preserved,neutral:describe(p,neutralSpan),minimumSpan:describe(p,range.minSpanStuds),maximumSpan:describe(p,range.maxSpanStuds),coilDeformationVerified:false,physicalFitCertified:false,scope};
 }
 return Object.freeze({profile,describe,audit,clearanceOptions,halfBush,fiveAxle,scope});
});
