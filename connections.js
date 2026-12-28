/* Original connection validator v0.2.
 * Nominal 8-mm grid and conservative occupied-cell bounds, NOT mesh collision detection.
 * Coordinates are studs with half-stud increments; orientation is signed cardinal.
 * Round bore admits pin/axle; cross bore admits keyed axle only.
 */
(function(root,factory){
 const C=factory(typeof module==='object'&&module.exports?require('./parts.js'):root.TechnicParts);
 if(typeof module==='object'&&module.exports)module.exports=C;
 else root.TechnicConnections=C;
})(typeof globalThis!=='undefined'?globalThis:this,function(Parts){
 'use strict';
 const MAX=1000,EPS=1e-8, X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
 const near=(a,b)=>Math.abs(a-b)<EPS;
 const add=(a,b)=>a.map((v,i)=>v+b[i]);
 const mul=(a,k)=>a.map(v=>v*k);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const cardinal=v=>Array.isArray(v)&&v.length===3&&v.every(n=>[-1,0,1].includes(n))&&dot(v,v)===1;
 const axisIndex=a=>a.findIndex(v=>v!==0);
 const sameAxis=(a,b)=>Math.abs(dot(a,b))===1;
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const delta=(a,b)=>a.map((v,i)=>v-b[i]);
 const defaultAlong=a=>[X,Y,Z].find(v=>dot(v,a)===0);
 const validPosition=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Number.isSafeInteger(n*2)&&Math.abs(n)<10000);
 const check=(vec,name,rule)=>{if(!rule(vec))throw Error('Invalid '+name);return [...vec];};
 function makeBox(center,half){return {min:center.map((v,i)=>v-half[i]),max:center.map((v,i)=>v+half[i])};}
 const overlap=(a,b)=>a.min.every((v,i)=>Math.min(a.max[i],b.max[i])-Math.max(v,b.min[i])>EPS);
 // Circular envelopes are tighter than the bounding square when a wheel or gear is near a beam.
 function cellOverlap(a,b){
   if(!overlap(a.box,b.box))return false;
   // New large-rim cavity: preserve the existing conservative bush box
   // everywhere else, but a coaxial circular bush can sit in this
   // explicitly modelled annular recess. Do not exempt hub intersections.
   const bushInRecess=(rim,bush)=>rim.rimRecess&&bush.bushRadius&&sameAxis(rim.radial.axis,bush.port.axis)&&
     Math.hypot(...delta(rim.radial.center,bush.port.center).filter((_,i)=>i!==axisIndex(rim.radial.axis)))+bush.bushRadius<=rim.radial.innerRadius+EPS;
   if(bushInRecess(a,b)||bushInRecess(b,a))return false;
   if(!a.radial&&b.radial)return cellOverlap(b,a);
   if(!a.radial)return true;
   const j=axisIndex(a.radial.axis);
   if(b.radial&&sameAxis(a.radial.axis,b.radial.axis)){
     const d=Math.hypot(...delta(a.radial.center,b.radial.center).filter((_,k)=>k!==j));
     return d<a.radial.radius+b.radial.radius-EPS && d+b.radial.radius>a.radial.innerRadius+EPS && d+a.radial.radius>b.radial.innerRadius+EPS;
   }
   if(b.radial)return true; // conservative for crossed cylinders
   const p=a.radial.center;
   const distance=Math.hypot(...p.map((v,k)=>k===j?0:Math.max(b.box.min[k]-v,0,v-b.box.max[k])));
   if(distance>=a.radial.radius-EPS)return false;
   if(a.radial.innerRadius>0){
     const far=Math.hypot(...p.map((v,k)=>k===j?0:Math.max(Math.abs(b.box.min[k]-v),Math.abs(b.box.max[k]-v))));
     if(far<=a.radial.innerRadius+EPS)return false;
   }
   return true;
 }
 function place(raw){
  if(!raw||typeof raw.id!=='string'||!raw.id.trim())throw Error('Placement needs a unique string id');
  const def=Parts.byId[String(raw.part)];
  if(!def||(!['nominal','preview'].includes(def.geometryStatus)&&!(def.id==='26287'&&def.geometryStatus==='research'&&raw.sourceBlindKeyResearch===true)&&!(def.id==='6538a'&&def.geometryStatus==='research'&&raw.sourceThroughKeyResearch===true)))throw Error('Unsupported connection geometry for part '+raw.part);
  // Source-geometry centres are often offset from whole studs after bounding-box
  // centring. Ordinary beam/axle grids remain unchanged. Bushes are
  // axially slidable: permit a quarter-LDU axial setting, retaining the existing
  // whole-LDU transverse grid (no arbitrary new coaxial port locations).
  const visualPosition=p=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<10000);
  const studdedPosition=p=>visualPosition(p)&&p.every(n=>near(n*10,Math.round(n*10)));
  const bushPosition=p=>visualPosition(p)&&cardinal(raw.axis??Z)&&p.every((n,i)=>{const grid=Math.abs((raw.axis??Z)[i])?80:20;return near(n*grid,Math.round(n*grid));});
  // An ordinary axle can translate along its own existing bore axis.
  // Do not admit arbitrary transverse hole centres or shifted structural beams.
  const axlePosition=p=>visualPosition(p)&&cardinal(raw.axis??Z)&&p.every((n,i)=>{const grid=Math.abs((raw.axis??Z)[i])?40:2;return near(n*grid,Math.round(n*grid));});
  const fineGearPosition=p=>visualPosition(p)&&cardinal(raw.axis??Z)&&p.every((n,i)=>{const grid=Math.abs((raw.axis??Z)[i])?80:2;return near(n*grid,Math.round(n*grid));});
  const spurPosition=p=>visualPosition(p)&&cardinal(raw.axis??Z)&&p.every((n,i)=>near(n*(Math.abs((raw.axis??Z)[i])?4:2),Math.round(n*(Math.abs((raw.axis??Z)[i])?4:2))));
  const thinPosition=p=>visualPosition(p)&&p.every(n=>near(n*4,Math.round(n*4)));
  const wheelAxialGrid=raw.sourceAxialWheelResearch===true&&['41896','41897','44772','2997'].includes(def.id)?40:4;
  const wheelPosition=p=>visualPosition(p)&&cardinal(raw.axis??Z)&&p.every((n,i)=>near(n*(Math.abs((raw.axis??Z)[i])?wheelAxialGrid:2),Math.round(n*(Math.abs((raw.axis??Z)[i])?wheelAxialGrid:2))));
  // Only the source-checked 73129/76537 telescoping shock study
  // may specify a variable neutral bore spacing and a planar angle.
  // All other part coordinates and legacy uncompressed shocks are unchanged.
  if(raw.sourceBlindKeyResearch!==undefined&&(def.id!=='26287'||raw.sourceBlindKeyResearch!==true))throw Error('Unsupported partial blind-key research request');
  if(raw.sourceThroughKeyResearch!==undefined&&(def.id!=='6538a'||raw.sourceThroughKeyResearch!==true))throw Error('Unsupported through-key research request');
  const variable=raw.shockSpanStuds!==undefined;
  if(variable&&(!['73129','76537'].includes(def.id)||!Number.isFinite(raw.shockSpanStuds)||raw.shockSpanStuds<4.5-EPS||raw.shockSpanStuds>5.5+EPS))throw Error('Unsupported nominal shock eye span');
  const pos=check(raw.position,'position (half-stud grid, tenth-stud for studded parts, twentieth-stud transverse and axial grids for bushes, axles and source gears)',variable?thinPosition:def.kind==='ldraw'?visualPosition:(def.kind==='bush'||def.sourceThroughKeySeats)?bushPosition:def.kind==='axle'?axlePosition:(def.kind==='stopped-axle'||def.id==='32270')?fineGearPosition:def.id==='4019'?spurPosition:def.thinArm?thinPosition:['wheel','tyre'].includes(def.kind)?wheelPosition:['plate','tile','slope','technic-brick'].includes(def.kind)?studdedPosition:validPosition);
  const axis=check(raw.axis??Z,'axis (signed cardinal vector)',cardinal);
  const along=check(raw.along??(def.kind==='beam'?X:defaultAlong(axis)),'part direction',variable?v=>visualPosition(v)&&near(dot(v,v),1):cardinal);
  if(!near(dot(along,axis),0))throw Error('Part direction and primary axis must be perpendicular');
  const across=cross(axis,along);
  const vector=v=>add(add(mul(along,v[0]),mul(across,v[1])),mul(axis,v[2]));
  const world=v=>add(pos,vector(v));
  const out={id:raw.id,part:def.id,def,position:pos,axis,along,ports:[],studs:[],sockets:[],candidatePorts:[],candidateInterfaces:[],cells:[],rod:null};
  function localBox(center,half){return makeBox(world(center),[0,1,2].map(i=>Math.abs(along[i])*half[0]+Math.abs(across[i])*half[1]+Math.abs(axis[i])*half[2]));}
  function port(center,localAxis,type,depth=1,half=[.5,.5,.5],radial=null,boxCenter=center){
    const index=out.ports.length,globalCenter=world(center),globalAxis=vector(localAxis);
    const p={id:raw.id+':'+index,index,owner:raw.id,type,center:globalCenter,axis:globalAxis,depth,localCenter:[...center],localAxis:[...localAxis]};
    out.ports.push(p);out.cells.push({port:p,box:localBox(boxCenter,half),...(radial?{radial:{...radial,center:globalCenter,axis:globalAxis}}:{})});
  }
  function body(center,half,radial=null){out.cells.push({port:null,box:localBox(center,half),...(radial?{radial:{...radial,center:world(center),axis}}:{})});}
  function clutch(x,z,top,bottom){
    const normal=vector(Y);
    if(top!=null)out.studs.push({id:raw.id+':stud:'+out.studs.length,center:world([x,top,z]),normal});
    out.sockets.push({id:raw.id+':socket:'+out.sockets.length,center:world([x,bottom,z]),normal});
  }
  if(def.kind==='technic-brick'){
    for(const x of def.holeXs)port([x,0,0],Z,'round',1,[def.holeXs.length===1?1:.5,.6,.5],null,[x,-.1,0]);
    for(const x of def.studXs)clutch(x,0,.5,-.7);
  }else if(def.kind==='plate'||def.kind==='tile'){
    for(let x=0;x<def.length;x++)for(let z=0;z<def.width;z++){
      body([x,-.2,z],[.5,.2,.5]);clutch(x,z,def.kind==='plate'?0:null,-.4);
    }
  }else if(def.kind==='slope'){
    // Bottom socket plane at y=0; conservative per-stud bounding volumes.
    // A sloping face or tile never provides a fictitious top stud.
    for(let x=0;x<def.length;x++){
      const h=def.plateau&&x<def.plateau?def.height:def.height-(def.height-def.lowHeight)*Math.max(0,x-def.plateau)/(def.length-def.plateau);
      body([x,h/2,0],[.5,h/2,.5]);clutch(x,0,x<def.plateau?def.height:null,0);
    }
  }else if(def.kind==='beam'){
    for(let i=0;i<def.holes;i++)port([i,0,0],Z,def.portTypes[i]);
  }else if(def.cadSkin){
    for(const p of def.ports)port(p.center,p.axis,p.type,p.depth);
    for(const b of def.bodyBoxes)body(b.center,b.half);
  }else if(def.kind==='panel'||def.kind==='curved-panel'){
    const curved=def.kind==='curved-panel';
    for(let x=-(def.length-1)/2;x<=(def.length-1)/2;x++)for(let y=curved?0:-(def.width-1)/2;y<=(curved?2:(def.width-1)/2);y++)for(let z=curved?-1:0;z<=0;z++){
      const c=[x,y,z],p=def.ports.find(p=>p.center.every((v,i)=>v===c[i]));
      if(p)port(c,p.axis,p.type,p.depth);else body(c,[.5,.5,.5]);
    }
  }else if(def.kind==='frame'||def.kind==='connector'){
    for(const p of def.ports){
      if(def.sourceBlindKeySeats){port(p.center,p.axis,p.type,p.depth,[.45,.45,.5]);out.ports.at(-1).sourceBlindResearchPort=true;if(raw.sourceBlindKeyResearch===true)out.ports.at(-1).sourceBlindMouth=p.sourceBlindMouth;}
      else if(def.sourceThroughKeySeats){
        // The entire two-stud envelope stays reserved. The actual source
        // outer 10 LDU seating interval is a separate, exact port.
        port(p.center,p.axis,p.type,p.depth,[.5,.5,.5],null,[0,0,p.sourceThroughKeyMouth*.5]);out.ports.at(-1).sourceThroughKeyMouth=p.sourceThroughKeyMouth;
      }
      else if(def.roundedThinEnds&&p.type==='cross'){
        // The rounded outside end and inward rectangular bridge together
        // conservatively cover the 9 LDU-radius capsule outline. Both
        // reference one physical port, so they cannot produce two mates.
        port(p.center,p.axis,p.type,p.depth,[.45,.45,.25],{radius:.45,innerRadius:0});
        const q=out.ports.at(-1),sign=p.center[0]===0?1:-1;
        out.cells.push({port:q,box:localBox([p.center[0]+sign*.25,0,0],[.25,.45,.25])});
      }else port(p.center,p.axis,p.type,p.depth,def.thinArm?[.5,.5,.25]:undefined);
    }
    for(const c of def.bodyCells||[])body(c,[.5,.5,.5]);
    for(const b of def.bodyBoxes||[])body(b.center,b.half);
  }else if(def.kind==='bush'){
    port([0,0,0],Z,'cross',def.length,[def.radius??.5,def.radius??.5,def.length/2]);out.cells.at(-1).bushRadius=def.radius??.5;
  }else if(def.kind==='gear'||def.kind==='wheel'){
    const {radius,depth}=def;
    if(def.kind==='wheel'&&def.hubDepth){
      // Hub bore and surrounding rim are distinct. The deliberately
      // conservative annular rim refuses overlapping chassis parts, but
      // allows a shaft through its central recess; no 3-peg hub is assumed.
      const h=.6;
      port([0,0,def.hubOffset],Z,'cross',def.hubDepth,[h,h,def.hubDepth/2],{radius:h,innerRadius:0});
      body([0,0,0],[radius,radius,depth/2],{radius,innerRadius:h});out.cells.at(-1).rimRecess=true;
    }else port([0,0,0],Z,'cross',depth,[radius,radius,depth/2],{radius,innerRadius:0});
  }else if(def.kind==='tyre'){
    body([0,0,0],[def.radius,def.radius,def.depth/2],{radius:def.radius,innerRadius:def.innerRadius});
  }else if(def.kind==='shock'){
    if(variable){
      const span=raw.shockSpanStuds;
      if(!thinPosition(world([span,0,0])))throw Error('Shock eye must coincide with a quarter-stud neutral anchor');
      out.shockSpanStuds=span;
      // Conservative 1L axial/radial eye envelopes; the piston eye is
      // actually narrower. Subdivide the angled central cylinder's bounding
      // boxes rather than inflate one enormous axis-aligned box.
      for(const x of [0,span]){port([x,0,0],Z,'round',1,[.5,.5,.5],{radius:.5,innerRadius:0});const c=out.cells.at(-1);c.box=makeBox(c.radial.center,axis.map(n=>Math.abs(n)*.5+(1-Math.abs(n))*.5));}
      const n=Math.ceil((span-1)*4),step=(span-1)/n;
      for(let i=0;i<n;i++)body([.5+(i+.5)*step,0,0],[step/2,.5,.5]);
    }else{
      port([0,0,0],Z,'round');port([def.eyeSpan,0,0],Z,'round');
      body([def.eyeSpan/2,0,0],[(def.eyeSpan-1)/2,.42,.42]);
    }
  }else if(def.kind==='ldraw'){
    // Visual-only bounds are for camera framing; anchors never enter the
    // mechanical occupancy / collision / connection validator.
    body([0,0,0],def.sizeStuds.map(n=>n/2));
    out.candidatePorts=def.candidatePorts.map((p,index)=>({
      index,type:p.type,sourcePrimitive:p.sourcePrimitive,status:'candidate',
      center:world(p.localCenter),axis:vector(p.localAxis),
      localCenter:p.localCenter,localAxis:p.localAxis
    }));
    out.candidateInterfaces=(def.candidateInterfaces||[]).map((p,index)=>({
      ...p,index,center:world(p.localCenter),axis:vector(p.localAxis)
    }));
  }else if(def.kind==='rack'||def.kind==='link'){
    body([0,0,0],[def.length/2,.5,.5]);
  }else if(def.kind==='stud-pin'){
    // One fully seated round bore, with the usable stud plane on its outward face.
    // Original nominal interface only; stud insertion is represented by mating planes.
    const half=[.375,.375,.375];half[axisIndex(axis)]=.5;
    out.rod={kind:def.kind,center:pos,axis,length:1,box:makeBox(pos,half)};
    out.studs.push({id:raw.id+':stud:0',center:add(pos,mul(axis,.5)),normal:axis.slice()});
  }else if(def.kind==='stopped-axle'){
    // Exact nominal usable shaft span; integral flange is NOT a bore.
    // Keep distinct catalogue kind so generic axle searches cannot silently substitute it.
    const centre=world([0,0,def.rodCentre]),half=[.375,.375,.375];half[axisIndex(axis)]=def.rodLength/2;
    out.rod={kind:'axle',center:centre,axis,length:def.rodLength,box:makeBox(centre,half)};
    body([0,0,def.flangeCentre],[def.flangeRadius,def.flangeRadius,def.flangeDepth/2],{radius:def.flangeRadius,innerRadius:0});
  }else if(def.kind==='pin'||def.kind==='axle'){
    const half=[.375,.375,.375];half[axisIndex(axis)]=def.length/2;
    out.rod={kind:def.kind,center:pos,axis,length:def.length,box:makeBox(pos,half)};
  }
  return out;
 }
 function pitchMesh(a,b){
   if(a.def.kind!=='gear'||b.def.kind!=='gear'||!sameAxis(a.axis,b.axis))return false;
   const d=delta(a.position,b.position),axial=dot(d,a.axis);
   return near(axial,0)&&near(Math.hypot(...d),a.def.pitchRadius+b.def.pitchRadius);
 }
 function tyreFit(a,b){
   if(a.def.kind!=='tyre')return b.def.kind==='tyre'?tyreFit(b,a):false;
   return b.def.kind==='wheel'&&a.def.fits.includes(b.part)&&sameAxis(a.axis,b.axis)&&a.position.every((v,i)=>near(v,b.position[i]));
 }
 // Stud coordinates are exact for supported placements. Complete bore engagement required.
 function mate(r,port){
   if(!sameAxis(r.axis,port.axis))return null;
   const j=axisIndex(r.axis);
   if(r.center.some((v,i)=>i!==j&&!near(v,port.center[i])))return null;
   // A new blind-key source part never participates in ordinary nominal
   // validation. Opt-in partial key research requires the correct mouth
   // and a finite half-stud nominal region, with the tip short of the
   // blind keyed lobes. Full seating is not inferred from axial overlap.
   if(port.sourceBlindResearchPort){
     if(r.kind==='axle'&&port.type==='cross'&&[-1,1].includes(port.sourceBlindMouth)){
       const d=dot(delta(r.center,port.center),port.axis)*port.sourceBlindMouth,a=d-r.length/2,b=d+r.length/2;
       if(a> -port.depth/2+EPS&&a<=EPS&&b>=port.depth/2-EPS)return 'partial-keyed-research';
     }
     return null;
   }
   if(Math.abs(port.center[j]-r.center[j])+port.depth/2>r.length/2+EPS)return null;
   if(r.kind==='stud-pin')return port.type==='round'&&near(port.depth,1)&&near(port.center[j],r.center[j])?'stud-pin-joint':null;
   if(r.kind==='pin'){
     if(port.type!=='round'||!near(port.depth,1))return null;
     if(!near(Math.abs(port.center[j]-r.center[j]),.5))return null;
     return 'pin-joint';
   }
   return port.type==='round'?'free-rotation':'keyed';
 }
 // The only admitted source shafts have pinned 119/139/159 LDU overall
 // lengths and two LDU chamfers at each end. A full-key pocket at each
 // outer face is mandatory; one shaft may never claim both sleeves seats.
 const throughLengths={'3706':119,'44294':139,'3707':159};
 function throughSeat(p,h,port){
   const r=p.rod,source=throughLengths[p.part],j=axisIndex(h.axis);
   if(!source||r.kind!=='axle'||!sameAxis(r.axis,h.axis)||r.center.some((v,i)=>i!==j&&!near(v,h.position[i])))return null;
   const d=dot(delta(r.center,h.position),h.axis),half=source/40,keyHalf=(source-4)/40,lo=d-keyHalf,hi=d+keyHalf,bodyLo=d-half,bodyHi=d+half;
   const left=lo<=-1+EPS&&hi>=-.5-EPS,right=lo<=.5+EPS&&hi>=1-EPS;
   if(left===right)return null;
   if(left){
     if(bodyHi>.5+EPS)return null;
     return port.sourceThroughKeyMouth===-1?'through-key-source-research':'coaxial-research-corridor';
   }
   if(bodyLo<-.5-EPS)return null;
   return port.sourceThroughKeyMouth===1?'through-key-source-research':'coaxial-research-corridor';
 }
 // Conservative broad phase only: grid membership may produce extra pairs,
 // never omit overlapping bounding boxes. Exact intersection, seating and
 // mate tests below stay unchanged. Inclusive bin boundaries also preserve
 // coincident edges on negative coordinates. Results are visited in original
 // placement order, so issue/mate/component arrays remain deterministic.
 function spatialBins(boxes,cellSize=4){
   const buckets=new Map(),key=(x,y,z)=>x+','+y+','+z;
   function cells(box,visit){const lo=box.min.map(v=>Math.floor(v/cellSize)),hi=box.max.map(v=>Math.floor(v/cellSize));for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)visit(key(x,y,z));}
   boxes.forEach((b,i)=>cells(b,k=>{const rows=buckets.get(k);if(rows)rows.push(i);else buckets.set(k,[i]);}));
   return box=>{const found=new Set();cells(box,k=>{for(const i of buckets.get(k)||[])found.add(i);});return found;};
 }
 function extent(cells){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const c of cells)for(let i=0;i<3;i++){min[i]=Math.min(min[i],c.box.min[i]);max[i]=Math.max(max[i],c.box.max[i]);}return {min,max};}
 function validateAssembly(raw,{spatialIndex=true}={}){
  if(!Array.isArray(raw)||raw.length===0||raw.length>MAX)throw Error('Assembly must contain 1–'+MAX+' placements');
  const ids=new Set(),parts=raw.map(p=>{const q=place(p);if(ids.has(q.id))throw Error('Duplicate placement id '+q.id);ids.add(q.id);return q;});
  const issues=[],mates=[],hostParts=parts.filter(p=>p.cells.length&&p.def.kind!=='ldraw'),rods=parts.filter(p=>p.rod);
  const occupied=new Map(),edges=new Map(parts.map(p=>[p.id,new Set()]));
  const link=(a,b)=>{edges.get(a).add(b);edges.get(b).add(a);};
  const error=(code,message,partIds)=>issues.push({code,message,parts:partIds});
  const range=n=>Array.from({length:n},(_,i)=>i),hostBounds=spatialIndex?hostParts.map(p=>extent(p.cells)):null,hostIndex=spatialIndex?spatialBins(hostBounds):null,rodIndex=spatialIndex?spatialBins(rods.map(p=>p.rod.box)):null;
  const hostAll=range(hostParts.length),rodAll=range(rods.length),all=range(parts.length),sort=rows=>[...rows].sort((a,b)=>a-b);
  // Gear pitch and rim-tyre pairing are explicit topology rules, not simply
  // solid occupancy. Retain every potential pair independently of the grid.
  const gears=hostAll.filter(i=>hostParts[i].def.kind==='gear'),tyres=hostAll.filter(i=>hostParts[i].def.kind==='tyre'),wheels=hostAll.filter(i=>hostParts[i].def.kind==='wheel');
  function hostPartners(i){if(!spatialIndex)return hostAll.slice(i+1);const a=hostParts[i],out=hostIndex(hostBounds[i]);for(const j of a.def.kind==='gear'?gears:a.def.kind==='tyre'?wheels:a.def.kind==='wheel'?tyres:[])out.add(j);return sort(out).filter(j=>j>i);}
  function rodPartners(i){return spatialIndex?sort(rodIndex(rods[i].rod.box)).filter(j=>j>i):rodAll.slice(i+1);}
  // Contacts are indexed in coarse coordinate buckets and queried with the
  // same exact EPS margin. Near-boundary points can live in adjacent bins.
  const sockets=new Map(),pointKey=(x,y,z)=>x+','+y+','+z;
  if(spatialIndex)parts.forEach((p,i)=>{for(const b of p.sockets){const key=pointKey(...b.center.map(Math.floor)),rows=sockets.get(key);if(rows)rows.add(i);else sockets.set(key,new Set([i]));}});
  function studPartners(p){if(!spatialIndex)return all;const result=new Set();for(const a of p.studs){const lo=a.center.map(v=>Math.floor(v-EPS)),hi=a.center.map(v=>Math.floor(v+EPS));for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(const i of sockets.get(pointKey(x,y,z))||[])result.add(i);}return sort(result);}
  for(const p of parts)if(p.def.geometryStatus==='preview')error('PREVIEW_ONLY',p.id+' is visual-only: connection ports and physical fit are not verified',[p.id]);
  for(let i=0;i<hostParts.length;i++)for(const j of hostPartners(i)){
    const a=hostParts[i],b=hostParts[j];
    if(pitchMesh(a,b)){mates.push({shaft:a.id,host:b.id,port:0,type:'gear-pitch',ratio:b.def.teeth/a.def.teeth});link(a.id,b.id);continue;}
    if(tyreFit(a,b)){mates.push({shaft:a.id,host:b.id,port:0,type:'rim-tyre'});link(a.id,b.id);continue;}
    if(a.cells.some(c=>b.cells.some(d=>cellOverlap(c,d))))error('BODY_OVERLAP',a.id+' and '+b.id+' have intersecting nominal body envelopes',[a.id,b.id]);
  }
  // A wheel accepts at most one matching tyre; gear pitch does not check angular tooth phase.
  for(const tire of parts.filter(p=>p.def.kind==='tyre'))if(!parts.some(w=>tyreFit(tire,w)))error('TYRE_UNSEATED',tire.id+' needs a matching concentric rim',[tire.id]);

  for(let i=0;i<rods.length;i++)for(const j of rodPartners(i)){
    const a=rods[i],b=rods[j];
    if(overlap(a.rod.box,b.rod.box))error('SHAFT_OVERLAP',a.id+' and '+b.id+' occupy overlapping shaft envelopes',[a.id,b.id]);
  }
  for(const p of rods){
    const engaged=[];
    for(const i of spatialIndex?sort(hostIndex(p.rod.box)):hostAll)for(const cell of hostParts[i].cells){
      const h=hostParts[i];
      if(!cellOverlap(cell,{box:p.rod.box}))continue;
      const mode=cell.port?(h.def.sourceThroughKeySeats?throughSeat(p,h,cell.port):mate(p.rod,cell.port)):null;
      if(mode==='coaxial-research-corridor')continue;
      if(!mode){error('INCOMPATIBLE_INTERSECTION',p.id+' intersects '+(cell.port?.id||h.id)+' without a compatible, fully engaged coaxial bore',[p.id,h.id]);continue;}
      if(occupied.get(cell.port.id)===p.id)continue;
      if(occupied.has(cell.port.id))error('PORT_OCCUPIED',cell.port.id+' is occupied by '+occupied.get(cell.port.id)+' and '+p.id,[occupied.get(cell.port.id),p.id,h.id]);
      else occupied.set(cell.port.id,p.id);
      engaged.push(cell.port);mates.push({shaft:p.id,host:h.id,port:cell.port.index,type:mode,friction:['pin','stud-pin'].includes(p.def.kind)?p.def.friction:undefined});link(p.id,h.id);
    }
    if(p.def.kind==='pin'){
      const j=axisIndex(p.axis),offsets=engaged.map(v=>v.center[j]-p.position[j]);
      if(engaged.length!==2||new Set(engaged.map(x=>x.owner)).size!==2||!offsets.some(x=>near(x,-.5))||!offsets.some(x=>near(x,.5)))error('PIN_NOT_SEATED',p.id+' must join two distinct adjacent round holes, one on each half',[p.id]);
    }else if(p.def.kind==='stud-pin'){
      if(engaged.length!==1)error('STUD_PIN_NOT_SEATED',p.id+' must occupy one complete round bore',[p.id]);
    }else if(engaged.length===0)error('AXLE_UNSUPPORTED',p.id+' has no fully engaged bore',[p.id]);
  }
  // Stud-to-socket contact uses coincident nominal mating planes and matched
  // normal directions. It is topology, not a clutch strength/solid-fit test.
  const usedStud=new Set(),usedSocket=new Set();
  for(const lower of parts)for(const i of studPartners(lower)){
    const upper=parts[i];
    if(lower===upper||!lower.studs.length||!upper.sockets.length)continue;
    for(const a of lower.studs)for(const b of upper.sockets){
      if(dot(a.normal,b.normal)!==1||!a.center.every((n,i)=>near(n,b.center[i])))continue;
      if(usedStud.has(a.id)||usedSocket.has(b.id)){error('STUD_OCCUPIED','Duplicate nominal stud or socket contact',[lower.id,upper.id]);continue;}
      usedStud.add(a.id);usedSocket.add(b.id);
      mates.push({shaft:lower.id,host:upper.id,type:'stud-clutch',stud:a.id,socket:b.id,center:a.center});link(lower.id,upper.id);
    }
  }
  const components=[],seen=new Set();
  for(const id of ids){if(seen.has(id))continue;const component=[],q=[id];seen.add(id);while(q.length){const cur=q.pop();component.push(cur);for(const next of edges.get(cur))if(!seen.has(next)){q.push(next);seen.add(next);}}components.push(component);}
  if(components.length>1)error('DISCONNECTED','Assembly contains '+components.length+' disconnected groups',components.map(x=>x[0]));
  const throughKeySourceMates=mates.filter(m=>m.type==='through-key-source-research'),throughHosts=parts.filter(p=>p.def.sourceThroughKeySeats);
  for(const h of throughHosts){const m=throughKeySourceMates.filter(x=>x.host===h.id);if(m.length!==2||new Set(m.map(x=>x.shaft)).size!==2||new Set(m.map(x=>x.port)).size!==2)error('THROUGH_KEY_SEAT_COUNT',h.id+' requires two distinct shafts with both full-key outer seats.',[h.id]);}
  const throughKeyResearchCompatible=throughHosts.length>0&&issues.length===0;
  if(throughHosts.length)error('THROUGH_KEY_SOURCE_RESEARCH_ONLY','The open keyed sleeve is explicitly withheld from ordinary assembly and interchange.',throughHosts.map(p=>p.id));
  const partialSourceMates=mates.filter(m=>m.type==='partial-keyed-research'),researchOnlyCompatible=partialSourceMates.length>0&&issues.length===0;
  if(parts.some(p=>p.def.sourceBlindKeySeats))error('BLIND_KEY_SOURCE_RESEARCH_ONLY','The blind-key source connector is research-only and is not eligible for normal assembly validation.',parts.filter(p=>p.def.sourceBlindKeySeats).map(p=>p.id));
  if(partialSourceMates.length)error('PARTIAL_SOURCE_KEY_RESEARCH','Blind partial key contact is an explicitly withheld nominal research interface, not a fully seated connection.',[...new Set(partialSourceMates.flatMap(m=>[m.shaft,m.host]))]);
  return {ok:issues.length===0,issues,mates,components,partCount:parts.length,portCount:hostParts.reduce((s,p)=>s+p.ports.length,0),...(partialSourceMates.length?{researchOnlyCompatible,partialSourceMates}:{}),...(throughHosts.length?{throughKeyResearchCompatible,throughKeySourceMates}:{}),
    scope:'Nominal seated connections, gear pitch spacing, known rim/tyre pairing, connectivity and conservative envelopes only; no tooth phase, articulation, spring motion, material strength, axial retention, tolerances or physical verification.'};
 }
 function billOfMaterials(raw){
  const tally=new Map();
  for(const item of raw){const p=place(item);if(p.def.geometryStatus==='research')throw Error('Research-only source parts cannot enter ordinary assembly inventory.');const row=tally.get(p.part)||{id:p.part,name:p.def.name,quantity:0};row.quantity++;tally.set(p.part,row);}
  return [...tally.values()].sort((a,b)=>a.id.localeCompare(b.id));
 }
 // Original two-beam fastening coupon, not a full chassis.
 function beamCoupon({beam='32524',pin='2780',index=0,offset=0,secondPin=true}={}){
  const def=Parts.byId[String(beam)],pinDef=Parts.byId[String(pin)];
  if(!def||def.kind!=='beam'||def.portTypes.some(x=>x!=='round'))throw Error('Select a straight round-hole beam');
  if(!pinDef||pinDef.kind!=='pin')throw Error('Select a 2L pin');
  index=Number(index);offset=Number(offset);
  if(!Number.isInteger(index)||index<0||index>=def.holes)throw Error('Pin hole index outside beam');
  if(!Number.isSafeInteger(offset*2)||Math.abs(offset)>2)throw Error('Offset must be a half-stud step between -2 and 2');
  const raw=[{id:'beam-a',part:def.id,position:[0,0,0],along:X,axis:Z},
    {id:'beam-b',part:def.id,position:[offset,0,1],along:X,axis:Z},
    {id:'pin-a',part:pinDef.id,position:[index,0,.5],axis:Z}];
  if(secondPin){const other=index===def.holes-1?0:def.holes-1;raw.push({id:'pin-b',part:pinDef.id,position:[other,0,.5],axis:Z});}
  return {placements:raw,validation:validateAssembly(raw),bom:billOfMaterials(raw)};
 }
 function axleCoupon({axle='3705',offset=0}={}){
  const def=Parts.byId[String(axle)];if(!def||def.kind!=='axle')throw Error('Select an axle');
  offset=Number(offset);if(!Number.isSafeInteger(offset*2)||Math.abs(offset)>2)throw Error('Invalid axial offset');
  const raw=[{id:'bearing',part:'32316',position:[0,0,0],along:X,axis:Z},
    {id:'keyed-arm',part:'60483',position:[-1,0,1],along:X,axis:Z},
    {id:'retainer',part:'3713',position:[0,0,2],axis:Z},
    {id:'axle',part:def.id,position:[0,0,1+offset],axis:Z}];
  return {placements:raw,validation:validateAssembly(raw),bom:billOfMaterials(raw)};
 }
 return Object.freeze({MAX,place,validateAssembly,billOfMaterials,beamCoupon,axleCoupon,pitchMesh,tyreFit,cellOverlap});
});
