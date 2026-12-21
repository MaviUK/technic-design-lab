/* v0.34: sample transverse sections of the existing LDraw meshes.
 * Source meshes are community CAD from LDraw 2026-11 (CC BY 4.0),
 * not measured manufactured gears. No replacement geometry is invented.
 * In the supported 10928, 4019, 3648b and 3649 meshes, the axle runs along Z and a tooth is centred on +X.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts,
   typeof module==='object'&&module.exports?require('./gear-profile.js'):root.TechnicToothProfile,
   typeof module==='object'&&module.exports?require('./gear-calibration.js'):root.TechnicGearCalibration
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicGearMeshSection=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,T,C){
 'use strict';
 const SCHEMA='technic-ldraw-mesh-section-review-v2', RELEASE='2026-11',
   LDU=20, EPS=1e-7, IDS=Object.freeze(['10928','4019','3648b','3649']),
   EXTRA_SOURCES=Object.freeze({
     '4019':Object.freeze({gear:'https://library.ldraw.org/parts/7497',author:'James Jessiman; tooth primitive Willy Tschager'}),
     '3649':Object.freeze({gear:'https://library.ldraw.org/parts/6673',author:'Adriano Aicardi; tooth primitive and subparts Donald Sutter'})
   }),
   // Aim for at least eight input-angle samples per moving tooth pitch,
   // with a bounded dense replay. The shared baseline grid is retained.
   TARGET_PER_PITCH=8, MAX_DENSE_INTERVALS=600,
   // Same physical offsets on both models, within the CAD tooth face.
   OFFSETS=[-.18,0,.18], SHOULDER_OFFSETS=[-.35,.35], COARSE=360,FINE=720;
 const fail=s=>{throw Error(s);};
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const round=x=>Math.round(x*1e6)/1e6;
 const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
 const delta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 const equal=(a,b)=>Math.hypot(...delta(a,b))<EPS;
 const unique=(pts,p)=>{if(!pts.some(q=>equal(p,q)))pts.push(p);};
 function model(id){if(!IDS.includes(id))fail('Mesh section review supports only 10928, 4019, 3648b and 3649.');return P.byId[id];}
 const hasLandmarks=id=>C.sourceRecords.some(s=>s.id===id);
 const sourceFor=id=>C.sourceRecords.find(s=>s.id===id)||EXTRA_SOURCES[id];
 function supportedGearboxIds(placements){
   if(!T.twoStageLayout(placements))
     fail('Load an original nine-piece, thirteen-piece or seventeen-piece two-stage base, with optional nominal bush stack.');
   const stageIds=['stage1-driver','stage1-driven','stage2-driver','stage2-driven'],
     gears=stageIds.map(id=>placements.find(p=>p.id===id));
   if(gears.some(p=>!p))fail('Two-stage gearbox lacks required gear placements.');
   for(const p of gears)model(p.part);
   return IDS.filter(id=>gears.some(p=>p.part===id));
 }
 // LDrawPreview.parse emits 9 coordinates and 3 colour values per triangle.
 // Intersect every triangle with the constant-Z plane, keeping coplanar
 // edges too. This is a surface slice, not a solid Boolean operation.
 function sectionSegments(mesh,zStuds){
   const f=mesh?.faces,z=zStuds*LDU;
   if(!(Array.isArray(f)||ArrayBuffer.isView(f))||!f.length||f.length%12||
      f.length>12*180000||!finite(zStuds)||Math.abs(zStuds)>2)
     fail('Invalid bounded LDraw triangle mesh or section offset.');
   const segments=[];
   function segment(a,b){if(!equal(a,b))segments.push([a,b]);}
   for(let i=0;i<f.length;i+=12){
     const pts=[0,3,6].map(j=>[f[i+j],f[i+j+1],f[i+j+2]]);
     if(pts.some(p=>!p.every(finite)))fail('Non-finite CAD vertex.');
     const d=pts.map(p=>p[2]-z),xy=p=>[p[0]/LDU,p[1]/LDU];
     if(d.every(a=>Math.abs(a)<=EPS)){
       for(let k=0;k<3;k++)segment(xy(pts[k]),xy(pts[(k+1)%3]));
       continue;
     }
     const hits=[];
     for(let k=0;k<3;k++){
       const j=(k+1)%3,a=pts[k],b=pts[j];
       if(Math.abs(d[k])<=EPS)unique(hits,xy(a));
       if((d[k]<-EPS&&d[j]>EPS)||(d[k]>EPS&&d[j]<-EPS)){
         const t=d[k]/(d[k]-d[j]);
         unique(hits,[(a[0]+t*(b[0]-a[0]))/LDU,(a[1]+t*(b[1]-a[1]))/LDU]);
       }
     }
     if(hits.length===2)segment(hits[0],hits[1]);
   }
   if(!segments.length)fail('No CAD surface intersections at the requested plane.');
   return segments;
 }
 function outerRadius(segments,theta){
   const u=[Math.cos(theta),Math.sin(theta)];
   let outer=null;
   for(const [a,b] of segments){
     const v=delta(b,a),det=cross(u,v);
     if(Math.abs(det)<1e-12){
       if(Math.abs(cross(u,a))<EPS&&Math.abs(cross(u,b))<EPS){
         const t=Math.max(a[0]*u[0]+a[1]*u[1],b[0]*u[0]+b[1]*u[1]);
         if(t>=0)outer=Math.max(outer??0,t);
       }
       continue;
     }
     const t=cross(a,v)/det,s=cross(a,u)/det;
     if(t>=0&&s>=-EPS&&s<=1+EPS)outer=Math.max(outer??0,t);
   }
   return outer;
 }
 const lines=poly=>poly.map((p,i)=>[p,poly[(i+1)%poly.length]]);
 function outline(segments,samples){
   const radii=[],polygon=[];
   for(let i=0;i<samples;i++){
     const theta=2*Math.PI*i/samples,r=outerRadius(segments,theta);
     // Refuse gaps instead of silently smoothing/filling absent measurements.
     if(r===null||r<=EPS)fail('CAD section lacks full radial surface coverage.');
     radii.push(r);polygon.push([r*Math.cos(theta),r*Math.sin(theta)]);
   }
   return {radii,polygon};
 }
 function stats(radii){
   return {minimumOuterRadiusStuds:round(Math.min(...radii)),maximumOuterRadiusStuds:round(Math.max(...radii))};
 }
 function profileGap(a,b){
   const errors=a.map((r,i)=>Math.abs(r-b[i]));
   return {rmsRadialDifferenceStuds:round(Math.sqrt(errors.reduce((s,d)=>s+d*d,0)/errors.length)),
     maximumRadialDifferenceStuds:round(Math.max(...errors))};
 }
 function extract(id,mesh){
   const def=model(id);
   if(!mesh||!Array.isArray(mesh.center)||mesh.center.length!==3||
      !mesh.center.every(x=>finite(x)&&Math.abs(x)<.01)||
      !Array.isArray(mesh.size)||mesh.size.length!==3||
      !mesh.size.every(x=>finite(x)&&x>0)||
      Math.abs(mesh.size[0]-mesh.size[1])>.1||
      mesh.size[0]/LDU>2*def.radius+.1||mesh.size[0]/LDU<2*def.radius-.2)
     fail('CAD mesh does not match the supported centred Z-axis gear dimensions.');
   const nominal=outline(lines(T.polygon(def)),FINE),
     landmark=hasLandmarks(id)?outline(lines(C.referenceOutline(id)),FINE):null;
   const sections=OFFSETS.map(z=>{
     const segments=sectionSegments(mesh,z),profile=outline(segments,FINE);
     return {zStuds:z,segments:segments.length,polygon:profile.polygon,radii:profile.radii,
       ...stats(profile.radii),
       nominalGap:profileGap(nominal.radii,profile.radii),
       landmarkGap:landmark?profileGap(landmark.radii,profile.radii):null};
   });
   // Inspect outside the main tooth face too, without constructing fictitious
   // closed polygons when spokes or an open cross-section leave gaps.
   const shoulderSlices=SHOULDER_OFFSETS.map(z=>{
     const segments=sectionSegments(mesh,z),radii=[];
     for(let i=0;i<FINE;i++){
       const r=outerRadius(segments,2*Math.PI*i/FINE);
       if(r!==null&&r>EPS)radii.push(r);
     }
     return {zStuds:z,segments:segments.length,coveredRays:radii.length,totalRays:FINE,
       maximumObservedOuterRadiusStuds:radii.length?round(Math.max(...radii)):null,
       result:'descriptive-shoulder-section-not-overlap-tested'};
   });
   const source=sourceFor(id);
   return {id,teeth:def.teeth,sourceUrl:source.gear,author:source.author,
     licence:'LDraw Parts Library, CC BY 4.0',release:RELEASE,
     triangles:mesh.faces.length/12,sizeStuds:mesh.size.map(x=>round(x/LDU)), landmarkAvailable:hasLandmarks(id),sections,shoulderSlices};
 }
 function pose(poly,degrees,center){
   const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
   return poly.map(([x,y])=>[center[0]+x*c-y*s,center[1]+x*s+y*c]);
 }
 function trial(a,b,phase,speeds,centers,frames){
   const toothRate=Math.max(a.teeth*Math.abs(speeds[0]),b.teeth*Math.abs(speeds[1])),
     // Number of dense subdivisions per original interval. Every original
     // frame is also in the dense replay; never compare disjoint samples.
     desired=Math.max(2,Math.ceil(TARGET_PER_PITCH*toothRate/(frames-1))),
     subdivisions=Math.min(desired,Math.max(2,Math.floor(MAX_DENSE_INTERVALS/(frames-1)))),
     density=(frames-1)*subdivisions/toothRate;
   const warnings={coarse:0,fine:0,dense:0,disagreements:0,bySlice:OFFSETS.map(z=>({zStuds:z,coarse:0,fine:0}))};
   const prepare=(sections,step)=>sections.map(s=>s.polygon.filter((_,i)=>i%step===0));
   const variants=[['coarse',2],['fine',1]].map(([key,step])=>({key,a:prepare(a.sections,step),b:prepare(b.sections,step)}));
   for(let f=0;f<frames;f++){
     const theta=360*f/(frames-1), angles=phase.map((p,i)=>p+theta*speeds[i]);
     const hit={};
     for(const v of variants){
       hit[v.key]=false;
       for(let i=0;i<OFFSETS.length;i++){
         if(T.overlaps(pose(v.a[i],angles[0],centers[0]),pose(v.b[i],angles[1],centers[1]))){
           warnings.bySlice[i][v.key]++;hit[v.key]=true;
         }
       }
       if(hit[v.key])warnings[v.key]++;
     }
     if(hit.coarse!==hit.fine)warnings.disagreements++;
     if(hit.fine)warnings.dense++;
     if(f<frames-1)for(let sub=1;sub<subdivisions;sub++){
       const between=360*(f+sub/subdivisions)/(frames-1),angles2=phase.map((p,i)=>p+between*speeds[i]),
         v=variants[1];
       if(OFFSETS.some((_,i)=>T.overlaps(pose(v.a[i],angles2[0],centers[0]),pose(v.b[i],angles2[1],centers[1]))))
         warnings.dense++;
     }
   }
   return {framesTested:frames,coarseOverlapFrames:warnings.coarse,fineOverlapFrames:warnings.fine,
     resolutionDisagreementFrames:warnings.disagreements,denseFramesTested:(frames-1)*subdivisions+1,denseOverlapFrames:warnings.dense,
     denseSamplesPerToothPitch:round(density),denseTargetSamplesPerToothPitch:TARGET_PER_PITCH,denseSamplingCapped:subdivisions<desired,
     slices:warnings.bySlice.map(s=>({zStuds:s.zStuds,coarseOverlapFrames:s.coarse,fineOverlapFrames:s.fine}))};
 }
 function compareGearbox(placements,meshes,{frames=49}={}){
   const ids=supportedGearboxIds(placements);
   // Preserve the original nominal coupled phase algorithm, even when a
   // stage cannot be compared with the 8T/24T hand-selected landmarks.
   const phase=T.phaseStudy(placements,P.byId,{frames,phaseSteps:16}),
     parts=ids.map(id=>extract(id,meshes?.[id])),byId=Object.fromEntries(parts.map(p=>[p.id,p])),
     byPlacement=Object.fromEntries(placements.map(p=>[p.id,p]));
   const [a,b,c,d]=['stage1-driver','stage1-driven','stage2-driver','stage2-driven'].map(id=>byPlacement[id]);
   for(const [x,y] of [[a,b],[c,d]])if(Math.abs(x.position[2]-y.position[2])>EPS)
     fail('Mesh section comparison requires coplanar gear centres within each stage.');
   const s1=model(a.part).teeth/model(b.part).teeth,s2=model(c.part).teeth/model(d.part).teeth;
   const stage=(x,y,speed,id,index)=>{
     const phases=[phase.phasesDegrees[x.id],phase.phasesDegrees[y.id]],
       centers=[x.position.slice(0,2),y.position.slice(0,2)],
       landmark=hasLandmarks(x.part)&&hasLandmarks(y.part)?
         C.stageCadTrial(x.part,y.part,centers,phases,speed,{frames}).overlapFrames:null;
     return {id,driverPartId:x.part,drivenPartId:y.part,centreDistanceStuds:round(Math.hypot(...x.position.map((n,i)=>n-y.position[i]))),nominalOverlapFrames:phase.stages[index].trial.overlapFrames,
       landmarkOverlapFrames:landmark,...trial(byId[x.part],byId[y.part],phases,speed,centers,frames)};
   };
   const stages=[stage(a,b,[1,-s1],'stage1',0),stage(c,d,[-s1,s1*s2],'stage2',1)];
   const landmarkStages=stages.filter(s=>s.landmarkOverlapFrames!==null);
   const sum=k=>stages.reduce((s,v)=>s+v[k],0);
   return {
     schema:SCHEMA,release:RELEASE,supportLayout:T.twoStageLayout(placements),externalFixtureRequired:T.twoStageLayout(placements)==='external-fixture-offset',
     fixtureNotice:T.twoStageLayout(placements)==='external-fixture-offset'?'Independent offset bearings require an external, unmodelled rigid fixture. Gear section review does not check that fixture.':['studded-frame-offset','studded-frame-whole'].includes(T.twoStageLayout(placements))?'Nominal connected frame; gear section review does not establish structural rigidity or physical fit.':null,sourceUnit:'20 LDU = 1 stud',
     method:'outer radial polygons from triangle-plane intersections; holes and internal surfaces not solid-tested',
     axialOffsetsStuds:[...OFFSETS],radialSamples:[COARSE,FINE],shoulderOffsetsStuds:[...SHOULDER_OFFSETS],phasesDegrees:phase.phasesDegrees,
     parts:parts.map(({sections,...part})=>({...part,slices:sections.map(({polygon,radii,...summary})=>summary)})),
     stages,sourceProfile:{nominalOverlapFrames:phase.totalOverlapFrames,
       cadReferenceOverlapFrames:landmarkStages.length===2?sum('landmarkOverlapFrames'):null,
       landmarkStagesCompared:landmarkStages.length,landmarkFramesCompared:landmarkStages.length*frames,
       framesPerStage:frames,totalFrameComparisons:2*frames,
       coarseMeshOverlapFrames:sum('coarseOverlapFrames'),fineMeshOverlapFrames:sum('fineOverlapFrames'),
       resolutionDisagreementFrames:sum('resolutionDisagreementFrames'),denseMeshOverlapFrames:sum('denseOverlapFrames'),denseTotalFrameComparisons:sum('denseFramesTested')},
     result:'sampled-cad-outer-envelope-only',
     limitations:'Both resolutions test three discrete planes and 49 frames/stage by default; the fine outline also tests intermediate angles with bounded tooth-pitch-aware density. The target is eight samples per moving tooth pitch, not a guarantee of detecting contacts; the frame cap may reduce coverage. Shoulder slices are descriptive only. Filled radial polygons omit holes, and discrete sampling can miss contact. CAD tooth/axle phase is not physically verified.',
     realToothDimensions:'not-measured',physicalVerification:'not-tested',
     dynamic3dCollision:'not-performed',readyForPublicLearning:false
   };
 }
 return Object.freeze({schema:SCHEMA,ids:IDS,supportedGearboxIds,sectionSegments,outerRadius,extract,compareGearbox});
});
