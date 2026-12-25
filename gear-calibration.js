/* v0.31: geometry anchors transcribed from CC BY 4.0 LDraw.org CAD
 * primitives. Values below are selected cross-section points, NOT source
 * part files, manufacturer metrology, or independently verified moulds.
 *
 * Source and attribution:
 * 10928.dat / p/tooth8a.dat — Daniele Benedettelli, Willy Tschager,
 * LDraw Parts Tracker contributors (2024-02), CC BY 4.0:
 * https://library.ldraw.org/parts/312
 * https://library.ldraw.org/parts/22746
 * 3648b.dat / s/3648s01.dat / p/tooth24.dat —
 * Remco Braak, Lance Hopenwasser, Willy Tschager and LDraw contributors,
 * CC BY 4.0:
 * https://library.ldraw.org/parts/6672
 * https://library.ldraw.org/parts/18432
 * https://library.ldraw.org/parts/22740
 *
 * LDraw uses 20 LDU per LEGO stud. These CAD models themselves are not
 * proof of tolerances, tooth engagement or physical fit.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,
   typeof module==='object'&&module.exports?require('./gear-profile.js'):root.TechnicToothProfile
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicGearCalibration=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,T){
 'use strict';
 const SCHEMA='technic-ldraw-gear-cad-benchmark-v1',LDU=20,EPS=1e-9;
 const fail=msg=>{throw Error(msg);};
 const round=n=>Math.round(n*1e6)/1e6;
 const SOURCES=Object.freeze({
   '10928':Object.freeze({
     id:'10928',teeth:8,title:'8T reinforced',
     author:'Daniele Benedettelli; tooth primitive Willy Tschager',
     gear:'https://library.ldraw.org/parts/312',
     primitive:'https://library.ldraw.org/parts/22746',
     toothCentreLdu:7,bodyRadiusLdu:7.5,
     // Local X: tangential displacement, local Y: distance from the
     // tooth8a.dat subpart origin. Top/shoulder/root profile landmarks.
     landmarks:Object.freeze([
       [-1.35,.232],[-1.5,2.1],[-1.5,3.4],[-.7,5.43],
       [.7,5.43],[1.5,3.4],[1.5,2.1],[1.35,.232]
     ])
   }),
   '3648b':Object.freeze({
     id:'3648b',teeth:24,title:'24T single axle hole',
     author:'Remco Braak; subpart Lance Hopenwasser; tooth primitive Willy Tschager',
     gear:'https://library.ldraw.org/parts/6672',
     primitive:'https://library.ldraw.org/parts/22740',
     toothCentreLdu:27.04,bodyRadiusLdu:27.04,
     landmarks:Object.freeze([
       [-2.25,-.1475],[-1.75,2.8525],[-.8,5.35],
       [.8,5.35],[1.75,2.8525],[2.25,-.1475]
     ])
   })
 });
 const freeze=o=>Object.freeze(o);
 const modelFor=id=>{
   if(!Object.hasOwn(SOURCES,id)||!P.byId[id])fail('Only CAD-referenced nominal gears 10928 and 3648b are currently supported.');
   return SOURCES[id];
 };
 function referenceOutline(id){
   const d=modelFor(id),coords=[],pitch=2*Math.PI/d.teeth;
   for(let tooth=0;tooth<d.teeth;tooth++){
     const t=tooth*pitch;
     // Simple root-circle bridge; the tooth landmarks are sourced from
     // LDraw CAD cross-sections. Non-tooth body is not a full 3D import.
     const root=d.bodyRadiusLdu/LDU;
     coords.push([root*Math.cos(t-pitch/2),root*Math.sin(t-pitch/2)]);
     for(const [tangent,along] of d.landmarks){
       const yy=d.toothCentreLdu+along,theta=t+Math.atan2(tangent,yy);
       const radius=Math.hypot(tangent,yy)/LDU;
       coords.push([radius*Math.cos(theta),radius*Math.sin(theta)]);
     }
   }
   return coords;
 }
 function posed(id,angleDegrees=0,center=[0,0]){
   if(typeof angleDegrees!=='number'||!Number.isFinite(angleDegrees)||
     Math.abs(angleDegrees)>36000||!Array.isArray(center)||center.length!==2||
     center.some(x=>typeof x!=='number'||!Number.isFinite(x)))
     fail('Invalid CAD-reference polygon pose.');
   const angle=angleDegrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
   return referenceOutline(id).map(([x,y])=>[
     center[0]+x*c-y*s,center[1]+x*s+y*c
   ]);
 }
 function referenceStats(id){
   const d=modelFor(id),outline=referenceOutline(id),
     radii=outline.map(p=>Math.hypot(...p));
   return {
     partId:id,name:d.title,teeth:d.teeth,
     cadRootRadiusStuds:round(Math.min(...radii)),
     cadTipRadiusStuds:round(Math.max(...radii)),
     declaredBodyRadiusStuds:round(d.bodyRadiusLdu/LDU),
     nominalTipRadiusStuds:P.byId[id].radius,
     tipRadiusDifferenceStuds:round(P.byId[id].radius-Math.max(...radii)),
     teethCrossSectionVertices:outline.length,
     sourceUrl:d.gear,primitiveUrl:d.primitive,author:d.author,
     provenance:'LDraw community CAD-derived anchors, CC BY 4.0; not physical metrology'
   };
 }
 function rayRadius(poly,theta){
   const dx=Math.cos(theta),dy=Math.sin(theta);
   let outer=0;
   for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],vx=b[0]-a[0],vy=b[1]-a[1],
       det=dx*vy-dy*vx;
     if(Math.abs(det)<1e-12)continue;
     const t=(a[0]*vy-a[1]*vx)/det,
       u=(a[0]*dy-a[1]*dx)/det;
     if(t>=0&&u>=-EPS&&u<=1+EPS)outer=Math.max(outer,t);
   }
   return outer;
 }
 function difference(id,{samples=360}={}){
   modelFor(id);
   if(!Number.isInteger(samples)||samples<24||samples>720)fail('Radial comparison must use 24–720 samples.');
   const approx=T.polygon(P.byId[id]),cad=referenceOutline(id);
   let sum=0,worst=0,different=0;
   for(let i=0;i<samples;i++){
     const a=2*Math.PI*i/samples,
       v1=rayRadius(approx,a),v2=rayRadius(cad,a),
       d=Math.abs(v1-v2);
     sum+=d*d;worst=Math.max(worst,d);
     if(d>.005)different++;
   }
   return {...referenceStats(id),
     samples,rmsRadialDifferenceStuds:round(Math.sqrt(sum/samples)),
     maximumRadialDifferenceStuds:round(worst),
     samplesDifferingMoreThan005Studs:different,
     modelAgreement:'not-calibrated; difference is against LDraw CAD not a measured mould',
     readyForPublicLearning:false
   };
 }
 function stageCadTrial(driver,driven,centres,phases,speeds,{frames=49}={}){
   if(!Number.isInteger(frames)||frames<17||frames>121)
     fail('Use 17–121 bounded CAD reference samples.');
   const d1=modelFor(driver),d2=modelFor(driven);
   let hits=0,first=null;
   for(let i=0;i<frames;i++){
     const degrees=360*i/(frames-1),
       a=posed(d1.id,phases[0]+degrees*speeds[0],centres[0]),
       b=posed(d2.id,phases[1]+degrees*speeds[1],centres[1]);
     if(T.overlaps(a,b)){
       hits++;if(first===null)first=round(degrees);
     }
   }
   return {framesTested:frames,overlapFrames:hits,firstOverlapInputDegrees:first,
     result:hits?'cad-reference-planar-overlap-warning':'no-cad-reference-overlap-sampled'};
 }
 function compareGearbox(placements,{frames=49}={}){
   if(!T.twoStageLayout(placements))
     fail('Load an original nine-piece or thirteen-piece offset two-stage gearbox.');
   if(!Number.isInteger(frames)||frames<17||frames>121)
     fail('Use 17–121 bounded CAD comparison frames.');
   const byId=new Map(placements.map(p=>[p.id,p]));
   const which=['stage1-driver','stage1-driven','stage2-driver','stage2-driven'];
   if(which.some(id=>!byId.has(id)))fail('Two-stage gearbox lacks required gear placements.');
   if(which.some(id=>!SOURCES[byId.get(id).part]))
     fail('CAD comparison currently supports only gears 10928 and 3648b; unsupported gears are not silently approximated.');
   const base=T.phaseStudy(placements,P.byId,{frames,phaseSteps:16}),
     a=byId.get('stage1-driver'),b=byId.get('stage1-driven'),
     c=byId.get('stage2-driver'),d=byId.get('stage2-driven'),
     ph=base.phasesDegrees,
     s1=P.byId[a.part].teeth/P.byId[b.part].teeth,
     s2=P.byId[c.part].teeth/P.byId[d.part].teeth,
     p1=stageCadTrial(a.part,b.part,[a.position.slice(0,2),b.position.slice(0,2)],
       [ph['stage1-driver'],ph['stage1-driven']],[1,-s1],{frames}),
     p2=stageCadTrial(c.part,d.part,[c.position.slice(0,2),d.position.slice(0,2)],
       [ph['stage2-driver'],ph['stage2-driven']],[-s1,s1*s2],{frames});
   return {
     schema:SCHEMA,kind:'two-stage-gear-cad-comparison',
     calibrationStatus:'cad-reference-not-physical-verification',
     sourceUnit:'LDraw units (20 LDU = 1 stud)',
     parts:[difference('10928'),difference('3648b')],
     phasesDegrees:{...ph},
     sourceProfile:{
       nominalOverlapFrames:base.totalOverlapFrames,
       cadReferenceOverlapFrames:p1.overlapFrames+p2.overlapFrames,
       framesPerStage:frames,
       totalFrameComparisons:frames*2
     },
     stages:[
       {id:'stage1',nominalOverlapFrames:base.stages[0].trial.overlapFrames,
         cadOverlapFrames:p1.overlapFrames},
       {id:'stage2',nominalOverlapFrames:base.stages[1].trial.overlapFrames,
         cadOverlapFrames:p2.overlapFrames}
     ],
     modelGap:'Different 2D overlap counts are sensitivity to geometry assumptions, not proof of physical collision/clearance.',
     realToothDimensions:'not-measured',physicalVerification:'not-tested',
     dynamic3dCollision:'not-performed',readyForPublicLearning:false,
     licence:'LDraw geometry landmarks CC BY 4.0; source and author attribution in SOURCES'
   };
 }
 return freeze({schema:SCHEMA,referenceStats,difference,referenceOutline,
   posed,stageCadTrial,compareGearbox,sourceRecords:freeze(Object.values(SOURCES).map(x=>
     freeze({id:x.id,author:x.author,gear:x.gear,primitive:x.primitive,
       licence:'CC BY 4.0; LDraw community CAD not physical metrology'})))});
});
