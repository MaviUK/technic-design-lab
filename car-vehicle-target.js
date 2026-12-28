/* v0.88: shared 3D silhouette-constrained vehicle target, separate from LEGO placements.
 * A visual hull is a maximum feasible envelope under the selected orthographic,
 * symmetric, scale-normalised assumptions. It is NOT a recovered solid or CAD mesh. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicVehicleTarget=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C){
 'use strict';
 const PITCH=.5,MAX_CELLS=2000000,EPS=1e-7,round=v=>Math.round(v*100)/100,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const scope='Estimated symmetric orthographic visual hull. Generated views are correlated hypotheses, not calibrated photographs. The hull is a maximal possible envelope, including unknown interior, and cannot establish actual surfaces, concavities, material, fit, mechanical function or physical buildability.';
 const scoreScope='Half-stud centre samples of nominal part envelopes, including radial outlines (holes ignored). Thin pieces can be undersampled. Surface proximity allows one face-neighbour cell (0.5 stud); not photorealistic similarity, thickness, solid volume, validation or a physical build test.';
 const index=(g,x,y,z)=>((x-g.lo[0])*g.n[1]+y-g.lo[1])*g.n[2]+z-g.lo[2];
 const inside=(g,x,y,z)=>x>=g.lo[0]&&x<g.hi[0]&&y>=g.lo[1]&&y<g.hi[1]&&z>=g.lo[2]&&z<g.hi[2];
 const at=(g,x,y,z)=>inside(g,x,y,z)&&g.cells[index(g,x,y,z)]===1;
 const centre=i=>(i+.5)*PITCH;
 const grid=(lo,hi)=>{
   const n=hi.map((v,i)=>v-lo[i]),size=n.reduce((a,b)=>a*b,1);
   if(!n.every(v=>Number.isSafeInteger(v)&&v>0)||!Number.isSafeInteger(size)||size>MAX_CELLS)throw Error('Vehicle target exceeds bounded 3D grid.');
   return {lo,hi,n,cells:new Uint8Array(size)};
 };
 function each(g,fn){for(let x=g.lo[0];x<g.hi[0];x++)for(let y=g.lo[1];y<g.hi[1];y++)for(let z=g.lo[2];z<g.hi[2];z++)fn(x,y,z,index(g,x,y,z));}
 const adjacent=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 const boundary=(g,x,y,z)=>adjacent.some(([a,b,c])=>!at(g,x+a,y+b,z+c));
 function metrics(target,model,overlap){
   const union=target+model-overlap;
   return {targetSamples:target,modelSamples:model,overlapSamples:overlap,missingSamples:target-overlap,protrudingSamples:model-overlap,
     coveragePercent:target?round(100*overlap/target):null,intersectionOverUnionPercent:union?round(100*overlap/union):null};
 }
 function sample(stations,x){
   const i=Math.floor(x),j=Math.min(i+1,stations.length-1),t=x-i;
   return ['top','bottom','planWidth'].map(k=>stations[i][k]+(stations[j][k]-stations[i][k])*t);
 }
 function endMask(profile,height,width){
   const b=profile?.bounds,rows=profile?.rows,cols=profile?.columns;
   if(profile?.schema!=='technic-car-orthogonal-photo-v1'||profile.view!=='front'||!Number.isInteger(b?.width)||!Number.isInteger(b?.height)||b.width<1||b.height<1||!Array.isArray(rows)||rows.length!==b.height||!Array.isArray(cols)||cols.length!==b.width)throw Error('Invalid end silhouette for 3D target.');
   const good=(a,max)=>a.every(r=>Number.isFinite(r?.min)&&Number.isFinite(r?.max)&&r.min>=0&&r.max>=r.min&&r.max<max);
   if(!good(rows,b.width)||!good(cols,b.height))throw Error('Incomplete end silhouette for 3D target.');
   // Preserve both row/column constraints, but union mirrored rays to express
   // the explicit left/right symmetry prior. End view is a global projection,
   // not a claim that every cross-section has the profile of the bumper.
   return (y,z)=>{
     if(y<0||y>=height||Math.abs(z)>=width/2)return false;
     const row=clamp(Math.floor((1-y/height)*b.height),0,b.height-1),r=rows[row];
     const col=clamp(Math.floor((z/width+.5)*b.width),0,b.width-1);
     const hit=i=>i>=r.min&&i<=r.max&&row>=cols[i].min&&row<=cols[i].max;
     return hit(col)||hit(b.width-1-col);
   };
 }
 function reconstruction(layout,{primaryEnd=null,secondaryEnd=null,sideBasis='unspecified',topBasis=null,endBasis=null,secondaryEndBasis=null,pairedEndPolicy='primary'}={}){
   const d=layout?.dimensions,s=layout?.target?.stations,L=d?.lengthStuds,W=d?.overallWidthStuds,H=d?.heightStuds;
   if(!['technic-car-scale-plan-v1','technic-car-scale-layout-v1'].includes(layout?.schema)||!Number.isInteger(L)||L<18||L>100||!Number.isFinite(W)||W<7||W>52||!Number.isFinite(H)||H<=0||H>100||!Array.isArray(s)||s.length!==L+1||s.some((a,i)=>a.x!==i||![a.top,a.bottom,a.planWidth].every(Number.isFinite)||a.bottom<0||a.top<a.bottom||a.top>H+.1||a.planWidth<=0||a.planWidth>W+.1))throw Error('Invalid parametric vehicle stations.');
   if(secondaryEnd&&!primaryEnd)throw Error('A corroborating end requires a primary end.');
   if(!['primary','agreement','permissive'].includes(pairedEndPolicy)||pairedEndPolicy!=='primary'&&(!secondaryEnd||endBasis!=='uploaded-photo'||secondaryEndBasis!=='uploaded-photo'))throw Error('A paired-end policy requires two independently assigned uploaded end silhouettes.');
   const hasTop=!!layout.source?.topView,primary=primaryEnd?endMask(primaryEnd,H,W):null,secondary=secondaryEnd?endMask(secondaryEnd,H,W):null;
   const g=grid([0,0,-Math.ceil(W/2/PITCH)],[Math.ceil(L/PITCH),Math.ceil(H/PITCH),Math.ceil(W/2/PITCH)]);
   const side=Array.from({length:g.n[0]},(_,i)=>sample(s,centre(i)));
   const constraints={
     side:(x,y)=>{const p=side[x];return !!p&&centre(y)>=p[1]&&centre(y)<=p[0];},
     overhead:(x,z)=>{const p=side[x];return !!p&&Math.abs(centre(z))<=p[2]/2;},
     end:(y,z)=>primary?primary(centre(y),centre(z)):centre(y)>=0&&centre(y)<=H&&Math.abs(centre(z))<=W/2,
     ...(secondary?{corroboratingEnd:(y,z)=>secondary(centre(y),centre(z))}:{})
   };
   // Cache the end constraints once per (Y,Z) ray rather than repeatedly
   // interpreting the source profile for every longitudinal sample.
   const endConstraint=constraints.end,mask=new Uint8Array(g.n[1]*g.n[2]),secondaryMask=secondary?new Uint8Array(mask.length):null;let pairedEvidence=null;
   for(let y=0;y<g.n[1];y++)for(let z=g.lo[2];z<g.hi[2];z++){const i=y*g.n[2]+z-g.lo[2];mask[i]=endConstraint(y,z)?1:0;if(secondaryMask)secondaryMask[i]=secondary(centre(y),centre(z))?1:0;}
   constraints.end=(y,z)=>y>=0&&y<g.n[1]&&z>=g.lo[2]&&z<g.hi[2]&&mask[y*g.n[2]+z-g.lo[2]]===1;
   if(secondaryMask&&pairedEndPolicy!=='primary'){let agreement=0,primaryOnly=0,secondaryOnly=0;for(let i=0;i<mask.length;i++){if(mask[i]&&secondaryMask[i])agreement++;else if(mask[i])primaryOnly++;else if(secondaryMask[i])secondaryOnly++;}pairedEvidence={policy:pairedEndPolicy,agreementRays:agreement,primaryOnlyRays:primaryOnly,secondaryOnlyRays:secondaryOnly,disagreementPercent:round(100*(primaryOnly+secondaryOnly)/Math.max(1,agreement+primaryOnly+secondaryOnly)),basis:'Independent but approximate straight-on end contours; no calibrated common depth or local cross-section measurement.'};}
   let occupied=0,surface=0;
   // The second end is an independent closure diagnostic, not a hard cut:
   // approximate generated viewpoints may differ and over-carve the target.
   each(g,(x,y,z,i)=>{const i2=y*g.n[2]+z-g.lo[2],end=pairedEndPolicy==='agreement'?mask[i2]&&secondaryMask[i2]:pairedEndPolicy==='permissive'?mask[i2]||secondaryMask[i2]:mask[i2];if(constraints.side(x,y)&&constraints.overhead(x,z)&&end){g.cells[i]=1;occupied++;}});
   if(!occupied)throw Error('Reviewed silhouettes have no intersecting sample envelope.');
   const sections=[];
   for(let x=g.lo[0];x<g.hi[0];x++){
     let count=0,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
     for(let y=g.lo[1];y<g.hi[1];y++)for(let z=g.lo[2];z<g.hi[2];z++)if(at(g,x,y,z)){
       count++;minY=Math.min(minY,y);maxY=Math.max(maxY,y);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);if(boundary(g,x,y,z))surface++;
     }
     sections.push({x:centre(x),samples:count,bottomStuds:count?round(minY*PITCH):null,topStuds:count?round((maxY+1)*PITCH):null,widthStuds:count?round((maxZ-minZ+1)*PITCH):null});
   }
   const evidence={side:{basis:sideBasis||'unspecified',constrained:true},overhead:{basis:hasTop?(topBasis||'selected-profile'):'assumed-constant-width',constrained:hasTop},end:{basis:primary?(endBasis||'selected-profile'):'unavailable',constrained:!!primary},corroboratingEnd:{basis:secondary?'accepted-opposite-end-profile':'unavailable',constrained:pairedEndPolicy!=='primary'}};
   const target={schema:'technic-vehicle-target-v1',grid:g,constraints,sections,evidence,dimensions:{lengthStuds:L,widthStuds:W,heightStuds:H},frontEnd:layout.source?.frontEnd==='right'?'right':'left',occupied,surface,scope,physicalFitCertified:false,...(pairedEvidence?{pairedEndEvidence:pairedEvidence}:{})};
   const closure=project(target,g);
   const warnings=[];if(pairedEvidence)warnings.push('Paired end masks used as an explicit '+pairedEndPolicy+' envelope hypothesis, not a measured reconstruction. Disagreed rays remain an uncertain review region.');
   if(!hasTop||!primary)warnings.push('Some depth constraints are assumed; no projection score is reported for an unavailable source.');
   if(Object.values(closure).some(p=>p.coveragePercent!==null&&p.coveragePercent<90))warnings.push('At least one supplied projection loses over 10% of its target samples after intersection. Review the estimated views; this is an engineering review trigger, not a calibrated confidence threshold.');
   if(sections.some(s=>!s.samples))warnings.push('Some longitudinal samples are empty after silhouette intersection.');
   target.summary={schema:target.schema,status:hasTop&&primary?'three-axis-estimate':'provisional-depth-estimate',samplePitchStuds:PITCH,gridDimensions:g.n.slice(),occupiedEnvelopeSamples:occupied,surfaceSamples:surface,dimensions:target.dimensions,evidence,closure,warnings,emptyLongitudinalSections:sections.filter(s=>!s.samples).length,scope,physicalFitCertified:false,...(pairedEvidence?{pairedEndEvidence:pairedEvidence}:{})};
   return target;
 }
 // Reproject the actual 3D field against the independently derived constraint
 // masks, not against another projection of the same hull.
 function project(target,g){
   const out={},base=target.grid,[nx,ny,nz]=g.n,sideMask=new Uint8Array(nx*ny),planMask=new Uint8Array(nx*nz),endProjection=new Uint8Array(ny*nz);
   each(g,(x,y,z,i)=>{if(g.cells[i]){const xx=x-g.lo[0],yy=y-g.lo[1],zz=z-g.lo[2];sideMask[xx*ny+yy]=1;planMask[xx*nz+zz]=1;endProjection[yy*nz+zz]=1;}});
   for(const [name,a,b] of [['side',0,1],['overhead',0,2],['end',1,2],['corroboratingEnd',1,2]]){
     const test=target.constraints[name];if(!test)continue;
     if(name==='overhead'&&!target.evidence.overhead.constrained||name==='end'&&!target.evidence.end.constrained)continue;
     const rows=g.n[b],minA=g.lo[a],minB=g.lo[b],mask=name==='side'?sideMask:name==='overhead'?planMask:endProjection;
     let t=0,m=0,o=0;
     for(let u=g.lo[a];u<g.hi[a];u++)for(let v=g.lo[b];v<g.hi[b];v++){
       const hit=u>=base.lo[a]&&u<base.hi[a]&&v>=base.lo[b]&&v<base.hi[b]&&test(u,v),built=mask[(u-minA)*rows+v-minB];
       if(hit)t++;if(built)m++;if(hit&&built)o++;
     }
     out[name]=metrics(t,m,o);
   }
   return out;
 }
 // Evaluate a proposed geometric field in exactly the target coordinate
 // frame. This produces evidence scores, never nominal part validation.
 function compareField(target,cells){
   const g=target?.grid;
   if(target?.schema!=='technic-vehicle-target-v1'||!(cells instanceof Uint8Array)||!g||cells.length!==g.cells.length)throw Error('Candidate field must use the shared target grid.');
   let occupied=0,outside=0;
   for(let i=0;i<cells.length;i++){if(cells[i]>1)throw Error('Candidate field must be binary.');if(cells[i]){occupied++;if(!g.cells[i])outside++;}}
   return {occupiedSamples:occupied,outsideSamples:outside,retainedTargetPercent:round(100*(occupied-outside)/target.occupied),projections:project(target,{...g,cells}),physicalFitCertified:false};
 }
 // Materialise a strictly conservative alternative field. Preserve the
 // original measured constraints, coordinate grid and summary semantics;
 // rebuild actual cross sections/surface counts rather than copying them.
 function restrict(target,cells){
   const base=target?.grid;
   if(target?.schema!=='technic-vehicle-target-v1'||!target.summary||!base||!Array.isArray(base.n)||base.n.length!==3||!base.n.every(n=>Number.isSafeInteger(n)&&n>0)||!(base.cells instanceof Uint8Array)||!(cells instanceof Uint8Array)||cells.length!==base.cells.length||cells.length!==base.n.reduce((a,b)=>a*b,1)||cells.length>MAX_CELLS||!Array.isArray(base.lo)||!Array.isArray(base.hi)||base.lo.length!==3||base.hi.length!==3||!base.lo.every(Number.isInteger)||!base.hi.every((n,i)=>n===base.lo[i]+base.n[i])||base.lo[2]!==-base.hi[2])throw Error('Refined target must use the exact symmetric original grid.');
   const [nx,ny,nz]=base.n,plane=ny*nz,g={lo:base.lo.slice(),hi:base.hi.slice(),n:base.n.slice(),cells:new Uint8Array(cells)},beforeSections=new Int32Array(nx),afterSections=new Int32Array(nx);
   let occupied=0,original=0;
   for(let i=0;i<cells.length;i++){
     const v=cells[i],b=base.cells[i],z=i%nz,x=Math.floor(i/plane);
     if(v>1||b>1||v>b||b!==base.cells[i+nz-1-2*z]||v!==cells[i+nz-1-2*z])throw Error('Refined target must be a symmetric binary subset.');
     original+=b;occupied+=v;beforeSections[x]+=b;afterSections[x]+=v;
   }
   if(original!==target.occupied||occupied<=0||occupied>=original||occupied/original<.85||beforeSections.some((n,i)=>n&&afterSections[i]/n<.65))throw Error('Refined target exceeds conservative removal or longitudinal retention budget.');
   // Whole-field connectivity, not a structural or part mating test.
   const visited=new Uint8Array(cells.length),queue=new Int32Array(occupied);let head=0,tail=0;
   const push=i=>{if(cells[i]&&!visited[i]){visited[i]=1;queue[tail++]=i;}};
   push(cells.findIndex(Boolean));
   while(head<tail){const i=queue[head++],x=Math.floor(i/plane),y=Math.floor(i/nz)%ny,z=i%nz;if(x>0)push(i-plane);if(x<nx-1)push(i+plane);if(y>0)push(i-nz);if(y<ny-1)push(i+nz);if(z>0)push(i-1);if(z<nz-1)push(i+1);}
   if(tail!==occupied)throw Error('Refined target is not one connected estimated field.');
   return materializeSubset(target,g,original,occupied);
 }
 function materializeSubset(target,g,original,occupied,registration=null){
   const sections=[];let surface=0;
   for(let x=g.lo[0];x<g.hi[0];x++){
     let count=0,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
     for(let y=g.lo[1];y<g.hi[1];y++)for(let z=g.lo[2];z<g.hi[2];z++)if(at(g,x,y,z)){
       count++;minY=Math.min(minY,y);maxY=Math.max(maxY,y);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);if(boundary(g,x,y,z))surface++;
     }
     sections.push({x:centre(x),samples:count,bottomStuds:count?round(minY*PITCH):null,topStuds:count?round((maxY+1)*PITCH):null,widthStuds:count?round((maxZ-minZ+1)*PITCH):null});
   }
   const result={...target,grid:g,sections,occupied,surface,physicalFitCertified:false,estimatedHypothesis:registration===null?'symmetric-restricted-multiview':'registered-design-search-proxy'};
   const closure=project(result,g),warnings=[...(target.summary.warnings??[]),registration===null?'Alternative restricted silhouette envelope; no actual surface, calibrated depth or physical fit evidence.':'Conservative search-only registered proxy; original target remains authoritative for actual part containment and visual scoring.'];
   result.summary={...target.summary,occupiedEnvelopeSamples:occupied,surfaceSamples:surface,closure,warnings,emptyLongitudinalSections:sections.filter(s=>!s.samples).length,estimatedHypothesis:result.estimatedHypothesis,originalEnvelopeSamples:original,removedEnvelopeSamples:original-occupied,...(registration===null?{}:{designSearchOnly:true,verticalRegistrationStuds:registration}),physicalFitCertified:false};
   return result;
 }
 // This is coordinate discretisation, not a competing reconstructed hull.
 // Each full design voxel must be occupied both before and after vertical
 // registration. The original target is retained for the actual source gate.
 // Thin/disconnected search regions may disappear; no hull refinement budget
 // or whole-field connectivity claim is applicable to this search-only mask.
 function registeredSearchProxy(target,dy){
   const b=target?.grid;
   if(target?.schema!=='technic-vehicle-target-v1'||!target.summary||target.summary.designSearchOnly||!b||!Array.isArray(b.n)||b.n.length!==3||!b.n.every(n=>Number.isSafeInteger(n)&&n>0)||!(b.cells instanceof Uint8Array)||b.cells.length!==b.n.reduce((a,n)=>a*n,1)||b.cells.length>MAX_CELLS||!Array.isArray(b.lo)||!Array.isArray(b.hi)||b.lo.length!==3||b.hi.length!==3||!b.lo.every(Number.isInteger)||!b.hi.every((n,i)=>n===b.lo[i]+b.n[i])||b.lo[2]!==-b.hi[2]||!Number.isFinite(dy)||Math.abs(dy)>PITCH/2+EPS)throw Error('Exact bounded fractional design registration required.');
   if(Math.abs(dy)<EPS)return target;
   const g={lo:b.lo.slice(),hi:b.hi.slice(),n:b.n.slice(),cells:new Uint8Array(b.cells.length)};let original=0,occupied=0;
   each(b,(x,y,z,i)=>{
     const v=b.cells[i];if(v>1||v!==b.cells[index(b,x,y,-z-1)])throw Error('Registered search requires symmetric binary original grid.');
     original+=v;if(!v)return;
     const min=Math.floor((y*PITCH+dy+EPS)/PITCH),max=Math.ceil(((y+1)*PITCH+dy-EPS)/PITCH);
     for(let yy=min;yy<max;yy++)if(!at(b,x,yy,z))return;
     g.cells[i]=1;occupied++;
   });
   if(original!==target.occupied||!occupied)throw Error('Fractional registration left no conservative search cells or original count changed.');
   return materializeSubset(target,g,original,occupied,dy);
 }
 function evaluate(target,layout){
   if(target?.schema!=='technic-vehicle-target-v1'||layout?.schema!=='technic-car-scale-layout-v1'||layout.dimensions?.lengthStuds!==target.dimensions.lengthStuds||layout.dimensions?.overallWidthStuds!==target.dimensions.widthStuds||layout.dimensions?.heightStuds!==target.dimensions.heightStuds||!Array.isArray(layout.placements)||layout.placements.length>C.MAX)throw Error('Candidate must share the target scale and nominal placement limit.');
   const ground=layout.mount?.groundPlaneStuds??0;
   if(!Number.isFinite(ground))throw Error('Invalid candidate ground plane.');
   const placed=layout.placements.map(C.place);
   if(placed.some(p=>p.def.geometryStatus!=='nominal'))throw Error('Only nominal modelled parts can be scored.');
   const cells=placed.flatMap(p=>p.rod?[{box:p.rod.box}]:p.cells),offset=[0,ground,0],base=target.grid,
     lo=base.lo.slice(),hi=base.hi.slice();
   for(const c of cells)for(let k=0;k<3;k++){
     lo[k]=Math.min(lo[k],Math.floor((c.box.min[k]-offset[k])/PITCH));
     hi[k]=Math.max(hi[k],Math.ceil((c.box.max[k]-offset[k])/PITCH));
   }
   const g=grid(lo,hi);
   for(const c of cells){
     const limits=[0,1,2].map(k=>[Math.max(lo[k],Math.floor((c.box.min[k]-offset[k])/PITCH)),Math.min(hi[k],Math.ceil((c.box.max[k]-offset[k])/PITCH))]);
     for(let x=limits[0][0];x<limits[0][1];x++)for(let y=limits[1][0];y<limits[1][1];y++)for(let z=limits[2][0];z<limits[2][1];z++){
       const p=[x,y,z].map((v,k)=>centre(v)+offset[k]);
       if(p.some((v,k)=>v<c.box.min[k]-EPS||v>c.box.max[k]+EPS))continue;
       if(c.radial&&Math.hypot(...p.map((v,k)=>c.radial.axis[k]?0:v-c.radial.center[k]))>c.radial.radius+EPS)continue;
       g.cells[index(g,x,y,z)]=1;
     }
   }
   let built=0,outside=0,near=0;
   const zones=Array.from({length:3},(_,i)=>({region:i===1?'middle':(i===0)===(target.frontEnd==='left')?'front-third':'rear-third',surfaceSamples:0,nearSamples:0}));
   each(g,(x,y,z,i)=>{if(g.cells[i]){built++;if(!at(base,x,y,z))outside++;}});
   each(base,(x,y,z,i)=>{
     if(!base.cells[i]||!boundary(base,x,y,z))return;
     const zone=zones[Math.min(2,Math.floor(centre(x)/target.dimensions.lengthStuds*3))];zone.surfaceSamples++;
     if(at(g,x,y,z)||adjacent.some(([a,b,c])=>at(g,x+a,y+b,z+c))){near++;zone.nearSamples++;}
   });
   return {schema:'technic-vehicle-target-review-v1',candidateParts:layout.placements.length,projections:project(target,g),sampledModelEnvelopeVoxels:built,outsideHullVoxels:outside,outsideHullPercentOfModel:built?round(100*outside/built):null,nearSurfaceSamples:near,surfaceSamples:target.surface,nearSurfacePercent:target.surface?round(100*near/target.surface):null,zones:zones.map(z=>({...z,nearSurfacePercent:z.surfaceSamples?round(100*z.nearSamples/z.surfaceSamples):null})),scope:scoreScope,physicalFitCertified:false};
 }
 // Sparse cross-section outlines in the established renderer coordinate frame.
 // No guide is a placement or a purchasable part.
 function guides(target,ground=0){
   const g=target.grid,lines=[],stride=Math.max(1,Math.ceil(g.n[0]/13));
   for(let x=g.lo[0];x<g.hi[0];x++)if(x===g.hi[0]-1||(x-g.lo[0])%stride===0){
     const point=(y,z)=>[centre(x),y*PITCH+ground,z*PITCH];
     for(let y=g.lo[1];y<g.hi[1];y++)for(let z=g.lo[2];z<g.hi[2];z++)if(at(g,x,y,z)){
       if(!at(g,x,y-1,z))lines.push([point(y,z),point(y,z+1)]);
       if(!at(g,x,y+1,z))lines.push([point(y+1,z),point(y+1,z+1)]);
       if(!at(g,x,y,z-1))lines.push([point(y,z),point(y+1,z)]);
       if(!at(g,x,y,z+1))lines.push([point(y,z+1),point(y+1,z+1)]);
     }
   }
   return {colour:[.61,.35,.93],lines};
 }
 return Object.freeze({reconstruct:reconstruction,restrict,registeredSearchProxy,evaluate,compareField,guides,PITCH});
});
