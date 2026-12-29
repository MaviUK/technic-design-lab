/* Original static wheel-mount architecture.
 * Source-checked axle bores, existing 5x7 frames, independent stub axles,
 * and nominal bush stacks. Never asserts physical retention or steering. */
(function(root,factory){
 const local=typeof module==='object'&&module.exports,api=factory(local?require('./parts'):root.TechnicParts,local?require('./editor-model'):root.TechnicEditorModel,local?require('./connections'):root.TechnicConnections);
 if(local)module.exports=api;else root.TechnicCarMount=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(P,M,C){
 'use strict';
 const half=n=>Math.round(n*2)/2,round=n=>Math.round(n*100)/100,small=n=>Math.round(n*20)/20,copy=o=>JSON.parse(JSON.stringify(o)),EPS=1e-7;
 const beams={5:'32316',7:'32524',9:'40490',11:'32525',13:'41239',15:'32278'};
 const shafts=P.catalog.filter(p=>p.kind==='axle'&&p.id!=='50450').sort((a,b)=>a.length-b.length);
 const axisY=[0,1,0],axisZ=[0,0,1],alongX=[1,0,0],alongZ=[0,0,1];
 // Splices sit under the rails. Avoid every mount-pin bore, including when
 // a joint is close to a frame, rather than inventing two pins in one hole.
 function split(n,occupied){
   const best=Array(n+1).fill(null);best[0]=[];
   for(let j=1;j<=n;j++)for(const size of [15,13,11,9,7,5]){
     const prev=j-size;if(prev<0||!best[prev])continue;
     if(prev&&[-2,-1,0,1].some(d=>occupied.has(1+prev+d)))continue;
     const candidate=[...best[prev],size];
     if(!best[j]||candidate.length<best[j].length)best[j]=candidate;
   }return best[n];
 }
 function shaftFor(lo,hi){
   for(const shaft of shafts){
     if(shaft.length+EPS<hi-lo)continue;
     // Entire bore/stop span must be engaged. Keep protrusion minimal and
     // never let the two independent left/right shaft ends cross the centre.
     const options=[];
     for(let center=Math.ceil((hi-shaft.length/2-EPS)*2)/2;center<=lo+shaft.length/2+EPS;center+=.5){
       const a=center-shaft.length/2,b=center+shaft.length/2;
       if(a>=-EPS&&a<=lo+EPS&&b>=hi-EPS)options.push({shaft,center,lo:a,hi:b,cost:Math.max(lo-a,b-hi)});
     }
     if(options.length)return options.sort((a,b)=>a.cost-b.cost||a.center-b.center)[0];
   }return null;
 }
 function axleChoices(x,length,halfSpan){
   return [...new Set([Math.round(x),Math.floor(x),Math.ceil(x),Math.round(x)-1,Math.round(x)+1])]
    .filter(n=>n-halfSpan>=1&&n+halfSpan<=length-2&&Math.abs(n-x)<=1)
    .sort((a,b)=>Math.abs(a-x)-Math.abs(b-x)||a-b);
 }
 function attempt(layout,axles,railWidth,wheelZ){
   const d=layout.dimensions,w=layout.wheelProposal,rim=P.byId[w.rim],tyre=P.byId[w.tyre],radius=tyre.radius,depth=tyre.depth;
   const paired=railWidth>=11,railHalf=(railWidth-1)/2,frameSpan=paired?3:2,axisHeight=half(radius),railY=axisHeight-1,ground=axisHeight-radius;
   if(railY-1.5<ground-EPS||axles[1]-axles[0]<Math.max(2*radius,2*frameSpan+1))return null;
   const mountX=new Set(axles.flatMap(x=>(paired?[-3,-1,1,3]:[-2,2]).map(n=>x+n)));
   const length=d.lengthStuds,spans=split(length-2,mountX);if(!spans)return null;
   const parts=[],seams=[],mounts=[];
   const add=(id,part,position,axis=axisY,along=alongX)=>parts.push({id,part,position,axis,along,colour_key:'unspecified'});
   let x=1;
   for(const [j,n] of spans.entries()){
     for(const sign of [-1,1])add('wheelbase-rail-'+j+'-'+sign,beams[n],[x,railY,sign*railHalf]);
     x+=n;if(j<spans.length-1)seams.push(x);
   }
   for(const [j,s] of seams.entries())for(const sign of [-1,1]){
     add('wheelbase-splice-'+j+'-'+sign,beams[5],[s-2,railY-1,sign*railHalf]);
     for(let k=-2;k<=1;k++)add('wheelbase-splice-pin-'+j+'-'+sign+'-'+k,'2780',[s+k,railY-.5,sign*railHalf]);
   }
   // Top-plane crossmembers outside the wheel modules. Each axle module's
   // frame(s) and rail pins have separate reserved fastener locations.
   const free=Array.from({length:length-2},(_,i)=>i+1).filter(x=>axles.every(a=>Math.abs(x-a)>frameSpan)&&seams.every(s=>x<s-2||x>s+1));
   const crossAt=[];
   for(const target of [1,(length-1)/2,length-2]){
     const opts=free.filter(x=>!crossAt.includes(x));if(opts.length)crossAt.push(opts.reduce((a,b)=>Math.abs(a-target)<=Math.abs(b-target)?a:b));
   }
   if(paired&&crossAt.length<2)return null;
   for(const x of crossAt){
     add('wheelbase-cross-'+x,beams[railWidth],[x,railY+1,-railHalf],axisY,alongZ);
     for(const sign of [-1,1])add('wheelbase-cross-pin-'+x+'-'+sign,'2780',[x,railY+.5,sign*railHalf]);
   }
   for(const [i,x] of axles.entries()){
     if(!paired){
       add('mount-frame-'+i,'64179',[x,axisHeight,0],axisY,alongZ);
       for(const sign of [-1,1])for(const offset of [-2,2])add('mount-frame-pin-'+i+'-'+sign+'-'+offset,'2780',[x+offset,railY+.5,sign*railHalf]);
     }
     for(const sign of [-1,1]){
       const name=i+'-'+sign,inner=paired?railHalf-4:railHalf,outer=railHalf;
       if(paired){
         add('mount-frame-'+name,'64179',[x,axisHeight,sign*(railHalf-2)]);
         for(const offset of [-3,-1,1,3])add('mount-frame-pin-'+name+'-'+offset,'2780',[x+offset,railY+.5,sign*railHalf]);
       }
       // Local +Z faces outwards on both sides; the CAD-derived offset
       // is therefore mirrored correctly. Hub is narrower than rim.
       const hubLo=wheelZ+rim.hubOffset-rim.hubDepth/2,hubHi=wheelZ+rim.hubOffset+rim.hubDepth/2,
         gap=hubLo-(outer+.5);
       if(gap<.5-EPS)return null;
       const innerLo=inner-1,outerHi=hubHi+.5,shaft=shaftFor(innerLo,outerHi);
       if(!shaft)return null;
       const Z=[0,0,sign];
       add('mount-axle-'+name,shaft.shaft.id,[x,axisHeight,sign*shaft.center],Z);
       add('rim-'+name,rim.id,[x,axisHeight,sign*wheelZ],Z);
       add('tyre-'+name,tyre.id,[x,axisHeight,sign*wheelZ],Z);
       add('mount-inboard-stop-'+name,'4265c',[x,axisHeight,sign*(inner-.75)],Z);
       add('mount-outboard-stop-'+name,'4265c',[x,axisHeight,sign*small(hubHi+.25)],Z);
       let pos=outer+.5,j=0;
       // Pack the axle between the outer bearing and wheel hub with real
       // full/half bushes. Leave any sub-half-stud remainder as nominal
       // axial space, rather than claiming a tightly retained mechanism.
       while(hubLo-pos>=.5-EPS){
         const n=hubLo-pos>=1-EPS?1:.5;
         add('mount-spacer-'+name+'-'+j++,n===1?'3713':'4265c',[x,axisHeight,sign*small(pos+n/2)],Z);pos+=n;
       }
       mounts.push({id:name,axleId:'mount-axle-'+name,rimId:'rim-'+name,tyreId:'tyre-'+name,shaftPart:shaft.shaft.id,shaftLengthStuds:shaft.shaft.length,roundBearingCount:paired?2:1,bearingCentresStuds:paired?[sign*inner,sign*outer]:[sign*outer],centre:[x,axisHeight,sign*wheelZ],hubBoreDepthStuds:rim.hubDepth,hubOffsetStuds:rim.hubOffset,nominalUnfilledAxialSpaceStuds:round(hubLo-pos),nominalShaftEndProtrusionStuds:[round(innerLo-shaft.lo),round(shaft.hi-outerHi)]});
     }
   }
   if(parts.length>M.MAX)return null;
   let clean,validation;
   try{clean=M.validate(parts);validation=C.validateAssembly(clean);}catch(e){return null;}
   if(!validation.ok)return null;
   // Verify architecture, not only graph membership: each axle has the intended
   // free-rotation bearings, keyed wheel bore and both stops; each tyre is seated.
   for(const m of mounts){
     const mates=validation.mates.filter(p=>p.shaft===m.axleId);
     if(mates.filter(p=>p.type==='free-rotation').length!==m.roundBearingCount||!mates.some(p=>p.host===m.rimId&&p.type==='keyed')||!['inboard','outboard'].every(k=>mates.some(p=>p.host==='mount-'+k+'-stop-'+m.id&&p.type==='keyed'))||
       !validation.mates.some(p=>p.type==='rim-tyre'&&[p.shaft,p.host].includes(m.rimId)&&[p.shaft,p.host].includes(m.tyreId)))return null;
   }
   // Static reserved tyre volume and half-stud cladding allowance. Not a
   // real steering/suspension swept envelope or a proof of body clearance.
   const allowance=.5,reserveR=radius+allowance,reserveHalf=depth/2+allowance;
   const arches=mounts.map(m=>{
     const [x,y,z]=m.centre;
     const conflicts=layout.target.stations.filter(s=>Math.abs(s.x-x)<=reserveR&&s.top+ground<y+Math.sqrt(Math.max(0,reserveR**2-(s.x-x)**2))).map(s=>s.x);
     return {wheelId:m.tyreId,centre:m.centre.slice(),radiusStuds:reserveR,halfWidthStuds:reserveHalf,
       min:[round(x-reserveR),round(y-reserveR),round(z-reserveHalf)],max:[round(x+reserveR),round(y+reserveR),round(z+reserveHalf)],targetCrownConflictStations:conflicts};
   });
   const bounds=M.bounds(clean);
   return {placements:clean,validation,bom:M.bom(clean),mounts,arches,railWidth,railY,axisHeight,ground,axles,wheelZ,actualWidth:round(bounds.size[2]),tyreWidth:round(2*wheelZ+depth),paired};
 }
 function attach(layout){
   if(layout?.schema!=='technic-car-scale-layout-v1'||!layout.validation?.ok||layout.wheelProposal?.mounted||!Array.isArray(layout.placements))throw Error('Start with a valid unmounted scale layout.');
   const out=copy(layout),d=layout.dimensions,w=layout.wheelProposal,rim=P.byId[w.rim],tyre=P.byId[w.tyre];
   const withheld=reason=>{out.mount={status:'withheld',reason,physicalFitCertified:false};return out;};
   if(!rim?.hubDepth||!tyre?.fits?.includes(rim.id))return withheld('This tyre/rim pair has no supported larger-wheel mounting model. The reference-only layout remains available.');
   const railWidths=[15,13,11,7].filter(n=>n<=d.railWidthStuds);
   if(!railWidths.length)return withheld('The available width is too narrow for the supported 5 × 7 frame mounts.');
   const targetZ=Math.abs(w.centres[0][2]),zs=[...new Set([half(targetZ),Math.ceil(targetZ*2)/2,Math.floor(targetZ*2)/2])].sort((a,b)=>Math.abs(a-targetZ)-Math.abs(b-targetZ));
   let tries=0,result=null;
   search:for(const width of railWidths){
     const span=width>=11?3:2,aa=axleChoices(d.axlesStuds[0],d.lengthStuds,span),bb=axleChoices(d.axlesStuds[1],d.lengthStuds,span);
     const pairs=aa.flatMap(a=>bb.map(b=>[a,b])).sort((a,b)=>Math.abs(a[0]-d.axlesStuds[0])+Math.abs(a[1]-d.axlesStuds[1])-Math.abs(b[0]-d.axlesStuds[0])-Math.abs(b[1]-d.axlesStuds[1]));
     for(const axles of pairs)for(const z of zs){
       if(z-tyre.depth/2-width/2<.5-EPS)continue;
       if(++tries>48)break search;
       result=attempt(layout,axles,width,z);if(result)break search;
     }
   }
   if(!result)return withheld('No four-wheel assembly passed the bounded nominal connection and clearance search at this target. Adjust car width, scale or wheel landmarks. No unmounted wheel is added to the parts list.');
   const r=result,baseAxles=d.axlesStuds.slice(),actualBase=r.axles[1]-r.axles[0];
   out.placements=r.placements;out.validation=r.validation;out.bom=r.bom;
   out.wheelProposal.mounted=true;out.wheelProposal.centres=r.mounts.map(m=>m.centre);out.wheelProposal.nominalEnvelopeGapStuds=round(r.wheelZ-tyre.depth/2-r.railWidth/2);
   out.dimensions={...d,axlesStuds:r.axles,wheelbaseStuds:actualBase,wheelbaseMm:actualBase*8,trackStuds:r.wheelZ*2,railWidthStuds:r.railWidth,railYStuds:r.railY,frontOverhangStuds:layout.source.frontEnd==='left'?r.axles[0]:d.lengthStuds-r.axles[1],rearOverhangStuds:layout.source.frontEnd==='left'?d.lengthStuds-r.axles[1]:r.axles[0]};
   out.mount={status:'nominal-mounted',architecture:r.paired?'independent stub axles with two round frame bearings per wheel':'independent stub axles with one round frame bearing per wheel',
     attempts:tries,partsAddedNet:r.placements.length-layout.placements.length,referenceAxlesStuds:baseAxles,actualAxlesStuds:r.axles,axleOffsetFromReferenceStuds:r.axles.map((x,i)=>round(x-baseAxles[i])),
     tyreOverallWidthStuds:r.tyreWidth,assemblyWidthStuds:r.actualWidth,widthDifferenceStuds:round(r.tyreWidth-d.overallWidthStuds),groundPlaneStuds:round(r.ground),wheelAxisHeightStuds:r.axisHeight,nominalSideGapStuds:out.wheelProposal.nominalEnvelopeGapStuds,
     mounts:r.mounts,boreSource:rim.boreSource,staticArchReservations:r.arches,archAllowanceStuds:.5,staticOnly:true,physicalFitCertified:false,axialRetentionCertified:false,source:'Original frame/stub-axle arrangement; rim bores checked in LDraw 2026-11. Nominal solids, not exact CAD clearance or real measured fit.'};
   // Base height/width warnings describe old rails, replace with actual screen.
   out.warnings=layout.warnings.filter(s=>!s.includes('upper chassis plane')&&!s.includes('chassis is wider')&&!s.includes('proposed tyre circle extends'));
   if(r.axles[0]-tyre.radius<0||r.axles[1]+tyre.radius>d.lengthStuds)out.warnings.push('Mounted tyre envelope extends past the target car length.');
   // Revised chassis versus side/plan target; wheel/rim and the intentional
   // hub/axle stacks are excluded from the rail/frame shaping diagnostic.
   const structure=r.placements.filter(p=>p.id.startsWith('wheelbase-')||p.id.startsWith('mount-frame-')).map(C.place);
   const cells=structure.flatMap(p=>p.rod?[p.rod.box]:p.cells.map(c=>c.box));
   let high=0,narrow=0;
   for(const station of out.target.stations){
     const covered=cells.filter(b=>station.x>=b.min[0]-EPS&&station.x<=b.max[0]+EPS);
     if(covered.some(b=>b.max[1]-r.ground>station.top+EPS))high++;
     if(covered.some(b=>Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))>station.planWidth/2+EPS))narrow++;
   }
   out.mount.structureProfileConflicts={sideStations:high,planStations:narrow};
   if(high)out.warnings.push('The revised chassis exceeds the side target at '+high+' stations; revise end geometry before cladding.');
   if(narrow)out.warnings.push('The revised chassis exceeds the overhead target at '+narrow+' stations; tapered rails may be needed.');
   if(r.actualWidth>r.tyreWidth+.01)out.warnings.push('Axle or hub stack protrudes beyond the nominal tyre width; compare actual assembly width before cladding.');
   if(!r.paired)out.warnings.push('Narrow single-bearing frame variant: axle bending and support strength have not been assessed.');
   if(r.arches.some(a=>a.targetCrownConflictStations.length))out.warnings.push('One or more reserved static arch crowns exceed the extracted side outline. Revisit wheel diameter, position or body height before cladding.');
   if(r.mounts.some(m=>m.nominalUnfilledAxialSpaceStuds>.05))out.warnings.push('Some collar stacks retain nominal axial space; no axial retention or running clearance is certified.');
   if(r.railWidth!==d.railWidthStuds)out.warnings.push('The rail width was revised for the available mounting frames.');
   if(r.axles[0]!==baseAxles[0]||r.axles[1]!==baseAxles[1])out.warnings.push('Wheel centres were snapped to supported whole-stud frame positions; see wheelbase offsets.');
   out.scope='Nominal stationary four-wheel chassis concept with original pinned frames, independently placed stub axles, tyres/rims and spacer/stop bushes. Static arch reservations are a design allowance only. No suspension, steering, drive, retention, load, tolerance or physical rolling/build test.';
   return out;
 }
 function guides(layout){
   if(layout.mount?.status!=='nominal-mounted')return null;
   const arcs=[],side=[],g=layout.mount.groundPlaneStuds,s=layout.target.stations,y=layout.mount.wheelAxisHeightStuds;
   for(let i=1;i<s.length;i++){
     const a=s[i-1],b=s[i];for(const k of ['top','bottom'])side.push([[a.x,a[k]+g,0],[b.x,b[k]+g,0]]);
     for(const sign of [-1,1])side.push([[a.x,y,sign*a.planWidth/2],[b.x,y,sign*b.planWidth/2]]);
   }
   for(const a of [s[0],s.at(-1)]){side.push([[a.x,a.top+g,0],[a.x,a.bottom+g,0]],[[a.x,y,-a.planWidth/2],[a.x,y,a.planWidth/2]]);}
   for(const a of layout.mount.staticArchReservations){
     const [x,y,z]=a.centre,r=a.radiusStuds,side=z<0?-1:1;
     for(let k=0;k<24;k++){
       const t=k*Math.PI/24,u=(k+1)*Math.PI/24,point=(angle,zz)=>[x+r*Math.cos(angle),y+r*Math.sin(angle),zz];
       for(const zz of [z+side*a.halfWidthStuds,z-side*a.halfWidthStuds])arcs.push([point(t,zz),point(u,zz)]);
       if(k%6===0)arcs.push([point(t,z-a.halfWidthStuds),point(t,z+a.halfWidthStuds)]);
     }
   }
   return [{colour:[.18,.82,.76],lines:side},{colour:[1,.65,.16],lines:arcs}];
 }
 // Reusable future-panel gate against the *reserved* static tyre cylinders.
 function screenCladding(layout,raw){
   if(layout?.mount?.status!=='nominal-mounted'||!Array.isArray(layout.mount.staticArchReservations)||layout.mount.staticArchReservations.length!==4)throw Error('Generate mounted wheels before screening bodywork.');
   if(!Array.isArray(raw)||raw.length>M.CAPACITY)throw Error('Review up to '+M.CAPACITY+' nominal cladding placements.');
   const conflicts=[];
   for(const p of M.validate(raw).map(C.place)){
     if(p.def.geometryStatus!=='nominal')throw Error('Wheel-arch screening needs nominal geometry; visual-only geometry is not cleared.');
     const cells=p.rod?[{box:p.rod.box}]:p.cells;
     for(const a of layout.mount.staticArchReservations){
       const c=a.centre,r=a.radiusStuds,h=a.halfWidthStuds;
       const reserve={box:{min:[c[0]-r,c[1]-r,c[2]-h],max:[c[0]+r,c[1]+r,c[2]+h]},radial:{center:c,axis:[0,0,1],radius:r,innerRadius:0}};
       if(cells.some(cell=>C.cellOverlap(cell,reserve)))conflicts.push({partId:p.id,wheelId:a.wheelId});
     }
   }
   return {ok:conflicts.length===0,conflicts,staticOnly:true,physicalFitCertified:false,scope:'Nominal static tyre cylinder plus 0.5-stud design allowance; no steering, suspension or physical clearance approval.'};
 }
 return Object.freeze({attach,guides,screenCladding,split,shaftFor});
});

