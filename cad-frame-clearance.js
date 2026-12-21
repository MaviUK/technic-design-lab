/* v0.50: stationary LDraw surfaces against continuously swept axial
 * cylinders. No solid Boolean, physical clearance or bearing approval. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports;
 const api=factory(local?require('./connections'):root.TechnicConnections,
   local?require('./axial-range-core'):root.TechnicAxialRange,
   local?require('./cad-axial-envelope'):root.TechnicCadAxialEnvelope);
 if(local)module.exports=api;else root.TechnicCadFrameClearance=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(C,Range,Cad){
 'use strict';
 const schema='technic-cad-frame-surface-review-v1',EPS=1e-6,release='2026-11',
   round=x=>{const n=Math.round(x*1e6)/1e6;return Object.is(n,-0)?0:n;},
   fail=x=>{throw Error(x);},movable=new Set(['gear','bush','axle']);
 const brick=(shift,author)=>({kind:'technic-brick',size:[40,28,20],center:[0,10,0],origin:[shift,10,0],author});
 const plate=(length,width)=>({kind:'plate',size:[20*length,12,20*width],center:[0,2,0],origin:[10*(length-1),0,10*(width-1)],author:'James Jessiman'});
 const beam=(holes,author)=>({kind:'beam',size:[18,20,20*holes-2],center:[0,0,0],origin:[10*(holes-1),0,0],author});
 // Root source axes and offsets verified from the original CAD bounds
 // and, for bearings, against actual bore surfaces at the nominal ports.
 const refs=Object.freeze({
   '32000':brick(10,'James Jessiman'),'3700':brick(0,'James Jessiman'),
   '3034':plate(8,2),'3832':plate(10,2),'2445':plate(12,2),'4282':plate(16,2),'3666':plate(6,1),'4477':plate(10,1),
   '43857':beam(2,'Donald Sutter [technog]'),'32523':beam(3,'Tim Gould [timgould]'),'32316':beam(5,'Philippe Hurbain [Philo]'),
   '32524':beam(7,'Philippe Hurbain [Philo]'),'40490':beam(9,'Ross Crawford [rosco]'),'32525':beam(11,'Philippe Hurbain [Philo]'),
   '41239':beam(13,'Guy Vivan [guyvivan]'),'32278':beam(15,'Ishino Keiichiro')
 });
 const supportedIds=Object.freeze(Object.keys(refs));
 function requiredIds(raw){return [...new Set(raw.map(C.place).filter(p=>!movable.has(p.def.kind)).map(p=>p.part))].sort();}
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function box(points){return {min:[0,1,2].map(i=>Math.min(...points.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...points.map(p=>p[i])))};}
 const boxDistance=(b,x,y)=>Math.hypot(Math.max(b.min[0]-x,x-b.max[0],0),Math.max(b.min[1]-y,y-b.max[1],0));
 function localPoint(ref,p){
   const [x,y,z]=p,[u,v,w]=ref.origin;
   // Proper signed cardinal rotations and explicit origin offsets. Plate
   // top surface (not stud tip) is Y=0; brick hole centre is Y=10 LDU.
   const q=ref.kind==='beam'?[z+u,x+v,y+w]:[x+u,v-y,w-z];
   return q.map(n=>n/20);
 }
 function clip(poly,z,above){
   const out=[];
   for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],ai=above?a[2]>=z:a[2]<=z,bi=above?b[2]>=z:b[2]<=z;
     if(ai)out.push(a);
     if(ai!==bi){const t=(z-a[2])/(b[2]-a[2]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),z]);}
   }
   return out;
 }
 function radialDistance(poly,x,y){
   // Exact minimum of distance to the convex projected polygon: zero
   // if the axis is inside it, otherwise nearest projected segment.
   // Degenerate vertical projections reduce to line segments.
   let positive=false,negative=false,area=0,min=Infinity;
   for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],ax=a[0]-x,ay=a[1]-y,bx=b[0]-x,by=b[1]-y,
       dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy,side=ax*by-ay*bx;
     area+=side;if(side>EPS*EPS)positive=true;if(side<-EPS*EPS)negative=true;
     const t=len?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/len)):0;
     min=Math.min(min,Math.hypot(ax+t*dx,ay+t*dy));
   }
   return Math.abs(area)>EPS*EPS&&!(positive&&negative)?0:min;
 }
 function extract(id,mesh,def){
   const ref=refs[id];if(!ref||ref.kind!==def.kind)fail('Unsupported exact stationary CAD variant.');
   const f=mesh?.faces;
   if(!(Array.isArray(f)||ArrayBuffer.isView(f))||!f.length||f.length%12||f.length>12*12000)fail('Missing or invalid stationary CAD mesh.');
   const sourceLo=[Infinity,Infinity,Infinity],sourceHi=[-Infinity,-Infinity,-Infinity],triangles=[];
   for(let i=0;i<f.length;i+=12){
     const pts=[0,3,6].map(j=>{
       const p=[f[i+j],f[i+j+1],f[i+j+2]];if(!p.every(Number.isFinite))fail('Non-finite stationary CAD vertex.');
       p.forEach((v,k)=>{sourceLo[k]=Math.min(sourceLo[k],v);sourceHi[k]=Math.max(sourceHi[k],v);});
       return localPoint(ref,p);
     });triangles.push({pts,box:box(pts),index:i/12});
   }
   if(sourceLo.some((l,k)=>Math.abs((l+sourceHi[k])/2-ref.center[k])>.01||Math.abs(sourceHi[k]-l-ref.size[k])>.05))
     fail('Stationary CAD source dimensions/origin do not match validated mapping.');
   // Confirm the aligned round-hole sections, using the actual CAD
   // near the central bore plane. This guards against misregistered
   // source axes / hole anchors, not a radial fit measurement.
   const boreCenters=ref.kind==='beam'?Array.from({length:def.holes},(_,i)=>i):ref.kind==='technic-brick'?def.holeXs:[];
   const boreSectionChecks=boreCenters.map(x=>{
     let min=Infinity;
     for(const t of triangles){
       if(t.box.min[2]>.01||t.box.max[2]<-.01||boxDistance(t.box,x,0)>.4)continue;
       const p=clip(clip(t.pts,-.01,true),.01,false);
       if(p.length)min=Math.min(min,radialDistance(p,x,0));
     }
     if(!Number.isFinite(min)||min<.28||min>.32)fail('CAD central bore section does not align with nominal hole at '+x+' studs.');
     return {localCenterStuds:[x,0,0],sectionSurfaceRadiusStuds:round(min)};
   });
   const mapping=ref.kind==='beam'?'local XYZ = source (Z, X, Y) plus listed offset; first bore at origin':
     'local XYZ = source (X, -Y, -Z) plus listed offset; nominal stud/hole anchors preserved';
   return {triangles,id,author:ref.author,release,license:'CC BY 4.0; see LDraw source headers',sourceUrl:'https://library.ldraw.org/parts/list?tableSearch='+id+'.dat',
     sourceCenterLdu:ref.center,sourceSizeLdu:ref.size,localOffsetLdu:ref.origin,mapping,boreSectionChecks,triangleCount:triangles.length};
 }
 function worldModel(p,m){
   const across=cross(p.axis,p.along);
   const world=v=>p.position.map((n,i)=>n+p.along[i]*v[0]+across[i]*v[1]+p.axis[i]*v[2]);
   const tris=m.triangles.map(t=>{const pts=t.pts.map(world);return {pts,box:box(pts),index:t.index};});
   const bounds={min:[0,1,2].map(i=>Math.min(...tris.map(t=>t.box.min[i]))),max:[0,1,2].map(i=>Math.max(...tris.map(t=>t.box.max[i])))};
   return {tris,bounds};
 }
 function compare(moving,stationary,model,world,coords){
   if(Math.abs(moving.axis[2])!==1)fail('Axial surface screen requires parallel moving Z axes.');
   const rel=Cad.relative(Range.components(moving.id,coords),[],coords),
     sign=moving.axis[2],center=moving.position[2],x=moving.position[0],y=moving.position[1],
     slabs=model.slabs.map(s=>({lo:center+(sign===1?s.min:-s.max)+rel.min,hi:center+(sign===1?s.max:-s.min)+rel.max,radius:s.radius,local:[s.min,s.max]})),
     lo=Math.min(...slabs.map(s=>s.lo)),hi=Math.max(...slabs.map(s=>s.hi)),
     zGap=Math.max(world.bounds.min[2]-hi,lo-world.bounds.max[2]),radialGap=boxDistance(world.bounds,x,y)-model.radialMax,
     base={movingId:moving.id,stationaryId:stationary.id,partIds:[moving.part,stationary.part],shiftRangeStuds:[round(rel.min),round(rel.max)],sweptAxialRangeStuds:[round(lo),round(hi)]};
   if(zGap>EPS||radialGap>EPS)return {...base,status:'separated-by-cad-bounds',axialBoundsGapStuds:round(zGap),radialBoundsGapStuds:round(radialGap)};
   let best=null,nearest=null;
   for(const t of world.tris){
     if(t.box.max[2]<lo-EPS||t.box.min[2]>hi+EPS)continue;
     const lower=boxDistance(t.box,x,y);
     if(lower-model.radialMax>EPS&&nearest&&lower-model.radialMax>nearest.gap)continue;
     for(const s of slabs){
       if(t.box.max[2]<s.lo-EPS||t.box.min[2]>s.hi+EPS)continue;
       if(lower-s.radius>EPS&&nearest&&lower-s.radius>nearest.gap)continue;
       const p=clip(clip(t.pts,s.lo-EPS,true),s.hi+EPS,false);
       if(!p.length)continue;
       const gap=radialDistance(p,x,y)-s.radius,
         interior=t.box.max[2]>s.lo+EPS&&t.box.min[2]<s.hi-EPS,
         severity=gap<-EPS&&interior?2:gap<=EPS?1:0,
         candidate={gap,severity,t,s,interior};
       if(!nearest||gap<nearest.gap)nearest=candidate;
       if(severity&&(!best||severity>best.severity||severity===best.severity&&gap<best.gap))best=candidate;
     }
   }
   const w=best||nearest;
   if(!w)return {...base,status:'no-surface-reached-in-sweep'};
   return {...base,status:w.severity===2?'possible-surface-envelope-overlap':w.severity===1?'possible-surface-envelope-contact':'no-surface-warning',
     surfaceRadialGapAtWitnessStuds:round(w.gap),witnessReachesSweptZInterior:w.interior,minimumScreenedSurfaceRadialGapStuds:round(nearest.gap),stationaryTriangleIndex:w.t.index,
     sweptSlabWorldZStuds:[round(w.s.lo),round(w.s.hi)],movingSlabLocalZStuds:w.s.local.map(round),stationaryTriangleZStuds:[round(w.t.box.min[2]),round(w.t.box.max[2])]};
 }
 function analyse(raw,axial,meshes={}){
   const parts=raw.map(C.place),moving=parts.filter(p=>movable.has(p.def.kind)),stationary=parts.filter(p=>!movable.has(p.def.kind)),
     placedModels=new Map(),models=new Map(),missing=[],movingModels=new Map(axial.models.map(m=>[m.id,m])),
     mates=new Map(C.validateAssembly(raw).mates.filter(m=>m.type==='free-rotation').map(m=>[Range.key(m.shaft,m.host),m])),
     pairs=[],bearingPairs=[],unchecked=[];
   for(const p of stationary){
     if(models.has(p.part)||missing.some(x=>x.id===p.part))continue;
     try{models.set(p.part,extract(p.part,meshes?.[p.part],p.def));}catch(e){missing.push({id:p.part,reason:String(e.message).slice(0,180)});}
   }
   for(const p of stationary)if(models.has(p.part))placedModels.set(p.id,worldModel(p,models.get(p.part)));
   for(const a of moving)for(const b of stationary){
     const mate=a.def.kind==='axle'?mates.get(Range.key(a.id,b.id)):null,
       model=movingModels.get(a.part),world=placedModels.get(b.id);
     if(!model||!world){unchecked.push({movingId:a.id,stationaryId:b.id,partIds:[a.part,b.part],intendedBearingMate:!!mate,
       missingIds:[...new Set([!model?a.part:null,!world?b.part:null].filter(Boolean))]});continue;}
     const r=compare(a,b,model,world,axial.coordinates);
     if(mate){
       const section=models.get(b.part).boreSectionChecks[mate.port];
       bearingPairs.push({...r,portIndex:mate.port,sectionSurfaceRadiusStuds:section?.sectionSurfaceRadiusStuds??null,
         axleOuterRadiusStuds:round(model.radialMax),
         centralSectionEnvelopeDifferenceStuds:section?round(section.sectionSurfaceRadiusStuds-model.radialMax):null,scope:'Intended free-rotation mate; entire bearing surface versus swept axle envelope, not cross-section solid fit.'});
     }else pairs.push(r);
   }
   const count=(list,s)=>list.filter(p=>p.status===s).length,
     overlap='possible-surface-envelope-overlap',contact='possible-surface-envelope-contact',
     counts={nonMatingChecked:pairs.length,nonMatingUnchecked:unchecked.filter(p=>!p.intendedBearingMate).length,
       nonMatingOverlapWarnings:count(pairs,overlap),nonMatingContacts:count(pairs,contact),
       intendedBearingChecked:bearingPairs.length,intendedBearingUnchecked:unchecked.filter(p=>p.intendedBearingMate).length,
       intendedBearingOverlapWarnings:count(bearingPairs,overlap),intendedBearingContacts:count(bearingPairs,contact)};
   return {schema,release,stationaryRequiredIds:requiredIds(raw),missingStationary:missing,missingMoving:axial.missing.map(m=>m.id),
     stationaryModels:[...models.values()].map(({triangles,...metadata})=>metadata),
     pairs,bearingPairs,unchecked,counts,
     status:counts.nonMatingOverlapWarnings||counts.intendedBearingOverlapWarnings?'possible-cad-surface-envelope-warning':
       unchecked.length?'incomplete-cad-coverage':counts.nonMatingContacts||counts.intendedBearingContacts?'possible-cad-surface-contact':'no-surface-warning-in-covered-pairs',
     scope:'Stationary LDraw triangles in the captured nominal placement, clipped to the continuous swept Z interval of each moving CAD radial slab. Exact projected point-to-polygon radial distance. All ideal rotation phases bounded, full independent conditional axial travel. Intended free-rotation axle/bearing pairs reported separately.',
     limitations:'Surface-to-conservative-envelope screen, not solid-to-solid CAD collision, watertight geometry, tooth/bore shape fit, clutch, deflection, real mould tolerance or friction. Filled radial envelopes can overstate material; no surface warning cannot exclude enclosed material/containment. Only this captured CAD coverage; nominal warnings remain independently visible.',
     physicalVerification:'not-tested',buildabilityPromoted:false};
 }
 return Object.freeze({schema,supportedIds,requiredIds,extract,worldModel,compare,radialDistance,analyse});
});
