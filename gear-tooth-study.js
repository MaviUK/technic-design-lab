/* v0.30: Experimental 2D involute-inspired gear profile study.
 * No official LEGO tooth drawings or physical dimensions are used. We assume
 * 20° pressure angle, nominal 0.125 stud module, a stylised full-depth tooth
 * and finite polygon sampling. Results cannot certify actual LEGO fit.
 *
 * Both meshing stages are tested with the SAME keyed intermediate orientation.
 * Optimisation adjusts relative shaft starting angles; it cannot independently
 * turn the two keyed middle gears relative to their axle.
 */
(function(root,factory){
 const api=factory(
   typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicToothStudy=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P){
 'use strict';
 const SCHEMA='technic-experimental-tooth-study-v1',
   PI=Math.PI,TAU=2*PI,RAD=PI/180,EPS=1e-9;
 const fail=s=>{throw Error(s);};
 const round=n=>Math.round(n*1e6)/1e6;
 const MODE=Object.freeze({pressureAngleDegrees:20,moduleStuds:.125,
   pitchToothThickness:0.90,rootDedendumModules:1.25,addendumModules:1,
   flankSamples:5,phaseTrials:12,angularSamples:25,
   physicalProfile:'not-verified'});
 const inv=a=>Math.tan(a)-a;
 const vec=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
 const pos=(a,angle,c)=>[c[0]+a[0]*Math.cos(angle)-a[1]*Math.sin(angle),
   c[1]+a[0]*Math.sin(angle)+a[1]*Math.cos(angle)];
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function profile(teeth){
   if(!Number.isInteger(teeth)||teeth<8||teeth>40)
     fail('Experimental involute profile supports 8–40 teeth.');
   const pitch=teeth*MODE.moduleStuds/2,
     root=Math.max(.1,pitch-MODE.moduleStuds*MODE.rootDedendumModules),
     tip=pitch+MODE.moduleStuds*MODE.addendumModules,
     base=pitch*Math.cos(MODE.pressureAngleDegrees*RAD),
     pitchA=Math.acos(base/pitch),pitchInv=inv(pitchA),
     halfPitch=MODE.pitchToothThickness*PI/(2*teeth),
     halfAt=r=>halfPitch-(r<=base?-pitchInv:inv(Math.acos(base/r))-pitchInv),
     rootHalf=halfAt(Math.max(base,root)),
     circleStep=TAU/teeth,
     outline=[];
   for(let t=0;t<teeth;t++){
     const a=t*circleStep;
     outline.push(vec(root,a-circleStep/2));
     outline.push(vec(root,a-rootHalf));
     const lower=Math.max(base,root);
     if(lower>root+EPS)outline.push(vec(lower,a-rootHalf));
     for(let k=1;k<=MODE.flankSamples;k++){
       const r=lower+(tip-lower)*k/MODE.flankSamples;
       outline.push(vec(r,a-halfAt(r)));
     }
     const tipHalf=halfAt(tip);
     // One arc sample at each gear-tip side; a finer polygon is a model
     // sensitivity check, not a measurement of manufactured tooth shapes.
     outline.push(vec(tip,a));
     outline.push(vec(tip,a+tipHalf));
     for(let k=MODE.flankSamples-1;k>=0;k--){
       const r=lower+(tip-lower)*k/MODE.flankSamples;
       outline.push(vec(r,a+halfAt(r)));
     }
     outline.push(vec(root,a+rootHalf));
   }
   if(halfAt(tip)<=0||rootHalf>=circleStep/2)
     fail('Assumed gear-tooth profile is not geometrically well formed.');
   return {teeth,pitchRadiusStuds:round(pitch),baseRadiusStuds:round(base),
     rootRadiusStuds:round(root),tipRadiusStuds:round(tip),
     angularPitchDegrees:round(360/teeth),
     kind:'experimental-involute-polygon',points:outline,
     assumptions:'Stylised involute-inspired polygon with assumed 20-degree pressure angle. Not calibrated to real LEGO gears.'};
 }
 function nearSegment(p,a,b){
   const x=b[0]-a[0],y=b[1]-a[1],den=x*x+y*y;
   const t=den?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/den)):0;
   return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);
 }
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-
   (b[1]-a[1])*(c[0]-a[0]);
 function edgeHit(a,b,c,d){
   const x=cross(a,b,c),y=cross(a,b,d),z=cross(c,d,a),w=cross(c,d,b);
   return (x*y<-EPS&&z*w<-EPS)||
     (Math.abs(x)<=EPS&&nearSegment(c,a,b)<=EPS)||
     (Math.abs(y)<=EPS&&nearSegment(d,a,b)<=EPS)||
     (Math.abs(z)<=EPS&&nearSegment(a,c,d)<=EPS)||
     (Math.abs(w)<=EPS&&nearSegment(b,c,d)<=EPS);
 }
 function inside(p,poly){
   let found=false;
   for(let i=0,j=poly.length-1;i<poly.length;j=i++){
     const a=poly[i],b=poly[j];
     if((a[1]>p[1])!==(b[1]>p[1])&&
       p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])found=!found;
   }
   return found;
 }
 function contact(a,b,centreDistance,phaseA=0,phaseB=0){
   if(!a||!b||!Array.isArray(a.points)||!Array.isArray(b.points)||
     !Number.isFinite(centreDistance)||centreDistance<=0||
     !Number.isFinite(phaseA)||!Number.isFinite(phaseB))fail('Invalid gear outline comparison.');
   const ra=a.tipRadiusStuds,rb=b.tipRadiusStuds;
   const rootA=a.rootRadiusStuds,rootB=b.rootRadiusStuds;
   if(centreDistance>=ra+rb)return false;
   if(centreDistance<Math.max(rootA,rootB))
     return true;
   const ap=a.points.map(p=>pos(p,phaseA*RAD,[0,0])),
     bp=b.points.map(p=>pos(p,phaseB*RAD,[centreDistance,0]));
   // Narrow phase-sensitive contact window. All possible intersections for
   // near-pitch external gears lie within both tip circles' overlapping strip.
   const xmin=centreDistance-rb,xmax=ra;
   const ae=[],be=[];
   for(let i=0;i<ap.length;i++){
     const p=ap[i],q=ap[(i+1)%ap.length];
     if(Math.max(p[0],q[0])>=xmin-EPS&&Math.min(p[0],q[0])<=xmax+EPS)
       ae.push([p,q,Math.min(p[1],q[1]),Math.max(p[1],q[1])]);
   }
   for(let i=0;i<bp.length;i++){
     const p=bp[i],q=bp[(i+1)%bp.length];
     if(Math.max(p[0],q[0])>=xmin-EPS&&Math.min(p[0],q[0])<=xmax+EPS)
       be.push([p,q,Math.min(p[1],q[1]),Math.max(p[1],q[1])]);
   }
   for(const e of ae)for(const f of be){
     if(e[3]<f[2]-EPS||f[3]<e[2]-EPS)continue;
     if(Math.max(e[0][0],e[1][0])<Math.min(f[0][0],f[1][0])-EPS||
       Math.max(f[0][0],f[1][0])<Math.min(e[0][0],e[1][0])-EPS)continue;
     if(edgeHit(e[0],e[1],f[0],f[1]))return true;
   }
   // A tooth tip may penetrate another silhouette without crossing an edge.
   if(ap.some(p=>p[0]>=xmin-EPS&&inside(p,bp)))return true;
   if(bp.some(p=>p[0]<=xmax+EPS&&inside(p,ap)))return true;
   return false;
 }
 function meshFromProfile(p,halfDepth=.45){
   if(!p||!Array.isArray(p.points)||!Number.isFinite(halfDepth)||halfDepth<=0)
     fail('Cannot create experimental toothed preview mesh.');
   const verts=[],normals=[];
   const add=(a,b,c)=>{
     const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],
       vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],
       raw=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],
       d=Math.hypot(...raw)||1,n=raw.map(v=>v/d);
     verts.push(...a,...b,...c);normals.push(...n,...n,...n);
   };
   const inner=.19,n=p.points.length;
   for(let i=0;i<n;i++){
     const a=p.points[i],b=p.points[(i+1)%n],
       a0=Math.atan2(a[1],a[0]),b0=Math.atan2(b[1],b[0]),
       ia=vec(inner,a0),ib=vec(inner,b0);
     for(const z of [halfDepth,-halfDepth]){
       if(z>0){add([...a,z],[...b,z],[...ib,z]);add([...a,z],[...ib,z],[...ia,z]);}
       else{add([...a,z],[...ib,z],[...b,z]);add([...a,z],[...ia,z],[...ib,z]);}
     }
     add([...a,-halfDepth],[...b,-halfDepth],[...b,halfDepth]);
     add([...a,-halfDepth],[...b,halfDepth],[...a,halfDepth]);
     add([...ia,-halfDepth],[...ib,halfDepth],[...ib,-halfDepth]);
     add([...ia,-halfDepth],[...ia,halfDepth],[...ib,halfDepth]);
   }
   return {positions:new Float32Array(verts),normals:new Float32Array(normals),
     provenance:'Unverified parametric preview mesh, not official tooth geometry.'};
 }
 function scanPair(a,b,d,{samples=MODE.angularSamples,phaseTrials=MODE.phaseTrials,
   driverAt=()=>0,drivenAt=()=>0}={}){
   if(!Number.isInteger(samples)||samples<5||samples>72||
     !Number.isInteger(phaseTrials)||phaseTrials<2||phaseTrials>48)
     fail('Use 5–72 angular samples and 2–48 phase candidates.');
   let best=null;
   const period=360/b.teeth;
   for(let k=0;k<phaseTrials;k++){
     const offset=period*k/phaseTrials;
     let collisions=0,firstCollision=null;
     for(let i=0;i<samples;i++){
       const input=i*360/(samples-1);
       if(contact(a,b,d,driverAt(input),drivenAt(input)+offset)){
         collisions++;
         if(firstCollision===null)firstCollision=round(input);
       }
     }
     const result={phaseOffsetDegrees:round(offset),
       overlapFrames:collisions,testedFrames:samples,
       firstOverlapInputDegrees:firstCollision};
     if(!best||result.overlapFrames<best.overlapFrames||
       (result.overlapFrames===best.overlapFrames&&result.phaseOffsetDegrees<best.phaseOffsetDegrees))
       best=result;
   }
   return best;
 }
 function scoreFixed(a,b,d,phase,{
   samples=MODE.angularSamples,driverAt=()=>0,drivenAt=()=>0
 }={}){
   if(!Number.isInteger(samples)||samples<5||samples>72)
     fail('Use 5–72 angular samples.');
   let overlaps=0,first=null;
   for(let i=0;i<samples;i++){
     const input=i*360/(samples-1);
     if(contact(a,b,d,driverAt(input),drivenAt(input)+phase)){
       overlaps++;
       if(first===null)first=round(input);
     }
   }
   return {phaseOffsetDegrees:round(phase),overlapFrames:overlaps,
     testedFrames:samples,firstOverlapInputDegrees:first};
 }
 function study(prepared,opts={}){
   const base=prepared?.base;
   const phaseMode=opts.phaseMode||'optimised';
   if(!['optimised','zero'].includes(phaseMode))fail('Choose an available assumed tooth-phase mode.');
   if(!Array.isArray(base)||base.length!==9||prepared.kind!=='two-stage-gearbox'||
     prepared.staticReview!=='nominal-preflight-pass')
     fail('Prepare a static-valid original two-stage gearbox before studying teeth.');
   const map=Object.fromEntries(base.map(p=>[p.id,p])),
     ids=[['stage1-driver','stage1-driven'],['stage2-driver','stage2-driven']],
     definitions=ids.map(([d,r])=>{
       const driver=P.byId[map[d]?.part],driven=P.byId[map[r]?.part];
       if(driver?.profile!=='spur'||driven?.profile!=='spur'||
         !Number.isInteger(driver.teeth)||!Number.isInteger(driven.teeth))
         fail('Experimental tooth outlines are limited to nominal straight spur gears.');
       const centre=distance(map[d].position,map[r].position);
       return {driverId:d,drivenId:r,driver:profile(driver.teeth),driven:profile(driven.teeth),
         distance:centre,ratio:driver.teeth/driven.teeth};
     });
   const [one,two]=definitions,
     phase1=(phaseMode==='zero'?scoreFixed:scanPair)(one.driver,one.driven,one.distance,
       phaseMode==='zero'?0:{
         ...opts,driverAt:t=>t,drivenAt:t=>-t*one.ratio
       },phaseMode==='zero'?{
         samples:opts.samples,driverAt:t=>t,drivenAt:t=>-t*one.ratio
       }:undefined),
     phase2=(phaseMode==='zero'?scoreFixed:scanPair)(two.driver,two.driven,two.distance,
       phaseMode==='zero'?0:{
         ...opts,driverAt:t=>phase1.phaseOffsetDegrees-t*one.ratio,
         drivenAt:t=>t*one.ratio*two.ratio
       },phaseMode==='zero'?{
         samples:opts.samples,
         driverAt:t=>phase1.phaseOffsetDegrees-t*one.ratio,
         drivenAt:t=>t*one.ratio*two.ratio
       }:undefined);
   const issues=[];
   for(const [i,result] of [phase1,phase2].entries()){
     if(result.overlapFrames)
       issues.push({code:'APPROX_TOOTH_OUTLINE_OVERLAP',
         stage:i+1,overlapFrames:result.overlapFrames,
         testedFrames:result.testedFrames,
         firstOverlapInputDegrees:result.firstOverlapInputDegrees,
         meaning:'Potential polygon interference under assumed tooth shape; cannot establish real LEGO binding.'});
   }
   return {
     schema:SCHEMA,phaseMode,
     profileModel:{
       pressureAngleDegrees:MODE.pressureAngleDegrees,
       moduleStuds:MODE.moduleStuds,
       pitchToothThickness:MODE.pitchToothThickness,
       source:'Engineering assumptions, not official LEGO tooth measurements'
     },
     stages:[{stage:1,driverTeeth:one.driver.teeth,drivenTeeth:one.driven.teeth,
       ...phase1},{stage:2,driverTeeth:two.driver.teeth,drivenTeeth:two.driven.teeth,...phase2}],
     phaseOffsets:{
       inputDegrees:0,intermediateDegrees:phase1.phaseOffsetDegrees,
       outputDegrees:phase2.phaseOffsetDegrees
     },
     sampleCountPerStage:phase1.testedFrames,
     totalApproximateOverlapFrames:phase1.overlapFrames+phase2.overlapFrames,
     status:issues.length?'possible-approximate-tooth-interference':
       'no-overlap-at-sampled-assumed-phases',
     issues,
     notes:[
       'Sampled 2D estimated involute tooth outlines; no actual LEGO gear geometry, axial tooth face checks, or calibrated tolerances.',
       'The middle driven gear and second-stage driver share exactly one intermediate phase offset; each cannot be independently rotated.',
       'Selected starting offsets assume free initial indexing of the input and output shafts; keyed axle alignment and true tooth phase may differ.',
       'A sampled non-overlap means only that the assumed polygons did not intersect at sampled angles, not that a real mechanism can turn freely.',
       'Approximate mesh geometry and positional errors may give both false positive and false negative interference warnings.'
     ],
     physicalVerification:'not-tested',
     physicalToothGeometry:'not-measured',
     dynamicCollisionSimulation:'approximate-2d-sampled-only',
     readyForPublicLearning:false
   };
 }
 function poseWithPhase(frame,result){
   if(!frame||!Array.isArray(frame.placements)||result?.schema!==SCHEMA)
     fail('Provide a valid motion frame and experimental phase study.');
   const offset={
     'stage1-driven':result.phaseOffsets.intermediateDegrees,
     'stage2-driver':result.phaseOffsets.intermediateDegrees,
     'intermediate-axle':result.phaseOffsets.intermediateDegrees,
     'stage2-driven':result.phaseOffsets.outputDegrees,
     'output-axle':result.phaseOffsets.outputDegrees
   };
   const poses=frame.placements.map(p=>{
     const shift=offset[p.id]||0;
     if(!shift)return {...p,position:[...p.position],axis:[...p.axis],along:[...p.along]};
     const initial=Math.atan2(p.along[1],p.along[0])+shift*RAD;
     return {...p,position:[...p.position],axis:[...p.axis],
       along:[Math.cos(initial),Math.sin(initial),0]};
   });
   return {...frame,placements:poses,
     phaseStatus:'assumed-tooth-profile-only',
     physicalClearance:'not-verified',readyForPublicLearning:false};
 }
 function previewMeshes(){
   const entries=P.catalog.filter(p=>p.kind==='gear'&&
     p.geometryStatus==='nominal'&&p.profile==='spur');
   return Object.fromEntries(entries.map(def=>[
     def.id,meshFromProfile(profile(def.teeth),def.depth/2-.05)
   ]));
 }
 return Object.freeze({schema:SCHEMA,model:MODE,profile,contact,scanPair,
   meshFromProfile,study,poseWithPhase,previewMeshes});
});