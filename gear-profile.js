/* v0.30: independent original 2D nominal tooth profiles and angular overlap screening.
 * Involute-INSPIRED 20-degree flank approximation; NOT measured LEGO tooth
 * geometry. 8T gears can require real undercut/profile modifications that
 * this educational profile intentionally does not attempt to infer.
 *
 * Coordinates and radii are in studs. This model can flag possible 2D
 * interpenetration, but absence of a sampled overlap is NEVER physical proof.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TechnicToothProfile=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const SCHEMA='technic-nominal-tooth-profile-v1';
 const PRESSURE_RAD=20*Math.PI/180,HALF_FLANK_STEPS=6,
   EPS=1e-9,MAX_VERTICES=1280;
 const cache=new Map(),finite=x=>typeof x==='number'&&Number.isFinite(x);
 const fail=s=>{throw Error(s);};
 const inv=a=>Math.tan(a)-a;
 function descriptor(part){
   if(!part||part.kind!=='gear'||part.profile!=='spur'||
      !Number.isInteger(part.teeth)||part.teeth<8||part.teeth>40||
      !finite(part.pitchRadius)||!finite(part.radius))
     fail('Only supported nominal straight spur gear profiles can be screened.');
   return {
     teeth:part.teeth,pitchRadius:part.pitchRadius,
     rootRadius:Math.max(.32,part.pitchRadius-.14),
     tipRadius:part.radius,
     pressureAngleDegrees:20,model:'involute-inspired-flanks-not-measured-lego',
     undercutTreatment:'not-calibrated'
   };
 }
 function outline(part){
   const shape=descriptor(part),key=[shape.teeth,shape.pitchRadius,shape.tipRadius].join('|');
   if(cache.has(key))return cache.get(key);
   const {teeth:n,pitchRadius:rP,rootRadius:rR,tipRadius:rT}=shape,
     pitch=2*Math.PI/n,base=rP*Math.cos(PRESSURE_RAD),
     halfPitch=Math.PI/(2*n),baseHalf=halfPitch+inv(PRESSURE_RAD);
   // Involute angular offset narrows the flank near the tip. Below the
   // base circle a non-involute radial transition is assumed. Minimum tip
   // width avoids self-intersection on small/undercut nominal tooth counts.
   const halfWidth=r=>{
     if(r<=base)return baseHalf;
     const alpha=Math.acos(Math.min(1,base/r));
     return Math.max(.012,Math.min(baseHalf,
       halfPitch+inv(PRESSURE_RAD)-inv(alpha)));
   };
   const outline=[];
   for(let tooth=0;tooth<n;tooth++){
     const centre=tooth*pitch;
     const add=(offset,radius)=>{
       const theta=centre+offset;
       outline.push(Object.freeze({
         theta,radius,
         x:radius*Math.cos(theta),y:radius*Math.sin(theta)
       }));
     };
     add(-pitch/2,rR);add(-baseHalf,rR);
     for(let j=1;j<=HALF_FLANK_STEPS;j++){
       const r=rR+(rT-rR)*j/HALF_FLANK_STEPS;
       add(-halfWidth(r),r);
     }
     add(halfWidth(rT),rT);
     for(let j=HALF_FLANK_STEPS-1;j>=0;j--){
       const r=rR+(rT-rR)*j/HALF_FLANK_STEPS;
       add(halfWidth(r),r);
     }
   }
   if(outline.length>MAX_VERTICES)fail('Nominal tooth profile exceeds vertex limit.');
   const frozen=Object.freeze(outline);
   cache.set(key,frozen);
   return frozen;
 }
 function polygon(part,angleDegrees=0,center=[0,0]){
   if(!finite(angleDegrees)||Math.abs(angleDegrees)>36000||
     !Array.isArray(center)||center.length!==2||!center.every(finite))
     fail('Invalid nominal polygon pose.');
   const a=angleDegrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
   const verts=outline(part);
   return verts.map(v=>[center[0]+v.x*c-v.y*s,
     center[1]+v.x*s+v.y*c]);
 }
 function bounds(poly){
   let loX=Infinity,loY=Infinity,hiX=-Infinity,hiY=-Infinity;
   for(const p of poly){
     loX=Math.min(loX,p[0]);loY=Math.min(loY,p[1]);
     hiX=Math.max(hiX,p[0]);hiY=Math.max(hiY,p[1]);
   }
   return {loX,hiX,loY,hiY};
 }
 function pointInside(p,poly){
   let inside=false;
   for(let i=0,j=poly.length-1;i<poly.length;j=i++){
     const a=poly[i],b=poly[j];
     if((a[1]>p[1])!==(b[1]>p[1])&&
        p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])
       inside=!inside;
   }
   return inside;
 }
 const orient=(a,b,c)=>
   (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 function crosses(a,b,c,d){
   const ac=orient(a,b,c),ad=orient(a,b,d),
     ca=orient(c,d,a),cb=orient(c,d,b);
   return ac*ad<-EPS&&ca*cb<-EPS;
 }
 function overlaps(a,b){
   if(!Array.isArray(a)||!Array.isArray(b)||
     a.length<3||b.length<3||a.length>MAX_VERTICES||
     b.length>MAX_VERTICES)fail('Invalid bounded outline polygons.');
   const ab=bounds(a),bb=bounds(b),
     loX=Math.max(ab.loX,bb.loX),hiX=Math.min(ab.hiX,bb.hiX),
     loY=Math.max(ab.loY,bb.loY),hiY=Math.min(ab.hiY,bb.hiY);
   if(loX>=hiX-EPS||loY>=hiY-EPS)return false;
   // Restrict comparisons to edges crossing the overlapping bounding band.
   const edges=poly=>poly.map((p,i)=>[p,poly[(i+1)%poly.length]])
     .filter(([p,q])=>
       Math.max(p[0],q[0])>=loX&&Math.min(p[0],q[0])<=hiX&&
       Math.max(p[1],q[1])>=loY&&Math.min(p[1],q[1])<=hiY);
   const aEdges=edges(a),bEdges=edges(b);
   for(const [p,q] of aEdges)for(const [r,s] of bEdges){
     if(Math.max(Math.min(p[0],q[0]),Math.min(r[0],s[0]))>=
           Math.min(Math.max(p[0],q[0]),Math.max(r[0],s[0]))-EPS||
        Math.max(Math.min(p[1],q[1]),Math.min(r[1],s[1]))>=
           Math.min(Math.max(p[1],q[1]),Math.max(r[1],s[1]))-EPS)continue;
     if(crosses(p,q,r,s))return true;
   }
   // Inclusions are possible without edge intersections.
   for(const p of a)if(p[0]>loX&&p[0]<hiX&&p[1]>loY&&p[1]<hiY&&pointInside(p,b))return true;
   for(const p of b)if(p[0]>loX&&p[0]<hiX&&p[1]>loY&&p[1]<hiY&&pointInside(p,a))return true;
   return false;
 }
 function stageTrial(driver,driven,centres,phaseInput,phaseOutput,
   speedInput,speedOutput,{frames=49,spanDegrees=360}={}){
   if(!Number.isInteger(frames)||frames<9||frames>181||
     !finite(spanDegrees)||spanDegrees<1||spanDegrees>3600||
     ![phaseInput,phaseOutput,speedInput,speedOutput].every(finite)||
     !Array.isArray(centres)||centres.length!==2)
     fail('Invalid bounded tooth phase trial.');
   descriptor(driver);descriptor(driven);
   let count=0,first=null;
   for(let i=0;i<frames;i++){
     const degrees=spanDegrees*i/(frames-1),
       a=polygon(driver,phaseInput+degrees*speedInput,centres[0]),
       b=polygon(driven,phaseOutput+degrees*speedOutput,centres[1]);
     if(overlaps(a,b)){
       count++;
       if(first===null)first=Math.round(degrees*1e6)/1e6;
     }
   }
   return {framesTested:frames,overlapFrames:count,firstOverlapInputDegrees:first,
     result:count?'model-overlap-detected':'no-overlap-in-sampled-model'};
 }
 function twoStageLayout(placements){
   if(!Array.isArray(placements))return null;
   const extra=placements.filter(p=>typeof p?.id==='string'&&p.id.startsWith('axial-')),
     base=placements.filter(p=>!extra.includes(p));
   if(![9,13,17].includes(base.length)||extra.length&&(extra.length!==13||extra.some(p=>!['3713','4265c'].includes(p.part))))return null;
   const ids=new Set(placements.map(p=>p?.id)),offset=base.length!==9,connected=base.length===17;
   const working=['stage1-driver','stage1-driven','stage2-driver','stage2-driven','input-axle','intermediate-axle','output-axle'];
   const supports=offset?['input','intermediate','output'].flatMap(id=>['support-front-'+id,'support-back-'+id]):['support-front','support-back'];
   const frame=connected?['frame-cross-front','frame-cross-back','frame-rail-left','frame-rail-right']:[];
   if(ids.size!==placements.length||![...working,...supports,...frame].every(id=>ids.has(id)))return null;
   const position=id=>base.find(p=>p.id===id)?.position;
   const whole=connected&&[['stage1-driver','stage1-driven'],['stage2-driver','stage2-driven']].every(([a,b])=>{
     const u=position(a),v=position(b);
     return Array.isArray(u)&&Array.isArray(v)&&u.length===3&&v.length===3&&u.every(finite)&&v.every(finite)&&
       Number.isInteger(Math.hypot(v[0]-u[0],v[1]-u[1]));
   });
   return connected?(whole?'studded-frame-whole':'studded-frame-offset'):offset?'external-fixture-offset':'shared-beams';
 }
 function phaseStudy(placements,byId,options={}){
   if(!twoStageLayout(placements)||
     !byId||typeof byId!=='object')fail('Provide the original nine-piece, thirteen-piece or seventeen-piece base model, with optional nominal axial bush stack.');
   const frames=options.frames??49,steps=options.phaseSteps??16;
   if(!Number.isInteger(frames)||frames<17||frames>121||
      !Number.isInteger(steps)||steps<4||steps>24)
     fail('Phase study exceeds bounded model settings.');
   const get=id=>{
     const p=placements.find(x=>x.id===id),def=p&&byId[p.part];
     descriptor(def);
     if(!p||!Array.isArray(p.position)||p.position.length!==3||
       !p.position.every(finite))fail('Invalid gear coordinate.');
     return {part:def,p};
   };
   const a=get('stage1-driver'),b=get('stage1-driven'),
     c=get('stage2-driver'),d=get('stage2-driven');
   // This first research tool assumes both gear centre lines run in +X.
   // Rotating the entire frame would require including contact-line angles
   // in the tooth-slot phase equations. Refuse rather than mis-score it.
   if(Math.abs(a.p.position[1]-b.p.position[1])>EPS||
      Math.abs(c.p.position[1]-d.p.position[1])>EPS||
      b.p.position[0]<=a.p.position[0]+EPS||
      d.p.position[0]<=c.p.position[0]+EPS)
     fail('Nominal tooth-phase studies currently require +X horizontal gear centre lines.');
   const r1=a.part.teeth/b.part.teeth,
     r2=c.part.teeth/d.part.teeth;
   const check=(driver,driven,pIn,pOut,vIn,vOut)=>
     stageTrial(driver.part,driven.part,
       [driver.p.position.slice(0,2),driven.p.position.slice(0,2)],
       pIn,pOut,vIn,vOut,{frames});
   let best=null;
   // An ideal external spur engagement suggests tooth/gap alternation along
   // the common centre line. The two gears keyed on the intermediate shaft
   // MUST share one angular phase. Scan only bounded middle-shaft phases,
   // derive input/output phase suggestions, then count *modelled* overlaps.
   const mod=(x,pitch)=>((x%pitch)+pitch)%pitch,
     pitchMiddle=360/c.part.teeth;
   for(let k=0;k<steps;k++){
     const middle=k*pitchMiddle/steps,
       input=mod((180-b.part.teeth*middle)/a.part.teeth,
         360/a.part.teeth),
       output=mod((180-c.part.teeth*middle)/d.part.teeth,
         360/d.part.teeth),
       stage1=check(a,b,input,middle,1,-r1),
       stage2=check(c,d,middle,output,-r1,r1*r2),
       total=stage1.overlapFrames+stage2.overlapFrames;
     if(!best||total<best.total){
       best={input,middle,output,
         stage1:{...stage1,phaseDegrees:middle},
         stage2:{...stage2,phaseDegrees:output},total};
     }
   }
   const best1=best.stage1,best2=best.stage2;
   const status=best1.overlapFrames||best2.overlapFrames?
     'sampled-2d-overlap-warning':'no-sampled-2d-overlap';
   return {
     schema:SCHEMA,model:'unverified-involute-inspired-2d-tooth-polygons',
     pressureAngleDegrees:20,approximateUndercut:true,
     method:'bounded-shared-axle-phase-candidates-and-sampled-planar-polygon-intersection',
     phasesDegrees:{
       'stage1-driver':best.input,'input-axle':best.input,
       'stage1-driven':best.middle,
       'stage2-driver':best.middle,
       'intermediate-axle':best.middle,
       'stage2-driven':best.output,
       'output-axle':best.output
     },
     stages:[
       {id:'stage1',driverId:'stage1-driver',drivenId:'stage1-driven',
         trial:best1},
       {id:'stage2',driverId:'stage2-driver',drivenId:'stage2-driven',
         trial:best2}
     ],
     framesPerStage:frames,totalOverlapFrames:best1.overlapFrames+best2.overlapFrames,
     totalFramesTested:2*frames,
     status,
     caveat:'A sampled nominal polygon overlap is a model warning; a clean result does not guarantee physical tooth mesh, tolerances, phase or safe running.',
     realToothProfile:'not-measured',dynamic3dCollision:'not-performed',
     physicalVerification:'not-tested',readyForPublicLearning:false
   };
 }
 return Object.freeze({schema:SCHEMA,descriptor,outline,polygon,overlaps,
   stageTrial,phaseStudy,twoStageLayout});
});
